import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { criarBotao } from "./teclado";

/** Um botão com a lista do que foi mandado ao jogo. */
function montar() {
  const mandado: string[] = [];
  const botao = criarBotao((tipo) => mandado.push(tipo));
  return { botao, mandado };
}

describe("botão do Laser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("o primeiro aperto sai na hora", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    expect(mandado).toEqual(["keydown"]);
  });

  test("soltar antes de o jogo olhar espera: tecla apertada e solta no mesmo quadro some", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    botao.pedir(false);
    expect(mandado).toEqual(["keydown"]);
    // Um quadro pode ter começado antes do aperto: só no segundo é certo que o jogo viu.
    botao.quadro();
    expect(mandado).toEqual(["keydown"]);
    botao.quadro();
    expect(mandado).toEqual(["keydown", "keyup"]);
  });

  test("três toques mais rápidos que o jogo viram três tiros, um por vez", () => {
    const { botao, mandado } = montar();
    for (let i = 0; i < 3; i += 1) {
      botao.pedir(true);
      botao.pedir(false);
    }
    expect(mandado).toEqual(["keydown"]);
    // Cada mudança feita no aviso de quadro é vista até o quadro seguinte: uma por quadro.
    for (let i = 0; i < 6; i += 1) botao.quadro();
    expect(mandado).toEqual(["keydown", "keyup", "keydown", "keyup", "keydown", "keyup"]);
  });

  test("soltar e apertar de novo no mesmo instante não se anulam", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    botao.quadro();
    botao.quadro();
    botao.pedir(false);
    botao.pedir(true);
    expect(mandado).toEqual(["keydown", "keyup"]);
    botao.quadro();
    botao.quadro();
    expect(mandado).toEqual(["keydown", "keyup", "keydown"]);
  });

  test("dedo segurando: a tecla fica apertada até soltar", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    for (let i = 0; i < 30; i += 1) botao.quadro();
    vi.advanceTimersByTime(2000);
    expect(mandado).toEqual(["keydown"]);
    botao.pedir(false);
    expect(mandado).toEqual(["keydown", "keyup"]);
  });

  test("pedido repetido não manda nada", () => {
    const { botao, mandado } = montar();
    botao.pedir(false);
    botao.pedir(true);
    botao.pedir(true);
    expect(mandado).toEqual(["keydown"]);
  });

  test("jogo sem quadro: a mudança sai sozinha e a tecla não fica presa", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    botao.pedir(false);
    vi.advanceTimersByTime(119);
    expect(mandado).toEqual(["keydown"]);
    vi.advanceTimersByTime(1);
    expect(mandado).toEqual(["keydown", "keyup"]);
  });

  test("aperto além da fila fica de fora, e a última mudança é sempre soltar", () => {
    const { botao, mandado } = montar();
    for (let i = 0; i < 20; i += 1) {
      botao.pedir(true);
      botao.pedir(false);
    }
    for (let i = 0; i < 60; i += 1) botao.quadro();
    expect(mandado.length).toBeLessThan(40);
    expect(mandado.length % 2).toBe(0);
    expect(mandado.at(-1)).toBe("keyup");
  });

  test("largar solta na hora e esquece a fila", () => {
    const { botao, mandado } = montar();
    botao.pedir(true);
    botao.pedir(false);
    botao.pedir(true);
    botao.largar();
    expect(mandado).toEqual(["keydown", "keyup"]);
    for (let i = 0; i < 5; i += 1) botao.quadro();
    vi.advanceTimersByTime(1000);
    expect(mandado).toEqual(["keydown", "keyup"]);
    // Solto e sem fila, largar de novo não manda nada.
    botao.largar();
    expect(mandado).toEqual(["keydown", "keyup"]);
  });
});
