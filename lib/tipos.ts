// Tipos compartilhados entre servidor e telas.

/** pendente = aguardando aprovação · aprovada = aparece no telão · reprovada = nunca aparece */
export type Status = "pendente" | "aprovada" | "reprovada";

export const STATUS_VALIDOS: Status[] = ["pendente", "aprovada", "reprovada"];

export interface Mensagem {
  id: string;
  texto: string;
  nome: string;
  criadoEm: number; // ms desde 1970
  status: Status;
  aprovadoEm?: number; // momento da aprovação; é o que o telão usa em ?desde=
  filtro?: boolean; // o filtro de palavrões marcou esta mensagem (só um aviso para quem modera)
  teste?: boolean; // criada pelo script de seed
}

/** O que o telão recebe: nada além do necessário. */
export interface MensagemPublica {
  id: string;
  texto: string;
  nome: string;
  aprovadoEm: number;
}

export const MAX_TEXTO = 180;
export const MAX_NOME = 30;
export const NOME_PADRAO = "Alguém da Doca";
