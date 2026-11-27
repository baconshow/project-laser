// As teclas que o site manda para dentro do jogo. O jogo guarda só o estado de cada tecla
// (apertada ou solta) e olha uma vez por quadro: não precisa de repetição, precisa de soltar.
import type { RefObject } from "react";
import { trocar, type Seta } from "./alavanca";

const CODIGOS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, " ": 32 } as const;
type Tecla = keyof typeof CODIGOS;
type Tipo = "keydown" | "keyup";
/** As teclas a que o jogo só reage quando mudam: o tiro, o pulo da fase 3 e a troca de pista da fase 2. */
export type Botao = "ArrowUp" | "ArrowDown" | " ";
export const TIRO: Botao = " ";

/** Mudança feita fora do quadro do jogo: não se sabe se ele já olhou as teclas neste quadro. Espera dois. */
const DE_FORA = 2;
/** Mudança feita dentro do aviso de quadro: o jogo olha uma vez até o próximo. */
const NO_QUADRO = 1;
/** Jogo sem quadro por este tempo (parado ou travado): a mudança sai assim mesmo, e nenhuma tecla fica presa. */
const SEM_QUADRO_MS = 120;
/** Mudanças à espera, no máximo. Aperto além disto é dedo mais rápido que o jogo: fica de fora. */
const FILA_MAX = 6;

type Quadro = RefObject<HTMLIFrameElement | null>;
type Janela = Window & typeof globalThis;

export interface BotaoDoJogo {
  /** O dedo quer a tecla apertada (ou solta) a partir de agora. */
  pedir: (apertada: boolean) => void;
  /** O jogo andou um quadro. */
  quadro: () => void;
  /** Solta na hora e esquece o que estava à espera. */
  largar: () => void;
}

/**
 * Um botão do jogo. O jogo olha a tecla uma vez por quadro e só reage quando a vê mudar: soltar e apertar
 * dentro do mesmo quadro é tiro perdido. Aqui cada mudança espera o jogo ter visto a anterior, e toque
 * mais rápido que o quadro fica na fila em vez de sumir.
 */
export function criarBotao(enviar: (tipo: Tipo) => void): BotaoDoJogo {
  let apertada = false;
  let fila: readonly boolean[] = [];
  let faltam = 0;
  let espera: ReturnType<typeof setTimeout> | undefined;

  function parar() {
    clearTimeout(espera);
    espera = undefined;
  }
  function passar(quadros: number) {
    parar();
    const [proxima, ...resto] = fila;
    if (proxima === undefined) return;
    fila = resto;
    apertada = proxima;
    faltam = quadros;
    enviar(proxima ? "keydown" : "keyup");
    if (fila.length > 0) espera = setTimeout(() => passar(DE_FORA), SEM_QUADRO_MS);
  }
  function pedir(quer: boolean) {
    const ultima = fila.length > 0 ? fila[fila.length - 1] : apertada;
    // Soltar nunca fica de fora: só o aperto além da conta é descartado, e a soltura dele já não muda nada.
    if (ultima === quer || (quer && fila.length >= FILA_MAX)) return;
    fila = [...fila, quer];
    if (fila.length === 1 && faltam <= 0) passar(DE_FORA);
    else if (espera === undefined) espera = setTimeout(() => passar(DE_FORA), SEM_QUADRO_MS);
  }
  function quadro() {
    if (faltam > 0) faltam -= 1;
    if (faltam <= 0 && fila.length > 0) passar(NO_QUADRO);
  }
  function largar() {
    parar();
    fila = [];
    faltam = 0;
    if (!apertada) return;
    apertada = false;
    enviar("keyup");
  }
  return { pedir, quadro, largar };
}

export interface Teclado {
  /** As setas que ficam apertadas a partir de agora; as outras são soltas. É o voo da nave, na fase 1. */
  mover: (setas: readonly Seta[]) => void;
  apertar: (botao: Botao) => void;
  soltar: (botao: Botao) => void;
  /** Aperta e solta: um pulo, uma pista, um tiro. */
  tocar: (botao: Botao) => void;
  soltarTudo: () => void;
  /** Solta tudo e para de ouvir o jogo. */
  desligar: () => void;
}

/** O teclado de mentira de uma partida: sabe o que está apertado e nunca deixa tecla presa. */
export function criarTeclado(quadro: Quadro): Teclado {
  let setas: readonly Seta[] = [];
  let ouvindo: Window | null = null;

  const botoes: Record<Botao, BotaoDoJogo> = {
    ArrowUp: criarBotao((tipo) => mandar("ArrowUp", tipo)),
    ArrowDown: criarBotao((tipo) => mandar("ArrowDown", tipo)),
    " ": criarBotao((tipo) => mandar(" ", tipo)),
  };
  const todos = Object.values(botoes);
  const aCadaQuadro = () => todos.forEach((botao) => botao.quadro());

  /** A janela do jogo. Se o quadro foi recarregado, a janela é outra: o aviso de quadro passa a ser ouvido nela. */
  function janela() {
    const win = (quadro.current?.contentWindow ?? null) as Janela | null;
    if (win === ouvindo) return win;
    ouvindo?.removeEventListener("laser:tempo", aCadaQuadro);
    win?.addEventListener("laser:tempo", aCadaQuadro);
    ouvindo = win;
    return win;
  }
  function mandar(tecla: Tecla, tipo: Tipo) {
    const win = janela();
    if (!win) return;
    const ev = new win.KeyboardEvent(tipo, { key: tecla, code: tecla === " " ? "Space" : tecla, bubbles: true, cancelable: true });
    // O build antigo lê keyCode e which, que o construtor não preenche.
    Object.defineProperty(ev, "keyCode", { get: () => CODIGOS[tecla] });
    Object.defineProperty(ev, "which", { get: () => CODIGOS[tecla] });
    win.dispatchEvent(ev);
  }

  function mover(novas: readonly Seta[]) {
    const { soltar, apertar } = trocar(setas, novas);
    setas = novas;
    for (const seta of soltar) mandar(seta, "keyup");
    for (const seta of apertar) mandar(seta, "keydown");
  }
  const apertar = (botao: Botao) => botoes[botao].pedir(true);
  const soltar = (botao: Botao) => botoes[botao].pedir(false);
  function tocar(botao: Botao) {
    apertar(botao);
    soltar(botao);
  }
  function soltarTudo() {
    mover([]);
    todos.forEach((botao) => botao.largar());
  }
  function desligar() {
    soltarTudo();
    ouvindo?.removeEventListener("laser:tempo", aCadaQuadro);
    ouvindo = null;
  }
  return { mover, apertar, soltar, tocar, soltarTudo, desligar };
}
