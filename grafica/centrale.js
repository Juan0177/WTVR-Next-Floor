/* CENTRALE: La Centrale di Ribalta. Il circuito del Trasformatore e della Dinamo, e la corrente che i nemici si prendono quando si ripete una reazione.
   Le regole ("corrente" e "accumula") sono in prototipo/index.html, le parole in grafica.centrale e grafica.regole.corrente di TESTI, i colori in ASPETTO.circuito.
   La targa in alto ha una lampadina per ogni reazione diversa che serve: quelle accese hanno i due colori della loro reazione e il bordo d'oro, perché finché il circuito non si chiude non va ripetuta nessuna di loro. */
Object.assign(Partita.prototype, {
  tCentrale(chiave, valori) { return this.t('grafica.centrale.' + chiave, valori); },
  nomeReazione(id) { return this.t(`gilda.reazioni.${id}.nome`); },
  // Chi ha il circuito, com'è adesso in scena
  diCircuito() { return [...this.vista.values()].find(u => u.regola?.id === 'corrente' && u.pv > 0); },
  caricati() { return [...this.vista.values()].filter(u => u.lato === 'nemici' && u.pv > 0 && D.nemici[u.tipo]?.accumula); },
  // Su chi andrebbe la mossa che si sta guardando, come lo conta la targa di ogni nemico (scontro/targhe.js)
  colpiti(id) {
    const ids = this.bersagli(), vivi = R.vivi(this.stato.nemici);
    if (!ids.length || !mossaDi(id).molt) return [];
    if (this.prendeTutti(id) || !['nemico', undefined].includes(D.ulti[id]?.bersaglio)) return vivi;
    const uno = this.scelta === id ? this.indicato() : this.indicato(this.daSinistra(ids), id);
    return vivi.filter(n => n.id === uno);
  },
  /* Che cosa farebbe quella mossa alla corrente, o niente:
     { come: 'corto', reazione, costa }   ne ripete una già accesa
     { come: 'chiude', reazione, parte }  accende l'ultima lampadina
     { come: 'accende', reazione }        ne accende una
     { come: 'accendeCarica', reazione }  ne accende una, ma è uguale all'ultima fatta (il circuito si è appena chiuso): chi sta accanto al boss si carica
     { come: 'carica', reazione, quanti } ripete l'ultima, e qui c'è chi se ne prende la corrente */
  prevedeCorrente(id = this.mostrata) {
    if (!id || !(this.mioTurno || this.staMirando) || !this.stato.gilda) return null;
    const u = this.diCircuito(), vicini = this.caricati();
    if (!u && !vicini.length) return null;
    const mira = this.colpiti(id), previste = mira.length ? R.reazioniPreviste(this.stato, id, mira).map(r => r.reazione) : [];
    if (!previste.length) return null;
    const volte = [...new Set(previste)], ripete = (() => { let prima = this.stato.ultimaReazione; return volte.find(r => r === prima || (prima = r, false)); })();
    if (u) {
      const errore = R.erroriPrevisti(this.stato, id, mira).find(x => x.regola === 'corrente'), premio = R.premioPrevisto(this.stato, id, mira).find(x => x.regola === 'corrente' || x.id === u.id), { serie = [] } = u.regola;
      if (errore) return { come: 'corto', reazione: volte.find(r => serie.includes(r)) || volte[0], costa: errore.costa, chi: u.id };
      if (premio) return { come: 'chiude', reazione: previste.at(-1), parte: u.regola.premio.parte, chi: u.id };
      return { come: ripete && vicini.length ? 'accendeCarica' : 'accende', reazione: volte[0], chi: u.id };
    }
    return ripete ? { come: 'carica', reazione: ripete, quanti: vicini.length } : null;
  },
  // Ciò che si legge toccando la targa: la regola con i suoi numeri, e a che punto si è
  spiegaCorrente() {
    const u = this.diCircuito(), { nome, testo } = Glossario.dellaRegola(u, this), { serie = [] } = u.regola;
    return { nome, testo: [testo, serie.length ? this.tCentrale('fatte', { elenco: serie.map(r => this.nomeReazione(r)).join(', ') }) : this.tCentrale('nessuna')].join('\n') };
  },

  // --- Eventi ------------------------------------------------------------------
  // Una reazione davanti a chi ha il circuito. In "serie" c'è già il conto nuovo: se si è appena chiuso è vuoto, e fino al premio le lampadine restano tutte accese
  ev_corrente(ev) {
    const b = this.attore(ev.id), { regia, luci } = this.stanza, K = ASPETTO.circuito, reazione = this.nomeReazione(ev.reazione), prima = this.circuito || [];
    this.circuito = ev.piena ? [...prima, ev.reazione] : ev.cambi.serie;
    this.circuitoPieno = !!ev.piena;
    if (!b) return;
    const { x, y } = b.petto, tinte = D.elementi.reazioni[ev.reazione].tra.map(e => K.elementi[e]);
    if (ev.uguale) {                          // il corto circuito: la corrente torna indietro, e la sentono tutti
      this.dico(() => this.tCentrale('corto', { chi: this.nome(ev.id), reazione }));
      Effetti.fai('corto');
      if (b.a.animazioni.chiama) b.anima('chiama');
      luci.lampo(x, y, ASPETTO.luci.ulti, 'rossa', 600);
      regia.onda(b.x, b.y, 90, [0x7e2717, K.corto, 0xffffff], { dura: 420, spesso: 8 });
      regia.sprizza(x, y, { quanti: 26, colori: [K.corto, K.filoAcceso, 0xffffff], forza: 260, dura: 620, suolo: b.y + 2 });
      for (const a of this.stanza.attori.values()) if (a.eroe && a.vivo) regia.sprizza(a.petto.x, a.petto.y, { quanti: 5, colori: [K.filoAcceso, 0xffffff], forza: 120, dura: 360, suolo: a.y + 2 });
      this.stanza.scossa(5);
      this.pannello.disegna();
      return this.stanza.pausa(D.tempi.azione * 1.5);
    }
    regia.bagliore(x, y - 20, ev.piena ? 60 : 30, [tinte[0], tinte[1], 0xffffff], { dura: 300, punte: 8 });
    luci.lampo(x, y, ASPETTO.luci.colpo, 'calda', 400);
    Effetti.fai(ev.piena ? 'spento' : 'lampadina');
    if (ev.piena) return this.blackout(b);
    const { serie = [], serve } = this.vista.get(ev.id).regola || {};
    this.dico(() => this.tCentrale(serve - serie.length === 1 ? 'manca' : 'accesa', { chi: this.nome(ev.id), reazione, fatte: serie.length, serve }));
    this.pannello.numero(b, `${serie.length}/${serve}`, ASPETTO.colori.oro, false, 70);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 0.9);
  },
  // Il circuito si chiude e salta tutto: la stanza resta al buio, e la luce torna a scatti
  async blackout(b) {
    const { stanza } = this, { luci, buio } = stanza, nero = ASPETTO.circuito.buio, giro = this.giro;
    this.dico(() => this.tCentrale('chiuso', { chi: this.nome(this.diCircuito()?.id) }));
    this.pannello.disegna();
    if (b.a.animazioni.siSpegne) b.anima('siSpegne'); else if (b.a.animazioni.colpito) b.anima('colpito');
    for (const [colore, ms] of [[nero, 90], [buio, 70], [nero, 620], [buio, 60], [nero, 110]]) {
      luci.buio = colore;
      await stanza.pausa(ms);
      if (giro !== this.giro) return;
    }
    luci.buio = buio;
  },
  // Una reazione ripetuta davanti a chi se ne prende la corrente: una tacca in più, e quanto farà più male
  ev_accumulato(ev) {
    const b = this.attore(ev.id), { tipo } = this.vista.get(ev.id);
    if (!b) return;
    const percento = Math.round(D.nemici[tipo].accumula * ev.cambi.carico * 100), piena = ev.cambi.carico >= D.elementi.carico;
    this.dico(() => this.tCentrale(piena ? 'pieno' : 'accumula', { chi: this.nome(ev.id), percento }));
    this.stanza.regia.sprizza(b.petto.x, b.petto.y, { quanti: 10, colori: [ASPETTO.circuito.filoAcceso, 0x8fe8ff, 0xffffff], forza: 150, dura: 420, suolo: b.y + 2 });
    this.stanza.luci.lampo(b.petto.x, b.petto.y, ASPETTO.luci.colpo, 'fredda', 360);
    this.pannello.numero(b, `+${percento}%`, ASPETTO.colori.male, false, -24);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  },
  ev_scaricato(ev) {
    const b = this.attore(ev.id);
    if (!b?.vivo) return;
    this.pannello.numero(b, this.tCentrale('scarico'), ASPETTO.colori.tenue, false, -24);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  },
});

