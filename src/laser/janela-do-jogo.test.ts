import { describe, expect, test } from "vitest";
import { janelaDoJogo, jogoCarregado } from "./janela-do-jogo";

/** Um iframe de mentira: só o que a página lê dele. */
const quadro = (campos: object) => campos as unknown as HTMLIFrameElement;
const documento = (URL: string, readyState: DocumentReadyState = "complete") => ({ URL, readyState }) as Document;

describe("janela do jogo", () => {
  test("da mesma origem, é a janela do quadro", () => {
    const janela = { document: documento("http://localhost/laser/index.html") };
    expect(janelaDoJogo(quadro({ contentDocument: janela.document, contentWindow: janela }))).toBe(janela);
  });

  test("de outra origem (contentDocument null), é null mesmo com contentWindow", () => {
    expect(janelaDoJogo(quadro({ contentDocument: null, contentWindow: {} }))).toBeNull();
  });

  test("se ler o quadro lança erro, é null", () => {
    const bravo = quadro({
      get contentDocument() {
        throw new DOMException("Blocked a frame", "SecurityError");
      },
    });
    expect(janelaDoJogo(bravo)).toBeNull();
  });

  test("sem quadro, é null", () => {
    expect(janelaDoJogo(null)).toBeNull();
    expect(janelaDoJogo(undefined)).toBeNull();
  });
});

describe("jogo carregado", () => {
  const com = (doc: Document) => quadro({ contentDocument: doc, contentWindow: { document: doc } });

  test("o jogo pronto conta", () => {
    expect(jogoCarregado(com(documento("http://localhost/laser/index.html")))).toBe(true);
  });

  test("o about:blank inicial diz complete, mas não conta", () => {
    expect(jogoCarregado(com(documento("about:blank")))).toBe(false);
  });

  test("o jogo ainda carregando não conta", () => {
    expect(jogoCarregado(com(documento("http://localhost/laser/index.html", "loading")))).toBe(false);
  });

  test("de outra origem não conta", () => {
    expect(jogoCarregado(quadro({ contentDocument: null, contentWindow: {} }))).toBe(false);
  });
});
