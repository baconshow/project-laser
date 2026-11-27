import { describe, expect, test } from "vitest";
import { abater, comecar, contaDistancia, deixarPassar, encerrar, morrer, pontosDe, voar, ZERADO } from "./placar";

const JOGANDO = comecar(ZERADO, 1);

describe("placar do Laser", () => {
  test("nave pequena vale 100 e grande vale 500", () => {
    expect(pontosDe("enemy_chicken_ship")).toBe(100);
    expect(pontosDe("enemy_biggy_ship_a")).toBe(500);
    expect(pontosDe("tipo_que_nao_existe")).toBe(100);
  });

  test("soma abates e anos-luz", () => {
    const p = voar(abater(abater(JOGANDO, "enemy_chicken_ship"), "enemy_biggy_ship_a"), 30);
    expect(p).toMatchObject({ abates: 2, porAbate: 600, total: 720 });
    expect(p.anosLuz).toBeCloseTo(3);
  });

  test("um minuto de voo dá 6 anos-luz, e ficar vivo rende 4 pontos por segundo", () => {
    const p = voar(JOGANDO, 60);
    expect(p.anosLuz).toBeCloseTo(6);
    expect(voar(JOGANDO, 61).total).toBe(240);
  });

  test("o placar anterior não muda: cada passo devolve um novo", () => {
    const antes = { ...JOGANDO };
    abater(JOGANDO, "enemy_portal");
    voar(JOGANDO, 5);
    deixarPassar(JOGANDO, "enemy_chicken_ship");
    morrer(JOGANDO);
    expect(JOGANDO).toEqual(antes);
  });

  test("segurar um botão conta distância; parado há 4 s, não", () => {
    expect(contaDistancia(1, 60_000)).toBe(true);
    expect(contaDistancia(0, 3999)).toBe(true);
    expect(contaDistancia(0, 4000)).toBe(false);
    expect(contaDistancia(0, Infinity)).toBe(false);
  });

  test("tempo negativo não tira pontos", () => {
    expect(voar(JOGANDO, -3).total).toBe(0);
  });

  test("só conta como passou o inimigo que o tiro derruba", () => {
    const tipos = ["enemy_chicken_ship", "enemy_biggy_ship_a", "enemy_suicide_bot", "slug_pew", "brawler_old", "enemy_meteor_2", "enemy_portal", undefined];
    expect(tipos.reduce(deixarPassar, JOGANDO).passaram).toBe(5);
  });

  test("antes da primeira partida nada conta", () => {
    expect(voar(abater(deixarPassar(ZERADO, "slug_pew"), "slug_pew"), 9)).toEqual(ZERADO);
  });

  test("depois da morte nada mais conta, e morrer duas vezes é morrer uma", () => {
    const morto = morrer(abater(JOGANDO, "enemy_suicide_bot"));
    expect(morto.valendo).toBe(false);
    expect(morrer(morto)).toBe(morto);
    expect(voar(deixarPassar(abater(morto, "enemy_chicken_ship"), "enemy_chicken_ship"), 20)).toBe(morto);
    expect(morto).toMatchObject({ abates: 1, total: 150 });
  });

  test("jogar de novo zera", () => {
    const morto = encerrar(morrer(voar(abater(JOGANDO, "enemy_chicken_ship"), 30)), 1);
    expect(comecar(morto, 1)).toEqual({ ...ZERADO, fase: 1, valendo: true });
  });

  test("vencer a fase 1 e começar outra partida também zera", () => {
    const venceu = encerrar(abater(JOGANDO, "enemy_chicken_ship"), 0);
    expect(comecar(venceu, 1).total).toBe(0);
  });

  test("a fase seguinte de quem não morreu continua a conta", () => {
    const passagem = encerrar(deixarPassar(abater(JOGANDO, "enemy_biggy_ship_a"), "enemy_chicken_ship"), 2);
    expect(passagem.valendo).toBe(false);
    expect(comecar(passagem, 2)).toMatchObject({ fase: 2, valendo: true, abates: 1, passaram: 1, total: 500 });
  });

  test("o chefe da fase 3 é outra cena com o mesmo número, e a conta continua", () => {
    const fase3 = abater(abater(comecar(ZERADO, 3), "brawler_old"), "brawler_old");
    const chefe = comecar(encerrar(fase3, 2), 3);
    expect(chefe).toMatchObject({ fase: 3, valendo: true, abates: 2, total: 600 });
    // Morrer para o chefe e tentar de novo zera, como em qualquer fase.
    expect(comecar(encerrar(morrer(chefe), 1), 3).total).toBe(0);
    // Vencer a fase e abrir a mesma de novo não é passagem: zera.
    expect(comecar(encerrar(fase3, 0), 3).total).toBe(0);
  });

  test("meteoro derrubado com foguete vale 25", () => {
    expect(abater(JOGANDO, "enemy_meteor_2")).toMatchObject({ abates: 1, total: 25 });
  });

  test("quem morreu na fase 2 recomeça do zero", () => {
    const morto = encerrar(morrer(abater(comecar(encerrar(JOGANDO, 2), 2), "slug_pew")), 1);
    expect(comecar(morto, 2)).toEqual({ ...ZERADO, fase: 2, valendo: true });
  });
});
