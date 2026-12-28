/* PARATA: la barra con cui l'Assassino para un colpo, o chiunque si difende da un contrattacco: una livella a bolla con un segno che ci scorre sopra. Un tocco ovunque, Spazio o Invio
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
  // passo: millisecondi dal fotogramma prima. Se il gioco si inceppa il segno rallenta, non salta oltre l'intervallo. x2 vale solo quando para Auto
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
    const { formato: F } = this.stanza, { colori: C, parata: A } = ASPETTO, { barra: b, partita: p, esito, fondo: g } = this, { contro } = p.stato;
    const largo = Math.min(A.largo, F.largo - 48), x = Math.floor((F.largo - largo) / 2), y = F.fascia.y, posto = v => x + Math.round(v * largo);
    this.velo.setSize(F.largo, F.alto);
    const tinta = { perfetta: C.bene, blocco: C.oro, fallita: C.male }[esito] || this.colore({ tipo: contro ? contro.chi[0] : R.parante(p.stato).id });
    g.fillStyle(C.fondo); g.fillRect(0, y, F.largo, A.alta);
    g.fillStyle(tinta); g.fillRect(0, y, F.largo, 3); g.fillRect(0, y + A.alta - 3, F.largo, 3);
    const titolo = p.t(esito ? { perfetta: 'grafica.parata.perfetta', blocco: 'grafica.parata.blocco', fallita: 'grafica.parata.fallita' }[esito] : contro ? 'grafica.parata.difenditi' : 'ui.parata').toUpperCase();
    this.testo(Math.floor((F.largo - this.larga(titolo) * 2) / 2), y + 10, titolo, esito ? tinta : C.testo, 2);

    // La fiala della livella: capi tondi a scalini, un riflesso pieno in alto
    const h = A.fiala, su = y + 44, fiala = (m, colore) => {
      g.fillStyle(colore);
      g.fillRect(x - 6 - m, su - m, largo + 12 + m * 2, h + m * 2); g.fillRect(x - 9 - m, su + 3 - m, largo + 18 + m * 2, h - 6 + m * 2); g.fillRect(x - 11 - m, su + 6 - m, largo + 22 + m * 2, h - 12 + m * 2);
    };
    fiala(2, 0x14111c); fiala(0, A.vuoto);
    const da = posto(b.mezzo - b.centro / 2), a = posto(b.mezzo + b.centro / 2), bordo = Math.max(3, Math.round(b.bordo * largo));
    g.fillStyle(A.centro); g.fillRect(da, su, a - da, h);
    g.fillStyle(A.riflesso); g.fillRect(x - 4, su + 3, largo + 8, 2);
    for (const X of [da - bordo, a]) {        // le due barrette, un po' più lunghe della fiala
      g.fillStyle(0x14111c); g.fillRect(X - 1, su - A.sporge - 1, bordo + 2, h + A.sporge * 2 + 2);
      g.fillStyle(C.oro); g.fillRect(X, su - A.sporge, bordo, h + A.sporge * 2);
    }
    const s = posto(this.vista);              // il segno che scorre: il suo centro è il punto che conta
    g.fillStyle(0x14111c); g.fillRect(s - 4, su - 6, 9, h + 12);
    g.fillStyle(esito ? tinta : C.testo); g.fillRect(s - 2, su - 4, 5, h + 8);

    const sotto = p.t(this.auto ? 'ui.parataAuto' : contro ? 'ui.controTesto' : 'ui.parataTesto');
    this.testo(Math.floor((F.largo - this.larga(sotto)) / 2), y + A.alta - 21, sotto, C.tenue);
  }
}
