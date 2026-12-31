/* SQUADRE SALVATE: la quarta parte della pagina della squadra. Un elenco per la storia, uno per la gilda e uno per la Stampede: chi viene e con quali ulti.
   Ogni casella ha già il suo pulsante, così una squadra va in campo con un tocco solo. Toccando il resto della casella la si legge nel riquadro fermo: le ulti di ognuno,
   perché non può andare in campo, e i pulsanti per cambiarle nome, sovrascriverla ed eliminarla. Quella di adesso è in cima finché non è salvata.
   Che cosa si salva e quando si può richiamare lo dicono le regole (p.salvate). I testi sono in grafica.squadra.salvate. */
Object.assign(Schermate.prototype, {
  sv(chiave, valori) { return this.sq('salvate.' + chiave, valori); },
  nomeSalvata(quale, { nome, numero }) { return nome || this.sv(quale === R.STAMPEDE ? 'nomeDue' : 'nome', { numero }); },   // quelle della Stampede sono due squadre
  // Una frase per motivo; le ulti bloccate stanno tutte nella stessa
  motiviSalvata(manca) {
    const ulti = manca.filter(m => m.tipo === 'ulti').map(m => this.partita.nomeMossa(m.ulti)).join(', ');
    return [...manca.filter(m => m.tipo !== 'ulti').map(({ tipo, chi, ...valori }) => this.sv('manca.' + tipo, { chi: chi && this.elencoNomi(chi, 'e'), ...valori })), ...(ulti ? [this.sv('manca.ulti', { ulti })] : [])];
  },

  parteSalvate(f, M, posto) {
    const { partita: p } = this, pr = p.progressi, quale = M.elenco, { regione } = M, lista = pr.salvate[quale], { massimo } = D.squadreSalvate, qui = R.salvataInCampo(pr, quale, p.squadraGilda, regione), pieno = lista.length >= massimo;
    const tinte = M.gruppi.length > 1 && quale === R.STAMPEDE ? M.gruppi.map(g => g.tinta) : [];
    const voci = lista.map((s, i) => ({ s, id: s.numero, nome: this.nomeSalvata(quale, s), manca: R.mancaSalvata(pr, quale, s, regione), dentro: i === qui, fai: () => this.richiama(quale, i, regione) }));
    const adesso = qui < 0 && { s: R.squadraAdesso(pr, quale, p.squadraGilda, regione), id: 'adesso', nome: this.sv('nuova'), manca: [], nuova: true, pieno, fai: () => this.salvaAdesso(quale, regione) }, tutte = [...(adesso ? [adesso] : []), ...voci];
    if (!tutte.some(v => v.id === this.salvataVista)) this.salvataVista = qui < 0 ? 'adesso' : lista[qui].numero;
    const vista = tutte.find(v => v.id === this.salvataVista), i = voci.indexOf(vista);
    if (this.daConfermare?.id !== vista.id) this.daConfermare = null;   // si guarda altro: la domanda non vale più
    for (const v of tutte) if (v.dentro || v.pieno || v.manca.length) v.fai = null;
    this.prendiUlti = vista.fai;               // Spazio o Invio
    const alta = 32 + vista.s.gruppi.length * ASPETTO.squadra.salvata.riga, misura = { ...ASPETTO.squadra.salvata, alta }, mostra = l => this.scaffale(f, l, v => this.casellaSalvata(f, v, v === vista, tinte, alta), misura);
    if (adesso) { this.sezione(f, this.sv('adesso')); mostra([adesso]); }
    this.sezione(f, this.sv('elenco'), `${lista.length}/${massimo}`);
    if (lista.length) mostra(voci); else f.paragrafo(this.sv('vuoto'));
    // Sovrascrivere serve solo se quella di adesso non è già salvata; tutti e due chiedono un secondo tocco
    this.tastiSalvate = i < 0 ? null : { n: campo => this.rinominaSalvata(quale, i, campo), ...(adesso && { r: () => this.chiedeSalvata(vista.id, 'sovrascrivi', () => { R.salvaSquadra(pr, quale, p.squadraGilda, i, regione); this.cambiata(); }) }),
      x: () => this.chiedeSalvata(vista.id, 'elimina', () => { R.eliminaSquadra(pr, quale, i); this.salvataVista = null; this.cambiata(); }) };
    this.dettaglioSalvata(this.cornice, vista, tinte, posto);
  },
  salvaAdesso(quale, regione) {
    const { partita: p } = this, { progressi: pr } = p;
    if (!R.salvaSquadra(pr, quale, p.squadraGilda, null, regione)) return Effetti.fai('no');
    this.salvataVista = pr.salvate[quale].at(-1).numero;
    this.cambiata();
  },
  richiama(quale, i, regione) {
    const { partita: p } = this, { progressi: pr } = p, gruppi = R.richiamaSquadra(pr, quale, i, regione);
    if (!gruppi) return Effetti.fai('no');
    if (quale === 'gilda') p.riserve = pr.gilda.filter(id => !gruppi[0].includes(id));
    this.salvataVista = pr.salvate[quale][i].numero;
    this.cambiata();
  },
  // Il primo tocco cambia la scritta del pulsante, il secondo lo fa
  chiedeSalvata(id, cosa, fai) {
    if (this.daConfermare?.id === id && this.daConfermare.cosa === cosa) { this.daConfermare = null; return fai(); }
    this.daConfermare = { id, cosa };
    this.rifai();
  },
  rinominaSalvata(quale, i, campo) {
    const { partita: p } = this, { salvate } = p.progressi, s = salvate[quale][i];
    this.scrivi(campo, s.nome, this.nomeSalvata(quale, { numero: s.numero }), nome => { R.nominaSquadra(p.progressi, quale, i, nome); p.salva(); this.rifai(); });
  },
  // Da tastiera: N cambia il nome, R sovrascrive, X elimina
  tastoSalvate(e) {
    if (!this.tastiSalvate || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const fai = this.tastiSalvate[e.key.toLowerCase()];
    if (!fai) return;
    this.tasto = e;
    e.preventDefault?.();                     // la lettera non deve finire nel campo che si apre
    Effetti.tocco(fai);
  },

  // Il nome e, sotto, chi c'è: una riga per squadra. A destra il pulsante, o perché non c'è
  casellaSalvata(f, { s, id, nome, manca, dentro, nuova, pieno, fai }, vista, tinte, alta) {
    const { partita: p } = this, C = ASPETTO.colori, { riga, tasto } = ASPETTO.squadra.salvata, { x, y, largo: l } = f, assenti = new Set(manca.filter(m => m.tipo === 'assenti').flatMap(m => m.chi));
    const detto = this.sv(nuova ? (pieno ? 'pieno' : 'salva') : dentro ? 'inCampo' : manca.length ? 'nonVa' : 'usa'), lb = f.larga(detto) + 20, X = x + l - 8 - lb, Y = y + alta - tasto - 7;
    f.scheda(x, y, l, alta, vista ? C.scelta : manca.length ? C.spento : C.scheda, vista ? C.bordoVivo : dentro ? C.bene : C.bordo, f.fondo, vista || dentro ? 2 : 1);
    // Il pulsante va prima della casella: dove si coprono vince lui
    if (fai) f.bottone(X, Y, lb, tasto, detto, fai, { vivo: vista, tasto: vista && 'sblocca' });
    else f.testo(x + l - 10 - f.larga(detto), Y + Math.floor(tasto / 2) - 5, detto, dentro ? C.bene : pieno ? C.tenue : C.male);
    this.daLeggere(f, 'salvataVista', id, l, alta, fai);
    f.testo(x + 9, y + 8, this.accorcia(f, nome, X - x - 17), nuova ? C.oro : manca.length ? C.tenue : C.testo);
    s.gruppi.forEach((ids, i) => {
      const da = y + 26 + i * riga;
      if (tinte[i]) { f.fondo.fillStyle(tinte[i]); f.fondo.fillRect(x + 4, da, 2, 20); }   // di quale squadra è la riga, come nei membri
      ids.forEach((e, n) => {
        f.fondo.fillStyle(assenti.has(e) ? C.bordo : f.colore({ tipo: e })); f.fondo.fillRect(x + 9 + n * 22, da, 20, 20);
        f.ritratto(x + 9 + n * 22, da, { tipo: e, lato: 'eroi' }).setAlpha(assenti.has(e) ? 0.45 : 1);
      });
    });
  },
  dettaglioSalvata(c, { s, nome, manca, nuova, pieno }, tinte, { x, y, l, a }) {
    const { partita: p } = this, C = ASPETTO.colori, { tasto } = ASPETTO.scheda.dettaglio, basso = l > a, tra = 10, t = this.tastiSalvate;
    let fondo = y + a, Y = y;
    if (nuova) { c.testo(x, Y + 1, nome, C.oro); Y += 20; } else {
      // Il nome in cima e gli altri due in fondo. Se il riquadro è basso stanno tutti in fondo, larghi secondo la scritta, e sopra resta posto per le ulti
      const chiesto = cosa => this.daConfermare?.cosa === cosa, detto = cosa => this.sv(chiesto(cosa) ? 'conferma' : cosa), cose = [t.r && 'sovrascrivi', 'elimina'].filter(Boolean), serve = cosa => Math.max(c.larga(this.sv(cosa)), c.larga(this.sv('conferma'))) + 18;
      const larghe = cose.map(cosa => (basso ? serve(cosa) : Math.floor((l - (cose.length - 1) * 6) / cose.length))), campo = basso ? { x, y: fondo - tasto, l: l - larghe.reduce((n, m) => n + m + 6, 0), a: tasto, fermo: true } : { x, y, l, a: 28, fermo: true }, rinomina = t.n;
      t.n = () => rinomina(campo);
      c.bottone(campo.x, campo.y, campo.l, campo.a, nome, t.n, { icona: 'matita', tasto: 'rinomina' });
      fondo -= tasto;
      cose.forEach((cosa, i) => c.bottone(x + l - larghe.slice(i).reduce((n, m) => n + m + 6, -6), fondo, larghe[i], tasto, detto(cosa), t[{ sovrascrivi: 'r', elimina: 'x' }[cosa]], { pericolo: chiesto(cosa), tasto: cosa }));
      fondo -= 10;                            // il nome del tasto sta a cavallo del bordo
      if (!basso) Y += 38;
    }
    const note = nuova ? [[this.sv(pieno ? 'pienoTesto' : 'testo', { numero: D.squadreSalvate.massimo }), pieno ? C.oro : C.tenue]] : this.motiviSalvata(manca).map(frase => [frase, C.male]);
    for (const [frase, colore] of note) for (const r of c.aCapo(frase, l)) { if (Y + 14 > fondo) break; c.testo(x, Y, r, colore); Y += 14; }
    if (note.length) Y += 6;
    // Le ulti: una riga per ognuno, John e Jane insieme. In due colonne se il riquadro è basso: con due squadre, una per squadra
    const chiuse = new Set(manca.filter(m => m.tipo === 'ulti').map(m => m.ulti)), gruppi = s.gruppi.map((ids, i) => [...(s.ulti && ['lui', 'lei'].every(e => ids.includes(e)) ? [{ ids: ['lui', 'lei'], u: s.ulti, i }] : []), ...ids.filter(e => s.proprie[e]).map(e => ({ ids: [e], u: s.proprie[e], i }))]);
    const fila = gruppi.flat(), meta = Math.ceil(fila.length / 2), colonne = !basso ? [fila] : gruppi.length > 1 ? gruppi : [fila.slice(0, meta), fila.slice(meta)], largo = basso ? Math.floor((l - tra) / 2) : l;
    // Con i ritratti se ci stanno, altrimenti con i nomi. Una ulti dal nome lungo va a capo
    const disponi = ritratti => colonne.map(q => q.map(({ ids, u, i }) => {
      const chi = this.accorcia(c, ids.map(e => p.nomeEroe(e)).join(', '), Math.floor(largo * 0.45)) + ':', da = (tinte[i] ? 5 : 0) + (ritratti ? ids.length * 22 + 4 : c.larga(chi) + 5), detti = c.aCapo(p.nomeMossa(u), largo - da).map(r => this.accorcia(c, r, largo - da));
      return { ids, u, i, chi, da, detti, alta: ritratti ? Math.max(22, detti.length * 13 + 2) : detti.length * 14 };
    })), alte = q => q.reduce((n, r) => n + r.alta, 0), conRitratti = disponi(true), ritratti = conRitratti.every(q => alte(q) <= fondo - Y);
    (ritratti ? conRitratti : disponi(false)).forEach((q, k) => {
      const X = x + k * (largo + tra);
      let v = Y;
      for (const [n, { ids, u, i, chi, da, detti, alta }] of q.entries()) {
        if (v + alta + (n < q.length - 1 ? 14 : 0) > fondo && v + alte(q.slice(n)) > fondo) { if (v + 14 <= fondo) c.testo(X, v, this.sq('altre', { numero: q.length - n }), C.tenue); break; }
        if (tinte[i]) { c.fondo.fillStyle(tinte[i]); c.fondo.fillRect(X, v, 2, alta - 2); }
        const dopo = X + (tinte[i] ? 5 : 0);
        if (ritratti) ids.forEach((e, m) => { c.fondo.fillStyle(c.colore({ tipo: e })); c.fondo.fillRect(dopo + m * 22, v, 20, 20); c.ritratto(dopo + m * 22, v, { tipo: e, lato: 'eroi' }); });
        else c.testo(dopo, v, chi, C.tenue);
        detti.forEach((r, m) => c.testo(X + da, v + (ritratti && detti.length < 2 ? 5 : 0) + m * 13, r, chiuse.has(u) ? C.male : C.testo));
        v += alta;
      }
    });
  },
});
