/* INGAGGI: gli otto da riprendere, due alla volta. La pagina del registro delle consegne, che si apre dal carro (carro.js), la scena d'ingresso di ogni capitolo, la targa della regola "cottimo" durante lo scontro e la fine.
   Le regole (R.iniziaIngaggio, R.regolaCottimo, R.ospitiScelti) e i numeri (DATI.ingaggi) sono in prototipo/index.html, le parole in grafica.ingaggi e grafica.regole.cottimo di TESTI, le misure in ASPETTO.ingaggi. */
Object.assign(Schermate.prototype, {
  ing(chiave, valori) { return this.partita.t('grafica.ingaggi.' + chiave, valori); },
  nomeCapitolo(id) { return this.partita.t(`ingaggi.capitoli.${id}.nome`); },
  luogoCapitolo(id) { const { ambiente, regione } = DATI.ingaggi.capitoli[id]; return ambiente ? this.ing(ambiente) : this.partita.nomeRegione(regione); },
  // finito, aperto, o chiuso finché non sono finiti gli altri
  statoCapitolo(id) { const { progressi: q } = this.partita; return q.ingaggi.includes(id) ? 'fatto' : R.capitoloAperto(q, id) ? 'aperto' : 'chiuso'; },
  cercato(id) { return R.inAttesa(this.partita.progressi).includes(id); },
  // Chi si porta dal Caporale: quelli scelti qui, o quelli che propongono le regole. Dopo il rapimento il posto in più cambia quanti sono
  ospitiIngaggio() {
    const proposti = R.ospitiScelti(this.partita.progressi), scelti = (this.ospiti || []).slice(0, proposti.length);
    return [...scelti, ...proposti.filter(id => !scelti.includes(id))].slice(0, proposti.length);
  },
  // Uno alla volta: chi è appena stato scelto entra, e lascia il posto chi c'era da più tempo. Chi c'è già passa in fondo alla fila di quelli da cambiare
  scegliOspite(id) {
    const ora = this.ospitiIngaggio();
    this.ospiti = ora.includes(id) ? [...ora.filter(x => x !== id), id] : [...ora.slice(1), id];
    this.rifai();
  },
  ingaggi(f, p) {
    const C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, M = ASPETTO.quest.pagina, capitoli = R.capitoli;
    if (!capitoli.includes(this.ingaggioVisto)) this.ingaggioVisto = capitoli.find(id => this.statoCapitolo(id) === 'aperto') || capitoli.at(-1);
    const l = verticale ? F.largo : M.lato(F.largo), a = verticale ? M.sotto(F.alto) : F.alto - 37, posto = { x: F.largo - l, y: F.alto - a, l, a }, area = { x: 0, y: 37, l: verticale ? l : F.largo - l, a: F.alto - 37 - (verticale ? a : 0) };
    this.pagina([this.ing('titolo'), this.ing('breve')], () => {
      c.fondo.fillStyle(C.spento); c.fondo.fillRect(posto.x, posto.y, posto.l, posto.a);
      c.fondo.fillStyle(C.bordo); c.fondo.fillRect(posto.x, posto.y, verticale ? posto.l : 1, verticale ? 1 : posto.a);
      Object.assign(f, { x: 8, y: 10, largo: area.l - 16 });
      f.paragrafo(this.ing('testo'));
      for (const id of capitoli) this.rigaCapitolo(f, id);
      this.dettaglioCapitolo(c, this.ingaggioVisto, { x: posto.x + 10, y: posto.y + 9, l: posto.l - 20, a: posto.a - 17 });
    }, 'villaggio', area);
  },
  // I due della pagina: chi non si è ancora trovato è solo una sagoma
  facceCapitolo(f, x, y, ids, passo = 30) {
    ids.forEach((id, i) => { const o = this.faccia(f, x + i * passo, y, id); if (this.cercato(id)) o.setTint(ASPETTO.borgo.vetrina.nera).setTintMode(Phaser.TintModes?.FILL); });
  },
  rigaCapitolo(f, id) {
    const C = ASPETTO.colori, { riga: alta, tra } = ASPETTO.ingaggi, { chi } = DATI.ingaggi.capitoli[id], { x, y, largo: l } = f, stato = this.statoCapitolo(id), vista = id === this.ingaggioVisto, X = x + 70, fine = x + l - 8;
    f.scheda(x, y, l, alta, vista ? C.scelta : stato === 'aperto' ? C.scheda : C.spento, vista ? C.bordoVivo : C.bordo, f.fondo, vista ? 2 : 1);
    if (chi) this.facceCapitolo(f, x + 8, y + 8, chi, 29); else f.icona(x + 23, y + Math.floor((alta - 26) / 2), stato === 'chiuso' ? 'cancello' : 'caporale', 2).setAlpha(stato === 'chiuso' ? 0.45 : 1);
    this.daLeggere(f, 'ingaggioVisto', id, l, alta, this.parteCapitolo(id));
    if (stato === 'fatto') this.segnoPasso(f, fine - 9, y + 8, 'fatto');
    f.testo(X, y + 7, this.tronca(f, this.nomeCapitolo(id), fine - X - 14), stato === 'chiuso' ? C.tenue : C.testo);
    f.testo(X, y + 22, this.tronca(f, stato === 'chiuso' ? this.ing('chiuso') : stato === 'fatto' ? (chi ? chi.map(e => this.partita.nomeEroe(e)).join(', ') : this.ing('fatto')) : chi ? this.ing('daTrovare') : this.ing('ufficio'), fine - X), stato === 'aperto' ? C.oro : C.tenue);
    f.y += alta + tra;
  },
  // Che cosa fa il pulsante, o niente se adesso non si può
  parteCapitolo(id) { const { partita: p } = this; return R.capitoloAperto(p.progressi, id) && !R.inCorso(p.stato) ? () => p.ingaggio(id, this.ospitiIngaggio()) : null; },
  dettaglioCapitolo(c, id, { x, y, l, a }) {
    const { partita: p } = this, fai = this.parteCapitolo(id), stato = this.statoCapitolo(id), finale = !DATI.ingaggi.capitoli[id].chi, { tasto } = ASPETTO.ingaggi, fondo = y + a - tasto;
    this.prendiUlti = fai;                    // Spazio o Invio
    c.bottone(x, fondo, l, tasto, fai ? this.ing(stato === 'fatto' ? 'rifai' : finale ? 'vaiCaporale' : 'vai') : this.ing(stato === 'chiuso' ? 'prima' : R.inCorso(p.stato) ? 'inCorso' : 'fatto'), fai || (() => {}), { vivo: !!fai && stato !== 'fatto', spento: !fai, icona: 'mischia', tasto: 'sblocca' });
    const alti = pezzi => pezzi.reduce((t, r) => t + r.a, 0);
    let pezzi;
    for (const stretto of [0, 1, 2, 3]) if (alti(pezzi = this.pezziCapitolo(c, id, { x, l }, stretto)) <= fondo - 12 - y) break;   // il nome del tasto sta a cavallo del bordo
    for (const r of pezzi) { r.disegna(y); y += r.a; }
  },
  // Ciò che si legge, dall'alto, come nella pagina delle quest. stretto: 1 senza la nota sul prestito, e dal Caporale senza la squadra intera, 2 senza ciò che c'è scritto sul registro, 3 anche senza il premio
  pezziCapitolo(c, id, { x, l }, stretto) {
    const { partita: p } = this, C = ASPETTO.colori, I = ASPETTO.ingaggi.icone, { progressi: q } = p, { chi, scelti } = DATI.ingaggi.capitoli[id], stato = this.statoCapitolo(id), pezzi = [], chiuso = stato === 'chiuso';
    const scritto = (testo, colore, dopo = 6) => { const righe = c.aCapo(testo, l); pezzi.push({ a: righe.length * 14 + dopo, disegna: y => righe.forEach((r, i) => c.testo(x, y + i * 14, r, colore)) }); };
    const voce = (segno, nome, testo, colore) => pezzi.push({ a: c.aCapo(`${nome}: ${testo}`, l - 18).length * 14 + 5, disegna: y => { Object.assign(c, { x, y, largo: l }); this.rigaBestia(c, segno, nome + ': ', testo, colore); } });
    const titolo = (testo, conto = '') => pezzi.push({ a: 19, disegna: y => { Object.assign(c, { x, y, largo: l }); this.capitolo(c, testo, conto); } });
    pezzi.push({ a: 22, disegna: y => { const detto = this.ing({ fatto: 'fatto', aperto: chi ? 'daTrovare' : 'aperto', chiuso: 'attesa' }[stato]); c.icona(x, y - 1, id); c.testo(x + 18, y, this.tronca(c, this.nomeCapitolo(id), l - c.larga(detto) - 26), C.oro); c.testo(x + l - c.larga(detto), y, detto, stato === 'fatto' ? C.bene : stato === 'aperto' ? C.oro : C.tenue); } });
    if (chiuso) return scritto(this.ing('bianca'), C.testo), pezzi;
    if (stretto < 2) scritto(this.ing(`capitoli.${id}.testo`), C.testo, 7);
    voce(I.dove, this.ing('dove'), this.luogoCapitolo(id) + '.', C.oro);
    voce(I.regola, p.t('grafica.regole.cottimo.nome'), this.ing(scelti ? 'cottimoCaporale' : 'cottimo'), C.oro);
    if (stretto < 3 && stato !== 'fatto') voce(I.premio, this.ing('premio'), scelti ? this.ing('premioCaporale', { premio: p.cifra(DATI.ingaggi.premio) }) : this.ing('premioTesto', { prezzo: p.cifra(R.prezzoGilda(q, chi[0])) }), C.oro);
    const vengono = this.ospitiIngaggio();
    if (scelti) {
      titolo(this.ing('scegli'), this.ing('scelti', { numero: vengono.length, totale: vengono.length }));
      pezzi.push(this.pezzoOspiti(c, vengono, { x, l }));
    }
    if (!stretto || !scelti) {
      titolo(this.ing('squadra'));
      pezzi.push({ a: 32, disegna: y => this.facceCapitolo(c, x, y, R.squadraIngaggio(q, id, vengono)) });
    }
    if (!stretto) scritto(this.ing('prestito'), C.tenue, 0);
    return pezzi;
  },
  // Gli otto, da toccare o con i tasti da 1 a 8: chi viene ha il bordo d'oro e la spunta
  pezzoOspiti(c, vengono, { x, l }) {
    const { partita: p } = this, C = ASPETTO.colori, [largo, alto] = ASPETTO.ingaggi.faccia, otto = this.ottoIngaggi(), passo = Math.min(largo + 6, Math.floor(l / otto.length)), numeri = !p.borgo.tocca;
    return { a: alto + 4, disegna: y => otto.forEach((id, i) => {
      const X = x + i * passo, viene = vengono.includes(id), fai = () => this.scegliOspite(id);
      if (viene) { c.fondo.fillStyle(C.scelta); c.fondo.fillRect(X, y, 32, alto); }
      this.faccia(c, X + 3, y + 1, id, viene ? C.oro : C.bordo).setAlpha(viene ? 1 : 0.6);
      if (viene) this.segnoPasso(c, X + 12, y + 30, 'fatto'); else if (numeri) c.testo(X + 16 - Math.floor(c.larga(String(i + 1)) / 2), y + 30, String(i + 1), C.tenue);
      c.tocchi.push({ x: X, y, l: Math.min(passo, 32), a: alto, azione: fai });
    }) };
  },
  ottoIngaggi() { return R.capitoli.flatMap(id => DATI.ingaggi.capitoli[id].chi || []); },
  tastoIngaggi(e) {
    if (this.luogo !== 'ingaggi' || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const id = this.ottoIngaggi()[parseInt(e.key, 10) - 1];
    if (!id || DATI.ingaggi.capitoli[this.ingaggioVisto].chi || this.statoCapitolo(this.ingaggioVisto) === 'chiuso') return;
    this.tasto = e;
    Effetti.tocco(() => this.scegliOspite(id));
  },

  // --- Alla fine ----------------------------------------------------------------
  // Come quella di una run (fine.js): vinto, persa, e "Ripeti" con la stessa squadra
  fineIngaggio(p) {
    const { stato } = p, C = ASPETTO.colori, id = stato.ingaggio, { chi } = DATI.ingaggi.capitoli[id], bene = stato.fase === 'uscita', nome = this.nomeCapitolo(id), g = stato.guadagni, che = chi ? 'Testo' : 'Caporale';
    return { titolo: this.ing(bene ? 'vinta' : 'persa', { nome, piano: stato.piano }), bene, dove: this.ing('doveRun', { nome, piano: stato.piano, totale: R.pianiRun(stato).length }), righe: [[this.ing('cassa'), g.oroIngaggio]],
      note: [[bene ? this.ing('vinta' + che, { chi: (chi || []).map(e => p.nomeEroe(e)).join(this.eq('e')) }) : this.ing('persa' + che), bene ? C.bene : C.testo]] };
  },
});

Object.assign(Partita.prototype, {
  // Dal carro, con chi si è scelto. La prima volta chi comanda dice la sua regola prima di cominciare. Non si salva a metà
  ingaggio(id, scelti = []) {
    if (R.inCorso(this.stato)) return;
    const nuovo = R.iniziaIngaggio(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), id, scelti);
    if (!nuovo) return;
    Object.assign(this, { stato: nuovo, ospitiQui: scelti });
    this.parti(() => { if (this.scene.includes(ASPETTO.ingaggi.ingressi[id].segna)) this.piano(); else this.entraIngaggio(id); });
  },
  async entraIngaggio(id) {
    this.ferma();
    this.occupato = true;
    const { stato, stanza, pannello, giro, lingua } = this, { voci, prima, luce, segna } = ASPETTO.ingaggi.ingressi[id], resta = this.borgo.resta, sole = resta && TESTI[lingua].grafica.ingaggi.ingressiSoli[id], capo = DATI.ingaggi.capitoli[id].chi ? 'caposquadra' : 'caporale';
    this.schermate.chiudi();
    this.vista.clear();
    stanza.svuota();
    this.arreda();
    for (const u of stato.eroi) stanza.entra(u, 'eroi');
    pannello.nascondi(true);
    await stanza.introduzione.mostra('ingaggi', this, {
      voci: voci.map((v, i) => [v, `grafica.ingaggi.${sole?.[i] ? 'ingressiSoli' : 'ingressi'}.${id}.${i}`]), titolo: () => this.schermate.nomeCapitolo(id), nomi: { capo: () => this.nomeCapo(capo) }, resta,
      sagoma: { prima, mossa: 'fermo', luce, scossa: 3, vero: capo },
    });
    pannello.nascondi(false);
    if (giro !== this.giro) return;
    this.scene.push(segna);
    this.salva();
    this.piano();
  },
  // Da uno di questi si torna al carro: vinto si vede chi è tornato, altrimenti il registro è ancora aperto lì
  esciIngaggio() {
    const { fase, ingaggio } = this.stato;
    this.stato = null;
    this.borgo.arriva('borgo', 'carro');
    this.schermate.ingaggioVisto = fase === 'uscita' ? null : ingaggio;
    this.schermate.vai(fase === 'uscita' ? 'villaggio' : 'ingaggi');
  },

  // --- La regola, durante lo scontro ------------------------------------------
  // { capo, quota, fatti, prossima, errori, massimo }, com'è adesso. Mentre si anima resta quella di prima, e la portano avanti gli eventi
  vistaCottimo() { return R.regolaCottimo?.(this.stato) ?? null; },
  tCottimo(chiave, valori) { return this.t('grafica.ingaggi.' + chiave, valori); },
  capoCottimo() { const { capo } = this.cottimo || this.vistaCottimo() || {}; return this.vista.get(capo?.id ?? capo) || [...this.vista.values()].find(u => D.nemici[u.tipo]?.regola?.id === 'cottimo'); },
  // Il cronometro in alto: scrive il numero, o assume qualcuno. Chi comanda una squadra sola non ce l'ha
  chiamaCapo(b = this.attore(this.capoCottimo()?.id)) { if (b?.a?.animazioni.chiama) b.anima('chiama'); },
  // Ciò che si legge toccando la targa: la regola con i suoi numeri, e a che punto si è
  spiegaCottimo() {
    const { nome, testo } = Glossario.spiega('cottimo', this), k = this.cottimo;
    return { nome, testo: [testo, this.t('grafica.regole.cottimo.adesso', k) + (k.prossima ? ' ' + this.t('grafica.regole.cottimo.poi', k) : '')].join('\n') };
  },
  ev_cottimo(ev) {
    const u = this.capoCottimo(), b = u && this.attore(u.id);
    this.cottimo = { ...(this.vistaCottimo() || this.cottimo), errori: this.cottimo?.errori || 0, quota: ev.quota, fatti: 0 };
    if (!u) return;
    this.chiamaCapo(b);
    this.dico(() => this.tCottimo('eventi.' + (ev.quota > 1 ? 'quota' : 'quotaUna'), { chi: this.nome(u.id), quota: ev.quota }));
    if (b) {
      this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, 'calda', 500);
      this.pannello.numero(b, String(ev.quota), ASPETTO.colori.oro, true, -44);
    }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.6);
  },
  // Il conto torna: oro pieno addosso a lui, e una punta al punto abilità
  ev_consegnato(ev) {
    const u = this.capoCottimo(), b = u && this.attore(u.id), { regia } = this.stanza;
    if (this.cottimo) this.cottimo = { ...this.cottimo, fatti: this.cottimo.quota };
    if (!b) return;
    this.dico(() => this.t('grafica.regole.cottimo.premio', { chi: this.nome(u.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'calda', 800);
    regia.onda(b.x, b.y, 70, ASPETTO.regia.colori.oro, { dura: 520, spesso: 10 });
    regia.bagliore(b.x, b.petto.y, 60, ASPETTO.regia.colori.oro, { dura: 420, punte: 8 });
    this.stanza.scossa(4);
    this.pannello.numero(b, this.tCottimo('eventi.premio'), ASPETTO.colori.oro, true, -30);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  },
  ev_cottimoSbagliato(ev) {
    const u = this.capoCottimo(), b = u && this.attore(u.id), k = this.cottimo || this.vistaCottimo();
    if (!u || !k) return;
    const errori = Math.min(k.massimo, k.errori + 1);
    this.cottimo = { ...k, errori, ...(ev.troppi && { fatti: Math.max(k.fatti, k.quota) + 1 }) };
    this.dico(() => this.tCottimo('eventi.' + (ev.troppi ? 'troppi' : 'pochi'), { chi: this.nome(u.id) }));
    if (b) this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, 'rossa', 500);
    this.stanza.scossa(3);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  },
});

