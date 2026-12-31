/* CASA: la zona 10. Le pagine per scegliere un lato, che cosa dimenticare, con quali armi entrare e chi riportare fuori, e ciò che si vede di queste regole durante lo scontro.
   Le regole stanno in REGOLE: qui si legge che cosa farebbe ogni scelta e si disegna. */
const LATI_CASA = ['sinistra', 'destra'];
const quantoPiu = x => Math.round((x - 1) * 100);

Object.assign(Schermate.prototype, {
  inCasa(chiave, valori) { return this.partita.t('grafica.casa.' + chiave, valori); },

  // --- Il lato del round ---
  // Che cosa fa un nemico da quel lato: il nome della mossa, poi quanto toglie e a chi
  mossaLato(p, n, lato, i) {
    const C = ASPETTO.colori, chi = p.nome(n.id), t = (k, v) => this.inCasa(k, v);
    if (n.coperto === lato) return [{ testo: `${chi}: ?`, icona: 'coperto', colore: C.testo }, { testo: t('coperta'), piana: true }];
    const azione = n.lati[lato], a = D.azioniNemici[azione], righe = [{ testo: `${chi}: ${p.nomeAzione(azione)}`, piana: true, colore: C.testo }];
    if (!i || i.tipo === 'bivio') return [...righe, { testo: t('dopo'), piana: true }];
    if (i.colpi?.length) {
      const danni = i.colpi.map(c => c.danno).filter(Boolean), su = i.colpi.length > 1 ? p.t('ui.aTutti') : p.t('ui.aChi', { chi: p.nome(i.colpi[0].id) }), minimo = Math.min(...danni, Infinity), massimo = Math.max(...danni, 0);
      righe.push({ testo: `−${minimo >= massimo ? p.breve(massimo) : `${p.breve(minimo)}/${p.breve(massimo)}`} ${su}`, piana: true, colore: C.male });
      const cadono = i.colpi.filter(c => c.cade).map(c => p.nome(c.id));
      if (cadono.length && !i.para) righe.push({ testo: `${cadono.length === i.colpi.length && cadono.length > 1 ? '' : cadono.join(', ') + ' '}${t('cade')}`, piana: true, colore: C.male });
    } else if (i.cura) righe.push({ testo: `+${p.breve(i.cura)} ${p.t('ui.aChi', { chi: p.nome(i.bersaglio || n.id) })}`, piana: true, colore: C.bene });
    const effetti = [i.para ? p.t('ui.para', { chi: p.nome(i.para) }) : i.mano ? t('mano') : '', i.perfora && i.colpi.length > 1 ? p.t('grafica.pozzo.attraversa') : '', i.ritarda ? p.t('ui.ritarda') : '',
      i.lento ? p.t('grafica.pozzo.lento', { turni: i.lento }) : '', i.scotta ? p.t('grafica.pozzo.scotta', { turni: i.scotta }) : '', a.rubaPunti ? t('ruba', { punti: a.rubaPunti }) : ''].filter(Boolean);
    if (effetti.length) righe.push({ testo: effetti.join(', '), piana: true, colore: i.mano || i.para ? C.intesa : C.scudo });
    return righe;
  },
  // I lati che la Padrona si è segnata, in fila con le loro frecce
  registroLati(f, p, padrona) {
    const C = ASPETTO.colori, comanda = padrona.barra === D.nemici[padrona.tipo].comanda, { storia } = padrona, adesso = comanda ? (Math.max(1, padrona.giro) - 1) % storia.length : -1;
    f.paragrafo(this.inCasa(comanda ? 'comanda' : 'registro'), C.oro, true);
    const passo = 22, perRiga = Math.floor(f.largo / passo);
    for (let da = 0; da < storia.length; da += perRiga) {
      const riga = storia.slice(da, da + perRiga), x = f.x + Math.floor((f.largo - riga.length * passo) / 2);
      riga.forEach(({ lato }, k) => { f.scheda(x + k * passo, f.y, 20, 20, da + k === adesso ? C.scelta : C.spento, da + k === adesso ? C.bordoVivo : C.bordo); f.icona(x + k * passo + 3, f.y + 3, LATI_CASA[lato]); });
      f.y += 24;
    }
    f.y += 4;
  },
  // Si apre a ogni round, sopra allo scontro fermo. Aperta in un altro momento si può solo leggere
  lato(f, p) {
    const { stato } = p, C = ASPETTO.colori, t = (k, v) => this.inCasa(k, v), { bivio: B } = stato, sceglie = stato.fase === 'lato', stretto = p.stanza.formato.largo < 400;
    const nemici = R.vivi(stato.nemici).filter(n => n.lati), padrona = nemici.find(n => n.storia.length), round = R.round(stato), cresce = Math.round(R.cresce(stato) * 100), massimo = D.generali.bivio.massimo, volte = Math.min(Infinity, ...nemici.map(n => R.regolaAttiva(stato, n)?.tetto || Infinity));   // volte: dopo quante di fila un lato lasciato arriva da solo, se è la regola di chi c\'è
    const viste = LATI_CASA.map((_, i) => (sceglie ? R.previsioniLato(stato, i) : {})), prossime = nemici.map(n => (sceglie ? n : { ...n, ...R.mosseDi(stato, n, n.giro + 1) })), imposto = !sceglie && prossime.find(n => n.imposto !== null)?.imposto;
    this.finestra(() => {
      f.titolo(sceglie ? t('titolo', { round }) : t('adesso', { round, lato: t(LATI_CASA[B.lato ?? 0]) }));
      f.paragrafo(sceglie ? t(volte < Infinity ? 'testoRegola' : 'testo', { percento: cresce, massimo: cresce * massimo, volte }) : t('leggi'), undefined, true);
      f.colonne(LATI_CASA.map((nome, i) => () => {
        const peso = B.peso[i], forza = quantoPiu(R.piuLato(stato, peso)), dopo = Math.min(massimo, peso + 1), piena = peso >= Math.min(massimo, volte) && nemici.some(n => D.nemici[n.tipo].tracima);
        f.carta({ titolo: t(nome), icona: nome, conto: forza ? t('crescita', { percento: forza }) : '', minimo: stretto ? 0 : 96, scelta: imposto === i, spenta: false,
          righe: [...prossime.flatMap(n => this.mossaLato(p, n, i, viste[i][n.id])), ...(piena ? [{ testo: t('piena'), piana: true, colore: C.oro }] : [])],
          stato: sceglie ? t(dopo >= volte ? 'pretende' : 'lascia', { percento: quantoPiu(R.piuLato(stato, dopo)) }) : '', azione: sceglie ? () => p.prendeLato(i) : undefined });
      }), stretto ? 120 : 200);
      if (padrona) this.registroLati(f, p, padrona);
      f.fila([{ testo: sceglie ? t('guarda') : p.t('ui.indietro'), azione: () => this.chiudi(), vivo: !sceglie }]);
    });
    this.indietro = () => this.chiudi();
  },

  // --- Le due porte ---
  // Tutto quello che c'è dietro si sa prima: chi, con quali mosse e quale buff
  porte(f, p, strade, vai) {
    const { stato } = p, C = ASPETTO.colori, t = (k, v) => this.inCasa('porte.' + k, v), mosse = tipo => [...new Set(D.nemici[tipo].lati.flat())].map(a => p.nomeAzione(a)).join(', ');
    this.finestra(() => {
      f.titolo(t('titolo', { piano: stato.piano + 1 }));
      f.paragrafo(t('testo'), undefined, true);
      f.colonne(strade.map(({ buff, nemici }, i) => () => f.carta({ titolo: t('nome', { lato: this.inCasa(LATI_CASA[i]).toLowerCase() }), icona: 'porta', mosse: true, minimo: 150, teste: nemici.flatMap(n => Array(n.quanti).fill(n.tipo)), azione: () => vai(i),
        righe: [...nemici.flatMap(n => [{ testo: p.nomeCapo(n.tipo) + (n.quanti > 1 ? ` x${n.quanti}` : ''), piana: true, colore: C.testo }, { testo: mosse(n.tipo), piana: true }]),
          { testo: t('buff', { nome: p.t(`buff.${buff}.nome`) }), piana: true, colore: C.oro }, { testo: p.t(`buff.${buff}.testo`, R.valoriBuff(stato, buff)), colore: C.testo }] })), 180);
      if (stato.dimenticati.length) f.paragrafo(this.inCasa('dimentica.gia', { elenco: stato.dimenticati.map(x => this.ricordo(x)).join(', ') }), undefined, true);
      if (stato.piano) f.paragrafo(p.t('ui.recupero', { elenco: stato.eroi.map(e => `${p.nomeEroe(e.id)} ${p.cifra(e.pvPrima)} → ${p.cifra(e.pv)}`).join(', ') }), undefined, true);
      this.portaCamerino(f, p, 'percorso');
    });
  },
  ricordo({ cosa, chi }) { return chi ? this.partita.nomeEroe(chi) : this.inCasa('cose.' + cosa); },

  // --- Dimenticare ---
  dimentica(f, p) {
    const { stato } = p, t = (k, v) => this.inCasa('dimentica.' + k, v), cose = R.daDimenticare(stato), icone = { compagno: 'preso', ulti: 'stella', buff: 'buff', riposo: 'cura' }, quanti = stato.buff.length, tutte = Object.keys(icone);
    const numero = stato.dimenticati.length + 1, C = ASPETTO.colori;
    this.finestra(() => {
      f.titolo(t('titolo'));
      f.paragrafo(t('testo'), undefined, true);
      f.colonne(tutte.map(cosa => () => {
        const libera = cose.includes(cosa), gia = stato.dimenticati.find(x => x.cosa === cosa);
        f.carta({ titolo: t(cosa), icona: libera ? icone[cosa] : 'oblio', minimo: p.stanza.formato.largo > 400 ? 92 : 0, spenta: !libera,
          righe: [{ testo: t(cosa === 'buff' && !quanti && libera ? 'buffTesto0' : cosa + 'Testo', { ulti: p.nomeMossa(stato.ulti), numero: quanti, percento: Math.round(D.generali.ricordi.buff * quanti * 100), riposo: Math.round(D.azioniNemici.siRiposa.curaSe * 100) }), colore: libera ? C.testo : C.tenue, piana: true }],
          stato: gia ? t('gia', { elenco: this.ricordo(gia) }) : '', azione: () => (cosa === 'compagno' ? this.vai('dimenticaChi') : this.dimenticato(p, cosa)) });
      }), 200);
      f.paragrafo(`${numero}/${D.regioni[stato.regione].dimentica.length}`, C.oro, true);
      this.portaCamerino(f, p, 'dimentica');
    });
  },
  dimenticaChi(f, p) {
    const { stato } = p, t = (k, v) => this.inCasa('dimentica.' + k, v), chi = stato.eroi.filter(e => D.personaggi[e.id].ruolo !== 'protagonista');
    this.finestra(() => {
      f.titolo(t('chi'));
      f.paragrafo(t('chiTesto'), undefined, true);
      f.colonne(chi.map(e => () => f.carta({ titolo: p.nomeEroe(e.id), squadra: [e.id], stato: t('lascia', { chi: p.nomeEroe(e.id) }), azione: () => this.dimenticato(p, 'compagno', e.id) })), 150);
      f.fila([{ testo: p.t('ui.indietro'), azione: () => this.vai('dimentica') }]);
    });
    this.indietro = () => this.vai('dimentica');
  },
  dimenticato(p, cosa, chi) {
    if (!R.dimentica(p.stato, cosa, chi)) return;
    Effetti.fai('porta');
    p.incassa([]);
    p.piano();                                // una casa in meno con la luce accesa
  },

  // --- Le armi: qui dentro ognuno ha tutto, e sceglie che cosa portare ---
  corredo(f, p) {
    const zona = this.regioneScelta, C = ASPETTO.colori, t = (k, v) => this.inCasa('corredo.' + k, v), chi = R.squadra(p.progressi, zona), eroe = chi.includes(this.eroeCorredo) ? this.eroeCorredo : chi[0], addosso = R.corredoDi(p.progressi, zona, eroe), livelli = R.allaPari(p.progressi, zona).gear;
    this.pagina(t('titolo'), () => {
      f.paragrafo(t('testo'));
      f.fila(chi.map(id => ({ testo: p.nomeEroe(id), vivo: id === eroe, azione: () => { this.eroeCorredo = id; this.rifai(); } })), 30);
      for (const slot of ['arma', 'armatura']) {
        f.paragrafo(t(slot), C.oro);
        // I pezzi delle ulti in solitaria si vedono solo quando quelle ulti ci sono, come in negozio
        f.colonne(R.perCorredo(zona, eroe, slot).filter(id => R.soleAperte(p.progressi) || !R.dati.ulti[R.dati.gear[id].ulti]?.sola).map(id => () => f.carta({ titolo: p.t('gear.' + id), icona: slot === 'arma' ? aspettoDi(eroe).icona || aspettoDi(eroe).modo : 'scudo', scelta: addosso[slot] === id,
          righe: [this.effetti(id, livelli[id], 0), this.ultiNonPortata(id)].filter(Boolean).map(testo => ({ testo, piana: true })), azione: () => { if (R.scegliCorredo(p.progressi, zona, id)) { p.salva(); this.rifai(); } } })), 150);
      }
    }, 'squadraTorre');
  },

  // --- Chi si riporta a casa ---
  // Nella pagina della zona, al posto dei pezzi unici: chi è già tornato
  tornatiZona(f, p) {
    const C = ASPETTO.colori, { tornati } = p.progressi, { length: tutti } = R.riportabili;
    f.carta({ titolo: this.inCasa('riporta.tornati'), conto: `${tornati.length}/${tutti}`, righe: [...tornati.map(id => ({ testo: this.inCasa('riporta.' + id), icona: 'casa', colore: C.bene })),
      ...(tornati.length < tutti ? [{ testo: this.inCasa('riporta.unaVolta'), piana: true }] : [])] });
  },
  riporta(f, p) {
    const t = (k, v) => this.inCasa('riporta.' + k, v), chi = R.daRiportare(p.progressi), dopo = () => (R.inCorso(p.stato) || !p.stato ? this.vai('torre') : p.esci());
    this.finestra(() => {
      f.titolo(t('titolo'));
      f.paragrafo(t('testo'), undefined, true);
      f.colonne(chi.map(id => () => f.carta({ titolo: t(id), icona: 'casa', righe: [{ testo: t(id + 'Testo'), piana: true, colore: ASPETTO.colori.testo }], minimo: 120, stato: t('scelta'),
        azione: () => { if (!R.riporta(p.progressi, id)) return; Effetti.fai('compra'); p.salva(); this.avviso = null; dopo(); } })), 180);
      f.paragrafo(t('casa'), undefined, true);
    });
  },
});

