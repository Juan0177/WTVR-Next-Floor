/* STAMPEDE: le pagine di quando tutti i boss escono dalle tombe. Alla fossa si formano le due squadre, prima di ogni scontro si vede chi c'è nell'ondata, alla fine com'è andata.
   Il buff si sceglie nella pagina di sempre (buff.js). Le regole (R.iniziaStampede, R.ondataStampede, R.scambiaOndata, R.entraOndata) sono in prototipo/index.html, i testi in TESTI.stampede. */
const tinteSquadre = () => [ASPETTO.colori.oro, ASPETTO.colori.essenza];
Object.assign(Schermate.prototype, {
  st(chiave, valori) { return this.partita.tOmbra(R.STAMPEDE, chiave, valori); },
  // Chi si è toccato per primo aspetta quello con cui scambiarsi. Le squadre restano da sei: la scelta si salva subito
  toccaStampede(id) {
    const { progressi } = this.partita, squadre = R.squadreProposte(progressi), dove = x => squadre.findIndex(l => l.includes(x)), prima = this.daScambiare;
    if (!prima || prima === id || dove(prima) === dove(id)) this.daScambiare = prima === id ? null : id;
    else {
      progressi.stampede.squadre = squadre.map(l => l.map(x => (x === prima ? id : x === id ? prima : x)));
      this.daScambiare = null;
      Effetti.fai('buff');
      this.partita.salva();
    }
    this.rifai();
  },
  stampede(f, p) {
    const { progressi } = p, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, { piede } = ASPETTO.torre, numero = D.stampede.quanti, ci = R.perStampede(progressi), aperta = R.stampedeAperta(progressi), { vinte, persa } = progressi.stampede;
    this.pagina(this.st('nome'), () => {
      f.paragrafo(this.st(persa ? 'persa' : 'testo'), persa ? C.male : C.testo);
      if (!persa && !aperta) f.paragrafo(this.st('mancano', { numero, mancano: numero * 2 - ci.length }), C.oro);
      if (aperta) {
        const squadre = R.squadreProposte(progressi), fuori = ci.filter(id => !squadre.flat().includes(id)), chi = this.daScambiare;
        f.paragrafo(chi ? this.st('scambia', { chi: p.nomeEroe(chi) }) : this.st('forma', { numero }), chi ? C.oro : C.tenue);
        f.colonne(squadre.map((ids, i) => () => this.filaStampede(f, p, this.st('squadra', { numero: i + 1 }), ids, tinteSquadre()[i])), 290);
        if (fuori.length) this.filaStampede(f, p, this.st('fuori'), fuori, C.tenue, true);
        if (!this.insiemeStampede(squadre)) f.paragrafo(this.st('divisi'), C.oro);
        if (chi) this.ultiStampede(f, p, chi, this.insiemeStampede(squadre));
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
  // Una squadra, con il nome sotto a ogni ritratto. bassa: il titolo sta di fianco, per chi resta fuori
  filaStampede(f, p, titolo, ids, tinta, bassa) {
    const C = ASPETTO.colori, { x, y, largo } = f, passo = Math.min(56, Math.floor((largo - 8) / D.stampede.quanti)), da = x + (bassa ? f.larga(titolo) + 16 : Math.max(4, Math.floor((largo - ids.length * passo) / 2))), su = y - (bassa ? 16 : 0);
    f.scheda(x, y, largo, bassa ? 54 : 70, C.spento, tinta);
    f.testo(x + 8, bassa ? y + 21 : y + 6, titolo, tinta);
    ids.forEach((id, i) => {
      const X = da + i * passo, scelto = this.daScambiare === id, meta = X + Math.floor((passo - 26) / 2);
      let nome = p.nomeEroe(id);
      while (f.larga(nome) > passo - 2) nome = nome.slice(0, -1);
      f.scheda(meta, su + 22, 26, 26, C.spento, scelto ? C.bordoVivo : C.bordo, f.fondo, scelto ? 2 : 1);
      f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(meta + 2, su + 24, 22, 22);
      f.ritratto(meta + 3, su + 25, { tipo: id, lato: 'eroi' });
      f.testo(X + Math.floor((passo - f.larga(nome) + 1) / 2), su + 52, nome, scelto ? C.oro : C.testo);
      f.tocchi.push({ x: X, y: su + 20, l: passo, a: 48, azione: () => this.toccaStampede(id) });
    });
    f.y += bassa ? 60 : 76;
  },
  // Con quale ulti viene chi si è toccato: per John e Jane è quella in comune, se sono nella stessa squadra
  insiemeStampede(squadre) { return squadre.some(l => ['lui', 'lei'].every(id => l.includes(id))); },
  ultiStampede(f, p, id, insieme) {
    const { progressi } = p, ulti = R.ultiAperte(progressi);
    if (D.personaggi[id].ruolo !== 'protagonista') return this.ultiCompagni(f, [id]);
    if (ulti.length < 2 || !insieme) return;
    f.paragrafo(p.t('ondate.scegliUlti'));
    f.fila(ulti.map(u => ({ testo: p.nomeMossa(u), icona: ASPETTO.mosse[u].icona, vivo: u === progressi.ulti, azione: () => { R.scegliUlti(progressi, u); p.salva(); this.rifai(); } })), 32);
  },
  squadraStampede(p, quale = p.stato.stampede.squadra) { return this.st('squadra', { numero: quale + 1 }); },
  // Prima di uno scontro: i due dell'ondata, e quale squadra va in quale
  ondata(f, p) {
    const { stato } = p, { stampede: T } = stato, due = R.ondataStampede(stato), qui = due[T.meta], puo = !T.meta;
    const cambia = () => { if (R.scambiaOndata(stato)) { Effetti.fai('tocco'); p.incassa([]); this.rifai(); } };
    this.finestra(() => {
      f.titolo(this.st('ondata', { ondata: T.ondata + 1, totale: R.ondateStampede }));
      f.paragrafo(puo ? this.st('prima') : this.st('poi', { squadra: this.squadraStampede(p, qui.squadra) }), undefined, true);
      f.colonne(due.map((m, i) => () => this.cartaMeta(f, p, { ...m, eroi: m.squadra === T.squadra ? stato.eroi : T.altra.eroi, testa: { nome: this.st('scontro', { numero: i + 1 }), squadra: this.squadraStampede(p, m.squadra), colore: tinteSquadre()[m.squadra], icona: 'mischia', vinta: this.st('vinto') } }, i, i === T.meta, puo ? cambia : null)), 150);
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
  // Dalla fossa, con le squadre che si sono formate
  scendeNellaFossa() {
    const s = R.iniziaStampede(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), R.squadreProposte(this.progressi));
    if (!s) return;
    this.stato = s;
    this.schermate.daScambiare = null;
    this.salva();
    this.piano();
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
