import { describe, expect, test } from "vitest";
import { aplicar, AVISOS, AVISOS_ANTIGOS, comAvisos, desfazer, semAvisos, TOQUE } from "./laser-avisos.mjs";

// Um main.js de mentira: cada trecho que a instalação procura, uma vez só, com fim de linha do Windows.
const TRECHOS = [...AVISOS, ...TOQUE].map(([de]) => de);
const ORIGINAL = `var jogo = 1;\r\n${TRECHOS.join("\r\n    ")}\r\nfim();\r\n`;

const quantos = (texto: string, trecho: string) => texto.split(trecho).length - 1;

describe("avisos do Laser no main.js", () => {
  test("cada aviso entra uma vez só", () => {
    const pronto = comAvisos(ORIGINAL);
    for (const nome of ["batida", "tempo", "passou", "inicio", "fim", "sair", "telacheia"]) expect(quantos(pronto, `"laser:${nome}"`)).toBe(1);
    // O abate é avisado em dois pontos: a morte do inimigo e, na fase 3, o inimigo que cai tonto.
    expect(quantos(pronto, '"laser:abate"')).toBe(2);
    // A morte é avisada em três pontos: o desfecho e a explosão das fases 1 e 2.
    expect(quantos(pronto, '"laser:morte"')).toBe(3);
    // A conversa do começo da fase 1 abre e fecha.
    expect(quantos(pronto, '"laser:conversa", { detail: !0 }')).toBe(1);
    expect(quantos(pronto, '"laser:conversa", { detail: !1 }')).toBe(1);
  });

  test("quem já foi derrubado não conta como passou, e meteoro derrubado com foguete é abate", () => {
    const pronto = comAvisos(ORIGINAL);
    // Marcado na morte e no tombo da fase 3; conferido na saída pela borda.
    expect(quantos(pronto, "$caiu = !0")).toBe(2);
    expect(pronto).toContain("this.owner.$Aa instanceof Ii && !this.owner.$Aa.$caiu &&");
    expect(pronto).toContain('!(null != this.owner.$TC && 0 === this.owner.$TC.reason) ? "laser:batida" : "laser:abate"');
  });

  test("instalar de novo, a partir do que já está instalado, dá o mesmo arquivo", () => {
    const pronto = comAvisos(ORIGINAL);
    expect(semAvisos(pronto)).toBe(ORIGINAL);
    expect(comAvisos(semAvisos(pronto))).toBe(pronto);
  });

  test("a instalação antiga, só com abate e tempo, também volta ao original", () => {
    const antigo = aplicar(ORIGINAL, AVISOS_ANTIGOS);
    expect(quantos(antigo, "laser:")).toBe(2);
    expect(semAvisos(antigo)).toBe(ORIGINAL);
  });

  test("aplicar por cima do que já tem aviso é recusado: duplicaria o aviso", () => {
    expect(() => comAvisos(comAvisos(ORIGINAL))).toThrow(/já tem avisos/);
    expect(() => comAvisos(aplicar(ORIGINAL, AVISOS_ANTIGOS))).toThrow(/já tem avisos/);
  });

  test("trecho que sumiu ou que aparece duas vezes para a instalação", () => {
    expect(() => comAvisos(ORIGINAL.replace("var e = this.playTime;", ""))).toThrow(/achei 0/);
    expect(() => comAvisos(`${ORIGINAL}var e = this.playTime;`)).toThrow(/achei 2/);
  });

  test("arquivo com aviso que ninguém reconhece não vira original", () => {
    expect(() => semAvisos(`${ORIGINAL}window.dispatchEvent(new CustomEvent("laser:outro"));`)).toThrow(/não reconheço/);
  });

  test("desfazer devolve o que aplicar mudou, e os textos não mudam por dentro", () => {
    const par: [string, string][] = [["a();", "b(), a();"]];
    expect(desfazer(aplicar("x; a(); y;", par), par)).toBe("x; a(); y;");
    expect(par).toEqual([["a();", "b(), a();"]]);
  });

  test("o toque próprio do jogo sai e a tela cheia só avisa", () => {
    const pronto = comAvisos(ORIGINAL);
    expect(pronto).toContain("addTouchUI: function (t) {\n            return;");
    expect(pronto).toMatch(/requestFullScreen: function \(\) \{\s+return void window\.dispatchEvent/);
  });
});
