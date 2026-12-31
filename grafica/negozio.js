/* NEGOZIO: il gear di un personaggio, le armi da una parte e le armature dall'altra. Qui si compra un pezzo e poi i suoi refine; i livelli si alzano nella sua pagina (pezzo.js). Ogni pezzo è una casella uguale alle altre: disegno, nome, refine e prezzo.
   Tutto il resto si legge solo di quello scelto, in un riquadro fermo: di lato in orizzontale, in basso in verticale. Da lì si compra, si indossa e si va ad alzarlo.
   In fondo i pezzi dei boss non ancora trovati: solo la sagoma grigia, e chi li ha. Misure in ASPETTO.negozio. */
Object.assign(Schermate.prototype, {
  negozio(f, p) {
    const pr = p.progressi, { elenco, quadro } = this.postiBanco(41 + this.altoTab());
    this.paginaTab(this.v('negozio'), { segno: ASPETTO.colori.oro, pronta: eroe => R.inNegozio(pr, eroe).some(id => this.conviene(id)) }, eroe => {
      this.banco(f, eroe, R.inNegozio(pr, eroe), quadro, () => this.pezziUnici(f, eroe), this.daTrovare(eroe));
    }, elenco);
  },
  // Che cosa vende di quel pezzo: il pezzo, e quando c'è il prossimo refine. { prezzo, refine }, o niente
  inVendita(id) { const { progressi: pr } = this.partita; return pr.gear[id] > 0 ? R.prossimoRefine(pr, id) : R.prossimoLivello(pr, id); },
  comprabile(id) { return this.inVendita(id)?.prezzo <= this.partita.progressi.oro; },   // si può comprare subito
  // Il quadretto si accende per un pezzo da comprare, e per un refine solo se è di ciò che indossa e costa poco rispetto all'oro che c'è: se no resterebbe sempre acceso
  conviene(id) {
    const { oro, gear, equip } = this.partita.progressi, { per, slot } = D.gear[id];
    return this.comprabile(id) && (!gear[id] || (equip[per][slot] === id && this.inVendita(id).prezzo <= oro * ASPETTO.negozio.facile));
  },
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
      this.scaffale(f, suoi, id => this.casella(f, id, addosso(id), this.comprabile(id)));
    }
    sotto();
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(q.x, q.y, q.l, q.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(q.x, q.y, verticale ? q.l : 1, verticale ? 1 : q.a);
    this[this.nonTrovato(this.pezzo) ? 'dettaglioIgnoto' : 'dettaglio'](c, this.pezzo, { x: q.x + 8, y: q.y + 8, l: q.l - 16, a: q.a - 14 }, verticale);
  },
  // Che cosa si trova scelto entrando o cambiando tab: ciò che indossa e deve ancora comprare, poi un pezzo nuovo che migliora, poi un refine da prendere, se no quello che ha addosso o che va con la sua ulti. Mai un pezzo peggiore, se ce n'è un altro
  daScegliere(eroe, pezzi) {
    const { progressi: pr } = this.partita, { arma, armatura } = pr.equip[eroe], suoi = [arma, armatura], pronti = pezzi.filter(id => this.conviene(id)), nuovi = pronti.filter(id => !pr.gear[id]);
    return nuovi.find(id => suoi.includes(id)) || nuovi.find(id => this.confrontoPezzo(id).esito === 'meglio') || pronti.find(id => suoi.includes(id)) || suoi.find(id => pezzi.includes(id)) || pezzi.find(id => R.serveAdesso(pr, id)) || pezzi[0];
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
    const vende = this.inVendita(id), massimo = R.dati.crescitaGear.refine.prezzi.length, X = x + vl + 12, fine = x + l - 7;
    f.scheda(x, y, l, alta, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : C.bordo, f.fondo, scelta ? 2 : 1);
    f.scheda(x + 5, y + Math.floor((alta - va - 2) / 2), vl + 2, va + 2, C.fondo, addosso ? C.bene : C.bordo);   // cornice verde: è addosso
    this.disegnoPezzo(f, id, x + 6, y + Math.floor((alta - va) / 2));
    this.segnoUlti(f, id, x + 5 + vl + 2, y + Math.floor((alta - va - 2) / 2) + va + 2);
    f.aCapo(p.t('gear.' + id), fine - X).slice(0, 2).forEach((r, i) => f.testo(X, y + 7 + i * 13, r, vende || scelta ? C.testo : C.tenue));
    f.testo(X, y + alta - 16, pr.gear[id] ? this.b('refine', { refine: R.refineDi(pr, id), massimo }) : this.b('daComprare'), C.tenue);
    if (vende) {
      const prezzo = p.breve(vende.prezzo), largo = f.larga(prezzo);
      f.testo(fine - largo, y + alta - 16, prezzo, conviene ? C.oro : C.tenue);
      f.icona(fine - largo - 15, y + alta - 18, 'oro').setAlpha(conviene ? 1 : 0.45);
    } else f.testo(fine - f.larga(this.b('massimo')), y + alta - 16, this.b('massimo'), C.bene);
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
  // Che cosa cambia indossandolo. Il confronto è con ciò che ha addosso adesso: chi non ha ancora il pezzo lo vede allo stesso livello, perché al primo sarebbe sempre peggiore
  // esito: 'meglio' se qualcosa sale e niente scende, ulti comprese; 'peggiore' se scende e basta; 'incerto' se è uno scambio, o se adesso non cambia niente
  // livello: a quale lo si guarda, se non è quello
  confrontoPezzo(id, livello = this.livelloDiProva(id)) {
    const pr = this.partita.progressi, { per, slot } = D.gear[id], dopo = structuredClone(pr);
    dopo.gear[id] = livello;
    R.equipaggia(dopo, id);
    const [a, b] = [pr, dopo].map(x => this.statisticheDi(x, per)), cambia = k => Math.round((b[k] - a[k]) * 100) / 100;
    const scrive = (k, n) => (k === 'resa' ? this.scriveResa(n) : (k === 'dannoCritico' ? 'x' : '') + this.partita.cifra(n) + (k === 'critico' ? '%' : ''));
    const suo = pr.equip[per][slot], ulti = this.effettoUlti(id, { corto: true }), ultiPersa = suo === id ? '' : this.effettoUlti(suo, { perso: true, corto: true });
    const principali = [...this.principaliDi(per), 'resa'], altri = this.altriEffetti(a), voci = [...principali, ...altri], sale = voci.some(k => cambia(k) > 0) || (suo !== id && !!ulti && R.serveAdesso(pr, id)), scende = voci.some(k => cambia(k) < 0) || !!ultiPersa;
    return { livello, slot, esito: sale && !scende ? 'meglio' : scende && !sale && !ulti ? 'peggiore' : 'incerto', numeri: principali.filter(cambia).map(k => ({ nome: k, scritto: k === 'resa' ? this.siglaResa(per) : this.s(k), prima: scrive(k, a[k]), dopo: scrive(k, b[k]), sale: cambia(k) > 0 })),
      speciali: this.vociGear(id, livello, ['attacco', ...this.mainDi(id)]), ulti, ultiPersa, persi: altri.filter(k => cambia(k) < 0).map(k => this.cambioGear(k, a[k], b[k])) };
  },
  livelloDiProva(id) { const { progressi: pr } = this.partita, { per, slot } = D.gear[id]; return pr.gear[id] || Math.max(1, Math.min(R.livelloMassimo(pr, id), pr.gear[pr.equip[per][slot]])); },
  dettaglio(c, id, { x, y, l, a }, verticale) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], vende = this.inVendita(id), n = pr.gear[id], refine = R.refineDi(pr, id), massimo = R.dati.crescitaGear.refine.prezzi.length;
    const chiede = this.daConfermare === id && this.chiede(id), suo = pr.equip[per][slot], addosso = suo === id, q = this.confrontoPezzo(id), manca = vende ? vende.prezzo - pr.oro : 0, siMette = !addosso && R.possiede(pr, id);
    // In basso, sempre nello stesso posto: compra, e se il pezzo c'è già la sua pagina e indossa. Quando il pulsante fa la domanda in verticale si prende tutta la riga
    const { palco, stretto, tasti: [alto, basso], alza } = ASPETTO.negozio, prezzo = vende && p.cifra(vende.prezzo);
    const compra = vende && [chiede ? this.b(n ? 'nonAddosso' : q.esito, { prezzo }) : manca > 0 ? this.v('manca', { prezzo, manca: p.cifra(manca) }) : n ? this.b('compraRefine', { refine: vende.refine, prezzo }) : this.v('compra', { prezzo }), () => this.compraPezzo(id), { icona: manca > 0 ? undefined : 'oro', vivo: manca <= 0, spento: manca > 0, tasto: 'sblocca' }];
    const alPezzo = () => this.apriPezzo(id), altri = [n > 0 && [this.b('alza'), alPezzo, { tasto: [null, 'L'], vivo: addosso && this.siAlza(id) }], siMette && [this.b('indossa'), () => this.indossaPezzo(id), { tasto: 'indossa', vivo: !vende }]].filter(Boolean);
    if (n > 0) this.tastiPezzo = { l: alPezzo };
    let fondo = y + a;
    const uguali = (voci, h) => { const largo = Math.floor((l - (voci.length - 1) * 6) / voci.length); fondo -= h; voci.forEach((v, i) => c.bottone(x + i * (largo + 6), fondo, largo, h, ...v)); };
    if (!verticale) {
      if (altri.length) { uguali(altri, basso); fondo -= 6; }
      if (compra) { uguali([compra], alto); fondo -= 6; }
    } else if (!compra) { if (altri.length) uguali(altri, alto); } else {
      const larghi = chiede ? [] : altri.map(([testo]) => Math.max(alza, c.larga(testo) + 16)), resta = l - larghi.reduce((t, n) => t + n + 6, 0);
      if (manca > 0 && c.larga(compra[0]) > resta - 8) compra[0] = this.b('manca', { manca: p.cifra(manca) });
      fondo -= alto;
      c.bottone(x, fondo, resta, alto, ...compra);
      larghi.forEach((largo, i) => c.bottone(x + l - larghi.slice(i).reduce((t, n) => t + n + 6, -6), fondo, largo, alto, ...altri[i]));
    }
    // Le righe si contano prima: al personaggio va lo spazio che resta, meno quello del nome del tasto che sporge dal pulsante
    const righe = [], scrivi = (frase, colore) => {   // con le parole da spiegare sottolineate
      const { testo, ids } = Glossario.segna(frase, p.lingua, { mosse: false, tranne: p.t('gear.' + id), visti: c.visti, chi: D.gear[id].per });
      for (const r of c.aCapo(testo, l)) { const { pulita, parole } = Glossario.leggi(r, ids); righe.push([pulita, colore, parole]); }
    };
    const main = this.mainDi(id), senza = addosso && n > 0;   // ce l'ha e lo indossa: conta solo che cosa cambia con il prossimo refine
    if (n > 0 && vende) {
      if (senza) righe.push([this.b('conRefine', { prima: refine, refine: refine + 1 }), C.tenue]);
      main.forEach((stat, i) => {
        const [ora, poi] = [refine, refine + 1].map(k => R.effettiGear(id, n, k)[stat] || 0), scrive = (quanto, k) => (ora < poi ? this.scriveMain(stat, quanto) : `+${Math.round(k * R.dati.crescitaGear.refine.base * 100)}%`);   // ai primi livelli è troppo poco per vedersi nel numero: si dice la percentuale
        const da = senza || i ? '' : this.b('refine', { refine: refine + 1, massimo }) + ': ', sigla = this.siglaStat(stat), prima = scrive(ora, refine), dopo = scrive(poi, refine + 1), stretta = c.larga(`${da}${sigla} ${prima} → ${dopo}`) > l;   // allora si dice solo che è attacco
        righe.push({ scritto: da + (stretta ? this.siglaStat('attacco') : sigla), prima, dopo, sale: true });
      });
    }
    if (senza) {                              // che cosa diventa la sua passiva, o che cosa fa se i refine sono finiti
      const dopo = refine + (vende ? 1 : 0), sua = this.vociGear(id, n, main, dopo).join(', '), perUlti = this.effettoUlti(id, { corto: true, refine: dopo });
      Object.assign(q, { numeri: [], speciali: sua ? [sua] : [], ulti: perUlti });
      if (vende && !sua && !perUlti) righe.push(...c.aCapo(this.b('senzaPassiva', { stat: this.siglaMain(id) }), l).map(r => [r, C.tenue]));
    }
    if (q.numeri.length) righe.push([addosso ? this.b('conLivello', { livello: q.livello }) : c.aCapo(this.b(n ? 'alPosto' : 'aPari', { livello: this.numeroLivello(q.livello), pezzo: p.t('gear.' + suo) }), l)[0], C.tenue], ...q.numeri);
    const spenta = this.ultiNonPortata(id);
    if (q.speciali.length) scrivi(q.speciali.join(', '), C.testo); else if (!q.numeri.length && !q.ulti && !senza) scrivi(this.effetti(id, q.livello), C.testo);
    if (q.ulti) scrivi(this.maiuscola(q.ulti), spenta ? C.tenue : C.bene);
    if (spenta) scrivi(spenta, C.tenue);
    if (q.persi.length) scrivi(q.persi.join(', '), C.male);
    if (q.ultiPersa) {                        // per ultima: dove non ci sta tutta si dice solo di quale ulti
      const posto = Math.floor((fondo - y - 12 - palco[0]) / 14) - righe.length, { ulti } = D.gear[suo];
      scrivi(this.maiuscola(!ulti || c.aCapo(q.ultiPersa, l).length <= posto ? q.ultiPersa : p.t('gearUlti.persoCorto', { ulti: this.nomeUltiCorto(ulti) })), C.male);
    }
    const posti = Math.floor((fondo - y - 18 - palco[0]) / 14), resa = righe.findIndex(r => r.nome === 'resa'), sub = c.aCapo(this.rigaSubstat(id), l);   // le sue substat, solo dove avanza spazio
    if (righe.length > posti && resa >= 0) righe.splice(resa, 1);   // dove è stretto basta l'attacco, che la conta già
    if (sub[0] && righe.length + sub.length <= posti) righe.push(...sub.map(r => [r, C.tenue]));
    const h = Math.max(righe.length > posti ? stretto : palco[0], Math.min(palco[1], fondo - y - righe.length * 14 - 18)), largo = Math.floor(l * 0.4);
    this.indossoProva(c, id, q.livello, x, y, largo, h);
    // Accanto: che cos'è e a che livello sta
    const X = x + largo + 8, L = l - largo - 8, nome = c.aCapo(p.t('gear.' + id), L);
    const perUlti = this.perUlti(c, id, L), accanto = [...nome.map(r => [r, C.oro]), ...(perUlti ? c.aCapo(perUlti, L).map(r => [r, C.testo]) : [[p.t('slot.' + slot), C.tenue]]), n ? [`${this.livelloPezzo(n)}, ${this.b('refine', { refine, massimo }).toLowerCase()}`, vende ? C.testo : C.bene] : [this.b(D.gear[id].iniziale ? 'daComprare' : 'nuovo'), C.testo],
      addosso && [this.v('indossato'), C.bene]].filter(Boolean);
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
  // Ciò che indossa e ciò che migliora si comprano subito. Per il resto il primo tocco fa solo la domanda, sullo stesso pulsante, e il secondo compra
  compraPezzo(id) {
    const pr = this.partita.progressi, nuovo = !pr.gear[id];
    if (this.aspettaTiro()) return;
    if (this.inVendita(id)?.prezzo <= pr.oro && this.daConfermare !== id && this.chiede(id)) {
      Object.assign(this, { pezzo: id, daConfermare: id });
      Effetti.fai('no', { storto: 0 });
      this.rifai();
      return this.cursoreSu('sblocca');
    }
    this.daConfermare = null;
    if (!(nuovo ? R.compra(pr, id) : R.compraRefine(pr, id))) return Effetti.fai('no');
    if (nuovo) this.quietaTiro = performance.now() + ASPETTO.substat.quiete;   // lo stesso pulsante adesso vende un refine: un doppio tocco non deve prenderlo
    Effetti.fai('compra'); this.partita.salva(); this.rifai();
  },
  // Quel pezzo chiede conferma prima di spendere? Uno nuovo se non migliora, un refine se è su qualcosa che non indossa
  chiede(id) { const pr = this.partita.progressi, { per, slot } = D.gear[id]; return pr.equip[per][slot] !== id && (pr.gear[id] > 0 || this.confrontoPezzo(id).esito !== 'meglio'); },
  // La domanda può allargare il pulsante: il cursore del controller, se era lì, lo segue invece di finire su quello accanto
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
