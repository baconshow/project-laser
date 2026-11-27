// O que o site acrescenta ao main.js do Project Laser: avisos por evento na janela e a troca do
// toque do jogo pelo do site. Nada da jogabilidade muda. Cada trecho procurado existe uma vez só
// no jogo: se um dia não existir, o jogo mudou e a instalação para com erro.

const aviso = (nome, detalhe) => `window.dispatchEvent(new CustomEvent("laser:${nome}"${detalhe ? `, { detail: ${detalhe} }` : ""}))`;

/** Os dois avisos da primeira instalação. Servem para voltar ao arquivo original sem baixar de novo. */
export const AVISOS_ANTIGOS = [
  ['null != this.owner.$PD && this.changeStateTo("$PD", null),', 'window.dispatchEvent(new CustomEvent("laser:abate", { detail: this.type })),\n                null != this.owner.$PD && this.changeStateTo("$PD", null),'],
  ["var e = this.playTime;", 'window.dispatchEvent(new CustomEvent("laser:tempo", { detail: t }));\n                var e = this.playTime;'],
];

/** O que o jogo avisa ao site. */
export const AVISOS = [
  // Inimigo morreu. Quem morre batendo na nave desliga a própria colisão antes: vira "batida", não "abate".
  // O meteoro desliga a colisão nos dois casos, e quem diz qual foi é o motivo da explosão: 0 é o foguete.
  // `$caiu` marca quem já foi derrubado, para não contar depois como "passou".
  [
    'null != this.owner.$PD && this.changeStateTo("$PD", null),',
    'this.$caiu = !0,\n                window.dispatchEvent(new CustomEvent(null != this.owner.$RE && !this.owner.$RE.collisionsEnabled && !(null != this.owner.$TC && 0 === this.owner.$TC.reason) ? "laser:batida" : "laser:abate", { detail: this.type })),\n                null != this.owner.$PD && this.changeStateTo("$PD", null),',
  ],
  // Na fase 3 o inimigo derrubado não morre: fica tonto no chão, e o corpo ainda sai pela borda. O abate é aqui.
  [
    'this.owner._internal_getFromParents("$V_", Se).playEnemyDie(),',
    `!this.owner.$Aa.$caiu && (this.owner.$Aa.$caiu = !0, ${aviso("abate", "this.owner.$Aa.type")}),\n                this.owner._internal_getFromParents("$V_", Se).playEnemyDie(),`,
  ],
  // Tempo de fase, a cada quadro.
  ["var e = this.playTime;", `${aviso("tempo", "t")};\n                var e = this.playTime;`],
  // Inimigo saiu pela borda esquerda sem ser derrubado (60 px de folga, para o desenho sumir inteiro).
  // Tiro e bônus passam pelo mesmo componente: só conta quem é inimigo (Ii), e uma vez só.
  [
    "this.$dA.position3d.x < this.$Ma.cullBounds._from && this.owner.add(Rn.EComponent(new Gr))",
    `!this.$avisou && this.owner.$Aa instanceof Ii && !this.owner.$Aa.$caiu && this.$dA.position3d.x < this.$Ma.viewportBounds._from - 60 && (this.$avisou = !0, ${aviso("passou", "this.owner.$Aa.type")}),\n                this.$dA.position3d.x < this.$Ma.cullBounds._from && this.owner.add(Rn.EComponent(new Gr))`,
  ],
  // Fase começou: 1 nave, 2 lesmas, 3 plataforma. Vale também para "jogar de novo".
  ["this.gameModel.isPlaying.set__(!0)", `${aviso("inicio", "this.gameModel.gameId")},\n            this.gameModel.isPlaying.set__(!0)`],
  // A fase 1 abre com uma conversa que só fecha com toque na tela: enquanto ela dura, o site tira os controles da frente.
  ["this.$g_(1.5, (function () {", `${aviso("conversa", "!0")},\n                this.$g_(1.5, (function () {`],
  ["this.$Ma.spawner.isEnabled = !0,", `${aviso("conversa", "!1")},\n                this.$Ma.spawner.isEnabled = !0,`],
  // Desfecho decidido (0 venceu, 1 morreu, 2 passagem secreta, 3 final): a morte vale para as três fases.
  ["this.gameModel.outcome = t", `1 == t && ${aviso("morte")},\n            this.gameModel.outcome = t`],
  // Nas fases 1 e 2 o desfecho só sai depois da animação: este é o instante da explosão.
  ["var t = S.sounds.game1.PLAYER_DIE;", `${aviso("morte")};\n            var t = S.sounds.game1.PLAYER_DIE;`],
  ["var t = S.sounds.game2.PLAYER_DIES;", `${aviso("morte")};\n                var t = S.sounds.game2.PLAYER_DIES;`],
  // A cena da fase vai trocar (vitória, fim de jogo, passagem), com o desfecho.
  ["e.gameModel.isPlaying.set__(!1)", `${aviso("fim", "e.gameModel.outcome")},\n                            e.gameModel.isPlaying.set__(!1)`],
  // EXIT GAME (e o fim da fase 3) mandava o iframe para link.brawlstars.com. Agora só avisa, e o site decide.
  ["bn.exit = function () {", `bn.exit = function () {\n            return void ${aviso("sair")};`],
];

/** A camada de controle: o site desenha a alavanca e o ataque e manda teclas. */
export const TOQUE = [
  // No Android o jogo punha só a própria caixa em tela cheia, e o placar e os controles do site sumiam. Agora só avisa.
  ["requestFullScreen: function () {", `requestFullScreen: function () {\n                return void ${aviso("telacheia")};`],
  // Com o toque próprio ligado, o jogo desliga o teclado. Sem ele, as teclas que o site manda valem também no celular.
  ["addTouchUI: function (t) {", "addTouchUI: function (t) {\n            return;"],
];

const vezes = (js, trecho) => js.split(trecho).length - 1;

/** Aplica os trechos. Cada "de" tem de aparecer uma vez só. */
export function aplicar(js, pares) {
  return pares.reduce((atual, [de, para]) => {
    const achei = vezes(atual, de);
    if (achei !== 1) throw new Error(`o jogo mudou: esperava um só "${de.slice(0, 40)}", achei ${achei}`);
    return atual.replace(de, () => para);
  }, js);
}

/** Desfaz os trechos: cada "para" volta a ser o "de". */
export function desfazer(js, pares) {
  return pares.reduce((atual, [de, para]) => atual.split(para).join(de), js);
}

/**
 * O main.js do jogo, do jeito que o site usa. Só a partir do original: cada trecho novo termina com o
 * trecho procurado, então aplicar por cima do que já foi instalado passaria na conferência e avisaria em dobro.
 */
export function comAvisos(original) {
  if (original.includes("laser:")) throw new Error("este main.js já tem avisos: a instalação parte do original");
  return aplicar(original, [...AVISOS, ...TOQUE]);
}

/** Volta um main.js já instalado (por esta versão ou pela primeira) ao original do jogo. */
export function semAvisos(js) {
  const original = desfazer(desfazer(js, [...AVISOS, ...TOQUE]), AVISOS_ANTIGOS);
  if (original.includes("laser:")) throw new Error("não reconheço este main.js: rode `npm run jogo` para baixar o jogo de novo");
  return original;
}
