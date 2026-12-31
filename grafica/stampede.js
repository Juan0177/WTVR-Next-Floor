/* STAMPEDE: le pagine di quando tutti i boss escono dalle tombe. Alla fossa si formano le due squadre, prima di ogni scontro si vede chi c'è nell'ondata, alla fine com'è andata.
   Il buff si sceglie nella pagina di sempre (buff.js). Le regole (R.iniziaStampede, R.ondataStampede, R.scambiaOndata, R.entraOndata) sono in prototipo/index.html, i testi in TESTI.stampede. */
const tinteSquadre = () => [ASPETTO.colori.oro, ASPETTO.colori.essenza];
Object.assign(Schermate.prototype, {
  st(chiave, valori) { return this.partita.tOmbra(R.STAMPEDE, chiave, valori); },
  stampede(f, p) {
    const { progressi } = p, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, { piede } = ASPETTO.torre, [prima, seconda] = R.quantiStampede(progressi), due = progressi.liberato ? 'Due' : '', ci = R.perStampede(progressi), aperta = R.stampedeAperta(progressi), { vinte, persa } = progressi.stampede;
    this.pagina(this.st('nome'), () => {
      f.paragrafo(this.st(persa ? 'persa' : 'testo'), persa ? C.male : C.testo);
      if (!persa && !aperta) f.paragrafo(this.st('mancano' + due, { numero: prima, prima, seconda, mancano: prima + seconda - ci.length }), C.oro);
      if (aperta) {
        const squadre = R.squadreProposte(progressi), noti = R.perStampede(progressi);
        if (this.rivaliStampede(squadre)) f.paragrafo(this.allarmeStampede(squadre), C.male);
        f.paragrafo(this.st('forma' + due, { numero: prima, prima, seconda }));
        f.colonne(squadre.map((ids, i) => () => this.cartaSquadra(f, p, ids, 'squadraStampede', noti, this.st('squadra', { numero: i + 1 }))), 240);
        const divisi = this.avvisoDivisi(squadre);
        if (divisi) f.paragrafo(divisi, C.oro);
      }
      const essenza = R.premioStampede(vinte), prossima = !vinte && progressi.stampede.blocca;
      f.colonne([
        () => f.carta({ titolo: this.st('come'), icona: 'mischia', righe: [this.st('regola', { ondate: R.ondateStampede }), { testo: this.st('buff', { numero: D.stampede.buff }), colore: C.testo }] }),
        () => f.carta({ titolo: this.st('premi'), icona: 'essenza', righe: [{ testo: vinte ? this.st('premio', { essenza }) : this.st('premioPrima', { essenza, poi: R.premioStampede(1) }), colore: C.essenza }, ...(prossima ? [{ testo: this.st('apre', { regione: p.nomeRegione(D.stampede.chiude) }), colore: C.bene }] : []),
          { testo: this.st('rischio'), colore: C.male }, ...(vinte ? [this.st('vinte', { volte: vinte })] : [])] })], 240);
    }, 'villaggio', { x: 0, y: 37, l: F.largo, a: F.alto - 37 - piede });
    const l = Math.min(360, F.largo - 16);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, F.alto - piede, F.largo, 1);
    c.bottone(Math.floor((F.largo - l) / 2), F.alto - piede + 6, l, piede - 12, this.st('sfida'), () => p.scendeNellaFossa(), { vivo: aperta, spento: !aperta, tasto: 'entra' });
  },
  // John e Jane nella stessa squadra: solo così hanno la ulti in due. Divisi, dalla prima vittoria ognuno ha la sua
  insiemeStampede(squadre) { return squadre.some(l => ['lui', 'lei'].every(id => l.includes(id))); },
  avvisoDivisi(squadre) { return this.insiemeStampede(squadre) ? '' : R.soleAperte(this.partita.progressi) ? this.sq('divisiSole') : this.st('divisi'); },
  // Clara e Fosca nella stessa squadra: di solito basta una distrazione negli scambi, quindi si dice in quale
  rivaliStampede(squadre) { return squadre.some(l => R.rivali(l)); },
  allarmeStampede(squadre) { return `${this.st('squadra', { numero: squadre.findIndex(l => R.rivali(l)) + 1 })}: ${this.partita.testoRivali('rivaliPrima')}`; },
  // Si può partire lo stesso, ma solo dopo averlo letto. Il pulsante già scelto è quello che torna alle squadre
  rivaliNellaFossa(f, p) {
    this.finestra(() => {
      f.titolo(p.t('grafica.rivali.titolo'), ASPETTO.colori.male);
      f.paragrafo(this.allarmeStampede(R.squadreProposte(p.progressi)), ASPETTO.colori.testo, true);
      f.fila([{ testo: p.t('grafica.rivali.cambia'), vivo: true, azione: () => this.vai('squadraStampede') }, { testo: p.t('grafica.rivali.vai'), azione: () => p.scendeNellaFossa(true) }], 34);
    });
    this.indietro = () => this.vai('stampede');
  },
  nomeSquadraStampede(p, quale = p.stato.stampede.squadra) { return this.st('squadra', { numero: quale + 1 }); },
  // Prima di uno scontro: i due dell'ondata, e quale squadra va in quale
  ondata(f, p) {
    const { stato } = p, { stampede: T } = stato, due = R.ondataStampede(stato), qui = due[T.meta], puo = !T.meta;
    const cambia = () => { if (R.scambiaOndata(stato)) { Effetti.fai('tocco'); p.incassa([]); this.rifai(); } };
    this.finestra(() => {
      f.titolo(this.st('ondata', { ondata: T.ondata + 1, totale: R.ondateStampede }));
      f.paragrafo(puo ? this.st('prima') : this.st('poi', { squadra: this.nomeSquadraStampede(p, qui.squadra) }), undefined, true);
      f.colonne(due.map((m, i) => () => this.cartaMeta(f, p, { ...m, eroi: m.squadra === T.squadra ? stato.eroi : T.altra.eroi, testa: { nome: this.st('scontro', { numero: i + 1 }), squadra: this.nomeSquadraStampede(p, m.squadra), colore: tinteSquadre()[m.squadra], icona: 'mischia', vinta: this.st('vinto') } }, i, i === T.meta, puo ? cambia : null)), 150);
      f.fila([puo && { testo: this.meta('scambia'), azione: cambia }, { testo: this.st('entra'), vivo: true, azione: () => { if (R.entraOndata(stato)) { Effetti.fai('porta'); p.incassa([]); p.siFaAvanti(); } } }], 30);
    });
  },
  fineStampede(f, p) {
    const { stato } = p, C = ASPETTO.colori, vinta = stato.fase === 'uscita', { chiude } = D.stampede;
    this.finestra(() => {
      f.titolo(this.st(vinta ? 'uscita' : 'sconfitta'), vinta ? C.oro : C.male);
      f.paragrafo(vinta ? this.st('uscitaTesto', { essenza: stato.guadagni.essenzaOmbre }) : this.st('sconfittaTesto'), vinta ? C.essenza : C.testo, true);
      if (vinta && !p.scoperte.includes(chiude)) f.paragrafo(this.st('aperta', { regione: p.nomeRegione(chiude) }), C.bene, true);
      f.fila([{ testo: vinta ? this.st('ritorna') : this.v('indietro'), vivo: true, azione: () => p.esci() }], 40);
    });
  },
  // Davanti alla torre, perché la zona dopo non si apre
  avvisoStampede(f, p) {
    const { blocca, persa } = p.progressi.stampede, C = ASPETTO.colori;
    if (!blocca && !persa) return;
    f.carta({ titolo: this.st(blocca ? 'torre' : 'nome'), icona: 'mischia', righe: [...(blocca ? [{ testo: this.st('torreTesto', { regione: p.nomeRegione(D.stampede.chiude) }), colore: C.testo }] : []), ...(persa ? [{ testo: this.st('torrePersa'), colore: C.oro }] : [])] });
  },
});
Object.assign(Partita.prototype, {
  // Dalla fossa, con le squadre che si sono formate. sicuro: si è già letto che cosa succede con due rivali insieme
  scendeNellaFossa(sicuro = false) {
    if (!sicuro && R.stampedeAperta(this.progressi) && this.schermate.rivaliStampede(R.squadreProposte(this.progressi))) { Effetti.fai('no', { storto: 0 }); return this.schermate.vai('rivaliNellaFossa'); }
    const s = R.iniziaStampede(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), R.squadreProposte(this.progressi));
    if (!s) return;
    this.stato = s;
    this.salva();
    this.parti();
  },
  // La squadra di questo scontro entra in scena e sceglie il buff
  siFaAvanti() { this.ferma(); this.schermate.chiudi(); this.prepara(); this.schermate.vai('buff'); },
  // I boss escono dalle tombe uno alla volta, poi lo scontro comincia
  async risorgono() {
    this.ferma();
    this.schermate.chiudi();
    this.prepara();
    const { stanza, stato, giro } = this, { regia, luci } = stanza, escono = stato.nemici.map(n => stanza.attori.get(n.id));
    this.occupato = true;
    for (const a of escono) { a.sprite.setVisible(false); a.ombra.setVisible(false); luci.spegni(a.luce); }
    this.dico(() => this.t('stampede.escono'));
    Effetti.fai('schianto');
    stanza.scossa(5);
    await stanza.pausa(500);
    for (const a of escono) {
      if (giro !== this.giro) return;
      a.rialza();
      a.sorgi();
      Effetti.fai('evoca');
      stanza.scossa(9);
      luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpoForte, 'rossa', 700);
      regia.crepe(a.x, a.y + 2, 70, { quante: 9, dura: 1100, colori: [0x14111c, 0x5a4438] });
      regia.sprizza(a.x, a.y, { quanti: 26, colori: [0x6a4e40, 0x8a6a54, 0x46322c], forza: 230, apertura: 110, dura: 760, misura: 4, suolo: a.y + 4 });
      await stanza.pausa(620);
    }
    await stanza.pausa(500);
    if (giro !== this.giro) return;
    this.occupato = false;
    this.dico(() => '');
    this.ciclo();
  },
});
