/* SUBSTAT: le tre righe di ogni pezzo di gear e i tiri per cambiarle, e la porta della Vena, da dove vengono le rune.
   Una tab per personaggio, i suoi pezzi in caselle uguali e un riquadro fermo per quello scelto: prima si dice quale riga cambiare e a che stat si punta, e si vede che cosa può uscire; poi si tira.
   Se esce un'altra stat il tiro aspetta (progressi.tiro) finché non si dice quale tenere, anche dopo aver ricaricato il gioco. Le regole (R.tiraSubstat, R.chiudiTiro, R.iniziaVena) sono in prototipo/index.html, i numeri in DATI.substat e DATI.vena, le misure in ASPETTO.substat. */
Object.assign(Schermate.prototype, {
  su(chiave, valori) { return this.partita.t('grafica.substat.' + chiave, valori); },
  nomeStat(stat) { return this.su('voci.' + stat); },
  // "Attacco +3%"
  statScritta([stat, grado]) { return `${this.nomeStat(stat)} +${this.partita.cifra(R.valoreSubstat(stat, grado))}%`; },
  // Le substat di un pezzo in una riga, per la scheda e il negozio. Vuota se non lo si ha ancora
  rigaSubstat(id) { const righe = R.substatDi(this.partita.progressi, id); return righe.length ? this.su('riga', { elenco: righe.map(r => this.statScritta(r)).join(', ') }) : ''; },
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

  // --- La sezione ------------------------------------------------------------
  // Tutto lo spazio da "cima" in giù. Restituisce dove scorre l'elenco dei pezzi
  substat(f, p, cima) {
    const pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, M = ASPETTO.substat, verticale = F.alto > F.largo, eroi = this.presenti();
    if (!R.substatAperte(pr)) { Object.assign(f, { y: 12 }); f.paragrafo(this.su('chiusa', { regione: p.nomeRegione(D.substat.dopo) }), C.testo); return { x: 0, y: cima, l: F.largo, a: F.alto - cima }; }
    // Appena si apre, un tiro in sospeso viene prima di tutto
    if (this.daDecidere !== false && pr.tiro) this.alSospeso();
    this.daDecidere = false;
    if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
    const y = this.tabBottega(eroi, { segno: C.oro, pronta: eroe => !!pr.tiro && D.gear[pr.tiro.id].per === eroe, aperta: this.ramo, scegli: eroe => { this.ramo = eroe; this.scorre = 0; } }, cima), eroe = this.ramo, pezzi = this.pezziSubstat(eroe);
    if (!pezzi.includes(this.sub?.id)) this.sub = { id: pezzi[0], posto: 0, stat: null };
    if (this.uscito && (this.uscito.id !== this.sub.id || this.uscito.posto !== this.sub.posto || this.sub.stat)) this.uscito = null;
    this.tastiSubstat = { pezzi, voci: R.vociSubstat(eroe) };
    const l = verticale ? F.largo : M.riquadro(F.largo), a = verticale ? this.altoSubstat(eroe) : F.alto - y, q = { x: F.largo - l, y: F.alto - a, l, a };
    Object.assign(f, { x: 8, y: 8, largo: (verticale ? F.largo : F.largo - l) - 16 });
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(q.x, q.y, q.l, q.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(q.x, q.y, verticale ? q.l : 1, verticale ? 1 : q.a);
    this.scaffale(f, ['vena', ...pezzi], id => (id === 'vena' ? this.casellaVena(f) : this.casellaSubstat(f, id)));
    if (pezzi.length) this.dettaglioSubstat(c, eroe, q, verticale); else this.senzaPezzi(c, eroe, q);
    return verticale ? { x: 0, y, l: F.largo, a: F.alto - y - a } : { x: 0, y, l: F.largo - l, a: F.alto - y };
  },
  // In verticale il riquadro è alto quanto serve: chi ha una stat in più da scegliere ha una fila in più
  altoSubstat(eroe) { const M = ASPETTO.substat; return 8 + 18 + 3 * (M.voce + 4) + 4 + 16 + Math.ceil(R.vociSubstat(eroe).length / M.colonne[1]) * (M.scelta + 3) + 4 + 16 + M.valori + 6 + 28 + 10 + M.tasto + 8; },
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
    this.casellaBase(f, { titolo: p.tVena('nome'), tinta: C.oro, sotto: sospesa ? [p.tVena('sospesa'), C.oro] : [this.su('rune', { numero: p.breve(p.progressi.rune) }), colore], bordo: C.bordo, disegna: (x, y) => f.icona(x + Math.floor((vl - 26) / 2), y + Math.floor((va - 26) / 2), icona, 2), azione: () => this.vai('vena'), tasto: [null, 'V'] });
  },
  senzaPezzi(c, eroe, { x, y, l }) {
    c.aCapo(this.su('vuoto', { chi: this.partita.nomeEroe(eroe) }), l - 24).forEach((r, i, { length }) => { c.testo(x + 12, y + 14 + i * 14, r); if (i === length - 1) c.bottone(x + 12, y + 14 + length * 14 + 12, Math.min(220, l - 24), ASPETTO.substat.tasto, this.su('negozio'), () => this.vai('negozio'), { vivo: true, icona: 'mischia' }); });
  },

  // --- Il pezzo scelto ---------------------------------------------------------
  // A sinistra il pezzo, le sue tre righe e che cosa può uscire; a destra la stat a cui si punta e il pulsante. In verticale uno sotto all'altro. Ogni parte ha il suo posto: scegliendo non si muove niente
  dettaglioSubstat(c, eroe, q, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto, stat } = this.sub, { slot } = D.gear[id], righe = R.substatDi(pr, id), sospeso = pr.tiro?.id === id && pr.tiro, addosso = pr.equip[eroe][slot] === id;
    const dentro = q.l - 24, l = verticale ? dentro : Math.floor(dentro * 0.505), x = q.x + 12, X = verticale ? x : x + l + 10, L = verticale ? dentro : dentro - l - 10, fondo = q.y + q.a - 8, tocca = scelta => { Object.assign(this.sub, scelta); this.rifai(); };
    let y = q.y + 8;
    const nome = p.t('gear.' + id), sotto = p.t('slot.' + slot), detto = addosso ? this.su('addosso', { slot: sotto }) : sotto, [vl, va] = ASPETTO.negozio.vetrina;
    if (verticale) {
      c.testo(x, y, c.aCapo(nome, l - c.larga(detto) - 8)[0], C.oro); c.testo(x + l - c.larga(detto), y, detto, addosso ? C.bene : C.tenue);
      y += 18;
    } else if (q.a >= 235 + M.palco) {        // c'è posto: il pezzo si vede in grande
      c.scheda(x, y, vl * 2 + 8, va * 2 + 8, C.fondo, addosso ? C.bene : C.bordo);
      this.disegnoGrande(c, id, x + 4, y + 4);
      const righe = c.aCapo(nome, l - vl * 2 - 20);
      righe.forEach((r, i) => c.testo(x + vl * 2 + 18, y + 6 + i * 14, r, C.oro));
      c.aCapo(detto, l - vl * 2 - 20).forEach((r, i) => c.testo(x + vl * 2 + 18, y + 8 + (righe.length + i) * 14, r, addosso ? C.bene : C.tenue));
      y += va * 2 + 18;
    } else {
      c.testo(x, y, c.aCapo(nome, l)[0], C.oro); c.testo(x, y + 14, detto, addosso ? C.bene : C.tenue);
      y += 32;
    }
    const cima = verticale ? null : q.a >= 235 + M.palco ? y : q.y + 8;
    // Le tre righe. Con un tiro in sospeso resta scelta quella
    const qui = sospeso ? sospeso.posto : posto;
    righe.forEach((r, i) => {
      const Y = y + i * (M.voce + 4), scelta = i === qui, nuova = this.uscito?.posto === i, bordo = nuova ? C.bene : scelta ? C.bordoVivo : C.bordo;
      c.scheda(x, Y, l, M.voce, nuova ? C.fatta : scelta ? C.scelta : C.scheda, bordo, c.fondo, scelta || nuova ? 2 : 1);
      this.scriviStat(c, x + 7, Y + Math.floor((M.voce - 15) / 2), l - 13, r);
      if (!sospeso) c.tocchi.push({ x, y: Y, l, a: M.voce, azione: () => tocca({ posto: i, stat: null }), tasto: i === (qui + 1) % righe.length ? [null, 'F'] : undefined });
    });
    y += righe.length * (M.voce + 4) + (verticale ? 4 : 6);
    if (sospeso) return this.daScegliereTiro(c, sospeso, righe[sospeso.posto], { x, y, l }, { x: X, y: verticale ? y + 24 : cima, l: L }, verticale);
    let Y = verticale ? y : cima;
    // La stat a cui si punta: quelle che non si possono dicono perché, le altre quanto danno
    c.testo(X, Y, this.su('punta'), C.tenue);
    Y += 16;
    const voci = R.vociSubstat(eroe), quante = M.colonne[+verticale], largo = Math.floor((L - (quante - 1) * 4) / quante), libera = k => ['rune', 'scelta', null].includes(R.bloccoTiro(pr, id, posto, k)), libere = voci.filter(libera), segue = libere[(libere.indexOf(stat) + 1) % libere.length];
    voci.forEach((k, i) => {
      const bx = X + i % quante * (largo + 4), by = Y + Math.floor(i / quante) * (M.scelta + 3), no = !libera(k), scelta = k === stat, posto2 = largo - 28;
      c.scheda(bx, by, largo, M.scelta, no ? C.spento : scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, c.fondo, scelta ? 2 : 1);
      c.icona(bx + 6, by + Math.floor((M.scelta - 13) / 2), M.icone[k]).setAlpha(no ? 0.45 : 1);
      c.testo(bx + 24, by + 4, this.statCorta(c, k, posto2), no ? C.tenue : scelta ? C.oro : C.testo);
      c.testo(bx + 24, by + 16, no ? this.su(R.bloccoTiro(pr, id, posto, k)) : D.substat.voci[k].map(n => p.cifra(n)).join('/') + '%', C.tenue);
      c.tocchi.push({ x: bx, y: by, l: largo, a: M.scelta, ferma: no, azione: () => tocca({ stat: k }), tasto: k === segue && k !== stat ? [null, 'D'] : undefined, angolo: true });
    });
    Y += Math.ceil(voci.length / quante) * (M.scelta + 3) + 4;
    if (verticale) y = Y;
    if (this.uscito) this.tiroUscito(c, x, y, l);
    else if (stat) this.valoriTiro(c, x, y, l); else c.aCapo(this.su('prima'), l).forEach((r, i) => c.testo(x, y + 2 + i * 14, r, C.tenue));
    if (verticale) Y = y + 16 + M.valori + 6;
    if (stat) this.possibilita(eroe).flatMap(([t, colore]) => c.aCapo(t, L).map(r => [r, colore])).forEach(([t, colore], i) => c.testo(X, Y + i * 14, t, colore));
    // Il pulsante, sempre nello stesso posto
    const blocco = stat && R.bloccoTiro(pr, id, posto, stat), altrove = !!pr.tiro, senza = pr.rune < 1, alto = verticale || q.a < 235 + M.palco ? fondo - M.tasto : Y + 28 + 14;
    const [testo, azione, come] = altrove ? [this.su('vaiSospeso'), () => { this.alSospeso(); this.rifai(); }, { vivo: true }] : senza ? [this.su('senzaRune'), () => this.vai('vena'), { vivo: true, icona: ASPETTO.valute.rune.icona }]
      : [this.su(stat ? 'tira' : 'scegliStat'), () => this.tiraStat(), { vivo: !!stat && !blocco, spento: !stat || !!blocco, icona: stat ? ASPETTO.valute.rune.icona : undefined }];
    c.bottone(X, alto, L, M.tasto, testo, azione, { ...come, tasto: 'sblocca' });
    this.prendiSubstat = come.spento ? () => Effetti.fai('no') : azione;
  },
  disegnoGrande(c, id, x, y) {
    const { per, slot } = D.gear[id], [vl, va] = ASPETTO.negozio.vetrina;
    if (ASPETTO.gear[per]?.[slot]) return this.disegnoPezzo(c, id, x, y, 2);
    return this.disegnoPezzo(c, id, x + Math.floor(vl / 2), y + Math.floor(va / 2));   // chi non ha il gear disegnato ha un'icona, già grande
  },
  statCorta(c, stat, largo) { const nome = this.nomeStat(stat); return c.larga(nome) > largo && TESTI[this.partita.lingua].grafica.substat.corti[stat] || nome; },
  // Icona, nome, valore e grado: il grado è un colore pieno, una parola e da uno a tre punti
  scriviStat(c, x, y, l, [stat, grado], colore = ASPETTO.colori.testo) {
    const M = ASPETTO.substat, valore = `+${this.partita.cifra(R.valoreSubstat(stat, grado))}%`, largo = this.largoGrado(c), fine = x + l - largo;
    c.icona(x, y, M.icone[stat]);
    c.testo(x + 18, y + 2, this.statCorta(c, stat, l - 18 - largo - c.larga(valore) - 12), colore);
    c.testo(fine - 6 - c.larga(valore), y + 2, valore, colore);
    this.targaGrado(c, fine, y, largo, grado);
  },
  largoGrado(c) { return Math.max(...D.substat.gradi.map((_, g) => c.larga(this.su('gradi.' + g)))) + 24; },
  targaGrado(c, x, y, l, grado, spenta = false) {
    const { fondo, testo } = ASPETTO.substat.gradi[grado], C = ASPETTO.colori, tinta = spenta ? C.bordo : testo, parola = this.su('gradi.' + grado), da = x + Math.floor((l - c.larga(parola) - (grado + 1) * 5 - 3) / 2);
    c.fondo.fillStyle(spenta ? C.spento : fondo); c.fondo.fillRect(x, y, l, 15);
    c.fondo.fillStyle(tinta);
    for (let i = 0; i <= grado; i++) c.fondo.fillRect(da + i * 5, y + 6, 3, 3);
    c.testo(da + (grado + 1) * 5 + 3, y + 2, parola, spenta ? C.tenue : testo);
  },
  // Che cosa può uscire: i tre valori, e quanto spesso
  valoriTiro(c, x, y, l) {
    const { id, posto, stat } = this.sub, C = ASPETTO.colori, { valori: a } = ASPETTO.substat, parti = this.gradiTiro(id, posto, stat), largo = Math.floor((l - 8) / 3);
    c.testo(x, y, this.su('seEsce', { stat: this.nomeStat(stat) }), C.tenue);
    parti.forEach((parte, g) => {
      const bx = x + g * (largo + 4), by = y + 16, valore = `+${this.partita.cifra(R.valoreSubstat(stat, g))}%`;
      c.scheda(bx, by, largo, a, parte ? C.scheda : C.spento, C.bordo);
      this.targaGrado(c, bx + 1, by + 1, largo - 2, g, !parte);
      c.centrata(bx, by + 19, largo, valore, parte ? C.testo : C.tenue);
      c.centrata(bx, by + 32, largo, `${this.partita.cifra(Math.round(parte * 100))}%`, C.tenue);
    });
  },
  // Quanto è probabile, e fra quanto è garantito: due righe
  possibilita() {
    const pr = this.partita.progressi, { id, posto, stat } = this.sub, C = ASPETTO.colori, grado = this.su('gradi.' + this.gradiTiro(id, posto, stat).findIndex(n => n > 0));
    if (R.substatDi(pr, id)[posto][0] === stat) return [[this.su('sale', { grado }), C.bene]];
    if (R.tiroSicuro(pr, id, posto, stat)) return [[this.su('sicura', { grado }), C.bene]];
    return [[this.su('possibilita', { percento: Math.round(D.substat.probabilita * 100), stat: this.nomeStat(stat) }), C.testo], [this.su('entro', { numero: D.substat.garanzia - (pr.substat[id]?.mancati || 0) }), C.tenue]];
  },
  // È uscita quella voluta: è già sul pezzo
  tiroUscito(c, x, y, l) {
    const C = ASPETTO.colori, { stat, grado, prima } = this.uscito;
    c.scheda(x, y, l, 16 + ASPETTO.substat.valori, C.fatta, C.bene, c.fondo, 2);
    c.testo(x + 8, y + 7, this.su('uscita'), C.bene);
    this.scriviStat(c, x + 8, y + 23, l - 16, [stat, grado]);
    c.testo(x + 8, y + 44, this.su('cera', { stat: this.statScritta(prima) }), C.tenue);
  },
  // Ne è uscita un'altra: le due a confronto e i due pulsanti, affiancati dove si è stretti in altezza. testo: dove va la frase, sotto alle righe
  daScegliereTiro(c, { stat, grado }, prima, testo, { x, y, l }, affianca) {
    const C = ASPETTO.colori, { tasto } = ASPETTO.substat;
    c.aCapo(this.voluta ? this.su('volevi', { stat: this.nomeStat(this.voluta) }) : this.su('decidi'), testo.l).forEach((r, i) => c.testo(testo.x, testo.y + 2 + i * 14, r));
    c.testo(x, y, this.su('altra'), C.oro);
    [[this.su('adesso'), prima], [this.su('nuova'), [stat, grado]]].forEach(([titolo, voce], i) => {
      const Y = y + 18 + i * 50;
      c.scheda(x, Y, l, 44, i ? C.scelta : C.scheda, i ? C.bordoVivo : C.bordo, c.fondo, i ? 2 : 1);
      c.testo(x + 8, Y + 6, titolo, i ? C.oro : C.tenue);
      this.scriviStat(c, x + 8, Y + 22, l - 16, voce);
    });
    const sotto = y + 130, largo = affianca ? Math.floor((l - 8) / 2) : l;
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
    if (k === 'v') return prendi(() => this.vai('vena'));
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
        f.fila([{ testo: this.v('riprendi'), vivo: true, azione: () => p.piano() }, { testo: this.v('abbandona'), azione: () => { this.dopoAbbandono = 'vena'; this.vai('abbandona'); } }], 34);
        f.y += 4;
      }
      f.colonne([
        () => f.carta({ titolo: p.tVena('premioTitolo'), icona, righe: [{ testo: p.tVena('premio'), piana: true, colore }, { testo: p.tVena('perdi'), piana: true }] }),
        () => f.carta({ titolo: p.tVena('comeTitolo'), icona: 'mischia', righe: [{ testo: p.tVena('come'), piana: true, colore: C.testo }, { testo: p.t('grafica.vena.zone', { elenco: R.zoneVena(pr).map(id => p.nomeRegione(id)).join(', ') }), piana: true }] })], 240);
      f.y += 4;
      if (this.puoSeconda('vena')) this.scegliTeam(f, p, 'vena', 'squadraVena'); else this.cartaSquadra(f, p, R.squadra(pr), 'squadraVena');
    }, 'villaggio', { x: 0, y: 37, l: F.largo, a: F.alto - 37 - piede });
    this.indietro = () => this.apriSubstat();
    const l = Math.min(360, F.largo - 16);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, F.alto - piede, F.largo, 1);
    c.bottone(Math.floor((F.largo - l) / 2), F.alto - piede + 6, l, piede - 12, p.tVena('entra'), () => this.entraVena(), { vivo: !sospesa, spento: sospesa, icona, tasto: 'entra' });
  },
  entraVena() { if (R.inCorso(this.partita.stato)) return Effetti.fai('no'); this.partita.entraVena(this.seconda('vena')); },

  // --- PROVVISORIO: finché non c'è la sala d'armi ("bottega") ---------------------------
  // Quando arriva: apriSubstat deve aprire la bottega sulla sezione delle substat; paginaSubstat, portaSubstat (chiamata dal fabbro in schermate.js) e questo tabBottega si tolgono,
  // con le voci "paginaSubstat" di valute.js (la bottega qui deve mostrare le rune) e di brani.js
  apriSubstat() { this.vai('paginaSubstat'); },
  paginaSubstat(f, p) {
    const area = {}, C = ASPETTO.colori, c = this.cornice, { stacco, alta } = ASPETTO.scheda.parti, nome = this.su('nome'), l = c.larga(nome) + 32;
    this.pagina(this.v('fabbro'), () => {
      const y = 37 + stacco;                  // la fila delle sezioni, con questa sola
      c.fondo.fillStyle(C.bordo); c.fondo.fillRect(8, y + alta - 1, p.stanza.formato.largo - 16, 1);
      c.fondo.fillStyle(C.scelta); c.fondo.fillRect(8, y, l, alta - 1);
      c.fondo.fillStyle(C.bordoVivo); c.fondo.fillRect(8, y + alta - 3, l, 3);
      c.testo(24, y + Math.floor((alta - 11) / 2) - 1, nome, C.oro);
      Object.assign(area, this.substat(f, p, y + alta));
    }, 'fabbro', area);
  },
  portaSubstat(f, p) {
    if (!R.substatAperte(p.progressi)) return;
    f.carta({ titolo: this.su('nome'), icona: ASPETTO.valute.rune.icona, conto: this.su('rune', { numero: p.breve(p.progressi.rune) }), righe: [{ testo: p.progressi.tiro ? this.su('sospeso') : this.su('porta'), piana: true, colore: p.progressi.tiro ? ASPETTO.colori.oro : undefined }], azione: () => this.apriSubstat() });
  },
});
// Se quella vera è già arrivata non la si tocca
Schermate.prototype.tabBottega ??= function (eroi, opzioni, cima) {
  const alto = this.altoTab();
  this.disegnaTab(eroi, alto, { ...opzioni, f: Object.assign(this.cornice, { x: 4, y: cima + 4, largo: this.partita.stanza.formato.largo - 8 }) });
  return cima + 4 + alto + 4;
};
