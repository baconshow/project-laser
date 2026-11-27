// Baixa o Project Laser (minigame 8-bit do Brawl Stars, build PixiJS) do GitHub para public/laser,
// tira o Google Analytics do HTML e põe no main.js os avisos e o controle do fliperama.
// Uso: `npm run jogo` baixa e instala. `npm run jogo:avisos` (`--instrumentar`) só refaz o main.js
// do public/laser que já existe, sem rede. `--se-faltar` (o que o `npm install` e o `npm run dev` rodam)
// só baixa quando o jogo não está lá, e um erro vira aviso: o resto segue sem o jogo.
// Fonte: github.com/andrei-paraschiv/project-laser-game, uma cópia de terceiros, fixada no commit COMMIT.
// O jogo é da Supercell e não entra no repositório.
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { comAvisos, semAvisos } from "./lib/laser-avisos.mjs";

const REPO = "https://github.com/andrei-paraschiv/project-laser-game.git";
/**
 * O commit do build que este fliperama conhece (o do main.js de 20200825-121253). O download vem sempre dele,
 * e não do que o repositório de terceiros tiver hoje. Para trocar de versão: mude aqui e rode `npm run jogo`.
 */
const COMMIT = "cfd2df6ed5af017c61174fbb418a5faf27811446";
const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public", "laser");
/**
 * O main.js intocado de cada versão, fora de public: é dele que a instalação parte, sempre.
 * O nome termina em `.original` e não em `.js`, para nenhuma ferramenta do projeto ler o jogo como código dele.
 */
const ORIGINAIS = path.join(ROOT, ".data", "laser");

/** O original para em 850x480; aqui ele ocupa a janela inteira, na mesma proporção. */
const TELA_CHEIA =
  ".is-desktop .container{width:min(100vw,177.0833vh)!important;height:min(100vh,56.4706vw)!important;max-width:none!important;max-height:none!important}canvas{image-rendering:pixelated}";

async function versaoInstalada() {
  const [versao] = await readdir(path.join(OUT, "version")).catch(() => []);
  if (!versao) throw new Error("public/laser não existe: rode `npm run jogo` para baixar o jogo");
  return versao;
}

const lerSeExiste = (arquivo) =>
  readFile(arquivo, "utf8").catch((erro) => {
    if (erro.code === "ENOENT") return null;
    throw erro;
  });

async function guardar(arquivo, texto) {
  await mkdir(path.dirname(arquivo), { recursive: true });
  await writeFile(arquivo, texto);
}

/**
 * Grava o main.js com os avisos, sempre a partir do original guardado: rodar duas vezes dá o mesmo arquivo.
 * `baixado` diz que o main.js em public acabou de chegar e é o original. Instalação antiga, sem original
 * guardado, tem o original refeito a partir do arquivo instalado.
 */
async function instrumentar({ baixado }) {
  const versao = await versaoInstalada();
  const arquivo = path.join(OUT, "version", versao, "main.js");
  const copia = path.join(ORIGINAIS, versao, "main.js.original");
  const original = baixado ? await readFile(arquivo, "utf8") : ((await lerSeExiste(copia)) ?? semAvisos(await readFile(arquivo, "utf8")));
  // Confere antes de gravar qualquer coisa: se o jogo mudou, nada é tocado.
  const pronto = comAvisos(original);
  await guardar(copia, original);
  await writeFile(arquivo, pronto);
  return versao;
}

async function baixar() {
  const tmp = await mkdtemp(path.join(tmpdir(), "laser-"));
  try {
    // Só o commit fixado, sem histórico: um repositório vazio busca exatamente ele.
    execFileSync("git", ["init", "--quiet", tmp], { stdio: "inherit" });
    execFileSync("git", ["-C", tmp, "fetch", "--quiet", "--depth", "1", REPO, COMMIT], { stdio: "inherit" });
    execFileSync("git", ["-C", tmp, "checkout", "--quiet", "FETCH_HEAD"], { stdio: "inherit" });
    await rm(OUT, { recursive: true, force: true });
    await cp(path.join(tmp, "version"), path.join(OUT, "version"), { recursive: true });
    let html = await readFile(path.join(tmp, "index.html"), "utf8");
    // Remove o snippet do Google Analytics (gtag/analytics.js) do build original.
    html = html
      .replace(/<script[^>]*googletagmanager[^>]*><\/script>/gi, "")
      .replace(/<script>[^<]*(gtag|GoogleAnalyticsObject|google-analytics)[\s\S]*?<\/script>/gi, "")
      .replace("</head>", `<script>window.ga=function(){};window.gtag=function(){};</script><style>${TELA_CHEIA}</style></head>`);
    await writeFile(path.join(OUT, "index.html"), html);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/** Baixa e instala, ou só refaz os avisos. Devolve a frase do que foi feito. */
async function instalar(soAvisos) {
  if (!soAvisos) await baixar();
  const versao = await instrumentar({ baixado: !soAvisos });
  return soAvisos ? `Avisos refeitos no Laser ${versao}` : `Laser ${versao} copiado para public/laser`;
}

/** O passo automático do install e do dev: jogo presente não é baixado de novo, e falha não derruba nada. */
async function seFaltar() {
  const presente = await versaoInstalada().catch(() => null);
  if (presente) return;
  try {
    console.log(await instalar(false));
  } catch (erro) {
    console.warn(`\nNão deu para baixar o Project Laser agora (${erro.message}).`);
    console.warn("A página abre sem o jogo. Para tentar de novo: `npm run jogo` (precisa de git e de internet).\n");
  }
}

if (process.argv.includes("--se-faltar")) await seFaltar();
else console.log(await instalar(process.argv.includes("--instrumentar")));
