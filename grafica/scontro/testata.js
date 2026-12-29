/* TESTATA: piano e round, Menu, Buff e i pulsanti in alto a destra.
   Un pulsante nuovo è una voce di TASTI_SCONTRO: si mettono da soli in fila, da destra, e chi non c'è non lascia un buco. Ognuno è largo quanto la sua scritta, con lo stesso spazio ai lati.
   nome o icona: che cosa c'è scritto; tocca: che cosa fa; acceso: quando è dorato; c: quando compare (senza, sempre); azione e lettera: il tasto da mostrare con tastiera o controller. */
const TASTI_SCONTRO = [
  { nome: p => TESTI[p.lingua].sigla, tocca: p => p.cambiaLingua() },
  { nome: () => 'x' + D.tempi.moltiplicatoreVeloce, acceso: p => p.veloce, tocca: p => p.cambiaVeloce(), azione: 'veloce', lettera: 'X' },
  { nome: p => p.t('ui.auto'), acceso: p => p.auto, tocca: p => p.cambiaAuto(), azione: 'auto', lettera: 'A', c: p => !p.senzaAuto },
  { icona: 'schermo', c: () => !!document.fullscreenEnabled, tocca: () => {}, rilascio: () => schermoIntero() },   // il browser concede lo schermo intero solo al rilascio del dito
];
const TASTO = { lato: 9, minimo: 34, stacco: 4 };   // lato: lo spazio tra la scritta e il bordo; stacco: tra un pulsante e l'altro
Object.assign(Pannello.prototype, {
  creaTasti() {
    this.TASTI = TASTI_SCONTRO.map(t => {
      const z = this.zona(0, 0, TASTO.minimo, 36, () => Effetti.tocco(() => t.tocca(this.partita)));
      if (t.rilascio) z.on('pointerup', t.rilascio);
      return { ...t, zona: z };
    });
  },
  // Da destra verso sinistra. In orizzontale Buff e Menu stanno sulla stessa riga, e seguono se manca qualcuno
  disponiTasti() {
    const F = this.scena.formato, p = this.partita, vivi = this.TASTI.filter(t => !t.c || t.c(p)), largo = nome => Math.max(TASTO.minimo, this.larga(nome) - 1 + TASTO.lato * 2);
    let x = F.largo - 4;
    const prendi = l => { x -= l + TASTO.stacco; return x + TASTO.stacco; };
    this.TASTI.forEach(t => { t.x = null; t.zona.input.enabled = false; });
    for (const t of [...vivi].reverse()) { t.l = t.icona ? TASTO.minimo : largo(t.nome(p)); t.x = prendi(t.l); this.metti(t.zona, [t.x - 2, F.tasti - 4, t.l + 4, 36]); }
    if (F.pausa[1] !== F.tasti) x = F.buff[0] + F.buff[2];
    const [, by, bl, ba] = F.buff, [, y, , a] = F.pausa, l = largo(p.t('grafica.menu'));
    this.buff = [prendi(bl), by, bl, ba];
    this.pausa = [prendi(l), y, l, a];
    this.metti(this.zonaBuff, this.postoBuff());
    this.metti(this.zonaPausa, [this.pausa[0] - 2, y - 4, l + 4, 36]);
  },
  postoBuff() { return this.buff || this.scena.formato.buff; },
  postoPausa() { return this.pausa || this.scena.formato.pausa; },
  disegnaTasti() {
    const C = ASPETTO.colori, F = this.scena.formato, p = this.partita;
    for (const t of this.TASTI) if (t.x !== null) {
      const acceso = t.acceso?.(p);
      this.scheda(t.x, F.tasti, t.l, 28, acceso ? C.oro : C.scheda, acceso ? C.testo : C.bordo);
      if (t.icona) this.icona(t.x + Math.floor((t.l - 13) / 2), F.tasti + 7, t.icona);
      else this.testo(t.x + Math.floor((t.l - this.larga(t.nome(p)) + 1) / 2), F.tasti + 8, t.nome(p), acceso ? 0x14111c : C.testo);
    }
  },
  disegnaPiano() {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, [x, y] = F.round, { piano, buff } = p.stato, pausa = this.postoPausa();
    const { regione, ondata, tomba } = p.stato, piani = R.pianiRun(p.stato).length, testi = [[tomba ? p.tOmbra(tomba, 'breve') : ondata ? p.t('ondate.ondata', { ondata }) : `${p.stato.sfida ? p.t('grafica.quest.breve') : p.t(`regioni.${regione}.breve`)} ${piano}/${piani}`, C.testo]];
    if (p.turni.length) testi.push(p.furia > 1 ? [`${p.round}: ${p.t('ui.furiaBreve', { molt: p.furia })}`, C.male] : [p.t('ui.round', { round: p.round }), C.tenue]);
    // Non deve finire sotto ai pulsanti: se su una riga non ci sta va su due, dove c'è posto, e se non basta si toglie il nome della zona
    const accanto = pausa[1] < y + 20, dopo = accanto ? pausa[0] : this.TASTI.find(t => t.x !== null).x, fila = () => testi.reduce((t, [s]) => t + this.larga(s) + 8, 4), colonna = () => Math.max(...testi.map(([s]) => this.larga(s))) + 12;
    const ciSta = l => x + l <= dopo - 2, due = () => !ciSta(fila()) && accanto && testi.length > 1;
    if (!ondata && !tomba && !ciSta(due() ? colonna() : fila())) testi[0][0] = `${piano}/${piani}`;
    if (due()) {
      this.scheda(x, F.turni[1], colonna(), ALTO_TURNO, C.fondo, C.bordo);
      testi.forEach(([s, c], i) => this.testo(x + 6, F.turni[1] + 5 + i * 15, s, c));
    } else {
      this.scheda(x, y, fila(), 20, C.fondo, C.bordo);
      testi.reduce((xx, [s, c]) => { this.testo(xx, y + 4, s, c); return xx + this.larga(s) + 8; }, x + 6);
    }
    const [bx, by, bl, ba] = this.postoBuff(), nome = tomba === R.PROVA ? p.tOmbra(tomba, 'inPalio') : tomba ? `+${p.stato.guadagni.essenzaOmbre || R.premioOmbra(p.progressi, tomba)}` : ondata ? p.breve(R.bottino(p.stato).oro) : p.t('ui.buff', { numero: buff.length }), l = this.larga(nome) + 18;
    this.scheda(bx, by, bl, ba, C.scheda, C.bordo);
    this.icona(bx + Math.floor((bl - l) / 2), by + 7, tomba === R.PROVA ? 'stella' : tomba ? 'essenza' : ondata ? 'oro' : 'buff');
    this.testo(bx + Math.floor((bl - l) / 2) + 18, by + 8, nome);
  },
  disegnaPausa() {
    const C = ASPETTO.colori, [x, y, l, a] = this.postoPausa(), nome = this.partita.t('grafica.menu');
    this.scheda(x, y, l, a, C.scheda, C.bordo);
    this.testo(x + Math.floor((l - this.larga(nome) + 1) / 2), y + 8, nome);
  },
});
