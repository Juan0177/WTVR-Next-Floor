/* SQUADRA: chi viene, che cosa fanno insieme e con quali ulti. Una pagina sola per la squadra della storia, quella della gilda, tutte e due dove ne servono due, e le due miste della Stampede.
   Quattro parti, come nella scheda di un personaggio: i membri con ruolo e statistiche, le combinazioni, le ulti di tutti, le squadre salvate (salvate.js). A sinistra (in alto in verticale) l'elenco, e in un riquadro fermo quello che si guarda: toccare serve a leggere, si cambia con il pulsante.
   Che cosa si può fare lo dice "formazione": { titolo, elenco, regione, gruppi: [{ nome, ids, posti, tinta, fissa }], fuori: { nome, ids }, noti, mossa(id), conChi(id), scambia(a, b), nota(id), posti, avviso, allarme, sotto(f), pr }. elenco: in quale elenco si salva. regione: dove si va, se la squadra è solo di lì. posti: perché si va in pochi, in cima ai membri. allarme: come avviso, ma in rosso e sempre in cima. pr: con che forza si combatte lì, se non è quella di sempre; si legge e basta.
   mossa(id): il pulsante di quel personaggio, { testo(nome), azione, spento, perche, nota }. nota: che cosa sapere prima di premerlo. conChi(id): al posto di chi può andare. Le combinazioni le trovano le regole (R.combinazioni), i testi sono in grafica.squadra e grafica.combinazioni. */
