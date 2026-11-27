import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as Toque, type RefObject } from "react";
import { andar, arrastar, botaoEm, estaParado, modoDa, nascerEm, RAIO, setasDe, vaivemEm, type Modo, type Vaivem } from "./alavanca";
import { criarTeclado, TIRO } from "./teclado";

/** O dedo que está na alavanca: qual é, onde encostou, o centro da base e o mais longe que foi de onde encostou. */
interface Dedo {
  id: number;
  x: number;
  y: number;
  centroX: number;
  centroY: number;
  longe: number;
  /** Já há seta apertada: ela só solta mais perto do centro. */
  segurando: boolean;
  /** Fase 2: por onde o dedo andou desde a última troca de pista. */
  vaivem: Vaivem;
}

/** A alavanca na tela: o centro da base (em px da zona) e o deslocamento do dedo. */
interface Alavanca {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Trocar mais de duas pistas de uma vez não existe: são três. */
const PISTAS_POR_GESTO = 2;
/** O desenho de 8 bits no botão da alavanca: seta de pulo na fase 3, sobe e desce na fase 2. */
const DESENHO: Record<Modo, string | null> = {
  nave: null,
  pistas: "M7 2h2v1h1v1h1v1H9v6h2v1h-1v1H9v1H7v-1H6v-1H5v-1h2V5H5V4h1V3h1z",
  pulo: "M7 3h2v1h1v1h1v1h1v1H9v6H7V7H4V6h1V5h1V4h1z",
};

const semMenu = (e: MouseEvent) => e.preventDefault();

/**
 * Os controles de toque, como os do Brawl: a alavanca nasce onde o dedo toca, em qualquer ponto da metade
 * esquerda, e o ataque fica embaixo à direita. Cada um segue um dedo só, e os dois valem juntos.
 * Viram teclas dentro do jogo. Fora da partida ficam desligados, para os menus do jogo receberem o toque.
 */
export function Controles({ frame, ativo, fase }: { frame: RefObject<HTMLIFrameElement | null>; ativo: boolean; fase: number }) {
  const [teclado] = useState(() => criarTeclado(frame));
  const [alavanca, setAlavanca] = useState<Alavanca | null>(null);
  const [atirando, setAtirando] = useState(false);
  const dedoDaAlavanca = useRef<Dedo | null>(null);
  const dedoDoAtaque = useRef<number | null>(null);
  const modo = modoDa(fase);

  // Morreu, a fase acabou ou trocou com o dedo na tela: nenhuma tecla fica presa. Ao sair da página, também.
  // O dedo em si sai pelo pointerup, que chega mesmo com a zona apagada, ou pelo fim da captura (lostpointercapture),
  // que o navegador sempre avisa: a vez da alavanca e do ataque nunca fica com um dedo que já saiu.
  useEffect(() => teclado.soltarTudo, [ativo, modo, teclado]);
  useEffect(() => teclado.desligar, [teclado]);

  function pegarAlavanca(e: Toque<HTMLDivElement>) {
    const antes = dedoDaAlavanca.current;
    // Um dedo por vez. Só perde a vez o dedo que nunca saiu do lugar; no pulo, cada toque novo é um pulo.
    if (!ativo || (antes && modo !== "pulo" && !estaParado(antes.longe))) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const zona = e.currentTarget.getBoundingClientRect();
    const toque = { x: e.clientX - zona.left, y: e.clientY - zona.top };
    // Na nave a base nasce inteira na tela. Nas outras fases o centro é o dedo: um passo só conta depois de andar.
    const centro = modo === "nave" ? nascerEm(toque, zona.height) : toque;
    const dx = toque.x - centro.x;
    const dy = toque.y - centro.y;
    const setas = modo === "nave" ? setasDe(dx, dy) : [];
    dedoDaAlavanca.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      centroX: e.clientX - dx,
      centroY: e.clientY - dy,
      longe: 0,
      segurando: setas.length > 0,
      vaivem: vaivemEm(e.clientY),
    };
    if (modo === "nave") teclado.mover(setas);
    if (modo === "pulo") {
      teclado.soltar("ArrowUp");
      teclado.apertar("ArrowUp");
    }
    setAlavanca({ ...centro, dx, dy });
  }
  function moverAlavanca(e: Toque<HTMLDivElement>) {
    const dedo = dedoDaAlavanca.current;
    if (dedo?.id !== e.pointerId || !ativo || modo === "pulo") return;
    const longe = Math.max(dedo.longe, Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y));
    const dx = e.clientX - dedo.centroX;
    const dy = e.clientY - dedo.centroY;
    if (modo === "nave") {
      const setas = setasDe(dx, dy, dedo.segurando);
      dedoDaAlavanca.current = { ...dedo, longe, segurando: setas.length > 0 };
      teclado.mover(setas);
      setAlavanca((a) => a && { ...a, dx, dy });
      return;
    }
    // Pistas: cada passo do dedo é um aperto. A base vai atrás do dedo, e o botão só sobe e desce.
    const { pistas, vaivem } = andar(dedo.vaivem, e.clientY);
    const seta = pistas < 0 ? "ArrowUp" : "ArrowDown";
    for (let i = 0; i < Math.min(Math.abs(pistas), PISTAS_POR_GESTO); i += 1) teclado.tocar(seta);
    const centroY = arrastar(dedo.centroY, e.clientY);
    dedoDaAlavanca.current = { ...dedo, longe, vaivem, centroY };
    setAlavanca((a) => a && { ...a, y: a.y + centroY - dedo.centroY, dx: 0, dy: e.clientY - centroY });
  }
  function largarAlavanca(e: Toque<HTMLDivElement>) {
    if (dedoDaAlavanca.current?.id !== e.pointerId) return;
    dedoDaAlavanca.current = null;
    teclado.mover([]);
    if (modo === "pulo") teclado.soltar("ArrowUp");
    setAlavanca(null);
  }

  function apertarAtaque(e: Toque<HTMLButtonElement>) {
    if (!ativo) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // Cada toque é um tiro, mesmo que outro dedo ainda esteja no botão.
    dedoDoAtaque.current = e.pointerId;
    teclado.soltar(TIRO);
    teclado.apertar(TIRO);
    setAtirando(true);
  }
  function largarAtaque(e: Toque<HTMLButtonElement>) {
    if (dedoDoAtaque.current !== e.pointerId) return;
    dedoDoAtaque.current = null;
    teclado.soltar(TIRO);
    setAtirando(false);
  }

  const tocando = ativo ? alavanca : null;
  // No pulo a alavanca é um botão: não sai do lugar, só afunda.
  const solta = tocando && modo !== "pulo" ? tocando : null;
  const botao = solta ? botaoEm(solta.dx, solta.dy) : { x: 0, y: 0 };
  const desenho = DESENHO[modo];
  return (
    <>
      <div
        className="fliperama-zona"
        style={{ "--raio": `${RAIO}px` } as CSSProperties}
        data-modo={modo}
        data-ativo={ativo ? "" : undefined}
        data-tocando={tocando ? "" : undefined}
        aria-hidden
        onPointerDown={pegarAlavanca}
        onPointerMove={moverAlavanca}
        onPointerUp={largarAlavanca}
        onPointerCancel={largarAlavanca}
        onLostPointerCapture={largarAlavanca}
        onContextMenu={semMenu}
      >
        <div className="fliperama-alavanca" style={solta ? { left: solta.x, top: solta.y } : undefined}>
          <span className="fliperama-pino" style={{ translate: `${botao.x}px ${botao.y}px` }}>
            {desenho && (
              <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
                <path d={desenho} />
              </svg>
            )}
          </span>
        </div>
      </div>
      <button
        type="button"
        className="fliperama-ataque"
        aria-label="Atirar"
        tabIndex={-1}
        data-ativo={ativo ? "" : undefined}
        data-apertado={ativo && atirando ? "" : undefined}
        onPointerDown={apertarAtaque}
        onPointerUp={largarAtaque}
        onPointerCancel={largarAtaque}
        onLostPointerCapture={largarAtaque}
        onContextMenu={semMenu}
      >
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <path d="M7 1h2v4H7zM7 11h2v4H7zM1 7h4v2H1zM11 7h4v2h-4zM7 7h2v2H7z" />
        </svg>
      </button>
    </>
  );
}
