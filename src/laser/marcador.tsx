import { useSyncExternalStore } from "react";
import type { Placar } from "./placar";

const PROPORCAO = 850 / 480;
/** Faixa preta de lado, em px, que já comporta o placar em coluna. */
const LADO_MIN = 100;
/** Faixa preta em cima, em px, que já comporta o placar numa linha. */
const CIMA_MIN = 30;

/**
 * Onde o placar fica. Com faixa preta sobrando, ele vai para ela e não cobre nada: `lado` ou `cima`.
 * Sem faixa ele fica por cima do jogo, repartido para cobrir pouco (`tela`). Celular em pé: abaixo do jogo.
 */
type Lugar = "lado" | "cima" | "tela" | "pe";

function lugar(): Lugar {
  const { innerWidth: largura, innerHeight: altura } = window;
  // Em tela de toque deitada o jogo ocupa a tela toda: não há faixa.
  if (window.matchMedia("(pointer: coarse)").matches) return altura > largura ? "pe" : "tela";
  if ((largura - altura * PROPORCAO) / 2 >= LADO_MIN) return "lado";
  return (altura - largura / PROPORCAO) / 2 >= CIMA_MIN ? "cima" : "tela";
}

function ouvirTamanho(avisar: () => void) {
  window.addEventListener("resize", avisar);
  return () => window.removeEventListener("resize", avisar);
}

const useLugar = () => useSyncExternalStore<Lugar>(ouvirTamanho, lugar, () => "tela");

/** Sempre o mesmo número de casas: o placar não anda quando o número cresce. */
const casas = (n: number, quantas: number) => String(n).padStart(quantas, "0");
const decimal = (n: number) => n.toFixed(1).replace(".", ",").padStart(5, "0");

/** A letra de 8 bits do jogo tem todo caractere da mesma largura: o número não treme. `menor` é conta de apoio. */
function Marca({ rotulo, valor, menor }: { rotulo: string; valor: string; menor?: boolean }) {
  return (
    <div className="fliperama-marca" data-menor={menor ? "" : undefined}>
      <small>{rotulo}</small>
      <span>{valor}</span>
    </div>
  );
}

/** Pontos, recorde, distância, abatidos e os que passaram. Antes da primeira partida o jogo escreve na tela toda: o placar espera. */
export function Marcador({ placar, recorde }: { placar: Placar; recorde: number }) {
  const onde = useLugar();
  return (
    <div className="fliperama-placar" role="status" aria-live="off" hidden={placar.fase === 0} data-lugar={onde}>
      <Marca rotulo="Pontos" valor={casas(placar.total, 7)} />
      <Marca rotulo="Recorde" valor={casas(recorde, 7)} />
      <Marca rotulo="Anos-luz" valor={decimal(placar.anosLuz)} menor />
      <Marca rotulo="Abatidos" valor={casas(placar.abates, 3)} menor />
      <Marca rotulo="Passaram" valor={casas(placar.passaram, 3)} menor />
    </div>
  );
}
