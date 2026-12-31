/* PAGINA DELLE QUEST: che cosa c'è da fare e che cosa si è già finito, divise in due parti. Che cosa sono e a che punto si è lo dice elenco-quest.js: qui si disegna e basta.
   L'elenco scorre; di quella scelta si legge tutto in un riquadro fermo, di lato in orizzontale e sotto in verticale. Se lì non ci sta, prima si stringe la testata e poi i passi già fatti diventano una riga sola: ciò che resta da fare si legge sempre.
   Si apre dal Menu del villaggio e dalla pausa di uno scontro. Misure in ASPETTO.quest.pagina. */
const PARTI_QUEST = ['attive', 'finite'];

Object.assign(Schermate.prototype, {
  // id: quella da far leggere subito. Senza, quella che si segue, o la prima
  apriQuest(dallaPausa = false, id = null) {
    const { partita: p } = this, tutte = Quest.tutte(p);
    Object.assign(this, { dallaPausa, questVista: tutte.some(q => q.id === id) ? id : null, questNuove: Quest.nuove(p, tutte) });   // i segni di novità restano finché non si chiude la pagina
    Quest.leggiTutte(p, tutte);
    this.vai('elencoQuest');
    if (this.corpo.tocchi.some(t => t.primo)) this.seguiScelta();
  },
  eq(chiave, valori) { return this.partita.t('grafica.elencoQuest.' + chiave, valori); },
  // Le due parti, ognuna con le sue nell'ordine in cui si leggono: prima la storia, e in ogni gruppo prima quelle che si possono fare adesso
  questInOrdine(tutte) {
    const peso = q => (q.gruppo === 'storia' ? 0 : 2) + (q.stato === 'ferma' ? 1 : 0), inFila = lista => lista.sort((a, b) => peso(a) - peso(b));
    return { attive: inFila(tutte.filter(q => q.stato !== 'finita')), finite: inFila(tutte.filter(q => q.stato === 'finita')) };
  },
  elencoQuest(f, p) {
    const C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, { parti: { stacco, alta } } = ASPETTO.scheda, M = ASPETTO.quest.pagina, cima = 37 + stacco + alta;
    const tutte = Quest.tutte(p), divise = this.questInOrdine(tutte), segue = Quest.seguita(p, tutte)?.id, dove = id => PARTI_QUEST.find(k => divise[k].some(q => q.id === id));
    if (!PARTI_QUEST.includes(this.parte)) {  // appena aperta
      if (!dove(this.questVista)) this.questVista = segue ?? [...divise.attive, ...divise.finite][0]?.id;
      this.parte = dove(this.questVista) || 'attive';
    }
    const voci = divise[this.parte], scelta = voci.find(q => q.id === this.questVista) || voci[0];
    this.questVista = scelta?.id ?? null;
    // Di lato il riquadro è alto quanto la pagina, e le due parti stanno sopra all'elenco
    const l = verticale ? F.largo : M.lato(F.largo), a = verticale ? M.sotto(F.alto) : F.alto - 37, posto = { x: F.largo - l, y: F.alto - a, l, a }, area = { x: 0, y: cima, l: verticale ? l : F.largo - l, a: F.alto - cima - (verticale ? a : 0) };
    this.pagina(this.eq('titolo'), () => {
      this.disegnaParti(PARTI_QUEST, { x: 8, y: 37 + stacco, l: area.l - 16, a: alta }, { nome: k => `${this.eq(k)} (${divise[k].length})`, icone: M.icone });
      this.cambiaTab = passo => this.apriParte(PARTI_QUEST.indexOf(this.parte) + passo);   // Q ed E, o le frecce di lato
      c.fondo.fillStyle(C.spento); c.fondo.fillRect(posto.x, posto.y, posto.l, posto.a);
      c.fondo.fillStyle(C.bordo); c.fondo.fillRect(posto.x, posto.y, verticale ? posto.l : 1, verticale ? 1 : posto.a);
      Object.assign(f, { x: 8, y: 10, largo: area.l - 16 });
      if (!voci.length) f.paragrafo(this.eq(this.parte === 'finite' ? 'nessunaFinita' : 'nessunaAttiva'));
      for (const gruppo of ['storia', 'secondarie']) {
        const sue = voci.filter(q => q.gruppo === gruppo);
        if (!sue.length) continue;
        this.sezione(f, this.eq(gruppo));
        for (const q of sue) this.rigaQuest(f, q, q.id === segue);
        f.y += 6;
      }
      if (scelta) this.dettaglioQuest(c, scelta, scelta.id === segue, { x: posto.x + 10, y: posto.y + 9, l: posto.l - 20, a: posto.a - 17 });
    }, this.dallaPausa ? 'pausa' : 'villaggio', area);
  },
  // Seguirla, o smettere se è già quella. Niente se adesso non c'è niente da fare
  segueQuest(q, segue) { return q.stato === 'attiva' ? () => { Quest.segui(this.partita, segue ? false : q.id); this.rifai(); } : null; },

  // --- L'elenco -----------------------------------------------------------------
  // Icona, nome e che cosa tocca adesso. Quella che si segue ha una riga d'oro a sinistra e lo dice, quelle nuove hanno il quadretto
  rigaQuest(f, q, segue) {
    const C = ASPETTO.colori, M = ASPETTO.quest.pagina, { x, y, largo: l } = f, finita = q.stato === 'finita', ferma = q.stato === 'ferma', alta = finita ? M.riga.finita : M.riga.attiva, vista = q.id === this.questVista, X = x + 28, fine = x + l - 8;
    f.scheda(x, y, l, alta, vista ? C.scelta : ferma || finita ? C.spento : C.scheda, vista ? C.bordoVivo : C.bordo, f.fondo, vista ? 2 : 1);
    if (segue) { f.fondo.fillStyle(C.oro); f.fondo.fillRect(x + 2, y + 2, 3, alta - 4); }
    f.icona(x + 9, y + Math.floor((alta - 13) / 2), ASPETTO.quest.icone[q.icona]).setAlpha(ferma ? 0.45 : 1);
    this.daLeggere(f, 'questVista', q.id, l, alta, this.segueQuest(q, segue));
    f.y += alta + M.tra;
    if (finita) { this.segnoPasso(f, fine - 9, y + Math.floor(alta / 2) - 4, 'fatto'); return f.testo(X, y + Math.floor((alta - 11) / 2), this.tronca(f, q.nome, fine - 17 - X), C.testo); }
    const nuova = this.questNuove?.includes(q.id), detto = segue ? this.eq('seguita') : '', orlo = fine - (nuova ? 8 : 0), conta = q.passi[q.adesso]?.conta, numeri = conta ? conta.join('/') : '';
    if (nuova) { f.fondo.fillStyle(C.oro); f.fondo.fillRect(fine - 4, y + 6, 5, 5); }
    if (detto) f.testo(orlo - f.larga(detto), y + 6, detto, C.oro);
    f.testo(X, y + 6, this.tronca(f, q.nome, orlo - X - (detto ? f.larga(detto) + 8 : 0)), ferma ? C.tenue : C.testo);
    if (numeri) f.testo(fine - f.larga(numeri), y + 21, numeri, C.oro);
    f.testo(X, y + 21, this.tronca(f, ferma ? this.eq('ferma') : q.passi[q.adesso].testo, fine - X - (numeri ? f.larga(numeri) + 8 : 0)), C.tenue);
  },
  // Una riga sola: ciò che non ci sta diventa puntini. Il resto si legge nel riquadro
  tronca(f, testo, l) {
    if (f.larga(testo) <= l) return testo;
    const parole = testo.split(' ');
    while (parole.length > 1 && f.larga(parole.join(' ') + '...') > l) parole.pop();
    return this.accorcia(f, parole.join(' ').replace(/[,.:;]$/, ''), l - f.larga('...')) + '...';
  },
  // Il segno davanti a un passo, largo 9: la spunta, il quadretto pieno di quello che tocca adesso, quello vuoto degli altri
  segnoPasso(f, x, y, come) {
    const C = ASPETTO.colori, g = f.fondo;
    if (come === 'fatto') { g.fillStyle(C.bene); return [[0, 4], [1, 5], [2, 6], [3, 7], [4, 6], [5, 5], [6, 4], [7, 3], [8, 2]].forEach(([dx, dy]) => g.fillRect(x + dx, y + dy - 1, 1, 3)); }
    g.fillStyle(come === 'adesso' ? C.oro : C.bordo); g.fillRect(x + 1, y + 1, 7, 7);
    if (come !== 'adesso') { g.fillStyle(C.spento); g.fillRect(x + 2, y + 2, 5, 5); }
  },

  // --- Quella scelta --------------------------------------------------------------
  dettaglioQuest(c, q, segue, { x, y, l, a }) {
    const fai = this.segueQuest(q, segue), { tasto } = ASPETTO.quest.pagina;
    let fondo = y + a;
    this.prendiUlti = fai;                    // Spazio o Invio
    if (fai) { fondo -= tasto; c.bottone(x, fondo, l, tasto, this.eq(segue ? 'smetti' : 'segui'), fai, { vivo: !segue, tasto: 'sblocca' }); fondo -= 12; }   // il nome del tasto sta a cavallo del bordo
    const alti = pezzi => pezzi.reduce((t, r) => t + r.a, 0), modi = [0, 1, 2].map(stretto => () => this.pezziQuest(c, q, segue, { x, l }, stretto));
    let pezzi;
    for (const modo of modi) if (alti(pezzi = modo()) <= fondo - y) break;
    for (const r of pezzi) { r.disegna(y); y += r.a; }
  },
  // Ciò che si legge, dall'alto: { a: quanto è alto, disegna(y) }. stretto: 1 con la testata piccola, 2 anche con i passi fatti in una riga sola
  pezziQuest(c, q, segue, { x, l }, stretto) {
    const C = ASPETTO.colori, M = ASPETTO.quest.pagina, icona = ASPETTO.quest.icone[q.icona], pezzi = [];
    const scritto = (testo, colore, dopo = 6, rientro = 0) => { const righe = c.aCapo(testo, l - rientro); pezzi.push({ a: righe.length * 14 + dopo, disegna: y => righe.forEach((r, i) => c.testo(x + rientro, y + i * 14, r, colore)) }); };
    // Il nome a colori e il testo di seguito, a capo sotto
    const voce = (segno, nome, testo, colore) => pezzi.push({ a: c.aCapo(`${nome}: ${testo}`, l - 18).length * 14 + 5, disegna: y => { Object.assign(c, { x, y, largo: l }); this.rigaBestia(c, segno, nome + ': ', testo, colore); } });
    const [stato, tinta] = q.stato === 'finita' ? [this.eq('completa'), C.bene] : q.stato === 'ferma' ? [this.eq('ferma'), C.calore] : segue ? [this.eq('seguita'), C.oro] : ['', C.testo], gruppo = this.eq('gruppi.' + q.gruppo);
    if (!stretto) {
      const nome = c.aCapo(q.nome, l - 44), a = Math.max(34, nome.length * 14 + 17);
      pezzi.push({ a: a + 8, disegna: y => {
        c.scheda(x, y, 34, 34, C.fondo, segue ? C.oro : C.bordo); c.icona(x + 4, y + 4, icona, 2);
        nome.forEach((r, i) => c.testo(x + 44, y + 4 + i * 14, r, C.oro));
        c.testo(x + 44, y + 4 + nome.length * 14, gruppo, C.tenue); c.testo(x + l - c.larga(stato), y + 4 + nome.length * 14, stato, tinta);
      } });
    } else {
      const nome = c.aCapo(q.nome, l - 20 - c.larga(stato) - 8);
      pezzi.push({ a: nome.length * 14 + 4, disegna: y => { c.icona(x, y - 1, icona); nome.forEach((r, i) => c.testo(x + 19, y + i * 14, r, C.oro)); c.testo(x + l - c.larga(stato), y, stato, tinta); } });
    }
    scritto(q.testo, C.tenue, 8);
    if (!stretto) pezzi.push({ a: 20, disegna: y => { Object.assign(c, { x, y, largo: l }); this.sezione(c, this.eq('passi')); } });
    const fatti = q.passi.filter(s => s.fatto).length, raccolti = stretto > 1 && fatti > 1;
    if (raccolti) this.passoQuest(c, pezzi, { testo: this.eq('fatti', { numero: fatti }), fatto: true }, false, { x, l });
    q.passi.forEach((s, i) => { if (!raccolti || !s.fatto) this.passoQuest(c, pezzi, s, i === q.adesso, { x, l }); });
    if (q.altri) scritto(this.eq('altri'), C.tenue, 2, 18);
    pezzi.push({ a: 5, disegna: () => {} });
    if (q.attesa) scritto(q.attesa, C.calore);
    if (q.stato === 'attiva') voce(M.icone.dove, this.eq('dovAndare'), q.dove, C.oro);
    if (q.premio) voce(M.icone.premio, this.eq('premio'), q.premio, C.oro);
    return pezzi;
  },
  // Un passo: il segno, che cosa si fa e a che punto si è. Quello che tocca adesso sta su un fondo suo. Uno dato per fatto senza arrivare in fondo al conto non lo mostra
  passoQuest(c, pezzi, { testo, fatto, conta, chiuso }, adesso, { x, l }) {
    const C = ASPETTO.colori, numeri = conta && !chiuso && !(fatto && conta[0] < conta[1]) ? conta.join('/') : '', righe = c.aCapo(testo, l - 18 - (numeri ? c.larga(numeri) + 8 : 0)), sotto = chiuso ? c.aCapo(chiuso, l - 18) : [], barra = numeri && !fatto, bordo = adesso ? 3 : 0;
    const a = (righe.length + sotto.length) * 14 + (barra ? 8 : 0);
    pezzi.push({ a: a + bordo * 2 + 2, disegna: y => {
      if (adesso) { c.fondo.fillStyle(C.scelta); c.fondo.fillRect(x - 4, y, l + 8, a + bordo * 2 - 1); }
      const Y = y + bordo;
      this.segnoPasso(c, x + 1, Y + 1, fatto ? 'fatto' : adesso ? 'adesso' : 'altro');
      righe.forEach((r, i) => c.testo(x + 18, Y + i * 14, r, adesso ? C.testo : C.tenue));
      if (numeri) c.testo(x + l - c.larga(numeri), Y, numeri, fatto ? C.bene : adesso ? C.oro : C.tenue);
      sotto.forEach((r, i) => c.testo(x + 18, Y + (righe.length + i) * 14, r, C.calore));
      if (barra) c.barra(c.fondo, x + 19, Y + righe.length * 14 + 1, l - 20, 3, conta[0] / conta[1], adesso ? C.oro : C.bordo, C.fondo);
    } });
  },
});