if (typeof EVENTI !== 'undefined') Object.assign(EVENTI, { cottimo: 'attento', consegnato: 'combo' });

// La targa in alto: quante mosse vuole e quante ne ha avute, il numero del round dopo e una tacca per ogni errore. Verde quando basta così: da lì in poi i colpi vanno agli altri
if (typeof ETICHETTE !== 'undefined') ETICHETTE.push({ id: 'cottimo', c: p => !!p.cottimo, tocca: q => { q.nota.apri('cottimo', q.partita, q.partita.spiegaCottimo()); q.velo.input.enabled = true; }, parole: ['cottimo'], disegna(q, x, y, spazio) {
  const p = q.partita, C = ASPETTO.colori, k = p.cottimo, { fatti, quota, errori, massimo } = k, t = (chiave, v = k) => p.tCottimo('targa.' + chiave, v), come = fatti > quota ? 'troppi' : fatti === quota ? 'basta' : 'conto', tinta = { troppi: C.male, basta: C.bene, conto: C.oro }[come], passo = 6;
  const nome = p.t('grafica.regole.cottimo.nome'), poi = k.prossima ? t('prossima') : '', larga = v => 22 + v.reduce((s, r) => s + (r ? q.larga(r) + 7 : 0), 0) + massimo * passo + 3;
  const v = [[nome, t(come), poi], ['', t(come), poi], ['', t('corto'), poi], ['', t('corto'), '']].find(v => larga(v) <= spazio) || ['', t('corto'), ''], l = larga(v);
  q.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, come === 'conto' ? (errori ? C.male : C.bordo) : tinta, q.fondo, come === 'conto' ? 1 : 2);
  q.icona(x + 5, y + 4, errori < massimo ? 'cottimo' : 'cottimoSbagliato');
  let X = x + 22;
  v.forEach((r, i) => { if (!r) return; q.testo(X, y + 5, r, [errori ? C.male : C.testo, tinta, C.tenue][i]); X += q.larga(r) + 7; });
  for (let i = 0; i < massimo; i++) {
    q.fondo.fillStyle(C.bordo); q.fondo.fillRect(X + i * passo, y + 6, 5, 10);
    q.fondo.fillStyle(i < errori ? C.male : C.spento); q.fondo.fillRect(X + 1 + i * passo, y + 7, 3, 8);
  }
  return l;
} });
