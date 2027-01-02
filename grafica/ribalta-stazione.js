/* LA STAZIONE: ciò che si vede della prima area di Ribalta. Il tabellone in campo con la reazione annunciata, il treno che passa su chi la perde, le valigie che si aprono, e la scena in cui un capo dice la sua regola.
   Le regole sono in REGOLE ("coincidenza" e "chiusa"): qui si leggono da R.regolaAttiva e dagli eventi. Misure e colori sono in ASPETTO.stazione, le parole in grafica.stazione. Il treno (disegnaTreno) è in trionfi-alti.js, perché passa anche alla fine. */

// Il cartellone a palette, appeso al soffitto in punti della stanza. Una parola nuova arriva girando una lettera alla volta, da sinistra a destra
class Tabellone extends Mattoni {
  constructor(stanza) {
    super(stanza, PIANI.sopraLuci + 1);       // è acceso: il buio della stanza non lo copre
    this.stanza = stanza;
    this.zona = stanza.add.zone(0, 0, 10, 10).setOrigin(0).setDepth(PIANI.pannello + 4).setInteractive({ useHandCursor: true }).on('pointerup', () => stanza.partita?.pannello.spiega('coincidenza'));
    this.zona.input.enabled = false;
    this.parola = '';                         // le lettere che si vedono mentre gira
    this.giri = 0;
    stanza.events.on('update', () => { const { regia, partita } = stanza, si = !regia.muto && !regia.cinema && !!partita?.pannello.fondo.visible; if (this.fondo.visible !== si) { this.fondo.setVisible(si); this.pezzi.setVisible(si); } });   // durante una ulti o una scena non c'è
  }
  // La testata c'è quando ha qualcosa da dire, o quando il capo è solo. Con altri nemici in campo il tabellone si accorcia, e sta sopra ai loro nomi
  get testata() { const { orario, stato } = this.stanza.partita, [l, a] = [this.stanza.formato.largo, this.stanza.formato.alto]; return !!orario?.suLui || a > l || R.vivi(stato.nemici).length < 2; }
  get misure() { const { cella: [l, a], lettere } = ASPETTO.stazione; return { l: lettere * l + 8, a: a * 2 + (this.testata ? 36 : 23) }; }
  // Mai sotto alle targhe in alto a sinistra, né sotto al foglio della legenda: in orizzontale gli sta di fianco, in verticale scende
  get posto() {
    const { posto } = ASPETTO.stazione, { stanza } = this, F = stanza.formato, largo = F.largo > F.alto, [x, y] = posto[largo ? 'orizzontale' : 'verticale'], q = stanza.partita?.pannello, legenda = !largo && !F.legenda.inBasso && q?.legenda.riquadro;
    return [x, largo ? y : Math.max(y, F.inquadra[1] + 4 + Math.max(F.favore[1] + (q?.inVista().length || 0) * PASSO_ETICHETTE, legenda ? legenda[1] + legenda[3] : 0))];
  }
  // In punti dello schermo, come gli altri riquadri da cui le intenzioni si scansano
  get riquadro() { if (!this.zona.input.enabled) return null; const [x, y] = this.posto, { l, a } = this.misure, [ix, iy] = this.stanza.formato.inquadra; return [x - ix, y - iy, l, a]; }
  // o: com'è la coincidenza adesso (partita.orario). premio: la mossa che si sta scegliendo la prende
  mostra(o, premio) {
    const C = ASPETTO.stazione.colori, K = ASPETTO.colori, p = this.stanza.partita, [x, y] = this.posto, { l, a } = this.misure, { cella: [cl, ca], lettere } = ASPETTO.stazione, g = this.fondo;
    this.pulisci();
    this.zona.setPosition(x, y).setSize(l, a).input.enabled = true;
    const s = (chiave, valori) => p.t('grafica.stazione.' + chiave, valori), nome = (o.reazione ? p.t(`gilda.reazioni.${o.reazione}.nome`) : s('soppresso')).toUpperCase(), luce = K[premio ? 'oro' : o.fatta ? 'bene' : 'testo'];
    const elementi = (id, X, Y, passo, alpha) => { for (const e of id ? D.elementi.reazioni[id].tra : []) { this.icona(X, Y, ASPETTO.stati.nemici['traccia' + e[0].toUpperCase() + e.slice(1)].icona).setAlpha(alpha); X += passo; } };
    // Le catene, la cassa e il suo bordo
    for (const X of [x + 14, x + l - 17]) for (let Y = y - 4; Y > this.stanza.regia.vista.y; Y -= 6) { g.fillStyle(C.orlo); g.fillRect(X, Y - 3, 3, 6); g.fillStyle(C.catena); g.fillRect(X + 1, Y - 2, 1, 4); }
    g.fillStyle(C.orlo); g.fillRect(x - 2, y - 2, l + 4, a + 4);
    g.fillStyle(premio && p.pannello.pulsa ? K.oro : o.fatta ? K.bene : C.filo); g.fillRect(x - 1, y - 1, l + 2, a + 2);
    g.fillStyle(C.cassa); g.fillRect(x, y, l, a);
    // Dalla seconda barra di vita la reazione deve toccare lui: lo dice la testata, in rosso
    if (this.testata) this.testo(x + 5, y + 3, s(o.suLui ? 'suLui' : 'partenze'), o.suLui && !o.fatta ? K.male : K.testo);
    // I due elementi, e com'è messa. Sotto, il nome sulle palette
    const su = y + (this.testata ? 16 : 3), giu = su + ca + 2, parola = (this.giri ? this.parola : nome).padEnd(lettere).slice(0, lettere);   // chi riprende una partita lo trova già fermo
    for (let i = 0; i < 2; i++) this.paletta(x + 5 + i * 16, su, 15, ca - 1);
    elementi(o.reazione, x + 6, su + 1, 16, o.fatta ? 0.5 : 1);
    const come = o.fatta ? ['presa', K.bene] : premio ? ['conQuesta', K.oro] : !o.fino ? ['inArrivo', C.spenta] : !o.reazione ? null : [o.turni === 1 ? 'ultimo' : 'turni', o.turni < 2 ? K.male : K.testo];
    if (come) this.testo(x + 40, su + 3, s(come[0], { numero: o.turni }), come[1]);
    for (let i = 0; i < lettere; i++) {
      const X = x + 4 + i * cl, t = parola[i];
      this.paletta(X, giu, cl - (i < lettere - 1 ? 0 : 1), ca);
      if (t !== ' ') this.testo(X + Math.floor((cl + 1 - this.larga(t)) / 2), giu + 3, t, !o.reazione ? C.spenta : o.fatta || premio ? luce : C.lettera);
    }
    g.fillStyle(C.piega); g.fillRect(x + 4, giu + ca / 2, l - 8, 1); for (let i = 1; i < lettere; i++) g.fillRect(x + 3 + i * cl, giu, 1, ca);
    // Quella del round dopo, più spenta
    const sotto = giu + ca + 2;
    this.testo(x + 5, sotto + 1, s('poi'), C.spenta);
    if (o.dopo) elementi(o.dopo, x + 40, sotto - 1, 15, 0.65); else this.testo(x + 40, sotto + 1, '−', C.spenta);
  }
  paletta(x, y, l, a) { const C = ASPETTO.stazione.colori; this.fondo.fillStyle(C.orlo); this.fondo.fillRect(x - 1, y - 1, l + 2, a + 2); this.fondo.fillStyle(C.cella); this.fondo.fillRect(x, y, l, a); }
  // Le palette girano finché non esce la parola nuova
  async gira(parola, ridisegna) {
    const { gira: [ogni, quanti], lettere } = ASPETTO.stazione, a = 'ABCDEFGHILMNOPRSTUVZ', giro = ++this.giri;
    if (!this.stanza.fermi.matches) for (let k = 0; k < quanti + lettere / 2; k++) {
      this.parola = [...parola.padEnd(lettere)].map((t, i) => (k > quanti / 2 + i / 2 ? t : k * 2 < i ? this.parola[i] || ' ' : a[(k * 7 + i * 5) % a.length])).join('');
      ridisegna();
      await this.stanza.pausa(ogni);
      if (giro !== this.giri) return;
    }
    this.parola = parola;
    this.giri = 0;
    ridisegna();
  }
  via() { this.pulisci(); this.zona.input.enabled = false; this.giri = 0; }
}

