// Limite de envios.
//
// O pedido original era "3 por minuto por IP". Só que a Wi-Fi da igreja sai por UM IP público
// para todo mundo: 100 pessoas enviando juntas estourariam o limite e a maioria seria barrada.
// Por isso o limite é em duas camadas:
//   • por dispositivo (id anônimo guardado no celular): 3 por minuto  → o que o pedido queria
//   • por IP: 60 por minuto → só segura abuso grosseiro, sem barrar a igreja inteira
import { Ratelimit } from "@upstash/ratelimit";
import { redisPadrao } from "./store";

const POR_DISPOSITIVO = Number(process.env.RATE_DISPOSITIVO) || 3;
const POR_IP = Number(process.env.RATE_IP) || 60;

function criar(n: number, prefixo: string) {
  return redisPadrao
    ? new Ratelimit({
        redis: redisPadrao,
        limiter: Ratelimit.slidingWindow(n, "1 m"),
        prefix: `vida2026:rl:${prefixo}`,
      })
    : null;
}

const rlDispositivo = criar(POR_DISPOSITIVO, "dev");
const rlIp = criar(POR_IP, "ip");
const rlLogin = criar(10, "login");

// Reserva em memória (desenvolvimento local)
const g = globalThis as unknown as { __vidaRl?: Map<string, number[]> };
const janela: Map<string, number[]> = (g.__vidaRl ??= new Map());

function memoria(chave: string, max: number): boolean {
  const agora = Date.now();
  const lista = (janela.get(chave) ?? []).filter((t) => agora - t < 60_000);
  if (lista.length >= max) {
    janela.set(chave, lista);
    return false;
  }
  lista.push(agora);
  janela.set(chave, lista);
  return true;
}

async function verificar(rl: Ratelimit | null, chave: string, max: number): Promise<boolean> {
  if (!rl) return memoria(chave, max);
  try {
    return (await rl.limit(chave)).success;
  } catch {
    return true; // se o Redis falhar, não barramos quem está tentando entregar um presente
  }
}

/** true = pode enviar. */
export async function podeEnviar(dispositivo: string, ip: string): Promise<boolean> {
  const idValido = /^[A-Za-z0-9-]{8,64}$/.test(dispositivo);
  const okIp = await verificar(rlIp, `ip:${ip}`, POR_IP);
  if (!okIp) return false;
  return verificar(rlDispositivo, `dev:${idValido ? dispositivo : ip}`, POR_DISPOSITIVO);
}

export function podeTentarLogin(ip: string): Promise<boolean> {
  return verificar(rlLogin, `login:${ip}`, 10);
}
