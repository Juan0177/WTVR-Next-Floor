/* SEGUI LA QUEST: nel villaggio, dove si deve andare. In alto a sinistra il riquadro con la quest seguita e che cosa fare adesso, nel mondo un punto esclamativo sopra a dove si va,
   e se è fuori dalla vista una freccia sul bordo. Se la meta è in un'altra mappa il segno sta sul passaggio che ci porta.
   Quale si segue e la sua meta le dice Quest.seguita (elenco-quest.js); le misure sono in ASPETTO.quest.segui. Qui non si salva niente. Aggiunto a Borgo, va caricato dopo becchino.js.
   La quest si rilegge solo quando può essere cambiata (leggiQuest): tornando da una pagina, alla fine di una scena, cambiando mappa. */
const siToccano = (p, q, tra = 0) => p.x < q.x + q.l + tra && q.x < p.x + p.l + tra && p.y < q.y + q.a + tra && q.y < p.y + p.a + tra;

Object.assign(Borgo.prototype, {
  creaSegui() {
    this.faro = this.add.graphics().setDepth(6002);        // nel mondo, ma resta quando si cambia mappa
    this.freccia = this.add.graphics().setDepth(9);        // sullo schermo, sotto ai comandi
    this.schermo.ignore(this.faro);
    this.cameras.main.ignore(this.freccia);
  },
  leggiQuest() {
    const { partita: p } = this, tutte = Quest.tutte(p), seguita = Quest.seguita(p, tutte);
    this.obiettivo = { mappa: this.mappa, seguita, nuove: Quest.nuove(p, tutte).length > 0, meta: seguita && this.versoLa(seguita.meta) };
  },
  alleQuest(id = null) { if (!this.bloccato && !this.dialogo) this.partita.schermate.apriQuest(false, id); },
  // Durante i dialoghi e le scene non si va da nessuna parte
  siSegue() { return !this.dialogo && !this.bloccato; },

  // --- Dove si va --------------------------------------------------------------
  // La meta nella mappa aperta: { caselle, persona }. Se è altrove, il passaggio per arrivarci: { caselle, passaggio }. null se ci si è già, o se non ci si arriva
  // da: un'altra mappa da cui guardare, per la pagina della mappa (luoghi.js)
  versoLa(meta, da = this.nome) {
    const coda = [{ nome: da, mappa: da === this.nome ? this.mappa : this.mappaOra(da) }], visti = new Set([da]);
    for (const { nome, mappa, primo } of coda) {
      const qui = this.metaIn(meta, nome, mappa);
      if (qui) return primo || (qui.caselle.length ? qui : null);
      for (const p of this.passaggi(nome, mappa)) if (!visti.has(p.passaggio)) {
        visti.add(p.passaggio);
        // Un passaggio ancora chiuso lo apre qualcuno: è da lì che si passa
        coda.push({ nome: p.passaggio, mappa: this.mappaOra(p.passaggio), primo: primo || (p.chiuso && this.metaIn({ chi: ASPETTO.quest.segui.apre[p.passaggio] }, nome, mappa)) || p });
      }
    }
    return null;
  },
  // Dove sta la meta in una mappa, null se non è lì. Chi non ha un punto preciso vuole solo quella mappa: nessuna casella
  // verso: un passaggio già aperto per una di quelle mappe. Tra una cosa da usare e una porta conta la prima
  metaIn({ torre, buco, chi, apri, tomba, indizio, luogo, verso }, nome, mappa) {
    const caselle = v => (v.length ? { caselle: v.map(({ x, y }) => [x, y]) } : null), azioni = come => caselle(mappa.azioni.filter(come));
    if (torre) return caselle(mappa.porte.filter(p => p.torre));
    if (buco) return caselle(mappa.porte.filter(p => p.buco)) || azioni(a => a.buco);   // le scale o, quando sono chiuse, il montacarichi
    if (chi) {
      const persona = nome === this.nome ? this.gente.find(g => g.id === chi && !g.compagno) : [...mappa.gente, ...this.gentePassante(nome)].find(g => g.id === chi);
      return persona ? { ...caselle([persona]), persona } : null;
    }
    if (apri) return azioni(a => a.apri === apri);
    if (tomba) return azioni(a => a.tomba === tomba);
    if (indizio) return azioni(a => a.indizio === indizio);
    if (verso) { const porta = v => verso.includes(v.verso) && (!v.se || this.partita.scene.includes(v.se)); return azioni(porta) || caselle(mappa.porte.filter(porta)); }
    return nome === luogo ? { caselle: [] } : null;
  },
  // Da dove si esce da una mappa: porte e cose da usare, quelle che portano nello stesso posto insieme. Tra due modi per lo stesso posto conta il più vicino a chi gioca
  passaggi(nome, mappa) {
    const { scene } = this.partita, gruppi = new Map();
    for (const [tipo, voci] of [['porta', mappa.porte], ['azione', mappa.azioni]]) for (const v of voci) if (v.verso) {
      const chiuso = !!v.se && !scene.includes(v.se), chiave = [tipo, v.verso, chiuso].join();
      if (!gruppi.has(chiave)) gruppi.set(chiave, { passaggio: v.verso, chiuso, caselle: [] });
      gruppi.get(chiave).caselle.push([v.x, v.y]);
    }
    const da = nome === this.nome && this.capo, lontano = g => (da ? Math.min(...g.caselle.map(([x, y]) => Math.abs(x - da.x) + Math.abs(y - da.y))) : 0);
    return [...gruppi.values()].sort((a, b) => a.chiuso - b.chiuso || lontano(a) - lontano(b));
  },
  // Il punto del mondo su cui poggia il segno: sopra alla testa di una persona, sopra a una cosa
  puntaDi({ caselle, persona }) {
    if (persona) return { x: persona.px, y: persona.py - 25 };
    const { x, y } = this.postoSu(this.mappa, caselle);
    return { x, y: y - 3 };
  },
  // In una mappa qualsiasi: il centro di quelle caselle e il bordo di sopra della più alta, contando ciò che sporge. Una porta no, è già in vista
  postoSu(mappa, caselle) {
    const xs = caselle.map(([x]) => x), y = Math.min(...caselle.map(([, y]) => y)), [[px, py]] = caselle, sopra = mappa.oggetti.some(o => SPORGE[o.tipo]?.[1] && caselle.some(([x, y]) => x >= o.x && x < o.x + o.l && y <= o.y && y > o.y - o.a) && !mappa.porte.some(p => p.x === px && p.y === py));
    return { x: (Math.min(...xs) + Math.max(...xs) + 1) * CASELLA / 2, y: (y - (sopra ? 1 : 0)) * CASELLA };
  },

  // --- Ciò che si vede ------------------------------------------------------------
  // Un punto esclamativo con il contorno scuro. x è il centro, y dove finisce
  esclama(g, x, y, k = 1) {
    const { nero } = ASPETTO.quest.segui, pezzi = [[-2, -15, 4, 7], [-1, -8, 2, 2], [-2, -4, 4, 3]];
    g.fillStyle(nero);
    for (const [X, Y, l, a] of pezzi) g.fillRect(x + (X - 1) * k, y + (Y - 1) * k, (l + 2) * k, (a + 2) * k);
    g.fillStyle(ASPETTO.colori.oro);
    for (const [X, Y, l, a] of pezzi) g.fillRect(x + X * k, y + Y * k, l * k, a * k);
  },
  // C'è una quest nuova o andata avanti: un quadretto d'oro nell'angolo, come sulle tab
  segnaNuove(x, y, l) { if (this.obiettivo.nuove) { this.comandi.fondo.fillStyle(ASPETTO.colori.oro); this.comandi.fondo.fillRect(x + l - 8, y + 4, 4, 4); } },
  // Senza una quest da seguire resta solo l'icona, come per la legenda dello scontro: apre l'elenco
  iconaQuest(x, y) {
    const c = this.comandi, C = ASPETTO.colori, lato = ASPETTO.quest.segui.icona;
    c.scheda(x, y, lato, lato, C.scheda, C.bordo);
    this.esclama(c.fondo, x + lato / 2, y + 22);
    this.segnaNuove(x, y, lato);
    c.tocchi.push({ x, y, l: lato, a: lato, azione: () => this.alleQuest(), bottone: true, tasto: 'quest', lato: true });
    return { x, y, l: lato, a: lato };
  },
  // Ciò che c'è scritto nel riquadro: il nome su una riga, che cosa fare al massimo su due, con il conto in fondo
  scritteQuest({ nome, passi, adesso }, largo) {
    const c = this.comandi, { righe: massime } = ASPETTO.quest.segui, { testo, conta } = passi[adesso], conto = conta ? conta.join('/') : '', parole = testo.split(' ');
    const prova = t => c.aCapo(conto ? `${t} ${conto}` : t, largo);
    let titolo = nome, righe = prova(testo);
    while (righe.length > massime && parole.length > 1) { parole.pop(); righe = prova(parole.join(' ').replace(/[,:;.]$/, '') + '…'); }
    while (c.larga(titolo) > largo - 18) titolo = titolo.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    return { titolo, righe, conto };
  },
  // Il riquadro sotto alle valute, o la sua icona. sotto: da dove può cominciare; tasti: dove cominciano i pulsanti in alto. Restituisce il posto che occupa, o null durante dialoghi e scene
  disegnaSegui(sotto, tasti) {
    const { seguita } = this.obiettivo;
    if (!this.siSegue()) return null;
    if (!seguita) return this.iconaQuest(4, sotto);
    const c = this.comandi, C = ASPETTO.colori, { titolo, righe, conto } = this.scritteQuest(seguita, ASPETTO.quest.segui.largo(this.formato.largo));
    const l = Math.max(18 + c.larga(titolo) + (this.obiettivo.nuove ? 8 : 0), ...righe.map(r => c.larga(r))) + 16, a = 25 + righe.length * 14, x = 4, y = x + l + 4 > tasti ? Math.max(42, sotto) : sotto;
    c.scheda(x, y, l, a, C.fondo, C.bordo);
    this.segnaNuove(x, y, l);
    c.icona(x + 7, y + 6, ASPETTO.quest.icone[seguita.icona]);
    c.testo(x + 26, y + 7, titolo, C.oro);
    righe.forEach((r, i) => {
      const Y = y + 23 + i * 14, conta = conto && i === righe.length - 1, prima = conta ? r.slice(0, -conto.length) : r;
      if (prima) c.testo(x + 8, Y, prima, C.testo);
      if (conta) c.testo(x + 8 + c.larga(prima), Y, conto, C.oro);
    });
    c.tocchi.push({ x, y, l, a, azione: () => this.alleQuest(seguita.id), tasto: 'quest', lato: true });
    return { x, y, l, a };
  },
  // Dove sta un cartello largo w, che di suo starebbe in mezzo: accanto al riquadro della quest, o sotto se non c'è posto. Mai sopra alla mappa nell'angolo
  accantoASegui(w, a, y, segui) {
    const { largo } = this.formato, x = Math.floor((largo - w) / 2), dopo = segui ? segui.x + segui.l + 14 : 0, mappina = this.postoMappina(), libero = (X, Y) => X + w + 4 <= largo && ![segui, mappina].some(q => q && siToccano({ x: X, y: Y, l: w, a }, q, 4));
    return libero(x, y) ? [x, y] : segui && libero(dopo, y) ? [dopo, y] : [x, Math.max(segui ? segui.y + segui.a + 6 : 0, siToccano({ x, y: 0, l: w, a: 1 }, { ...mappina, y: 0 }, 4) ? mappina.y + mappina.a + 6 : 0)];
  },
  // Dove la freccia non può stare. Croce e pulsante A contano solo se sono sopra alla mappa
  occupati(segui, ...altri) {
    const { croce: [cx, cy, b], a: [ax, ay, r], pannello } = this.misure, m = Math.floor(b / 2) + b;
    this.occupato = [segui, ...altri, ...(this.croceVisibile && !pannello ? [{ x: cx - m, y: cy - m, l: m * 2, a: m * 2 }, { x: ax - r, y: ay - r, l: r * 2, a: r * 2 }] : [])].filter(q => q?.l > 0 && q.a > 0);
  },
  // Se il segno ci sta, con la base in quel punto dello schermo, senza finire sotto a un riquadro. k: l'ingrandimento del mondo
  siVede(X, Y, k) {
    const [vx, vy, vl, va] = this.misure.vista, segno = { x: X - 4 * k, y: Y - 18 * k, l: 8 * k, a: 18 * k };
    return X >= vx + 6 && X <= vx + vl - 6 && segno.y >= vy && Y <= vy + va && !this.occupato.some(o => siToccano(segno, o));
  },
  // Dove va la freccia per un punto che non si vede: sul bordo della vista, il posto libero più vicino alla linea che ci porta
  postoFreccia({ x: X, y: Y }) {
    const [vx, vy, vl, va] = this.misure.vista, { margine: m, raggio: r } = ASPETTO.quest.segui, occupato = (x, y, q) => this.occupato.some(o => siToccano({ x: x - q, y: y - q, l: q * 2, a: q * 2 }, o));
    const mx = vx + vl / 2, my = vy + va / 2, dx = X - mx, dy = Y - my, k = Math.min(1, (vl / 2 - m) / Math.abs(dx || 1e-6), (va / 2 - m) / Math.abs(dy || 1e-6)), qui = { x: mx + dx * k, y: my + dy * k };
    let meglio = null, vicino = Infinity;
    const prova = (x, y) => { const d = Math.hypot(x - qui.x, y - qui.y); if (d < vicino && !occupato(x, y, r)) { vicino = d; meglio = { x, y }; } };
    for (let x = vx + m; x <= vx + vl - m; x += 4) { prova(x, vy + m); prova(x, vy + va - m); }
    for (let y = vy + m; y <= vy + va - m; y += 4) { prova(vx + m, y); prova(vx + vl - m, y); }
    return meglio && { ...meglio, verso: Math.round(Math.atan2(Y - meglio.y, X - meglio.x) / (Math.PI / 4)) };   // otto direzioni
  },
  // Piena, a quadretti grandi come i pixel del mondo: la punta e la coda, e tutto intorno il contorno
  disegnaFreccia(g, { x, y, verso }, avanti) {
    const { nero, quadretto: q } = ASPETTO.quest.segui, a = verso * Math.PI / 4, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), n = 6;
    const dentro = (i, j) => {
      if (c && s) { const u = i * c, v = j * s; return u <= 4 && v <= 4 && (u + v >= 2 && u >= -2 && v >= -2 || Math.abs(u - v) <= 1 && u + v >= -7); }
      const lungo = i * c + j * s, lato = Math.abs(j * c - i * s);
      return lungo >= 0 ? lato <= 5 - lungo : lungo >= -5 && lato <= 1;
    };
    const intorno = (i, j) => [-1, 0, 1].some(k => [-1, 0, 1].some(h => dentro(i + k, j + h)));
    x = Math.round(x + c * avanti); y = Math.round(y + s * avanti);
    for (const [colore, piena] of [[nero, intorno], [ASPETTO.colori.oro, dentro]]) {
      g.fillStyle(colore);
      for (let j = -n; j <= n; j++) for (let i = -n, da = null; i <= n + 1; i++) {   // le righe sono rettangoli soli
        const si = i <= n && piena(i, j);
        if (si && da === null) da = i;
        if (!si && da !== null) { g.fillRect(x + da * q - 1, y + j * q - 1, (i - da) * q, q); da = null; }
      }
    }
  },
  // A ogni fotogramma: il segno segue chi cammina, la freccia la vista. Si ridisegna solo ciò che si è mosso
  segnaMeta(ora) {
    if (this.siSegue() !== this.seguiva) { this.seguiva = this.siSegue(); this.disegnaComandi(); }
    const meta = this.siSegue() && this.obiettivo?.mappa === this.mappa && this.obiettivo.meta, su = Math.floor(ora / 400) % 2, p = meta && this.puntaDi(meta), cam = this.cameras.main, w = cam.worldView;
    const sx = p && cam.x + (p.x - w.x) * cam.zoom, sy = p && cam.y + (p.y - w.y) * cam.zoom, coperto = p && this.indicato && Math.abs(this.indicato.x - p.x) < 18 && Math.abs(this.indicato.y - p.y) < 26;   // lì c'è già il fumetto, o il triangolo
    // Sotto a un riquadro il segno scende quanto basta, se la meta resta vicina
    let giu = 0;
    if (p) while (giu <= ASPETTO.quest.segui.scende && !this.siVede(sx, sy + giu * cam.zoom, cam.zoom)) giu += 2;
    const vede = p && sy > cam.y && giu <= ASPETTO.quest.segui.scende, freccia = p && !vede && !coperto && this.postoFreccia({ x: sx, y: sy });
    const segno = vede && !coperto ? [p.x, p.y + giu - su] : null, chiave = [segno, freccia && [freccia.x, freccia.y, freccia.verso, su]].join('|');
    if (chiave === this.segnata) return;
    this.segnata = chiave;
    this.faro.clear(); this.freccia.clear();
    if (segno) this.esclama(this.faro, ...segno);
    if (freccia) this.disegnaFreccia(this.freccia, freccia, su * 2);
  },
});
