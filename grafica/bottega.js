/* SALA D'ARMI: tutto ciò che serve alle ulti, e le substat del gear. Una pagina sola con più sezioni in fila sotto al titolo, che si aprono man mano:
   le ulti condivise da comprare, il loro skill tree, le substat e il gear fatto per una ulti. Quali ci sono e quale zona le apre lo dicono i dati (R.sezioniBottega).
   Una sezione nuova è una voce in SEZIONI_BOTTEGA e il suo metodo: finché il metodo non esiste, la sezione non si vede. Misure in ASPETTO.sala, testi in grafica.sala, valute in Valute.BOTTEGA.
   metodo(f, p, cima): cima è l'altezza da cui comincia il suo spazio, che va fino in fondo allo schermo. Restituisce la parte che scorre, { x, y, l, a }, o niente se è tutto lo spazio.
   metodo + 'Pronta'(progressi), se c'è: il colore del quadretto accanto al nome quando lì c'è qualcosa da prendere subito, se no niente. */
Schermate.SEZIONI_BOTTEGA = { ulti: 'salaUlti', albero: 'salaAlbero', substat: 'substat', gear: 'salaGear' };
Object.assign(Schermate.prototype, {
  sa(chiave, valori) { return this.partita.t('grafica.sala.' + chiave, valori); },
  sezioniSala() { return R.sezioniBottega(this.partita.progressi).filter(({ id }) => this[Schermate.SEZIONI_BOTTEGA[id]]); },
  bottega(f, p) {
    const pr = p.progressi, F = p.stanza.formato, { icone, stacco, alta } = ASPETTO.sala, cima = 37 + stacco + alta, area = { x: 0, y: cima, l: F.largo, a: F.alto - cima };
    const sezioni = this.sezioniSala(), una = id => sezioni.find(x => x.id === id), metodo = id => Schermate.SEZIONI_BOTTEGA[id];
    if (!una(this.parte)?.aperta) this.parte = sezioni.find(x => x.aperta)?.id ?? null;   // prima di pagina: le valute dipendono dalla sezione
    const largo = (F.largo - 16) / sezioni.length - 42, finire = id => { const regione = p.t(`regioni.${una(id).dopo}.breve`), intero = this.sa('finisciCorto', { regione }); return this.cornice.larga(intero) <= largo ? intero : regione; };   // 42: icona, stacchi e margini
    const nome = id => this.sa('parti.' + id), chiusa = id => (una(id).aperta ? null : {
      detto: finire(id),
      azione: () => this.spiegazione.apri('sala.' + id, p, { nome: nome(id), testo: this.sa('chiusa', { regione: p.nomeRegione(una(id).dopo) }) }),
    });
    this.pagina(this.sa('titolo'), () => {
      this.disegnaParti(sezioni.map(x => x.id), { x: 8, y: 37 + stacco, l: F.largo - 16, a: alta }, { nome, chiusa, pronta: id => this[metodo(id) + 'Pronta']?.(pr), icone: { ...icone, ...Object.fromEntries(sezioni.filter(x => !x.aperta).map(x => [x.id, icone.chiusa])) } });
      Object.assign(f, { x: 8, y: 12, largo: F.largo - 16 });
      if (this.parte) Object.assign(area, this[metodo(this.parte)](f, p, cima)); else f.paragrafo(this.sa('nessuna'));
    }, 'villaggio', area);
  },
  // Le tab dei personaggi in cima a una sezione, con le stesse opzioni di disegnaTab. Quale si vede è this.ramo. Restituisce da dove comincia lo spazio che resta
  tabBottega(eroi, opzioni = {}, cima = 0) {
    if (!eroi.includes(this.ramo)) this.ramo = eroi.includes(this.eroeVisto) ? this.eroeVisto : eroi[0];
    if (D.personaggi[this.ramo]) this.eroeVisto = this.ramo;   // tornando dallo skill tree, che ha altre tab, si ritrova lo stesso
    this.disegnaTab(eroi, this.altoTab(), { aperta: this.ramo, scegli: eroe => { this.ramo = eroe; }, ...opzioni, y: cima + 8 });
    return cima + 8 + this.altoTab();
  },
  // Porta alla sezione delle ulti con quella già scelta, da qualunque pagina
  allaSala(u) {
    this.vai('bottega');
    Object.assign(this, { parte: 'ulti', ultiVista: u });
    this.rifai();
    if (this.elencoUlti) this.seguiScelta();
  },
  // Per una ulti che non si ha ancora: dove si compra, a quanto, e che cosa manca. Ogni riga è [frase, colore]
  comeSiCompra(u) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, blocco = R.bloccoAcquisto(pr, u);
    const finisci = zona => [this.sa('finisci', { regione: p.nomeRegione(zona) }), C.oro];
    return [[this.sa('siCompra', { prezzo: R.prezzoUlti(u) }), C.testo], blocco === 'chiusa' ? finisci(R.sezioniBottega(pr).find(x => x.id === 'ulti').dopo) : blocco === 'zona' ? finisci(D.ulti[u].dopo)
      : blocco === 'persone' ? [this.sa('manca', { chi: this.elencoNomi(this.chiManca(u), 'e') }), C.oro] : blocco === 'oro' ? [this.sa('haiOro', { oro: p.breve(pr.oro) }), C.oro] : !R.inCorso(p.stato) && [this.sa('puoi'), C.bene]].filter(Boolean);
  },
  autoriUlti(u) { const { di, con } = D.ulti[u]; return con ? [di, con] : Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo === 'protagonista'); },
  chiManca(u) { return this.autoriUlti(u).filter(id => !R.disponibile(this.partita.progressi, id)); },
  // Che cosa fa il pulsante di una ulti da comprare fuori da qui: porta alla sala d'armi, se è aperta e non si è nella torre
  versoSala({ u, compra }) {
    const { partita: p } = this, pr = p.progressi;
    return compra && p.squadra.scelta && !R.inCorso(p.stato) && R.sezioneAperta(pr, 'ulti') && R.listinoUlti(pr).some(v => v.id === u) ? () => this.allaSala(u) : null;
  },

  // --- Le ulti condivise da comprare ------------------------------------------
  salaUltiPronta(pr) { return R.listinoUlti(pr).some(v => !v.blocco) && ASPETTO.colori.oro; },
  // Caselle uguali, raggruppate per chi le fa; nel riquadro fermo che cosa fa quella che si guarda, con i numeri veri, e il pulsante per comprarla
  salaUlti(f, p, cima) {
    const pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, { ulti: misure, sotto } = ASPETTO.sala;
    const listino = R.listinoUlti(pr), gruppi = Object.entries(D.bottega.rami).map(([ramo, gruppo]) => ({ ramo, voci: listino.filter(v => v.gruppo === gruppo).map(v => this.voceSala(v)) })).filter(g => g.voci.length), voci = gruppi.flatMap(g => g.voci);
    if (!voci.length) return void f.paragrafo(this.sa('nessuna'));
    if (!voci.some(v => v.u === this.ultiVista)) this.ultiVista = (voci.find(v => !v.blocco) || voci.find(v => v.blocco === 'oro') || voci[0]).u;
    const vista = voci.find(v => v.u === this.ultiVista), l = verticale ? F.largo : ASPETTO.scheda.dettaglio.lato(F.largo), a = verticale ? sotto : F.alto - cima, x = F.largo - l, y = F.alto - a, fa = ({ pulsante: q }) => (q && !q.spento ? q.azione : null);
    this.elencoUlti = voci.map(v => v.u);
    this.prendiUlti = fa(vista);
    f.largo = (verticale ? F.largo : x) - 16;
    for (const { ramo, voci: sue } of gruppi) {
      this.sezione(f, p.t('rami.' + ramo), `${sue.filter(v => v.blocco === 'presa').length}/${sue.length}`);
      this.scaffale(f, sue, v => this.casellaUlti(f, v, v === vista, fa(v)), misure);
    }
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(x, y, l, a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(x, y, verticale ? l : 1, verticale ? 1 : a);
    this.dettaglioUlti(c, vista.tra[0], pr, { ...vista, chiusa: false }, { x: x + 10, y: y + 10, l: l - 20, a: a - 18 });
    return { x: 0, y: cima, l: verticale ? F.largo : x, a: F.alto - cima - (verticale ? a : 0) };
  },
  // Una voce del listino come la vogliono casellaUlti e dettaglioUlti di scheda.js: in che stato è, che cosa manca, e il suo pulsante
  voceSala({ id: u, gruppo, tra, prezzo, dopo, blocco }) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, presa = blocco === 'presa', insieme = gruppo === 'coppia', sua = insieme && pr.ulti === u, costa = { detto: p.breve(prezzo), icona: 'oro' };
    const stato = presa ? { detto: sua ? this.s('ultiSua') : this.sa('presa'), colore: C.bene } : blocco === 'zona' ? { detto: this.sa('finisciCorto', { regione: p.t(`regioni.${dopo}.breve`) }), colore: C.tenue }
      : blocco === 'persone' ? { detto: this.sa('mancaCorto', { chi: this.elencoNomi(this.chiManca(u), 'e') }), colore: C.tenue } : { ...costa, colore: blocco ? C.tenue : C.oro };
    const nota = presa ? (insieme ? null : { detto: this.sa('tuaInDue'), colore: C.bene }) : ['zona', 'persone'].includes(blocco) ? { detto: this.comeSiCompra(u)[1][0], colore: C.oro } : null;
    const compra = { testo: this.v('compra', { prezzo }), icona: 'oro' }, no = () => Effetti.fai('no');
    const pulsante = presa ? (insieme && !sua ? { testo: this.s('scegliQuesta'), azione: () => this.portaUlti(u) } : null) : !blocco ? { ...compra, azione: () => this.compraUlti(u) }
      : blocco === 'oro' ? { testo: this.v('manca', { prezzo, manca: prezzo - pr.oro }), spento: true, azione: no } : { ...compra, spento: true, azione: no };
    return { u, tra, sua, con: D.ulti[u].con, chiusa: !presa && !!blocco, scelta: presa && insieme, blocco, stato, nota, pulsante };
  },
  compraUlti(u) {
    const { partita: p } = this;
    if (!R.compraUlti(p.progressi, u)) return Effetti.fai('no');
    Effetti.fai('compra'); p.salva(); this.rifai();
  },
  portaUlti(u) {
    const { partita: p } = this;
    if (!R.scegliUlti(p.progressi, u)) return Effetti.fai('no');
    Effetti.fai('buff'); p.salva(); Controller.fuoco = null; this.rifai();   // il pulsante sparisce: il cursore del controller torna sulla ulti
  },

  // --- Il loro skill tree ------------------------------------------------------
  salaAlberoPronta(pr) { return R.ramiUlti(pr).some(ramo => R.sbloccabili(pr, ramo).length) && ASPETTO.colori.essenza; },
  // Gli stessi pezzi della pagina "albero" di schermate.js, con i rami delle ulti. Una tab per gruppo, con i volti dei primi due che ne hanno una
  salaAlbero(f, p, cima) {
    const rami = R.ramiUlti(p.progressi), facce = ramo => [...new Set(R.nodiVisibili(p.progressi, ramo).map(id => D.nodi[id].su).filter(Boolean).flatMap(u => this.autoriUlti(u)))].slice(0, 2);
    if (!rami.length) return void f.paragrafo(this.sa('nessuna'));
    this.sceltoAlbero(rami);
    const { l } = this.postoAlbero(0), sotto = this.tabBottega(rami, { ...this.tabAlbero(), facce, largo: l - 8 }, cima), avviso = R.ramoAcceso(p.progressi, this.ramo) ? [] : this.cornice.aCapo(p.t('rapimento.coppia', { chi: p.rapito }), l - 16);
    avviso.forEach((r, i) => this.cornice.centrata(0, sotto + 6 + i * 14, l, r, ASPETTO.colori.tenue));
    const area = this.postoAlbero(sotto + (avviso.length ? avviso.length * 14 + 8 : 0));
    this.quadroAlbero(f, rami, area, cima + 8);
    return area;
  },
  // In fondo a ogni colonna di quegli alberi l'icona della sua ulti, da toccare per andare a leggerla: con il bordo d'oro se la si ha, spenta e con una moneta se è da comprare. Sotto il nome, se ci sta
  piediColonne(f, nodi, { piedi, lato, nomi, punto }) {
    const C = ASPETTO.colori, { tutte } = ASPETTO.sala.colonne, { zoom } = this, L = Math.round(lato * zoom), scala = Math.max(1, Math.floor(L * 0.8 / 13)), parola = nomi && this.nomeColonne(f, nodi), S = zoom >= 2 ? 2 : 1;
    for (const id of nodi.filter(id => !D.nodi[id].posto[0])) {
      const [, casella] = D.nodi[id].posto, { su } = D.nodi[id], manca = !!this.ultiDaComprare(id), x = Math.round(piedi[casella].x * zoom), y = Math.round(piedi[casella].y * zoom), X = x - Math.floor(L / 2), Y = y - Math.floor(L / 2), m = Math.floor(13 * scala / 2);
      f.tratto([{ x, y }, punto(0, casella, zoom)], manca ? C.bordo : C.oro, 1 + 2 * Math.round(zoom));
      f.scheda(X, Y, L, L, manca ? C.spento : C.scheda, manca ? C.bordo : C.oro);
      f.icona(x - m, y - m, su ? ASPETTO.mosse[su].icona : tutte, scala).setAlpha(manca ? 0.45 : 1);
      if (manca) f.icona(X + L - 13 * S + 3, Y + L - 13 * S + 3, 'oro', S);
      if (nomi) f.aCapo(this.nomeColonna(su), parola).forEach((r, i) => f.testo(x - Math.floor(f.larga(r) * S / 2), Y + L + 4 + i * 13 * S, r, manca ? C.tenue : C.testo, S));
      if (su) f.tocchi.push({ x: X, y: Y, l: L, a: L, azione: () => this.allaSala(su) });
    }
  },
  nomeColonna(su) { return su ? this.partita.nomeMossa(su) : this.sa('tutte'); },
  // Quanto spazio vuole il nome più lungo scritto su due righe
  nomeColonne(f, nodi) {
    return Math.max(...nodi.map(id => {
      const parole = this.nomeColonna(D.nodi[id].su).split(' ');
      return Math.min(...parole.map((_, i) => Math.max(...[parole.slice(0, i + 1), parole.slice(i + 1)].map(r => f.larga(r.join(' '))))));
    }));
  },

  // --- Il gear fatto per una ulti -----------------------------------------------
  salaGearPronta(pr) { return this.presenti().some(eroe => R.inBottega(pr, eroe).some(id => this.conviene(id))) && ASPETTO.colori.oro; },
  // Come il negozio (negozio.js), con questi pezzi. Le tab sono solo di chi ne ha
  salaGear(f, p, cima) {
    const pr = p.progressi, eroi = this.presenti().filter(eroe => R.inBottega(pr, eroe).length), verticale = p.stanza.formato.alto > p.stanza.formato.largo;
    if (!eroi.length) return void f.paragrafo(this.sa('gearVuoto'));
    const largo = this.postiBanco(0).elenco.l - 8, giu = this.tabBottega(eroi, { segno: ASPETTO.colori.oro, pronta: eroe => R.inBottega(pr, eroe).some(id => this.conviene(id)), largo }, cima), { elenco, quadro } = this.postiBanco(giu, verticale ? giu : cima);
    this.banco(f, this.ramo, R.inBottega(pr, this.ramo), quadro);
    return elenco;
  },
});
