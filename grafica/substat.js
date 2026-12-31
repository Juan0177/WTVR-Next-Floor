/* SUBSTAT: le stat in più che i nani aggiungono al gear, e la porta della Vena, da dove vengono le rune. È la pagina `nani`, la bottega nella miniera.
   Si legge in quest'ordine: di chi (le tab), quale pezzo (armi e armature), che cosa ha già, e che cosa aggiungergli. Un solo pulsante: aggiunge la stat scelta, o la mette al posto di quella toccata.
   Le regole (R.mettiSubstat, R.iniziaVena) sono in prototipo/index.html, i numeri in DATI.substat e DATI.vena, le misure in ASPETTO.substat. */
Object.assign(Schermate.prototype, {
  su(chiave, valori) { return this.partita.t('grafica.substat.' + chiave, valori); },
  nomeStat(stat) { return this.su('voci.' + stat); },
  // "+5%", o "+5" per quelle che sono punti
  valoreStat(stat) { return `+${this.partita.cifra(R.valoreSubstat(stat))}${R.substatFissa(stat) ? '' : '%'}`; },
  // Le statistiche di un personaggio che vengono solo dalle substat, in parole: "+15% resistenza effetti". Niente per le altre
  effettoSubstat(campo, valore) {
    const stat = { difesaPiu: 'difesa' }[campo] || ['difesaFissa', 'danniSkill', 'danniUlti', 'resistenza', 'rottura', 'cureRicevute'].find(k => k === campo);
    return stat && `${valore < 0 ? '−' : '+'}${this.partita.cifra(Math.abs(valore) * (R.substatFissa(stat) ? 1 : 100))}${R.substatFissa(stat) ? '' : '%'} ${this.senzaSegno(this.nomeStat(stat)).toLowerCase()}`;
  },
  // Accanto al valore il "%" del nome non serve: "Attacco +5%"
  senzaSegno(nome) { return nome.replace(/ ?%$/, ''); },
  // La resa, in percento: quanta vita o difesa diventa attacco. Da cento in su il decimale non serve. Chi sale e chi scende si arrotonda allo stesso modo
  tondaResa(n) { const quanto = Math.abs(n); return Math.sign(n) * (quanto < 100 ? Math.round(quanto * 10) / 10 : Math.round(quanto)); },
  scriveResa(n) { return this.partita.cifra(this.tondaResa(n)) + '%'; },
  siglaResa(eroe) { return this.su('rese.' + { vita: 'resaVita', difesa: 'resaDifesa' }[D.personaggi[eroe].scala]); },
  // Le substat di un pezzo in una riga, per la scheda e il negozio: con le sigle, e senza andare a capo tra una sigla e il suo valore. Vuota se non ne ha
  rigaSubstat(id) { const sue = R.substatDi(this.partita.progressi, id); return sue.length ? this.su('riga', { elenco: sue.map(k => `${this.senzaSegno(this.su('sigle.' + k))} ${this.valoreStat(k)}`.replaceAll(' ', '\u00a0')).join(', ') }) : ''; },
  // I pezzi che ha, prima le armi e poi le armature. In ognuna quello che indossa, poi dal livello più alto
  pezziSubstat(eroe, quale = null) {
    const { equip, gear } = this.partita.progressi;
    return Object.keys(equip[eroe]).filter(slot => !quale || slot === quale).flatMap(slot => Object.keys(D.gear).filter(id => D.gear[id].per === eroe && D.gear[id].slot === slot && gear[id] > 0).sort((a, b) => (b === equip[eroe][slot]) - (a === equip[eroe][slot]) || gear[b] - gear[a]));
  },
  // posto: la riga da sostituire, o null se si aggiunge in fondo. stat: quella scelta. nuova: la riga appena cambiata, in verde
  scegliPezzo(id) { this.sub = { id, posto: null, stat: null, nuova: null }; },
  pieno(id) { return R.substatDi(this.partita.progressi, id).length >= D.substat.posti; },
  // Ha addosso un pezzo con del posto, e le rune per aggiungere una substat
  daRiempire(eroe) { const pr = this.partita.progressi; return pr.rune >= D.substat.costo && Object.values(pr.equip[eroe]).some(id => pr.gear[id] > 0 && !this.pieno(id)); },

  // --- La bottega dei nani, nella miniera ------------------------------------------------------------
  nani(f, p) {
    const area = {};
    this.pagina(this.su('titolo'), () => Object.assign(area, this.substat(f, p, 37)), 'villaggio', area);
  },
  // Tutto lo spazio da "cima" in giù. Restituisce dove scorre l'elenco dei pezzi
  substat(f, p, cima) {
    const C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, M = ASPETTO.substat, verticale = F.alto > F.largo, eroi = this.presenti();
    if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
    const y = this.tabBottega(eroi, { segno: ASPETTO.valute.rune.colore, pronta: eroe => this.daRiempire(eroe), aperta: this.ramo, scegli: eroe => { this.ramo = eroe; this.scorre = 0; } }, cima), eroe = this.ramo, pezzi = this.pezziSubstat(eroe);
    if (!pezzi.includes(this.sub?.id)) this.scegliPezzo(pezzi[0] ?? null);
    this.tastiSubstat = { pezzi };
    const l = verticale ? F.largo : M.riquadro(F.largo), a = verticale ? this.altoSubstat(F) : F.alto - y, q = { x: F.largo - l, y: F.alto - a, l, a }, vena = M.vena[+verticale], elenco = verticale ? { x: 0, y: y + vena, l: F.largo, a: F.alto - y - a - vena } : { x: 0, y, l: F.largo - l, a: F.alto - y - vena };
    Object.assign(f, { x: 8, y: 8, largo: elenco.l - 16 });
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(q.x, q.y, q.l, q.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(q.x, q.y, verticale ? q.l : 1, verticale ? 1 : q.a);
    for (const slot of ['arma', 'armatura']) {
      const suoi = this.pezziSubstat(eroe, slot);
      if (!suoi.length) continue;
      this.sezione(f, this.b(slot));
      this.scaffale(f, suoi, id => this.casellaSubstat(f, id));
    }
    if (pezzi.length) this.dettaglioSubstat(c, eroe, q, verticale); else this.senzaPezzi(c, eroe, q);
    this.allaVena(c, verticale ? { x: 0, y, l: F.largo, a: vena } : { x: 0, y: F.alto - vena, l: elenco.l, a: vena }, verticale, pezzi.length > 0 && p.progressi.rune < D.substat.costo);
    return elenco;
  },
  // Quante rune si hanno, e dove se ne prendono. Si accende quando non bastano
  allaVena(c, { x, y, l, a }, inFila, poche) {
    const { partita: p } = this, C = ASPETTO.colori, { icona, colore } = ASPETTO.valute.rune, sospesa = R.inCorso(p.stato) && p.stato.vena, alto = 28, largo = inFila ? Math.min(180, Math.floor(l / 2)) : l - 16;
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(x, inFila ? y + a - 1 : y, l, 1);
    c.icona(x + 8, inFila ? y + 15 : y + 6, icona);
    c.testo(x + 25, inFila ? y + 17 : y + 8, this.su('rune', { numero: p.breve(p.progressi.rune) }), colore);
    c.bottone(x + l - 8 - largo, inFila ? y + 8 : y + a - alto - 7, largo, alto, sospesa ? p.tVena('sospesa') : this.su('vena'), () => this.apriVena('nani'), { vivo: poche, tasto: [null, 'V'] });
  },
  // In verticale il riquadro è alto quanto serve, sempre uguale: così non si muove mai
  altoSubstat(F) { const M = ASPETTO.substat, { voce, tra, scelta } = this.misureSubstat(F); return 8 + 46 + D.substat.posti * (voce + tra) + 6 + 16 + Math.ceil(R.vociSubstat().length / M.colonne) * (scelta + 3) + 3 + 34 + M.tasto + 8; },
  misureSubstat({ largo, alto }, ampio) { const { misure, alto: da } = ASPETTO.substat; return alto > largo ? misure.verticale[+(alto >= da)] : misure.orizzontale[+ampio]; },
  // Il livello, per i pezzi che ne hanno più di uno
  livelloSubstat(id) { return D.gear[id].livelli.length > 1 ? this.maiuscola(this.v('lvBreve', { livello: this.partita.progressi.gear[id] })) : ''; },
  // Disegno, nome, livello e quante substat ha
  casellaSubstat(f, id) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], { casella: { alta }, vetrina: [vl, va] } = ASPETTO.negozio, { x, y, largo: l } = f, scelta = id === this.sub.id, X = x + vl + 12, Y = y + Math.floor((alta - va - 2) / 2), fine = x + l - 7;
    const apri = () => { if (this.sub.id !== id) this.scegliPezzo(id); this.rifai(); };
    f.scheda(x, y, l, alta, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, Y, vl + 2, va + 2, C.fondo, pr.equip[per][slot] === id ? C.bene : C.bordo);   // cornice verde: è addosso
    this.disegnoPezzo(f, id, x + 6, Y + 1);
    f.aCapo(p.t('gear.' + id), fine - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 7 + i * 13, r));
    f.testo(X, y + alta - 16, this.livelloSubstat(id), C.tenue);
    this.quadrettiSubstat(f, id, fine, y + alta - 11);
    f.tocchi.push({ x, y, l, a: alta, azione: apri, primo: scelta, sopra: apri });
  },
  // Un quadretto per posto: pieno d'oro se c'è una substat, se no solo il bordo. fine: dove finiscono; y: il loro centro
  quadrettiSubstat(f, id, fine, y) {
    const C = ASPETTO.colori, quante = R.substatDi(this.partita.progressi, id).length, { posti } = D.substat, { quadretto: lato } = ASPETTO.substat, da = fine - posti * lato - (posti - 1) * 2, Y = y - Math.floor(lato / 2);
    for (let i = 0; i < posti; i++) {
      const X = da + i * (lato + 2);
      f.fondo.fillStyle(i < quante ? C.oro : C.tenue); f.fondo.fillRect(X, Y, lato, lato);
      if (i >= quante) { f.fondo.fillStyle(C.fondo); f.fondo.fillRect(X + 1, Y + 1, lato - 2, lato - 2); }
    }
  },
  senzaPezzi(c, eroe, { x, y, l }) {
    c.aCapo(this.su('nessuno', { chi: this.partita.nomeEroe(eroe) }), l - 24).forEach((r, i, { length }) => { c.testo(x + 12, y + 14 + i * 14, r); if (i === length - 1) c.bottone(x + 12, y + 14 + length * 14 + 12, Math.min(220, l - 24), ASPETTO.substat.tasto, this.su('negozio'), () => this.vai('negozio'), { vivo: true, icona: 'mischia' }); });
  },

  // --- Il pezzo scelto ---------------------------------------------------------
  // A sinistra il pezzo e le substat che ha, a destra quelle che si possono mettere. In verticale una parte sotto all'altra
  dettaglioSubstat(c, eroe, q, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { posti } = D.substat, { id, posto, nuova } = this.sub, { slot } = D.gear[id], sue = R.substatDi(pr, id), addosso = pr.equip[eroe][slot] === id;
    const dentro = q.l - 24, ampio = q.l >= M.palco[0] && q.a >= M.palco[1], mis = this.misureSubstat(p.stanza.formato, ampio), { voce, tra } = mis, l = verticale ? dentro : Math.floor(dentro * M.sinistra), x = q.x + 12, scala = ampio && !verticale ? 2 : 1, [vl, va] = ASPETTO.negozio.vetrina.map(n => n * scala), X = x + vl + 10, largo = l - vl - 10;
    let y = q.y + 8;
    c.scheda(x, y, vl + 2, va + 2, C.fondo, addosso ? C.bene : C.bordo);
    if (scala > 1) this.disegnoGrande(c, id, x + 1, y + 1); else this.disegnoPezzo(c, id, x + 1, y + 1);
    const livello = this.livelloSubstat(id), nome = c.aCapo(p.t('gear.' + id), largo).slice(0, scala > 1 ? 2 : 1), sotto = y + nome.length * 14;
    nome.forEach((r, i) => c.testo(X, y + i * 14, r, C.oro));
    c.testo(X, sotto, livello);
    c.testo(X + (livello ? c.larga(livello) + 8 : 0), sotto, addosso ? this.v('indossato') : p.t('slot.' + slot), addosso ? C.bene : C.tenue);
    c.testo(X, y + va - 10, this.su('quante', { numero: sue.length, posti }));
    y += va + 8;
    // Quelle che ha: toccandone una la si sostituisce, toccandola ancora ci si ripensa. I posti liberi sono solo un bordo
    const daScegliere = sue.length >= posti && posto === null, prossima = this.postoDopo();
    for (let i = 0; i < posti; i++) {
      const Y = y + i * (voce + tra), k = sue[i], scelta = i === posto, verde = i === nuova;
      c.scheda(x, Y, l, voce, verde ? C.fatta : scelta ? C.scelta : k ? C.scheda : C.spento, verde ? C.bene : scelta ? C.bordoVivo : k && daScegliere ? C.oro : C.bordo, c.fondo, verde || scelta ? 2 : 1);
      if (!k) continue;
      const valore = this.valoreStat(k), fine = x + l - 8, su = Y + Math.floor((voce - 15) / 2);
      c.icona(x + 7, su, M.icone[k]);
      c.testo(x + 25, su + 2, this.statCorta(c, k, l - 33 - c.larga(valore) - 8));
      c.testo(fine - c.larga(valore), su + 2, valore);
      c.tocchi.push({ x, y: Y, l, a: voce, riga: i, azione: () => this.scegliRiga(scelta ? null : i), tasto: i === prossima && !scelta ? [null, 'F'] : undefined });
    }
    this.scegliStat(c, verticale ? { x, y: y + posti * (voce + tra) + 6, l } : { x: x + l + 10, y: q.y + 8, l: dentro - l - 10 }, mis);
  },
  scegliRiga(posto) { Object.assign(this.sub, { posto, nuova: null }); this.rifai(); },
  // Con F: ogni riga, e poi di nuovo nessuna se c'è ancora posto per aggiungere
  postoDopo() { const { id, posto } = this.sub, n = R.substatDi(this.partita.progressi, id).length, dopo = posto === null ? 0 : posto + 1; return dopo < n ? dopo : n && this.pieno(id) ? 0 : null; },
  libereSubstat() { const sue = R.substatDi(this.partita.progressi, this.sub.id); return R.vociSubstat().filter(k => !sue.includes(k)); },

  // Le sedici, spente quelle già sul pezzo; che cosa fa quella scelta; il pulsante
  scegliStat(c, { x, y, l }, { scelta: alta }) {
    const pr = this.partita.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto, stat } = this.sub, { costo } = D.substat, voci = R.vociSubstat(), libere = this.libereSubstat(), segue = libere[(libere.indexOf(stat) + 1) % libere.length], posti = this.colonneSubstat(c, voci, l), manca = pr.rune < costo, pieno = this.pieno(id), togli = posto === null ? null : R.substatDi(pr, id)[posto];
    const con = (chiave, k, largo) => this.su(chiave, { stat: this.statCorta(c, k, largo - c.larga(this.su(chiave, { stat: '' }))) });   // il nome intero se ci sta, se no la sigla
    c.testo(x, y, manca ? this.mancano(costo) : togli ? con('alPosto', togli, l) : this.su(pieno ? 'pieno' : 'scegli'), manca ? C.male : C.oro);
    y += this.partita.stanza.formato.alto > this.partita.stanza.formato.largo ? 16 : 20;   // di lato le caselle sono strette: il tasto D sulla prima non deve coprire la scritta
    voci.forEach((k, i) => {
      const { da, largo, icona } = posti[i % M.colonne], bx = x + da, by = y + Math.floor(i / M.colonne) * (alta + 3), no = !libere.includes(k), scelta = k === stat, sigla = this.su('sigle.' + k), valore = this.valoreStat(k), lascia = icona ? 16 : 0, su = by + Math.floor((alta - 24) / 2);
      c.scheda(bx, by, largo, alta, no ? C.spento : scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, c.fondo, scelta ? 2 : 1);
      if (icona) c.icona(bx + 6, by + Math.floor((alta - 13) / 2), M.icone[k]).setAlpha(no ? 0.45 : 1);
      c.centrata(bx + lascia, su, largo - lascia, sigla, no ? C.tenue : scelta ? C.oro : C.testo);
      c.centrata(bx + lascia, su + 13, largo - lascia, valore, scelta ? C.testo : C.tenue);
      c.tocchi.push({ x: bx, y: by, l: largo, a: alta, stat: k, ferma: no, azione: () => { if (no) return Effetti.fai('no'); Object.assign(this.sub, { stat: k, nuova: null }); this.rifai(); }, tasto: k === segue && k !== stat ? [null, 'D'] : undefined, angolo: true });
    });
    y += Math.ceil(voci.length / M.colonne) * (alta + 3) + 3;
    if (stat) this.fraseStat(c, stat, x, y, l); else if (libere.length < voci.length) c.testo(x, y, this.su('spente'), C.tenue);
    y += this.partita.stanza.formato.alto > this.partita.stanza.formato.largo ? 34 : 50;
    const pronta = !!stat && !manca && (!pieno || togli), metti = () => this.mettiStat();
    this.bottoneRune(c, x, y, l, togli ? con('sostituisci', togli, l - 16) : this.su(pieno ? 'sostituisciNulla' : 'aggiungi'), costo, metti, { vivo: !!pronta, spento: !pronta, tasto: 'sblocca' });
    this.prendiSubstat = metti;
  },
  // Aggiunge la stat scelta, o la mette al posto della riga toccata. Dopo non ne resta scelta nessuna: un doppio tocco non spende altre rune
  mettiStat() {
    const pr = this.partita.progressi, { id, posto, stat } = this.sub, dove = posto ?? R.substatDi(pr, id).length;
    if (!stat || !R.mettiSubstat(pr, id, stat, dove)) return Effetti.fai('no');
    this.sub = { id, posto: null, stat: null, nuova: dove };
    Effetti.fai('sblocca');
    this.partita.salva();
    this.rifai();
  },
  quanteRune(n) { return n === 1 ? this.su('unaRuna') : this.su('tanteRune', { numero: this.partita.cifra(n) }); },
  mancano(costo) { const n = costo - this.partita.progressi.rune; return this.su(n === 1 ? 'mancaUna' : 'mancano', { numero: n }); },
  // Che cosa fa, e sotto quanto costa, con l'icona delle rune
  bottoneRune(c, x, y, l, testo, costo, azione, come) {
    const C = ASPETTO.colori, { icona, colore } = ASPETTO.valute.rune, { tasto: a } = ASPETTO.substat, quanto = this.quanteRune(costo), X = x + Math.floor((l - 16 - c.larga(quanto)) / 2), poche = this.partita.progressi.rune < costo;
    c.bottone(x, y, l, a, '', azione, come);
    c.centrata(x, y + 7, l, testo, come.spento ? C.tenue : C.testo);
    c.icona(X, y + 20, icona).setAlpha(come.spento ? 0.45 : 1);
    c.testo(X + 16, y + 21, quanto, poche ? C.male : come.spento ? C.tenue : colore);
  },
  disegnoGrande(c, id, x, y) {
    const { per, slot } = D.gear[id], [vl, va] = ASPETTO.negozio.vetrina;
    if (ASPETTO.gear[per]?.[slot]) return this.disegnoPezzo(c, id, x, y, 2);
    return this.disegnoPezzo(c, id, x + Math.floor(vl / 2), y + Math.floor(va / 2));   // chi non ha il gear disegnato ha un'icona, già grande
  },
  // Le colonne della scelta: uguali se ogni sigla ci sta, altrimenti ognuna larga quanto le serve, con lo stesso margine
  colonneSubstat(c, voci, l) {
    const { colonne: n, con } = ASPETTO.substat, utile = l - (n - 1) * 4, uguale = Math.floor(utile / n), serve = Array.from({ length: n }, (_, i) => Math.max(...voci.filter((_, j) => j % n === i).flatMap(k => [this.su('sigle.' + k), this.valoreStat(k)]).map(t => c.larga(t)))), pari = Math.max(...serve) + 10 <= uguale, avanza = Math.floor((utile - serve.reduce((t, s) => t + s, 0)) / n);
    let da = 0;
    return serve.map((s, i) => { const largo = i === n - 1 ? l - da : pari ? uguale : s + avanza, qui = { da, largo, icona: pari && Math.max(...serve) + con <= uguale }; da += largo + 4; return qui; });
  },
  // Nome e valore, e che cosa fa su quel pezzo. A chi scala su vita o difesa quella dà anche attacco, e quelle d'attacco non fanno niente: in rosso
  fraseStat(c, stat, x, y, l) {
    const { scala, ruolo } = D.personaggi[D.gear[this.sub.id].per], sue = scala && TESTI[this.partita.lingua].grafica.substat.frasiScala[scala], inutile = sue && stat.startsWith('attacco'), cura = ruolo === 'healer' && sue?.[stat + 'Cura'] ? 'Cura' : '';
    c.testo(x, y, `${this.senzaSegno(this.nomeStat(stat))} ${this.valoreStat(stat)}`, ASPETTO.colori.oro);
    c.aCapo(this.su(sue?.[stat] ? `frasiScala.${scala}.${stat}${cura}` : 'frasi.' + stat), l).forEach((r, i) => c.testo(x, y + 14 + i * 14, r, inutile ? ASPETTO.colori.male : undefined));
  },
  statCorta(c, stat, largo) { const nome = this.senzaSegno(this.nomeStat(stat)); return c.larga(nome) > largo ? this.senzaSegno(this.su('sigle.' + stat)) : nome; },
  // Su e giù cambiano pezzo, F la riga da sostituire, A e D la substat da mettere, V porta alla Vena. Spazio è in controller.js
  tastoSubstat(e) {
    if (!this.tastiSubstat || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const { pezzi } = this.tastiSubstat, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, { sub } = this, prendi = azione => { this.tasto = e; Effetti.tocco(azione); };
    if (k === 'v') return prendi(() => this.apriVena('nani'));
    if (!pezzi.length) return;
    const passo = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1 }[k], id = passo && pezzi[pezzi.indexOf(sub.id) + passo], verso = { a: -1, d: 1 }[k];
    if (id) return prendi(() => { this.scegliPezzo(id); this.velocita = 0; this.rifai(); this.seguiScelta(); });
    if (k === 'f') return prendi(() => this.scegliRiga(this.postoDopo()));
    if (!verso) return;
    const libere = this.libereSubstat(), qui = libere.indexOf(sub.stat);
    prendi(() => { Object.assign(sub, { stat: libere[qui < 0 ? (verso > 0 ? 0 : libere.length - 1) : (qui + verso + libere.length) % libere.length], nuova: null }); this.rifai(); });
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
        () => f.carta({ titolo: p.tVena('premioTitolo'), icona, righe: [{ testo: p.tVena('premio'), piana: true, colore }, { testo: p.tVena('uso'), piana: true, colore: C.testo }, { testo: p.tVena('perdi'), piana: true }] }),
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
