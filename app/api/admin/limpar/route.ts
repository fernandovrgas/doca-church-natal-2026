import { NextResponse } from "next/server";
import { autorizado } from "@/lib/auth";
import { limpar } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Apaga as mensagens. A confirmação dupla fica na tela; aqui exigimos a palavra LIMPAR no corpo
 *  (protege contra um clique ou chamada acidental). `apenasTestes` apaga só as do script de seed. */
export async function POST(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  let corpo: { confirmar?: string; apenasTestes?: boolean } = {};
  try {
    corpo = await req.json();
  } catch {}
  if (corpo.confirmar !== "LIMPAR") {
    return NextResponse.json({ erro: "Confirmação ausente." }, { status: 400 });
  }
  const apagadas = await limpar(corpo.apenasTestes === true);
  return NextResponse.json({ ok: true, apagadas });
}
