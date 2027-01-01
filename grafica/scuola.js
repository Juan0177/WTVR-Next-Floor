/* SCUOLA: il piano terra della torre, con le lezioni, e la Guida, il foglio che spiega durante uno scontro e accende ciò di cui parla.
   Che cosa succede in una lezione lo dicono le REGOLE (DATI.scuola), i testi sono in testi-scuola.js. La Guida serve anche ai consigli (consigli.js).
   Una voce della Guida: { titolo, testo, ferma, mostra, coda, tasti, quiete }. ferma: si aspetta che chi gioca vada avanti, e intanto non si tocca altro. mostra: che cosa accendere, una parola o un elenco (vedi "riquadro"). coda: una riga in più, più spenta.
   tasti: pulsanti in fondo al foglio, { testo, tasto, azione(guida) }. Il primo è quello che manda avanti; con le frecce o la levetta si passa dall'uno all'altro, tasto è la lettera che lo preme subito. quiete: se non è quella di ASPETTO.scuola. */
class Guida extends Foglio {
  constructor(pannello) {
    super(pannello.scena, PIANI.pannello + 12);
    this.pannello = pannello;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.velo = pannello.zona(0, 0, 10, 10, t => this.tocco(t)).setDepth(PIANI.pannello + 14);   // finché c'è da leggere il resto non si tocca, tranne il Menu
    this.velo.input.enabled = false;
    this.consiglio = null;                    // una voce dei consigli: passa davanti a quella della lezione
    this.scelto = 0;                          // quale dei suoi pulsanti è acceso
    this.riquadro = null;                     // quanto spazio prende il foglio: le intenzioni dei nemici si scansano
    pannello.scena.input.keyboard?.on('keydown', e => {
      const { schermate } = this.pannello.partita;
      if (!this.attende || e.repeat || schermate.luogo) return;
      schermate.tasto = e;                    // lo stesso tasto non deve anche chiudere la pausa appena aperta, né scegliere una mossa
      const lettera = this.tasti.find(t => t.tasto === e.key.toUpperCase()), verso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (['Enter', ' ', 'z', 'Z', 'e', 'E'].includes(e.key)) this.avanti(); else if (lettera) this.premi(lettera); else if (verso) this.passa(verso); else if (e.key === 'Escape') this.pannello.partita.apriPausa();
    });
  }
  get lezione() {
    const { partita: p } = this.pannello, passo = p?.stato && R.passoLezione(p.stato);
    if (!passo || !['avanza', 'azione', 'parata'].includes(p.stato.fase)) return null;
    const { id, passo: i } = p.stato.scuola, comeNuovo = Object.create(p, { progressi: { value: R.nuoviProgressi() } }), t = (k, v) => p.t('grafica.scuola.' + k, v);
    // comeNuovo: in una lezione non valgono né nodi né livelli, e i numeri che si leggono sono quelli di chi comincia
    return { titolo: t('passo', { nome: t(`lezioni.${id}.nome`), passo: i + 1, passi: D.scuola.lezioni[id].passi.length }), testo: p.t(`grafica.scuola.lezioni.${id}.passi.${i}`, Glossario.valori(comeNuovo)), ferma: passo.leggi, mostra: passo.mostra,
             coda: passo.fai && p.mioTurno && R.intantoLibero(p.stato) ? t('intanto') : '' };
  }
  // Mentre una mossa si sta ancora vedendo le REGOLE sono già al passo dopo: fino alla fine si legge quello di prima
  get voce() {
    const { partita: p } = this.pannello, { lezione } = this;
    if (!lezione || p.passoVisto === p.stato.scuola.passo) this.letta = lezione;
    return this.consiglio || this.letta;
  }
  get attende() { return !!this.fine; }
  get tasti() { return this.voce?.tasti || []; }
  // Aspetta che chi gioca abbia letto. ferma() di Partita la interrompe
  aspetta() {
    this.pannello.totale.togli();             // starebbe sopra alle intenzioni dei nemici, di cui spesso si parla
    this.velo.input.enabled = true;
    this.scelto = 0;
    const letto = new Promise(fine => { this.fine = fine; this.da = performance.now(); });
    this.pannello.disegna();
    return letto;
  }
  avanti() {
    if (this.tasti.length) return this.premi(this.tasti[this.scelto]);
    if (!this.pronta) return;
    Effetti.fai('tocco', { storto: 0 });
    this.togli();
  }
  get pronta() { return this.attende && performance.now() - this.da >= (this.voce?.quiete ?? ASPETTO.scuola.quiete); }   // un doppio tocco scappato non salta quello dopo
  premi(tasto) {
    if (!this.pronta) return;
    Effetti.fai('tocco', { storto: 0 });
    tasto.azione(this);
  }
  passa(verso) {
    const nuovo = Math.max(0, Math.min(this.tasti.length - 1, this.scelto + verso));
    if (nuovo === this.scelto) return;
    this.scelto = nuovo;
    this.pannello.disegna();
  }
  togli() {
    const { fine } = this;
    Object.assign(this, { fine: null, consiglio: null });
    this.velo.input.enabled = false;
    fine?.();
  }
  tocco({ x, y }) {
    const { pannello: q } = this, [px, py, l, a] = q.postoPausa(), t = this.tocchi.find(t => x >= t.x && x < t.x + t.l && y >= t.y && y < t.y + t.a);
    if (t) return t.azione();
    if (x >= px && x < px + l && y >= py && y < py + a) return q.partita.apriPausa();
    if (!this.tasti.length) this.avanti();    // con i pulsanti si va avanti solo da lì
  }

