/* SUBSTAT: la stat principale e le righe di ogni pezzo di gear e i tiri per cambiarle, e la porta della Vena, da dove vengono le rune. È la pagina `nani`, la bottega nella miniera.
   Una tab per personaggio, i suoi pezzi in caselle uguali e un riquadro fermo per quello scelto: prima si dice quale riga cambiare e a che stat si punta, e si vede che cosa può uscire; poi si tira.
   Se esce un'altra stat il tiro aspetta (progressi.tiro) finché non si dice quale tenere, anche dopo aver ricaricato il gioco. Le regole (R.tiraSubstat, R.chiudiTiro, R.iniziaVena) sono in prototipo/index.html, i numeri in DATI.substat e DATI.vena, le misure in ASPETTO.substat. */
Object.assign(Schermate.prototype, {
  su(chiave, valori) { return this.partita.t('grafica.substat.' + chiave, valori); },
  nomeStat(stat) { return this.su('voci.' + stat); },
  // "+3%", o "+3" per quelle che sono punti. Più gradi, quello del tiro e quelli degli upgrade, si sommano
  valoreStat(stat, ...gradi) { return `+${this.partita.cifra(R.valoreSubstat(stat, ...gradi))}${R.substatFissa(stat) ? '' : '%'}`; },
  // Accanto al valore il "%" del nome non serve: "Attacco +3%"
  statScritta([stat, ...gradi]) { return `${this.senzaSegno(this.nomeStat(stat))} ${this.valoreStat(stat, ...gradi)}`; },
  // Le statistiche di un personaggio che vengono solo dalle substat, in parole: "+3% resistenza effetti". Niente per le altre
  effettoSubstat(campo, valore) {
    const stat = { difesaPiu: 'difesa' }[campo] || ['difesaFissa', 'danniSkill', 'danniUlti', 'resistenza', 'rottura', 'cureRicevute'].find(k => k === campo);
    return stat && `${valore < 0 ? '−' : '+'}${this.partita.cifra(Math.abs(valore) * (R.substatFissa(stat) ? 1 : 100))}${R.substatFissa(stat) ? '' : '%'} ${this.senzaSegno(this.nomeStat(stat)).toLowerCase()}`;
  },
  senzaSegno(nome) { return nome.replace(/ ?%$/, ''); },
  // La resa, in percento: quanta vita o difesa diventa attacco. Da cento in su il decimale non serve
  tondaResa(n) { return Math.abs(n) < 100 ? Math.round(n * 10) / 10 : Math.round(n); },
  scriveResa(n) { return this.partita.cifra(this.tondaResa(n)) + '%'; },
  siglaResa(eroe) { return this.su('rese.' + { vita: 'resaVita', difesa: 'resaDifesa' }[D.personaggi[eroe].scala]); },
  // Le stat che crescono con ogni livello di un pezzo: la principale, e la difesa delle armature di chi ci fa i danni
  mainDi(id) { return [R.principale(id), ...(D.gear[id].livelli[0].difesa ? ['difesa'] : [])]; },
  siglaStat(k) { return this.su(k.startsWith('resa') ? 'rese.' + k : `sigle.${k}Fiss${k === 'attacco' ? 'o' : 'a'}`); },
  scriveMain(k, n) { return k.startsWith('resa') ? this.scriveResa(n) : this.partita.cifra(n); },
  siglaMain(id) { return this.mainDi(id).map(k => this.siglaStat(k)).join(' & '); },
  // Quella principale di un pezzo, al livello e con i refine che ha: { sigla, valore }. I pezzi che non ne danno non l'hanno
  mainStat(id) {
    const pr = this.partita.progressi, k = R.principale(id), quanto = R.effettiGear(id, pr.gear[id], R.refineDi(pr, id))[k];
    return quanto ? { sigla: this.siglaStat(k), valore: this.scriveMain(k, quanto) } : null;
  },
  // In grande: la sigla, e il valore d'oro. a destra: finisce lì invece di cominciare. Dove non ci sta il doppio, resta piccola
  scriviMain(c, id, x, y, l, aDestra) {
    const m = this.mainStat(id), C = ASPETTO.colori;
    if (!m) return;
    const largo = c.larga(m.sigla + ' ' + m.valore), scala = largo * 2 <= l ? 2 : 1, X = aDestra ? x + l - largo * scala : x;
    c.testo(X, y, m.sigla, C.testo, scala);
    c.testo(X + c.larga(m.sigla + ' ') * scala, y, m.valore, C.oro, scala);
  },
  // Le substat di un pezzo in una riga, con le sigle perché sono tante e senza andare a capo tra una sigla e il suo valore: per la scheda e il negozio. Vuota se non lo si ha ancora
  rigaSubstat(id) { const righe = R.substatDi(this.partita.progressi, id); return righe.length ? this.su('riga', { elenco: righe.map(([stat, ...gradi]) => `${this.senzaSegno(this.su('sigle.' + stat))} ${this.valoreStat(stat, ...gradi)}`.replaceAll(' ', '\u00a0')).join(', ') }) : ''; },
  // I pezzi che ha, prima quelli che indossa
  pezziSubstat(eroe) {
    const pr = this.partita.progressi, addosso = Object.values(pr.equip[eroe]);
    return [...addosso, ...Object.keys(D.gear).filter(id => D.gear[id].per === eroe && !addosso.includes(id))].filter(id => R.substatDi(pr, id).length);
  },
  // Quanto è facile che, se esce la stat voluta, sia di ognuno dei gradi: sotto a quello garantito non si va
  gradiTiro(id, posto, stat) {
    const pr = this.partita.progressi, { gradi, garantito } = D.substat, [qui, grado] = R.substatDi(pr, id)[posto], minimo = qui === stat ? grado + 1 : R.tiroSicuro(pr, id, posto, stat) ? garantito : 0;
    return gradi.map((_, g) => (g < minimo ? 0 : g > minimo ? gradi[g] : gradi.slice(0, g + 1).reduce((t, n) => t + n, 0)));
  },

  // --- La bottega dei nani, nella miniera ------------------------------------------------------------
  nani(f, p) {
    const area = {};
    this.pagina(this.su('titolo'), () => Object.assign(area, this.substat(f, p, 37)), 'villaggio', area);
  },
  // Tutto lo spazio da "cima" in giù. Restituisce dove scorre l'elenco dei pezzi
  substat(f, p, cima) {
    const pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, M = ASPETTO.substat, verticale = F.alto > F.largo, eroi = this.presenti();
    // Appena si apre, un tiro in sospeso viene prima di tutto
    if (this.daDecidere !== false && pr.tiro) this.alSospeso();
    this.daDecidere = false;
    if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
    const y = this.tabBottega(eroi, { segno: C.oro, pronta: eroe => !!pr.tiro && D.gear[pr.tiro.id].per === eroe, aperta: this.ramo, scegli: eroe => { this.ramo = eroe; this.scorre = 0; } }, cima), eroe = this.ramo, pezzi = this.pezziSubstat(eroe);
    if (!pezzi.includes(this.sub?.id)) this.sub = { id: pezzi[0], posto: 0, stat: null };
    if (this.uscito && (this.uscito.id !== this.sub.id || this.uscito.posto !== this.sub.posto || this.sub.stat)) this.uscito = null;
    this.tastiSubstat = { pezzi, voci: R.vociSubstat() };
    const l = verticale ? F.largo : M.riquadro(F.largo), a = verticale ? this.altoSubstat(F) : F.alto - y, q = { x: F.largo - l, y: F.alto - a, l, a };
    Object.assign(f, { x: 8, y: 8, largo: (verticale ? F.largo : F.largo - l) - 16 });
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(q.x, q.y, q.l, q.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(q.x, q.y, verticale ? q.l : 1, verticale ? 1 : q.a);
    this.scaffale(f, ['vena', ...pezzi], id => (id === 'vena' ? this.casellaVena(f) : this.casellaSubstat(f, id)));
    if (pezzi.length) this.dettaglioSubstat(c, eroe, q, verticale); else this.senzaPezzi(c, eroe, q);
    return verticale ? { x: 0, y, l: F.largo, a: F.alto - y - a } : { x: 0, y, l: F.largo - l, a: F.alto - y };
  },
  // In verticale il riquadro è alto quanto serve, e su uno schermo basso è più stretto: sopra deve restare l'elenco
  altoSubstat(F) { const M = ASPETTO.substat, { voce, tra, scelta, valori } = this.misureSubstat(F); return 8 + 30 + Object.values(D.substat.base.altri)[0].length * (voce + tra) + 4 + 16 + Math.ceil(R.vociSubstat().length / M.colonne) * (scelta + 3) + 4 + 16 + valori + 4 + 14 + 4 + 14 + 10 + M.tasto + 8; },
  misureSubstat({ largo, alto }, posto) { const { misure, alto: da } = ASPETTO.substat; return alto > largo ? misure.verticale[+(alto >= da)] : misure.orizzontale[+posto]; },
  alSospeso() { const { id, posto } = this.partita.progressi.tiro; this.ramo = D.gear[id].per; this.sub = { id, posto, stat: null }; },
  casellaBase(f, { titolo, sotto, scelta, disegna, bordo, tinta, azione, conferma, sopra, tasto }) {
    const C = ASPETTO.colori, { casella: { alta }, vetrina: [vl, va] } = ASPETTO.negozio, { x, y, largo: l } = f, X = x + vl + 12, Y = y + Math.floor((alta - va - 2) / 2);
    f.scheda(x, y, l, alta, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, Y, vl + 2, va + 2, C.fondo, bordo);
    disegna(x + 6, Y + 1);
    f.aCapo(titolo, x + l - 7 - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 7 + i * 13, r, tinta || C.testo));
    f.testo(X, y + alta - 16, sotto[0], sotto[1]);
    f.tocchi.push({ x, y, l, a: alta, azione, primo: scelta, sopra, conferma, tasto });
  },
  casellaSubstat(f, id) {
    const pr = this.partita.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], apri = () => { if (this.sub.id !== id) this.sub = { id, posto: 0, stat: null }; this.rifai(); };
    const sospeso = pr.tiro?.id === id;
    this.casellaBase(f, { titolo: this.partita.t('gear.' + id), sotto: [sospeso ? this.su('daDecidere') : this.partita.t('slot.' + slot), sospeso ? C.oro : C.tenue], scelta: id === this.sub.id, bordo: pr.equip[per][slot] === id ? C.bene : C.bordo, disegna: (x, y) => this.disegnoPezzo(f, id, x, y), azione: apri, sopra: apri });
  },
  casellaVena(f) {
    const { partita: p } = this, C = ASPETTO.colori, { icona, colore } = ASPETTO.valute.rune, sospesa = R.inCorso(p.stato) && p.stato.vena, [vl, va] = ASPETTO.negozio.vetrina;
    this.casellaBase(f, { titolo: p.tVena('nome'), tinta: C.oro, sotto: sospesa ? [p.tVena('sospesa'), C.oro] : [this.su('rune', { numero: p.breve(p.progressi.rune) }), colore], bordo: C.bordo, disegna: (x, y) => f.icona(x + Math.floor((vl - 26) / 2), y + Math.floor((va - 26) / 2), icona, 2), azione: () => this.apriVena('nani'), tasto: [null, 'V'] });
  },
  senzaPezzi(c, eroe, { x, y, l }) {
    c.aCapo(this.su('vuoto', { chi: this.partita.nomeEroe(eroe) }), l - 24).forEach((r, i, { length }) => { c.testo(x + 12, y + 14 + i * 14, r); if (i === length - 1) c.bottone(x + 12, y + 14 + length * 14 + 12, Math.min(220, l - 24), ASPETTO.substat.tasto, this.su('negozio'), () => this.vai('negozio'), { vivo: true, icona: 'mischia' }); });
  },

  // --- Il pezzo scelto ---------------------------------------------------------
  // A sinistra il pezzo con la stat principale, le sue righe e quanto può dare quella scelta; a destra la stat a cui si punta, che cosa fa e il pulsante. In verticale uno sotto all'altro. Ogni parte ha il suo posto: scegliendo non si muove niente
  dettaglioSubstat(c, eroe, q, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto, stat } = this.sub, { slot } = D.gear[id], righe = R.substatDi(pr, id), sospeso = pr.tiro?.id === id && pr.tiro, addosso = pr.equip[eroe][slot] === id;
    const dentro = q.l - 24, ampio = q.l >= M.palco[0] && q.a >= M.palco[1], { voce, tra, scelta: alta, valori } = this.misureSubstat(p.stanza.formato, ampio), l = verticale ? dentro : Math.floor(dentro * M.sinistra), x = q.x + 12, X = verticale ? x : x + l + 10, L = verticale ? dentro : dentro - l - 10, fondo = q.y + q.a - 8, tocca = scelta => { Object.assign(this.sub, scelta); this.rifai(); };
    let y = q.y + 8;
    // Alla pagina del pezzo, dove si alza e si azzera: in alto a destra, accanto al nome o, dove è stretto, alla stat principale
    const largoAlza = c.larga(this.su('alza')) + 16, alPezzo = () => this.apriPezzo(id), alza = (X, Y, h) => { c.bottone(X, Y, largoAlza, h, this.su('alza'), alPezzo, { tasto: [null, 'L'], vivo: this.siAlza(id) }); };
    this.tastiPezzo = { l: alPezzo };
    const nome = p.t('gear.' + id), sotto = p.t('slot.' + slot), detto = addosso ? this.su('addosso', { slot: sotto }) : sotto, [vl, va] = ASPETTO.negozio.vetrina;
    if (verticale) {
      const largo = l - largoAlza - 6, m = this.mainStat(id), una = m ? c.larga(`${m.sigla} ${m.valore}`) : 0, sua = una * (una * 2 <= largo / 2 ? 2 : 1);   // la stat prende quanto le serve, ma in grande al massimo metà: il resto è del nome
      c.testo(x, y, c.aCapo(nome, largo - sua - 4)[0], C.oro); c.testo(x, y + 14, detto, addosso ? C.bene : C.tenue);
      this.scriviMain(c, id, x + largo - sua, y + 2, sua, true);
      alza(x + l - largoAlza, y, 25);
      y += 30;
    } else if (ampio) {        // c'è posto: il pezzo si vede in grande
      c.scheda(x, y, vl * 2 + 8, va * 2 + 8, C.fondo, addosso ? C.bene : C.bordo);
      this.disegnoGrande(c, id, x + 4, y + 4);
      const righe = c.aCapo(nome, l - vl * 2 - 24 - largoAlza);
      righe.forEach((r, i) => c.testo(x + vl * 2 + 18, y + 6 + i * 14, r, C.oro));
      c.aCapo(detto, l - vl * 2 - 24 - largoAlza).forEach((r, i) => c.testo(x + vl * 2 + 18, y + 8 + (righe.length + i) * 14, r, addosso ? C.bene : C.tenue));
      this.scriviMain(c, id, x + vl * 2 + 18, y + va * 2 - 18, l - vl * 2 - 20);
      alza(x + l - largoAlza, y, 25);
      y += va * 2 + 18;
    } else {
      c.testo(x, y, c.aCapo(nome, l)[0], C.oro); c.testo(x, y + 14, detto, addosso ? C.bene : C.tenue);
      this.scriviMain(c, id, x, y + 28, l - largoAlza - 6);
      alza(x + l - largoAlza, y + 20, 25);
      y += 54;
    }
    const cima = verticale ? null : ampio ? y : q.y + 8;
    // Le righe. Con un tiro in sospeso resta scelta quella
    const qui = sospeso ? sospeso.posto : posto;
    righe.forEach((r, i) => {
      const Y = y + i * (voce + tra), scelta = i === qui, nuova = this.uscito?.posto === i, bordo = nuova ? C.bene : scelta ? C.bordoVivo : C.bordo;
      c.scheda(x, Y, l, voce, nuova ? C.fatta : scelta ? C.scelta : C.scheda, bordo, c.fondo, scelta || nuova ? 2 : 1);
      this.scriviStat(c, x + 7, Y + Math.floor((voce - 15) / 2), l - 13, r);
      if (!sospeso) c.tocchi.push({ x, y: Y, l, a: voce, riga: i, azione: () => tocca({ posto: i, stat: null }), tasto: i === (qui + 1) % righe.length ? [null, 'F'] : undefined, angolo: !verticale });   // di lato in mezzo alla riga c'è il valore
    });
    y += righe.length * (voce + tra) + (verticale ? 4 : ampio ? 6 : 2);
    if (sospeso) return this.daScegliereTiro(c, sospeso, righe[sospeso.posto], { x, y, l }, { x: X, y: verticale ? y + 24 : cima, l: L }, verticale);
    let Y = verticale ? y : cima;
    // La stat a cui si punta: caselle con la sigla, spente quelle che il pezzo ha già. Nome intero, frase e valori si leggono una volta scelta
    c.testo(X, Y, this.su('punta'), C.tenue);
    Y += verticale ? 16 : 20;   // di lato le caselle sono strette: il tasto D sulla prima non deve coprire la scritta
    const salita = righe[posto].length > 2;   // ha preso degli upgrade: prima di cambiarla si azzera il pezzo
    const voci = R.vociSubstat(), libera = k => ['rune', 'scelta', null].includes(R.bloccoTiro(pr, id, posto, k)), libere = voci.filter(libera), segue = libere[(libere.indexOf(stat) + 1) % libere.length], posti = this.colonneSubstat(c, voci, L);
    voci.forEach((k, i) => {
      const { da, largo, icona } = posti[i % M.colonne], bx = X + da, by = Y + Math.floor(i / M.colonne) * (alta + 3), no = !libera(k), scelta = k === stat, sigla = this.su('sigle.' + k), tx = bx + Math.floor((largo - c.larga(sigla) - (icona ? 16 : 0)) / 2), ty = by + Math.floor((alta - 11) / 2);
      c.scheda(bx, by, largo, alta, no ? C.spento : scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, c.fondo, scelta ? 2 : 1);
      if (icona) c.icona(tx, by + Math.floor((alta - 13) / 2), M.icone[k]).setAlpha(no ? 0.45 : 1);
      c.testo(tx + (icona ? 16 : 0), ty, sigla, no ? C.tenue : scelta ? C.oro : C.testo);
      c.tocchi.push({ x: bx, y: by, l: largo, a: alta, stat: k, ferma: no, azione: () => tocca({ stat: k }), tasto: k === segue && k !== stat ? [null, 'D'] : undefined, angolo: true });
    });
    Y += Math.ceil(voci.length / M.colonne) * (alta + 3) + 4;
    if (verticale) y = Y;
    if (this.uscito) this.tiroUscito(c, x, y, l);
    else if (stat) this.valoriTiro(c, x, y, l, valori);
    else c.aCapo(this.su(salita ? 'salita' : 'prima'), l).forEach((r, i) => c.testo(x, y + 2 + i * 14, r, salita ? C.oro : C.tenue));
    // Che cosa fa la stat scelta, o quella appena uscita, e quanto è probabile: in verticale sotto ai valori, su una riga sola; di lato sotto alle caselle
    const letta = this.uscito ? this.uscito.stat : stat;
    if (verticale) Y = y + 16 + valori + 4;
    if (letta) this.fraseStat(c, letta, X, Y, L); else c.aCapo(this.su(salita ? 'salitaCome' : 'spente'), L).forEach((r, i) => c.testo(X, Y + i * 14, r, salita ? C.testo : C.tenue));
    Y += verticale ? 18 : 30;
    if (stat && !this.uscito) c.testo(X, Y, ...this.possibilita());
    // Il pulsante, sempre nello stesso posto
    const blocco = stat && R.bloccoTiro(pr, id, posto, stat), altrove = !!pr.tiro, senza = pr.rune < 1 && !salita, alto = verticale || !ampio ? fondo - M.tasto : Y + 28;
    const [testo, azione, come] = altrove ? [this.su('vaiSospeso'), () => { this.alSospeso(); this.rifai(); }, { vivo: true }] : salita ? [this.su('vaiAzzera'), alPezzo, { vivo: true }] : senza ? [this.su('senzaRune'), () => this.apriVena('nani'), { vivo: true, icona: ASPETTO.valute.rune.icona }]
      : [this.su(stat ? 'tira' : 'scegliStat'), () => this.tiraStat(), { vivo: !!stat && !blocco, spento: !stat || !!blocco, icona: stat ? ASPETTO.valute.rune.icona : undefined }];
    c.bottone(X, alto, L, M.tasto, testo, azione, { ...come, tasto: 'sblocca' });
    this.prendiSubstat = come.spento ? () => Effetti.fai('no') : azione;
  },
  disegnoGrande(c, id, x, y, scala = 2) {
    const { per, slot } = D.gear[id], [vl, va] = ASPETTO.negozio.vetrina;
    if (ASPETTO.gear[per]?.[slot]) return this.disegnoPezzo(c, id, x, y, scala);
    return this.disegnoPezzo(c, id, x + Math.floor(vl * (scala - 1) / 2), y + Math.floor(va * (scala - 1) / 2));   // chi non ha il gear disegnato ha un'icona, già grande
  },
  // Le colonne della scelta: uguali se ogni sigla ci sta, altrimenti ognuna larga quanto le serve, con lo stesso margine
  colonneSubstat(c, voci, l) {
    const { colonne: n, con } = ASPETTO.substat, utile = l - (n - 1) * 4, uguale = Math.floor(utile / n), serve = Array.from({ length: n }, (_, i) => Math.max(...voci.filter((_, j) => j % n === i).map(k => c.larga(this.su('sigle.' + k))))), pari = Math.max(...serve) + 10 <= uguale, avanza = Math.floor((utile - serve.reduce((t, s) => t + s, 0)) / n);
    let da = 0;
    return serve.map((s, i) => { const largo = i === n - 1 ? l - da : pari ? uguale : s + avanza, qui = { da, largo, icona: pari && Math.max(...serve) + con <= uguale }; da += largo + 4; return qui; });
  },
  // Che cosa fa una stat su quel pezzo, su due righe al massimo. A chi scala su vita o difesa quella dà anche attacco, e quelle d'attacco non fanno niente: in rosso
  fraseStat(c, stat, x, y, l) {
    const { scala, ruolo } = D.personaggi[D.gear[this.sub.id].per], sue = scala && TESTI[this.partita.lingua].grafica.substat.frasiScala[scala], inutile = sue && stat.startsWith('attacco'), cura = ruolo === 'healer' && sue?.[stat + 'Cura'] ? 'Cura' : '';
    c.aCapo(this.su(sue?.[stat] ? `frasiScala.${scala}.${stat}${cura}` : 'frasi.' + stat), l).forEach((r, i) => c.testo(x, y + i * 14, r, inutile ? ASPETTO.colori.male : undefined));
  },
  statCorta(c, stat, largo) { const nome = this.senzaSegno(this.nomeStat(stat)); return c.larga(nome) > largo ? this.senzaSegno(this.su('sigle.' + stat)) : nome; },
  // Icona, nome, valore e grado: il grado è un colore pieno, una parola e da uno a tre punti. Chi ha preso degli upgrade al suo posto ha quanti: conta il valore, che li somma tutti
  scriviStat(c, x, y, l, [stat, grado, ...presi], colore = ASPETTO.colori.testo) {
    const M = ASPETTO.substat, valore = this.valoreStat(stat, grado, ...presi), largo = this.largoGrado(c), fine = x + l - largo;
    c.icona(x, y, M.icone[stat]);
    c.testo(x + 18, y + 2, this.statCorta(c, stat, l - 18 - largo - c.larga(valore) - 12), colore);
    c.testo(fine - 6 - c.larga(valore), y + 2, valore, colore);
    if (presi.length) this.targaUpgrade(c, fine, y, largo, presi.length); else this.targaGrado(c, fine, y, largo, grado);
  },
  targaUpgrade(c, x, y, l, quanti) { const C = ASPETTO.colori; c.scheda(x, y, l, 15, C.fondo, C.oro); c.centrata(x, y + 2, l, `+${quanti}`, C.oro); },
  largoGrado(c) { return Math.max(...D.substat.gradi.map((_, g) => c.larga(this.su('gradi.' + g)))) + 24; },
  targaGrado(c, x, y, l, grado, spenta = false) {
    const { fondo, testo } = ASPETTO.substat.gradi[grado], C = ASPETTO.colori, tinta = spenta ? C.bordo : testo, parola = this.su('gradi.' + grado), da = x + Math.floor((l - c.larga(parola) - (grado + 1) * 5 - 3) / 2);
    c.fondo.fillStyle(spenta ? C.spento : fondo); c.fondo.fillRect(x, y, l, 15);
    c.fondo.fillStyle(tinta);
    for (let i = 0; i <= grado; i++) c.fondo.fillRect(da + i * 5, y + 6, 3, 3);
    c.testo(da + (grado + 1) * 5 + 3, y + 2, parola, spenta ? C.tenue : testo);
  },
  // Che cosa può uscire: i tre valori, e quanto spesso. Dove le caselle sono basse, valore e probabilità stanno sulla stessa riga
  valoriTiro(c, x, y, l, a) {
    const { id, posto, stat } = this.sub, C = ASPETTO.colori, parti = this.gradiTiro(id, posto, stat), largo = Math.floor((l - 8) / 3);
    c.testo(x, y, this.su('seEsce', { stat: this.nomeStat(stat) }), C.oro);
    parti.forEach((parte, g) => {
      const bx = x + g * (largo + 4), by = y + 16, valore = this.valoreStat(stat, g), spesso = `${this.partita.cifra(Math.round(parte * 100))}%`, libero = largo - c.larga(valore) - c.larga(spesso), tra = Math.min(8, Math.floor(libero / 2)), da = bx + Math.floor((libero - tra) / 2);
      c.scheda(bx, by, largo, a, parte ? C.scheda : C.spento, C.bordo);
      this.targaGrado(c, bx + 1, by + 1, largo - 2, g, !parte);
      if (a < 44) { c.testo(da, by + 18, valore, parte ? C.testo : C.tenue); return void c.testo(da + c.larga(valore) + tra, by + 18, spesso, C.tenue); }
      c.centrata(bx, by + 19, largo, valore, parte ? C.testo : C.tenue);
      c.centrata(bx, by + 32, largo, spesso, C.tenue);
    });
  },
  // Quanto è probabile, e fra quanto è garantito: [testo, colore]
  possibilita() {
    const pr = this.partita.progressi, { id, posto, stat } = this.sub, C = ASPETTO.colori, grado = this.su('gradi.' + this.gradiTiro(id, posto, stat).findIndex(n => n > 0));
    if (R.substatDi(pr, id)[posto][0] === stat) return [this.su('sale', { grado }), C.bene];
    if (R.tiroSicuro(pr, id, posto, stat)) return [this.su('sicura', { grado }), C.bene];
    return [this.su('possibilita', { percento: Math.round(D.substat.probabilita * 100), numero: D.substat.garanzia - (pr.substat[id]?.mancati || 0) }), C.testo];
  },
  // È uscita quella voluta: è già sul pezzo, e la sua riga è verde. Qui che cosa c'era prima
  tiroUscito(c, x, y, l) {
    const C = ASPETTO.colori, { prima } = this.uscito;
    c.scheda(x, y, l, 42, C.fatta, C.bene, c.fondo, 2);
    c.testo(x + 8, y + 7, this.su('uscita'), C.bene);
    c.testo(x + 8, y + 23, this.su('cera', { stat: this.statScritta(prima) }), C.tenue);
  },
  // Ne è uscita un'altra: le due a confronto e i due pulsanti, affiancati dove si è stretti in altezza. testo: dove va la frase, sotto alle righe
  daScegliereTiro(c, { stat, grado }, prima, testo, { x, y, l }, affianca) {
    const C = ASPETTO.colori, { tasto } = ASPETTO.substat;
    c.aCapo(this.voluta ? this.su('volevi', { stat: this.nomeStat(this.voluta) }) : this.su('decidi'), testo.l).forEach((r, i) => c.testo(testo.x, testo.y + 2 + i * 14, r));
    c.testo(x, y, this.su('altra'), C.oro);
    [[this.su('adesso'), prima], [this.su('nuova'), [stat, grado]]].forEach(([titolo, voce], i) => {
      const Y = y + 18 + i * 39;
      c.scheda(x, Y, l, 36, i ? C.scelta : C.scheda, i ? C.bordoVivo : C.bordo, c.fondo, i ? 2 : 1);
      c.testo(x + 8, Y + 4, titolo, i ? C.oro : C.tenue);
      this.scriviStat(c, x + 8, Y + 18, l - 16, voce);
    });
    this.fraseStat(c, stat, x, y + 97, l);    // che cosa fa quella nuova
    const sotto = y + 134, largo = affianca ? Math.floor((l - 8) / 2) : l;
    c.bottone(x, sotto, largo, tasto, this.su('tieni'), () => this.scegliTiro(true), { vivo: true, tasto: 'sblocca' });
    c.bottone(affianca ? x + l - largo : x, affianca ? sotto : sotto + tasto + 10, largo, tasto, this.su('lascia'), () => this.scegliTiro(false), { tasto: 'indossa' });
    this.prendiSubstat = () => this.scegliTiro(true);
    this.lasciaSubstat = () => this.scegliTiro(false);
  },

  // --- Che cosa succede ----------------------------------------------------------
  // Un doppio tocco sul pulsante non deve rispondere da solo a ciò che è appena uscito
  aspettaTiro() { return performance.now() < (this.quietaTiro || 0); },
  tiraStat() {
    const { partita: p } = this, pr = p.progressi, { id, posto, stat } = this.sub;
    if (this.aspettaTiro()) return;
    const prima = R.substatDi(pr, id)[posto], esito = stat && R.tiraSubstat(pr, id, posto, stat, Math.floor(Math.random() * 2 ** 31));
    if (!esito) return Effetti.fai('no');
    this.quietaTiro = performance.now() + ASPETTO.substat.quiete;
    if (esito.voluta) { this.uscito = { id, posto, stat, grado: esito.grado, prima }; this.sub.stat = null; } else this.voluta = stat;
    Effetti.fai(esito.voluta ? 'sblocca' : 'carica');
    p.salva();
    this.rifai();
  },
  scegliTiro(tiene) {
    if (this.aspettaTiro()) return;
    if (!R.chiudiTiro(this.partita.progressi, tiene)) return Effetti.fai('no');
    this.quietaTiro = performance.now() + ASPETTO.substat.quiete;
    this.voluta = null;
    Effetti.fai(tiene ? 'buff' : 'tocco');
    this.partita.salva();
    this.rifai();
  },
  // Su e giù cambiano pezzo, F la riga, A e D la stat a cui si punta, V porta alla Vena. Spazio e R sono in controller.js
  tastoSubstat(e) {
    if (!this.tastiSubstat || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const { pezzi, voci } = this.tastiSubstat, pr = this.partita.progressi, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, { sub } = this, prendi = azione => { this.tasto = e; Effetti.tocco(azione); };
    if (k === 'v') return prendi(() => this.apriVena('nani'));
    if (!pezzi.length) return;
    const passo = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1 }[k], id = passo && pezzi[pezzi.indexOf(sub.id) + passo], verso = { a: -1, d: 1 }[k];
    if (id) return prendi(() => { this.sub = { id, posto: 0, stat: null }; this.velocita = 0; this.rifai(); this.seguiScelta(); });
    if (pr.tiro?.id === sub.id) return;
    if (k === 'f') return prendi(() => { Object.assign(sub, { posto: (sub.posto + 1) % R.substatDi(pr, sub.id).length, stat: null }); this.rifai(); });
    if (!verso) return;
    const libere = voci.filter(s => ['rune', 'scelta', null].includes(R.bloccoTiro(pr, sub.id, sub.posto, s))), qui = libere.indexOf(sub.stat);
    prendi(() => { sub.stat = libere[qui < 0 ? (verso > 0 ? 0 : libere.length - 1) : (qui + verso + libere.length) % libere.length]; this.rifai(); });
  },

  // --- La Vena ---------------------------------------------------------------------
  // Che cosa c'è, che cosa si vince e con chi si va. In basso, come alla torre, il pulsante per entrare. Con una run in corso prima si decide che cosa farne
  vena(f, p) {
    const pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, { piede } = ASPETTO.torre, { icona, colore } = ASPETTO.valute.rune, sospesa = R.inCorso(p.stato);
    this.pagina(p.tVena('nome'), () => {
      if (sospesa) {
        f.carta({ titolo: this.testoRun(p.stato), icona: 'mischia', scelta: true, righe: p.stato.vena ? [] : [{ testo: p.tVena('prima'), piana: true, colore: C.testo }] });
        f.fila([{ testo: this.v('riprendi'), vivo: true, azione: () => p.parti() }, { testo: this.v('abbandona'), azione: () => { this.dopoAbbandono = 'vena'; this.vai('abbandona'); } }], 34);
        f.y += 4;
      }
      f.colonne([
        () => f.carta({ titolo: p.tVena('premioTitolo'), icona, righe: [{ testo: p.tVena('premio'), piana: true, colore }, { testo: p.tVena('perdi'), piana: true }] }),
        () => f.carta({ titolo: p.tVena('comeTitolo'), icona: 'mischia', righe: [{ testo: p.tVena('come'), piana: true, colore: C.testo }, { testo: p.t('grafica.vena.zone', { elenco: R.zoneVena(pr).map(id => p.nomeRegione(id)).join(', ') }), piana: true }] })], 240);
      f.y += 4;
      if (this.puoSeconda('vena')) this.scegliTeam(f, p, 'vena', 'squadraVena'); else this.cartaSquadra(f, p, R.squadra(pr), 'squadraVena');
    }, 'villaggio', { x: 0, y: 37, l: F.largo, a: F.alto - 37 - piede });
    this.indietro = () => this.vai(this.venaDa || 'villaggio');
    const l = Math.min(360, F.largo - 16);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, F.alto - piede, F.largo, 1);
    c.bottone(Math.floor((F.largo - l) / 2), F.alto - piede + 6, l, piede - 12, p.tVena('entra'), () => this.entraVena(), { vivo: !sospesa, spento: sospesa, icona, tasto: 'entra' });
  },
  entraVena() { if (R.inCorso(this.partita.stato)) return Effetti.fai('no'); this.partita.entraVena(this.seconda('vena')); },

  // da: 'nani' se ci si arriva dalla loro bottega, niente dal filone nella miniera. È lì che si torna, anche dopo gli scontri
  apriVena(da = null) { this.venaDa = da; this.vai('vena'); },
  apriSubstat() { this.vai('nani'); },
});
