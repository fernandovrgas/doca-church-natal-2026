import { NextResponse } from "next/server";
import { autorizado } from "@/lib/auth";
import { definirStatus } from "@/lib/store";
import { STATUS_VALIDOS, type Status } from "@/lib/tipos";

export const dynamic = "force-dynamic";

/** PATCH: aprova, reprova ou devolve para a fila. Exige o PIN (cookie de sessão ou cabeçalho x-admin-pin). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!autorizado(req)) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });

  const { id } = await ctx.params;
  let corpo: { status?: string };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }
  if (!STATUS_VALIDOS.includes(corpo.status as Status)) {
    return NextResponse.json({ erro: "Status inválido." }, { status: 400 });
  }

  const msg = await definirStatus(id, corpo.status as Status);
  if (!msg) return NextResponse.json({ erro: "Mensagem não encontrada." }, { status: 404 });
  return NextResponse.json({ ok: true, mensagem: msg }, { headers: { "Cache-Control": "no-store" } });
}
