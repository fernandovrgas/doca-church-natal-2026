"use client";
// Painel de aprovação. Toda mensagem chega aqui como "pendente" e só vai para o telão quando alguém aprova.
// Pensado para celular ou tablet na mão de quem modera: botões grandes, atualiza sozinho a cada 5 s.
// No computador: A aprova e R reprova a primeira da fila.
import { useCallback, useEffect, useRef, useState } from "react";
import Estrela8 from "@/components/Estrela8";
import type { Mensagem, Status } from "@/lib/tipos";

type Aba = "pendente" | "aprovada" | "reprovada";
const ROTULO: Record<Aba, string> = { pendente: "Pendentes", aprovada: "No telão", reprovada: "Reprovadas" };

const hora = (ms: number) =>
  new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Sao_Paulo" });

export default function Admin() {
  const [sessao, setSessao] = useState<"checando" | "login" | "ok">("checando");
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [aba, setAba] = useState<Aba>("pendente");
  const [pin, setPin] = useState("");
  const [erroLogin, setErroLogin] = useState("");
  const [erro, setErro] = useState("");
  const [limpando, setLimpando] = useState<0 | 1 | 2>(0); // 0 fechado · 1 primeira confirmação · 2 digitar LIMPAR
  const [palavra, setPalavra] = useState("");
  const ocupado = useRef(false);

  const carregar = useCallback(async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      const r = await fetch("/api/admin/mensagens", { cache: "no-store" });
      if (r.status === 401) return setSessao("login");
      if (!r.ok) throw new Error();
      const d: { mensagens: Mensagem[] } = await r.json();
      setMsgs(d.mensagens);
      setSessao("ok");
      setErro("");
    } catch {
      setErro("Sem conexão. Tentando de novo...");
    } finally {
      ocupado.current = false;
    }
  }, []);

  // Consulta a cada 5 s e só com a aba visível: poupa comandos do Redis (plano gratuito) sem atrasar a moderação.
  useEffect(() => {
    carregar();
    const iv = setInterval(() => {
      if (!document.hidden) carregar();
    }, 5000);
    const voltou = () => !document.hidden && carregar();
    document.addEventListener("visibilitychange", voltou);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", voltou);
    };
  }, [carregar]);

  const pendentes = msgs.filter((m) => m.status === "pendente").sort((a, b) => a.criadoEm - b.criadoEm); // mais antiga primeiro
  const aprovadas = msgs.filter((m) => m.status === "aprovada").sort((a, b) => (b.aprovadoEm ?? 0) - (a.aprovadoEm ?? 0));
  const reprovadas = msgs.filter((m) => m.status === "reprovada").sort((a, b) => b.criadoEm - a.criadoEm);
  const lista = aba === "pendente" ? pendentes : aba === "aprovada" ? aprovadas : reprovadas;

  // Número de pendentes no título da aba do navegador
  useEffect(() => {
    document.title = `${pendentes.length ? `(${pendentes.length}) ` : ""}Aprovação · VIDA`;
  }, [pendentes.length]);

  async function mudar(id: string, status: Status) {
    // Atualiza a tela na hora; se o servidor recusar, recarrega a verdade.
    setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    try {
      const r = await fetch(`/api/mensagens/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (r.status === 401) return setSessao("login");
      if (!r.ok) throw new Error();
    } catch {
      setErro("Não foi possível salvar. Confira a conexão.");
    }
    carregar();
  }

  // Atalhos de teclado (A / R) para a primeira da fila
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA"].includes(alvo.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (aba !== "pendente" || !pendentes[0] || limpando) return;
      if (e.key.toLowerCase() === "a") mudar(pendentes[0].id, "aprovada");
      if (e.key.toLowerCase() === "r") mudar(pendentes[0].id, "reprovada");
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErroLogin("");
    const r = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (r.ok) {
      setPin("");
      setSessao("checando");
      carregar();
    } else {
      const d = await r.json().catch(() => null);
      setErroLogin(d?.erro || "Não foi possível entrar.");
    }
  }

  async function sair() {
    await fetch("/api/admin/logout", { method: "POST" });
    setSessao("login");
  }

  async function limparTudo() {
    const r = await fetch("/api/admin/limpar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirmar: "LIMPAR" }),
    });
    if (!r.ok) setErro("Não foi possível limpar.");
    setLimpando(0);
    setPalavra("");
    carregar();
  }

  // ---------- Tela de PIN ----------
  if (sessao !== "ok") {
    return (
      <main className="fundo-vida flex min-h-dvh items-center justify-center px-6">
        {sessao === "checando" ? (
          <Estrela8 size={48} className="estrela-respira" />
        ) : (
          <form onSubmit={entrar} className="w-full max-w-xs text-center">
            <Estrela8 size={40} className="mx-auto" />
            <h1 className="mt-4 font-titulo text-[22px] tracking-[0.2em] text-ouro-300">APROVAÇÃO</h1>
            <p className="mt-2 text-[15px] text-creme/80">Digite o PIN para moderar as mensagens.</p>
            <label htmlFor="pin" className="sr-only">PIN</label>
            <input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              className="campo mt-6 text-center text-[24px] tracking-[0.4em]"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoFocus
            />
            {erroLogin && <p role="alert" className="mt-3 text-[15px] text-[#ffb4b4]">{erroLogin}</p>}
            <button type="submit" className="btn-ouro mt-4" disabled={!pin}>Entrar</button>
          </form>
        )}
      </main>
    );
  }

  // ---------- Painel ----------
  return (
    <main className="min-h-dvh bg-vinho-950 pb-24 text-creme">
      <div className="sticky top-0 z-10 border-b border-ouro-500/30 bg-vinho-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Estrela8 size={22} />
            <h1 className="font-titulo text-[17px] tracking-[0.18em] text-ouro-300">APROVAÇÃO</h1>
          </div>
          <div className="flex items-center gap-2 text-[14px]">
            <a className="rounded-md border border-ouro-500/50 px-3 py-2 hover:bg-vinho-800" href="/api/admin/export">Exportar CSV</a>
            <button onClick={sair} className="rounded-md px-3 py-2 text-creme/75 hover:text-creme">Sair</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-3xl gap-1 px-4 pb-2" aria-label="Filtrar mensagens">
          {(["pendente", "aprovada", "reprovada"] as Aba[]).map((a) => {
            const n = a === "pendente" ? pendentes.length : a === "aprovada" ? aprovadas.length : reprovadas.length;
            return (
              <button
                key={a}
                onClick={() => setAba(a)}
                aria-pressed={aba === a}
                className={`flex-1 rounded-md px-2 py-2.5 text-[15px] font-semibold transition ${
                  aba === a ? "bg-ouro-300 text-vinho-900" : "bg-vinho-800 text-creme/85 hover:bg-vinho-700"
                }`}
              >
                {ROTULO[a]} <span className={a === "pendente" && n > 0 && aba !== a ? "rounded-full bg-ouro-300 px-2 text-vinho-900" : ""}>{n}</span>
              </button>
            );
          })}
        </nav>
        {erro && <p role="alert" className="bg-[#4a1520] px-4 py-1.5 text-center text-[13px] text-[#ffd0d0]">{erro}</p>}
      </div>

      <section className="mx-auto mt-4 max-w-3xl space-y-3 px-4" aria-live="polite">
        {lista.length === 0 && (
          <p className="py-16 text-center font-serif text-[24px] text-creme/70">
            {aba === "pendente" ? "Nenhuma mensagem esperando. Tudo em dia." : aba === "aprovada" ? "Nada no telão ainda." : "Nenhuma mensagem reprovada."}
          </p>
        )}
        {lista.map((m, i) => (
          <article
            key={m.id}
            className={`rounded-lg border bg-vinho-900 p-4 ${i === 0 && aba === "pendente" ? "border-ouro-300 shadow-[0_0_24px_rgba(223,188,124,0.2)]" : "border-ouro-500/30"}`}
          >
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-creme/70">
              <span>{hora(m.criadoEm)}</span>
              {m.filtro && <span className="rounded bg-[#7a2a1d] px-2 py-0.5 font-semibold text-[#ffe0c2]">⚠ filtro de palavras</span>}
              {m.teste && <span className="rounded bg-vinho-700 px-2 py-0.5">teste</span>}
              {i === 0 && aba === "pendente" && <span className="rounded bg-ouro-300 px-2 py-0.5 font-bold text-vinho-900">próxima</span>}
            </div>
            <p className="mt-2 break-words font-serif text-[26px] leading-snug">“{m.texto}”</p>
            <p className="mt-1 text-[15px] font-semibold text-ouro-300">{m.nome}</p>

            <div className="mt-4 flex gap-3">
              {aba === "pendente" && (
                <>
                  <button onClick={() => mudar(m.id, "reprovada")} className="flex-1 rounded-md border-2 border-[#e58a8a] py-4 text-[17px] font-extrabold text-[#ffb4b4] active:bg-[#4a1520]">
                    Reprovar {i === 0 && <kbd className="ml-1 hidden rounded bg-vinho-700 px-1.5 text-[12px] sm:inline">R</kbd>}
                  </button>
                  <button onClick={() => mudar(m.id, "aprovada")} className="btn-ouro flex-[1.4] !py-4">
                    Aprovar {i === 0 && <kbd className="ml-1 hidden rounded bg-vinho-900/20 px-1.5 text-[12px] sm:inline">A</kbd>}
                  </button>
                </>
              )}
              {aba === "aprovada" && (
                <button onClick={() => mudar(m.id, "reprovada")} className="flex-1 rounded-md border-2 border-[#e58a8a] py-3 text-[16px] font-bold text-[#ffb4b4] active:bg-[#4a1520]">
                  Tirar do telão
                </button>
              )}
              {aba === "reprovada" && (
                <>
                  <button onClick={() => mudar(m.id, "pendente")} className="flex-1 rounded-md border border-ouro-500/60 py-3 text-[16px] font-semibold hover:bg-vinho-800">
                    Voltar para a fila
                  </button>
                  <button onClick={() => mudar(m.id, "aprovada")} className="btn-ouro flex-1 !py-3">Aprovar</button>
                </>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className="mx-auto mt-12 max-w-3xl px-4">
        <div className="rounded-lg border border-[#e58a8a]/30 p-4">
          <h2 className="text-[15px] font-bold text-[#ffb4b4]">Zona de perigo</h2>
          <p className="mt-1 text-[14px] text-creme/75">Apaga todas as mensagens (pendentes, aprovadas e reprovadas). Use para limpar os testes antes do culto.</p>
          <button onClick={() => setLimpando(1)} className="mt-3 rounded-md border border-[#e58a8a] px-4 py-2.5 text-[15px] font-bold text-[#ffb4b4] hover:bg-[#4a1520]">
            Limpar tudo
          </button>
        </div>
      </section>

      {/* Confirmação dupla */}
      {limpando > 0 && (
        <div role="dialog" aria-modal="true" aria-labelledby="t-limpar" className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 px-6">
          <div className="w-full max-w-sm rounded-lg border border-[#e58a8a] bg-vinho-900 p-5">
            {limpando === 1 ? (
              <>
                <h2 id="t-limpar" className="text-[18px] font-extrabold">Apagar todas as mensagens?</h2>
                <p className="mt-2 text-[15px] text-creme/85">Há {msgs.length} mensagens. Isso não pode ser desfeito.</p>
                <div className="mt-5 flex gap-3">
                  <button onClick={() => setLimpando(0)} className="flex-1 rounded-md border border-ouro-500/60 py-3 font-semibold">Cancelar</button>
                  <button onClick={() => setLimpando(2)} className="flex-1 rounded-md bg-[#b13a3a] py-3 font-bold text-white">Continuar</button>
                </div>
              </>
            ) : (
              <>
                <h2 id="t-limpar" className="text-[18px] font-extrabold">Confirmação final</h2>
                <p className="mt-2 text-[15px] text-creme/85">Para confirmar, digite <b>LIMPAR</b>.</p>
                <label htmlFor="palavra" className="sr-only">Digite LIMPAR</label>
                <input id="palavra" className="campo mt-3 text-center tracking-widest" value={palavra} onChange={(e) => setPalavra(e.target.value)} autoFocus autoComplete="off" />
                <div className="mt-5 flex gap-3">
                  <button onClick={() => { setLimpando(0); setPalavra(""); }} className="flex-1 rounded-md border border-ouro-500/60 py-3 font-semibold">Cancelar</button>
                  <button onClick={limparTudo} disabled={palavra.trim().toUpperCase() !== "LIMPAR"} className="flex-1 rounded-md bg-[#b13a3a] py-3 font-bold text-white disabled:opacity-40">Apagar tudo</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