Object.assign(Schermate.prototype, {
  sq(chiave, valori) { return this.partita.t('grafica.squadra.' + chiave, valori); },

  // Dopo aver cambiato squadra o ulti le caselle non sono più dov'erano: il cursore del controller riparte da quella che si guarda
  cambiata() { Effetti.fai('buff'); this.partita.salva(); this.guardaDaCapo(); },
  guardaDaCapo() { Controller.fuoco = null; this.rifai(); this.seguiScelta(); },

  // --- Le squadre che si possono formare --------------------------------------
  // regione: dove si va. Una che vuole due squadre ha anche quella della gilda, e dove i posti sono contati si sceglie solo per lì
  diStoria(regione) {
    const { partita: p } = this, pr = p.progressi, squadra = R.squadra(pr, regione), protagonista = id => D.personaggi[id].ruolo === 'protagonista', fuori = pr.reclute.filter(id => !squadra.includes(id)), tutta = regione && R.conMete(regione) && R.conSede(pr) ? pr.gilda : [], gilda = tutta.length ? R.squadraGilda(pr, regione) : [], sede = tutta.filter(id => !gilda.includes(id));
    const fatto = azione => () => { azione(); this.cambiata(); };
    // Chi ha lo stesso ruolo di uno già in squadra può solo prendere il suo posto, anche se la squadra è piena
    const suoPosto = id => squadra.find(x => x !== id && !protagonista(x) && D.personaggi[x].ruolo === D.personaggi[id].ruolo);
    const perche = (id, x) => this.sq('stessoRuolo', { chi: p.nomeEroe(id), altro: p.nomeEroe(x) }) + (R.rivali([id, x]) ? ' ' + p.t('grafica.rivali.storia') : '');
    return {
      titolo: this.sq(gilda.length ? 'due' : 'titolo'), elenco: 'storia', regione, noti: [[...squadra, ...fuori], tutta],
      gruppi: [{ nome: gilda.length ? this.sede('storia') : this.sq('viene'), ids: squadra, posti: R.partyMassimo(pr, regione) }, ...(gilda.length ? [{ nome: this.sede('squadra'), ids: gilda, posti: R.postiGilda(pr, regione), tinta: ASPETTO.colori.essenza }] : [])],
      fuori: { nome: this.sq('casa'), ids: [...fuori, ...sede] },
      mossa: id => (tutta.includes(id) ? (sede.length ? { testo: chi => this.sq('scambia', { chi }), vivo: sede.includes(id), azione: () => this.cominciaScambio(id) } : { perche: this.sq('tuttaGilda', { posti: R.postiGilda(pr, regione) }) }) : protagonista(id) ? { perche: p.rapito ? p.t('rapimento.guida', { chi: p.rapito, guida: p.nomeEroe(id) }) : this.sq('sempre') } : squadra.includes(id) ? { testo: chi => this.sq('lascia', { chi }), azione: fatto(() => R.lasciaRecluta(pr, id, regione)) }
        : suoPosto(id) ? { testo: chi => this.sq('alPosto', { chi }), chi: suoPosto(id), vivo: true, nota: perche(id, suoPosto(id)), azione: fatto(() => R.scegliRecluta(pr, id, true, regione)) }
        : { testo: chi => this.sq('porta', { chi }), vivo: true, azione: R.squadraPiena(pr, regione) ? () => this.cominciaScambio(id) : fatto(() => R.scegliRecluta(pr, id, true, regione)) }),
      conChi: id => (sede.includes(id) ? gilda : gilda.includes(id) ? sede : squadra.filter(x => !protagonista(x))),
      scambia: (id, via) => { if (tutta.includes(id)) return gilda.includes(id) ? R.scambiaGilda(pr, id, via, regione) : R.scambiaGilda(pr, via, id, regione); R.lasciaRecluta(pr, via, regione); R.scegliRecluta(pr, id, true, regione); },
      nota: id => this.sq(gilda.includes(id) ? 'conChi' : 'piena'), posti: R.postiContati(pr, regione) ? this.sq('posti.' + regione, { posti: R.postiContati(pr, regione) }) : '',
    };
  },
  diGilda() {
    const { partita: p } = this, { gilda } = p.progressi, squadra = p.squadraGilda, fatto = azione => () => { azione(); this.cambiata(); }, posti = Math.min(R.postiGilda(p.progressi), gilda.length);
    const vengono = ids => { p.riserve = gilda.filter(id => !ids.includes(id)); };
    return {
      titolo: this.sede('squadra'), elenco: 'gilda', noti: [gilda], gruppi: [{ nome: this.sq('viene'), ids: squadra, posti }], fuori: { nome: this.sq('sede'), ids: p.nellaSede },
      mossa: id => (!squadra.includes(id) ? { testo: chi => this.sq('porta', { chi }), vivo: true, azione: squadra.length >= posti ? () => this.cominciaScambio(id) : fatto(() => vengono([...squadra, id])) }
        : squadra.length === 1 ? { perche: this.sede('almenoUno') } : { testo: chi => this.sq('lasciaSede', { chi }), azione: fatto(() => vengono(squadra.filter(x => x !== id))) }),
      conChi: () => squadra,
      scambia: (id, via) => vengono([...squadra.filter(x => x !== via), id]),
      nota: () => this.sq('piena'),
    };
  },
  // Le due della Stampede sono sempre piene: si può solo scambiare qualcuno. Da quando John e Jane hanno un turno in due stanno insieme nella prima, e non si spostano
  diStampede() {
    const { partita: p } = this, pr = p.progressi, squadre = R.squadreProposte(pr), ci = R.perStampede(pr), fuori = ci.filter(id => !squadre.flat().includes(id)), tinte = [ASPETTO.colori.oro, ASPETTO.colori.essenza], fermo = id => !!pr.liberato && D.personaggi[id].ruolo === 'protagonista', [prima, seconda] = R.quantiStampede(pr);
    return {
      titolo: this.sq('due'), elenco: R.STAMPEDE, noti: [ci], gruppi: squadre.map((ids, i) => ({ nome: this.st('squadra', { numero: i + 1 }), ids, posti: ids.length, tinta: tinte[i] })), fuori: { nome: this.st('fuori'), ids: fuori },
      mossa: id => (fermo(id) ? { perche: this.sq('insiemeSempre') } : { testo: () => this.sq('scambia'), vivo: true, azione: () => this.cominciaScambio(id) }),
      conChi: id => ci.filter(x => !fermo(x) && !(squadre.find(l => l.includes(id)) || fuori).includes(x)),
      scambia: (a, b) => { pr.stampede.squadre = squadre.map(l => l.map(x => (x === a ? b : x === b ? a : x))); },
      nota: () => this.sq('conChi'), posti: pr.liberato ? this.sq('posti.stampedeDue', { prima, seconda }) : this.sq('posti.stampede', { posti: prima }), avviso: this.avvisoDivisi(squadre), allarme: this.rivaliStampede(squadre) ? this.allarmeStampede(squadre) : '',
    };
  },

  // --- Le pagine ---------------------------------------------------------------
  squadraTomba() { this.paginaSquadra(this.seconda(this.tombaScelta) ? this.diGilda() : this.diStoria(), 'tomba'); },
  squadraVena() { this.paginaSquadra(this.seconda('vena') ? this.diGilda() : this.diStoria(), 'vena'); },
  squadraStampede() { this.paginaSquadra(this.diStampede(), 'stampede'); },
  // La carta che la apre, dalle pagine in cui si parte
  cartaSquadra(f, p, ids, luogo, noti = this.presenti(), titolo = this.sq('titolo'), pr = p.progressi) {
    const attive = R.combinazioni(pr, ids, noti).filter(k => k.attiva).length;
    f.carta({ titolo, squadra: ids, righe: [{ testo: this.sq('attive', { numero: attive }), piana: true }], stato: p.t('grafica.zona.cambia'), azione: () => this.vai(luogo) });
  },
  paginaSquadra(M, indietro) {
    const { partita: p, corpo: f, cornice: c } = this, C = ASPETTO.colori, F = p.stanza.formato, verticale = F.alto > F.largo, { parti: { stacco, alta }, dettaglio } = ASPETTO.scheda, quali = ['membri', 'insieme', 'ulti', 'salvate'], cima = 37 + stacco + alta;
    this.formata = M = { pr: p.progressi, ...M };   // quella che si sta guardando
    if (!quali.includes(this.parte)) [this.parte] = quali;
    const l = verticale ? F.largo : ASPETTO.squadra.dettaglio(F.largo), a = verticale ? dettaglio.sotto : F.alto - cima, posto = { x: F.largo - l, y: F.alto - a, l, a }, area = verticale ? { x: 0, y: cima, l, a: F.alto - cima - a } : { x: 0, y: cima, l: F.largo - l, a };
    if (this.parte !== 'salvate') this.daConfermare = null;
    if (this.daScambiare && !(this.parte === 'membri' && M.conChi?.(this.daScambiare).length)) this.daScambiare = null;
    this.pagina(M.titolo, () => {
      this.disegnaParti(quali, { x: 8, y: 37 + stacco, l: F.largo - 16, a: alta });
      Object.assign(f, { x: 8, y: 12, largo: area.l - 16 });
      c.fondo.fillStyle(C.spento); c.fondo.fillRect(posto.x, posto.y, posto.l, posto.a);
      c.fondo.fillStyle(C.bordo); c.fondo.fillRect(posto.x, posto.y, verticale ? posto.l : 1, verticale ? 1 : posto.a);
      this[{ membri: 'parteMembri', insieme: 'parteInsieme', ulti: 'parteUlti', salvate: 'parteSalvate' }[this.parte]](f, M, { x: posto.x + 10, y: posto.y + 10, l: posto.l - 20, a: posto.a - 18 });
    }, indietro, area);
    if (this.daScambiare) this.indietro = () => this.lasciaScambio();   // prima si annulla lo scambio
  },
  // Una casella dell'elenco: toccarla la fa leggere nel riquadro. chiave: dove si ricorda quale si guarda. fai: che cosa succede con Spazio, o confermando dal controller
  daLeggere(f, chiave, id, l, a, fai, azione) {
    const { x, y } = f, vista = this[chiave] === id, apri = () => { if (this[chiave] === id) return; this[chiave] = id; this.rifai(); };
    f.tocchi.push({ x, y, l, a, elenco: [chiave, id], azione: azione || apri, primo: vista, sopra: apri, conferma: azione || fai || (() => Effetti.fai('no')) });
  },
  // Con le frecce si passa alla casella più vicina da quella parte, e l'elenco la segue
  tastoElenco(e) {
    if (this.campo || this.spiegazione.aperta || this.tasto === e || e.ctrlKey || e.metaKey || e.altKey) return;
    const voci = this.luogo ? [...this.corpo.tocchi, ...this.cornice.tocchi].filter(t => t.elenco) : [], ferme = this.luogo === 'bestiario', qui = voci.find(t => t.primo), [dx, dy] = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[e.key] || [];
    if (!qui || dx === undefined) return;
    const avanti = t => (dx ? (t.x - qui.x) * dx : (t.y - qui.y) * dy), storto = t => (dx ? Math.abs(t.y - qui.y) * 8 : Math.abs(t.x + t.l / 2 - qui.x - qui.l / 2) / 4);
    const [poi] = voci.filter(t => avanti(t) > 4).sort((a, b) => avanti(a) + storto(a) - avanti(b) - storto(b));
    if (!poi && ferme && dy) { this.tasto = e; return this.vaiA(this.scorre + dy * 42); }   // oltre le caselle si scorre il riquadro
    if (!poi) return;
    this.tasto = e;
    this[poi.elenco[0]] = poi.elenco[1];
    this.velocita = 0;
    if (ferme) this.scorre = 0;
    this.rifai();
    if (!ferme) this.seguiScelta();
  },
  // Ritratto nel suo riquadro da 26
  faccia(f, x, y, id, bordo = ASPETTO.colori.bordo) {
    f.scheda(x, y, 26, 26, ASPETTO.colori.spento, bordo);
    f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(x + 2, y + 2, 22, 22);
    return f.ritratto(x + 3, y + 3, { tipo: id, lato: 'eroi' });
  },
  accorcia(f, testo, l) { while (f.larga(testo) > l) testo = testo.slice(0, -1); return testo; },   // solo con i nomi più larghi

  // --- Chi viene ----------------------------------------------------------------
  cominciaScambio(id) { this.daScambiare = id; this.guardaDaCapo(); },
  lasciaScambio() { this.chiVisto = this.daScambiare; this.daScambiare = null; this.guardaDaCapo(); },
  parteMembri(f, M, posto) {
    const { partita: p } = this, C = ASPETTO.colori, { carta: misure, icone } = ASPETTO.squadra, tutti = [...M.gruppi.flatMap(g => g.ids), ...M.fuori.ids], da = this.daScambiare, bersagli = da ? M.conChi(da) : null;
    if (!(bersagli || tutti).includes(this.chiVisto)) [this.chiVisto] = bersagli || tutti;
    const id = this.chiVisto, letto = da || id, legati = this.legamiDi(M, letto).filter(k => k.attiva).flatMap(k => k.chi), mossa = da ? { testo: chi => this.sq('alPosto', { chi }), chi: id, vivo: true, azione: () => this.fineScambio(M, id) } : M.mossa(id);
    this.prendiUlti = mossa.azione || null;   // Spazio o Invio
    if (M.allarme) f.paragrafo(M.allarme, C.male);
    if (da) f.paragrafo(M.nota(da), C.oro);
    else if (M.avviso) f.paragrafo(M.avviso, C.oro);
    if (M.posti && !da) f.paragrafo(M.posti);
    // Le statistiche di tutti, una accanto all'altra. Le colonne sono quante ne permettono i numeri più lunghi
    const numeri = Object.fromEntries(tutti.map(x => { const s = R.statistiche(M.pr, x); return [x, ['vita', 'attacco', 'velocita'].map(k => [icone[k], p.breve(s[k])])]; })), serve = 38 + 8 + Math.max(...Object.values(numeri).map(v => v.reduce((t, [, n]) => t + 15 + f.larga(n) + 6, -6)));
    const minima = Math.max(misure.minima, serve), inRiga = f.largo < minima * 2 + 6 && tutti.length > 1, misura = inRiga ? { minima: f.largo, massima: f.largo, alta: ASPETTO.squadra.riga } : { ...misure, minima };
    const larghi = inRiga && [0, 1, 2].map(i => Math.max(...Object.values(numeri).map(v => 15 + f.larga(v[i][1]))));   // in riga i numeri stanno in colonna
    const mostra = (ids, vuoti = 0) => this.scaffale(f, [...ids, ...Array(vuoti).fill(null)], x => (x ? this.cartaMembro(f, x, numeri[x], { visto: x === id, legato: x !== letto && legati.includes(x), mio: x === da, larghi, spento: bersagli && x !== da && !bersagli.includes(x) }, bersagli ? bersagli.includes(x) && (() => this.fineScambio(M, x)) : undefined, M.mossa(x).azione) : this.postoVuoto(f, misura.alta)), misura);
    for (const g of M.gruppi) {
      this.sezione(f, g.nome, [`${g.ids.length}/${g.posti}`, this.mancaRuolo(g.ids)].filter(Boolean).join(', '), g.tinta);
      mostra(g.ids, Math.min(g.posti - g.ids.length, M.fuori.ids.length));
    }
    if (M.fuori.ids.length) { this.sezione(f, M.fuori.nome); mostra(M.fuori.ids); }
    if (M.sotto) M.sotto(f);
    this.dettaglioMembro(this.cornice, M, letto, mossa, posto);
  },
  fineScambio(M, id) { const da = this.daScambiare; this.daScambiare = null; M.scambia(da, id); this.chiVisto = da; this.cambiata(); },
  // Una squadra può farne a meno, ma si deve sapere
  mancaRuolo(ids) { const senza = ['healer', 'tank'].filter(r => !ids.some(id => D.personaggi[id].ruolo === r)); return senza.length && ids.length > 2 ? this.sq('senza.' + senza.join('')) : ''; },
  // azione: undefined se toccarla serve a leggere, false se adesso non si può toccare
  cartaMembro(f, id, numeri, { visto, legato, mio, spento, larghi }, azione, fai) {
    const { partita: p } = this, C = ASPETTO.colori, alta = larghi ? ASPETTO.squadra.riga : ASPETTO.squadra.carta.alta, { x, y, largo: l } = f, { ruolo, elemento } = D.personaggi[id], detto = this.sq(`ruoli.${ruolo}.nome`), X = x + 38, icona = elemento ? 16 : 0;
    f.scheda(x, y, l, alta, visto || mio ? C.scelta : spento ? C.spento : C.scheda, visto ? C.bordoVivo : legato ? C.bene : C.bordo, f.fondo, visto || legato ? 2 : 1);
    if (azione !== false) this.daLeggere(f, 'chiVisto', id, l, alta, fai, azione);
    if (larghi) {                             // tutto di fila: ritratto, nome, ruolo e numeri
      f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(x + 4, y + 3, 20, 20);
      f.ritratto(x + 4, y + 3, { tipo: id, lato: 'eroi' }).setAlpha(spento ? 0.45 : 1);
      let q = x + l - 6 - larghi.reduce((t, n) => t + n + 6, -6);
      const Y = y + 8, da = q - 8 - f.larga(detto), nome = this.accorcia(f, p.nomeEroe(id), da - x - 30 - icona - 6);
      f.testo(x + 30, Y, nome, spento ? C.tenue : C.testo);
      if (elemento) f.icona(x + 30 + f.larga(nome) + 4, Y - 2, ASPETTO.elementi[elemento]);
      f.testo(da, Y, detto, legato ? C.bene : C.tenue);
      numeri.forEach(([segno, n], i) => { f.icona(q, Y - 1, segno); f.testo(q + 15, Y, n, C.tenue); q += larghi[i] + 6; });
      return;
    }
    this.faccia(f, x + 6, y + 6, id).setAlpha(spento ? 0.45 : 1);
    const nome = this.accorcia(f, p.nomeEroe(id), l - 38 - icona - 16 - f.larga(detto));
    f.testo(X, y + 6, nome, spento ? C.tenue : C.testo);
    if (elemento) f.icona(X + f.larga(nome) + 4, y + 4, ASPETTO.elementi[elemento]);
    f.testo(x + l - 8 - f.larga(detto), y + 6, detto, legato ? C.bene : C.tenue);
    let q = X;
    for (const [segno, n] of numeri) { f.icona(q, y + 20, segno); f.testo(q + 15, y + 21, n, C.tenue); q += 15 + f.larga(n) + Math.min(14, Math.max(6, Math.floor((l - 46 - numeri.reduce((t, [, m]) => t + 15 + f.larga(m), 0)) / 2))); }
  },
  postoVuoto(f, alta) { const C = ASPETTO.colori, { x, y, largo: l } = f; f.scheda(x, y, l, alta, C.fondo, C.bordo); f.centrata(x, y + Math.floor(alta / 2) - 5, l, this.sq('libero'), C.oro); },

  // Tutte le combinazioni di una formazione, gruppo per gruppo. noti: chi si può mettere insieme (la gilda e la storia non si mescolano, tranne nella Stampede)
  // dove: di quale gruppo è, perché con due squadre può esserci in tutte e due. fuori: chi la farebbe ma lì non c'è
  legami(M) { return M.gruppi.flatMap((g, i) => R.combinazioni(M.pr, g.ids, M.noti.find(l => l.includes(g.ids[0]))).map(k => ({ ...k, gruppo: i, dove: i + k.id, fuori: k.tra.filter(id => !g.ids.includes(id)) }))); },
  // Con chi si combina uno, e come: { chi: [ids], nomi, attiva }. Chi fa le stesse cose sta sulla stessa riga; prima chi è già con lui
  legamiDi(M, id) {
    const { pr } = M, noti = M.noti.find(l => l.includes(id)), suo = M.gruppi.find(g => g.ids.includes(id)) || (M.gruppi.length === 1 || M.noti.length > 1) && M.gruppi.find(g => noti.includes(g.ids[0])), mio = suo ? suo.ids : [], con = new Map();   // nella Stampede chi resta fuori non si sa dove andrebbe
    for (const k of R.combinazioni(pr, [...new Set([...mio, id])], noti)) {
      if (!k.tra.includes(id) || k.chiusa || k.daComprare) continue;
      const stessi = k.tipo === 'reazione' && D.personaggi[id].elemento;   // con chi ha il suo stesso elemento non reagisce
      for (const x of k.tra) if (x !== id && !(stessi && D.personaggi[x].elemento === stessi) && !(k.manca.length && mio.includes(x))) con.set(x, [...(con.get(x) || []), this.nomeCombinazione(k)]);
    }
    const righe = new Map();
    for (const [x, nomi] of con) { const attiva = mio.includes(x), chiave = attiva + nomi.join(); righe.has(chiave) ? righe.get(chiave).chi.push(x) : righe.set(chiave, { chi: [x], nomi: nomi.join(', '), attiva }); }
    return [...righe.values()].sort((a, b) => b.attiva - a.attiva);
  },
  dettaglioMembro(c, M, id, mossa, { x, y, l, a }) {
    const { partita: p } = this, C = ASPETTO.colori, { tasto } = ASPETTO.scheda.dettaglio, { ruolo, elemento } = D.personaggi[id], { classe } = TESTI[p.lingua].personaggi[id], basso = l > a, tra = 14, meta = basso ? Math.floor((l - tra) / 2) : l;
    let fondo = y + a;
    if (mossa.testo) {
      const annulla = this.daScambiare ? c.larga(this.v('annulla')) + 20 : 0;
      fondo -= tasto;
      const posto = l - (annulla && annulla + 6);
      let nome = p.nomeEroe(mossa.chi || id);
      while (nome && c.larga(mossa.testo(nome)) > posto - 20) nome = nome.slice(0, -1);   // solo con i nomi più larghi
      if (annulla) c.bottone(x, fondo, annulla, tasto, this.v('annulla'), () => this.lasciaScambio());
      c.bottone(x + l - posto, fondo, posto, tasto, mossa.testo(nome), mossa.azione, { vivo: mossa.vivo, tasto: 'sblocca' });
      fondo -= 12;                            // il nome del tasto sta a cavallo del bordo
    } else for (const r of c.aCapo(mossa.perche, l).reverse()) { fondo -= 14; c.testo(x, fondo, r, C.tenue); }
    this.faccia(c, x, y, id, C.bene);
    c.testo(x + 34, y + 1, this.accorcia(c, p.nomeEroe(id), meta - 34), C.oro);
    c.testo(x + 34, y + 15, this.accorcia(c, [classe || this.sq(`ruoli.${ruolo}.nome`), elemento && p.t('gilda.elementi.' + elemento)].filter(Boolean).join(', '), meta - 34), C.tenue);
    let Y = y + 34;
    // Senza l'altro, in squadra o al villaggio, non ha né Intesa né ulti in due: dalla prima Stampede ne ha una sua
    const solo = R.soleAperte(p.progressi) && (p.progressi.rapito ? ruolo === 'protagonista' : M.gruppi.some(g => R.daSoloIn(g.ids, id)));
    for (const r of c.aCapo(this.sq(`ruoli.${ruolo}.${solo ? 'solo' : 'testo'}`), meta)) { c.testo(x, Y, r, C.testo); Y += 14; }
    const inDue = this.turnoInDue(id);
    if (inDue) { Y += 4; for (const r of c.aCapo(inDue, meta)) { c.testo(x, Y, r, C.oro); Y += 14; } }
    if (mossa.nota) { Y += 4; for (const r of c.aCapo(mossa.nota, meta)) { c.testo(x, Y, r, C.oro); Y += 14; } }
    // Con chi si combina, in due colonne se il riquadro è basso
    const X = basso ? x + meta + tra : x, righe = this.legamiDi(M, id).map(k => { const da = Math.min(k.chi.length, 3) * 22 + 4; return { ...k, da, testo: c.aCapo(k.nomi, meta - da) }; });
    Y = basso ? y + 1 : Y + 8;
    if (!righe.length) return;
    c.testo(X, Y, this.sq('conCombina'), C.bene);
    Y += 17;
    for (const [i, k] of righe.entries()) {
      const alta = Math.max(22, k.testo.length * 13 + 2), resta = righe.length - i;
      if (Y + alta + (resta > 1 ? 12 : 0) > fondo + 2) { c.testo(X, Y, this.sq('altre', { numero: resta }), C.tenue); break; }
      k.chi.slice(0, 3).forEach((e, n) => { c.fondo.fillStyle(k.attiva ? c.colore({ tipo: e }) : C.bordo); c.fondo.fillRect(X + n * 22, Y, 20, 20); c.ritratto(X + n * 22, Y, { tipo: e, lato: 'eroi' }).setAlpha(k.attiva ? 1 : 0.45); });
      k.testo.forEach((r, n) => c.testo(X + k.da, Y + (k.testo.length > 1 ? 0 : 5) + n * 13, r, k.attiva ? C.testo : C.tenue));
      Y += alta;
    }
  },

  // John e Jane da quando hanno un turno in due: chi fa il passo e quanto, e chi agisce al posto suo. Vuoto per tutti gli altri
  turnoInDue(id) {
    const { partita: p } = this, { liberato, guida } = p.progressi, { velocita } = D.generali.turnoUnico;
    if (!liberato || D.personaggi[id].ruolo !== 'protagonista') return '';
    const altro = Glossario.altro(guida);
    return this.sq('turnoInDue.' + (id === guida ? 'guida' : 'altro'), { guida: p.nomeEroe(guida), altro: p.nomeEroe(altro), percento: Math.round((velocita - 1) * 100), velocita: Math.round(R.statistiche(p.progressi, guida).velocita * velocita) });
  },

  // --- Le combinazioni -------------------------------------------------------------
  nomeCombinazione({ id, tipo }) { const { partita: p } = this; return tipo === 'insieme' ? p.nomeMossa(id) : p.t({ mosse: `grafica.combinazioni.${id}.nome`, sinergia: `sinergie.${id}.nome`, reazione: `gilda.reazioni.${id}.nome` }[tipo]); },
  testoCombinazione({ id, tipo }) {
    const { partita: p, formata: { pr } } = this;
    if (tipo === 'insieme') { const prova = R.runInDue(pr, id); return p.descrivi(prova, 'ulti', id, R.valoriUlti(prova, id)); }
    return tipo === 'mosse' ? p.t(`grafica.combinazioni.${id}.testo`, R.valoriCombinazione(pr, id)) : tipo === 'sinergia' ? p.t(`sinergie.${id}.testo`, R.valoriSinergia(id)) : p.t(`gilda.reazioni.${id}.testo`, R.valoriReazione(id));
  },
  elencoNomi(ids, chiave) { const nomi = ids.map(id => this.partita.nomeEroe(id)); return nomi.length > 1 ? nomi.slice(0, -1).join(', ') + ` ${this.sq(chiave)} ` + nomi.at(-1) : nomi[0]; },
  // Che cosa serve perché funzioni: una zona da finire, o qualcuno in squadra
  // Una ulti condivisa va anche comprata: chiusa è la zona da finire perché sia in vendita, daComprare dice che non la si ha ancora
  perAverla({ id, tipo, manca, chiusa, daComprare }) {
    const { partita: p } = this, prezzo = daComprare && R.prezzoUlti(id);
    if (chiusa) return this.sq('finisci', { regione: p.nomeRegione(chiusa), prezzo });
    return [daComprare && this.sa('siCompra', { prezzo }), manca.length && this.sq(tipo === 'reazione' && manca.length > 1 ? 'serveUno' : 'serve', { chi: this.elencoNomi(manca, tipo === 'reazione' ? 'o' : 'e') })].filter(Boolean).join(' ');
  },
  parteInsieme(f, M, posto) {
    const C = ASPETTO.colori, tutte = this.legami(M), ordine = [...tutte.filter(k => k.attiva), ...tutte.filter(k => !k.attiva)];
    if (M.avviso) f.paragrafo(M.avviso, C.oro);
    if (!tutte.length) return f.paragrafo(this.sq('nessuna'));
    if (!tutte.some(k => k.dove === this.comboVista)) this.comboVista = ordine[0].dove;
    const mostra = voci => this.scaffale(f, voci, k => this.casellaInsieme(f, k), ASPETTO.squadra.insieme);
    M.gruppi.forEach((g, i) => {
      const sue = tutte.filter(k => k.gruppo === i && k.attiva), titolo = M.gruppi.length > 1 ? g.nome : this.sq('adesso');
      this.sezione(f, titolo, String(sue.length), g.tinta);
      if (sue.length) mostra(sue); else f.paragrafo(this.sq('nessuna'));
    });
    // Quelle che si avrebbero cambiando qualcuno: una volta sola, anche con due squadre
    const altre = ordine.filter((k, i, l) => !k.attiva && l.findIndex(x => x.id === k.id) === i);
    if (altre.length) { this.sezione(f, this.sq('mancano')); mostra(altre); }
    this.dettaglioInsieme(this.cornice, tutte.find(k => k.dove === this.comboVista), posto);
  },
  // Davanti al nome chi la fa, o i due elementi di una reazione. passo: da un ritratto all'altro
  segniInsieme(f, { tra, elementi, fuori }, x, y, passo) {
    const C = ASPETTO.colori;
    (elementi || tra).forEach((e, i) => {
      const X = x + i * passo, spento = elementi ? tra.every(id => D.personaggi[id].elemento !== e || fuori.includes(id)) : fuori.includes(e);
      f.fondo.fillStyle(C.spento); f.fondo.fillRect(X - 1, y - 1, 22, 22);
      f.fondo.fillStyle(elementi || spento ? C.fondo : f.colore({ tipo: e })); f.fondo.fillRect(X, y, 20, 20);
      (elementi ? f.icona(X + 3, y + 3, ASPETTO.elementi[e]) : f.ritratto(X, y, { tipo: e, lato: 'eroi' })).setAlpha(spento ? 0.45 : 1);
    });
  },
  casellaInsieme(f, k) {
    const C = ASPETTO.colori, { alta } = ASPETTO.squadra.insieme, { x, y, largo: l } = f, vista = k.dove === this.comboVista;
    f.scheda(x, y, l, alta, vista ? C.scelta : k.attiva ? C.scheda : C.spento, vista ? C.bordoVivo : C.bordo, f.fondo, vista ? 2 : 1);
    // Con i nomi lunghi i ritratti si sovrappongono un po', così il nome si legge intero
    const nome = this.nomeCombinazione(k), quanti = (k.elementi || k.tra).length - 1, passo = Math.max(11, Math.min(quanti > 1 ? 14 : 21, Math.floor((l - 42 - f.larga(nome)) / quanti))), X = x + 34 + quanti * passo, posto = x + l - 8 - X;
    this.segniInsieme(f, k, x + 8, y + 9, passo);
    f.testo(X, y + 6, this.accorcia(f, nome, posto), k.attiva ? C.testo : C.tenue);
    const compra = k.daComprare && !k.chiusa;   // quanto oro costa, come nella scheda e nella sala d'armi
    if (compra) f.icona(X, y + 19, 'oro');
    f.testo(X + (compra ? 16 : 0), y + 21, this.accorcia(f, k.chiusa ? this.s('bloccata') : compra ? this.partita.breve(R.prezzoUlti(k.id)) : k.manca.length ? this.sq('manca', { chi: k.tipo === 'reazione' ? this.partita.t('gilda.elementi.' + D.personaggi[k.manca[0]].elemento) : this.elencoNomi(k.manca, 'e') }) : this.sq('tipi.' + k.tipo), posto), compra ? C.oro : C.tenue);
    this.daLeggere(f, 'comboVista', k.dove, l, alta);
  },
  dettaglioInsieme(c, k, { x, y, l, a }) {
    const { partita: p } = this, C = ASPETTO.colori, basso = l > a, righe = [], nome = this.nomeCombinazione(k), scrivi = (frase, colore) => {
      const { testo, ids } = Glossario.segna(frase, p.lingua, { mosse: true, tranne: nome, visti: c.visti, chi: D.ulti[k.id] ? k.id : null });
      for (const r of c.aCapo(testo, l)) { const { pulita, parole } = Glossario.leggi(r, ids); righe.push([pulita, colore, parole]); }
    };
    // In cima tutti quelli che la fanno, con il nome: spento chi non è in squadra
    const passo = Math.min(56, Math.floor(l / k.tra.length));
    k.tra.forEach((id, i) => {
      const X = x + i * passo, fuori = k.fuori.includes(id), chi = this.accorcia(c, p.nomeEroe(id), passo - 3);
      this.faccia(c, X + Math.floor((passo - 26) / 2), y, id, fuori ? C.bordo : C.bene).setAlpha(fuori ? 0.45 : 1);
      c.testo(X + Math.floor((passo - c.larga(chi)) / 2), y + 29, chi, fuori ? C.tenue : C.testo);
    });
    let Y = y + 52;
    if (k.tipo === 'insieme') c.icona(x, Y - 1, ASPETTO.mosse[k.id].icona);
    const da = k.tipo === 'insieme' ? 19 : 0, tipo = this.sq('tipi.' + k.tipo), accanto = basso && da + c.larga(nome) + 12 + c.larga(tipo) <= l;
    c.testo(x + da, Y, nome, C.oro);
    if (accanto) c.testo(x + l - c.larga(tipo), Y, tipo, C.tenue); else { Y += 14; c.testo(x, Y, tipo, C.tenue); }
    Y += 20;
    scrivi(this.testoCombinazione(k), C.testo);
    const serve = this.perAverla(k);
    if (serve) { righe.push(null); scrivi(serve, C.oro); }
    if (k.tipo === 'insieme') { righe.push(null); scrivi(Glossario.energieInDue(R.runInDue(this.formata.pr, k.id), k.id, p), C.testo); scrivi(this.s('inDueTesto'), C.tenue); }
    if (k.tipo === 'reazione') { righe.push(null); scrivi(p.t('gilda.traccia.testo'), C.tenue); }
    for (const q of righe) {
      if (!q) { Y += 6; continue; }
      if (Y + 11 > y + a + 4) break;
      c.testo(x, Y, q[0], q[1]);
      c.sottolinea(x, Y, q[2], (zona, parola) => c.tocchi.push({ ...zona, parola, azione: () => this.spiegazione.apri(parola, p) }));
      Y += 14;
    }
  },

  // --- Le ulti di tutti ---------------------------------------------------------------
  // Una riga per personaggio con tutte quelle che ha, così si confrontano prima di scegliere. John e Jane ne hanno una in due, se sono insieme; divisi, ognuno ha le sue da quando si aprono
  parteUlti(f, M, posto) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { lato, ulti: { minima, massima, alta, tra } } = ASPETTO.squadra, voci = [];
    if (M.avviso) f.paragrafo(M.avviso, C.oro);
    const righe = M.gruppi.map(g => {
      const due = ['lui', 'lei'].every(id => g.ids.includes(id)), daSolo = id => R.daSoloIn(g.ids, id);
      return { g, chi: [...(due ? [['lui', 'lei']] : []), ...g.ids.filter(id => R.ultiDi(id) || (daSolo(id) && R.soleAperte(pr))).map(id => [id])].map(ids => ({ ids, ulti: this.vociUlti(ids[0], pr).filter(v => !v.con && !!v.sola === (ids.length < 2 && daSolo(ids[0]))) })) };
    });
    for (const { chi } of righe) for (const { ids, ulti } of chi) voci.push(...ulti.map(v => ({ ...v, di: ids[0] })));
    if (!voci.length) return;                 // uno dei due da solo, senza nessuno che abbia una ulti sua
    if (!voci.some(v => v.u === this.ultiVista)) this.ultiVista = voci.find(v => v.sua).u;
    const vista = voci.find(v => v.u === this.ultiVista), fa = v => (v.scelta && !v.sua ? () => { if (this.ultiAScelta(v.di, pr).scegli(v.u)) { this.ultiVista = v.u; this.cambiata(); } } : this.versoSala(v));
    this.prendiUlti = fa(vista);
    // Il nome sta di lato se accanto ci stanno tre caselle, altrimenti sopra
    const { x, largo } = f, dentro = largo - lato, affianco = Math.floor((dentro - tra * 2) / 3) >= minima, posti = affianco ? dentro : largo, quante = Math.max(3, Math.floor((posti + tra) / (Math.min(massima, 130) + tra))), l = Math.min(massima, Math.floor((posti - (quante - 1) * tra) / quante));
    for (const { g, chi } of righe) {
      if (M.gruppi.length > 1) this.sezione(f, g.nome, '', g.tinta);
      for (const { ids, ulti } of chi) {
        const { y } = f, nome = this.accorcia(f, ids.map(id => p.nomeEroe(id)).join(', '), affianco && ids.length < 2 ? lato - 4 : largo - 60), su = affianco ? 0 : 26, X = x + (affianco ? lato : 0);
        ids.forEach((id, i) => { f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(x + i * 22, y, 20, 20); f.ritratto(x + i * 22, y, { tipo: id, lato: 'eroi' }); });
        if (affianco) { if (ids.length < 2) f.testo(x, y + 23, nome, C.testo); } else f.testo(x + ids.length * 22 + 6, y + 5, nome, C.testo);
        ulti.forEach((v, i) => { Object.assign(f, { x: X + i % quante * (l + tra), y: y + su + Math.floor(i / quante) * (alta + tra), largo: l }); this.casellina(f, v, v.u === vista.u, fa({ ...v, di: ids[0] })); });
        Object.assign(f, { x, largo, y: y + su + Math.ceil(ulti.length / quante) * (alta + tra) + (affianco ? 4 : 8) });
      }
      f.y += 4;
    }
    this.dettaglioUlti(this.cornice, vista.di, vista.chiusa ? pr : M.pr, vista, posto);
  },
  // Icona e nome, al massimo in due righe. Verde quella che porta
  casellina(f, { u, sua, chiusa }, vista, fai) {
    const C = ASPETTO.colori, { alta } = ASPETTO.squadra.ulti, { x, y, largo: l } = f, detto = this.partita.nomeMossa(u), righe = f.aCapo(detto, l - 26), conIcona = righe.length < 3 && righe.every(r => f.larga(r) <= l - 26), nome = conIcona ? righe : f.aCapo(detto, l - 8).slice(0, 2);   // i nomi più lunghi fanno a meno dell'icona
    f.scheda(x, y, l, alta, vista ? C.scelta : sua ? C.fatta : chiusa ? C.spento : C.scheda, vista ? C.bordoVivo : sua ? C.bene : C.bordo, f.fondo, vista || sua ? 2 : 1);
    if (conIcona) f.icona(x + 5, y + Math.floor((alta - 13) / 2), ASPETTO.mosse[u].icona).setAlpha(chiusa ? 0.45 : 1);
    nome.forEach((r, i) => f.testo(conIcona ? x + 22 : x + Math.floor((l - f.larga(r)) / 2), y + Math.floor((alta - nome.length * 13) / 2) + 1 + i * 13, r, chiusa ? C.tenue : sua && !vista ? C.bene : C.testo));
    this.daLeggere(f, 'ultiVista', u, l, alta, fai);
  },
});
