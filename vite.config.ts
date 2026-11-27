import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const MODULO = "virtual:jogo";
const RESOLVIDO = `\0${MODULO}`;
/** A letra de 8 bits do jogo, dentro da pasta de versão do build. */
const LETRA = "assets/fonts/web/Perfect_DOS_VGA_437_Win.ttf";

/** A pasta de versão do build que `npm run jogo` deixou em public/laser, ou null sem o jogo. */
function versaoDoJogo(laser: string) {
  try {
    const [versao] = readdirSync(path.join(laser, "version"));
    return versao && /^[\w.-]+$/.test(versao) && existsSync(path.join(laser, "index.html")) ? versao : null;
  } catch {
    return null;
  }
}

/**
 * `virtual:jogo`: se o jogo foi baixado e onde fica a letra dele. O nome da versão sai do disco quando o
 * Vite sobe (dev ou build), e não fica escrito em lugar nenhum. Baixou o jogo com o dev aberto: reinicie o dev.
 */
function jogo(): Plugin {
  let laser = path.resolve("public", "laser");
  let base = "/";
  return {
    name: "jogo",
    configResolved(config) {
      laser = path.join(config.publicDir || path.resolve(config.root, "public"), "laser");
      base = config.base;
    },
    resolveId: (id) => (id === MODULO ? RESOLVIDO : undefined),
    load(id) {
      if (id !== RESOLVIDO) return;
      const versao = versaoDoJogo(laser);
      const letra = versao && existsSync(path.join(laser, "version", versao, LETRA)) ? `${base}laser/version/${versao}/${LETRA}` : null;
      return `export const versao = ${JSON.stringify(versao)};\nexport const letra = ${JSON.stringify(letra)};\n`;
    },
  };
}

export default defineConfig({
  plugins: [react(), jogo()],
  // O jogo em public/laser tem o próprio index.html: as dependências saem só do index.html da página.
  optimizeDeps: { entries: ["index.html"] },
});
