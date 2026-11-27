import { Smartphone } from "lucide-react";
import { Controles } from "./controles";
import { Marcador } from "./marcador";
import { BotaoTelaCheia } from "./tela-cheia";
import { useNitido } from "./use-nitido";
import { usePlacar } from "./use-placar";

/** O build do jogo, que `npm run jogo` põe em public/laser. */
const JOGO = `${import.meta.env.BASE_URL}laser/index.html`;

/** Fliperama em tela cheia: o jogo roda num iframe da mesma origem, e a alavanca e o ataque da página viram teclas dentro dele. */
export function Arcade() {
  const { frame, placar, recorde, controles } = usePlacar();
  useNitido(frame);

  return (
    <>
      <div className="fliperama-tela">
        <iframe ref={frame} src={JOGO} title="Project Laser" allow="autoplay; fullscreen; gamepad" />
      </div>
      <Controles frame={frame} ativo={controles} fase={placar.fase} />
      <Marcador placar={placar} recorde={recorde} />
      <BotaoTelaCheia frame={frame} />
      <p className="fliperama-girar">
        <Smartphone strokeWidth={2.5} aria-hidden />
        <span className="hud-txt">Gire o celular</span>
      </p>
      <p className="fliperama-credito">Project Laser, jogo © Supercell</p>
    </>
  );
}
