/* FONDAMENTA: l'ultima area di Ribalta. Chi tiene su il soffitto, i sassi che cadono a toccarlo, e chi comanda che si presenta.
   La regola ("regge") è in prototipo/index.html, le parole in grafica.fondamenta e grafica.regole.regge di TESTI, disegni e misure in fondo ad aspetto.js.
   Chi regge ha le braccia in alto finché non tocca di nuovo a lui: lì posa il soffitto, e se nessuno l'ha colpito resta scoperto. */
Object.assign(Attore.prototype, {
  tieneSu(si) {
    si = si && !!this.a.animazioni.regge;
    if (!!this.sorregge === si) return;
    this.sorregge = si;
    const adesso = this.sprite.anims?.currentAnim?.key;
    if (this.vivo && (!adesso || /-(fermo|regge)$/.test(adesso))) this.anima('fermo');
  },
});
// Tra una mossa e l'altra chi regge torna con le braccia in alto, e non alla posa di tutti
(anima => { Attore.prototype.anima = function (nome) { return anima.call(this, nome === 'fermo' && this.sorregge && this.vivo ? 'regge' : nome); }; })(Attore.prototype.anima);

Object.assign(Partita.prototype, {
  tFondamenta(chiave, valori) { return this.t('grafica.fondamenta.' + chiave, valori); },
  // Chi sta reggendo, com'è adesso in scena
  reggono() { return [...this.vista.values()].filter(u => u.regge && u.pv > 0); },
  // Su chi andrebbe la mossa che si sta guardando, contando chi ci finisce sotto insieme a quello scelto
  suChi(id) {
    const vivi = R.vivi(this.stato.nemici), ids = this.bersagli();
    if (!ids.length || !mossaDi(id).molt) return [];
    if (this.prendeTutti(id) || !['nemico', undefined].includes(D.ulti[id]?.bersaglio)) return vivi;
    const uno = this.scelta === id ? this.indicato() : this.indicato(this.daSinistra(ids), id), b = vivi.find(n => n.id === uno);
    return b ? R.colpitiCon(this.stato, id, b) : [];
  },
  // I sassi che quella mossa farebbe cadere di sicuro: { chi, costa, danni: id -> quanto }, o niente. Da soli non fanno cadere nessuno
  sassiPrevisti(id = (this.mioTurno || this.staMirando) && this.mostrata) {
    if (!id || this.occupato || !this.reggono().length) return null;
    const errori = R.erroriPrevisti(this.stato, id, this.suChi(id)).filter(x => x.regola === 'regge'), costa = errori.reduce((t, x) => t + x.costa, 0);
    return errori.length ? { chi: errori.map(x => x.id), costa, danni: new Map(R.vivi(this.stato.eroi).map(e => [e.id, Math.max(0, Math.min(errori.reduce((t, x) => t + Math.round(e.pvMax * x.costa / 100), 0), e.pv + e.scudo - 1))])) } : null;
  },

  // --- Ciò che succede ------------------------------------------------------------
  async solleva(ev) {
    const b = this.attore(ev.id), { regia, luci } = this.stanza, { polvere } = ASPETTO.soffitto;
    this.dico(() => this.tFondamenta('solleva', { chi: this.nome(ev.id) }));
    Effetti.fai('posa');
    b.tieneSu(true);
    luci.lampo(b.x, b.y - b.a.piedi[1], ASPETTO.luci.colpoForte, 'fredda', 700);
    this.stanza.scossa(3);
    regia.pulviscolo(b.x, b.y - Math.round(b.a.piedi[1] * 0.8), { colori: polvere, quanti: 16, largo: b.a.fianco + 14, alto: 50, dura: 900, giu: true });
    return this.stanza.pausa(D.tempi.azione * 1.5);
  },
  async ev_sassi(ev) {
    const b = this.attore(ev.id), { stanza } = this;
    this.dico(() => this.tFondamenta('cadono', { chi: this.nome(ev.id) }));
    this.colpo = { luce: 'fredda', forte: true };
    Effetti.fai('pietra');
    await this.crolla(ev.bersagli.map(id => this.attore(id)));
    Effetti.fai('schianto');
    stanza.scossa(9);
    this.pannello.disegna();
  },
  // Sassi dal soffitto: su ognuno di quelli e tutto intorno. Finisce quando i primi toccano terra
  crolla(su) {
    const { regia: G } = this.stanza, { quanti, cade, dura, tra: sparsi, colori, polvere } = ASPETTO.soffitto, v = G.vista;
    if (G.fermi || !su.length) return this.stanza.pausa(D.tempi.azione);
    const sassi = Array.from({ length: quanti }, (_, i) => { const a = su[i % su.length], addosso = i < su.length * 2; return { x: a.x + (addosso ? caso(-12, 12) : caso(-60, 60)), terra: a.y + (addosso ? caso(-4, 4) : caso(-16, 22)), m: Math.round(addosso ? caso(7, 13) : caso(3, 8)), dopo: addosso ? caso(0, 120) : caso(0, sparsi), c: colori[i % 3 ? 0 : 1] }; });
    const pezzo = (g, x, y, m, [c, l, o]) => { const l2 = m + 3; for (const [X, Y, L, A, K] of [[-1, -1, l2 + 2, m + 2, 0x14111c], [0, 0, l2, m, c], [0, 0, l2, 2, l], [0, m - 2, l2, 2, o]]) { g.fillStyle(K); g.fillRect(Math.round(x - l2 / 2) + X, Math.round(y - m) + Y, L, A); } };
    G.metti('davanti', dura + sparsi + 260, (g, _, ms) => {
      for (const s of sassi) {
        const k = (ms - s.dopo) / dura;
        if (k < 0 || k > 1.5) continue;
        if (k >= 1 && !s.giu) { s.giu = true; G.polvere(s.x, s.terra + 2, s.m + 9, polvere, { quanti: 5, misura: 0.6, dura: 380 }); }
        const y = k < 1 ? s.terra - (s.terra - Math.max(v.y - 16, s.terra - cade * 1.4)) * (1 - k * k) : s.terra - Math.sin(Math.min(1, (k - 1) * 2) * Math.PI) * 5;
        if (k < 1) for (const d of [-0.25, 0.25]) { g.fillStyle(s.c[2]); g.fillRect(Math.round(s.x + d * s.m), Math.round(y - s.m - 14), 1, 10); }
        pezzo(g, s.x, y, s.m, s.c);
      }
    });
    return G.pausa(dura + 60);
  },
  async ev_posaSoffitto(ev) {
    const b = this.attore(ev.id), { regia } = this.stanza;
    this.dico(() => this.tFondamenta(ev.pulita ? 'posa' : 'posaSporca', { chi: this.nome(ev.id) }));
    b.tieneSu(false);
    Effetti.fai('posa');
    this.stanza.scossa(ev.pulita ? 2 : 4);
    regia.polvere(b.x, b.y + 2, b.a.fianco * 2.2, ASPETTO.soffitto.polvere);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  },
  // Chi regge ed è rimasto senza nessuno accanto: il soffitto ne lascia cadere un pezzo, che si alza. Falso se chi arriva è di qualcun altro (ingaggi.js)
  daPuntellare() { return [...this.vista.values()].some(u => D.nemici[u.tipo]?.regola?.id === 'regge'); },
  arrivaMaceria() { if (!this.daPuntellare()) return false; this.stanza.scossa(4); Effetti.fai('pietra'); this.dico(() => this.tFondamenta('maceria')); return true; },
  cadeMaceria() { if (!this.daPuntellare()) return false; this.dico(() => this.tFondamenta('sgretola')); return true; },
});
(azione => { Partita.prototype.ev_azioneNemico = function (ev) { return D.azioniNemici[ev.azione].tipo === 'regge' ? this.solleva(ev) : azione.call(this, ev); }; })(Partita.prototype.ev_azioneNemico);

