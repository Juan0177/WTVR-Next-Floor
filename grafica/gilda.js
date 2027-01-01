/* GILDA: il cantiere, la bacheca con chi si può assumere (per John e Jane, o per la gilda), la pagina di ognuno per provarlo e assumerlo, e la scelta di quale squadra mandare nella torre.
   Sono schermate come le altre: usa gli stessi pezzi della scheda di un personaggio. Le regole sono in prototipo/index.html. */
Object.assign(Schermate.prototype, {
  sede(chiave, valori) { return this.partita.t('sede.' + chiave, valori); },
  // I due gruppi della sede: chi viene con John e Jane e chi sta nella gilda. chi: quelli di cui si apre la pagina; chiusi: quelli che si conosceranno più avanti, di cui si dice solo quando
  gruppiGilda() {
    const { progressi: pr } = this.partita, vendita = R.inVendita(pr), sede = R.inVetrina(pr), divisi = (tutti, noti) => ({ chi: tutti.filter(id => noti.includes(id)), chiusi: tutti.filter(id => !noti.includes(id)) });
    return [{ id: 'storia', ...divisi(Object.keys(D.personaggi).filter(R.comprabile), vendita) }, { id: 'gilda', ...divisi(Object.keys(DATI.gilda.personaggi), sede) }];
  },
  chiGuida() { const [lui, lei] = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo === 'protagonista').map(id => this.partita.nomeEroe(id)); return { lui, lei }; },
  doveGilda() { const { progressi: pr } = this.partita; return this.sede(pr.liberato ? 'doveDopo' : 'dove', { posti: R.postiGilda(pr) }); },   // dove va la seconda squadra, e in quanti
  titoloGruppo(id) { return this.sede('gruppi.' + id, this.chiGuida()); },
  assunto(id) { const { progressi: pr } = this.partita; return R.comprabile(id) ? pr.reclute.includes(id) : pr.gilda.includes(id); },
  // La bacheca: tutti, divisi per dove vanno. Toccandone uno si apre la sua pagina
  gilda(f, p) {
    if (!R.conSede(p.progressi)) return this.cantiere(f, p);
    const C = ASPETTO.colori;
    const gruppi = this.gruppiGilda(), attesi = R.inAttesa(p.progressi), dopo = gruppi.flatMap(g => g.chiusi).filter(id => !attesi.includes(id));
    this.pagina(this.sede('nome'), () => {
      if (dopo.length) f.paragrafo(this.sede('chiusi', { numero: dopo.length, regione: p.nomeRegione(D.personaggi[dopo[0]].dopo) }), C.oro);
      if (attesi.length) f.paragrafo(this.ing('mancano', { numero: attesi.length }), C.oro);
      for (const { id, chi, chiusi } of gruppi) {
        const titolo = [this.titoloGruppo(id), this.sede(id === 'gilda' ? 'nome' : 'storia')];   // con due nomi larghissimi resta quello corto
        this.sezione(f, titolo.find(t => f.larga(t) < f.largo - 50) || titolo[1], `${chi.filter(x => this.assunto(x)).length}/${chi.length + chiusi.length}`);
        f.y -= 4;
        f.paragrafo(this.sede('dove' + (id === 'gilda' ? 'Gilda' : 'Storia'), this.chiGuida()));
        f.colonne([...chi, ...chiusi].map(x => () => this.postoGilda(f, x, chiusi.includes(x))), ASPETTO.scheda.bacheca.minimo);
        f.y += 6;
      }
      if (p.progressi.gilda.length) f.fila([{ testo: this.sede('scegli'), vivo: true, icona: 'mischia', azione: () => this.vai('squadraGilda') }], 36);
    });
  },
  // Uno della bacheca: il viso, il nome, che cosa fa di mestiere e quanto costa. Di chi non si conosce ancora si vede solo la sagoma, e se è uno degli otto da riprendere toccarla porta al carro
  postoGilda(f, id, chiuso) {
    const { partita: p } = this, { progressi: pr } = p, C = ASPETTO.colori, { alto, viso } = ASPETTO.scheda.bacheca, { x, y, largo } = f, ignoto = chiuso || (!R.comprabile(id) && !R.nellaGilda(pr, id)), suo = !ignoto && this.assunto(id), prezzo = ignoto ? 0 : R.prezzoGilda(pr, id), basta = pr.oro >= prezzo;
    const X = x + viso + 14, l = largo - viso - 20, riga = (n, t, colore) => f.testo(X, y + 6 + n * 14, f.aCapo(t, l)[0], colore);
    f.scheda(x, y, largo, alto, suo ? C.fatta : ignoto ? C.spento : C.scheda, suo ? C.bene : chiuso ? C.bordo : 0x8a93bd, f.fondo);
    f.fondo.fillStyle(ignoto ? C.bordo : f.colore({ tipo: id })); f.fondo.fillRect(x + 7, y + 7, viso, alto - 14);
    const o = f.ritratto(x + 7 + Math.floor((viso - 20) / 2), y + Math.floor((alto - 20) / 2), { tipo: id, lato: 'eroi' });
    if (ignoto) o.setTint(ASPETTO.borgo.vetrina.nera).setTintMode(Phaser.TintModes?.FILL);
    riga(0, ignoto ? '???' : p.nomeEroe(id), chiuso ? C.tenue : C.oro);
    if (!ignoto) {
      riga(1, TESTI[p.lingua].personaggi[id].classe, C.tenue);
      if (suo) riga(2, this.sede(R.comprabile(id) ? 'conVoi' : 'assunto'), C.bene);
      else { f.icona(X - 1, y + 33, 'oro').setAlpha(basta ? 1 : 0.45); f.testo(X + 17, y + 34, p.cifra(prezzo), basta ? C.testo : C.tenue); }
    } else if (this.cercato(id)) f.aCapo(this.ing('dalCarro'), l).slice(0, 2).forEach((r, i) => riga(1 + i, r, C.testo));
    else riga(1, this.sede(chiuso ? 'posto' : 'manchera'), C.tenue);
    if (this.cercato(id)) f.tocchi.push({ x, y, l: largo, a: alto, azione: () => { this.ingaggioVisto = R.capitoloDi(id); this.porta('borgo', 'carro'); this.vai(p.scene.includes('carro') ? 'ingaggi' : 'villaggio'); } });
    else if (!chiuso) f.tocchi.push({ x, y, l: largo, a: alto, azione: () => { this.ramo = id; this.vai('assumi'); } });
    f.y += alto + 6;
  },
  // La pagina di uno solo. In cima ci sono gli altri del suo gruppo
  assumi(f, p) {
    if (!R.conSede(p.progressi)) return this.cantiere(f, p);
    const vero = p.progressi, G = DATI.gilda, C = ASPETTO.colori, gruppi = this.gruppiGilda(), { id: gruppo, chi: tutti } = gruppi.find(g => g.chi.includes(this.ramo)) || gruppi[1], storia = gruppo === 'storia';
    const pr = R.tuttaLaGilda(vero), segreto = id => !storia && !R.nellaGilda(vero, id), suo = id => this.assunto(id);
    if (storia) pr.reclute = [...new Set([...pr.reclute, ...tutti])];
    this.paginaParti([this.titoloGruppo(gruppo), this.sede('nome')], { eroi: tutti, segno: C.oro, segreto, pronta: id => !segreto(id) && !suo(id) && vero.oro >= R.prezzoGilda(vero, id), viene: suo }, id => (segreto(id) ? [] : ['statistiche', 'abilita', 'ulti']), (id, { parte, chi, posto }) => {
      if (segreto(id)) return this.schedaSegreto(chi, id, f);
      if (chi === this.cornice || parte === 'statistiche') this.schedaAssumi(chi, id);
      if (parte === 'abilita') return this.schedaAbilita(f, id, pr, false);
      if (parte === 'ulti') return this.schedaUlti(f, id, posto, pr);
      if (suo(id)) {
        f.paragrafo(storia ? this.sede('doveStoria', this.chiGuida()) : this.doveGilda());
        if (!storia) {
          f.bottone(f.x, f.y, Math.min(300, f.largo), 36, this.sede('scegli'), () => this.vai('squadraGilda'), { vivo: true, icona: 'mischia' });
          f.y += 42;
        }
      }
      else {
        f.paragrafo(this.sede('arrivo', { livello: pr.livelli[id] }), C.testo);
        f.paragrafo(R.inCorso(p.stato) ? this.sede('sospesa') : this.testoSaggio(id), R.inCorso(p.stato) ? C.male : undefined);
      }
      this.schedaStatistiche(f, id, pr);
      if (!storia) this.schedaReazioni(f, G.personaggi[id].elemento);
    });
    this.indietro = () => this.vai('gilda');
  },
  // Il sesto finché non lo si è trovato: solo la sagoma, e chi è se lo chiedono anche John e Jane
  schedaSegreto(f, id, lungo) {   // lungo: dove vanno le frasi. In orizzontale di fianco alla sagoma
    const { partita: p } = this, C = ASPETTO.colori, { gilda, quest } = p.progressi, q = k => p.t('grafica.quest.' + k), { chiudi } = this.sulPalco(f, id, true);
    f.paragrafo('???', C.oro, true);
    const accanto = lungo === f;
    if (!accanto) chiudi();
    lungo.paragrafo(q('chiE'), C.testo, accanto);
    lungo.paragrafo(q('capitano'), undefined, accanto);
    if (R.primiGilda.every(x => gilda.includes(x))) lungo.paragrafo(q(`dove.${Math.min(2, quest)}`), C.oro, accanto);
    if (accanto) chiudi();
  },
  // Chi è, e i due pulsanti: assumerlo e provarlo
  schedaAssumi(f, id) {
    const { partita: p } = this, { progressi: pr } = p, C = ASPETTO.colori, { elemento } = D.personaggi[id], suo = this.assunto(id), prezzo = R.prezzoGilda(pr, id), manca = prezzo - pr.oro, { chiudi } = this.sulPalco(f, id);
    f.paragrafo(`${p.nomeEroe(id)}, ${TESTI[p.lingua].personaggi[id].classe}`, C.oro, true);
    f.y -= 4;
    f.paragrafo(elemento ? this.sede('elemento', { elemento: p.t('gilda.elementi.' + elemento) }) : p.t(`grafica.squadra.ruoli.${D.personaggi[id].ruolo}.nome`), C.testo, true);
    if (suo) f.paragrafo(this.sede(elemento ? 'assunto' : 'conVoi'), C.bene, true);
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
    f.carte(Object.entries(D.elementi.reazioni).filter(([, r]) => r.tra.includes(elemento)).map(([id, { tra }]) => ({ titolo: p.t(`gilda.reazioni.${id}.nome`),
      righe: [{ testo: tra.map(nome).join(' + '), colore: C.oro, piana: true }, { testo: p.t(`gilda.reazioni.${id}.testo`, R.valoriReazione(id)), piana: true }] })), 190);
  },
  // Prima della sede: che cosa ci sarà e quanto costa
  cantiere(f, p) {
    const { progressi: pr } = p, C = ASPETTO.colori, { costo, quest } = DATI.gilda, manca = costo - pr.oro;
    this.pagina(this.sede('cantiere'), () => {
      f.paragrafo(p.t('grafica.ribalta.cantiereTesto'), C.testo);
      f.ritratti(f.x, f.y, R.inVetrina(pr), undefined, id => id === quest.chi);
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
  testoSaggio(id) { const { partita: p } = this, [primo, secondo] = (DATI.gilda.prova[id] || Object.keys(this.chiGuida())).map(x => p.nomeEroe(x)); return this.sede('provaTesto', { chi: p.nomeEroe(id), primo, secondo }); },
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
  // Dove può andare la squadra della gilda al posto dell'altra: nelle zone già finite, tranne quelle che vogliono due squadre e Casa, nei Sotterranei ('ondate'), nella Vena ('vena') e
  // contro le ombre del cimitero. Non alla prova della strega, che sveglia i tratti della squadra della storia
  puoSeconda(dove) {
    const { progressi } = this.partita;
    if (R.rovescia(dove)) return !!progressi.gilda?.length;
    return R.conSede(progressi) && progressi.gilda.length > 0 && (['ondate', 'vena'].includes(dove) || R.tombe.includes(dove) || (progressi.completate[dove] > 0 && !R.conMete(dove) && !R.conBravura(dove)));
  },
  seconda(zona) { return (!!this.conGilda || R.rovescia(zona)) && this.puoSeconda(zona); },   // nella torre che scende va solo la gilda
  // cambia: la pagina che si apre toccando quella già scelta
  scegliTeam(f, p, zona, cambia) {
    if (!this.puoSeconda(zona) || R.rovescia(zona)) return;
    const { progressi } = p, totale = R.postiGilda(progressi);
    f.carte([false, true].map(gilda => {
      const scelta = this.seconda(zona) === gilda, apre = scelta && cambia;
      return { titolo: this.sede(gilda ? 'squadra' : 'storia'), conto: gilda ? `${p.squadraGilda.length}/${totale}` : '', squadra: gilda ? p.squadraGilda : R.squadra(progressi), scelta, stato: apre ? p.t('grafica.zona.cambia') : '',
        azione: () => { if (apre) return this.vai(cambia); this.conGilda = gilda; this.rifai(); } };
    }), 184);
  },
  // La carta che dice chi della gilda viene, e apre la pagina per cambiarlo
  squadraSeconda(f, p) { f.carta({ titolo: this.sede('scegli'), squadra: p.squadraGilda, stato: p.t('grafica.zona.cambia'), azione: () => this.vai('squadraTorre') }); },
  // Ripartendo dal guardiano sotto Ribalta, chi c'era: si legge, non si cambia
  squadraSalvata(f, p) { f.carta({ titolo: p.t('grafica.ribalta.salvata'), squadra: R.gildaRipartenza(p.progressi), stato: p.t('grafica.zona.vedi'), azione: () => this.vai('squadraTorre') }); },
  // Che cosa guadagna la gilda finendo un'area sotto Ribalta, se è quella a fermarla
  premioArea(f, p, zona) {
    const { gradi, dopo } = DATI.gilda, grado = gradi.find(g => g.dopo === zona), t = (k, v) => p.t('grafica.ribalta.' + k, v);
    if (R.conSede(p.progressi) || p.progressi.completate[zona] > 0 || (!grado && zona !== dopo)) return;
    f.carta({ titolo: t('cresce'), righe: [{ testo: grado ? t('cresceTesto', { livello: grado.livello, zona: p.nomeRegione(grado.fino) }) : t('cresceTutto'), piana: true, colore: ASPETTO.colori.bene }] });
  },
  // Si cambia posto nel borgo senza che valga come un ritorno dalla torre
  porta(luogo, dove) { const { borgo } = this.partita, { rientrati } = borgo; borgo.arriva(luogo, dove); borgo.rientrati = rientrati; },
  // Dalla sede: si sceglie la squadra e si va a provarla
  squadraGilda(f, p) {
    const giu = p.aRibalta, sospesa = R.inCorso(p.stato), con = azione => () => { this.conGilda = true; azione(); };
    this.paginaSquadra({ ...this.diGilda(), sotto: () => {
      f.paragrafo(sospesa ? this.sede('sospesa') : giu ? p.t('grafica.ribalta.daSopra') : this.doveGilda(), sospesa ? ASPETTO.colori.male : undefined);
      f.fila([{ testo: giu ? p.t('grafica.ribalta.giu') : this.sede('allaTorre'), icona: 'mischia', vivo: !sospesa, spento: sospesa, azione: giu ? () => { this.porta('ribalta', 'buco'); this.vai('villaggio'); p.borgo.scena(() => p.borgo.alBuco()); } : con(() => { this.porta('borgo', 'torre'); this.regioneScelta = p.zoneQui().findLast(id => this.puoSeconda(id)) || null; this.vai('torre'); }) },
        !giu && R.cimiteroAperto(p.progressi) && (p.scene.includes('cimitero') || R.stampedeArrivata(p.progressi)) && { testo: this.sede('alCimitero'), icona: 'essenza', spento: sospesa, azione: con(() => { this.porta('cimitero', 'porta'); this.vai('villaggio'); }) }], 36);
    } }, giu ? 'villaggio' : 'gilda');
  },
});