// --- Durante lo scontro -------------------------------------------------
Object.assign(Partita.prototype, {
  prendeLato(lato) {
    const eventi = this.incassa(R.scegliLato(this.stato, lato));
    if (!eventi) return;
    this.schermate.chiudi();
    this.riproduci(eventi);
  },
  apriLato() {
    if (!this.stato.bivio || this.occupato || !['lato', 'avanza', 'azione'].includes(this.stato.fase)) return;
    Effetti.fai('tocco');
    this.schermate.vai('lato');
  },
  // I due lati come si vedono adesso: quanto è cresciuto ognuno, e quello di questo round
  vistaBivio() {
    const { stato: s } = this;
    if (!s.bivio) return null;
    const { lato, peso, forza } = s.bivio;
    return { lato, peso: [...peso], forza, scegli: s.fase === 'lato', crescita: peso.map(n => quantoPiu(R.piuLato(s, n))) };
  },
  nomeLato(lato) { return this.t('grafica.casa.' + LATI_CASA[lato]); },
  ev_bivio(ev) {
    if (this.bivio) this.bivio = { ...this.bivio, lato: null };
    this.pannello.disegna();
    if (ev.imposto === null) return;
    this.dico(() => this.t('grafica.casa.imposto', { lato: this.nomeLato(ev.imposto) }));
    return this.stanza.pausa(D.tempi.azione);
  },
  ev_lato(ev) {
    const crescita = ev.peso.map(n => quantoPiu(R.piuLato(this.stato, n))), forza = quantoPiu(R.piuLato(this.stato, ev.forza));
    this.bivio = { lato: ev.lato, peso: ev.peso, forza: ev.forza, scegli: false, crescita };
    if (!ev.imposto) this.dico(() => this.t(ev.forza ? 'grafica.casa.presoForte' : 'grafica.casa.preso', { lato: this.nomeLato(ev.lato), percento: forza }));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  },
  ev_buffPorta(ev) {
    this.dico(() => this.t('grafica.casa.dietroPorta', { buff: this.t(`buff.${ev.buff}.nome`) }));
    return this.stanza.pausa(D.tempi.azione * 2);
  },
  // La Padrona si ricorda, al posto loro, di tutto quello che hanno dimenticato
  ev_ricordi(ev) {
    const n = this.attore(ev.id);
    this.dico(() => this.t('grafica.casa.ricordi', { elenco: ev.cose.map(cosa => this.schermate.ricordo({ cosa, chi: cosa === 'compagno' ? ev.chi : null })).join(', ') }));
    this.stanza.regia.onda(n.x, n.y, 60, [0xffd8b0, 0x8a4a5a], { dura: 700 });
    this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.colpoForte, 'calda', 900);
    this.stanza.scossa(5);
    return this.stanza.pausa(D.tempi.azione * 2.4);
  },
  // Il compagno lasciato indietro rientra nella squadra, ma solo perché un attimo dopo la Padrona se lo prende
  ev_ritrovato(ev) {
    this.vista.set(ev.id, { ...ev.unita });
    this.stanza.entra(ev.unita, 'eroi');
    this.stanza.riordinaEroi();
    this.pannello.disponi();
    this.dico(() => this.t('grafica.casa.ritrovato', { chi: this.nome(ev.id) }));
    return this.stanza.pausa(D.tempi.azione * 1.6);
  },
  // Un colpo fermato a mano da chi lo stava per prendere
  ev_esitoMano(ev) {
    this.dico(() => this.t('grafica.casa.esiti.' + ev.esito));
    if (ev.esito === 'fallita') return this.stanza.pausa(D.tempi.stato);
    for (const id of ev.chi) {
      const e = this.attore(id);
      this.stanza.luci.lampo(e.x + 12, e.petto.y, ASPETTO.luci[ev.esito === 'perfetta' ? 'colpoForte' : 'colpo'], 'fredda', 420);
      this.stanza.effetto(ev.esito === 'perfetta' ? 'scintille' : 'scudo', ev.esito === 'perfetta' ? e.x + 18 : e.x, ev.esito === 'perfetta' ? e.petto.y : e.y - 26);
    }
    this.colpo = { luce: 'fredda', forte: ev.esito === 'perfetta' };
    return this.stanza.pausa(D.tempi.stato);
  },
});

