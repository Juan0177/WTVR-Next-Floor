/* CIMA: la zona 11. La pagina in cui a ogni round si sceglie chi paga, e ciò che si vede di questa regola durante lo scontro.
   Le regole stanno in REGOLE: qui si legge che cosa succederebbe con ognuno e si disegna. I finali sono in finale.js. */
Object.assign(Schermate.prototype, {
  inCima(chiave, valori) { return this.partita.t('grafica.cima.' + chiave, valori); },

  // I nemici che in questo round lo colpirebbero, e quanto gli toglierebbero
  contoDi(viste, id) { return Object.entries(viste).flatMap(([da, i]) => (i.colpi || []).filter(c => c.id === id && c.danno).map(c => ({ da, danno: c.danno, cade: c.cade && !i.para }))); },
  // Se si paga in due, con chi si legge l'anteprima di ognuno: con chi è già scelto, altrimenti con chi ha pagato di meno tra gli altri
  compagnoDi(s, id) { return this.primoPaga ?? [...s.quote.possono].filter(x => x !== id).sort((a, b) => R.avanzoDi(s, a) - R.avanzoDi(s, b))[0]; },
  // Si apre a ogni round, sopra allo scontro fermo. Aperta in un altro momento si può solo leggere
  paga(f, p) {
    const { stato: s } = p, { quote: q } = s, C = ASPETTO.colori, t = (k, v) => this.inCima(k, v), sceglie = s.fase === 'paga', round = R.round(s), due = q.quanti > 1, boss = p.regolaDi()?.regola?.id === 'quote' && p.regolaDi(), v = p.numeriQuote();
    if (!sceglie || !q.possono.includes(this.primoPaga)) this.primoPaga = null;
    this.finestra(() => {
      f.titolo(sceglie ? t(due ? 'titoloDue' : 'titolo', { round }) : t('adesso', { round, chi: p.insiemeDi(q.paga) }));
      f.paragrafo(sceglie ? [t('testo', v), due ? t('testoDue') : '', p.soliDue() ? t('testoSoli') : ''].filter(Boolean).join(' ') : t('leggi'), undefined, true);
      const voci = q.possono.map(id => {
        const volte = q.conti[id] || 0, avanzo = R.avanzoDi(s, id), scelto = sceglie ? this.primoPaga === id : q.paga.includes(id), con = due && sceglie ? this.compagnoDi(s, id) : null, ids = con && con !== id ? [id, con] : [id];
        const colpi = sceglie && (!due || ids.length > 1) ? this.contoDi(R.previsioniPaga(s, ids), id) : [], righe = [];
        if (sceglie || !scelto) righe.push(avanzo ? { testo: t('fuori', { percento: Math.round(v.cresce * Math.min(v.volte, avanzo)) }), piana: true, colore: C.male } : { testo: t('turno'), piana: true, colore: C.oro });
        if (sceglie && !avanzo && boss && boss.regola.premio?.parte) righe.push({ testo: t('premio', { chi: p.nome(boss.id), percento: boss.regola.premio.parte }), piana: true, colore: C.bene });
        for (const { da, danno } of colpi) righe.push({ testo: t('danno', { danno: p.cifra(danno), chi: p.nome(da) }), piana: true, colore: C.testo });
        if (colpi.some(c => c.cade)) righe.push({ testo: t('cade'), piana: true, colore: C.male });
        if (sceglie && !colpi.length && ids.length > (due ? 1 : 0)) righe.push({ testo: t('niente'), piana: true });
        return { titolo: p.nomeEroe(id), conto: t('conto', { numero: volte }), scelta: scelto, righe, quadro: this.voltoPaga(f, id, avanzo ? C.bordo : C.oro), azione: sceglie ? () => this.sceglieChiPaga(id) : undefined,
                 stato: scelto && sceglie ? t('scelto') : due && sceglie && con ? t('con', { chi: p.nomeEroe(con) }) : '' };
      });
      f.carte(voci, 172);
      f.fila([{ testo: sceglie ? t('guarda') : p.t('ui.indietro'), azione: () => this.chiudi(), vivo: !sceglie }]);
    });
    this.indietro = () => { if (this.primoPaga) { this.primoPaga = null; return this.rifai(); } this.chiudi(); };
  },
  voltoPaga(f, id, bordo) {
    return { bordo, disegna: (x, y) => { const [l, a] = ASPETTO.negozio.vetrina; f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(x, y, l, a); f.ritratto(x, y, { tipo: id, lato: 'eroi' }, l); } };
  },
  // Quando si paga in due il primo tocco ne segna uno, il secondo su un altro conferma; di nuovo sul primo ci si ripensa
  sceglieChiPaga(id) {
    const { quote: q } = this.partita.stato;
    if (q.quanti < 2) return this.partita.scegliePaga([id]);
    if (this.primoPaga === id) { this.primoPaga = null; return this.rifai(); }
    if (!this.primoPaga) { this.primoPaga = id; return this.rifai(); }
    const ids = [this.primoPaga, id];
    this.primoPaga = null;
    this.partita.scegliePaga(ids);
  },
});

