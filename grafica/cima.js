/* CIMA: la zona 11. La pagina in cui a ogni round si sceglie chi paga, e ciò che si vede di questa regola durante lo scontro.
   Le regole stanno in REGOLE: qui si legge che cosa succederebbe con ognuno e si disegna. I finali sono in finale.js. */
Object.assign(Schermate.prototype, {
  inCima(chiave, valori) { return this.partita.t('grafica.cima.' + chiave, valori); },

  // Quanti colpi e quanto danno in tutto il round, in parole
  colpiDi({ colpi, danno }) { return this.inCima(colpi > 1 ? 'colpi' : 'colpo', { colpi, danno: this.partita.cifra(danno) }); },
  // Se paga Jane e John è in guardia i colpi singoli li prende lui: il suo conto, se è colpito più volte di quante tocchino a tutti
  chiCopre(s, conto, ids) {
    if (!ids.includes('lei') || ids.includes('lui') || !conto.lui) return null;
    const altro = R.vivi(s.eroi).find(e => e.id !== 'lui' && !ids.includes(e.id)), aTutti = altro ? conto[altro.id]?.colpi || 0 : Object.values(R.azioniRound(s)).flat().filter(a => a.tutti).length;
    return conto.lui.colpi > aTutti ? conto.lui : null;
  },
  // Le mosse che arrivano da qui alla fine del round, in ordine per ogni nemico
  mosseRound(p) {
    return Object.entries(R.azioniRound(p.stato)).filter(([, mosse]) => mosse.length).map(([id, mosse]) => `${p.nome(id)}: ${mosse.map(a => p.nomeAzione(a.id) + (a.tutti ? ` (${p.t('ui.aTutti')})` : '')).join(', ')}.`).join(' ');
  },
  // Se si paga in due, con chi si legge l'anteprima di ognuno: con chi è già scelto, altrimenti con chi ha pagato di meno tra gli altri
  compagnoDi({ quote: { possono, conti } }, id) { return (this.primoPaga !== id && this.primoPaga) || possono.filter(x => x !== id).sort((a, b) => conti[a] - conti[b])[0]; },
  // Si apre a ogni round, sopra allo scontro fermo. Aperta in un altro momento si può solo leggere
  paga(f, p) {
    const { stato: s } = p, { quote: q } = s, k = R.regolaPaga(s), C = ASPETTO.colori, t = (c, v) => this.inCima(c, v), sceglie = s.fase === 'paga', due = q.quanti > 1, percento = n => Math.round(k.costa(n) * 1000) / 10;
    const boss = [...p.vista.values()].find(u => u.pv > 0 && u.regola?.id === 'quote');
    if (!sceglie || !q.possono.includes(this.primoPaga)) this.primoPaga = null;
    this.finestra(() => {
      f.titolo(sceglie ? t(due ? 'titoloDue' : 'titolo', k) : t('adesso', { round: k.round, chi: p.insiemeDi(q.paga) }));
      f.paragrafo(sceglie ? [t('testo', { cresce: percento(1), tetto: percento(k.tetto) }), due && t('testoDue', { parti: Math.round(k.parti * 100) }), k.soli && t('testoSoli')].filter(Boolean).join(' ') : t('leggi'), undefined, true);
      const elenco = this.mosseRound(p);
      if (elenco) f.paragrafo(t('arriva', { elenco }), C.testo, true);
      f.carte(q.possono.map(id => {
        const scelto = sceglie ? this.primoPaga === id : q.paga.includes(id), con = due ? this.compagnoDi(s, id) : null, ids = con ? [id, con] : [id], avanzo = sceglie ? R.avanzoCon(s, ids) : scelto ? q.avanzo : R.avanzoDi(s, id), righe = [];
        righe.push(avanzo ? { testo: t('fuori', { percento: percento(avanzo) }), piana: true, colore: C.male } : { testo: t('turno'), piana: true, colore: C.oro });
        if (sceglie) {
          const conto = R.contoPaga(s, ids), suo = conto[id], copre = id === 'lei' && this.chiCopre(s, conto, ids);
          if (suo) righe.push({ testo: this.colpiDi(suo), piana: true, colore: C.testo });
          if (suo?.assorbito) righe.push({ testo: t('scudo', { danno: p.cifra(suo.assorbito) }), piana: true });
          if (copre) righe.push({ testo: t('coperto', { altro: p.nomeEroe('lui'), conto: this.colpiDi(copre) }), piana: true, colore: copre.cade ? C.male : C.testo });
          if (!suo && !copre) righe.push({ testo: t('niente'), piana: true });
          if (suo?.cade) righe.push({ testo: t('cade'), piana: true, colore: C.male });
          else if (avanzo && k.grazia) righe.push({ testo: t('grazia'), piana: true });
          if (!avanzo && boss) righe.push({ testo: t('premio', { chi: this.nemicoCorto(p, boss.id), percento: boss.regola.premio.parte }), piana: true, colore: C.bene });
        }
        return { titolo: p.nomeEroe(id), conto: t('conto', { numero: q.conti[id] }), scelta: scelto, righe, quadro: this.voltoPaga(f, id, avanzo ? C.bordo : C.oro), azione: sceglie ? () => this.sceglieChiPaga(id) : undefined,
                 stato: !sceglie || !due ? '' : scelto ? t('scelto') : t('con', { chi: p.nomeEroe(con) }) };
      }), q.possono.length === 4 ? 240 : 172);   // in quattro, che è il caso solito, due per riga: tre e una sprecano una riga
      f.fila([{ testo: sceglie ? t('guarda') : p.t('ui.indietro'), azione: () => this.chiudi(), vivo: !sceglie }]);
    });
    this.indietro = () => { if (this.primoPaga) { this.primoPaga = null; return this.rifai(); } this.chiudi(); };
  },
  nemicoCorto(p, id) { const { tipo, lettera } = p.vista.get(id); return (TESTI[p.lingua].nemici[tipo].breve || p.nomeCapo(tipo)) + (lettera ? ' ' + lettera : ''); },
  // Il volto grande il doppio, tagliato dove finisce il riquadro
  voltoPaga(f, id, bordo) {
    return { bordo, disegna: (x, y) => {
      const [l, a] = ASPETTO.negozio.vetrina;
      f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(x, y, l, a);
      const o = f.ritratto(x, y, { tipo: id, lato: 'eroi' }, l).setScale(2), { width, height } = o;
      o.setCrop((width - l / 2) / 2, (height - a / 2) / 2, l / 2, a / 2);
    } };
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
  // Sulla targa della regola le tacche dicono di quante volte si è fuori turno adesso, non quanti errori ci sono stati finora
  contoRegola(r) { return r?.id === 'quote' ? { ...r, errori: Math.min(r.tetto, r.avanzo), finora: r.errori } : r; },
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
  },
  ev_paga(ev) {
    this.quote = { ...this.vistaQuote(), paga: [...ev.ids], conti: { ...ev.conti }, avanzo: ev.avanzo, scegli: false };
    const percento = Math.round(R.regolaPaga(this.stato).costa(ev.avanzo) * 1000) / 10;
    this.dico(() => this.t('grafica.cima.' + (ev.imposto ? 'imposto' : ev.avanzo ? 'presoFuori' : 'preso'), { chi: this.insiemeDi(ev.ids), percento }));
    for (const id of ev.ids) { const e = this.attore(id); this.stanza.luci.lampo(e.x, e.petto.y, ASPETTO.luci.colpo, ev.avanzo ? 'rossa' : 'calda', 420); }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  },
});

