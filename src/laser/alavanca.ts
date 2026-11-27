// A alavanca de toque do Laser, só as contas: o quanto o dedo se afastou do centro da base vira setas.
// O jogo é de teclado e só conhece oito direções; a tela e os dedos ficam em controles.tsx.

export type Seta = "ArrowLeft" | "ArrowUp" | "ArrowRight" | "ArrowDown";

export interface Ponto {
  x: number;
  y: number;
}

/** Raio da base, em px: até onde o botão acompanha o dedo. */
export const RAIO = 56;
/** Parte do raio em que o dedo ainda não manda nada: tremor não vira movimento. */
export const ZONA_MORTA = 0.2;
/** Com a seta já apertada, ela só solta mais perto do centro: tremor na beira da zona morta não liga e desliga. */
export const ZONA_DE_SOLTAR = 0.12;
/** Fase 2: quanto o dedo sobe ou desce, em px, para trocar uma pista. */
export const PASSO = 30;
/** Folga entre a base e a borda da tela, em px. */
const BORDA = 4;

/**
 * O que a metade esquerda manda em cada fase. Na 1 a nave voa para os oito lados e a seta fica segurada.
 * Nas outras o jogo só reage a aperto novo: na 2 cada passo do dedo troca uma pista, na 3 cada toque é um pulo.
 */
export type Modo = "nave" | "pistas" | "pulo";

export const modoDa = (fase: number): Modo => (fase === 2 ? "pistas" : fase === 3 ? "pulo" : "nave");

const NENHUMA: readonly Seta[] = [];
/** As oito direções, da direita em diante no sentido do relógio (na tela o y cresce para baixo). */
const OITAVOS: readonly (readonly Seta[])[] = [
  ["ArrowRight"],
  ["ArrowRight", "ArrowDown"],
  ["ArrowDown"],
  ["ArrowDown", "ArrowLeft"],
  ["ArrowLeft"],
  ["ArrowLeft", "ArrowUp"],
  ["ArrowUp"],
  ["ArrowUp", "ArrowRight"],
];

/** As setas que o deslocamento do dedo aperta. Dentro da zona morta, nenhuma; `segurando` diz que já havia seta apertada. */
export function setasDe(dx: number, dy: number, segurando = false, raio = RAIO): readonly Seta[] {
  if (Math.hypot(dx, dy) < raio * (segurando ? ZONA_DE_SOLTAR : ZONA_MORTA)) return NENHUMA;
  const oitavo = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return OITAVOS[(oitavo + OITAVOS.length) % OITAVOS.length];
}

/** Onde o botão fica: segue o dedo e para na borda da base. */
export function botaoEm(dx: number, dy: number, raio = RAIO): Ponto {
  const longe = Math.hypot(dx, dy);
  if (longe <= raio) return { x: dx, y: dy };
  return { x: (dx * raio) / longe, y: (dy * raio) / longe };
}

/** O que soltar e o que apertar para sair de um conjunto de setas e chegar a outro. */
export function trocar(antes: readonly Seta[], depois: readonly Seta[]) {
  return { soltar: antes.filter((seta) => !depois.includes(seta)), apertar: depois.filter((seta) => !antes.includes(seta)) };
}

/**
 * Onde a base nasce, em px da zona: no dedo, mas inteira na tela. Colado na borda de baixo, de cima ou da
 * esquerda ela nasce para dentro, e o botão já sai deslocado para o lado da borda, que é onde o dedo está.
 * À direita a zona acaba no meio da tela e a base pode passar.
 */
export function nascerEm(dedo: Ponto, alturaDaZona: number, raio = RAIO): Ponto {
  const folga = raio + BORDA;
  return { x: Math.max(folga, dedo.x), y: Math.max(folga, Math.min(dedo.y, alturaDaZona - folga)) };
}

/** Fase 2: o vaivém do dedo desde a última troca de pista. `alto` é o ponto mais acima (o menor y), `baixo` o mais abaixo. */
export interface Vaivem {
  alto: number;
  baixo: number;
}

export const vaivemEm = (y: number): Vaivem => ({ alto: y, baixo: y });

/**
 * Fase 2: o dedo andou até `y`. Cada PASSO a contar de onde ele virou vale uma pista (negativo sobe,
 * positivo desce). Subir mais pede outro passo inteiro; voltar conta do ponto mais longe a que o dedo chegou.
 */
export function andar(v: Vaivem, y: number, passo = PASSO): { pistas: number; vaivem: Vaivem } {
  if (y <= v.baixo - passo) {
    const pistas = Math.floor((v.baixo - y) / passo);
    return { pistas: -pistas, vaivem: { alto: y, baixo: v.baixo - pistas * passo } };
  }
  if (y >= v.alto + passo) {
    const pistas = Math.floor((y - v.alto) / passo);
    return { pistas, vaivem: { alto: v.alto + pistas * passo, baixo: y } };
  }
  return { pistas: 0, vaivem: { alto: Math.min(v.alto, y), baixo: Math.max(v.baixo, y) } };
}

/** A base acompanha o dedo que passou da borda dela: o botão nunca fica para trás. Devolve o novo centro, num eixo. */
export const arrastar = (centro: number, dedo: number, raio = RAIO) => dedo - Math.max(-raio, Math.min(dedo - centro, raio));

/**
 * Dedo que encostou e nunca saiu do lugar (a mão apoiada na quina) não segura a alavanca:
 * o próximo toque fica com ela.
 */
export const estaParado = (longe: number, raio = RAIO) => longe < raio * ZONA_MORTA;