// --- Durante lo scontro -------------------------------------------------
Object.assign(Partita.prototype, {
  // Di quanto cresce un colpo, in percento, e per quante volte al massimo: i numeri del boss se la regola è sua
  numeriQuote() {
    const boss = R.vivi(this.stato.nemici).map(n => D.nemici[n.tipo].regola).find(r => r?.id === 'quote'), { cresce, tetto } = { ...D.generali.quote, ...boss }, percento = Math.round(cresce * 100);
    return { cresce: percento, volte: tetto, tetto: percento * tetto };
  },
  // Possono pagare solo John e Jane, anche se c'è qualcun altro in piedi
  soliDue() { const { stato: s } = this, { possono } = s.quote; return possono.every(id => D.personaggi[id].ruolo === 'protagonista') && R.vivi(s.eroi).some(e => !possono.includes(e.id)); },
  insiemeDi(ids) { const nomi = ids.map(id => this.nomeEroe(id)); return nomi.length > 1 ? this.t('grafica.cima.e', { uno: nomi.slice(0, -1).join(', '), altro: nomi.at(-1) }) : nomi[0] || ''; },
  // Come si vede adesso: chi paga, quante volte ha pagato ognuno, di quanto sono cresciuti i colpi
  vistaQuote() {
    const { quote: q } = this.stato;
    return q ? { paga: [...q.paga], conti: { ...q.conti }, avanzo: q.avanzo, scegli: this.stato.fase === 'paga', deve: new Set(q.possono.filter(id => !R.avanzoDi(this.stato, id))) } : null;
  },
  scegliePaga(ids) {
    const eventi = this.incassa(R.scegliPaga(this.stato, ids));
    if (!eventi) return;
    this.schermate.chiudi();
    this.riproduci(eventi);
  },
  apriPaga() {
    if (!this.stato.quote || this.occupato || this.auto || !['paga', 'avanza', 'azione'].includes(this.stato.fase)) return;
    Effetti.fai('tocco');
    this.schermate.vai('paga');
  },
  // Il round comincia da qui. A ogni barra nuova la Torre dice prima come si paga; Auto sceglie da solo
  async chiedePaga() {
    const { stato, giro } = this, torre = R.vivi(stato.nemici).find(n => n.tipo === 'torre');
    this.quote = this.vistaQuote();
    if (torre && this.barraDetta?.stato !== stato) this.barraDetta = { stato, barra: 0 };
    if (torre && this.barraDetta.barra !== torre.barra) {
      this.barraDetta.barra = torre.barra;
      this.dico(() => this.t('grafica.cima.barra' + torre.barra));
      this.stanza.luci.lampo(this.attore(torre.id).x, this.attore(torre.id).petto.y, ASPETTO.luci.colpoForte, 'calda', 700);
      await this.stanza.pausa(D.tempi.azione * 6);
      if (giro !== this.giro) return;
    }
    if (this.auto) {
      await this.stanza.pausa(D.tempi.autoPausa);
      if (giro !== this.giro) return;
    }
    this.occupato = false;
    if (this.auto) return this.riproduci(this.incassa(R.scegliPaga(stato, R.pagaAutomatica(stato))));
    this.dico(() => this.t('grafica.cima.scegli'));
    return this.schermate.vai('paga');
  },
  ev_quote(ev) {
    if (this.quote) Object.assign(this.quote, { paga: [], avanzo: 0, deve: new Set() });
    this.pannello.disegna();
    if (!ev.imposto) return;
    this.dico(() => this.t('grafica.cima.imposto', { chi: this.insiemeDi(this.stato.quote.paga) }));
    return this.stanza.pausa(D.tempi.azione);
  },
  ev_paga(ev) {
    this.quote = { ...this.vistaQuote(), paga: [...ev.ids], conti: { ...ev.conti }, avanzo: ev.avanzo, scegli: false };
    const { cresce, volte } = this.numeriQuote();
    if (!ev.imposto) this.dico(() => this.t(ev.avanzo ? 'grafica.cima.presoFuori' : 'grafica.cima.preso', { chi: this.insiemeDi(ev.ids), percento: cresce * Math.min(volte, ev.avanzo) }));
    for (const id of ev.ids) { const e = this.attore(id); this.stanza.luci.lampo(e.x, e.petto.y, ASPETTO.luci.colpo, ev.avanzo ? 'rossa' : 'calda', 420); }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  },
});

