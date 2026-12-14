// Limpeza de texto vindo do público: sem HTML, sem caracteres invisíveis, sem quebras.
// (O React já escapa na saída; isto é a segunda camada de defesa e mantém o CSV limpo.)

// Caracteres de controle, zero-width e inversão de direção (usados para esconder/embaralhar texto).
const INVISIVEIS = /[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁠-⁩﻿]/g;

export function limpar(entrada: unknown): string {
  if (typeof entrada !== "string") return "";
  return entrada
    .normalize("NFC")
    .replace(/<[^>]*>/g, " ") // remove tags HTML completas
    .replace(/[<>]/g, "") // sobras de < ou >
    .replace(INVISIVEIS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tamanho em caracteres reais (emoji conta como 1, não como 2). */
export function tamanho(s: string): number {
  return Array.from(s).length;
}
