import { NextResponse } from "next/server";
import { autorizado } from "@/lib/auth";
import { todas } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Célula de CSV segura: aspas escapadas e, se começar com = + - @, o Excel não a trata como fórmula. */
function celula(v: string): string {
  let s = v;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const fmt = (ms?: number) =>
  ms ? new Date(ms).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";

/** CSV de todas as mensagens (com o status), para o acompanhamento pastoral. */
export async function GET(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });

  const lista = (await todas()).sort((a, b) => a.criadoEm - b.criadoEm);
  const linhas = [
    ["id", "enviada_em", "nome", "mensagem", "status", "aprovada_em", "filtro_palavras", "teste"].join(","),
    ...lista.map((m) =>
      [
        celula(m.id),
        celula(fmt(m.criadoEm)),
        celula(m.nome),
        celula(m.texto),
        celula(m.status),
        celula(fmt(m.aprovadoEm)),
        celula(m.filtro ? "sim" : "não"),
        celula(m.teste ? "sim" : "não"),
      ].join(","),
    ),
  ];
  // BOM no começo para o Excel abrir os acentos corretamente.
  return new NextResponse("﻿" + linhas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="presentes-vida-2026.csv"',
      "Cache-Control": "no-store",
    },
  });
}
