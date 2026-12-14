"use client";
// Telão 1920×1080. Faz polling a cada 3 s e só pede o que foi aprovado depois do último visto.
//
// Como as mensagens passam pela tela:
//   chegou (aprovada) → entra na FILA → vai para o DESTAQUE (uma por vez, na ordem) → depois vira cartão no MURAL.
//   fila vazia → alterna em destaque mensagens já exibidas, devagar.
//   mensagem retirada no painel → some da tela na hora (o servidor manda a lista de ids aprovados).
//   erro de rede → silêncio: a tela continua com o que tem e tenta de novo.
import { useCallback, useEffect, useRef, useState } from "react";
import Estrela8 from "@/components/Estrela8";
import Particulas from "@/components/Particulas";
import QrCode from "@/components/QrCode";
import type { MensagemPublica } from "@/lib/tipos";

const INTERVALO_POLLING = 3000;
const DESTAQUE_MS = 8000; // tempo de uma mensagem nova em destaque
const DESTAQUE_FILA_GRANDE_MS = 5000; // se há 4+ esperando, encurta para a fila não atrasar
const DESTAQUE_REPETIDA_MS = 9000; // mensagens já exibidas, quando não chega nada novo
const SAIDA_MS = 500;
const CARTOES_NO_MURAL = 5;

