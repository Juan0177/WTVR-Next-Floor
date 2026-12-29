/* PARATA: la barra con cui l'Assassino para un colpo, o chiunque si difende da un contrattacco, con un segno che ci scorre sopra. Un tocco ovunque, Spazio o Invio
   lo ferma. Dov'è il segno e com'è andata lo dicono le REGOLE: qui si disegna, e si guarda dov'era nell'ultimo fotogramma visto. */
class Parata extends Mattoni {
  constructor(stanza) {
    super(stanza, PIANI.pannello + 30);
    this.stanza = stanza;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.velo = stanza.add.zone(0, 0, 10, 10).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 32).setInteractive();   // copre i comandi dello scontro
    this.velo.input.enabled = false;
    this.velo.on('pointerdown', () => this.tocca());
    stanza.input.keyboard?.on('keydown', e => { if (!e.repeat && ['Enter', ' '].includes(e.key)) this.tocca(); });
  }

  // auto: { esito, ms } se para da solo. Restituisce quando si è fermato il segno, null se è arrivato in fondo; undefined se la partita è cambiata
  gioca(barra, partita, auto) {
    Object.assign(this, { barra, partita, auto, passati: -D.generali.parata.attesa, esito: null, vista: barra.inizio });
    this.velo.input.enabled = true;
    this.disegna();
    return new Promise(fine => { this.fine = fine; });
  }
  tocca() { if (this.fine && !this.auto && !this.esito && this.passati >= 0) this.ferma(this.passati); }
  // passo: millisecondi dal fotogramma prima. Se il gioco si inceppa il segno rallenta, non salta oltre il verde. x2 vale solo quando para Auto
  scorri(passo) {
    if (!this.fine || this.esito) return;
    this.passati += Math.min(50, passo) * (this.auto && this.partita.veloce ? 2 : 1);
    if (this.auto && this.auto.ms !== null && this.passati >= this.auto.ms) this.passati = this.auto.ms;
    const x = R.posizioneParata(this.barra, Math.max(0, this.passati));
    if (x === null) return this.ferma(null);
    this.vista = x;
    if (this.auto?.ms === this.passati) return this.ferma(this.passati);
    this.disegna();
  }
  // Il segno resta fermo un momento, perché si veda dove si è preso
  ferma(ms) {
    this.esito = this.auto ? this.auto.esito : R.esitoParata(this.barra, ms);
    this.disegna();
    if (this.esito === 'perfetta') this.stanza.scossa(4);
    this.stanza.time.delayedCall(ASPETTO.parata.fermo, () => this.chiudi(ms));
  }
  chiudi(ms) {
    const { fine } = this;
    this.fine = null;
    this.velo.input.enabled = false;
    this.pulisci();
    fine?.(ms);
  }

  disegna() {
    this.pulisci();
    if (!this.velo.input.enabled) return;
    const { formato: F } = this.stanza, { colori: C, parata: A } = ASPETTO, { barra: b, partita: p, esito, fondo: g } = this, { contro } = p.stato, mano = b.mano && (p.difeso || 'lui');
    const largo = Math.min(A.largo, F.largo - 48), x = Math.floor((F.largo - largo) / 2), y = F.fascia.y, posto = v => x + Math.round(v * largo);
    this.velo.setSize(F.largo, F.alto);
    const tinta = { perfetta: C.bene, blocco: C.oro, fallita: C.male }[esito] || this.colore({ tipo: contro ? contro.chi[0] : mano ? mano : R.parante(p.stato).id });
    g.fillStyle(C.fondo); g.fillRect(0, y, F.largo, A.alta);
    g.fillStyle(tinta); g.fillRect(0, y, F.largo, 3); g.fillRect(0, y + A.alta - 3, F.largo, 3);
    const titolo = p.t(esito ? { perfetta: 'grafica.parata.perfetta', blocco: 'grafica.parata.blocco', fallita: 'grafica.parata.fallita' }[esito] : contro ? 'grafica.parata.difenditi' : mano ? 'grafica.casa.difendi' : 'ui.parata').toUpperCase();
    this.testo(Math.floor((F.largo - this.larga(titolo) * 2) / 2), y + 10, titolo, esito ? tinta : C.testo, 2);

    // La barra, a tinte piene: rosso ai lati, giallo verso il centro, verde stretto in mezzo. La cornice finisce a punta
    const h = A.barra, su = y + 46;
    const cornice = (m, colore) => {
      g.fillStyle(colore); g.fillRect(x - m, su - m, largo + m * 2, h + m * 2);
      for (let k = 0; k < h / 2 + m; k++) for (const X of [x - m - k - 1, x + largo + m + k]) g.fillRect(X, su - m + k, 1, h + (m - k) * 2);
    };
    cornice(5, A.scuro); cornice(3, A.cornice); cornice(0, A.scuro);
    const da = posto(b.mezzo - b.centro / 2), a = posto(b.mezzo + b.centro / 2), da2 = posto(b.mezzo - b.centro / 2 - b.bordo), a2 = posto(b.mezzo + b.centro / 2 + b.bordo);
    g.fillStyle(A.rosso); g.fillRect(x, su, largo, h);
    g.fillStyle(A.tacche); for (let k = 1; k < 12; k++) g.fillRect(posto(k / 12), su, 1, h);
    g.fillStyle(A.scuro); g.fillRect(da2 - 1, su, a2 - da2 + 2, h);
    g.fillStyle(A.giallo); g.fillRect(da2, su, da - da2 - 1, h); g.fillRect(a + 1, su, a2 - a - 1, h);
    g.fillStyle(A.verde); g.fillRect(da, su, a - da, h);

    // Il segno che scorre: una freccia sopra e una riga sottile, che è il punto che conta
    const s = posto(this.vista), freccia = (m, colore) => { g.fillStyle(colore); for (let k = 0; k < 7 + m; k++) g.fillRect(s - 6 - m + k, su - 13 - m + k, 13 + (m - k) * 2, 1); };
    g.fillStyle(A.scuro); g.fillRect(s - 1, su - 6, 3, h + 9);
    freccia(2, A.scuro); freccia(0, esito ? tinta : C.testo);
    g.fillStyle(C.testo); g.fillRect(s, su - 6, 1, h + 8);

    const sotto = p.t(this.auto ? 'ui.parataAuto' : contro || mano ? 'ui.controTesto' : 'ui.parataTesto');
    this.sotto = this.larga(sotto);           // il tasto da premere si mette lì accanto
    this.testo(Math.floor((F.largo - this.sotto) / 2), y + A.alta - 21, sotto, C.tenue);
  }
}
