// Acesso do painel /admin: PIN (variável ADMIN_PIN) → cookie de sessão assinado.
// O cookie não guarda o PIN: guarda um HMAC derivado dele. Trocar o PIN invalida as sessões antigas.
import { createHmac, timingSafeEqual } from "crypto";

export const COOKIE_ADMIN = "vida_admin";

function igual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

export function pinConfigurado(): boolean {
  return !!process.env.ADMIN_PIN;
}

export function pinValido(tentativa: unknown): boolean {
  const pin = process.env.ADMIN_PIN;
  return !!pin && typeof tentativa === "string" && igual(tentativa, pin);
}

export function tokenSessao(): string {
  const pin = process.env.ADMIN_PIN ?? "";
  return createHmac("sha256", pin).update("vida2026:admin").digest("hex");
}

function lerCookie(req: Request, nome: string): string {
  const todos = req.headers.get("cookie") ?? "";
  for (const parte of todos.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === nome) return v.join("=");
  }
  return "";
}

/** Autorizado = cookie de sessão válido OU cabeçalho x-admin-pin (usado pelos scripts de teste). */
export function autorizado(req: Request): boolean {
  if (!pinConfigurado()) return false;
  const cabecalho = req.headers.get("x-admin-pin");
  if (cabecalho && pinValido(cabecalho)) return true;
  const cookie = lerCookie(req, COOKIE_ADMIN);
  return !!cookie && igual(cookie, tokenSessao());
}

export function ipDe(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "anonimo";
}
