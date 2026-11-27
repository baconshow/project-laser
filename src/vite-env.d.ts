/// <reference types="vite/client" />

/** Montado pelo plugin `jogo` em vite.config.ts, a partir do que `npm run jogo` deixou em public/laser. */
declare module "virtual:jogo" {
  /** A pasta de versão do build baixado, ou null sem o jogo. */
  export const versao: string | null;
  /** O endereço da letra de 8 bits do jogo, ou null sem ela. */
  export const letra: string | null;
}