/** Posição fixa e repetível de cada estrela do mural, a partir do id da mensagem. */
function hash(s: string, k: number): number {
  let h = 2166136261 ^ k;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** Tamanho do texto em destaque: nunca abaixo de 52px (legível do fundo da igreja). */
function tamanhoFonte(n: number): number {
  if (n <= 50) return 84;
  if (n <= 90) return 70;
  if (n <= 130) return 60;
  return 54;
}

export default function Telao() {
  const [destaque, setDestaque] = useState<MensagemPublica | null>(null);
  const [saindo, setSaindo] = useState(false);
  const [mural, setMural] = useState<MensagemPublica[]>([]); // mais recentes primeiro
  const [ids, setIds] = useState<string[]>([]); // tudo que está aprovado agora (vira as estrelas do fundo)
  const [escala, setEscala] = useState(1);
  const [pronto, setPronto] = useState(false);
  const [url, setUrl] = useState("");

  // Estado "de bastidor": refs, para o relógio da tela não depender de renderização.
  const vistas = useRef(new Map<string, MensagemPublica>());
  const fila = useRef<MensagemPublica[]>([]);
  const atual = useRef<MensagemPublica | null>(null);
  const repetida = useRef(false);
  const inicioDestaque = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const desde = useRef(0);
  const primeira = useRef(true);
  const buscando = useRef(false);
  const ciclo = useRef(-1);

  const limparTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  /** Agenda o fim do destaque atual: sai com fade e chama a próxima. */
  const encerrarEm = useCallback((ms: number) => {
    limparTimer();
    timer.current = setTimeout(() => {
      setSaindo(true);
      timer.current = setTimeout(() => avancar(), SAIDA_MS);
    }, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mostrar = useCallback(
    (m: MensagemPublica, jaExibida: boolean) => {
      atual.current = m;
      repetida.current = jaExibida;
      inicioDestaque.current = Date.now();
      setSaindo(false);
      setDestaque(m);
      setMural((prev) => [m, ...prev.filter((x) => x.id !== m.id)]);
      encerrarEm(jaExibida ? DESTAQUE_REPETIDA_MS : fila.current.length >= 4 ? DESTAQUE_FILA_GRANDE_MS : DESTAQUE_MS);
    },
    [encerrarEm],
  );

  /** Próxima em destaque: a primeira da fila; sem fila, uma já exibida (em rodízio). */
  const avancar = useCallback(() => {
    limparTimer();
    const proxima = fila.current.shift();
    if (proxima) return mostrar(proxima, false);

    const todas = [...vistas.current.values()].sort((a, b) => a.aprovadoEm - b.aprovadoEm);
    if (!todas.length) {
      atual.current = null;
      setDestaque(null);
      setSaindo(false);
      return;
    }
    ciclo.current = (ciclo.current + 1) % todas.length;
    if (todas.length > 1 && todas[ciclo.current].id === atual.current?.id) ciclo.current = (ciclo.current + 1) % todas.length;
    mostrar(todas[ciclo.current], true);
  }, [mostrar]);

  const buscar = useCallback(async () => {
    if (buscando.current) return;
    buscando.current = true;
    try {
      const ctl = new AbortController();
      const abort = setTimeout(() => ctl.abort(), 5000);
      // Volta 2 s no "desde" para nunca perder uma mensagem por diferença de relógio; repetidas são ignoradas pelo id.
      const r = await fetch(`/api/mensagens?desde=${Math.max(0, desde.current - 2000)}`, { cache: "no-store", signal: ctl.signal });
      clearTimeout(abort);
      if (!r.ok) return;
      const d: { mensagens: MensagemPublica[]; ids: string[] } = await r.json();
      const aprovadasAgora = new Set(d.ids);

      // 1) Remove o que foi retirado no painel.
      let removeuAtual = false;
      for (const id of [...vistas.current.keys()]) {
        if (!aprovadasAgora.has(id)) {
          vistas.current.delete(id);
          if (atual.current?.id === id) removeuAtual = true;
        }
      }
      fila.current = fila.current.filter((m) => aprovadasAgora.has(m.id));
      setMural((prev) => prev.filter((m) => aprovadasAgora.has(m.id)));

      // 2) Registra as novas.
      const novas: MensagemPublica[] = [];
      for (const m of d.mensagens) {
        desde.current = Math.max(desde.current, m.aprovadoEm);
        if (!vistas.current.has(m.id)) {
          vistas.current.set(m.id, m);
          novas.push(m);
        }
      }
      setIds([...aprovadasAgora]);

      if (primeira.current) {
        // Primeira carga (ou a tela foi recarregada): o que já existe vai direto para o mural, sem refazer a fila.
        primeira.current = false;
        setMural([...novas].sort((a, b) => b.aprovadoEm - a.aprovadoEm));
      } else {
        fila.current.push(...novas);
      }

      // 3) Ajusta o que está na tela.
      if (removeuAtual) {
        avancar();
      } else if (!atual.current) {
        avancar(); // tela parada (vazia) e chegou algo
      } else if (fila.current.length && repetida.current) {
        // Está mostrando uma antiga e chegou nova: deixa a antiga completar ao menos 3 s e passa.
        encerrarEm(Math.max(0, 3000 - (Date.now() - inicioDestaque.current)));
      }
    } catch {
      /* sem rede: não mostramos nada, só tentamos de novo no próximo ciclo */
    } finally {
      buscando.current = false;
    }
  }, [avancar, encerrarEm]);

  // Polling
  useEffect(() => {
    buscar();
    const iv = setInterval(buscar, INTERVALO_POLLING);
    return () => {
      clearInterval(iv);
      limparTimer();
    };
  }, [buscar]);

  // Escala 1920×1080 para qualquer tamanho de tela + endereço do QR + tecla F
  useEffect(() => {
    const ajustar = () => setEscala(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    ajustar();
    setPronto(true);
    setUrl(window.location.origin);
    const tecla = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "f" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    };
    window.addEventListener("resize", ajustar);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("resize", ajustar);
      window.removeEventListener("keydown", tecla);
    };
  }, []);

  const total = ids.length;
  const cartoes = mural.filter((m) => m.id !== destaque?.id).slice(0, CARTOES_NO_MURAL);
  const enderecoCurto = url.replace(/^https?:\/\//, "");

  return (
    <div className="fixed inset-0 cursor-none select-none overflow-hidden bg-vinho-950" style={{ opacity: pronto ? 1 : 0 }}>
      <div
        className="fundo-vida absolute overflow-hidden"
        style={{
          width: 1920,
          height: 1080,
          left: "50%",
          top: "50%",
          transform: `translate(-50%, -50%) scale(${escala})`,
          transformOrigin: "center",
        }}
      >
        <Particulas />

        {/* Mural de estrelas: cada presente aprovado é uma estrelinha acesa no fundo */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {ids.slice(0, 150).map((id) => {
            const tam = 12 + hash(id, 3) * 16;
            return (
              <span
                key={id}
                className="cintila absolute"
                style={
                  {
                    left: 50 + hash(id, 1) * 1280,
                    top: 100 + hash(id, 2) * 900,
                    "--a": 0.1 + hash(id, 4) * 0.14,
                    "--t": `${4 + hash(id, 5) * 5}s`,
                    "--d": `${-hash(id, 6) * 6}s`,
                  } as React.CSSProperties
                }
              >
                <Estrela8 size={tam} />
              </span>
            );
          })}
        </div>

        {/* Canto superior esquerdo */}
        <div className="absolute left-[80px] top-[58px] flex items-baseline gap-5 font-titulo text-[34px] tracking-[0.3em] text-ouro-300">
          <span>ESPECIAL DE NATAL</span>
          <span className="text-ouro-500">·</span>
          <span className="foil font-normal">VIDA</span>
        </div>
        <div className="filete absolute left-[80px] top-[118px] w-[1260px]" />

        {/* Centro: mensagem em destaque (ou o estado vazio) */}
        <div className="absolute left-[80px] top-[150px] flex h-[590px] w-[1260px] flex-col items-center justify-center px-[40px] text-center">
          {destaque ? (
            <div key={destaque.id + (repetida.current ? "r" : "n")} className={saindo ? "destaque-sai" : "destaque-entra"}>
              <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(223,188,124,0.16),transparent_65%)]" />
              <Estrela8 size={46} className="mx-auto mb-8" />
              <p
                className="font-serif font-medium text-creme"
                style={{ fontSize: tamanhoFonte(Array.from(destaque.texto).length), lineHeight: 1.2, textShadow: "0 2px 30px rgba(0,0,0,0.45)" }}
              >
                “{destaque.texto}”
              </p>
              <div className="filete mx-auto mt-10 w-[360px]" />
              <p className="mt-6 font-titulo text-[34px] uppercase tracking-[0.22em] text-ouro-300">{destaque.nome}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-8">
              <Estrela8 size={84} className="estrela-respira" />
              <p className="font-serif text-[60px] font-medium italic text-creme/90">Os primeiros presentes estão chegando...</p>
            </div>
          )}
        </div>

        {/* Mural de cartões (menores, opacidade reduzida) */}
        <div className="absolute left-[80px] top-[775px] grid h-[200px] w-[1260px] grid-cols-5 gap-[16px]">
          {cartoes.map((m, i) => (
            <div
              key={m.id}
              className="cartao-entra flex flex-col justify-between overflow-hidden rounded-[6px] border border-ouro-500/35 bg-vinho-950/45 px-[20px] py-[16px]"
              style={{ "--op": Math.max(0.28, 0.62 - i * 0.07) } as React.CSSProperties}
            >
              <p className="line-clamp-4 font-serif text-[25px] leading-[1.22] text-creme">{m.texto}</p>
              <p className="mt-2 truncate font-titulo text-[15px] uppercase tracking-[0.16em] text-ouro-300">{m.nome}</p>
            </div>
          ))}
        </div>

        {/* Contador */}
        <div className="absolute bottom-[40px] left-[80px] font-especial text-[44px] tracking-[0.08em] text-ouro-300">
          {total} {total === 1 ? "presente entregue" : "presentes entregues"}
        </div>

        {/* Direita: QR Code + convite + endereço curto */}
        <div className="absolute right-[70px] top-[88px] flex w-[430px] flex-col items-center">
          <div className="rounded-[10px] border-2 border-ouro-500 p-[8px]">
            <div className="rounded-[4px] border border-ouro-500/60 bg-creme p-[22px]">
              <QrCode url={url} tamanho={330} />
            </div>
          </div>
          <p className="mt-9 text-center font-serif text-[38px] font-medium leading-[1.2] text-creme">
            Aponte a câmera e deixe seu presente para Jesus
          </p>
          <p className="mt-5 rounded-[6px] bg-vinho-950/50 px-6 py-2 text-center font-corpo text-[28px] font-semibold tracking-wide text-ouro-300">
            {enderecoCurto}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo_horizontal_ouro.png" alt="Doca Church" width={220} height={54} className="mt-14 opacity-80" />
        </div>
      </div>
    </div>
  );
}