// Chi arriva accanto alla Dinamo è una lampadina che si accende: il clic, e qualche scintilla
(evocato => { Partita.prototype.ev_evocato = function (ev) {
  const fatto = evocato.call(this, ev), a = ev.unita.tipo === 'lampadina' && this.attore(ev.id);
  if (a) {
    Effetti.fai('lampadina');
    this.stanza.regia.sprizza(a.x, a.petto.y, { quanti: 12, colori: [ASPETTO.circuito.filoAcceso, 0xffe08a, 0xffffff], forza: 150, dura: 460, suolo: a.y + 2 });
  }
  return fatto;
}; })(Partita.prototype.ev_evocato);

// Ogni volta che la scena torna uguale alle regole torna uguale anche il circuito
(allinea => { Partita.prototype.allinea = function (muto) {
  this.circuito = this.stato.nemici.find(n => n.pv > 0 && R.regolaAttiva(this.stato, n)?.id === 'corrente')?.serie?.slice() || null;
  this.circuitoPieno = false;
  return allinea.call(this, muto);
}; })(Partita.prototype.allinea);

// Scegliendo una mossa che tocca la corrente il messaggio lo dice, prima di che cosa fa la mossa: dove le righe sono poche la descrizione cede il posto, perché si è già letta passandoci sopra
(invito => { Partita.prototype.invito = function (id) {
  const solito = invito.call(this, id);
  const avviso = () => { const x = this.scelta === id && this.prevedeCorrente(id); if (!x) return ''; const detto = this.avvisoCorrente(x, id), nome = this.nomeMossa(id) + ': '; return this.pannello.larga(detto) > this.stanza.formato.messaggio.largo && detto.startsWith(nome) ? detto.slice(nome.length) : detto; };   // dove non ci sta si toglie il nome della mossa, che è già acceso sul suo pulsante
  return Object.assign(() => {
    const detto = avviso();
    if (!detto) return solito();
    const breve = solito.breve?.() || solito().split('\n')[0];
    return this.stanza.formato.messaggio.righe > 2 ? `${detto}\n${this.testoMossa(id)}\n${breve}` : `${detto}\n${breve}`;
  }, { ...solito, breve: () => { const detto = avviso(); return detto ? `${detto} ${solito.breve?.() || ''}`.trim() : solito.breve?.(); } });
}; })(Partita.prototype.invito);
Partita.prototype.avvisoCorrente = function (x, id) {
  return this.tCentrale('avviso.' + x.come, { mossa: this.nomeMossa(id), reazione: this.nomeReazione(x.reazione), costa: x.costa, parte: x.parte, percento: Math.round(Math.max(0, ...this.caricati().map(u => D.nemici[u.tipo].accumula * Math.min(D.elementi.carico, (u.carico || 0) + 1))) * 100) });
};

