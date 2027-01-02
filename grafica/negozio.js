/* NEGOZIO: il gear di un personaggio, le armi da una parte e le armature dall'altra. Ogni pezzo è una casella uguale alle altre: disegno, nome, livello e prezzo.
   Tutto il resto si legge solo di quello scelto, in un riquadro fermo: di lato in orizzontale, in basso in verticale. Da lì si compra e si indossa.
   In fondo i pezzi dei boss non ancora trovati: solo la sagoma grigia, e chi li ha. Misure in ASPETTO.negozio. */
Object.assign(Schermate.prototype, {
  negozio(f, p) {
    const pr = p.progressi, { elenco, quadro } = this.postiBanco(41 + this.altoTab());
    this.paginaTab(this.v('negozio'), { segno: ASPETTO.colori.oro, pronta: eroe => R.inNegozio(pr, eroe).some(id => this.conviene(id)) }, eroe => {
      this.banco(f, eroe, R.inNegozio(pr, eroe), quadro, () => this.pezziUnici(f, eroe), this.daTrovare(eroe));
    }, elenco);
  },
  // L'area di Ribalta che ferma il prossimo livello di un pezzo della gilda, o null. Gli altri aspettano una zona della torre, e lì non si dice
  areaPezzo(id) { const { progressi: pr } = this.partita, dopo = D.gear[id].livelli[pr.gear[id]]?.dopo; return dopo && !R.prossimoLivello(pr, id) ? R.areaPer(pr, D.gear[id].per, dopo) : null; },
  conviene(id) { const { progressi: pr } = this.partita; return R.prossimoLivello(pr, id)?.prezzo <= pr.oro; },   // si può comprare subito
  // Dove stanno l'elenco e il pezzo scelto, da quell'altezza in giù. daLato: da dove comincia il secondo in orizzontale, se non è la stessa
  postiBanco(cima, daLato = cima) {
    const F = this.partita.stanza.formato, verticale = F.alto > F.largo, { sotto } = ASPETTO.negozio, lato = ASPETTO.negozio.lato(F.largo);
    return verticale ? { elenco: { x: 0, y: cima, l: F.largo, a: F.alto - cima - sotto }, quadro: { x: 0, y: F.alto - sotto, l: F.largo, a: sotto } }
                     : { elenco: { x: 0, y: cima, l: F.largo - lato, a: F.alto - cima }, quadro: { x: F.largo - lato, y: daLato, l: lato, a: F.alto - daLato } };
  },
  // I pezzi in vendita per quel personaggio, e in un riquadro fermo quello scelto. Lo usa anche la sala d'armi (bottega.js), con altri pezzi. sotto: che cosa disegnare in fondo all'elenco, e quali altri pezzi si possono scegliere lì
  banco(f, eroe, pezzi, q, sotto = () => {}, altri = []) {
    const { cornice: c } = this, pr = this.partita.progressi, C = ASPETTO.colori, F = this.partita.stanza.formato, verticale = F.alto > F.largo, addosso = id => Object.values(pr.equip[eroe]).includes(id), perSlot = ['arma', 'armatura'].map(slot => [slot, pezzi.filter(id => D.gear[id].slot === slot)]).filter(([, suoi]) => suoi.length);
    this.elencoPezzi = [...perSlot.flatMap(([, suoi]) => suoi), ...altri];
    if (!this.elencoPezzi.includes(this.pezzo)) this.pezzo = this.daScegliere(eroe, pezzi);
    if (this.daConfermare !== this.pezzo) this.daConfermare = null;   // si è scelto altro: la domanda non vale più
    if (!verticale) f.largo = q.x - 16;
    for (const [slot, suoi] of perSlot) {
      this.sezione(f, this.b(slot));
      this.scaffale(f, suoi, id => this.casella(f, id, addosso(id), this.conviene(id)));
    }
    sotto();
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(q.x, q.y, q.l, q.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(q.x, q.y, verticale ? q.l : 1, verticale ? 1 : q.a);
    this[this.nonTrovato(this.pezzo) ? 'dettaglioIgnoto' : 'dettaglio'](c, this.pezzo, { x: q.x + 8, y: q.y + 8, l: q.l - 16, a: q.a - 14 }, verticale);
  },
  // Che cosa si trova scelto entrando o cambiando tab: ciò che indossa e si può potenziare, poi ciò che migliora, se no quello che ha addosso o che va con la sua ulti. Mai un pezzo peggiore, se ce n'è un altro
  daScegliere(eroe, pezzi) {
    const { progressi: pr } = this.partita, { arma, armatura } = pr.equip[eroe], suoi = [arma, armatura], comprabili = pezzi.filter(id => this.conviene(id));
    return comprabili.find(id => suoi.includes(id)) || comprabili.find(id => this.confrontoPezzo(id).esito === 'meglio') || suoi.find(id => pezzi.includes(id)) || pezzi.find(id => R.serveAdesso(pr, id)) || pezzi[0];
  },
  b(chiave, valori) { return this.partita.t('grafica.bottega.' + chiave, valori); },

  // Caselle tutte uguali, in righe. Le colonne sono le stesse per armi e armature
  scaffale(f, voci, disegna, { minima, massima, alta } = ASPETTO.negozio.casella) {
    const { x, largo } = f, quante = Math.max(1, Math.floor((largo + 6) / (minima + 6))), l = Math.min(massima, Math.floor((largo - (quante - 1) * 6) / quante)), { y } = f;
    voci.forEach((id, i) => { Object.assign(f, { x: x + i % quante * (l + 6), y: y + Math.floor(i / quante) * (alta + 6), largo: l }); disegna(id); });
    Object.assign(f, { x, largo, y: y + Math.ceil(voci.length / quante) * (alta + 6) + 6 });
  },
  casella(f, id, addosso, conviene) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { casella: { alta }, vetrina: [vl, va] } = ASPETTO.negozio, { x, y, largo: l } = f, scelta = id === this.pezzo;
    const prossimo = R.prossimoLivello(pr, id), livello = pr.gear[id], massimo = R.livelloMassimo(pr, id), X = x + vl + 12, fine = x + l - 7;
    f.scheda(x, y, l, alta, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, y + Math.floor((alta - va - 2) / 2), vl + 2, va + 2, C.fondo, addosso ? C.bene : C.bordo);   // cornice verde: è addosso
    this.disegnoPezzo(f, id, x + 6, y + Math.floor((alta - va) / 2));
    this.segnoUlti(f, id, x + 5 + vl + 2, y + Math.floor((alta - va - 2) / 2) + va + 2);
    f.aCapo(p.t('gear.' + id), fine - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 7 + i * 13, r, prossimo || scelta ? C.testo : C.tenue));
    f.testo(X, y + alta - 16, this.b('livello', { livello, massimo }), C.tenue);
    if (prossimo) {
      const prezzo = p.breve(prossimo.prezzo), largo = f.larga(prezzo);
      f.testo(fine - largo, y + alta - 16, prezzo, conviene ? C.oro : C.tenue);
      f.icona(fine - largo - 15, y + alta - 18, 'oro').setAlpha(conviene ? 1 : 0.45);
    } else if (this.areaPezzo(id)) { const area = p.t(`regioni.${this.areaPezzo(id)}.breve`), l = fine - X - f.larga(this.b('livello', { livello, massimo })) - 8; f.testo(fine - f.larga(area), y + alta - 16, f.larga(area) <= l ? area : '', C.tenue); }
    else f.testo(fine - f.larga(this.b('massimo')), y + alta - 16, this.b('massimo'), C.bene);
    const apri = () => { this.pezzo = id; this.rifai(); };
    f.tocchi.push({ x, y, l, a: alta, azione: apri, primo: scelta, sopra: apri, conferma: conviene && (() => this.compraPezzo(id)) });   // con il controller basta passarci sopra per leggerlo
  },
  // Il pezzo com'è al suo livello. Chi non ha il gear disegnato addosso mostra la sua icona
  disegnoPezzo(f, id, x, y, scala = 1) {
    const { per, slot } = D.gear[id], [vl, va] = ASPETTO.negozio.vetrina, foglio = Vestiti.pezzo(ASPETTO.gear[per]?.[slot] || {}, id, this.partita.progressi.gear[id]), figura = foglio && Vestiti.vetrina(this.textures, foglio, ASPETTO.unita[per], slot, vl, va);
    if (figura) { const o = this.add.image(x, y, figura).setOrigin(0).setScale(scala); f.pezzi.add(o); return o; }
    return f.icona(x + Math.floor((vl - 26) / 2), y + Math.floor((va - 26) / 2), ASPETTO.icone.nomi.includes(id) ? id : slot === 'arma' ? aspettoDi(per).icona || aspettoDi(per).modo : 'corazza', 2);
  },
  // Il gear per le ulti ha in un angolo del disegno l'icona della sua, la stessa della scheda: d'oro il bordo se chi lo porta ha quella, spenta se ne ha un'altra. x, y: l'angolo in basso a destra
  segnoUlti(f, id, x, y) {
    const { ulti, inDue } = D.gear[id], C = ASPETTO.colori, lato = 17;
    if (!ulti && !inDue) return;
    const serve = R.serveAdesso(this.partita.progressi, id), g = ulti ? ASPETTO.mosse[ulti].icona : ASPETTO.negozio.inDue;
    const sopra = this.add.graphics();        // il disegno del pezzo sta sopra al fondo del foglio: questo deve stare sopra al disegno
    f.pezzi.add(sopra);
    f.scheda(x - lato, y - lato, lato, lato, C.spento, serve ? C.oro : C.bordo, sopra);
    f.icona(x - lato + 2, y - lato + 2, g).setAlpha(serve ? 1 : 0.45);
  },
  // "Per Frana", con il nome corto dove quello intero non ci sta
  perUlti(f, id, largo) {
    const { ulti, inDue } = D.gear[id], { partita: p } = this, t = nome => p.t('gearUlti.per', { ulti: nome }), intero = ulti && t(p.nomeMossa(ulti));
    if (inDue) return p.t('gearUlti.perInDue');
    return ulti && (f.larga(intero) > largo ? t(this.nomeUltiCorto(ulti)) : intero);
  },
  // I pezzi dei boss non si comprano: quanti ne ha trovati, e quelli che mancano, solo delle zone già aperte
  uniciAperti(eroe) { return R.regioniAperte(this.partita.progressi).flatMap(R.uniciDi).filter(id => D.gear[id].per === eroe); },
  nonTrovato(id) { return !!D.gear[id].unico && !this.partita.progressi.gear[id]; },
  daTrovare(eroe) { return this.uniciAperti(eroe).filter(id => this.nonTrovato(id)); },
  chiLoHa(id) { return this.partita.t(`regioni.${D.gear[id].unico}.capo`); },
  pezziUnici(f, eroe) {
    const suoi = this.uniciAperti(eroe), mancano = this.daTrovare(eroe);
    if (!suoi.length) return;
    this.sezione(f, this.b('unici'), `${suoi.length - mancano.length}/${suoi.length}`);
    if (mancano.length) this.scaffale(f, mancano, id => this.casellaIgnota(f, id)); else f.paragrafo(this.b('uniciTutti'));
  },
  // Come il sesto della gilda finché non lo si trova: la sagoma e tre punti di domanda. Sotto, il boss che ce l'ha
  casellaIgnota(f, id) {
    const C = ASPETTO.colori, { casella: { alta }, vetrina: [vl, va] } = ASPETTO.negozio, { x, y, largo: l } = f, scelta = id === this.pezzo, X = x + vl + 12;
    f.scheda(x, y, l, alta, C.spento, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, y + Math.floor((alta - va - 2) / 2), vl + 2, va + 2, C.fondo, C.bordo);
    this.sagomaPezzo(f, id, x + 6, y + Math.floor((alta - va) / 2));
    f.testo(X, y + 7, '???', C.tenue);
    f.aCapo(this.chiLoHa(id), x + l - 7 - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 21 + i * 13, r, C.tenue));
    const apri = () => { this.pezzo = id; this.rifai(); };
    f.tocchi.push({ x, y, l, a: alta, azione: apri, primo: scelta, sopra: apri });
  },
  sagomaPezzo(f, id, x, y, scala = 1) { this.disegnoPezzo(f, id, x, y, scala).setTint(ASPETTO.negozio.grigio).setTintMode(Phaser.TintModes?.FILL); },

  // --- Il pezzo scelto ----------------------------------------------------
  // Che cosa cambia con il livello che si compra, o indossandolo se è già completo. Il confronto è con ciò che ha addosso adesso.
  // esito: 'meglio' se qualcosa sale e niente scende, ulti comprese; 'peggiore' se scende e basta; 'incerto' se è uno scambio, o se adesso non cambia niente
  // livello: a quale lo si guarda, se non è il prossimo
  confrontoPezzo(id, livello = R.livelloInVendita(this.partita.progressi, id) || this.partita.progressi.gear[id]) {
    const pr = this.partita.progressi, { per, slot } = D.gear[id], dopo = structuredClone(pr);
    dopo.gear[id] = livello;
    R.equipaggia(dopo, id);
    const [a, b] = [pr, dopo].map(x => this.statisticheDi(x, per)), cambia = k => Math.round((b[k] - a[k]) * 100) / 100;
    const scrive = (k, n) => (k === 'resa' ? this.scriveResa(n) : (k === 'dannoCritico' ? 'x' : '') + this.partita.cifra(n) + (k === 'critico' ? '%' : ''));
    const suo = pr.equip[per][slot], ulti = this.effettoUlti(id, { corto: true }), ultiPersa = suo === id ? '' : this.effettoUlti(suo, { perso: true, corto: true });
    const principali = [...this.principaliDi(per), 'resa'], altri = this.altriEffetti(a), voci = [...principali, ...altri], sale = voci.some(k => cambia(k) > 0) || (suo !== id && !!ulti && R.serveAdesso(pr, id)), scende = voci.some(k => cambia(k) < 0) || !!ultiPersa;
    return { livello, slot, esito: sale && !scende ? 'meglio' : scende && !sale && !ulti ? 'peggiore' : 'incerto', numeri: principali.filter(cambia).map(k => ({ nome: k, scritto: k === 'resa' ? this.siglaResa(per) : this.s(k), prima: scrive(k, a[k]), dopo: scrive(k, b[k]), sale: cambia(k) > 0 })),
      speciali: this.vociGear(id, livello, ['attacco', 'vita', 'difesa', 'resaVita', 'resaDifesa']), ulti, ultiPersa, persi: altri.filter(k => cambia(k) < 0).map(k => this.cambioGear(k, a[k], b[k])) };
  },
  dettaglio(c, id, { x, y, l, a }, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], prossimo = R.prossimoLivello(pr, id), massimo = R.livelloMassimo(pr, id), adesso = pr.gear[id];
    const max = this.finoMaxPezzo(id), chiede = this.daConfermare === id && this.chiede(id, this.tuttiInsieme ? max?.livello : undefined), tutti = chiede && this.tuttiInsieme;   // tutti: la domanda è sul Max
    const suo = pr.equip[per][slot], addosso = suo === id, q = this.confrontoPezzo(id, tutti ? max.livello : undefined), manca = prossimo ? prossimo.prezzo - pr.oro : 0, siMette = !addosso && R.possiede(pr, id);
    // In basso, sempre nello stesso posto: compra e indossa
    const { palco, stretto: minima, tasti: [alto, basso] } = ASPETTO.negozio, voci = [prossimo && { testo: manca > 0 ? this.v('manca', { prezzo: prossimo.prezzo, manca }) : tutti ? this.b(q.esito + 'Max', { livello: max.livello, prezzo: max.costo.oro }) : chiede ? this.b(q.esito, prossimo) : this.v('compra', prossimo), azione: () => this.compraPezzo(id, tutti), come: { icona: manca > 0 ? undefined : 'oro', vivo: manca <= 0, spento: manca > 0, tasto: tutti ? 'massimo' : 'sblocca' } },
      siMette && { testo: this.b('indossa'), azione: () => this.indossaPezzo(id), come: { tasto: 'indossa', vivo: !prossimo } }].filter(Boolean);
    const affianca = max && !chiede;          // il Max sta accanto a compra. Quando il pulsante fa la domanda si prende tutta la riga, e resta solo quella
    const mette = (v, X, l, h) => {
      if (v !== voci[0] || !affianca) return c.bottone(X, fondo, l, h, v.testo, v.azione, v.come);
      const testo = this.l('max', max), largo = c.largoLivelli(testo, max.costo), resta = l - largo - 6;
      c.bottone(X, fondo, resta, h, v.testo, v.azione, { ...v.come, icona: c.larga(v.testo) + 18 + 16 <= resta ? 'oro' : undefined });
      c.bottoneLivelli(X + resta + 6, fondo, largo, h, testo, max.costo, max.azione, { tasto: 'massimo' });
    };
    if (max) this.prendiMax = max.azione;
    let fondo = y + a;
    if (verticale) {
      const stretto = affianca ? 84 : 104, largo = voci.length > 1 ? [l - stretto - 6, stretto] : [l];
      if (voci.length) fondo -= alto;
      voci.forEach((v, i) => mette(v, x + (i ? l - stretto : 0), largo[i], alto));
    } else [...voci].reverse().forEach(v => { const h = v.come.tasto === 'indossa' ? basso : alto; fondo -= h; mette(v, x, l, h); fondo -= 6; });
    // Le righe si contano prima: al personaggio va lo spazio che resta, meno quello del nome del tasto che sporge dal pulsante
    const righe = [], scrivi = (frase, colore) => {   // con le parole da spiegare sottolineate
      const { testo, ids } = Glossario.segna(frase, p.lingua, { mosse: false, tranne: p.t('gear.' + id), visti: c.visti, chi: D.gear[id].per });
      for (const r of c.aCapo(testo, l)) { const { pulita, parole } = Glossario.leggi(r, ids); righe.push([pulita, colore, parole]); }
    };
    if (q.numeri.length) righe.push([addosso ? this.b('conLivello', { livello: q.livello }) : c.aCapo(this.b('alPosto', { pezzo: p.t('gear.' + suo) }), l)[0], C.tenue], ...q.numeri);
    const spenta = this.ultiNonPortata(id);
    if (q.speciali.length) scrivi(q.speciali.join(', '), C.testo); else if (!q.numeri.length && !q.ulti) scrivi(this.effetti(id, q.livello), C.testo);
    if (q.ulti) scrivi(this.maiuscola(q.ulti), spenta ? C.tenue : C.bene);
    if (spenta) scrivi(spenta, C.tenue);
    if (this.areaPezzo(id)) scrivi(this.v('richiedeRegione', { regione: p.nomeRegione(this.areaPezzo(id)) }), C.oro);
    if (q.persi.length) scrivi(q.persi.join(', '), C.male);
    if (q.ultiPersa) {                        // per ultima: dove non ci sta tutta si dice solo di quale ulti
      const posto = Math.floor((fondo - y - 12 - palco[0]) / 14) - righe.length, { ulti } = D.gear[suo];
      scrivi(this.maiuscola(!ulti || c.aCapo(q.ultiPersa, l).length <= posto ? q.ultiPersa : p.t('gearUlti.persoCorto', { ulti: this.nomeUltiCorto(ulti) })), C.male);
    }
    const posti = Math.floor((fondo - y - 18 - palco[0]) / 14), resa = righe.findIndex(r => r.nome === 'resa'), sub = c.aCapo(this.rigaSubstat(id), l);   // le sue substat, solo dove avanza spazio
    if (righe.length > posti && resa >= 0) righe.splice(resa, 1);   // dove è stretto basta l'attacco, che la conta già
    if (sub[0] && righe.length + sub.length <= posti) righe.push(...sub.map(r => [r, C.tenue]));
    const h = Math.max(righe.length > posti ? minima : palco[0], Math.min(palco[1], fondo - y - righe.length * 14 - 18)), largo = Math.floor(l * 0.4);
    this.indossoProva(c, id, q.livello, x, y, largo, h);
    // Accanto: che cos'è e a che livello sta
    const X = x + largo + 8, L = l - largo - 8, nome = c.aCapo(p.t('gear.' + id), L);
    const perUlti = this.perUlti(c, id, L), accanto = [...nome.map(r => [r, C.oro]), ...(perUlti ? c.aCapo(perUlti, L).map(r => [r, C.testo]) : [[p.t('slot.' + slot), C.tenue]]), prossimo && (adesso || D.gear[id].iniziale || tutti) ? [this.b('sale', { livello: adesso, nuovo: q.livello }), C.testo] : prossimo ? [this.b('nuovo'), C.testo] : [this.v(massimo > 1 ? 'preso' : 'posseduto'), C.bene],
      addosso && [this.v('indossato'), C.bene], prossimo?.sconto && !tutti && [this.b('sconto', { percento: Math.round(prossimo.sconto * 100) }), C.bene]].filter(Boolean);
    accanto.forEach(([t, colore], i) => c.testo(X, y + 2 + i * 14, t, colore));
    righe.forEach((r, i) => {
      const Y = y + h + 8 + i * 14;
      if (Array.isArray(r)) {
        const [testo, colore, parole = []] = r;
        c.testo(x, Y, testo, colore);
        return c.sottolinea(x, Y, parole, (zona, parola) => c.tocchi.push({ ...zona, parola, azione: () => this.spiegazione.apri(parola, p) }));
      }
      const freccia = `${r.prima} → `, dopo = x + l - c.larga(r.dopo);
      c.testo(x, Y, r.scritto, C.testo);
      c.testo(dopo - c.larga(freccia), Y, freccia, C.tenue);
      c.testo(dopo, Y, r.dopo, r.sale ? C.bene : C.male);
    });
  },
  // Un pezzo non ancora trovato: la sagoma più grande, e da chi può arrivare
  dettaglioIgnoto(c, id, { x, y, l }) {
    const { partita: p } = this, C = ASPETTO.colori, { slot, unico } = D.gear[id], { vetrina: [vl, va], palco: [h] } = ASPETTO.negozio, largo = Math.floor(l * 0.4), alto = Math.max(h, va * 2 + 12), X = x + largo + 8;
    c.scheda(x, y, largo, alto, C.fondo, C.bordo);
    this.sagomaPezzo(c, id, x + Math.floor(largo / 2) - vl, y + Math.floor(alto / 2) - va, 2);
    [['???', C.oro], [p.t('slot.' + slot), C.tenue], [this.b('nonTrovato'), C.tenue]].forEach(([t, colore], i) => c.testo(X, y + 2 + i * 14, t, colore));
    c.aCapo(this.b('uniciDa', { capo: this.chiLoHa(id), regione: p.nomeRegione(unico) }), l).forEach((r, i) => c.testo(x, y + alto + 8 + i * 14, r, C.testo));
  },
  // Il personaggio con addosso quel pezzo, e il resto com'è
  indossoProva(c, id, livello, x, y, l, a) {
    const pr = this.partita.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], u = aspettoDi(per), equip = { ...pr.equip[per], [slot]: id }, gear = { ...pr.gear, [id]: livello }, { terra, piedi } = ASPETTO.negozio;
    c.scheda(x, y, l, a, C.scheda, C.bordo);
    c.fondo.fillStyle(C.fondo); c.fondo.fillRect(x + 1, y + a - terra, l - 2, terra - 1);
    c.fondo.fillStyle(c.colore({ tipo: per })); c.fondo.fillRect(x + 1, y + a - terra - 2, l - 2, 2);
    const alto = u.piedi[1] - u.testa[1] + 4, scala = Math.max(1, Math.min(3, Math.floor((a - piedi) / alto), Math.floor(l / 40))), figura = ASPETTO.gear[per] && Vestiti.prova(this.textures, per, equip, gear);
    c.pezzi.add(this.add.image(x + Math.floor(l / 2) - (u.centro || 0) * scala, y + a - piedi, figura || u.foglio, figura ? undefined : 0).setOrigin(u.piedi[0] / u.largo, u.piedi[1] / u.alto).setScale(scala));
  },
  // Ciò che indossa e ciò che migliora si comprano subito. Per il resto il primo tocco fa solo la domanda, sullo stesso pulsante, e il secondo compra.
  // tutti: tutti i livelli che si possono pagare. Conta com'è il pezzo all'ultimo di quelli, e la domanda per uno non vale per l'altro
  compraPezzo(id, tutti = false) {
    const pr = this.partita.progressi, max = tutti && this.finoMaxPezzo(id);
    if (tutti && !max) return Effetti.fai('no');
    if (R.prossimoLivello(pr, id)?.prezzo <= pr.oro && !(this.daConfermare === id && this.tuttiInsieme === tutti) && this.chiede(id, max?.livello)) {
      Object.assign(this, { pezzo: id, daConfermare: id, tuttiInsieme: tutti });
      Effetti.fai('no', { storto: 0 });
      this.rifai();
      return this.cursoreSu(tutti ? 'massimo' : 'sblocca');
    }
    this.daConfermare = null;
    if (!(tutti ? R.compraMax(pr, id) : R.compra(pr, id))) return Effetti.fai('no');
    Effetti.fai('compra'); this.partita.salva(); this.rifai();
  },
  // Quel pezzo, a quel livello, chiede conferma prima di spendere?
  chiede(id, livello) { const { per, slot } = D.gear[id]; return this.partita.progressi.equip[per][slot] !== id && this.confrontoPezzo(id, livello).esito !== 'meglio'; },
  // Come finoMax di scheda.js, ma passa da compraPezzo, che può fare la domanda
  finoMaxPezzo(id) { const fino = R.finoGear(this.partita.progressi, id); return fino?.quanti > 1 ? { ...fino, azione: () => this.compraPezzo(id, true) } : null; },
  // La domanda allarga il pulsante: il cursore del controller, se era lì, lo segue invece di finire su quello accanto
  cursoreSu(tasto) {
    const t = Controller.fuoco?.foglio === 'cornice' && this.cornice.tocchi.find(t => t.tasto === tasto);
    if (t) Object.assign(Controller.fuoco, { x: t.x, y: t.y });
  },
  indossaPezzo(id) {
    const pr = this.partita.progressi, { per, slot } = D.gear[id];
    if (pr.equip[per][slot] === id || !R.equipaggia(pr, id)) return Effetti.fai('no');
    Effetti.fai('buff'); this.partita.salva(); this.rifai();
  },
  // Su e giù passano al pezzo prima o dopo, e l'elenco lo segue
  tastoNegozio(e) {
    if (!this.alBanco() || !this.elencoPezzi || this.spiegazione.aperta || this.tasto === e || e.ctrlKey || e.metaKey || e.altKey) return;
    const passo = { ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1 }[e.key], pezzi = this.elencoPezzi, id = passo && pezzi[pezzi.indexOf(this.pezzo) + passo];
    if (!id) return;
    this.tasto = e;
    this.pezzo = id;
    this.velocita = 0;
    this.rifai();
    this.seguiScelta();
  },
  // La casella scelta deve vedersi per intero, con il titolo della sua sezione
  seguiScelta() {
    const t = this.corpo.tocchi.find(t => t.primo), { height } = this.taglio;
    if (t.y < this.scorre + 28) this.vaiA(t.y - 28); else if (t.y + t.a > this.scorre + height - 8) this.vaiA(t.y + t.a + 8 - height);
  },
});
