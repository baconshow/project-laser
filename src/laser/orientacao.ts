// A tela cheia do navegador, num lugar só: o aviso do jogo e o botão do canto usam daqui.
// Aparelho sem a API (iPhone) ou que recusa (sem toque antes) fica como está, sem erro.

/** Quem está em tela cheia: ninguém, a página toda ou uma parte dela. */
export type QuemOcupa = "ninguem" | "pagina" | "parte";

/** Quem recusa a tela cheia (sem toque antes, ou fechada no meio) deixa tudo como estava. */
export const semErro = (promessa: Promise<void> | undefined) => promessa?.catch(() => undefined);

/** O navegador deixa a página ocupar a tela toda. */
export const telaCheiaAceita = () =>
  typeof document !== "undefined" && document.fullscreenEnabled === true && typeof document.documentElement?.requestFullscreen === "function";

export function ocupaATela(): QuemOcupa {
  const quem = document.fullscreenElement;
  if (!quem) return "ninguem";
  return quem === document.documentElement ? "pagina" : "parte";
}

export function assinarTelaCheia(avisar: () => void) {
  document.addEventListener("fullscreenchange", avisar);
  return () => document.removeEventListener("fullscreenchange", avisar);
}

/** Pede a tela cheia da página toda. Tem de sair de um toque ou clique; quem recusa fica como está. */
export const pedirTelaCheia = () => semErro(document.documentElement.requestFullscreen({ navigationUI: "hide" }));

/** Sai da tela cheia, se estiver nela. */
export const sairDaTelaCheia = () => (document.fullscreenElement ? semErro(document.exitFullscreen()) : undefined);