if (typeof EVENTI !== 'undefined') Object.assign(EVENTI, { accumulato: 'scotta', scaricato: 'soffio' });

// --- Chi comanda si presenta ------------------------------------------------------
// Prima del Trasformatore e della Dinamo, la prima volta: dicono loro che cosa vogliono e che cosa succede a chi sbaglia. Poi il piano comincia
Object.assign(Partita.prototype, {
  daPresentare() {
    const { stato: s } = this;
    if (!s || s.regione !== 'centrale' || s.tomba || s.vena || s.ondata || s.stampede) return null;
    return Object.keys(ASPETTO.ingressiCapi).find(tipo => s.nemici.some(n => n.tipo === tipo) && !this.scene.includes(ASPETTO.ingressiCapi[tipo].segna)) || null;
  },
  async presenta(tipo) {
    const { segna, voci, sagoma } = ASPETTO.ingressiCapi[tipo], nome = () => this.nomeCapo(tipo);
    if (!await this.scenaIn('centrale', this.stato.piano, { voci, chiave: 'grafica.centrale.ingressi.' + tipo, titolo: nome, nomi: { capo: nome }, sagoma }, this.stato.eroi)) return;
    this.scene.push(segna);
    this.salva();
    this.piano();
  },
});
(daRaccontare => { Partita.prototype.daRaccontare = function (luogo) {
  const tipo = luogo === 'portinaio' && this.daPresentare();   // è la domanda che si fa prima di ogni piano
  if (!tipo) return daRaccontare.call(this, luogo);
  this.presenta(tipo);
  return true;
}; })(Partita.prototype.daRaccontare);