  // --- Disegno: prima il foglio, che le intenzioni devono scansare, poi le cornici, quando si sa dove sta ogni cosa ---
  disegna() {
    this.ripulisci(0, 0, 10);
    this.riquadro = null;
    const v = this.voce, F = this.scena.formato, C = ASPETTO.colori, A = ASPETTO.scuola;
    this.velo.setSize(F.largo, F.alto);
    if (!v || (!v.ferma && !this.consiglio && this.pannello.daLeggere?.())) return;   // chi sta guardando un nemico legge di lui
    const [x, , spazio] = F.legenda.foglio, largo = F.legenda.inBasso ? F.largo - 8 : spazio, cima = (F.legenda.inBasso ? 107 : F.legenda.foglio[1]) + Math.max(0, this.pannello.inVista().length - 1) * PASSO_ETICHETTE;
    const righe = this.aCapo(v.testo, largo - A.bordo * 2), coda = v.coda ? this.aCapo(v.coda, largo - A.bordo * 2) : [], a = A.bordo * 2 + (1 + righe.length + coda.length) * A.riga + (v.tasti ? 32 : v.ferma ? 14 : 0);
    const y = F.legenda.inBasso && v.tasti && [v.mostra].flat().some(m => m.startsWith('intenzione')) ? F.scena - a - 3 : cima;   // in verticale lassù coprirebbe proprio l'intenzione di cui parla un consiglio
    this.scheda(x, y, largo, a, C.fondo, C.oro, this.fondo, 2);
    this.testo(x + A.bordo, y + A.bordo - 1, v.titolo, C.oro);
    righe.forEach((r, i) => this.testo(x + A.bordo, y + A.bordo + (i + 1) * A.riga, r, C.testo));
    coda.forEach((r, i) => this.testo(x + A.bordo, y + A.bordo + (righe.length + i + 1) * A.riga, r, C.tenue));
    this.riquadro = [x, y, largo, a];
    if (v.tasti) {                            // a destra, in fila
      const larghi = v.tasti.map(t => this.larga(t.testo) + 24), su = y + a - A.bordo - 24;
      let X = x + largo - A.bordo - larghi.reduce((t, l) => t + l + 6, -6);
      v.tasti.forEach((t, i) => { this.bottone(X, su, larghi[i], 24, t.testo, () => this.premi(t), { vivo: i === this.scelto, tasto: t.tasto }); X += larghi[i] + 6; });
      return;
    }
    if (!v.ferma) return;
    this.segno = [x + largo - 16, y + a - 11];   // il triangolino: si può andare avanti
    this.fondo.fillStyle(this.pannello.pulsa ? C.oro : C.bordoVivo);
    for (let i = 0; i < 4; i++) this.fondo.fillRect(this.segno[0] + i, this.segno[1] + i, 8 - i * 2, 1);
  }
  cornici() {
    const { voce: v } = this, { partita: p } = this.pannello;
    if (!v?.mostra || !this.riquadro || (p.occupato && !v.ferma)) return;
    this.fondo.fillStyle(this.pannello.pulsa ? ASPETTO.colori.oro : ASPETTO.colori.testo);
    for (const che of [v.mostra].flat()) {
      const r = this.posto(che);
      if (!r) continue;
      const F = this.scena.formato, x = Math.max(0, r[0] - 3), y = Math.max(0, r[1] - 3), l = Math.min(F.largo, r[0] + r[2] + 3) - x, a = Math.min(F.alto, r[1] + r[3] + 3) - y;
      this.fondo.fillRect(x, y, l, 2).fillRect(x, y + a - 2, l, 2).fillRect(x, y, 2, a).fillRect(x + l - 2, y, 2, a);
    }
  }
  /* Dove sta ciò che si accende: [x, y, largo, alto] sullo schermo, o niente se adesso non c'è.
     punti, intesa, turni, messaggio, mosse, favore, leggi, moneta, insieme, menu, cambio (il pulsante del turno in due); mossa:<id>, ulti:<id>, scheda:<chi>, eroe:<chi>; nemico:<posto>, intenzione:<posto>, stati:<posto>. Il posto conta da 0, nell'ordine in cui i nemici sono entrati */
  posto(che) {
    const { pannello: q } = this, { partita: p } = q, { stato: s } = p, F = this.scena.formato, P = q.comandi(), [tipo, id] = che.split(':');
    const max = R.puntiMassimi(s), maxIntesa = R.intesaMassima(s), scritta = (k, v) => q.larga(p.t(k, v));
    if (tipo === 'punti') return [P.punti[0] - 2, P.punti[1] - 3, scritta('ui.punti', { punti: p.punti, massimo: max }) + 5 + max * 14, 16];
    if (tipo === 'intesa') { const l = scritta('ui.intesa', { livello: p.intesa, massimo: maxIntesa }) + 5 + maxIntesa * 9; return q.insieme() && [P.intesa - l - 2, P.punti[1] - 3, l + 4, 16]; }
    if (tipo === 'turni') return [...F.turni, q.postoTurno(Math.min(p.turni.length, D.generali.azioniInBarra + 1)) - 3, ALTO_TURNO];
    if (tipo === 'messaggio') return [F.messaggio.x - 3, F.messaggio.y - 3, F.messaggio.largo, F.messaggio.righe * 14 + 4];
    if (tipo === 'menu') return q.postoPausa();
    if (tipo === 'cambio') return P.cambio;
    if (tipo === 'mosse') { const { posti, largo, alto } = P.skill, [x, y] = posti.at(-1); return [...posti[0], x + largo - posti[0][0], y + alto - posti[0][1]]; }
    if (tipo === 'mossa') { const i = q.mosse().indexOf(id); return i >= 0 && [...P.skill.posti[i], P.skill.largo, P.skill.alto]; }
    if (tipo === 'ulti') return q.listaUlti().find(u => u.id === id)?.posto;
    if (tipo === 'scheda') { const r = P.schede[s.eroi.findIndex(e => e.id === id)]; return r && [r[0], r[1], r[2], r[3] - POSTI.ulti]; }   // senza la striscia della ulti, che ha un posto suo
    if (['regola', 'favore', 'leggi', 'moneta', 'quote', 'apertura', 'insieme', 'corrente'].includes(tipo)) return q.etichette.find(e => e.id === tipo)?.posto;
    const u = tipo === 'eroe' ? s.eroi.find(e => e.id === id) : s.nemici[+id], attore = u?.pv > 0 && p.attore(u.id), [vx, iy] = F.inquadra, ix = vx + Math.round(this.scena.sguardo.x);   // sguardo: la stanza si sposta un po' verso chi agisce
    if (!attore) return null;
    if (['intenzione', 'stati'].includes(tipo)) { const r = (tipo === 'stati' ? q.postiStati : q.postiIntento).get(u.id); return r && [r[0] - ix, r[1] - iy, r[2], r[3]]; }
    const { x, y } = attore.casa, { fianco, piedi } = attore.a;
    return [x - ix - fianco - 4, y - iy - piedi[1] - 2, fianco * 2 + 8, piedi[1] + 6];
  }
}