// Passa dietro a tutti, sul binario, e il vento arriva addosso a chi è sul marciapiede. Torna quando il muso ha superato i bersagli
async function passaTreno(S, bersagli, vagoni = 2) {
  const G = S.regia, { passa, vagone, binario: [su, giu] } = ASPETTO.stazione, v = G.vista, lungo = (vagoni + 1) * (vagone + 6), verso = -1, strada = v.l + lungo + 40, ms = passa * (1 + vagoni * 0.16);
  S.luci.lampo(v.destra - 10, giu - 30, ASPETTO.luci.ulti, 'calda', 900);
  S.scossa(G.fermi ? 0 : 10);
  if (G.fermi) { G.metti('dietro', 900, g => disegnaTreno(g, v.x + 30, verso, vagoni, 0)); return G.pausa(400); }
  G.metti('dietro', ms, (g, k, t) => disegnaTreno(g, v.destra + 20 - strada * k, verso, vagoni, t));
  const righe = Array.from({ length: 26 }, () => ({ y: caso(su - 20, v.sotto - 20), l: caso(40, 130), dopo: caso(0, 0.7), c: [0xffffff, 0xc4c6da, 0x8a90a8][Math.floor(caso(0, 3))] }));
  G.metti('davanti', ms, (g, k) => { for (const r of righe) { const q = (k - r.dopo) / 0.3; if (q > 0 && q < 1) { g.fillStyle(r.c); g.fillRect(Math.round(v.destra - (v.l + r.l) * q), Math.round(r.y), Math.round(r.l), 1); } } });
  for (const [i, b] of bersagli.entries()) G.pausa(ms * 0.3 + i * 40).then(() => { if (b.vivo && !S.fermi.matches) b.scarto = -b.verso * 12; G.polvere(b.x, b.y + 2, 30, [0x3a3f58, 0x8a90a8], { quanti: 6 }); });
  for (const x of [200, 480]) S.luci.lampo(x, su + 30, ASPETTO.luci.colpoForte, 'calda', ms * 0.7);
  await G.pausa(ms * 0.34);
  S.scossa(8);
}

