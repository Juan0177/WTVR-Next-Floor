/* TESTATA: piano e round, Menu, Buff (o ciò che si vince, nei Sotterranei e nel cimitero) e i pulsanti in alto a destra.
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
    const accanto = F.pausa[1] === F.tasti;
    if (!accanto) x = F.buff[0] + F.buff[2];
    const [, by, bl, ba] = F.buff, [, y, , a] = F.pausa, l = largo(p.t('grafica.menu'));
    // Il riquadro si allarga per tutte le valute in palio, se restano liberi i turni o il piano; altrimenti c'è solo la prima, e nei Sotterranei toccandolo si legge tutto il bottino
    const voci = this.vociBuff(), serve = this.largoVoci(voci) + TASTO.lato * 2, limite = accanto ? F.round[0] + this.larga(this.nomePiano()) + 14 : F.turni[0] + this.postoTurno(D.generali.azioniInBarra + 1) - 1;
    this.tutteLeVoci = voci.length > 1 && x - Math.max(bl, serve) - TASTO.stacco - l >= limite;
    const largoBuff = this.tutteLeVoci ? Math.max(bl, serve) : bl;
    this.buff = [prendi(largoBuff), by, largoBuff, ba];
    this.pausa = [prendi(l), y, l, a];
    this.metti(this.zonaBuff, this.postoBuff());
    this.metti(this.zonaPausa, [this.pausa[0] - 2, y - 4, l + 4, 36]);
  },
  nomePiano() {
    const p = this.partita, { regione, ondata, tomba, piano, sfida, ingaggio, volte } = p.stato || {};
    return !p.stato ? '' : p.stato.stampede ? p.tOmbra(tomba, 'ondata', { ondata: p.stato.stampede.ondata + 1, totale: R.ondateStampede }) : tomba ? (volte > 1 ? p.t('grafica.volte.breve', { volte }) : p.tOmbra(tomba, 'breve')) : p.stato.scuola ? p.t('grafica.scuola.nome') : p.stato.vena ? p.tVena('breve', p.stato) : ondata ? p.t('ondate.ondata', { ondata }) : `${ingaggio ? p.t(`ingaggi.capitoli.${ingaggio}.nome`) : sfida ? p.t('grafica.quest.breve') : p.t(`regioni.${regione}.breve`)} ${piano}/${R.pianiRun(p.stato).length}`;
  },
  // Che cosa c'è nel riquadro dei buff: quanti sono o, dove non se ne prendono, tutto ciò che si vince. minimo: nei Sotterranei crescono, e il posto si tiene da subito
  vociBuff() {
    const p = this.partita, { regione, ondata, tomba, buff, guadagni, volte } = p.stato || {};
    if (!p.stato) return [];
    if (tomba === R.PROVA) return [{ icona: 'stella', testo: p.tOmbra(tomba, 'inPalio') }];
    if (p.stato.stampede) return [{ icona: 'essenza', testo: `+${guadagni.essenzaOmbre || R.premioStampede(p.stato.stampede.vinte)}` }];
    if (tomba) {
      const lacrime = guadagni.lacrime || R.lacrimeOmbra(p.progressi, tomba, volte);
      return [{ icona: 'essenza', testo: `+${guadagni.essenzaOmbre || R.premioOmbra(p.progressi, tomba, undefined, volte)}` }, ...(lacrime ? [{ icona: 'lacrima', testo: `+${lacrime}` }] : [])];
    }
    if (p.stato.vena) return [{ icona: ASPETTO.valute.rune.icona, testo: `+${D.vena.rune}` }];
    if (!ondata) return [{ icona: 'buff', testo: p.t('ui.buff', { numero: buff.length }) }];
    const bottino = R.bottino(p.stato), { materiali = {} } = D.regioni[regione];
    return ['oro', ...R.MATERIALI.filter(k => materiali[k] > 0)].map(k => ({ icona: ASPETTO.valute[k].icona, testo: p.breve(bottino[k]), minimo: this.larga('8888') }));
  },
  largoVoci(voci) { return voci.reduce((t, v) => t + 18 + Math.max(v.minimo || 0, this.larga(v.testo)) + 8, -8); },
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
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, [x, y] = F.round, { piano } = p.stato, pausa = this.postoPausa();
    const { ondata, tomba, volte = 1 } = p.stato, piani = R.pianiRun(p.stato).length, testi = [[this.nomePiano(), C.testo]];
    if (p.turni.length) testi.push(p.furia > 1 ? [`${p.round}: ${p.t('ui.furiaBreve', { molt: p.furia })}`, C.male] : [p.t('ui.round', { round: p.round }), C.tenue]);
    // Non deve finire sotto ai pulsanti: se su una riga non ci sta va su due, dove c'è posto, e se non basta si toglie il nome della zona
    const accanto = pausa[1] < y + 20, dopo = accanto ? pausa[0] : this.TASTI.find(t => t.x !== null).x, fila = () => testi.reduce((t, [s]) => t + this.larga(s) + 8, 4), colonna = () => Math.max(...testi.map(([s]) => this.larga(s))) + 12;
    const ciSta = l => x + l <= dopo - 2, due = () => !ciSta(fila()) && accanto && testi.length > 1;
    if (!ondata && !tomba && !p.stato.scuola && !ciSta(due() ? colonna() : fila())) testi[0][0] = p.stato.vena ? Object.values(p.numeroVena()).join('/') : `${piano}/${piani}`;
    // Contro un'ombra affrontata più volte insieme i round possono passare cento: prima si toglie il numero del round, che la furia cresce comunque a ogni round, poi il nome
    if (volte > 1 && p.furia > 1 && testi[1] && !ciSta(due() ? colonna() : fila())) testi[1][0] = p.t('ui.furiaBreve', { molt: p.furia });
    if (volte > 1 && !ciSta(due() ? colonna() : fila())) testi[0][0] = p.perVolte(volte).trim();
    if (due()) {
      this.scheda(x, F.turni[1], colonna(), ALTO_TURNO, C.fondo, C.bordo);
      testi.forEach(([s, c], i) => this.testo(x + 6, F.turni[1] + 5 + i * 15, s, c));
    } else {
      this.scheda(x, y, fila(), 20, C.fondo, C.bordo);
      testi.reduce((xx, [s, c]) => { this.testo(xx, y + 4, s, c); return xx + this.larga(s) + 8; }, x + 6);
    }
    const [bx, by, bl, ba] = this.postoBuff(), voci = this.vociBuff().slice(0, this.tutteLeVoci ? undefined : 1).map(v => ({ ...v, minimo: 0 }));
    this.scheda(bx, by, bl, ba, C.scheda, C.bordo);
    voci.reduce((xx, v) => { this.icona(xx, by + 7, v.icona); this.testo(xx + 18, by + 8, v.testo); return xx + 26 + this.larga(v.testo); }, bx + Math.floor((bl - this.largoVoci(voci)) / 2));
  },
  disegnaPausa() {
    const C = ASPETTO.colori, [x, y, l, a] = this.postoPausa(), nome = this.partita.t('grafica.menu');
    this.scheda(x, y, l, a, C.scheda, C.bordo);
    this.testo(x + Math.floor((l - this.larga(nome) + 1) / 2), y + 8, nome);
  },
});
