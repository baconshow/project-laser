import { useEffect, type RefObject } from "react";

/** Largura em que o jogo foi desenhado. */
const LARGURA = 850;
const FOLHA = "laser-suave";

function suavizar(doc: Document | null, ligar: boolean) {
  const atual = doc?.getElementById(FOLHA);
  if (!doc?.head || Boolean(atual) === ligar) return;
  if (atual) return atual.remove();
  const folha = doc.createElement("style");
  folha.id = FOLHA;
  folha.textContent = "canvas { image-rendering: auto !important }";
  doc.head.append(folha);
}

/**
 * Com menos pontos que o jogo, ele pula linhas e come pedaço de letra: desenha inteiro e a tela reduz.
 * A altura acompanha a proporção da caixa, que em tela de toque deitada é a da tela e não a do jogo.
 */
function ajustar(frame: HTMLIFrameElement) {
  const caixa = frame.parentElement;
  const espaco = caixa?.clientWidth ?? 0;
  const inteiro = LARGURA / (window.devicePixelRatio || 1);
  const falta = espaco > 0 && espaco < inteiro;
  frame.style.width = falta ? `${inteiro}px` : "";
  frame.style.height = falta ? `${(inteiro * (caixa?.clientHeight ?? 0)) / espaco}px` : "";
  frame.style.scale = falta ? String(espaco / inteiro) : "";
  suavizar(frame.contentDocument, falta);
}

/** Mantém a letra do jogo inteira quando a tela tem menos pontos que ele. */
export function useNitido(frame: RefObject<HTMLIFrameElement | null>) {
  useEffect(() => {
    const el = frame.current;
    if (!el?.parentElement) return;
    const refazer = () => ajustar(el);
    const vigia = new ResizeObserver(refazer);
    vigia.observe(el.parentElement);
    el.addEventListener("load", refazer);
    refazer();
    return () => {
      vigia.disconnect();
      el.removeEventListener("load", refazer);
    };
  }, [frame]);
}
