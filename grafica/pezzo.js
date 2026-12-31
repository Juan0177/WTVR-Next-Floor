/* PEZZO: tutto di un pezzo di gear, e l'unico posto dove si alza. A sinistra il disegno, il livello, la stat principale e le substat con quanti upgrade ha preso ognuna; a destra che cosa dà il prossimo livello,
   a che punto si è con upgrade e ascese, la passiva e i refine, che si comprano nel negozio. In verticale una parte sotto all'altra. I pulsanti stanno fermi in basso: alza e Max. Gli slot delle substat qui si leggono soltanto: si riempiono dai nani (substat.js).
   Si apre con apriPezzo(id) dalla scheda, dalle substat e dal negozio, e la freccia riporta da dove si veniva. Le regole (R.compra, R.compraMax, R.compraRefine) sono in prototipo/index.html,
   i numeri in DATI.crescitaGear, le misure in ASPETTO.pezzo, i testi in grafica.pezzo. */
Object.assign(Schermate.prototype, {
  pz(chiave, valori) { return this.partita.t('grafica.pezzo.' + chiave, valori); },
  // Il livello come si legge: fino a 25, poi le ascese, "Liv. 25 +1". Il corto va accanto a un nome
  livelloPezzo(n) { return this.pz('livello', { livello: this.numeroLivello(n) }); },
  numeroLivello(n) { const { livello, oltre } = R.livelloGear(n); return livello + (oltre ? ` +${oltre}` : ''); },
  livelloCorto(n) { return this.v('lvBreve', { livello: this.numeroLivello(n) }).replaceAll(' ', '\u00a0'); },   // va a capo tutto insieme
  // Si può alzare subito: ce l'ha e l'oro basta. Il quadretto della scheda guarda solo ciò che indossa
  siAlza(id) { const { progressi: pr } = this.partita; return pr.gear[id] > 0 && R.prossimoLivello(pr, id)?.prezzo <= pr.oro; },
  daAlzare(eroe) { return Object.values(this.partita.progressi.equip[eroe] || {}).some(id => this.siAlza(id)); },
  // I pezzi che ha, prima quelli che indossa. Quello aperto c'è sempre
  pezziDi(eroe, aperto) {
    const { gear, equip } = this.partita.progressi, addosso = Object.values(equip[eroe]);
    return [...addosso, ...Object.keys(D.gear).filter(id => D.gear[id].per === eroe && !addosso.includes(id))].filter(id => gear[id] > 0 || id === aperto);
  },

  // --- Come ci si arriva -------------------------------------------------------
  apriPezzo(id) {
    const { luogo, parte, scorre, slotAperto } = this;
    this.pezzoAperto = { id, da: luogo === 'paginaPezzo' ? this.pezzoAperto.da : { luogo, parte, scorre, slotAperto } };
    this.salito = null;                       // che cosa è appena successo
    this.vai('paginaPezzo');
  },
  // Da dove si era arrivati, sullo stesso pezzo
  dalPezzo() {
    const { id, da } = this.pezzoAperto, { luogo, parte, scorre, slotAperto } = da;
    this.vai(luogo);
    Object.assign(this, { ramo: D.gear[id].per, parte, slotAperto });
    if (luogo !== 'eroi') Object.assign(this, { pezzo: id, sub: this.slotDaVedere(id) });
    this.rifai();
    if (luogo === 'eroi') this.vaiA(scorre); else if (this.corpo.tocchi.some(t => t.primo)) this.seguiScelta();
  },
  // Dove si compra e dove si prendono i refine: il gear per le ulti dalla sala d'armi, il resto dal negozio. null se è ancora chiusa
  bancoDi(id) { const { ulti, inDue } = D.gear[id]; return !ulti && !inDue ? 'negozio' : R.sezioneAperta(this.partita.progressi, 'gear') ? 'sala' : null; },
  alBancoDi(id) {
    const sala = this.bancoDi(id) === 'sala';
    this.vai(sala ? 'bottega' : 'negozio');
    Object.assign(this, { ramo: D.gear[id].per, pezzo: id, ...(sala && { parte: 'gear' }) });
    this.rifai();
    if (this.corpo.tocchi.some(t => t.primo)) this.seguiScelta();
  },
  alleSubstat(id) { this.apriSubstat(); Object.assign(this, { ramo: D.gear[id].per, sub: this.slotDaVedere(id) }); this.rifai(); this.seguiScelta(); },
  // Lettere che valgono solo dove c'è il loro pulsante: { lettera: azione }
  tastoPezzo(e) {
    const azione = this.tastiPezzo?.[e.key?.toLowerCase?.()];
    if (!azione || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    this.tasto = e;
    Effetti.tocco(azione);
  },

  // --- La pagina -----------------------------------------------------------------
  paginaPezzo(f, p) {
    this.pezzoAperto ??= { id: p.progressi.equip[this.ramo || this.presenti()[0]].arma, da: { luogo: 'eroi', parte: 'gear', scorre: 0, slotAperto: null } };
    const { id } = this.pezzoAperto, { per, slot } = D.gear[id], F = p.stanza.formato, c = this.cornice, M = ASPETTO.pezzo, verticale = F.alto > F.largo, largo = Math.min(M.massimo, F.largo - 16), x = Math.floor((F.largo - largo) / 2), a = F.alto - 37 - M.piede, ampio = a >= M.ampio;
    this.ramo = per;
    this.tastiPezzo = {};
    this.pagina(this.pz('titolo', { chi: p.nomeEroe(per), slot: p.t('slot.' + slot).toLowerCase() }), () => {
      const l = verticale ? largo : Math.floor((largo - M.tra) * M.sinistra), y = 10;
      Object.assign(f, { x, y, largo: l });
      this.testaPezzo(f, id, ampio);
      this.righePezzo(f, id, ampio);
      const fondo = f.y;
      Object.assign(f, verticale ? { y: fondo + 4 } : { x: x + l + M.tra, y, largo: largo - l - M.tra });
      this.crescitaPezzo(f, id);
      Object.assign(f, { x, largo, y: Math.max(fondo, f.y) });
    }, 'villaggio', { x: 0, y: 37, l: F.largo, a });
    this.indietro = () => this.dalPezzo();
    this.tastiDelPezzo(c, id, { x, y: F.alto - M.piede, l: largo });
  },
  // Il disegno con le frecce per passare agli altri pezzi, e accanto nome, livello e stat principale
  testaPezzo(f, id, ampio) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { per, slot } = D.gear[id], { freccia, scala: [poca, tanta] } = ASPETTO.pezzo, { x, y, largo } = f, scala = ampio && largo >= 300 ? tanta : poca, [vl, va] = ASPETTO.negozio.vetrina, l = vl * scala + 8, a = va * scala + 8, addosso = pr.equip[per][slot] === id;
    const pezzi = this.pezziDi(per, id), qui = pezzi.indexOf(id), altri = pezzi.length > 1, da = x + (altri ? freccia + 4 : 0), vai = passo => () => { const suo = pezzi[qui + passo]; if (!suo) return; this.pezzoAperto.id = suo; this.salito = null; this.scorre = 0; this.rifai(); };
    f.scheda(da, y, l, a, C.scheda, addosso ? C.bene : C.bordo, f.fondo, 2);
    this.disegnoGrande(f, id, da + 4, y + 4, scala);
    this.segnoUlti(f, id, da + l - 1, y + a - 1);
    if (altri) {
      this.cambiaTab = passo => pezzi[qui + passo] && Effetti.tocco(vai(passo));
      for (const [X, passo, tasto] of [[x, -1, 'prima'], [da + l + 4, 1, 'dopo']]) {
        const spento = !pezzi[qui + passo];
        f.bottone(X, y, freccia, a, '', vai(passo), { icona: 'turno', spento, tasto });
        f.pezzi.last.setFlipX(passo < 0).setAlpha(spento ? 0.45 : 1);
      }
    }
    const X = da + l + (altri ? freccia + 4 : 0) + 10, L = x + largo - X, nome = f.aCapo(p.t('gear.' + id), L).slice(0, 2), detto = p.t('slot.' + slot);
    const righe = [...nome.map(r => [r, C.oro]), addosso ? [this.v('indossato'), C.bene] : [detto, C.tenue], [this.livelloPezzo(pr.gear[id]), C.testo]];
    righe.forEach(([t, colore], i) => f.testo(X, y + 1 + i * 14, t, colore));
    this.scriviMain(f, id, X, y + a - 21, L);
    f.y = y + a + 10;
  },
  // I suoi cinque slot, da leggere: il valore con gli upgrade dentro, e quanti ne ha presi. Verdi quelli appena aperti o saliti
  righePezzo(f, id, ampio) {
    const pr = this.partita.progressi, C = ASPETTO.colori, [alta, tra] = ASPETTO.pezzo.righe[+ampio], righe = R.substatDi(pr, id), { upgrade, livelli } = R.dati.crescitaGear, { x, largo: l } = f;
    if (!righe.length) return;
    this.sezione(f, this.su('nome'), this.pz('presi', { quanti: R.upgradePresi(righe), tutti: livelli / upgrade }));
    const segni = righe.some(r => r.length > 2);
    righe.forEach((_, i) => {
      const sale = this.salito?.righe.some(q => q.posto === i) || this.salito?.aperti.includes(i);
      f.scheda(x, f.y, l, alta, sale ? C.fatta : C.scheda, sale ? C.bene : C.bordo, f.fondo, sale ? 2 : 1);
      this.scriviSlot(f, x + 7, f.y + Math.floor((alta - 15) / 2), l - 13, id, i, segni);
      f.y += alta + tra;
    });
    f.y += 4;
  },
  // Che cosa dà il prossimo livello, a che punto si è, che cosa succede adesso; poi dove si cambia il resto, e la passiva
  crescitaPezzo(f, id) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, M = ASPETTO.pezzo, { x, largo: l } = f, n = pr.gear[id], CG = R.dati.crescitaGear, prossimo = n > 0 && R.prossimoLivello(pr, id), refine = R.refineDi(pr, id), main = this.mainDi(id), sigla = this.siglaMain(id);
    this.sezione(f, this.pz(prossimo ? (prossimo.ascesa ? 'ascesa' : 'prossimo') : n === D.gear[id].livelli.length ? 'cima' : 'prossimo'), prossimo ? `${this.livelloPezzo(n)} → ${this.livelloPezzo(n + 1)}` : '');
    if (prossimo) {
      const [ora, poi] = [n, n + 1].map(k => R.effettiGear(id, k, refine));
      f.scheda(x, f.y, l, M.salto + (main.length - 1) * 14, C.scheda, C.bordo);
      main.forEach((stat, i) => {
        const dopo = this.scriveMain(stat, poi[stat] || 0), prima = `${this.scriveMain(stat, ora[stat] || 0)} → `, X = x + l - 8 - f.larga(dopo), Y = f.y + 7 + i * 14, nome = this.siglaStat(stat);
        f.testo(x + 8, Y, nome, C.testo);
        if (prossimo.sconto && !i) f.testo(x + 8 + f.larga(nome) + 14, Y, this.pz('scontato', { percento: Math.round(prossimo.sconto * 100) }), C.bene);
        f.testo(X - f.larga(prima), Y, prima, C.tenue);
        f.testo(X, Y, dopo, C.bene);
      });
      f.y += M.salto + (main.length - 1) * 14 + 6;
    }
    this.tappePezzo(f, n, CG);
    const [detto, colore, bordo] = this.dicePezzo(id, prossimo, sigla), righe = f.aCapo(detto, l - 16), a = Math.max(M.detto, righe.length) * 14 + 11;
    f.scheda(x, f.y, l, a, bordo === C.bene ? C.fatta : C.spento, bordo, f.fondo, bordo === C.bordo ? 1 : 2);
    righe.forEach((r, i) => f.testo(x + 8, f.y + 7 + i * 14, r, colore));
    f.y += a + 12;                            // i nomi dei tasti sporgono in alto
    if (!n) return;
    // Dove si comprano i refine, e dove si cambiano le substat
    const banco = this.bancoDi(id), substat = R.substatAperte(pr), voci = [banco && { testo: this.pz(banco), lettera: 'n', azione: () => this.alBancoDi(id), vivo: !R.bloccoRefine(pr, id) && this.conviene(id) }, substat && { testo: this.pz('cambia'), lettera: 'c', azione: () => this.alleSubstat(id) }].filter(Boolean), largo = Math.floor((l - (voci.length - 1) * 6) / voci.length);
    voci.forEach((v, i) => { f.bottone(x + i * (largo + 6), f.y, largo, M.tasto, v.testo, v.azione, { vivo: v.vivo, tasto: [null, v.lettera.toUpperCase()] }); this.tastiPezzo[v.lettera] = v.azione; });
    if (voci.length) f.y += M.tasto + 10;
    const altri = [...this.vociGear(id, n, main), this.effettoUlti(id)].filter(Boolean).join(', '), spenta = this.ultiNonPortata(id), { base, passiva } = CG.refine, valori = { stat: sigla, base: Math.round(base * 100), passiva: Math.round(passiva * 100) };
    this.sezione(f, this.pz('passiva'), this.pz('refine', { refine, massimo: CG.refine.prezzi.length }));
    f.paragrafo(altri ? this.maiuscola(altri) + '.' : this.pz('nessuna', valori), altri ? C.testo : C.tenue);
    f.y -= 6;
    if (spenta) { f.paragrafo(spenta, C.tenue); f.y -= 6; }
    f.paragrafo(this.pz(altri ? 'refineTesto' : 'refineSolo', valori));
    f.paragrafo(this.pz('restano'));
  },
  // Una casella per ogni livello che dà un upgrade, e una per ogni ascesa dopo l'ultimo: verdi quelle fatte, d'oro la prossima
  tappePezzo(f, n, { livelli, upgrade }) {
    const C = ASPETTO.colori, { tappa, stacco } = ASPETTO.pezzo, { x, y, largo: l } = f, ascese = R.dati.crescitaGear.tappe.at(-1).fino - livelli, gruppi = [['upgrade', Array.from({ length: livelli / upgrade }, (_, i) => [(i + 1) * upgrade, String((i + 1) * upgrade)])], ['oltre', Array.from({ length: ascese }, (_, i) => [livelli + i + 1, `+${i + 1}`])]];
    const quante = gruppi[0][1].length + ascese, largo = Math.floor((l - stacco - (quante - 2) * 4) / quante), prima = gruppi.flatMap(g => g[1]).find(([k]) => k > n)?.[0];
    let X = x;
    for (const [nome, voci] of gruppi) {
      f.testo(X, y, this.pz(nome, { livello: livelli }), C.tenue);
      for (const [k, scritto] of voci) {
        const fatta = n >= k, tocca = k === prima;
        f.scheda(X, y + 15, largo, tappa, fatta ? C.fatta : C.spento, fatta ? C.bene : tocca ? C.bordoVivo : C.bordo);
        f.centrata(X, y + 15 + Math.floor((tappa - 11) / 2), largo, scritto, fatta ? C.bene : tocca ? C.oro : C.tenue);
        X += largo + 4;
      }
      X += stacco - 4;
    }
    f.y = y + 15 + tappa + 8;
  },
  // Che cosa si legge nel riquadro: [frase, colore, bordo]. Prima ciò che si sta per fare o è appena successo, poi perché è fermo, poi che cosa arriva
  dicePezzo(id, prossimo, stat) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, n = pr.gear[id], { upgrade, livelli } = R.dati.crescitaGear, { per } = D.gear[id], { salito } = this, zona = R.zonaGear(pr, id);
    if (!n) return [this.pz('daComprare', { chi: p.nomeEroe(per) }), C.testo, C.bordo];
    if (salito?.righe.length || salito?.aperti.length) {
      const { righe, aperti } = salito, presi = righe.map(({ posto, stat, gradi }) => this.pz(stat ? 'inSlot' : 'inVuoto', { numero: posto + 1, stat: stat && this.statScritta([stat, ...gradi]) })).join(', ');
      return [[aperti.length && this.pz(aperti.length > 1 ? 'aperti' : 'aperto', { numero: aperti.length }), presi && this.pz('salita', { elenco: presi })].filter(Boolean).join(' '), C.bene, C.bene];
    }
    if (!R.disponibile(pr, per)) return [this.pz('via', { chi: p.nomeEroe(per) }), C.testo, C.bordo];
    if (!prossimo) return zona ? [this.pz('ferma', { regione: p.nomeRegione(zona) }), C.oro, C.bordo] : [this.pz('arrivato'), C.bene, C.bordo];
    const tappa = Math.min(livelli, (Math.floor(n / upgrade) + 1) * upgrade), solo = R.slotAperto(pr, id, D.substat.slot.indexOf(tappa)) ? 'Solo' : '';   // con le substat di prima lo slot è già aperto
    const arriva = n >= livelli ? this.pz('soloMain', { stat, livello: livelli }) : this.pz(((n + 1) % upgrade ? 'sale' : 'adesso') + solo, { livello: tappa }), manca = prossimo.prezzo - pr.oro;
    return [manca > 0 ? `${arriva} ${this.pz('oro', { manca: p.cifra(manca) })}` : arriva, n >= livelli || (n + 1) % upgrade ? C.testo : C.oro, C.bordo];
  },
  // I pulsanti, sempre nello stesso posto: un livello, e Max
  tastiDelPezzo(c, id, { x, y, l }) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, { alto } = ASPETTO.pezzo, Y = y + 12, banco = this.bancoDi(id), prossimo = R.prossimoLivello(pr, id), no = () => Effetti.fai('no');
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, y, F.largo, 1);
    if (!pr.gear[id]) {
      if (!banco) return;
      this.prendiSubstat = () => this.alBancoDi(id);
      return void c.bottone(x, Y, l, alto, this.pz(banco === 'sala' ? 'compraSala' : 'compra'), this.prendiSubstat, { vivo: true, tasto: 'sblocca' });
    }
    const max = R.finoGear(pr, id), tanti = max?.quanti > 1 && { testo: this.l('max', { livello: this.numeroLivello(max.livello) }), costo: max.costo }, uno = () => this.alzaPezzo(), tutti = () => this.alzaPezzo(true);
    const largo = tanti ? c.largoLivelli(tanti.testo, tanti.costo) : 0, resta = l - (tanti ? largo + 6 : 0), spento = !this.siAlza(id);
    if (prossimo) c.bottoneLivelli(x, Y, resta, alto, this.pz(prossimo.ascesa ? 'ascendi' : 'alza'), { oro: prossimo.prezzo }, uno, { vivo: !spento, spento, tasto: 'sblocca' });
    else c.bottone(x, Y, resta, alto, this.pz(R.zonaGear(pr, id) ? 'alza' : 'cima'), no, { spento: true, tasto: 'sblocca' });
    if (tanti) { c.bottoneLivelli(x + l - largo, Y, largo, alto, tanti.testo, tanti.costo, tutti, { tasto: 'massimo' }); this.prendiMax = tutti; }
    this.prendiSubstat = spento ? no : uno;
  },
  // --- Che cosa succede --------------------------------------------------------------
  alzaPezzo(tutti = false) {
    const pr = this.partita.progressi, { id } = this.pezzoAperto, stato = () => R.substatDi(pr, id).map((r, i) => ({ quanti: r.length, aperto: R.slotAperto(pr, id, i) })), prima = stato();
    if (this.aspettaTiro()) return;
    if (!(tutti ? R.compraMax(pr, id) : R.compra(pr, id))) return Effetti.fai('no');
    const righe = R.substatDi(pr, id).map(([stat, ...gradi], posto) => ({ posto, stat, gradi: gradi.slice(prima[posto].quanti - 1) })).filter(r => r.gradi.length), aperti = stato().flatMap((s, i) => (s.aperto && !prima[i].aperto ? [i] : []));
    this.salito = { righe, aperti };
    const detto = righe.length + aperti.length > 0;
    if (detto) this.quietaTiro = performance.now() + ASPETTO.substat.quiete;   // chi tocca in fretta deve poter leggere che cosa è salito
    Effetti.fai(detto ? 'sblocca' : 'livello');
    this.partita.salva();
    this.rifai();
  },
});
