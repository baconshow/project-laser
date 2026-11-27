// O jogo roda num iframe, e a página mexe nele por dentro: ouve os avisos, manda teclas, troca o estilo.
// Isso só vale com o jogo na mesma origem da página. Fora dela (jogo servido de outro endereço, ou a página de
// erro do navegador no lugar dele) o `contentDocument` vem null e quase tudo no `contentWindow` lança
// SecurityError. Aqui a janela vira null, e quem usa segue sem o jogo em vez de quebrar.

export type JanelaDoJogo = Window & typeof globalThis;
type Quadro = HTMLIFrameElement | null | undefined;

/**
 * A janela do jogo, ou null quando a página não pode mexer nela. É o mesmo objeto antes e depois de o quadro
 * recarregar; o que muda a cada carga é o `document` dela, e os ouvintes postos na carga anterior se perdem.
 */
export function janelaDoJogo(quadro: Quadro): JanelaDoJogo | null {
  try {
    return quadro?.contentDocument ? ((quadro.contentWindow ?? null) as JanelaDoJogo | null) : null;
  } catch {
    return null;
  }
}

/** O jogo já carregou no quadro. O about:blank que o iframe tem antes da primeira carga também diz "complete": esse não conta. */
export function jogoCarregado(quadro: Quadro): boolean {
  const doc = janelaDoJogo(quadro)?.document;
  return doc?.readyState === "complete" && doc.URL !== "about:blank";
}
