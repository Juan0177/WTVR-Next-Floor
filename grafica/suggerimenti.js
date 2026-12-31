/* SUGGERIMENTI: il tasto da premere accanto a ogni pulsante. Segue ciò che si sta usando: lettere della tastiera, o i tasti del controller con
   i nomi della sua marca e come li ha messi il giocatore. Con il dito non si vede niente.
   Le pagine non ci pensano: un pulsante può avere "tasto", che dice quale azione lo preme. Oppure [azione del controller, lettera], per chi cambia da una pagina all'altra. Il resto si ricava da dove sta ogni cosa. */
const ALTO_TASTO = 13;

const Suggerimenti = {
  // Azione del controller e tasto della tastiera di ogni "tasto" scritto su un pulsante. Chi manca non si vede: le frecce della torre, il più e il meno (dello skill tree e di una tomba) sono già disegnati sul pulsante
  PULSANTI: { annulla: ['annulla', 'Esc'], prima: ['prima', 'Q'], dopo: ['dopo', 'E'], meno: ['veloce'], piu: ['auto'], sotto: ['veloce'], sopra: ['auto'], entra: [null, 'conferma'], sblocca: [null, 'parla'], indossa: ['ulti', 'R'], massimo: ['legenda', 'X'], ripeti: ['ulti', 'R'], rinomina: [null, 'N'], sovrascrivi: [null, 'R'], elimina: [null, 'X'], menu: ['menu', 'annulla'], quest: ['legenda', 'Q'], mappa: ['spiega', 'M'] },

  // { segno } se è un disegno, { nome } se è una scritta. pad: un'azione; tasto: una lettera, o una voce di "tastiera" nei testi
  quale(pad, tasto) {
    const { partita } = Controller, T = TESTI[partita.lingua].grafica.controller;
    if (Controller.modo === 'tasti') return tasto && { nome: T.tastiera[tasto] || tasto };
    const n = pad && Tasti.tutti[pad];
    if (n === undefined || n === null) return null;
    const segno = ASPETTO.controller.segni[Tasti.marca]?.[n];
    return segno ? { segno } : { nome: T.corti[Tasti.marca][n] || Controller.nomeTasto(n) };
  },
  // Tutti quelli da disegnare adesso: { x, y, l, segno, nome, detto }
  elenco(m) {
    const { modo, partita: p } = Controller, F = p.stanza.formato, voci = [];
    if (!modo || Controller.ascolta) return voci;
    const metti = (che, x, y, detto) => {     // x: il centro
      if (!che) return;
      const l = che.segno ? 13 : Math.max(13, m.larga(che.nome) + 6);
      voci.push({ ...che, detto, l, x: Math.max(3, Math.min(F.largo - 3 - l, Math.round(x - l / 2))), y: Math.max(2, Math.min(F.alto - ALTO_TASTO - 2, Math.round(y))) });
    };
    // A cavallo del bordo di sopra; chi sta in cima allo schermo ce l'ha su quello di sotto
    const sopra = (che, { x, y, l, a }) => metti(che, x + l / 2, y < 12 ? y + a - 7 : y - 7);
    const [dove] = Controller.dove().split(' ');
    this[dove]?.({ p, F, m, metti, sopra });
    return voci;
  },

  scontro({ p, F, m, metti, sopra }) {
    const { pannello: q, stato } = p, pad = Controller.modo === 'pad', { mosse, ulti } = ASPETTO.controller.tastiera, lettera = i => ulti[i].toUpperCase();
    if (q.nota.aperta || !['azione', 'avanza'].includes(stato.fase)) return;
    const sotto = ([x, y, l, a]) => ({ x, y: F.cima ? y : 0, l, a: F.cima ? a : y + a });
    sopra(this.quale('buff', 'B'), sotto(q.postoBuff()));
    sopra(this.quale('menu', 'P'), sotto(q.postoPausa()));
    for (const t of q.TASTI) if (t.azione && t.x !== null) sopra(this.quale(t.azione, t.lettera), { x: t.x, y: F.tasti, l: t.l, a: 28 });
    const { legenda: g } = q, conNome = g.tasto.width > ASPETTO.legenda.tasto * 2;
    metti(this.quale('legenda', 'L'), g.tasto.x + g.tasto.width / (conNome ? 1 : 2), g.tasto.y + (conNome ? 0 : 18));   // nell'angolo, per non coprire la barra dei turni né il favore del pubblico
    for (const { azione, lettera, posto: [x, y, l] } of q.inVista()) if (azione) F.cima ? metti(this.quale(azione, lettera), x + 11, y + 18) : metti(this.quale(azione, lettera), x + l + 5, y + 5);   // sotto alla sua icona, o in fondo dove sotto comincia subito la legenda

    const mira = Controller.attivo && Controller.riquadro(), scelgo = Controller.mirabili().length, fuoco = mira && !scelgo && Controller.comando();
    const dentro = (che, c) => (c.a < 40 ? metti(che, c.x + c.l - 10, c.y + c.a - ALTO_TASTO - 1) : metti(che, c.x + c.l - (c.l < 86 ? 10 : 13), c.y + 20));   // nelle mosse il posto libero è a destra, tra il nome e i danni, più sull'orlo se accanto c'è il pulsante del turno in due e sono strette; in quelle basse in fondo, dopo i danni
    const inFondo = (che, c) => metti(che, c.x + c.l - 10, c.y + Math.floor((c.a - ALTO_TASTO) / 2));   // nelle ulti in fondo alla striscia, che gli lascia il posto
    const comandi = Controller.comandi();
    for (const c of comandi) {
      if (c.gruppo === 'cambio') metti(this.quale(pad && fuoco?.gruppo === 'cambio' ? 'conferma' : 'dopo', 'C'), c.x + c.l - 10, c.y + Math.floor((c.a - 50) / 2) + 1);   // accanto alle frecce
      else if (c.gruppo === 'mossa') { if (!pad) dentro(this.quale(null, mosse[c.i]), c); else if (!scelgo && fuoco && fuoco.gruppo === 'mossa' && fuoco.i === c.i) dentro(this.quale('conferma'), c); }
      else if (p.auto || R.bloccoUlti(stato, c.id)) continue;
      else if (!pad) inFondo(this.quale(null, lettera(c.i)), c);
      else if (fuoco && fuoco.gruppo === 'ulti' && fuoco.i === c.i) inFondo(this.quale('conferma'), c);
      else if (Controller.prossimaUlti(comandi).i === c.i) inFondo(this.quale('ulti'), c);
    }
    if (mira && scelgo) sopra(this.quale('conferma', 'conferma'), mira);

    const { zonaAnnulla: z } = q, annulla = z.input.enabled, che = (p.mioTurno || p.staMirando) && this.quale('spiega', 'I');
    if (annulla) metti(this.quale('annulla', 'annulla'), z.x + z.width / 2, z.y - 8);
    if (!che) return;
    // Spiega non ha un pulsante sullo schermo: sta in basso nella scena, accanto a quello che annulla
    const l = che.segno ? 13 : Math.max(13, m.larga(che.nome) + 6), detto = p.t('grafica.controller.aiuti.spiega'), posto = annulla ? z.width + 8 : 0;
    metti(che, F.largo > F.alto ? 9 + posto + l / 2 : F.largo - 8 - posto - m.larga(detto) - 10 - l / 2, F.scena - ALTO_TASTO - 6, detto);
  },
  pagina({ p, sopra, metti }) {
    const s = p.schermate, pad = Controller.modo === 'pad', { y, height } = s.taglio;
    if (s.spiegazione.aperta || s.campo) return;
    const scelto = Controller.attivo && Controller.scelta(), numeri = !pad && DURANTE_LA_RUN.includes(s.luogo) ? Controller.numerate() : [];
    const siVede = v => v.foglio === 'cornice' || (v.visibile && v.y >= y - 2 && v.y < y + height - 12);
    for (const v of Controller.voci()) {
      const { t } = v, mio = scelto && scelto.t === t, n = numeri.findIndex(x => x.t === t);
      if (!siVede(v) || (t.ferma && !mio)) continue;
      if (mio) { if (!t.ferma && !t.passo) sopra(this.quale('conferma'), v); if (this.parole(v)) metti(this.quale('spiega'), v.x + v.l - 18, Math.min(v.y + v.a, y + height) - 7); }
      else if (n >= 0) sopra(this.quale(null, String(n + 1)), v);
      else if (!pad && ((DURANTE_LA_RUN.includes(s.luogo) && t.bottone && t.vivo) || (t.voce !== undefined && t.voce === s.voce))) sopra(this.quale(null, 'conferma'), v);
      else if (t.tasto === 'annulla' && v.y < 12 && Controller.voci().some(w => w.t.tasto === 'prima' && Math.abs(w.x + w.l / 2 - v.x - v.l / 2) < 26)) metti(this.quale(...this.PULSANTI.annulla), v.x + v.l - 4, v.y + v.a - 7);   // nell'angolo: sotto al centro c'è il tasto della tab prima
      else if (t.tasto && t.angolo) metti(this.quale(...(this.PULSANTI[t.tasto] || t.tasto)), v.x + v.l - 8, v.y - 7);   // nell'angolo, per non coprire la scritta
      else if (t.tasto) sopra(this.quale(...(this.PULSANTI[t.tasto] || t.tasto)), v);
    }
  },
  parole(v) { return Controller.voci(true).some(w => w.intera && w.foglio === v.foglio && w.x >= v.x && w.x < v.x + v.l && w.y >= v.y && w.y < v.y + v.a); },
  borgo({ p, sopra, metti }) {
    const { borgo: b } = p;
    for (const t of b.comandi.tocchi) if (t.tasto) { const che = this.quale(...this.PULSANTI[t.tasto]); if (t.lato) metti(che, t.x + t.l + 5, t.y + Math.floor((t.a - ALTO_TASTO) / 2)); else sopra(che, t); }   // lato: a cavallo del bordo destro, dove non copre le scritte
    if (!b.indicato || b.bloccato) return;
    const { worldView: w, zoom, x, y } = b.cameras.main;
    metti(this.quale('conferma', 'parla'), x + (b.indicato.x - w.x) * zoom, y + (b.indicato.y - w.y) * zoom - ALTO_TASTO - 4);
  },
  dialogo({ p, m, metti }) {
    const { borgo: b } = p, { dialogo: d, riquadro: q } = b, { x, y, largo, righe } = b.misure.dialogo;
    if (b.nota.aperta || !d.finita) return;
    const scelte = d.scelte && d.pagina === d.pagine - 1 && q.tocchi.filter(t => !t.parola)[d.cursore], conferma = this.quale('conferma', scelte ? 'conferma' : 'parla');
    if (scelte) metti(conferma, scelte.x - 4, scelte.y + 7); else metti(conferma, x + largo - 26 - (conferma.segno ? 6 : m.larga(conferma.nome) / 2), y + righe * 15 + 26);
    if (!q.tocchi.some(t => t.parola)) return;
    const che = this.quale('spiega', 'I'), detto = p.t('grafica.controller.aiuti.spiega');
    metti(che, x + largo - 24 - m.larga(detto), y - 7, detto);
  },
  introduzione({ p, m, metti, sopra }) {
    const { introduzione: n } = p.stanza, b = n.battuta, che = this.quale('conferma', 'parla');
    for (const t of n.tocchi) if (t.tasto) sopra(this.quale(...this.PULSANTI[t.tasto]), t);
    if (b?.finita) metti(che, b.segno[0] - 10 - (che.segno ? 6 : m.larga(che.nome) / 2), b.segno[1] - 3);
  },
  epilogo({ p, sopra }) { for (const t of p.stanza.epilogo.tocchi) if (t.tasto) sopra(this.quale(...this.PULSANTI[t.tasto]), t); },
  guida({ p, m, metti, sopra }) {
    const { guida } = p.pannello, { segno, riquadro } = guida, che = this.quale('conferma', 'parla');
    if (riquadro && guida.tasti.length) guida.tocchi.forEach((t, i) => sopra(i === guida.scelto ? che : this.quale(null, t.tasto), t));   // sul pulsante acceso quello che conferma
    else if (riquadro) metti(che, segno[0] - 10 - (che.segno ? 6 : m.larga(che.nome) / 2), segno[1] - 5);
  },
  parata({ p, F, m, metti }) {
    const { parata: n } = p.stanza, che = this.quale('conferma', 'parla');
    if (n.auto || n.esito) return;
    metti(che, F.largo / 2 - n.sotto / 2 - 10 - (che.segno ? 6 : m.larga(che.nome) / 2), F.fascia.y + ASPETTO.parata.alta - 22);
  },
};