if (typeof Pannello !== 'undefined') {
  // Chi agisce dopo la prossima scelta: la mossa si sa, su chi cade lo si decide. Lo stesso per un colpo caricato adesso che arriverà nel round dopo
  const { righeIntento, righeCorte, iconaIntento, targaEroe } = Pannello.prototype;
  Pannello.prototype.righeIntento = function (i, n, stretti) {
    const p = this.partita, C = ASPETTO.colori, nome = [p.nomeAzione(i.azione, null, i.bersaglio), C.testo];
    // Dai tre nemici in su lo spazio è poco: che vada a chi paga lo dice già la moneta
    if (i.tipo === 'quota') return [nome, ...(i.tutti || (i.singolo && R.vivi(p.stato.nemici).length < 3) ? [[p.t(i.tutti ? 'ui.aTutti' : 'grafica.cima.aChiPaga'), i.tutti ? C.male : C.oro]] : [])];
    return i.quota ? [nome, [`${p.t('ui.poi')} −${p.cifra(i.dannoDopo)} ${p.t('grafica.cima.aChiPaga')}`, C.male]] : righeIntento.call(this, i, n, stretti);
  };
  Pannello.prototype.righeCorte = function (i, n, stretti) { return righeCorte.call(this, i.quota ? { ...i, bersaglio: null } : i, n, stretti); };
  Pannello.prototype.iconaIntento = function (i, n) { return i.tipo === 'quota' ? (i.singolo ? 'moneta' : 'altro') : iconaIntento.call(this, i, n); };
  // In campo: una targa d'oro ai piedi di chi paga
  Pannello.prototype.targaEroe = function (u, t, su, alta, X, posti) {
    const p = this.partita, C = ASPETTO.colori;
    if (p.quote?.paga.includes(u.id) && !p.quote.scegli) {
      const detto = p.t('grafica.cima.paga'), l = this.larga(detto) + 24, [da, fino] = this.bordi(), x = Math.max(da, Math.min(fino - l, X - Math.floor(l / 2))) - X;
      this.scheda(x, 3, l, 16, p.quote.avanzo ? C.male : C.oro, C.fondo, t.g);
      t.pezzi.add(this.scena.add.image(x + 3, 5, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf('moneta')).setOrigin(0));
      su(x + 19, 6, detto, C.fondo);
    }
    return targaEroe.call(this, u, t, su, alta, X, posti);
  };
  // Sulla scheda di ognuno: quante volte ha pagato, in oro se è il suo turno. In tanti le schede sono strette: resta il numero, così il nome si legge
  SEGNI_SCHEDA.push((u, p) => (p.quote && u.id in p.quote.conti ? { testo: String(p.quote.conti[u.id]), icona: p.pannello.comandi().schede[0][2] > 64 ? 'moneta' : null, colore: p.quote.deve.has(u.id) ? ASPETTO.colori.oro : ASPETTO.colori.tenue } : null));
  // La targa in alto: chi paga adesso, o che è ora di sceglierlo. Un tocco apre la pagina
  ETICHETTE.push({ id: 'quote', c: p => !!p.quote, tocca: q => q.partita.apriPaga(), parole: ['quote'], azione: 'desiderio', lettera: 'D', disegna(q, x, y, spazio) {
    const p = q.partita, b = p.quote, C = ASPETTO.colori, fuori = b.avanzo > 0 && !b.scegli, voce = b.scegli || !b.paga.length ? p.t('grafica.cima.scegli') : [p.t('grafica.cima.paga') + ': ' + p.insiemeDi(b.paga), p.insiemeDi(b.paga)].find(v => q.larga(v) + 28 <= spazio) ?? '', l = 28 + q.larga(voce);
    q.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, b.scegli ? C.bordoVivo : fuori ? C.male : C.bordo, q.fondo, b.scegli || fuori ? 2 : 1);
    q.icona(x + 5, y + 4, 'moneta');
    q.testo(x + 22, y + 5, voce, b.scegli ? C.oro : fuori ? C.male : C.testo);
    return l;
  } });
}
