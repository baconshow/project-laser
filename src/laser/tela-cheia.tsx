import { Maximize, Minimize } from "lucide-react";
import { useSyncExternalStore, type RefObject } from "react";
import { assinarTelaCheia, ocupaATela, pedirTelaCheia, sairDaTelaCheia, telaCheiaAceita } from "./orientacao";

const nadaMuda = () => () => {};
const estaCheia = () => ocupaATela() !== "ninguem";

/** O botão do canto: põe a página toda em tela cheia e tira dela. Onde o navegador não deixa (iPhone), não aparece. */
export function BotaoTelaCheia({ frame }: { frame: RefObject<HTMLIFrameElement | null> }) {
  const aceita = useSyncExternalStore(nadaMuda, telaCheiaAceita, () => false);
  const cheia = useSyncExternalStore(assinarTelaCheia, estaCheia, () => false);
  if (!aceita) return null;

  async function alternar() {
    await (cheia ? sairDaTelaCheia() : pedirTelaCheia());
    // O clique tirou o foco do jogo: as teclas voltam para ele.
    frame.current?.focus();
  }
  const Icone = cheia ? Minimize : Maximize;
  return (
    <button type="button" className="placa fliperama-telacheia" aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"} aria-pressed={cheia} onClick={alternar}>
      <Icone strokeWidth={3} aria-hidden />
    </button>
  );
}
