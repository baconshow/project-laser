import { letra, versao } from "virtual:jogo";
import { Arcade } from "./laser/arcade";

/**
 * A letra de 8 bits do placar é a do próprio jogo (Perfect DOS VGA 437), no mesmo endereço que ele carrega.
 * Ela mora numa pasta com o nome da versão do build: o nome sai do disco quando o Vite sobe (vite.config.ts),
 * e não fica escrito em lugar nenhum. Sem o jogo baixado, o placar usa a letra reserva do fliperama.css.
 */
function LetraDoJogo() {
  if (!letra) return null;
  return (
    <>
      <link rel="preload" href={letra} as="font" type="font/ttf" crossOrigin="anonymous" />
      <style>{`@font-face{font-family:"Laser DOS";src:url("${letra}") format("truetype");font-display:block}`}</style>
    </>
  );
}

/** Sem o jogo baixado não há o que mostrar no iframe: a página diz como trazer o jogo. */
function SemJogo() {
  return (
    <div className="fliperama-sem-jogo">
      <p className="hud-txt">O jogo ainda não foi baixado</p>
      <p>
        Rode <code>npm run jogo</code> (precisa de git e de internet) e depois <code>npm run dev</code> de novo.
      </p>
    </div>
  );
}

export function App() {
  return (
    <section className="fliperama">
      <LetraDoJogo />
      <h1 className="sr-only">Project Laser</h1>
      {versao ? <Arcade /> : <SemJogo />}
    </section>
  );
}
