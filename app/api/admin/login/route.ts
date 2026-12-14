import { NextResponse } from "next/server";
import { COOKIE_ADMIN, ipDe, pinConfigurado, pinValido, tokenSessao } from "@/lib/auth";
import { podeTentarLogin } from "@/lib/limite";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!pinConfigurado()) {
    return NextResponse.json({ erro: "ADMIN_PIN não está configurado no servidor." }, { status: 500 });
  }
  if (!(await podeTentarLogin(ipDe(req)))) {
    return NextResponse.json({ erro: "Muitas tentativas. Aguarde um minuto." }, { status: 429 });
  }
  let corpo: { pin?: unknown } = {};
  try {
    corpo = await req.json();
  } catch {}
  if (!pinValido(corpo.pin)) {
    return NextResponse.json({ erro: "PIN incorreto." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  // Cookie de sessão: sem maxAge, some quando o navegador é fechado.
  res.cookies.set(COOKIE_ADMIN, tokenSessao(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res;
}