Object.assign(MOSSE, {
  // Alza la paletta verde, e il treno parte. Anche se non doveva
  async partenza({ G, S, chi, bersagli }) {
    chi.anima(chi.a.animazioni.alza ? 'alza' : 'attacco');
    await G.pausa(330);
    Effetti.fai('fischietto');
    S.luci.lampo(chi.x, chi.petto.y - 30, ASPETTO.luci.colpo, 'verde', 400);
    await G.pausa(260);
    Effetti.fai('treno');
    await passaTreno(S, bersagli, 1);
  },
  async fischio(tavola) {
    const { G, chi } = tavola;
    if (!chi.a.animazioni.chiama) return MODI.boato(tavola);
    chi.anima('chiama');
    await G.pausa(250);
    Effetti.fai('fischietto');
    const x = chi.x + chi.verso * 26, y = chi.petto.y - 26;
    tavola.S.scossa(4);
    for (let i = 0; i < 4; i++) G.metti('davanti', 460, (g, k) => Forme.anello(g, x + chi.verso * 220 * k, y + 60 * k, 10 + 70 * k, 4, i % 2 ? 0x9fd8ff : 0xffffff), i * 80);
    for (const b of tavola.bersagli) G.onda(b.x, b.y, 46, [0xffffff, 0x9fd8ff], { dopo: 260, dura: 360 });
    await G.pausa(380);
  },
});

