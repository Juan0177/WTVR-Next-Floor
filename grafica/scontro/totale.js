/* TOTALE: in alto a destra, quanto ha fatto l'attacco in corso. Sale a ogni colpo che arriva e resta un momento dopo l'ultimo.
   Che cosa entra nella somma lo decide R.conta: qui arriva il numero già fatto (ev.somma). Tempi in ASPETTO.totale. */
class Totale extends Mattoni {
  constructor(pannello) {
    super(pannello.scena, PIANI.pannello + 6);
    this.pannello = pannello;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
  }
  segna(somma) {
    this.disegna(String(Math.round(somma)));
    this.fine?.remove();
    this.fine = this.scena.time.delayedCall(ASPETTO.totale.resta, () => this.togli());
  }
  togli() { this.fine?.remove(); this.fine = null; this.pulisci(); }
  // Dove sta: sotto ai pulsanti, attaccato al bordo. In verticale lì arrivano le targhe della zona, e si mette sotto anche a quelle
  posto(l, a) {
    const F = this.scena.formato, su = F.cima ? F.cima + 5 + this.pannello.inVista().length * PASSO_ETICHETTE : F.tasti + 34;
    return [F.largo - 4 - l, su, l, a];
  }
  disegna(numero) {
    const C = ASPETTO.colori, nome = this.pannello.partita.t('grafica.scontro.totale'), l = Math.max(this.larga(nome), this.larga(numero) * 2) + 14, [x, y] = this.posto(l, 42);
    this.pulisci();
    this.scheda(x, y, l, 42, C.fondo, C.bordoVivo);
    this.testo(x + l - 7 - this.larga(nome), y + 3, nome, C.tenue);
    this.testo(x + l - 6 - this.larga(numero) * 2, y + 16, numero, C.oro, 2);
  }
}
