import { NextResponse } from "next/server";
import { autorizado } from "@/lib/auth";
import { todas } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Lista completa para o painel de aprovação. */
export async function GET(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  return NextResponse.json({ mensagens: await todas() }, { headers: { "Cache-Control": "no-store" } });
}