Object.assign(Partita.prototype, {
  // --- La coincidenza, durante lo scontro -------------------------------------
  // { id, reazione, dopo, fatta, suLui, turni, fino }, com'è adesso. turni: quanti ne restano alla squadra in questo round, non quanti ne ha fatti. Mentre si anima resta quella di prima, e la portano avanti gli eventi
  vistaOrario() {
    const { stato } = this, n = stato.tabellone && stato.nemici.find(x => x.pv > 0 && D.nemici[x.tipo].regola?.id === 'coincidenza'), r = n && R.regolaAttiva(stato, n);
    if (!r) return null;
    const { fino } = stato.tabellone, turni = this.turni.filter(t => stato.eroi.some(e => e.id === t.id) && stato.tempo + t.tra <= fino + 1e-6).length;
    return { id: n.id, reazione: r.reazione, dopo: r.dopo, fatta: r.fatta, suLui: r.suLui, turni, fino };
  },
  tStazione(chiave, valori) { return this.t('grafica.stazione.' + chiave, valori); },
  // Le parole di una reazione: come si chiama e quali elementi la fanno
  valoriOrario({ reazione, id } = this.orario) {
    const [uno, due] = D.elementi.reazioni[reazione]?.tra.map(e => this.t('gilda.elementi.' + e)) || [];
    return { uno, due, reazione: reazione && this.t(`gilda.reazioni.${reazione}.nome`), chi: this.nome(id) };
  },
  // La mossa che si sta scegliendo fa la reazione annunciata, sul nemico indicato
  prendeCoincidenza() {
    const { stato, mostrata: id } = this, ids = id ? this.bersagli() : [];
    if (!ids.length || !this.orario || this.orario.fatta) return false;
    const tutti = this.prendeTutti(id) || !['nemico', undefined].includes(D.ulti[id]?.bersaglio), uno = this.indicato(ids, id), presa = su => R.premioPrevisto(stato, id, su).some(x => x.id === this.orario.id);
    return tutti ? presa(R.vivi(stato.nemici)) : presa(stato.nemici.filter(n => n.id === uno));
  },
  // Chiamato a ogni disegno del pannello
  appendeTabellone() {
    const { stanza, orario } = this, c = this.cartellone ??= new Tabellone(stanza);
    if (!orario || !(this.vista.get(orario.id)?.pv > 0)) return c.via();
    c.mostra(orario, this.prendeCoincidenza());
  },
  ev_tabellone(ev) {
    const { stato } = this, o = this.orario = { ...this.orario, ...ev, fatta: false, fino: stato.tabellone?.fino || 1, turni: this.orario?.turni || 0 }, v = this.valoriOrario(o);
    // I turni di questo round si contano dalla fila che arriva, appena le regole l'hanno scritta
    const fila = R.barraTurni(stato);
    o.turni = fila.filter(t => stato.eroi.some(e => e.id === t.id) && stato.tempo + t.tra <= o.fino + 1e-6).length;
    this.dico(() => this.tStazione(!ev.reazione ? 'nessuna' : ev.suLui ? 'annunciaLui' : 'annuncia', this.valoriOrario(o)));
    const [x, y] = this.cartellone.posto, { l, a } = this.cartellone.misure;
    this.stanza.luci.lampo(x + l / 2, y + a / 2, ASPETTO.luci.colpo, 'calda', 700);
    this.cartellone.gira((v.reazione || this.tStazione('soppresso')).toUpperCase(), () => this.appendeTabellone());
    return this.stanza.pausa(D.tempi.azione * 2);
  },
  ev_inCoincidenza(ev) {
    const { regia, luci } = this.stanza, [x, y] = this.cartellone.posto, { l, a } = this.cartellone.misure;
    this.orario = { ...this.orario, fatta: true };
    this.dico(() => this.tStazione('inCoincidenza', this.valoriOrario({ ...this.orario, reazione: ev.reazione })));
    luci.lampo(x + l / 2, y + a / 2, ASPETTO.luci.colpoForte, 'verde', 800);
    regia.sprizza(x + l / 2, y + a, { quanti: 18, colori: [0xffffff, 0x8fe08a, 0x4a9a70], forza: 130, dura: 620, sparsi: l / 2, suolo: y + a + 90 });
    return this.stanza.pausa(D.tempi.azione * 1.3);
  },
  // Nessuno l'ha presa: il treno non ferma. I danni arrivano subito dopo, da soli
  async ev_treno(ev) {
    const errori = this.vista.get(ev.id)?.errori || 1;
    this.dico(() => this.tStazione('treno'));
    await this.stanza.rientrano();
    await passaTreno(this.stanza, ev.bersagli.map(id => this.attore(id)), Math.min(4, errori));   // ogni volta un vagone in più
  },

  // --- Le valigie --------------------------------------------------------------
  async ev_valigiaAperta(ev) {
    const b = this.attore(ev.id), u = this.vista.get(ev.id), { regia, luci } = this.stanza, apre = b.a.animazioni.apre;
    this.dico(() => this.tStazione('aperta', { chi: this.nome(ev.id) }));
    luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'calda', 500);
    this.pannello.numero(b, this.tStazione('apertaBreve'), ASPETTO.colori.oro, true, -24);
    if (apre && b.vivo) {
      b.anima('apre');
      await this.stanza.pausa(apre.quanti / apre.fps * 450);
    }
    regia.sprizza(b.x, b.petto.y, { quanti: 22, colori: [0xa03b4a, 0xe8dcbc, 0x5a80a8, 0xc8963a], forza: 190, dura: 760, misura: 5, suolo: b.y + 4 });   // colletti, calze, lettere
    this.stanza.scossa(3);
    if (apre) await this.stanza.pausa(apre.quanti / apre.fps * 550);
    if (b.vivo) b.diventa(inScena(u));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  },

  // --- La scena d'ingresso di un capo -----------------------------------------
  // La prima volta che lo si incontra dice la sua regola, in piena luce. Chi c'è e che cosa dice: ASPETTO.ingressi e grafica.ingressi. Restituisce true se la scena parte
  entraCapo() {
    const { stato } = this, chi = !stato.tempo && !stato.tomba && !stato.vena && !stato.ondata && stato.nemici.find(n => n.tipo in ASPETTO.ingressi && n.pv > 0 && !this.scene.includes('ingresso:' + n.tipo));
    if (!chi) return false;
    this.raccontaCapo(chi.tipo);
    return true;
  },
  async raccontaCapo(tipo) {
    const { voci, ...come } = ASPETTO.ingressi[tipo], nome = () => this.nomeCapo(tipo), { stato } = this;
    if (!await this.scenaIn(stato.regione, stato.piano, { voci, chiave: 'grafica.ingressi.' + tipo, titolo: nome, nomi: { capo: nome }, sagoma: { prima: 0, ...come, vero: tipo } }, stato.eroi)) return;
    this.scene.push('ingresso:' + tipo);
    this.salva();
    this.piano();
  },
});
