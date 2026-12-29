/* GILDA: il cantiere, la pagina con i sei personaggi da provare e assumere, e la scelta di quale squadra mandare nella torre.
   Sono schermate come le altre: usa gli stessi pezzi della scheda di un personaggio. Le regole sono in prototipo/index.html. */
Object.assign(Schermate.prototype, {
  sede(chiave, valori) { return this.partita.t('sede.' + chiave, valori); },
  gilda(f, p) {
    if (!p.progressi.gilda) return this.cantiere(f, p);
    const vero = p.progressi, { gilda } = vero, G = DATI.gilda, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, { lato } = ASPETTO.scheda, cima = 41 + this.altoTab();
    const sei = Object.keys(G.personaggi), pr = R.tuttaLaGilda(vero), segreto = id => !R.nellaGilda(vero, id), area = verticale ? undefined : { x: lato, y: cima, l: F.largo - lato, a: F.alto - cima };
    this.paginaTab(this.sede('nome'), { eroi: sei, segno: C.oro, segreto, pronta: id => !segreto(id) && !gilda.includes(id) && vero.oro >= R.prezzoGilda(vero, id), viene: id => gilda.includes(id) }, id => {
      if (!verticale) Object.assign(c, { x: 8, y: cima + 8, largo: lato - 12 });
      if (!verticale) f.largo = area.l - 16;
      if (segreto(id)) return this.schedaSegreto(verticale ? f : c, id, f);
      this.schedaAssumi(verticale ? f : c, id);
      const [primo, secondo] = G.prova[id].map(x => p.nomeEroe(x));
      if (gilda.includes(id)) f.paragrafo(this.sede('dove'));
      else {
        f.paragrafo(this.sede('arrivo', { livello: pr.livelli[id] }), C.testo);
        f.paragrafo(R.inCorso(p.stato) ? this.sede('sospesa') : this.sede('provaTesto', { chi: p.nomeEroe(id), primo, secondo }), R.inCorso(p.stato) ? C.male : undefined);
      }
      this.schedaStatistiche(f, id, pr);
      this.schedaAbilita(f, id, pr, false);
      this.schedaReazioni(f, G.personaggi[id].elemento);
    }, area);
  },
  // Il sesto finché non lo si è trovato: solo la sagoma, e chi è se lo chiedono anche John e Jane
  schedaSegreto(f, id, lungo) {   // lungo: dove vanno le frasi. In orizzontale di fianco alla sagoma
    const { partita: p } = this, C = ASPETTO.colori, { gilda, quest } = p.progressi, q = k => p.t('grafica.quest.' + k), { chiudi } = this.sulPalco(f, id, true);
    f.paragrafo('???', C.oro, true);
    const accanto = lungo === f;
    if (!accanto) chiudi();
    lungo.paragrafo(q('chiE'), C.testo, accanto);
    lungo.paragrafo(q('capitano'), undefined, accanto);
    if (gilda.length >= Object.keys(DATI.gilda.personaggi).length - 1) lungo.paragrafo(q(`dove.${Math.min(2, quest)}`), C.oro, accanto);
    if (accanto) chiudi();
  },
  // Chi è, e i due pulsanti: assumerlo e provarlo
  schedaAssumi(f, id) {
    const { partita: p } = this, { progressi: pr } = p, C = ASPETTO.colori, G = DATI.gilda, { elemento } = G.personaggi[id], suo = pr.gilda.includes(id), prezzo = R.prezzoGilda(pr, id), manca = prezzo - pr.oro, { chiudi } = this.sulPalco(f, id);
    f.paragrafo(`${p.nomeEroe(id)}, ${TESTI[p.lingua].personaggi[id].classe}`, C.oro, true);
    f.y -= 4;
    f.paragrafo(this.sede('elemento', { elemento: p.t('gilda.elementi.' + elemento) }), C.testo, true);
    if (suo) f.paragrafo(this.sede('assunto'), C.bene, true);
    else {
      f.bottone(f.x, f.y, f.largo, 34, this.sede('assumi', { prezzo: p.cifra(prezzo) }), () => { if (R.arruola(pr, id)) { Effetti.fai('compra'); p.salva(); this.rifai(); } }, { vivo: manca <= 0, spento: manca > 0, icona: 'oro' });
      f.y += 40;
      if (manca > 0) { f.paragrafo(this.sede('manca', { manca: p.breve(manca) }), C.male, true); f.y -= 2; }
      f.bottone(f.x, f.y, f.largo, 34, this.sede('prova'), () => p.saggia(id), { spento: R.inCorso(p.stato), icona: 'mischia' });
      f.y += 40;
    }
    chiudi();
  },
  // Con quali elementi reagisce, e che cosa succede
  schedaReazioni(f, elemento) {
    const { partita: p } = this, C = ASPETTO.colori, nome = e => p.t('gilda.elementi.' + e);
    this.sezione(f, this.sede('reazioni'));
    f.paragrafo(p.t('gilda.traccia.testo'));
    f.colonne(Object.entries(D.elementi.reazioni).filter(([, r]) => r.tra.includes(elemento)).map(([id, { tra }]) => () => f.carta({ titolo: p.t(`gilda.reazioni.${id}.nome`),
      righe: [{ testo: tra.map(nome).join(' + '), colore: C.oro, piana: true }, { testo: p.t(`gilda.reazioni.${id}.testo`, R.valoriReazione(id)), piana: true }] })), 190);
  },
  // Prima della sede: che cosa ci sarà e quanto costa
  cantiere(f, p) {
    const { progressi: pr } = p, C = ASPETTO.colori, { costo, personaggi, quest } = DATI.gilda, manca = costo - pr.oro;
    this.pagina(this.sede('cantiere'), () => {
      f.paragrafo(this.sede('cantiereTesto'), C.testo);
      f.ritratti(f.x, f.y, Object.keys(personaggi), undefined, id => id === quest.chi);
      f.y += 36;
      f.bottone(f.x, f.y, Math.min(300, f.largo), 40, this.sede('costruisci', { costo: p.breve(costo) }), () => {
        if (!R.costruisciGilda(pr)) return;
        Effetti.fai('sblocca');
        p.salva();
        p.borgo.arriva('borgo', 'gilda');
        p.borgo.rientrati = true;             // al borgo si dice che è aperta
        this.vai('villaggio');
      }, { vivo: manca <= 0, spento: manca > 0, icona: 'oro' });
      f.y += 48;
      if (manca > 0) f.paragrafo(this.sede('manca', { manca: p.breve(manca) }), C.male);
    });
  },

  // --- Lo scontro di prova --------------------------------------------------
  testoSaggio(id) { const { partita: p } = this, [primo, secondo] = DATI.gilda.prova[id].map(x => p.nomeEroe(x)); return this.sede('provaTesto', { chi: p.nomeEroe(id), primo, secondo }); },
  fineSaggio(f, p) {
    const { stato } = p, C = ASPETTO.colori, vinto = stato.fase === 'uscita';
    this.finestra(() => {
      f.titolo(this.sede(vinto ? 'vinta' : 'persa'), vinto ? C.oro : C.male);
      f.paragrafo(this.testoSaggio(stato.saggio), undefined, true);
      f.fila([{ testo: this.sede('torna'), vivo: true, azione: () => p.esci() }], 40);
    });
  },

  // La sfida del passante, vinta o persa
  fineSfida(f, p) {
    const { stato } = p, C = ASPETTO.colori, vinta = stato.fase === 'uscita', q = (k, v) => p.t('grafica.quest.' + k, v);
    this.finestra(() => {
      f.titolo(q(vinta ? 'vintaTitolo' : 'persaTitolo'), vinta ? C.oro : C.male);
      f.paragrafo(vinta ? q('vintaTesto') : q('persaTesto', { piano: stato.piano, piani: R.pianiRun(stato).length }), C.testo, true);
      f.fila([{ testo: q('torna'), vivo: true, azione: () => p.esci() }], 40);
    });
  },

  // --- Davanti alla torre -----------------------------------------------------
  // Se in quella zona va la squadra della gilda: solo dove si è già finito, mai nei Sotterranei e mai dove servono due squadre
  puoSeconda(zona) { const { progressi } = this.partita; return !!progressi.gilda?.length && progressi.completate[zona] > 0 && !R.conMete(zona); },
  seconda(zona) { return !!this.conGilda && this.puoSeconda(zona); },
  scegliTeam(f, p, zona) {
    if (!this.puoSeconda(zona)) return;
    const { progressi } = p, totale = Object.keys(DATI.gilda.personaggi).length;
    f.colonne([false, true].map(gilda => () => f.carta({ titolo: this.sede(gilda ? 'squadra' : 'storia'), conto: gilda ? `${progressi.gilda.length}/${totale}` : '', squadra: gilda ? progressi.gilda : R.squadra(progressi), scelta: this.seconda(zona) === gilda,
      azione: () => { this.conGilda = gilda; this.rifai(); } })), 184);
  },
});