// --- La targa -------------------------------------------------------------------
if (typeof ETICHETTE !== 'undefined') {
  // Una lampadina larga 13 e alta 16. tinte: i due colori della reazione, o niente se è spenta. bordo: d'oro per quelle accese, rosso per quella che farebbe saltare tutto
  Pannello.prototype.lampadina = function (x, y, tinte, bordo) {
    const g = this.fondo, K = ASPETTO.circuito, C = ASPETTO.colori, [a, b] = tinte || [K.spenta, K.spenta], riempi = (c, X, Y, l, h) => { g.fillStyle(c); g.fillRect(x + X, y + Y, l, h); };
    riempi(bordo, 3, 0, 7, 12); riempi(bordo, 1, 1, 11, 9); riempi(bordo, 0, 3, 13, 5);
    riempi(a, 3, 1, 4, 10); riempi(a, 2, 2, 5, 7); riempi(a, 1, 4, 6, 3);
    riempi(b, 7, 1, 3, 10); riempi(b, 7, 2, 4, 7); riempi(b, 7, 4, 5, 3);
    if (tinte) riempi(0xffffff, 3, 3, 2, 2); else { riempi(C.tenue, 5, 6, 3, 1); riempi(C.tenue, 6, 7, 1, 4); }
    riempi(C.tenue, 4, 12, 5, 1); riempi(C.bordo, 4, 13, 5, 1); riempi(C.tenue, 5, 14, 3, 1);
  };
  ETICHETTE.push({ id: 'corrente', c: p => !!p.diCircuito?.(), tocca: q => { q.nota.apri('corrente', q.partita, q.partita.spiegaCorrente()); q.velo.input.enabled = true; }, parole: ['corrente'], disegna(q, x, y, spazio) {
    const p = q.partita, C = ASPETTO.colori, K = ASPETTO.circuito, u = p.diCircuito(), r = u.regola, serie = (p.occupato && p.circuito) || r.serie || [], previsto = p.occupato ? null : p.prevedeCorrente(), corto = previsto?.come === 'corto', chiude = previsto?.come === 'chiude' || p.circuitoPieno;
    const nome = p.t('grafica.regole.corrente.nome'), t = (k, v) => p.tCentrale('targa.' + k, v), passo = 13 + K.filo, lampade = Math.max(r.serve, serie.length), fine = lampade * passo - K.filo + 7;
    const accese = serie.length > 0 && !p.circuitoPieno, costo = corto || r.errori ? Glossario.regola(u, p, corto ? 'costo' : 'ora') : '';   // ora: quanto pesano già quelli fatti
    const detti = corto ? [`${t('corto')} ${costo}`, t('corto')] : chiude ? [t('chiude')] : accese ? [t('non'), t('nonBreve')] : [t('inizio', { serve: r.serve }), ''];
    const larga = ([n, d, c]) => 22 + (n ? q.larga(n) + 6 : 0) + fine + (d ? q.larga(d) + 7 : 0) + r.tetto * 6 + 3 + (c ? q.larga(c) + 5 : 0), sotto = corto ? '' : costo;
    const v = [[nome, detti[0], sotto], [nome, detti[0], ''], ['', detti[0], sotto], ['', detti[0], ''], ['', detti.at(-1) || '', ''], ['', '', '']].find(v => larga(v) <= spazio) || ['', '', ''], l = larga(v);
    q.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, corto ? C.male : chiude ? C.bene : r.errori ? C.male : C.bordo, q.fondo, corto || chiude ? 2 : 1);
    q.icona(x + 5, y + 4, 'regola');
    let X = x + 22;
    if (v[0]) { q.testo(X, y + 5, v[0], r.errori ? C.male : u.esposto ? C.bene : C.testo); X += q.larga(v[0]) + 6; }
    // Quali lampadine cambierebbero con la mossa scelta: lampeggiano
    const nuova = ['accende', 'accendeCarica', 'chiude'].includes(previsto?.come) ? serie.length : -1, tinte = id => D.elementi.reazioni[id].tra.map(e => K.elementi[e]);
    for (let i = 0; i < lampade; i++) {
      const X0 = X + i * passo, accesa = serie[i], salta = corto && accesa === previsto.reazione, spegne = q.pulsa && corto && accesa;
      if (i) { const viva = i < serie.length || p.circuitoPieno; q.fondo.fillStyle(C.bordo); q.fondo.fillRect(X0 - K.filo, y + 8, K.filo, 3); q.fondo.fillStyle(viva ? K.filoAcceso : K.filoSpento); q.fondo.fillRect(X0 - K.filo, y + 9, K.filo, 1); }
      q.lampadina(X0, y + 3, accesa && !spegne ? tinte(accesa) : i === nuova && q.pulsa ? tinte(previsto.reazione) : null, accesa && accese ? (salta ? C.male : C.oro) : i === nuova ? C.bene : C.bordo);
    }
    X += fine;
    if (v[1]) { q.testo(X, y + 5, v[1], corto ? C.male : chiude ? C.bene : accese ? C.oro : C.tenue); X += q.larga(v[1]) + 7; }
    for (let i = 0; i < r.tetto; i++) {
      q.fondo.fillStyle(C.bordo); q.fondo.fillRect(X + i * 6, y + 6, 5, 10);
      q.fondo.fillStyle(i < r.errori ? C.male : C.spento); q.fondo.fillRect(X + 1 + i * 6, y + 7, 3, 8);
    }
    if (v[2]) q.testo(X + r.tetto * 6 + 4, y + 5, v[2], C.male);
    return l;
  } });
}
