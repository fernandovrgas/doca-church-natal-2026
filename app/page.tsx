"use client";
import { useRef, useState } from "react";
import Estrela8 from "@/components/Estrela8";

const MAX_TEXTO = 180;
const MAX_NOME = 30;

/** Id anônimo guardado no celular: serve só para o limite de envios (3 por minuto por aparelho).
 *  Não identifica ninguém e não sai do aparelho além do envio. */
function idDispositivo(): string {
  try {
    let v = localStorage.getItem("vida2026:dispositivo");
    if (!v) {
      v = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("vida2026:dispositivo", v);
    }
    return v;
  } catch {
    return "";
  }
}

export default function Presente() {
  const [texto, setTexto] = useState("");
  const [nome, setNome] = useState("");
  const [estado, setEstado] = useState<"form" | "enviando" | "ok">("form");
  const [erro, setErro] = useState("");
  const isca = useRef<HTMLInputElement>(null); // campo invisível: só robôs preenchem

  const restantes = MAX_TEXTO - Array.from(texto).length;
  const podeEnviar = texto.trim().length >= 2 && estado !== "enviando";

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEnviar) return;
    setErro("");
    setEstado("enviando");
    try {
      const r = await fetch("/api/mensagens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texto, nome, dispositivo: idDispositivo(), website: isca.current?.value ?? "" }),
      });
      if (r.ok) {
        setEstado("ok");
        return;
      }
      if (r.status === 429) {
        setErro("Muitos envios seguidos. Espere um instante e tente de novo.");
      } else {
        const d = await r.json().catch(() => null);
        setErro(d?.erro || "Não foi possível entregar agora. Tente de novo.");
      }
    } catch {
      setErro("Sem conexão no momento. Confira o sinal e tente de novo.");
    }
    setEstado("form");
  }

  function outra() {
    setTexto("");
    setNome("");
    setErro("");
    setEstado("form");
  }

  return (
    <main className="fundo-vida min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-8 pt-10">
        {/* Topo */}
        <header className="text-center">
          <p className="font-titulo text-[13px] tracking-[0.34em] text-ouro-300">ESPECIAL DE NATAL</p>
          <h1 className="sr-only">VIDA · Seu presente para Jesus</h1>
          <p aria-hidden="true" className="foil font-titulo text-[88px] font-normal leading-[1.05] tracking-[0.06em]">
            VIDA
          </p>
          <div className="mx-auto mt-1 flex w-56 items-center gap-3">
            <span className="filete flex-1" />
            <Estrela8 size={18} />
            <span className="filete flex-1" />
          </div>
        </header>

        {estado === "ok" ? (
          <Sucesso onOutra={outra} />
        ) : (
          <form onSubmit={enviar} className="aparecer mt-8 flex flex-1 flex-col" noValidate>
            <h2 className="text-center font-serif text-[34px] font-semibold leading-tight">Seu presente para Jesus</h2>
            <p className="mx-auto mt-3 max-w-[22rem] text-center text-[16px] leading-relaxed text-creme/90">
              Neste Natal, o que você quer dizer para Ele? Escreva uma gratidão, uma oração ou uma declaração. Ela vai
              aparecer no telão.
            </p>

            <div className="mt-7">
              <label htmlFor="texto" className="sr-only">
                Sua mensagem para Jesus
              </label>
              <textarea
                id="texto"
                name="texto"
                className="campo resize-none"
                rows={5}
                maxLength={MAX_TEXTO}
                placeholder="Jesus, eu quero te dizer que..."
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                aria-describedby="contador"
                autoComplete="off"
              />
              <p
                id="contador"
                className={`mt-1 text-right text-[13px] ${restantes <= 20 ? "text-ouro-300" : "text-creme/70"}`}
                aria-live="polite"
              >
                {Array.from(texto).length}/{MAX_TEXTO}
              </p>
            </div>

            <div className="mt-3">
              <label htmlFor="nome" className="sr-only">
                Seu nome (opcional)
              </label>
              <input
                id="nome"
                name="nome"
                type="text"
                className="campo"
                maxLength={MAX_NOME}
                placeholder="Como quer assinar? (opcional)"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                autoComplete="off"
              />
            </div>

            {/* Isca para robôs, invisível para pessoas e leitores de tela */}
            <input
              ref={isca}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            {erro && (
              <p role="alert" className="mt-4 rounded-md border border-[#e58a8a]/50 bg-[#4a1520] px-4 py-3 text-[15px] text-[#ffd0d0]">
                {erro}
              </p>
            )}

            <button type="submit" className="btn-ouro mt-5" disabled={!podeEnviar}>
              {estado === "enviando" ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <Estrela8 size={18} className="girando" /> Entregando...
                </span>
              ) : (
                "Entregar meu presente"
              )}
            </button>
            <p className="mt-3 text-center text-[13px] text-creme/75">
              Sua mensagem pode aparecer no telão durante o culto.
            </p>
          </form>
        )}

        <Rodape />
      </div>
    </main>
  );
}

function Sucesso({ onOutra }: { onOutra: () => void }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center py-10 text-center" aria-live="polite">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <span className="estrela-respira absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(223,188,124,0.5),transparent_68%)]" />
        <Estrela8 size={96} className="estrela-sobe relative" />
      </div>
      <h2 className="aparecer mt-6 font-serif text-[36px] font-semibold leading-tight" style={{ animationDelay: "1.1s" }}>
        Seu presente foi entregue.
      </h2>
      <p className="aparecer mx-auto mt-4 max-w-[19rem] text-[17px] leading-relaxed text-creme/90" style={{ animationDelay: "1.4s" }}>
        Nele estava a vida, e esta era a luz dos homens.
        <span className="mt-1 block font-titulo text-[13px] tracking-[0.22em] text-ouro-300">JOÃO 1:4</span>
      </p>
      <button
        type="button"
        onClick={onOutra}
        className="aparecer mt-8 rounded-md px-4 py-2 text-[15px] text-creme/80 underline decoration-ouro-500/60 underline-offset-4 hover:text-creme"
        style={{ animationDelay: "1.8s" }}
      >
        Enviar outra mensagem
      </button>
    </section>
  );
}

function Rodape() {
  return (
    <footer className="mt-10 flex flex-col items-center gap-2 text-center">
      <span className="filete w-24" />
      {/* Logo da Doca em versão monocromática creme-dourado (gerada do logo oficial) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo_horizontal_ouro.png" alt="Doca Church" width={140} height={34} className="opacity-85" loading="lazy" />
      <p className="text-[13px] text-creme/75">Um lugar seguro para ancorar.</p>
    </footer>
  );
}
