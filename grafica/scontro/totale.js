/* TOTALE: in alto a destra, quanto ha fatto l'attacco in corso. Sale a ogni colpo che arriva e resta un momento dopo l'ultimo.
   Che cosa entra nella somma lo decide R.conta: qui arriva il numero già fatto (ev.somma). Tempi in ASPETTO.totale. */
const LATO_TOTALE = 11;                       // lo spazio tra le scritte e il bordo
const STACCO_TOTALE = 11;                     // da ciò che ha sopra
const SOPRA_AL_NOME = 48;                     // sotto al foglio della Legenda: quanto occupano, sopra a un nome, la mossa da finire e che cosa farà
class Totale extends Mattoni {
  constructor(pannello) {
    super(pannello.scena, PIANI.pannello + 6);
    this.pannello = pannello;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
  }
  segna(somma) {
    this.breve = false;
    this.disegna(this.numero = this.pannello.partita.cifra(Math.round(somma)));
    this.fine?.remove();
    this.fine = this.scena.time.delayedCall(ASPETTO.totale.resta, () => this.togli());
  }
  togli() { this.fine?.remove(); this.fine = this.numero = this.dove = null; this.pulisci(); }
  // A ogni disegno del pannello, dopo targhe e intenzioni: se è tornata la Legenda si sposta sotto, e se copre che cosa faranno i nemici se ne va prima, perché adesso serve quello
  scansa() {
    if (!this.numero) return;
    this.disegna(this.numero);
    const [ix, iy] = this.scena.formato.inquadra, [x, y, l, a] = this.dove || [0, 0, 0, 0];
    if (this.breve || ![...this.pannello.postiIntento.values()].some(([X, Y, L, A]) => X - ix < x + l && X - ix + L > x && Y - iy < y + a && Y - iy + A > y)) return;
    this.breve = true; this.fine?.remove();
    this.fine = this.scena.time.delayedCall(ASPETTO.totale.scansa, () => this.togli());
  }
  // Dove sta: sotto ai pulsanti, con il bordo destro in fila con l'ultimo. In verticale lì arrivano le targhe della zona e il foglio della Legenda, e si mette sotto anche a quelli
  posto(l, a) {
    const F = this.scena.formato, foglio = this.foglio(F, l), su = foglio ? foglio[1] + foglio[3] + 3 : F.cima ? F.cima + STACCO_TOTALE + this.pannello.inVista().length * PASSO_ETICHETTE : F.tasti + 28 + 7 + STACCO_TOTALE;   // 7: quanto sporgono sotto ai pulsanti le lettere dei tasti (suggerimenti.js)
    return [F.largo - 4 - l, this.sottoTarghe(F, su, l, a), l, a];
  }
  // Il foglio della Legenda, se sta in cima e arriva fin qui
  foglio(F, l) {
    const r = F.cima && !F.legenda?.inBasso && this.pannello.legenda?.riquadro;
    return r && r[0] + r[2] > this.sinistra(F, l) ? r : null;
  }
  sinistra(F, l) { return F.largo - 4 - Math.max(l, this.larga(this.pannello.partita.cifra(9999999)) * 2 - 2 + LATO_TOTALE * 2); }
  // In cima il Portinaio e la Torre, e nel Mezzanino l'Entità, sono più alti degli altri: il loro nome e la loro vita arrivano qui, e si mette sotto. Si guarda il posto di un numero lungo, così mentre la somma cresce non salta
  sottoTarghe(F, su, l, a) {
    const { stato } = this.pannello.partita;
    if (!stato?.quote && !stato?.apertura && !this.foglio(F, l)) return su;
    const da = this.sinistra(F, l), [ix, iy] = F.inquadra, prima = su;
    for (const [x, y, largo, alto] of [...(this.pannello.nomiAdesso || [])].sort((p, q) => p[1] - q[1])) if (x - ix + largo > da && y - iy < su + a + (su === prima && this.foglio(F, l) ? SOPRA_AL_NOME : 0) && y - iy + alto > su) su = y - iy + alto + 3;   // dal più in alto: scendendo può arrivare sul nome di un altro
    return su;
  }
  disegna(numero) {
    if (this.pannello.guida?.riquadro && this.scena.formato.legenda.inBasso) return;   // in verticale lì c'è il foglio della Guida
    const C = ASPETTO.colori, nome = this.pannello.partita.t('grafica.scontro.totale'), l = Math.max(this.larga(nome) - 1, this.larga(numero) * 2 - 2) + LATO_TOTALE * 2, [x, y] = this.posto(l, 49), fine = x + l - LATO_TOTALE;   // l'ultima lettera ha un punto vuoto a destra, il doppio nel numero
    this.dove = [x, y, l, 49];
    this.pulisci();
    this.scheda(x, y, l, 49, C.fondo, C.bordoVivo);
    this.testo(fine + 1 - this.larga(nome), y + 6, nome, C.tenue);
    this.testo(fine + 2 - this.larga(numero) * 2, y + 20, numero, C.oro, 2);
  }
}
