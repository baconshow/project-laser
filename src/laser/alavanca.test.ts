import { describe, expect, test } from "vitest";
import { andar, arrastar, botaoEm, estaParado, modoDa, nascerEm, PASSO, RAIO, setasDe, trocar, vaivemEm, ZONA_DE_SOLTAR, ZONA_MORTA } from "./alavanca";

describe("alavanca do Laser", () => {
  test("dentro da zona morta não aperta nada", () => {
    expect(setasDe(0, 0)).toEqual([]);
    expect(setasDe(RAIO * ZONA_MORTA - 1, 0)).toEqual([]);
    expect(setasDe(RAIO * ZONA_MORTA, 0)).toEqual(["ArrowRight"]);
  });

  test("as quatro direções retas", () => {
    expect(setasDe(40, 0)).toEqual(["ArrowRight"]);
    expect(setasDe(-40, 0)).toEqual(["ArrowLeft"]);
    expect(setasDe(0, -40)).toEqual(["ArrowUp"]);
    expect(setasDe(0, 40)).toEqual(["ArrowDown"]);
  });

  test("as quatro diagonais apertam duas setas", () => {
    expect([...setasDe(30, -30)].sort()).toEqual(["ArrowRight", "ArrowUp"]);
    expect([...setasDe(30, 30)].sort()).toEqual(["ArrowDown", "ArrowRight"]);
    expect([...setasDe(-30, 30)].sort()).toEqual(["ArrowDown", "ArrowLeft"]);
    expect([...setasDe(-30, -30)].sort()).toEqual(["ArrowLeft", "ArrowUp"]);
  });

  test("cada direção vale um oitavo da volta: a diagonal começa a 22,5 graus", () => {
    const em = (graus: number) => setasDe(40 * Math.cos((graus * Math.PI) / 180), 40 * Math.sin((graus * Math.PI) / 180));
    expect(em(22)).toEqual(["ArrowRight"]);
    expect(em(23)).toEqual(["ArrowRight", "ArrowDown"]);
    expect(em(67)).toEqual(["ArrowRight", "ArrowDown"]);
    expect(em(68)).toEqual(["ArrowDown"]);
    expect(em(-158)).toEqual(["ArrowLeft"]);
    expect(em(179)).toEqual(["ArrowLeft"]);
  });

  test("dedo além da base continua valendo, na mesma direção", () => {
    expect(setasDe(900, 10)).toEqual(["ArrowRight"]);
    expect(setasDe(-400, -400)).toEqual(["ArrowLeft", "ArrowUp"]);
  });

  test("o raio pode ser outro", () => {
    expect(setasDe(15, 0, false, 100)).toEqual([]);
    expect(setasDe(20, 0, false, 100)).toEqual(["ArrowRight"]);
  });

  test("o botão segue o dedo e para na borda da base", () => {
    expect(botaoEm(10, -20)).toEqual({ x: 10, y: -20 });
    expect(botaoEm(RAIO * 3, 0)).toEqual({ x: RAIO, y: 0 });
    const canto = botaoEm(300, 400);
    expect(Math.hypot(canto.x, canto.y)).toBeCloseTo(RAIO);
    expect(canto.y / canto.x).toBeCloseTo(4 / 3);
  });

  test("trocar de direção solta só o que saiu e aperta só o que entrou", () => {
    expect(trocar(["ArrowUp"], ["ArrowUp", "ArrowRight"])).toEqual({ soltar: [], apertar: ["ArrowRight"] });
    expect(trocar(["ArrowUp", "ArrowRight"], ["ArrowDown"])).toEqual({ soltar: ["ArrowUp", "ArrowRight"], apertar: ["ArrowDown"] });
    expect(trocar(["ArrowLeft"], [])).toEqual({ soltar: ["ArrowLeft"], apertar: [] });
    expect(trocar(["ArrowLeft"], ["ArrowLeft"])).toEqual({ soltar: [], apertar: [] });
  });

  test("seta apertada só solta mais perto do centro: tremor na beira da zona morta não liga e desliga", () => {
    const beira = RAIO * ZONA_MORTA;
    expect(setasDe(beira - 1, 0)).toEqual([]);
    expect(setasDe(beira - 1, 0, true)).toEqual(["ArrowRight"]);
    expect(setasDe(RAIO * ZONA_DE_SOLTAR, 0, true)).toEqual(["ArrowRight"]);
    expect(setasDe(RAIO * ZONA_DE_SOLTAR - 1, 0, true)).toEqual([]);
  });

  test("a base nasce no dedo, e inteira na tela quando o dedo está na borda", () => {
    expect(nascerEm({ x: 200, y: 180 }, 390)).toEqual({ x: 200, y: 180 });
    // Colado embaixo: a base sobe, e o dedo já fica abaixo do centro, mandando para baixo.
    const embaixo = nascerEm({ x: 200, y: 380 }, 390);
    expect(embaixo.y + RAIO).toBeLessThan(390);
    expect(setasDe(200 - embaixo.x, 380 - embaixo.y)).toEqual(["ArrowDown"]);
    // Na quina de cima à esquerda, a base inteira aparece.
    const quina = nascerEm({ x: 2, y: 3 }, 390);
    expect(quina.x - RAIO).toBeGreaterThan(0);
    expect(quina.y - RAIO).toBeGreaterThan(0);
    // À direita a zona acaba no meio da tela: a base pode passar.
    expect(nascerEm({ x: 420, y: 180 }, 390).x).toBe(420);
  });

  test("fase 2: cada passo do dedo vale uma pista, e menos que um passo não vale nada", () => {
    const parado = vaivemEm(200);
    expect(andar(parado, 200 - (PASSO - 1)).pistas).toBe(0);
    expect(andar(parado, 200 + (PASSO - 1)).pistas).toBe(0);
    expect(andar(parado, 200 - PASSO).pistas).toBe(-1);
    expect(andar(parado, 200 + PASSO * 2 + 5).pistas).toBe(2);
  });

  test("fase 2: subir mais pede outro passo inteiro, e voltar conta de onde o dedo virou", () => {
    // Subiu um passo e mais 10 px: uma pista só.
    const subiu = andar(vaivemEm(200), 200 - PASSO - 10);
    expect(subiu.pistas).toBe(-1);
    // Mais 19 px para cima ainda não completa o segundo passo; com 20, completa.
    expect(andar(subiu.vaivem, 200 - PASSO * 2 + 1).pistas).toBe(0);
    expect(andar(subiu.vaivem, 200 - PASSO * 2).pistas).toBe(-1);
    // Para voltar uma pista basta um passo a partir do ponto mais alto, não do centro antigo.
    const virada = 200 - PASSO - 10;
    expect(andar(subiu.vaivem, virada + PASSO - 1).pistas).toBe(0);
    expect(andar(subiu.vaivem, virada + PASSO).pistas).toBe(1);
  });

  test("fase 2: tremor do dedo parado não troca de pista", () => {
    const tremido = [203, 197, 202, 198, 204].reduce((v, y) => andar(v, y).vaivem, vaivemEm(200));
    expect(andar(tremido, 190).pistas).toBe(0);
    expect(tremido).toEqual({ alto: 197, baixo: 204 });
  });

  test("a base vai atrás do dedo que passou da borda dela", () => {
    expect(arrastar(200, 230)).toBe(200);
    expect(arrastar(200, 200 + RAIO + 10)).toBe(210);
    expect(arrastar(200, 200 - RAIO - 25)).toBe(175);
  });

  test("cada fase tem o seu jeito de mandar", () => {
    expect([0, 1, 2, 3].map(modoDa)).toEqual(["nave", "nave", "pistas", "pulo"]);
  });

  test("dedo que nunca saiu do lugar perde a alavanca para o próximo toque", () => {
    expect(estaParado(0)).toBe(true);
    expect(estaParado(RAIO * ZONA_MORTA - 1)).toBe(true);
    expect(estaParado(RAIO * ZONA_MORTA)).toBe(false);
  });
});
