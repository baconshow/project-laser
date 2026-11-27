# Project Laser

O Project Laser é o minigame 8-bit escondido do Brawl Stars. Este repositório é um fliperama para jogá-lo no
navegador, em tela cheia: alavanca e botão de ataque na tela com vibração no celular, teclado no computador e um
placar com recorde. O jogo roda do jeito que foi feito. O que está aqui é a moldura em volta dele.

O build original traz o próprio toque do jogo. Aqui ele dá lugar a controles no estilo do Brawl, com vibração.

## O que tem

- **Alavanca de toque.** Nasce onde o dedo encosta, em qualquer ponto da metade esquerda, e muda de jeito em cada
  fase: voo em oito direções na fase 1, troca de pista a cada passo do dedo na fase 2, pulo na fase 3.
- **Botão de ataque**, embaixo à direita. Cada toque é um tiro, mesmo mais rápido que o quadro do jogo: os toques
  entram numa fila e nenhuma tecla fica presa.
- **Vibração** (Android): um toque seco no abate, um mais longo quando leva dano, dois tempos quando a nave explode.
  iPhone e computador não vibram.
- **Placar:** pontos, recorde (guardado no navegador), anos-luz, abatidos e quantos passaram. Fica na faixa preta
  quando ela sobra e por cima do jogo quando não.
- **Letra nítida:** em tela com menos pontos que o jogo, ele desenha inteiro e a página reduz.
- **Tela cheia** no botão do canto.

## Rodar

Precisa de Node 22.12 ou mais novo e de git.

```sh
npm install
npm run dev
```

O `npm install` já baixa o jogo: ele roda o `git` e traz arquivos de um repositório de terceiros (veja abaixo),
que a página serve e o navegador executa. Sem rede, a instalação segue e a página diz como baixar depois.

## De onde vem o jogo

O build do jogo não faz parte deste repositório. `npm run jogo` (e o `npm install`, quando o jogo falta) baixa a
cópia pública do build original mantida por terceiros em
[github.com/andrei-paraschiv/project-laser-game](https://github.com/andrei-paraschiv/project-laser-game), sempre
no commit `cfd2df6` (fixado em `scripts/jogo.mjs`), para `public/laser` (fora do git) e então:

- tira o Google Analytics do HTML;
- acrescenta ao `main.js` avisos por evento (início de fase, abate, batida, tempo, morte, fim), de onde saem o
  placar e a vibração, e desliga o toque próprio do jogo. A jogabilidade não muda;
- guarda o `main.js` original em `.data/laser`, de onde a instalação sempre parte.

Se o commit fixado for trocado e algum trecho não for achado, a instalação para com erro e não grava nada pela
metade.
`npm run jogo:avisos` refaz só o `main.js`, sem rede.

Project Laser e Brawl Stars são da Supercell. Este projeto não tem ligação com a Supercell e não redistribui o
jogo. Não há confirmação de que a cópia de terceiros possa ser baixada, alterada ou publicada: quem instala baixa o
build por conta própria e responde pelo uso dele. O `npm run build` copia `public/laser` para `dist/`, então
publicar o `dist` publica também o jogo.

## Controles

| | Celular | Computador |
| --- | --- | --- |
| Mover (fase 1) | alavanca | setas |
| Atirar | botão vermelho | espaço |
| Trocar de pista (fase 2) | arrastar o dedo para cima ou para baixo | ↑ e ↓ |
| Pular (fase 3) | tocar na metade esquerda | ↑ |

## Estrutura

```
index.html
vite.config.ts                 plugin virtual:jogo: versão baixada e letra do jogo
scripts/jogo.mjs               instalador do jogo (npm run jogo)
scripts/lib/laser-avisos.mjs   os trechos acrescentados ao main.js
src/app.tsx                    a página
src/laser/arcade.tsx           iframe do jogo, controles, placar e botão de tela cheia
src/laser/controles.tsx        alavanca e ataque na tela
src/laser/alavanca.ts          contas da alavanca
src/laser/teclado.ts           teclas mandadas para dentro do iframe
src/laser/use-placar.ts        avisos do jogo viram pontos, vibração e tela cheia
src/laser/placar.ts            a pontuação
src/laser/marcador.tsx         onde e como o placar aparece
src/laser/vibrar.ts            padrões de vibração
src/laser/use-nitido.ts        letra nítida em tela pequena
src/laser/tela-cheia.tsx       botão de tela cheia
src/fliperama.css              layout do fliperama
src/kit.css                    letra, texto de HUD e placa do botão
```

## Testes

```sh
npm test            # alavanca, teclado, placar e avisos do instalador
npm run typecheck
npm run build
```

## English

An arcade shell for Project Laser, the hidden 8-bit minigame from Brawl Stars, playable in the browser. On phones
it adds an on-screen joystick that spawns under your thumb, an attack button and haptic feedback (Android); on
desktop you play with the arrow keys and space. A score bar with a local high score tracks kills, misses and
distance.

`npm install && npm run dev` is all it takes: the install step runs `git` to fetch a third-party public copy of the
original build, pinned to commit `cfd2df6`, from
[andrei-paraschiv/project-laser-game](https://github.com/andrei-paraschiv/project-laser-game) into `public/laser`
(not committed), strips Google Analytics and adds event hooks to `main.js`. The game itself belongs to Supercell and
is not part of this repository. This project is not affiliated with Supercell and does not redistribute the game;
fetching and using the third-party copy is up to whoever installs it. `npm run build` copies `public/laser` into
`dist/`, so deploying `dist` deploys the game too.

## Licença

MIT para o código deste repositório (veja [LICENSE](LICENSE)). O build do jogo não está incluído e é da Supercell.
A letra Lilita One vem do pacote `@fontsource/lilita-one` (SIL Open Font License 1.1).