// --- Durante lo scontro --------------------------------------------------
Object.assign(Partita.prototype, {
  // Una lezione: non si salva finché non è finita, e chi se ne va la lascia lì
  addestra(id) {
    const stato = R.iniziaLezione(this.progressi, id);
    if (!stato) return;
    if (this.stato?.scuola) { this.stato = stato; return this.piano(); }   // da una lezione all'altra si è già lì
    this.stato = stato;
    this.parti();
  },
  // I passi da leggere, uno dopo l'altro. Restituisce true se nel frattempo è cominciata un'altra partita
  async insegna() {
    const { stato, giro } = this, { guida } = this.pannello;
    while (R.passoLezione(stato)?.leggi && ['avanza', 'azione'].includes(stato.fase)) {
      await guida.aspetta();
      if (giro !== this.giro) return true;
      R.avantiLezione(stato);
      this.allinea();
    }
  },
  segnaLezione() {
    const { id } = this.stato.scuola;
    if (this.lezioni.includes(id)) return;
    this.lezioni.push(id);
    this.salva();
  },
});

// --- Davanti alla torre e alla fine ----------------------------------------
Object.assign(Schermate.prototype, {
  scuola(k, v) { return this.partita.t('grafica.scuola.' + k, v); },
  lezioniAperte() { return R.lezioni.filter(id => R.lezioneAperta(this.partita.progressi, id)); },
  // Quella che si comincia con il pulsante in basso: la scelta, o la prima ancora da fare
  lezione() {
    const aperte = this.lezioniAperte();
    return aperte.includes(this.lezioneScelta) ? this.lezioneScelta : aperte.find(id => !this.partita.lezioni.includes(id)) || aperte[0];
  },
  pianoTerra(f, p) {
    const C = ASPETTO.colori, aperte = this.lezioniAperte(), scelta = this.lezione();
    f.carta({ titolo: this.scuola('nome'), righe: [{ testo: this.scuola('regola'), piana: true }] });
    f.colonne(aperte.map(id => () => f.carta({ titolo: this.scuola(`lezioni.${id}.nome`), righe: [{ testo: this.scuola(`lezioni.${id}.cosa`), piana: true, colore: C.testo }], scelta: id === scelta, fatta: p.lezioni.includes(id), stato: p.lezioni.includes(id) ? this.scuola('fatta') : '',
      azione: () => { if (id === scelta) return p.addestra(id); this.lezioneScelta = id; this.rifai(); } })), 180);
    if (aperte.length < R.lezioni.length) f.paragrafo(this.scuola('altre'));
  },
  fineLezione(f, p) {
    const C = ASPETTO.colori, { id } = p.stato.scuola, aperte = this.lezioniAperte(), dopo = [...aperte.slice(aperte.indexOf(id) + 1), ...aperte].find(x => x !== id && !p.lezioni.includes(x));
    this.lezioneScelta = dopo || id;
    this.finestra(() => {
      f.titolo(this.scuola('finita'), C.oro);
      f.paragrafo(this.scuola(`lezioni.${id}.nome`) + '. ' + this.scuola(`lezioni.${id}.cosa`), C.testo, true);
      if (dopo) f.fila([{ testo: this.scuola('prossima', { nome: this.scuola(`lezioni.${dopo}.nome`) }), vivo: true, azione: () => p.addestra(dopo) }], 40);
      f.fila([{ testo: this.scuola('ripeti'), azione: () => p.addestra(id) }, { testo: this.scuola('torna'), vivo: !dopo, azione: () => p.esci() }], 40);
    });
  },
});
