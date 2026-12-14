// Camada de dados. Produção: Upstash Redis. Desenvolvimento sem Redis: memória do processo.
//
// Chaves (todas com o prefixo vida2026:):
//   vida2026:msg:<id>     hash  → id, texto, nome, criadoEm, status, aprovadoEm?, filtro?, teste?
//   vida2026:msgs         zset  → todas as mensagens, score = criadoEm
//   vida2026:aprovadas    zset  → só as aprovadas, score = aprovadoEm (é o que o telão consulta)
import { Redis } from "@upstash/redis";
import { randomBytes } from "crypto";
import type { Mensagem, MensagemPublica, Status } from "./tipos";

const P = "vida2026:";
const kMsg = (id: string) => `${P}msg:${id}`;
const K_TODAS = `${P}msgs`;
const K_APROV = `${P}aprovadas`;

// A integração do Marketplace injeta KV_REST_API_*; o Upstash "puro" usa UPSTASH_REDIS_REST_*.
const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_REDIS = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const usaRedis = !!(URL_REDIS && TOKEN_REDIS);


/** Cliente que devolve sempre texto puro (assim "123" continua "123" e não vira número). */
const redis = usaRedis
  ? new Redis({ url: URL_REDIS!, token: TOKEN_REDIS!, automaticDeserialization: false })
  : null;

/** Cliente padrão, usado pelo @upstash/ratelimit. */
export const redisPadrao = usaRedis ? new Redis({ url: URL_REDIS!, token: TOKEN_REDIS! }) : null;

export function novoId(): string {
  return randomBytes(5).toString("hex");
}

// ---------- conversão hash <-> Mensagem ----------

function paraHash(m: Mensagem): Record<string, string> {
  const h: Record<string, string> = {
    id: m.id,
    texto: m.texto,
    nome: m.nome,
    criadoEm: String(m.criadoEm),
    status: m.status,
  };
  if (m.aprovadoEm) h.aprovadoEm = String(m.aprovadoEm);
  if (m.filtro) h.filtro = "1";
  if (m.teste) h.teste = "1";
  return h;
}

/** Com automaticDeserialization desligado, o Upstash devolve o hgetall como lista solta [campo, valor, ...]
 *  em vez de objeto. Aceitamos os dois formatos. */
function paraObjeto(h: unknown): Record<string, unknown> | null {
  if (!h) return null;
  if (Array.isArray(h)) {
    const o: Record<string, unknown> = {};
    for (let i = 0; i + 1 < h.length; i += 2) o[String(h[i])] = h[i + 1];
    return o;
  }
  return h as Record<string, unknown>;
}

function deHash(bruto: unknown): Mensagem | null {
  const h = paraObjeto(bruto);
  if (!h || !h.id) return null;
  return {
    id: String(h.id),
    texto: String(h.texto ?? ""),
    nome: String(h.nome ?? ""),
    criadoEm: Number(h.criadoEm) || 0,
    status: (h.status as Status) ?? "pendente",
    aprovadoEm: h.aprovadoEm ? Number(h.aprovadoEm) : undefined,
    filtro: h.filtro === "1",
    teste: h.teste === "1",
  };
}

export function publica(m: Mensagem): MensagemPublica {
  return { id: m.id, texto: m.texto, nome: m.nome, aprovadoEm: m.aprovadoEm ?? 0 };
}

// ---------- memória (só para desenvolvimento local) ----------

const g = globalThis as unknown as { __vidaMem?: Map<string, Mensagem> };
const _mem: Map<string, Mensagem> = (g.__vidaMem ??= new Map());

/** Memória só existe fora da Vercel. Na Vercel, sem Redis, falhamos alto em vez de perder mensagens em silêncio
 *  (cada função serverless teria a sua memória). O erro só dispara no uso, não na importação (o build precisa passar). */
function memoria(): Map<string, Mensagem> {
  if (process.env.VERCEL) throw new Error("Redis não configurado: faltam KV_REST_API_URL e KV_REST_API_TOKEN.");
  return _mem;
}