if (typeof Pannello !== 'undefined') {
  // Chi agisce dopo la prossima scelta: la mossa si sa, su chi cade lo si decide
  const { righeIntento, targaEroe } = Pannello.prototype;
  Pannello.prototype.righeIntento = function (i, n, stretti) {
    const p = this.partita, C = ASPETTO.colori;
    if (i.tipo !== 'quota') return righeIntento.call(this, i, n, stretti);
    return [...(i.azione ? [[p.nomeAzione(i.azione), C.testo]] : []), [p.t('grafica.cima.aChiPaga'), C.oro]];
  };
  // In campo: una targa d'oro ai piedi di chi paga
  Pannello.prototype.targaEroe = function (u, t, su, alta, X) {
    const p = this.partita, C = ASPETTO.colori;
    if (p.quote?.paga.includes(u.id) && !p.quote.scegli) {
      const detto = p.t('grafica.cima.paga'), l = this.larga(detto) + 24, [da, fino] = this.bordi(), x = Math.max(da, Math.min(fino - l, X - Math.floor(l / 2))) - X;
      this.scheda(x, 3, l, 16, p.quote.avanzo ? C.male : C.oro, C.fondo, t.g);
      t.pezzi.add(this.scena.add.image(x + 3, 5, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf('moneta')).setOrigin(0));
      su(x + 19, 6, detto, C.fondo);
    }
    return targaEroe.call(this, u, t, su, alta, X);
  };
  // Sulla scheda di ognuno: quante volte ha pagato, in oro se è il suo turno
  SEGNI_SCHEDA.push((u, p) => (p.quote && u.id in p.quote.conti ? { testo: String(p.quote.conti[u.id]), icona: 'moneta', colore: p.quote.deve.has(u.id) ? ASPETTO.colori.oro : ASPETTO.colori.tenue } : null));
  // La targa in alto: chi paga adesso, o che è ora di sceglierlo. Un tocco apre la pagina
  ETICHETTE.push({ id: 'quote', c: p => !!p.quote, tocca: q => q.partita.apriPaga(), parole: ['quote'], azione: 'desiderio', lettera: 'D', disegna(q, x, y, spazio) {
    const p = q.partita, b = p.quote, C = ASPETTO.colori, fuori = b.avanzo > 0 && !b.scegli, voce = b.scegli || !b.paga.length ? p.t('grafica.cima.scegli') : [p.t('grafica.cima.paga') + ': ' + p.insiemeDi(b.paga), p.insiemeDi(b.paga)].find(v => q.larga(v) + 28 <= spazio) ?? '', l = 28 + q.larga(voce);
    q.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, b.scegli ? C.bordoVivo : fuori ? C.male : C.bordo, q.fondo, b.scegli || fuori ? 2 : 1);
    q.icona(x + 5, y + 4, 'moneta');
    q.testo(x + 22, y + 5, voce, b.scegli ? C.oro : fuori ? C.male : C.testo);
    return l;
  } });
}