// --- Le intenzioni ------------------------------------------------------
// Chi agisce dopo la prossima scelta mostra le due mosse. Sui colpi da fermare a mano c'è scritto
if (typeof Pannello !== 'undefined') {
  const { righeIntento } = Pannello.prototype;
  Pannello.prototype.righeIntento = function (i, n, stretti) {
    const p = this.partita, C = ASPETTO.colori;
    if (i.tipo === 'bivio') return i.lati.map((azione, lato) => [`${lato ? '>' : '<'} ${i.coperto === lato ? '?' : p.nomeAzione(azione)}`, i.imposto === null || i.imposto === lato ? C.testo : C.tenue]);
    const righe = righeIntento.call(this, i, n, stretti);
    if (i.mano) righe.push([p.t('grafica.casa.mano'), C.intesa, null, null, 'parata']);
    if (D.azioniNemici[i.azione]?.rubaPunti) righe.push([p.t('grafica.casa.ruba', { punti: D.azioniNemici[i.azione].rubaPunti }), C.scudo, null, null, 'puntoVuoto']);
    return righe;
  };
  // La targa del Bivio: quanto è cresciuto ogni lato e quale vale adesso. Un tocco apre la pagina
  ETICHETTE.push({ id: 'bivio', c: p => !!p.bivio, tocca: q => q.partita.apriLato(), parole: [], azione: 'desiderio', lettera: 'D', disegna(q, x, y) {
    const b = q.partita.bivio, C = ASPETTO.colori, a = ALTA_ETICHETTA;
    const voci = b.crescita.map(n => `+${n}%`), meta = 24 + Math.max(...voci.map(v => q.larga(v))) + 6, l = meta * 2;
    q.scheda(x, y, l, a, C.fondo, b.scegli ? C.bordoVivo : C.bordo, q.fondo, b.scegli ? 2 : 1);
    voci.forEach((voce, lato) => {
      const X = x + lato * meta, scelto = b.lato === lato;
      if (scelto) { q.fondo.fillStyle(C.scelta); q.fondo.fillRect(X + 2, y + 2, meta - 4, a - 4); }
      q.icona(X + 5, y + 4, LATI_CASA[lato]).setAlpha(scelto || b.lato === null || b.scegli ? 1 : 0.5);
      q.testo(X + 22, y + 5, voce, scelto ? C.testo : b.crescita[lato] ? C.oro : C.tenue);
    });
    return l;
  } });
}