// ---------- operações ----------

async function lerVarias(ids: string[]): Promise<Mensagem[]> {
  if (!ids.length) return [];
  if (!redis) return ids.map((i) => memoria().get(i)).filter((m): m is Mensagem => !!m);
  const p = redis.pipeline();
  ids.forEach((id) => p.hgetall(kMsg(id)));
  const res = (await p.exec()) as unknown[];
  return res.map(deHash).filter((m): m is Mensagem => !!m);
}

export async function criar(m: Mensagem): Promise<void> {
  if (!redis) {
    memoria().set(m.id, m);
    return;
  }
  const p = redis.pipeline();
  p.hset(kMsg(m.id), paraHash(m));
  p.zadd(K_TODAS, { score: m.criadoEm, member: m.id });
  await p.exec();
}

export async function obter(id: string): Promise<Mensagem | null> {
  if (!redis) return memoria().get(id) ?? null;
  return deHash(await redis.hgetall(kMsg(id)));
}

/** Muda o status. Ao aprovar, grava o momento da aprovação (o telão busca por ele). */
export async function definirStatus(id: string, status: Status): Promise<Mensagem | null> {
  const atual = await obter(id);
  if (!atual) return null;
  if (atual.status === status) return atual;

  if (!redis) {
    atual.status = status;
    atual.aprovadoEm = status === "aprovada" ? Date.now() : undefined;
    return atual;
  }
  const p = redis.pipeline();
  if (status === "aprovada") {
    const t = Date.now();
    p.hset(kMsg(id), { status, aprovadoEm: String(t) });
    p.zadd(K_APROV, { score: t, member: id });
    atual.aprovadoEm = t;
  } else {
    p.hset(kMsg(id), { status });
    p.hdel(kMsg(id), "aprovadoEm");
    p.zrem(K_APROV, id);
    atual.aprovadoEm = undefined;
  }
  await p.exec();
  atual.status = status;
  return atual;
}

/** Para o telão: as aprovadas depois de `desde` + a lista de ids aprovados agora (para remover as que saíram). */
export async function aprovadasDesde(desde: number): Promise<{ novas: MensagemPublica[]; ids: string[] }> {
  if (!redis) {
    const aprov = [...memoria().values()]
      .filter((m) => m.status === "aprovada" && m.aprovadoEm)
      .sort((a, b) => a.aprovadoEm! - b.aprovadoEm!);
    return {
      novas: aprov.filter((m) => m.aprovadoEm! > desde).map(publica),
      ids: aprov.map((m) => m.id),
    };
  }
  const [idsNovos, idsTodos] = await Promise.all([
    redis.zrange<string[]>(K_APROV, `(${desde}`, "+inf", { byScore: true }),
    redis.zrange<string[]>(K_APROV, 0, -1),
  ]);
  const msgs = await lerVarias(idsNovos);
  return {
    novas: msgs.filter((m) => m.status === "aprovada").map(publica),
    ids: idsTodos,
  };
}

/** Para o painel: todas, da mais antiga para a mais nova (a tela reordena). */
export async function todas(): Promise<Mensagem[]> {
  if (!redis) return [...memoria().values()].sort((a, b) => a.criadoEm - b.criadoEm);
  const ids = await redis.zrange<string[]>(K_TODAS, 0, -1);
  return lerVarias(ids);
}

/** Apaga tudo (ou só as de teste). Devolve quantas foram apagadas. */
export async function limpar(apenasTestes: boolean): Promise<number> {
  const lista = await todas();
  const alvo = apenasTestes ? lista.filter((m) => m.teste) : lista;
  if (!redis) {
    alvo.forEach((m) => memoria().delete(m.id));
    return alvo.length;
  }
  if (!alvo.length) return 0;
  const p = redis.pipeline();
  alvo.forEach((m) => {
    p.del(kMsg(m.id));
    p.zrem(K_TODAS, m.id);
    p.zrem(K_APROV, m.id);
  });
  await p.exec();
  return alvo.length;
}
