import { NextResponse } from "next/server";
import { autorizado, ipDe } from "@/lib/auth";
import { podeEnviar } from "@/lib/limite";
import { temPalavrao } from "@/lib/profanidade";
import { limpar, tamanho } from "@/lib/sanitiza";
import { aprovadasDesde, criar, novoId } from "@/lib/store";
import { MAX_NOME, MAX_TEXTO, NOME_PADRAO } from "@/lib/tipos";

export const dynamic = "force-dynamic";

const SEM_CACHE = { "Cache-Control": "no-store" };

/** POST: uma pessoa entrega o presente. A mensagem nasce SEMPRE como "pendente". */
export async function POST(req: Request) {
  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }

  // Isca para robôs: o campo "website" é invisível para pessoas. Se veio preenchido, finge sucesso.
  if (typeof corpo.website === "string" && corpo.website.length > 0) {
    return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
  }

  // Quem tem o PIN (scripts de teste) pode marcar a mensagem como teste e escapar do limite.
  const modoTeste = corpo.teste === true && autorizado(req);

  if (!modoTeste) {
    const dispositivo = typeof corpo.dispositivo === "string" ? corpo.dispositivo : "";
    if (!(await podeEnviar(dispositivo, ipDe(req)))) {
      return NextResponse.json(
        { erro: "Muitos envios seguidos. Espere um instante e tente de novo." },
        { status: 429, headers: SEM_CACHE },
      );
    }
  }

  const texto = limpar(corpo.texto);
  const nome = limpar(corpo.nome) || NOME_PADRAO;

  if (tamanho(texto) < 2) {
    return NextResponse.json({ erro: "Escreva sua mensagem para Jesus." }, { status: 400 });
  }
  if (tamanho(texto) > MAX_TEXTO || tamanho(nome) > MAX_NOME) {
    return NextResponse.json(
      { erro: `A mensagem aceita até ${MAX_TEXTO} caracteres e o nome até ${MAX_NOME}.` },
      { status: 400 },
    );
  }

  await criar({
    id: novoId(),
    texto,
    nome,
    criadoEm: Date.now(),
    status: "pendente",
    filtro: temPalavrao(`${texto} ${nome}`),
    teste: modoTeste,
  });

  // A pessoa sempre vê a mesma tela de sucesso, o filtro nunca é revelado.
  return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
}

/** GET ?desde=<ms>: o telão busca só o que foi aprovado depois de `desde`.
 *  `ids` traz todos os ids aprovados agora, para o telão remover o que foi retirado depois. */
export async function GET(req: Request) {
  const desde = Math.max(0, Number(new URL(req.url).searchParams.get("desde")) || 0);
  const { novas, ids } = await aprovadasDesde(desde);
  return NextResponse.json({ mensagens: novas, ids, total: ids.length }, { headers: SEM_CACHE });
}
