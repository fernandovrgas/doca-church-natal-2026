// Filtro básico de palavrões em português.
// Ele NÃO bloqueia nada: só marca a mensagem com um aviso "⚠ filtro" na tela de aprovação.
// Quem decide é sempre a pessoa que modera.

const PALAVROES = [
  "porra", "caralho", "carai", "merda", "bosta", "puta", "puto", "putaria",
  "foda", "fodase", "foder", "fodido", "fodida", "buceta", "bucetao", "xereca",
  "xota", "piroca", "pica", "rola", "punheta", "cuzao", "cuzo", "arrombado",
  "arrombada", "viado", "viadinho", "otario", "otaria", "babaca", "corno",
  "vagabundo", "vagabunda", "vadia", "desgraca", "desgracado", "idiota",
  "imbecil", "retardado", "fdp", "vsf", "vtnc", "pqp", "krl", "cacete",
  "escroto", "escrota", "nazista", "estupro", "estuprador",
];

// Expressões com mais de uma palavra.
const EXPRESSOES = ["filho da puta", "filha da puta", "vai se foder", "vai tomar no cu", "pau no cu", "toma no cu"];

/** minúsculas, sem acento, troca "l33t" (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s) e junta letras repetidas. */
function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[0]/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/(.)\1{2,}/g, "$1$1") // "merdaaaa" → "merdaa"
    .replace(/(.)\1/g, "$1") // "caralho" e "caralhoo" viram a mesma coisa
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SET = new Set(PALAVROES.map(normalizar));
const EXPR = EXPRESSOES.map(normalizar);

export function temPalavrao(texto: string): boolean {
  const n = normalizar(texto);
  if (EXPR.some((e) => n.includes(e))) return true;
  // "cu" sozinho como palavra (evita pegar "cultura", "cuidado")
  const palavras = n.split(" ");
  if (palavras.includes("cu")) return true;
  return palavras.some((p) => SET.has(p));
}
