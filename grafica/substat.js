/* SUBSTAT: gli slot di ogni pezzo di gear e che cosa ci sta dentro, e la porta della Vena, da dove vengono le rune. È la pagina `nani`, la bottega nella miniera.
   Si legge in quest'ordine: di chi (le tab), quale pezzo (armi e armature, con cinque quadretti che dicono lo stato degli slot), quale slot, e solo allora che cosa se ne può fare, con il prezzo.
   Uno slot chiuso porta ad alzare il pezzo; in uno vuoto si sceglie la substat; di una che c'è si ritira il valore o la si cambia. Le rune che si hanno e la Vena stanno in un posto loro, sempre in vista.
   Le regole (R.scegliSubstat, R.ritiraSubstat, R.azzeraSubstat, R.iniziaVena) sono in prototipo/index.html, i numeri in DATI.substat e DATI.vena, le misure in ASPETTO.substat. */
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
  // Le substat di un pezzo in una riga, con le sigle perché sono tante e senza andare a capo tra una sigla e il suo valore: per la scheda e il negozio. Vuota se non lo si ha ancora, o se non c'è niente negli slot
  rigaSubstat(id) { const righe = R.substatPiene(R.substatDi(this.partita.progressi, id)); return righe.length ? this.su('riga', { elenco: righe.map(([stat, ...gradi]) => `${this.senzaSegno(this.su('sigle.' + stat))} ${this.valoreStat(stat, ...gradi)}`.replaceAll(' ', '\u00a0')).join(', ') }) : ''; },
  // I pezzi che ha, prima le armi e poi le armature. In ognuna quello che indossa, poi dal livello più alto
  pezziSubstat(eroe, quale = null) {
    const { equip, gear } = this.partita.progressi;
    return Object.keys(equip[eroe]).filter(slot => !quale || slot === quale).flatMap(slot => Object.keys(D.gear).filter(id => D.gear[id].per === eroe && D.gear[id].slot === slot && gear[id] > 0).sort((a, b) => (b === equip[eroe][slot]) - (a === equip[eroe][slot]) || gear[b] - gear[a]));
  },
  // Aprendo un pezzo è scelto il primo slot vuoto da riempire, se no il primo. cambia: si sta scegliendo che cosa mettere al posto di quella che c'è
  slotDaVedere(id) { const pr = this.partita.progressi, i = R.substatDi(pr, id).findIndex(([stat], posto) => !stat && R.slotAperto(pr, id, posto)); return { id, posto: Math.max(0, i), stat: null, cambia: false }; },
  // Ha addosso uno slot vuoto, e le rune per riempirlo
  daRiempire(eroe) { const pr = this.partita.progressi; return pr.rune >= D.substat.scegli && Object.values(pr.equip[eroe]).some(id => R.substatDi(pr, id).some(([stat], i) => !stat && R.slotAperto(pr, id, i))); },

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
    if (!pezzi.includes(this.sub?.id)) this.sub = pezzi.length ? this.slotDaVedere(pezzi[0]) : { id: null, posto: 0, stat: null };
    if (this.uscito && this.uscito.id !== this.sub.id) this.uscito = null;
    if (this.togliendo && (this.togliendo !== this.sub.id || R.bloccoAzzera(p.progressi, this.sub.id))) this.togliendo = null;
    this.tastiSubstat = { pezzi, voci: R.vociSubstat() };
    this.tastiPezzo = {};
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
    const poche = pezzi.length ? this.dettaglioSubstat(c, eroe, q, verticale) : this.senzaPezzi(c, eroe, q);
    this.allaVena(c, verticale ? { x: 0, y, l: F.largo, a: vena } : { x: 0, y: F.alto - vena, l: elenco.l, a: vena }, verticale, poche);
    return elenco;
  },
  // Quante rune si hanno, e dove se ne prendono. Si accende quando ne mancano per ciò che si sta guardando
  allaVena(c, { x, y, l, a }, inFila, poche) {
    const { partita: p } = this, C = ASPETTO.colori, { icona, colore } = ASPETTO.valute.rune, sospesa = R.inCorso(p.stato) && p.stato.vena, alto = 28, largo = inFila ? Math.min(180, Math.floor(l / 2)) : l - 16;
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(x, inFila ? y + a - 1 : y, l, 1);
    c.icona(x + 8, inFila ? y + 15 : y + 6, icona);
    c.testo(x + 25, inFila ? y + 17 : y + 8, this.su('rune', { numero: p.breve(p.progressi.rune) }), colore);
    c.bottone(x + l - 8 - largo, inFila ? y + 8 : y + a - alto - 7, largo, alto, sospesa ? p.tVena('sospesa') : this.su('vena'), () => this.apriVena('nani'), { vivo: !!poche, tasto: [null, 'V'] });
  },
  // In verticale il riquadro è alto quanto serve alla scelta di una substat, che è la parte più lunga: così non si muove mai
  altoSubstat(F) { const M = ASPETTO.substat, { voce, tra, scelta, valori } = this.misureSubstat(F); return 8 + 30 + D.substat.slot.length * (voce + tra) + 6 + 16 + Math.ceil(R.vociSubstat().length / M.colonne) * (scelta + 3) + 4 + 31 + valori + 11 + M.tasto + 8; },
  misureSubstat({ largo, alto }, posto) { const { misure, alto: da } = ASPETTO.substat; return alto > largo ? misure.verticale[+(alto >= da)] : misure.orizzontale[+posto]; },
  // Disegno, nome, livello e lo stato dei suoi slot
  casellaSubstat(f, id) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], { casella: { alta }, vetrina: [vl, va] } = ASPETTO.negozio, { x, y, largo: l } = f, scelta = id === this.sub.id, X = x + vl + 12, Y = y + Math.floor((alta - va - 2) / 2), fine = x + l - 7;
    const apri = () => { if (this.sub.id !== id) this.sub = this.slotDaVedere(id); this.rifai(); };
    f.scheda(x, y, l, alta, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, Y, vl + 2, va + 2, C.fondo, pr.equip[per][slot] === id ? C.bene : C.bordo);   // cornice verde: è addosso
    this.disegnoPezzo(f, id, x + 6, Y + 1);
    f.aCapo(p.t('gear.' + id), fine - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 7 + i * 13, r));
    f.testo(X, y + alta - 16, this.livelloPezzo(pr.gear[id]), C.tenue);
    this.quadrettiSlot(f, id, fine, y + alta - 11, fine - X - f.larga(this.livelloPezzo(R.dati.crescitaGear.tappe.at(-1).fino)) - 6);
    f.tocchi.push({ x, y, l, a: alta, azione: apri, primo: scelta, sopra: apri });
  },
  // Un quadretto per slot: pieno d'oro se c'è una substat, solo il bordo se è aperto e vuoto, spento se è chiuso. fine: dove finiscono; y: il loro centro
  quadrettiSlot(f, id, fine, y, largo) {
    const pr = this.partita.progressi, C = ASPETTO.colori, righe = R.substatDi(pr, id), n = righe.length, lato = Math.min(ASPETTO.substat.quadretto, Math.floor((largo - (n - 1) * 2) / n)), da = fine - n * lato - (n - 1) * 2, Y = y - Math.floor(lato / 2);
    righe.forEach(([stat], i) => {
      const X = da + i * (lato + 2), aperto = R.slotAperto(pr, id, i);
      f.fondo.fillStyle(aperto ? C.oro : C.bordo); f.fondo.fillRect(X, Y, lato, lato);
      if (aperto && !stat) { f.fondo.fillStyle(C.fondo); f.fondo.fillRect(X + 1, Y + 1, lato - 2, lato - 2); }
    });
  },
  senzaPezzi(c, eroe, { x, y, l }) {
    c.aCapo(this.su('nessuno', { chi: this.partita.nomeEroe(eroe) }), l - 24).forEach((r, i, { length }) => { c.testo(x + 12, y + 14 + i * 14, r); if (i === length - 1) c.bottone(x + 12, y + 14 + length * 14 + 12, Math.min(220, l - 24), ASPETTO.substat.tasto, this.su('negozio'), () => this.vai('negozio'), { vivo: true, icona: 'mischia' }); });
  },

  // --- Il pezzo scelto ---------------------------------------------------------
  // A sinistra il pezzo e i suoi cinque slot, che restano fermi; a destra solo quello che si può fare con lo slot scelto. In verticale uno sotto all'altro. Restituisce se per farlo mancano rune
  dettaglioSubstat(c, eroe, q, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto } = this.sub, { slot } = D.gear[id], righe = R.substatDi(pr, id), addosso = pr.equip[eroe][slot] === id, aperto = R.slotAperto(pr, id, posto), pieno = !!righe[posto][0];
    const dentro = q.l - 24, ampio = q.l >= M.palco[0] && q.a >= M.palco[1], mis = this.misureSubstat(p.stanza.formato, ampio), { voce, tra } = mis, l = verticale ? dentro : Math.floor(dentro * M.sinistra), x = q.x + 12, X = verticale ? x : x + l + 10, L = verticale ? dentro : dentro - l - 10, fondo = q.y + q.a - 8;
    let y = q.y + 8;
    // Alla pagina del pezzo, dove si alza: in alto a destra. Con uno slot chiuso ci porta già il pulsante grande
    const largoAlza = aperto ? c.larga(this.su('alza')) + 16 : 0, alPezzo = () => this.apriPezzo(id), alza = (X, Y) => { if (aperto) c.bottone(X, Y, largoAlza, 25, this.su('alza'), alPezzo, { tasto: [null, 'L'] }); };
    this.tastiPezzo.l = alPezzo;
    const nome = p.t('gear.' + id), livello = this.livelloPezzo(pr.gear[id]), detto = addosso ? this.v('indossato') : p.t('slot.' + slot), [vl, va] = ASPETTO.negozio.vetrina;
    const sotto = (X, Y) => { c.testo(X, Y, livello); c.testo(X + c.larga(livello) + 8, Y, detto, addosso ? C.bene : C.tenue); };
    if (verticale) {
      const largo = l - largoAlza - (aperto ? 6 : 0), m = this.mainStat(id), una = m ? c.larga(`${m.sigla} ${m.valore}`) : 0, sua = una * (una * 2 <= largo / 2 ? 2 : 1);   // la stat prende quanto le serve, ma in grande al massimo metà: il resto è del nome
      c.testo(x, y, c.aCapo(nome, largo - sua - 4)[0], C.oro); sotto(x, y + 14);
      this.scriviMain(c, id, x + largo - sua, y + 2, sua, true);
      alza(x + l - largoAlza, y);
      y += 30;
    } else if (ampio) {        // c'è posto: il pezzo si vede in grande
      const X = x + vl * 2 + 18;
      c.scheda(x, y, vl * 2 + 8, va * 2 + 8, C.fondo, addosso ? C.bene : C.bordo);
      this.disegnoGrande(c, id, x + 4, y + 4);
      const righe = c.aCapo(nome, l - vl * 2 - 24 - largoAlza);
      righe.forEach((r, i) => c.testo(X, y + 6 + i * 14, r, C.oro));
      sotto(X, y + 8 + righe.length * 14);
      this.scriviMain(c, id, X, y + va * 2 - 18, l - vl * 2 - 20);
      alza(x + l - largoAlza, y);
      y += va * 2 + 18;
    } else {
      c.testo(x, y, c.aCapo(nome, l)[0], C.oro); sotto(x, y + 14);
      this.scriviMain(c, id, x, y + 28, l - largoAlza - 6);
      alza(x + l - largoAlza, y + 20);
      y += 54;
    }
    const segni = righe.some(r => r.length > 2);
    righe.forEach((r, i) => {
      const Y = y + i * (voce + tra), scelta = i === posto, nuova = this.uscito?.posto === i && this.uscito.sale;
      c.scheda(x, Y, l, voce, nuova ? C.fatta : scelta ? C.scelta : C.scheda, nuova ? C.bene : scelta ? C.bordoVivo : C.bordo, c.fondo, scelta || nuova ? 2 : 1);
      this.scriviSlot(c, x + 7, Y + Math.floor((voce - 15) / 2), l - 13, id, i, segni, true);
      c.tocchi.push({ x, y: Y, l, a: voce, riga: i, azione: () => this.scegliSlot(i), tasto: i === (posto + 1) % righe.length ? [null, 'F'] : undefined, angolo: !verticale });   // di lato in mezzo alla riga c'è il valore
    });
    y += righe.length * (voce + tra) + 6;
    const area = { x: X, y: verticale ? y : q.y + 8, l: L, verticale, mis }, togli = !R.bloccoAzzera(pr, id) && !this.sub.cambia && !this.togliendo;
    if (togli) this.lasciaSubstat = () => this.togliSubstat();
    // Di lato "togli" sta in fondo alla colonna del pezzo. In verticale lo mette chi disegna sotto, dove c'è posto
    const via = (x, y, l, a = M.togli) => c.bottone(x, y, l, a, this.su('togli'), () => this.togliSubstat(), { tasto: 'indossa' });
    if (togli && !verticale) via(x, fondo - M.togli, l);
    area.via = togli && verticale ? via : null;
    if (this.togliendo) return this.confermaTogli(c, area);
    if (!aperto) return this.slotChiuso(c, area, alPezzo);
    return pieno && !this.sub.cambia ? this.slotPieno(c, area, righe[posto]) : this.scegliStat(c, area, righe[posto]);
  },
  scegliSlot(posto) { this.sub = { id: this.sub.id, posto, stat: null, cambia: false }; this.uscito = this.togliendo = null; this.rifai(); },
  // Uno slot su una riga: chiuso, vuoto o con la sua substat. segni: si lascia il posto per gli upgrade; invita: vuoto, dice anche che cosa fare
  scriviSlot(c, x, y, l, id, posto, segni, invita = false) {
    const pr = this.partita.progressi, C = ASPETTO.colori, riga = R.substatDi(pr, id)[posto], [stat, , ...presi] = riga, aperto = R.slotAperto(pr, id, posto), largo = segni ? ASPETTO.substat.segno + 4 : 0;
    if (segni && presi.length) this.targaUpgrade(c, x + l - largo + 4, y, largo - 4, presi.length);
    if (stat) return this.scriviStat(c, x, y, l - largo, riga);
    if (aperto) { c.scheda(x + 2, y + 3, 9, 9, C.fondo, C.oro); const detto = this.su('vuoto'); return void c.testo(x + 18, y + 2, invita && c.larga(detto) <= l - 18 - (presi.length ? largo : 0) ? detto : this.su('vuotoSolo'), C.oro); }
    c.icona(x, y + 1, 'cancello').setAlpha(0.45);
    c.testo(x + 18, y + 2, this.su('siApre', { livello: D.substat.slot[posto] }), C.tenue);
  },

  // --- Che cosa si può fare con lo slot scelto -----------------------------------
  slotChiuso(c, { x, y, l, verticale, via }, alPezzo) {
    const { id, posto } = this.sub, M = ASPETTO.substat;
    if (this.uscito?.tolte !== undefined) { this.dettoTolte(c, x, y); y += 20; }
    c.testo(x, y, this.su('siApre', { livello: D.substat.slot[posto] }), ASPETTO.colori.oro);
    let Y = this.righeSubstat(c, this.su('siApreCome'), x, y + 16, l) + 14;
    c.bottone(x, Y, l, M.tasto, this.su('alzaPezzo'), alPezzo, { vivo: true, tasto: 'sblocca' });
    this.prendiSubstat = alPezzo;
    if (via) via(x, Y + M.tasto + 12, l);
    return false;
  },
  // Quella che c'è: che cosa fa, o che cosa è appena uscito; i quattro valori, con il suo segnato; ritirarlo e cambiarla
  slotPieno(c, { x, y, l, verticale, mis, via }, riga) {
    const pr = this.partita.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto } = this.sub, [stat, grado] = riga, { gradi, scegli, ritira } = D.substat, blocco = R.bloccoRitiro(pr, id, posto), manca = blocco === 'rune';
    if (this.uscito) this.scriviUscito(c, x, y, l); else { c.testo(x, y, this.nomeStat(stat), C.oro); this.fraseStat(c, stat, x, y + 15, l); }
    y += 48;
    this.valoriTiro(c, x, y, l, mis.valori, riga, grado);
    y += mis.valori + 6;
    const sale = Math.round(gradi.slice(grado + 1).reduce((t, n) => t + n, 0) * 100);
    this.righeSubstat(c, blocco === 'massimo' ? this.su('massimo') : manca ? this.mancano(ritira) : this.su('sale', { percento: sale }), x, y, l, manca ? C.male : blocco ? C.bene : C.testo);
    y += (verticale ? 14 : 28) + 11;
    const tira = () => this.tiraValore(), cambia = () => { Object.assign(this.sub, { cambia: true, stat: null }); this.uscito = null; this.rifai(); }, largo = verticale ? Math.floor((l - 6) / 2) : l;
    this.bottoneRune(c, x, y, largo, this.su('ritira'), ritira, tira, { vivo: !blocco, spento: !!blocco, tasto: 'sblocca' });
    if (!verticale) y += M.tasto + 11;
    this.bottoneRune(c, verticale ? x + l - largo : x, y, largo, this.su('cambia'), scegli, cambia, { tasto: [null, 'C'] });
    this.prendiSubstat = blocco ? () => Effetti.fai('no') : tira;
    this.tastiPezzo.c = cambia;
    if (via) via(x, y + M.tasto + 11, l);
    return manca;
  },
  // Le sedici, spente quelle già sul pezzo; che cosa fa quella scelta e quanto può valere; mettila
  scegliStat(c, { x, y, l, verticale, mis, via }, riga) {
    const pr = this.partita.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id, posto, stat, cambia } = this.sub, { scegli } = D.substat, voci = R.vociSubstat(), libere = this.libereSubstat(), segue = libere[(libere.indexOf(stat) + 1) % libere.length], posti = this.colonneSubstat(c, voci, l), manca = pr.rune < scegli, { scelta: alta, valori } = mis;
    if (this.uscito?.tolte !== undefined) this.dettoTolte(c, x, y);
    else c.testo(x, y, manca ? this.mancano(scegli) : stat ? this.nomeStat(stat) : this.su('scegli'), manca ? C.male : C.oro);
    y += verticale ? 16 : 20;   // di lato le caselle sono strette: il tasto D sulla prima non deve coprire la scritta
    voci.forEach((k, i) => {
      const { da, largo, icona } = posti[i % M.colonne], bx = x + da, by = y + Math.floor(i / M.colonne) * (alta + 3), no = !libere.includes(k), scelta = k === stat, sigla = this.su('sigle.' + k), tx = bx + Math.floor((largo - c.larga(sigla) - (icona ? 16 : 0)) / 2), ty = by + Math.floor((alta - 11) / 2);
      c.scheda(bx, by, largo, alta, no ? C.spento : scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, c.fondo, scelta ? 2 : 1);
      if (icona) c.icona(tx, by + Math.floor((alta - 13) / 2), M.icone[k]).setAlpha(no ? 0.45 : 1);
      c.testo(tx + (icona ? 16 : 0), ty, sigla, no ? C.tenue : scelta ? C.oro : C.testo);
      c.tocchi.push({ x: bx, y: by, l: largo, a: alta, stat: k, ferma: no, azione: () => { this.sub.stat = k; this.uscito = null; this.rifai(); }, tasto: k === segue && k !== stat && largo >= 40 ? [null, 'D'] : undefined, angolo: true });
    });
    y += Math.ceil(voci.length / M.colonne) * (alta + 3) + 4;
    if (stat) this.fraseStat(c, stat, x, y, l); else this.righeSubstat(c, this.su('spente'), x, y, l, C.tenue);
    y += verticale ? 16 : 30;
    if (stat) c.testo(x, y, this.su('quanto'), C.tenue);
    y += 15;
    if (stat) this.valoriTiro(c, x, y, l, valori, [stat, 0, ...riga.slice(2)]);
    y += valori + 11;
    // Accanto: si rinuncia al cambio, o in verticale si tolgono tutte
    const smetti = () => { this.sub.cambia = false; this.sub.stat = null; this.rifai(); }, metti = () => this.mettiStat(), altro = cambia ? this.v('annulla') : via ? this.su('togli') : '', largo = altro ? c.larga(altro) + 16 : 0;
    const suo = l - (altro ? largo + 6 : 0), detto = stat ? this.su('metti', { stat: this.statCorta(c, stat, suo - 16 - c.larga(this.su('metti', { stat: '' }))) }) : this.su('mettiNulla');
    this.bottoneRune(c, x, y, suo, detto, scegli, metti, { vivo: !!stat && !manca, spento: !stat || manca, tasto: 'sblocca' });
    this.prendiSubstat = stat && !manca ? metti : () => Effetti.fai('no');
    if (cambia) { c.bottone(x + l - largo, y, largo, M.tasto, altro, smetti, { tasto: 'indossa' }); this.lasciaSubstat = smetti; } else if (via) via(x + l - largo, y, largo, M.tasto);
    return manca;
  },
  // Togliere chiede un secondo tocco: quante rune tornano e che cosa resta
  confermaTogli(c, { x, y, l }) {
    const pr = this.partita.progressi, C = ASPETTO.colori, M = ASPETTO.substat, { id } = this.sub, rune = R.rimborsoRune(pr, id), smetti = () => { this.togliendo = null; this.rifai(); }, si = () => this.togliSubstat(), largo = c.larga(this.v('annulla')) + 20;
    c.testo(x, y, this.su('togliTitolo'), C.oro);
    let Y = this.righeSubstat(c, rune ? this.su('togliTesto', { rune: this.quanteRune(rune), percento: Math.round(D.substat.rimborso * 100) }) : this.su('togliSenza'), x, y + 18, l, C.testo) + 6;
    Y = this.righeSubstat(c, this.su('togliResta'), x, Y, l) + 14;
    c.bottone(x, Y, l - largo - 6, M.tasto, this.su('togliSi'), si, { pericolo: true, tasto: 'indossa' });
    c.bottone(x + l - largo, Y, largo, M.tasto, this.v('annulla'), smetti, { tasto: 'sblocca' });
    Object.assign(this, { prendiSubstat: smetti, lasciaSubstat: si });
    return false;
  },
  dettoTolte(c, x, y) { const { tolte } = this.uscito; c.testo(x, y, tolte ? this.su('tolte', { rune: this.quanteRune(tolte) }) : this.su('tolteSenza'), ASPETTO.colori.bene); },
  // Un testo a capo. Restituisce dove finisce
  righeSubstat(c, testo, x, y, l, colore = ASPETTO.colori.tenue) { const righe = c.aCapo(testo, l); righe.forEach((r, i) => c.testo(x, y + i * 14, r, colore)); return y + righe.length * 14; },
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
  // Icona, nome, valore e grado: il grado è un colore pieno, una parola e, dove c'è posto, da uno a quattro punti. Il valore ha già dentro gli upgrade
  scriviStat(c, x, y, l, [stat, grado, ...presi], colore = ASPETTO.colori.testo) {
    const M = ASPETTO.substat, valore = this.valoreStat(stat, grado, ...presi), punti = l >= M.punti, largo = this.largoGrado(c, punti), fine = x + l - largo;
    c.icona(x, y, M.icone[stat]);
    c.testo(x + 18, y + 2, this.statCorta(c, stat, l - 18 - largo - c.larga(valore) - 12), colore);
    c.testo(fine - 6 - c.larga(valore), y + 2, valore, colore);
    this.targaGrado(c, fine, y, largo, grado, punti);
  },
  targaUpgrade(c, x, y, l, quanti) { const C = ASPETTO.colori; c.scheda(x, y, l, 15, C.fondo, C.oro); c.centrata(x, y + 2, l, `+${quanti}`, C.oro); },
  // Quanto serve alla scritta di ogni grado, con i suoi punti o senza
  largoGrado(c, punti) { return Math.max(...D.substat.gradi.map((_, g) => c.larga(this.su('gradi.' + g)) + (punti ? g * 5 + 8 : 0))) + 8; },
  targaGrado(c, x, y, l, grado, punti, spenta = false) {
    const { fondo, testo } = ASPETTO.substat.gradi[grado], C = ASPETTO.colori, tinta = spenta ? C.tenue : testo, parola = this.su('gradi.' + grado), prima = punti ? grado * 5 + 8 : 0, da = x + Math.floor((l - c.larga(parola) - prima) / 2);
    c.fondo.fillStyle(spenta ? C.spento : fondo); c.fondo.fillRect(x, y, l, 15);
    c.fondo.fillStyle(tinta);
    if (punti) for (let i = 0; i <= grado; i++) c.fondo.fillRect(da + i * 5, y + 6, 3, 3);
    c.testo(da + prima, y + 2, parola, tinta);
  },
  // I quattro valori possibili e quanto spesso escono, con gli upgrade dello slot già dentro. adesso: il grado che c'è, segnato; quelli sotto sono spenti, perché il valore non scende
  valoriTiro(c, x, y, l, a, [stat, , ...presi], adesso = -1) {
    const C = ASPETTO.colori, { gradi } = D.substat, largo = Math.floor((l - (gradi.length - 1) * 4) / gradi.length), punti = this.largoGrado(c, true) <= largo;
    gradi.forEach((parte, g) => {
      const bx = x + g * (largo + 4), qui = g === adesso, sotto = g < adesso;
      c.scheda(bx, y, largo, a, qui ? C.scelta : sotto ? C.spento : C.scheda, qui ? C.bordoVivo : C.bordo, c.fondo, qui ? 2 : 1);
      this.targaGrado(c, bx + 2, y + 2, largo - 4, g, punti, sotto);
      c.centrata(bx, y + 19, largo, this.valoreStat(stat, g, ...presi), sotto ? C.tenue : C.testo);
      c.centrata(bx, y + 32, largo, `${this.partita.cifra(Math.round(parte * 100))}%`, C.tenue);
    });
  },
  // Che cosa è uscito e com'era prima. Verde se è una substat nuova o un valore più alto
  scriviUscito(c, x, y, l) {
    const C = ASPETTO.colori, { stat, uscito, grado, prima, scelta, sale } = this.uscito, [era, gradoEra, ...presi] = prima, g = n => this.su('gradi.' + n);
    const con = (chiave, valori, k, ...gradi) => { const valore = this.valoreStat(k, ...gradi); return this.su(chiave, { ...valori, stat: `${this.statCorta(c, k, l - 16 - c.larga(this.su(chiave, { ...valori, stat: ' ' + valore })))} ${valore}` }); };   // il nome intero se ci sta, se no la sigla
    const righe = scelta ? [con('uscito', { grado: g(uscito) }, stat, grado, ...presi), era ? con('era', {}, era, gradoEra, ...presi) : this.su('eraVuoto')]
      : [this.su(sale ? 'salito' : 'resta', { uscito: g(uscito), prima: g(gradoEra) }), sale ? `${this.valoreStat(stat, gradoEra, ...presi)} → ${this.valoreStat(stat, grado, ...presi)}` : this.su('vale', { valore: this.valoreStat(stat, grado, ...presi) })];
    c.scheda(x, y, l, 42, sale ? C.fatta : C.scheda, sale ? C.bene : C.bordo, c.fondo, sale ? 2 : 1);
    c.testo(x + 8, y + 7, righe[0], sale ? C.bene : C.testo);
    c.testo(x + 8, y + 23, righe[1], C.tenue);
  },

  // --- Che cosa succede ----------------------------------------------------------
  // Un doppio tocco sul pulsante non deve spendere un'altra runa prima di aver letto che cosa è uscito. Lo usano anche il negozio e la pagina di un pezzo
  aspettaTiro() { return performance.now() < (this.quietaTiro || 0); },
  libereSubstat() { const pr = this.partita.progressi, { id, posto } = this.sub; return R.vociSubstat().filter(k => ['rune', null].includes(R.bloccoScelta(pr, id, posto, k))); },
  mettiStat() { this.tiraSlot(({ id, posto, stat }, seme) => stat && R.scegliSubstat(this.partita.progressi, id, posto, stat, seme), esito => ({ ...esito, uscito: esito.grado, scelta: true, sale: true })); },
  tiraValore() { this.tiraSlot(({ id, posto }, seme) => R.ritiraSubstat(this.partita.progressi, id, posto, seme), esito => ({ ...esito, sale: esito.grado > esito.prima[1] })); },
  tiraSlot(tira, racconta) {
    const { id, posto } = this.sub;
    if (this.aspettaTiro()) return;
    const esito = tira(this.sub, Math.floor(Math.random() * 2 ** 31));
    if (!esito) return Effetti.fai('no');
    this.quietaTiro = performance.now() + ASPETTO.substat.quiete;
    this.uscito = { id, posto, ...racconta(esito) };
    Object.assign(this.sub, { stat: null, cambia: false });
    Effetti.fai(this.uscito.sale ? 'sblocca' : 'carica');
    this.partita.salva();
    this.rifai();
    this.cursoreSu('sblocca');                // messa una substat il pulsante per ritirarla è altrove: il cursore del controller lo segue
  },
  // La prima volta chiede, la seconda toglie
  togliSubstat() {
    const pr = this.partita.progressi, { id } = this.sub, rune = R.rimborsoRune(pr, id);
    if (this.aspettaTiro()) return;
    if (R.bloccoAzzera(pr, id)) return Effetti.fai('no');
    this.quietaTiro = performance.now() + ASPETTO.substat.quiete;
    this.uscito = null;
    if (!this.togliendo) { this.togliendo = id; Effetti.fai('no', { storto: 0 }); this.rifai(); return this.cursoreSu('indossa'); }
    R.azzeraSubstat(pr, id);
    this.togliendo = null;
    this.sub = this.slotDaVedere(id);
    this.uscito = { id, tolte: rune };
    Effetti.fai('buff');
    this.partita.salva();
    this.rifai();
  },
  // Su e giù cambiano pezzo, F lo slot, A e D la substat da mettere, V porta alla Vena. C e L sono in tastiPezzo, Spazio e R in controller.js
  tastoSubstat(e) {
    if (!this.tastiSubstat || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const { pezzi } = this.tastiSubstat, pr = this.partita.progressi, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, { sub } = this, prendi = azione => { this.tasto = e; Effetti.tocco(azione); };
    if (k === 'v') return prendi(() => this.apriVena('nani'));
    if (!pezzi.length) return;
    const passo = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1 }[k], id = passo && pezzi[pezzi.indexOf(sub.id) + passo], verso = { a: -1, d: 1 }[k];
    if (id) return prendi(() => { this.sub = this.slotDaVedere(id); this.velocita = 0; this.rifai(); this.seguiScelta(); });
    if (k === 'f') return prendi(() => this.scegliSlot((sub.posto + 1) % R.substatDi(pr, sub.id).length));
    if (!verso || this.togliendo || !R.slotAperto(pr, sub.id, sub.posto) || (R.substatDi(pr, sub.id)[sub.posto][0] && !sub.cambia)) return;   // si sceglie solo dove si vedono le sedici
    const libere = this.libereSubstat(), qui = libere.indexOf(sub.stat);
    prendi(() => { sub.stat = libere[qui < 0 ? (verso > 0 ? 0 : libere.length - 1) : (qui + verso + libere.length) % libere.length]; this.uscito = null; this.rifai(); });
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