// --- Prima di usarla -------------------------------------------------------------
// Sulla scheda di ognuno, quanto gli tolgono i sassi: viene prima di ogni altra cosa, tranne di ciò che costa una mossa vietata
(aiuti => { Partita.prototype.aiuti = function () {
  const solito = aiuti.call(this), sassi = this.sassiPrevisti();
  if (!sassi) return solito;
  return new Map([...solito, ...[...sassi.danni].map(([id, danno]) => [id, { mirabile: !!solito.get(id)?.mirabile, male: true, testo: this.tFondamenta('suDiVoi', { danno: this.cifra(danno) }), breve: '−' + this.cifra(danno) }])]);
}; })(Partita.prototype.aiuti);
// E nel messaggio, appena si sceglie una mossa che toccherebbe chi regge
(invito => { Partita.prototype.invito = function (id) {
  const solito = invito.call(this, id), avviso = () => { const x = this.scelta === id && this.sassiPrevisti(id); return x ? this.tFondamenta(this.prendeTutti(id) || this.indicato() !== x.chi[0] ? 'avvisoTutti' : 'avviso', { chi: this.nome(x.chi[0]), costa: Math.round(x.costa * 10) / 10 }) : ''; };
  return Object.assign(() => {
    const detto = avviso();
    if (!detto) return solito();
    const breve = solito.breve?.() || solito().split('\n')[0];
    return detto + (this.stanza.formato.messaggio.righe > 2 ? ' ' : '\n') + breve;   // dove è stretto va a capo da solo: che cosa fa la mossa si legge sulla sua scheda
  }, { ...solito, breve: () => { const detto = avviso(); return detto ? `${detto} ${solito.breve?.() || ''}`.trim() : solito.breve?.(); } });
}; })(Partita.prototype.invito);

if (typeof EVENTI !== 'undefined') Object.assign(EVENTI, { posaSoffitto: 'soffio' });

// --- Chi comanda si presenta ------------------------------------------------------
// Prima del Puntellatore e della Cariatide, la prima volta: dicono loro che cosa non si deve fare, e che cosa succede quando posano. Poi il piano comincia
Object.assign(Partita.prototype, {
  daPresentareSotto() {
    const { stato: s } = this;
    if (!s || s.regione !== 'fondamenta' || s.tomba || s.vena || s.ondata || s.stampede) return null;
    return Object.keys(ASPETTO.ingressiFondamenta).find(tipo => s.nemici.some(n => n.tipo === tipo) && !this.scene.includes(ASPETTO.ingressiFondamenta[tipo].segna)) || null;
  },
  async presentaSotto(tipo) {
    const { segna, voci, sagoma } = ASPETTO.ingressiFondamenta[tipo], nome = () => this.nomeCapo(tipo);
    if (!await this.scenaIn('fondamenta', this.stato.piano, { voci, chiave: 'grafica.fondamenta.ingressi.' + tipo, titolo: nome, nomi: { capo: nome }, sagoma }, this.stato.eroi)) return;
    this.scene.push(segna);
    this.salva();
    this.piano();
  },
});
(daRaccontare => { Partita.prototype.daRaccontare = function (luogo) {
  const tipo = luogo === 'portinaio' && this.daPresentareSotto();   // è la domanda che si fa prima di ogni piano
  if (!tipo) return daRaccontare.call(this, luogo);
  this.presentaSotto(tipo);
  return true;
}; })(Partita.prototype.daRaccontare);
