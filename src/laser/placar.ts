// Pontos do Project Laser. O jogo não conta nada: ele avisa o que acontece por eventos na janela
// (laser:inicio, abate, passou, tempo, morte, fim), postos por scripts/lib/laser-avisos.mjs, e a conta é esta.

const PONTOS: Record<string, number> = {
  enemy_chicken_ship: 100,
  enemy_biggy_ship_a: 500,
  enemy_portal: 300,
  enemy_special_black_hole: 400,
  enemy_suicide_bot: 150,
  enemy_meteor_1: 25,
  enemy_meteor_2: 25,
  enemy_meteor_3: 25,
  slug_pew: 150,
  slug_boxing: 200,
  slug_cyclops: 300,
  brawler_young: 100,
  brawler_shooter: 200,
  brawler_old: 300,
};
const PADRAO = 100;
/**
 * Um segundo de voo rende isto em anos-luz: o décimo do placar vira uma vez por segundo, dá para ler.
 * Eram 0,4, e uma partida de um minuto fechava com 22.
 */
const ANOS_LUZ_POR_SEGUNDO = 0.1;
/** Cada ano-luz inteiro também pontua. Com a distância quatro vezes mais lenta, ficar vivo rende o mesmo por segundo. */
const PONTOS_POR_ANO_LUZ = 40;
/** Sem mexer em nada por este tempo, a distância para de contar: conversa do jogo não dá ponto. */
const PARADO_MS = 4000;
/** Desfechos de fase que o jogo avisa em laser:fim: o jogador morreu, ou saiu pela passagem. */
const MORREU = 1;
const PASSAGEM = 2;
/**
 * Quem o tiro comum derruba. Só estes contam como "passaram": meteoro só cai com foguete e portal
 * não tem vida, e desviar deles é jogar certo.
 */
const DERRUBAVEL = /^(enemy_chicken_ship|enemy_biggy_ship_a|enemy_suicide_bot|slug_|brawler_)/;

export interface Placar {
  /** 0 antes da primeira partida; depois 1 nave, 2 lesmas, 3 plataforma. */
  fase: number;
  /** A partida está valendo. Depois da morte ou do fim da fase, o que ainda acontece na tela não conta. */
  valendo: boolean;
  /** A fase acabou sem morte: a seguinte continua a mesma conta. */
  seguiu: boolean;
  /** Acabou pela passagem. Na fase 3 ela leva ao chefe, que é outra cena com o mesmo número de fase. */
  passagem: boolean;
  abates: number;
  passaram: number;
  porAbate: number;
  anosLuz: number;
  total: number;
}

export const ZERADO: Placar = { fase: 0, valendo: false, seguiu: false, passagem: false, abates: 0, passaram: 0, porAbate: 0, anosLuz: 0, total: 0 };

export const pontosDe = (tipo: string | undefined) => PONTOS[tipo ?? ""] ?? PADRAO;

/** Segurar um botão é jogar, mesmo que o aparelho não repita o aviso da tecla. */
export const contaDistancia = (teclasApertadas: number, msDesdeOGesto: number) => teclasApertadas > 0 || msDesdeOGesto < PARADO_MS;

const somar = (p: Placar): Placar => ({ ...p, total: p.porAbate + Math.floor(p.anosLuz) * PONTOS_POR_ANO_LUZ });

const continua = (p: Placar, fase: number) => p.seguiu && (fase > p.fase || (p.passagem && fase === p.fase));

/** Fase aberta. Partida nova e "jogar de novo" zeram; fase seguinte de quem não morreu, e o chefe da fase 3, continuam a conta. */
export const comecar = (p: Placar, fase: number): Placar =>
  continua(p, fase) ? { ...p, fase, valendo: true, seguiu: false, passagem: false } : { ...ZERADO, fase, valendo: true };

export const abater = (p: Placar, tipo: string | undefined): Placar =>
  p.valendo ? somar({ ...p, abates: p.abates + 1, porAbate: p.porAbate + pontosDe(tipo) }) : p;

/** Inimigo saiu vivo pela borda da tela. */
export const deixarPassar = (p: Placar, tipo: string | undefined): Placar =>
  p.valendo && DERRUBAVEL.test(tipo ?? "") ? { ...p, passaram: p.passaram + 1 } : p;

export const voar = (p: Placar, segundos: number): Placar =>
  p.valendo ? somar({ ...p, anosLuz: p.anosLuz + Math.max(0, segundos) * ANOS_LUZ_POR_SEGUNDO }) : p;

export const morrer = (p: Placar): Placar => (p.valendo ? { ...p, valendo: false, seguiu: false, passagem: false } : p);

/** A cena da fase vai trocar. `desfecho` é o do jogo: 0 venceu, 1 morreu, 2 passagem secreta, 3 final. */
export const encerrar = (p: Placar, desfecho: number | undefined): Placar =>
  p.valendo ? { ...p, valendo: false, seguiu: desfecho !== MORREU, passagem: desfecho === PASSAGEM } : p;
