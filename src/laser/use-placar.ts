import { useEffect, useRef, useState } from "react";
import { janelaDoJogo, jogoCarregado } from "./janela-do-jogo";
import { ocupaATela, semErro, telaCheiaAceita } from "./orientacao";
import { abater, comecar, contaDistancia, deixarPassar, encerrar, morrer, voar, ZERADO, type Placar } from "./placar";
import { VIBRA, vibrar } from "./vibrar";

const RECORDE = "project-laser:recorde";
const GESTOS = ["pointerdown", "pointermove", "touchmove"] as const;

function lerRecorde() {
  try {
    return Number(window.localStorage.getItem(RECORDE)) || 0;
  } catch {
    return 0;
  }
}

function guardarRecorde(total: number) {
  try {
    window.localStorage.setItem(RECORDE, String(total));
  } catch {
    // Sem armazenamento no navegador, o recorde vale só nesta visita.
  }
}

/**
 * No Android o jogo pedia a tela cheia só para si. Agora ele avisa, dentro do próprio toque do jogador, e
 * quem entra é a página toda: assim o placar e os controles continuam na tela.
 */
function telaCheia() {
  if (!window.matchMedia("(pointer: coarse)").matches || !telaCheiaAceita() || ocupaATela() !== "ninguem") return;
  void semErro(document.documentElement.requestFullscreen({ navigationUI: "hide" }));
}

const detalhe = <T,>(e: Event) => (e as CustomEvent<T>).detail;

/** O placar da partida e o recorde andam juntos: o placar zera a cada partida, o recorde fica. */
interface Jogo {
  placar: Placar;
  recorde: number;
  /** A conversa do começo da fase 1 está na tela: ela só fecha com toque no jogo, e os controles saem da frente. */
  conversa: boolean;
}

const NOVO: Jogo = { placar: ZERADO, recorde: 0, conversa: false };

const passo = (jogo: Jogo, mudar: (p: Placar) => Placar): Jogo => {
  const placar = mudar(jogo.placar);
  return placar === jogo.placar ? jogo : { ...jogo, placar, recorde: Math.max(jogo.recorde, placar.total) };
};

/**
 * O jogo avisa o que acontece por eventos na janela dele; aqui viram pontos, vibração e tela cheia.
 * Não há para onde sair: o EXIT GAME do jogo (e o fim da fase 3) volta à abertura do jogo.
 */
export function usePlacar() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [jogo, setJogo] = useState<Jogo>(NOVO);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const apertadas = new Set<string>();
    let janela: Window | null = null;
    let ultimoGesto = -Infinity;
    // A morte chega duas vezes (a explosão e, depois, o desfecho): vale a primeira.
    let vivo = false;
    let conversa = false;
    const gesto = () => (ultimoGesto = performance.now());
    const aperta = (e: KeyboardEvent) => {
      apertadas.add(e.key);
      gesto();
    };
    const solta = (e: KeyboardEvent) => {
      apertadas.delete(e.key);
      gesto();
    };
    const larga = () => apertadas.clear();
    const setPlacar = (mudar: (p: Placar) => Placar) => setJogo((j) => passo(j, mudar));
    const avisos: Record<string, (e: Event) => void> = {
      "laser:inicio": (e) => {
        vivo = true;
        setPlacar((p) => comecar(p, detalhe<number>(e)));
      },
      "laser:abate": (e) => {
        if (!vivo) return;
        vibrar(VIBRA.abate);
        setPlacar((p) => abater(p, detalhe<string>(e)));
      },
      "laser:batida": () => {
        if (vivo) vibrar(VIBRA.batida);
      },
      "laser:passou": (e) => setPlacar((p) => deixarPassar(p, detalhe<string>(e))),
      "laser:conversa": (e) => {
        conversa = detalhe<boolean>(e);
        setJogo((j) => ({ ...j, conversa }));
      },
      "laser:tempo": (e) => {
        if (vivo && !conversa && contaDistancia(apertadas.size, performance.now() - ultimoGesto)) setPlacar((p) => voar(p, detalhe<number>(e)));
      },
      "laser:morte": () => {
        if (!vivo) return;
        vivo = false;
        vibrar(VIBRA.morte);
        setPlacar(morrer);
      },
      "laser:fim": (e) => {
        vivo = false;
        setPlacar((p) => encerrar(p, detalhe<number>(e)));
      },
      "laser:telacheia": telaCheia,
      "laser:sair": () => janelaDoJogo(el)?.location.reload(),
    };
    function calar() {
      const antiga = janela;
      janela = null;
      if (!antiga) return;
      try {
        for (const [nome, fazer] of Object.entries(avisos)) antiga.removeEventListener(nome, fazer);
        antiga.removeEventListener("keydown", aperta);
        antiga.removeEventListener("keyup", solta);
        antiga.removeEventListener("blur", larga);
        for (const g of GESTOS) antiga.removeEventListener(g, gesto);
      } catch {
        // O quadro recarregou para outra origem (página de erro): os ouvintes foram embora com o documento antigo.
      }
    }
    function ouvir() {
      calar();
      larga();
      vivo = false;
      conversa = false;
      janela = janelaDoJogo(el);
      // Jogo de outra origem, ou página de erro no quadro: a página não alcança a janela dele, e o fliperama fica sem
      // placar, sem controles e sem teclas. Só o aviso diz por quê.
      if (!janela) console.warn("Project Laser: o jogo não abriu na mesma origem da página; placar e controles desligados.");
      for (const [nome, fazer] of Object.entries(avisos)) janela?.addEventListener(nome, fazer);
      janela?.addEventListener("keydown", aperta);
      janela?.addEventListener("keyup", solta);
      janela?.addEventListener("blur", larga);
      for (const g of GESTOS) janela?.addEventListener(g, gesto, { passive: true });
      setJogo((j) => ({ ...NOVO, recorde: Math.max(j.recorde, lerRecorde()) }));
      el!.focus();
    }
    // O dedo nos controles do site, que ficam fora do quadro do jogo, também é gesto.
    for (const g of GESTOS) window.addEventListener(g, gesto, { passive: true });
    el.addEventListener("load", ouvir);
    // O jogo pode ter carregado antes deste efeito. O about:blank inicial do quadro não conta: o load ainda vem.
    if (jogoCarregado(el)) ouvir();
    return () => {
      for (const g of GESTOS) window.removeEventListener(g, gesto);
      el.removeEventListener("load", ouvir);
      calar();
    };
  }, []);

  useEffect(() => {
    if (jogo.recorde > lerRecorde()) guardarRecorde(jogo.recorde);
  }, [jogo.recorde]);

  // Os controles de toque só valem com a partida correndo e sem conversa na tela.
  return { frame, placar: jogo.placar, recorde: jogo.recorde, controles: jogo.placar.valendo && !jogo.conversa };
}
