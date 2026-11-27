// A vibração do aparelho. Só o Android tem; o iPhone e o computador ficam quietos, sem erro.

export const VIBRA = {
  /** Um toque seco: acertou. */
  abate: 25,
  /** Um pouco mais: levou dano. */
  batida: 70,
  /** Dois tempos, o segundo comprido: a nave explodiu. */
  morte: [140, 70, 320],
} as const;

export function vibrar(padrao: number | readonly number[]) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(typeof padrao === "number" ? padrao : [...padrao]);
}
