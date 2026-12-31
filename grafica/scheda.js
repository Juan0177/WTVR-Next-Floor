/* SCHEDA: tutto ciò che c'è da sapere di un personaggio, diviso in parti: statistiche e gear, abilità, ulti. Se ne vede una per volta.
   È una delle schermate, con le stesse tab. Di lato in orizzontale, in cima alla prima parte in verticale, chi è: disegno, nome e livello. */
Object.assign(Schermate.prototype, {
  // La prima volta serve a scegliere chi si vuole essere: la tab aperta è già la scelta, e il pulsante entra nella torre
  eroi(f, p) {
    const prima = !p.squadra.scelta;
    if (prima) this.ramo = p.squadra.protagonista;
    this.paginaParti(prima ? p.t('ui.chiSei') : this.v('personaggi'), { segno: ASPETTO.colori.oro, pronta: id => !prima && this.daAlzare(id), prontaParte: (id, parte) => !prima && parte === 'gear' && this.daAlzare(id) && ASPETTO.colori.oro, scegli: id => { this.ramo = id; this.slotAperto = null; if (prima && D.personaggi[id].ruolo === 'protagonista') { p.guida(id); p.salva(); } } }, () => ['gear', 'abilita', 'ulti'], (id, { parte, chi, posto }) => {
      if (chi === this.cornice || parte === 'gear' || prima) this.schedaChi(chi, id);
      if (parte === 'abilita') return this.schedaAbilita(f, id);
      if (parte === 'ulti') return this.schedaUlti(f, id, posto);
      if (prima) f.paragrafo(p.t('ui.chiSeiTesto'));
      this.schedaStatistiche(f, id);
      this.schedaGear(f, id);
    });
  },

  // --- Le parti ------------------------------------------------------------
  // Una pagina con le tab dei personaggi, e sotto una seconda fila con le parti in cui è divisa la scheda. parti(id): quali sono, nessuna se di lui non si sa niente.
  // tab.prontaParte(id, parte): il colore del quadretto su una parte, se lì c'è qualcosa da prendere. La parte aperta resta la stessa passando da un personaggio all'altro. riempi riceve anche { parte, chi: il foglio su cui va chi è, posto: il riquadro fermo della ulti che si legge }
  paginaParti(titolo, tab, parti, riempi) {
    const F = this.partita.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, { lato, parti: { stacco, alta }, dettaglio } = ASPETTO.scheda, eroi = tab.eroi || this.presenti();
    if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
    const quali = parti(this.ramo), cima = 41 + this.altoTab(), x = verticale ? 0 : lato, y = cima + (quali.length ? stacco + alta : 0), area = { x, y, l: F.largo - x, a: F.alto - y };
    if (quali.length && !quali.includes(this.parte)) [this.parte] = quali;
    const parte = quali.length ? this.parte : null;
    let posto = null;
    if (parte === 'ulti') {
      const l = verticale ? area.l : dettaglio.lato(area.l), a = verticale ? dettaglio.sotto : area.a;
      posto = { x: F.largo - l, y: F.alto - a, l, a };
      if (verticale) area.a -= a; else area.l -= l;
    }
    this.paginaTab(titolo, tab, id => {
      if (parte) this.disegnaParti(quali, { x: x + 8, y: cima + stacco, l: F.largo - x - 16, a: alta }, { pronta: k => tab.prontaParte?.(id, k) });
      if (!verticale) { Object.assign(c, { x: 8, y: cima + 8, largo: lato - 12 }); this.corpo.largo = area.l - 16; }
      riempi(id, { parte, chi: verticale ? this.corpo : c, posto });
    }, area);
  },
  // Più basse delle tab dei personaggi e senza riquadro: quella aperta ha una riga d'oro sotto. Da tastiera hanno un numero ognuna.
  // nome, icone: se non sono quelli della scheda. chiusa(parte): { detto, azione } se non si può ancora aprire: che cosa manca, scritto sotto al nome, e che cosa succede toccandola. pronta(parte): il colore del quadretto, se lì c'è qualcosa da prendere
  disegnaParti(quali, { x, y, l, a }, { nome: nomeDi = k => this.s('parti.' + k), icone = ASPETTO.scheda.parti.icone, chiusa = () => null, pronta = () => null } = {}) {
    const c = this.cornice, C = ASPETTO.colori, { massima } = ASPETTO.scheda.parti, tra = 4, largo = Math.min(massima, Math.floor((l - tra * (quali.length - 1)) / quali.length)), qui = quali.indexOf(this.parte), chiuse = quali.map(chiusa);
    // Se il nome più lungo non sta nella sua parte, ognuna è larga quanto il suo, più lo stesso margine. Se non ci stanno nemmeno così, il nome lo tiene quella aperta e le altre hanno solo l'icona
    const nomi = quali.map((k, i) => Math.max(c.larga(nomeDi(k)), chiuse[i] ? c.larga(chiuse[i].detto) : 0)), stretto = Math.max(...nomi) + 16 > largo, margine = Math.floor((l - tra * (quali.length - 1) - nomi.reduce((t, n) => t + n, 0)) / quali.length), soloSegni = stretto && margine < 8, piccola = 34,
      larghe = nomi.map((n, i) => (soloSegni ? (i === qui ? l - (piccola + tra) * (quali.length - 1) : piccola) : stretto ? n + margine : largo)), inizi = larghe.map((_, i) => x + larghe.slice(0, i).reduce((t, n) => t + n + tra, 0));
    const conIcona = soloSegni || nomi.every(n => n + 18 + 16 <= largo), apri = k => { Object.assign(this, { parte: k, slotAperto: null, daConfermare: null, vista: null, zoom: 1, scorreX: 0 }); this.scorre = this.velocita = 0; this.rifai(); };
    const accanto = passo => { let i = qui + passo; while (chiuse[i]) i += passo; return i; };   // i grilletti saltano quelle chiuse
    this.apriParte = i => quali[i] && i !== qui && Effetti.tocco(chiuse[i]?.azione || (() => apri(quali[i])));
    this.passaParte = passo => this.apriParte(accanto(passo));
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(x, y + a - 1, l, 1);
    quali.forEach((k, i) => {
      const X = inizi[i], largo = larghe[i], aperta = i === qui, ferma = chiuse[i], righe = soloSegni && !aperta ? [] : ferma ? [nomeDi(k), ferma.detto] : [nomeDi(k)], segno = !ferma && pronta(k), blocco = Math.max(0, ...righe.map(t => c.larga(t))), da = X + Math.floor((largo - blocco - (conIcona ? (righe.length ? 18 : 13) : 0)) / 2);
      c.fondo.fillStyle(aperta ? C.scelta : ferma ? C.fondo : C.spento); c.fondo.fillRect(X, y, largo, a - 1);
      if (aperta) { c.fondo.fillStyle(C.bordoVivo); c.fondo.fillRect(X, y + a - 3, largo, 3); }
      if (conIcona) c.icona(da, y + Math.floor((a - 13) / 2) - 1, icone[k]).setAlpha(aperta ? 1 : ferma ? 0.3 : 0.6);
      righe.forEach((t, n) => c.testo(da + (conIcona ? 18 : 0) + Math.floor((blocco - c.larga(t)) / 2), y + Math.floor((a - 11 - 13 * (righe.length - 1)) / 2) - 1 + n * 13, t, aperta ? C.oro : ferma && n ? C.oro : C.tenue).setAlpha(ferma && !n ? 0.6 : 1));
      if (segno) { c.fondo.fillStyle(segno); c.fondo.fillRect(X + largo - 8, y + 4, 5, 5); }
      c.tocchi.push({ x: X, y, l: largo, a, aperta, tasto: [ferma ? null : { [accanto(-1)]: 'veloce', [accanto(1)]: 'auto' }[i], i === qui || ferma ? null : String(i + 1)], azione: ferma ? ferma.azione : () => apri(k) });
    });
  },
  tastoParti(e) {
    if (!this.apriParte || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { this.tasto = e; this.apriParte(e.key - 1); }
  },
  s(chiave, valori) { return this.partita.t('grafica.scheda.' + chiave, valori); },
  // Il nome di una parte della scheda, con una riga che arriva fino in fondo. nota: due parole a destra
  sezione(f, testo, nota = '', tinta = ASPETTO.colori.oro) {
    const C = ASPETTO.colori, da = f.x + f.larga(testo) + 8, a = f.x + f.largo - (nota ? f.larga(nota) + 8 : 0);
    f.testo(f.x, f.y, testo, tinta);
    f.fondo.fillStyle(C.bordo); f.fondo.fillRect(da, f.y + 5, a - da, 1);
    if (nota) f.testo(a + 8, f.y, nota, C.tenue);
    f.y += 20;
  },

  // --- Chi è ------------------------------------------------------------
  // Il disegno, e accanto o sotto lo spazio per ciò che si scrive di quel personaggio. chiudi: si torna a tutta la larghezza
  sulPalco(f, id, ombra = false) {           // ombra: solo la sagoma
    const C = ASPETTO.colori, { palco, terra, piedi } = ASPETTO.scheda, { x, y, largo } = f, affianco = f === this.corpo;
    const l = affianco ? Math.floor(largo * 0.4) : largo;
    f.scheda(x, y, l, palco, C.scheda, C.bordo, f.fondo);
    f.fondo.fillStyle(C.spento); f.fondo.fillRect(x + 1, y + palco - terra, l - 2, terra - 1);
    f.fondo.fillStyle(ombra ? C.bordo : f.colore({ tipo: id })); f.fondo.fillRect(x + 1, y + palco - terra - 2, l - 2, 2);
    this.intero(f, id, x + Math.floor(l / 2), y + piedi, 2, ombra);
    Object.assign(f, affianco ? { x: x + l + 8, largo: largo - l - 8 } : { y: y + palco + 6 });
    return { x, y, affianco, chiudi: () => Object.assign(f, { x, largo, y: Math.max(f.y, y + palco + 10) }) };
  },
  schedaChi(f, id) {
    const { partita: p } = this, { squadra } = p, C = ASPETTO.colori, { x, y, affianco, chiudi } = this.sulPalco(f, id);
    if (squadra.scelta && id === squadra.protagonista) f.testo(x + 6, y + 6, p.t('stati.tu'), C.oro);

    const campo = { x: f.x, y: f.y, l: f.largo, a: 28, fermo: !affianco }, { classe } = TESTI[p.lingua].personaggi[id];
    f.bottone(campo.x, campo.y, campo.l, campo.a, p.nomeEroe(id), () => this.scrivi(campo, squadra.nomi[id], TESTI[p.lingua].personaggi[id].nome, nome => { squadra.nomi[id] = nome; p.salva(); this.rifai(); }), { icona: 'matita' });
    f.y += 34;
    if (classe) { f.paragrafo(classe, C.testo, true); f.y -= 4; }
    this.schedaLivello(f, id);
    if (!squadra.scelta || (D.personaggi[id].ruolo === 'protagonista' && id !== squadra.protagonista)) {
      f.bottone(f.x, f.y, f.largo, 32, p.t(`grafica.squadra.${squadra.scelta ? 'gioca' : 'entra'}`, { chi: p.nomeEroe(id) }), () => {
        const prima = !squadra.scelta;
        squadra.scelta = true;
        p.guida(id);
        p.salva();
        prima ? this.vai('torre') : this.rifai();
      }, { vivo: true });
      f.y += 38;
    }
    chiudi();
  },
  // Il livello, da quando si può salire, e il pulsante per alzarlo. Se manca qualcosa il pulsante è spento e dice che cosa
  schedaLivello(f, id) {
    const pr = this.partita.progressi, livello = R.livelloEroe(pr, id), prossimo = R.prossimoLivelloEroe(pr, id), C = ASPETTO.colori;
    if (!this.siSale()) return;
    const verso = R.versoLivello(pr, id);
    f.paragrafo(this.m('livello', { livello }), C.oro, true);
    if (verso) { f.y -= 6; f.paragrafo(this.m('esperienza', verso), C.testo, true); }
    f.y -= 4;
    if (!prossimo || !['materiali', null].includes(prossimo.blocco)) return f.paragrafo(this.scriveLivello(id, prossimo), C.tenue, true);
    const uno = () => this.alza(() => R.alzaEroe(pr, id)), scritto = this.scriveLivello(id, prossimo), max = this.finoMax(R.finoEroe(pr, id), () => R.alzaEroeMax(pr, id));
    if (max) {                                // accanto, perché sotto non c'è posto. Il pulsante di sempre resta com'è se ci sta, altrimenti dice le stesse cose in due righe
      const l = f.largoLivelli(max.testo, max.costo), resta = f.largo - l - 6, { alta } = ASPETTO.livelli;
      f.y += 5;                               // il nome del tasto sporge in alto
      if (f.larga(scritto) + 16 <= resta) f.bottone(f.x, f.y, resta, alta, scritto, uno); else f.bottoneLivelli(f.x, f.y, resta, alta, this.l('alza'), prossimo.costo, uno);
      f.bottoneLivelli(f.x + resta + 6, f.y, l, alta, max.testo, max.costo, max.azione, { tasto: 'massimo' });
      this.prendiMax = max.azione;
      f.y += alta - 30;
    } else f.bottone(f.x, f.y, f.largo, 30, scritto, uno, { spento: !!prossimo.blocco });
    f.y += 36;
  },
  // Più livelli insieme: fin dove si arriva, quanto costa e come si prende. Solo se sono almeno due: uno lo prende già il pulsante di sempre
  finoMax(fino, alza) { return fino?.quanti > 1 ? { testo: this.l('max', fino), costo: fino.costo, azione: () => this.alza(alza) } : null; },
  l(chiave, valori) { return this.partita.t('grafica.livelli.' + chiave, valori); },
  m(chiave, valori) { return this.partita.t('materiali.' + chiave, valori); },
  siSale() { return R.massimoEroi(this.partita.progressi) > 1; },
  // Che cosa serve per il prossimo livello: quanto costa, o perché non si può
  scriveLivello(eroe, prossimo) {
    if (!prossimo) return this.m('massimo');
    const { partita: p } = this, { costo, blocco } = prossimo, [[k, numero]] = Object.entries(costo), scritto = this.m('quanti.' + k, { numero });
    if (blocco === 'livello') return this.m('bloccoLivello', { chi: p.nomeEroe(eroe) });
    if (blocco && blocco !== 'materiali') return this.m('bloccoRegione', { regione: p.nomeRegione(blocco) });
    return this.m(blocco ? 'manca' : 'alza', { costo: scritto, numero: p.progressi.materiali[k] });
  },
  alza(sale) { if (sale()) { Effetti.fai('livello'); this.partita.salva(); this.rifai(); } },

  // --- Statistiche --------------------------------------------------------
  // In percento anche la resa: quanta vita o difesa diventa attacco, per chi scala su quelle
  statisticheDi(pr, id) { const { percento, molt } = R.criticoDi(pr, id), s = R.statistiche(pr, id); return { ...s, resa: s.resa * 100, critico: percento, dannoCritico: molt }; },
  // I numeri in cima alla scheda. La difesa ce l'ha solo chi ci fa i danni
  principaliDi(id) { return ['vita', 'attacco', ...(D.personaggi[id].difesa ? ['difesa'] : []), 'velocita', 'critico', 'dannoCritico']; },
  // Quelle di adesso e, in verde, quanto viene da gear, skill tree e tempra
  valoriScheda(id, pr = this.partita.progressi) {
    const scrive = n => this.partita.cifra(n), nudo = { ...pr, equip: { ...pr.equip, [id]: {} }, nodi: [], tempra: {}, sovratempra: [], votiva: false };
    const [ora, senza] = [pr, nudo].map(x => this.statisticheDi(x, id));
    return this.principaliDi(id).map(nome => {
      const [prima, dopo] = [nome === 'dannoCritico' ? 'x' : '', nome === 'critico' ? '%' : ''], piu = Math.round((ora[nome] - senza[nome]) * 100) / 100;
      return { nome, valore: prima + scrive(ora[nome]) + dopo, piu: piu ? this.conSegno(piu) + dopo : '' };
    });
  },
  conSegno(n) { return (n < 0 ? '−' : '+') + this.partita.cifra(Math.abs(n)); },
  // Che cosa cambia mettendosi quel pezzo, con tutto il resto addosso: una riga verde per ciò che sale e una rossa per ciò che scende.
  // Ciò che si guadagna o si perde per una ulti ha una riga sua (ulti: true): non è un numero che sale, è un'altra ulti
  confrontoGear(id, g) {
    const pr = this.partita.progressi, dopo = structuredClone(pr), suo = pr.equip[id][D.gear[g].slot], { bene, male, tenue } = ASPETTO.colori;
    R.equipaggia(dopo, g);
    const [a, b] = [pr, dopo].map(x => this.statisticheDi(x, id));
    const voci = [], cambia = k => Math.round((b[k] - a[k]) * 100) / 100;
    for (const k of this.principaliDi(id)) voci.push([cambia(k), n => `${this.s(k)} ${this.conSegno(n)}${k === 'critico' ? '%' : ''}`]);
    voci.push([cambia('resa'), n => `${this.siglaResa(id)} ${this.conSegno(this.tondaResa(n))}%`]);
    for (const k of this.altriEffetti(a)) voci.push([cambia(k), () => this.cambioGear(k, a[k], b[k])]);
    const numeri = (verso, colore) => ({ testo: voci.filter(([n]) => n * verso > 0).map(([n, scrive]) => scrive(n)).join(', '), colore }), ulti = (testo, colore) => ({ testo: this.maiuscola(testo), colore, ulti: true });
    return [numeri(1, bene), ...(suo === g ? [] : [ulti(this.effettoUlti(g), this.ultiNonPortata(g) ? tenue : bene)]), numeri(-1, male), ...(suo === g ? [] : [ulti(this.effettoUlti(suo, { perso: true }), male)])].filter(q => q.testo);
  },
  // Quanto cambia uno di quegli effetti: "+3 energia", "−3 energia". Quelli che moltiplicano dicono da quanto a quanto: "Il conto x1 → x1.25"
  cambioGear(k, da, a) {
    const due = n => Math.round(n * 100) / 100, n = due(a - da), sub = this.effettoSubstat(k, n);
    if (sub) return sub;
    return k.startsWith('molt') ? `${this.effettoGear(k, due(da))} → x${due(a)}` : this.partita.t(`effettiGear.${k}`, { valore: Math.abs(n) }).replace(/^\+/, n < 0 ? '−' : '+');
  },
  maiuscola(testo) { return testo.replace(/^./, l => l.toUpperCase()); },
  // Ciò che il gear dà oltre ai numeri in cima alla scheda: energia, scudo, cure... I punti fissi delle substat di vita e attacco sono già in quei numeri, e quello che viene dalla scala lo dice daScala
  altriEffetti(statistiche) { return Object.keys(statistiche).filter(k => !['vita', 'attacco', 'velocita', 'critico', 'critDanno', 'dannoCritico', 'vitaFissa', 'attaccoFisso', 'difesa', 'scala', 'resa', 'para'].includes(k)); },
  // Da dove viene l'attacco di chi scala su vita o difesa. para: tutto ciò che la difesa toglie in percento ai colpi nemici, con la substat
  daScala({ scala, resa, para, difesaPiu }) { return this.s('scala.' + scala, { percento: this.scriveResa(resa * 100), para: Math.round((para + difesaPiu) * 1000) / 10 }); },
  schedaStatistiche(f, id, pr = this.partita.progressi) {
    const { partita: p } = this, C = ASPETTO.colori, { icone, riga } = ASPETTO.scheda, voci = this.valoriScheda(id, pr), effetto = R.effettoDi(pr, id);
    this.sezione(f, this.s('statistiche'), voci.some(v => v.piu) ? this.s('daDove') : '');
    const mette = (icona, nome, valore, piu, colore = C.testo, corto = '') => () => {   // corto: il nome dove il posto è poco
      const { x, y, largo } = f, fine = x + largo - 5, verde = piu ? f.larga(piu) + 5 : 0, posto = fine - verde - f.larga(valore) - 8 - x - 20;
      f.scheda(x, y, largo, riga, C.scheda, C.bordo, f.fondo);
      f.icona(x + 4, y + 5, icona);
      f.testo(x + 20, y + 6, f.larga(nome) > posto && corto || nome, C.tenue);
      f.testo(fine - verde - f.larga(valore), y + 6, valore, colore);
      if (piu) f.testo(fine - verde + 5, y + 6, piu, piu[0] === '+' ? C.bene : C.male);
      f.y += riga + 4;
    };
    const inDue = pr === p.progressi && this.turnoInDue(id), passo = nome => (inDue && nome === 'velocita' && id === pr.guida ? this.conSegno(Math.round((D.generali.turnoUnico.velocita - 1) * 100)) + '%' : '');   // il turno in due con John o Jane
    const righe = voci.map(({ nome, valore, piu }) => mette(icone[nome], this.s(nome), valore, [piu, passo(nome)].filter(Boolean).join(' '), undefined, TESTI[p.lingua].grafica.scheda.corti[nome]));
    if (effetto) righe.push(mette(effetto, this.s('effetto'), p.t(`effettiCritici.${effetto}.nome`), '', C.oro));
    f.colonne(righe, 168);
    if (inDue) { f.y += 2; f.paragrafo(`${inDue} ${this.sq('turnoInDue.scegli')}`, C.oro); }
    const tutte = R.statistiche(pr, id);
    if (tutte.scala) { f.y += 2; f.paragrafo(this.daScala(tutte), C.testo); f.y -= 6; }
    const testi = this.altriEffetti(tutte).filter(k => tutte[k] !== (k.startsWith('molt') ? 1 : 0)).map(k => this.effettoSubstat(k, tutte[k]) || this.effettoGear(k, tutte[k]));
    testi.push(...Object.values(pr.equip[id]).filter(g => R.possiede(pr, g) && R.serveAdesso(pr, g)).map(g => this.effettoUlti(g)).filter(Boolean));   // solo quelli della ulti che porta
    if (testi.length) { f.y += 2; f.paragrafo(this.maiuscola(testi.join(', ')) + '.', C.bene); }
    if (D.personaggi[id].cure) f.paragrafo(p.t('grafica.scheda.menoCure', { percento: Math.round((1 - D.personaggi[id].cure) * 100) }), C.male);
    f.y += 4;
  },

  // --- Gear ---------------------------------------------------------------
  // Ciò che indossa. Se ha altro da mettersi, toccando un pezzo si apre l'elenco, con il risultato vero di ogni cambio
  schedaGear(f, id) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, addosso = pr.equip[id];
    const suoi = slot => Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].slot === slot && R.possiede(pr, g));
    const nome = g => `${p.t('gear.' + g)} ${this.livelloCorto(pr.gear[g])}`, quadro = (g, su) => ({ disegna: (x, y) => this.disegnoPezzo(f, g, x, y), bordo: su ? C.bene : C.bordo });
    if (this.slotAperto === null && F.largo > F.alto && F.alto >= ASPETTO.scheda.apri) this.slotAperto = suoi('arma').length > 1 ? 'arma' : 'armatura';   // null: non si è ancora toccato niente; false: chiuso
    this.inizioGear = f.y - 6;
    this.sezione(f, this.s('gear'));
    f.carte(Object.entries(addosso).map(([slot, g]) => {
      const altri = suoi(slot).length - 1, aperto = altri > 0 && this.slotAperto === slot;
      return { titolo: nome(g), chi: id, quadro: quadro(g, true), righe: [{ testo: p.t('slot.' + slot), colore: C.oro }, ...this.righeGear(g)], scelta: aperto,
        stato: aperto ? this.s('chiudi') : altri > 0 ? this.s('cambia', { altri }) : '', azione: altri > 0 && (() => this.apriSlot(aperto ? false : slot)), piede: this.piedeGear(g, slot === 'arma') };
    }), 200);
    const slot = this.slotAperto, altri = addosso[slot] ? suoi(slot).filter(g => g !== addosso[slot]) : [];
    if (altri.length) {
      f.y += 4;
      f.paragrafo(this.s('scegli', { slot: p.t('slot.' + slot) }), C.testo);
      f.carte(altri.map(g => ({ titolo: nome(g), chi: id, quadro: quadro(g), righe: [...this.righeGear(g), ...this.confrontoGear(id, g)], azione: () => { if (R.equipaggia(pr, g)) { Effetti.fai('buff'); p.salva(); this.rifai(); } }, piede: this.piedeGear(g) })), 200);
    }
    f.y += 4;
  },
  // Il pulsante in fondo a un pezzo: la sua pagina, dove si alza, o il negozio se non lo ha ancora comprato. Non mentre si sceglie chi essere. tasto: se ci si arriva con la L
  piedeGear(g, tasto) {
    const { partita: p } = this, ha = p.progressi.gear[g] > 0, azione = () => (ha ? this.apriPezzo(g) : this.alBancoDi(g));
    if (!p.squadra.scelta || (!ha && !this.bancoDi(g))) return null;
    if (tasto) this.tastiPezzo = { l: azione };
    return { testo: this.pz(ha ? 'apri' : 'compra'), azione, vivo: this.siAlza(g), tasto: tasto && [null, 'L'] };
  },
  // Che cosa fa un pezzo, se adesso alla sua ulti non serve perché, e le sue substat
  righeGear(g) { return [this.effetti(g, this.partita.progressi.gear[g]), this.ultiNonPortata(g), this.rigaSubstat(g)].filter(Boolean); },
  // L'elenco si apre sotto: se non ci sta, la pagina scorre fino a ciò che indossa
  apriSlot(slot) {
    this.slotAperto = slot;
    this.rifai();
    if (slot) this.vaiA(Math.max(this.scorre, this.inizioGear));
  },

  // --- Abilità --------------------------------------------------------------
  // sale: se da qui si alzano i livelli
  schedaAbilita(f, id, pr = this.partita.progressi, sale = this.siSale()) {
    const { partita: p } = this, d = D.personaggi[id], prova = R.runDiProva(pr, id);   // stato di partenza: serve solo a calcolare i numeri dei kit
    const voci = d.skill.map(k => ({ gruppo: 'skill', id: k, icona: iconaSkill(id, k), tipo: this.s(D.skill[k].guadagno ? 'base' : 'skill', { guadagno: D.skill[k].guadagno, costo: R.costoDi(prova, k) }), valori: R.valoriSkill(prova, id, k) }));
    voci.push({ gruppo: 'passive', id: d.passiva, icona: 'buff', tipo: p.t('ui.passiva'), valori: R.valoriPassiva(prova, id, d.passiva) });
    f.carte(voci.map(v => this.cartaAbilita(id, { ...v, ferma: !sale, nome: p.t(`${v.gruppo}.${v.id}.nome`), testo: p.descrivi(prova, v.gruppo, v.id, v.valori) })), 190);
    const altre = [...R.trattiDi(id).filter(t => pr.tratti.includes(t)).map(t => ({ icona: 'stella', tipo: this.s('tratto'), nome: p.t(`tratti.${t}.nome`), testo: p.t(`tratti.${t}.testo`, R.valoriTratto(t)) })),
      ...R.sinergieDi(this.presenti()).filter(k => D.sinergie[k].tra.includes(id)).map(k => ({ icona: 'buff', nome: p.t(`sinergie.${k}.nome`), testo: p.t(`sinergie.${k}.testo`, R.valoriSinergia(k)), tipo: p.t('ui.sinergia', { altro: p.nomeEroe(D.sinergie[k].tra.find(e => e !== id)) }) }))];
    if (altre.length) {
      f.y += 4;
      this.sezione(f, this.s('altre'));
      f.carte(altre.map(v => this.cartaAbilita(id, v)), 190);
    }
    f.y += 4;
    if (sale) f.carta({ titolo: this.m('titolo'), righe: [this.m('testo', D.generali.livelliSkill)] });   // una carta: nelle carte le parole si toccano
  },
  // Una mossa, una passiva, un tratto o una sinergia. gruppo e id dicono quale. Le skill hanno un livello: toccando la carta si alza, e il pulsante in fondo ne prende più di uno
  cartaAbilita(eroe, { gruppo, id, icona, tipo, nome, testo, ferma }) {
    const pr = this.partita.progressi, sale = gruppo === 'skill' && !ferma && this.siSale(), prossimo = sale && R.prossimoLivelloSkill(pr, eroe, id), pronto = prossimo && !prossimo.blocco, piede = pronto && this.finoMax(R.finoSkill(pr, eroe, id), () => R.alzaSkillMax(pr, eroe, id));
    return { titolo: nome, icona, chi: Glossario.diMossa(id, eroe), righe: [{ testo: tipo, colore: ASPETTO.colori.oro }, ...(sale ? [{ testo: this.m('livello', { livello: R.livelloSkill(pr, eroe, id) }), colore: ASPETTO.colori.testo }] : []), testo],
      ...(sale && { stato: this.scriveLivello(eroe, prossimo) }), ...(pronto && { azione: () => this.alza(() => R.alzaSkill(pr, eroe, id)) }), ...(piede && { piede }) };
  },

  // --- Ulti -----------------------------------------------------------------
  // Le ulti tra cui può scegliere, quella che porta, come si cambia e quelle ancora bloccate. John e Jane ne hanno una in due, e le altre, come quelle con un altro compagno, si comprano nella sala d'armi (bottega.js).
  // Quelle di quando è in squadra senza l'altro si scelgono a parte (sole), e finché non si aprono non se ne sa niente
  ultiAScelta(id, pr) {
    if (!R.ultiDi(id)) return { aperte: R.ultiAperte(pr), sua: pr.ulti, scegli: u => (D.ulti[u].sola ? R.scegliPropria(pr, id, u) : R.scegliUlti(pr, u)), sole: R.soleAperte(pr) ? R.ultiSole(id) : [], chiuse: R.ultiInVendita.filter(u => !D.ulti[u].con && !R.ultiAperte(pr).includes(u)) };
    const aperte = R.ultiAperteDi(pr, id);
    return { aperte, sua: R.propriaDi(pr, id), scegli: u => R.scegliPropria(pr, id, u), sole: [], chiuse: R.ultiPer(id).filter(u => !aperte.includes(u)) };
  },
  // Quelle insieme a un altro compagno non si scelgono: partono quando hanno tutti e due l'energia che serve. Solo con chi si conosce già: il sesto della gilda resta segreto
  vociUlti(id, pr) {
    const { progressi } = this.partita, { aperte, sua, chiuse, sole } = this.ultiAScelta(id, pr), altro = u => (D.ulti[u].di === id ? D.ulti[u].con : D.ulti[u].di);
    const inDue = R.inDuePer(id).filter(u => (R.dellaGilda(id) ? R.nellaGilda(progressi, altro(u)) : R.disponibile(pr, altro(u))));
    return [...aperte.map(u => ({ u, sua: u === sua, scelta: aperte.length > 1 })), ...chiuse.map(u => ({ u, chiusa: true, compra: !R.ultiDi(id) })), ...sole.map(u => ({ u, sola: true, sua: u === R.solaDi(pr, id), scelta: true })), ...inDue.map(u => ({ u, con: altro(u), chiusa: !R.inDueAperta(pr, u), compra: !R.inDueAperta(pr, u) }))];   // compra: chiusa perché non la si è ancora comprata
  },
  // Caselle uguali per tutte, e in un riquadro fermo che cosa fa quella che si guarda: da lì si sceglie. posto: il riquadro.
  // pr può essere una copia, come per chi della gilda è solo in prova: la scelta va nei progressi veri
  schedaUlti(f, id, posto, pr = this.partita.progressi) {
    const { partita: p, cornice: c } = this, C = ASPETTO.colori, tutte = this.vociUlti(id, pr), verticale = posto.l === p.stanza.formato.largo;
    const prima = pr.rapito ? tutte.filter(v => v.sola) : [], voci = [...prima, ...tutte.filter(v => !prima.includes(v))];   // mentre uno dei due è rapito conta quella di chi è rimasto: sta in cima, e si apre lì
    if (!voci.some(v => v.u === this.ultiVista)) this.ultiVista = voci.find(v => v.sua).u;
    const vista = voci.find(v => v.u === this.ultiVista), prendi = u => { if (this.ultiAScelta(id, p.progressi).scegli(u)) { Effetti.fai('buff'); p.salva(); Controller.fuoco = null; this.rifai(); } };   // il pulsante sparisce: il cursore del controller torna sulla ulti
    this.elencoUlti = voci.map(v => v.u);
    // Che cosa fa il pulsante: la sceglie, o porta dove la si compra
    const fa = v => (v.scelta && !v.sua ? () => prendi(v.u) : this.versoSala(v));
    this.prendiUlti = fa(vista);
    const sole = voci.filter(v => v.sola), titoli = sole.length ? { altro: p.nomeEroe(Glossario.altro(id)) } : null;   // da quando ci sono, di ogni gruppo si dice quando vale
    const gruppi = [[titoli ? 'conAltroSezione' : 'ultiSezione', voci.filter(v => !v.con && !v.sola)], ['soleSezione.' + id, sole], ['inDueSezione', voci.filter(v => v.con)]];
    for (const [titolo, sue] of prima.length ? [gruppi[1], gruppi[0], gruppi[2]] : gruppi) {
      if (!sue.length) continue;
      this.sezione(f, this.s(titolo, titoli));
      this.scaffale(f, sue, v => this.casellaUlti(f, v, v === vista, fa(v)), ASPETTO.scheda.casella);
    }
    c.fondo.fillStyle(C.spento); c.fondo.fillRect(posto.x, posto.y, posto.l, posto.a);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(posto.x, posto.y, verticale ? posto.l : 1, verticale ? 1 : posto.a);
    this.dettaglioUlti(c, id, pr, vista, { x: posto.x + 10, y: posto.y + 10, l: posto.l - 20, a: posto.a - 18 });
  },
  costoUlti(u) { return this.s('energia', { energia: this.energiaDi(u) }); },
  energiaDi(u) { return D.ulti[u].energia ?? R.valoriEnergia(Glossario.runDi(D.ulti[u].di, this.partita), u).serve; },   // Il conto non ha un costo: conta da quando si può usare
  // tra: chi la fa, quando l'elenco non è di uno solo: i loro volti stanno a destra. stato: { detto, colore, icona }, al posto della seconda riga
  casellaUlti(f, { u, sua, con, chiusa, compra, tra, stato }, vista, conferma) {
    const { partita: p } = this, C = ASPETTO.colori, { alta } = ASPETTO.scheda.casella, { x, y, largo: l } = f, X = x + 38, fine = x + l - (tra ? 6 + tra.length * 21 + 2 : 8), posto = fine - X;
    const detto = sua && !stato ? this.s('ultiSua') : compra ? p.breve(R.prezzoUlti(u)) : '';   // a destra quella che porta, o quanto oro costa
    const nome = [p.nomeMossa(u), this.nomeUltiCorto(u)].find(t => f.larga(t) <= posto) || this.accorcia(f, p.nomeMossa(u), posto);
    f.scheda(x, y, l, alta, vista ? C.scelta : chiusa ? C.spento : C.scheda, vista ? C.bordoVivo : C.bordo, f.fondo, vista ? 2 : 1);
    f.scheda(x + 6, y + Math.floor((alta - 25) / 2), 25, 25, C.fondo, sua ? C.bene : C.bordo);   // cornice verde: è quella che porta
    f.icona(x + 12, y + Math.floor((alta - 25) / 2) + 6, ASPETTO.mosse[u].icona).setAlpha(chiusa ? 0.45 : 1);
    f.testo(X, y + 6, nome, chiusa ? C.tenue : C.testo);
    if (stato) {
      if (stato.icona) f.icona(X, y + 19, stato.icona).setAlpha(stato.colore === C.tenue ? 0.45 : 1);
      f.testo(X + (stato.icona ? 16 : 0), y + 21, this.accorcia(f, stato.detto, posto - (stato.icona ? 16 : 0)), stato.colore);
    } else f.testo(X, y + 21, this.accorcia(f, con ? this.s('inDueCon', { chi: p.nomeEroe(con) }) : compra ? this.sa('daComprare') : chiusa ? this.s('bloccata') : this.costoUlti(u), posto - (detto ? f.larga(detto) + 8 + (compra ? 16 : 0) : 0)), C.tenue);
    if (detto) f.testo(fine - f.larga(detto), y + 21, detto, sua ? C.bene : C.oro);
    if (detto && compra) f.icona(fine - f.larga(detto) - 16, y + 19, 'oro');
    (tra || []).forEach((id, i) => {
      const V = fine + 3 + i * 21, Y = y + Math.floor((alta - 20) / 2);
      f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(V, Y, 20, 20);
      f.ritratto(V, Y, { tipo: id, lato: 'eroi' }).setAlpha(chiusa ? 0.45 : 1);
    });
    const apri = () => { this.ultiVista = u; this.rifai(); };
    f.tocchi.push({ x, y, l, a: alta, azione: apri, primo: vista, sopra: apri, conferma: conferma || (() => Effetti.fai('no')) });   // con il controller basta passarci sopra per leggerla
  },
  // I pezzi che ha e che rinforzano quella ulti, addosso o no. Quella che si sblocca lanciandone un'altra sta con lei
  rinforzi(pr, u) {
    const { di, con } = D.ulti[u], suoi = g => { const { ulti, inDue, per } = D.gear[g]; return con ? inDue && [di, con].includes(per) : ulti && (D.ulti[ulti].torna ?? ulti) === u; };
    return Object.keys(D.gear).filter(g => suoi(g) && R.possiede(pr, g)).map(g => ({ g, addosso: pr.equip[D.gear[g].per]?.[D.gear[g].slot] === g }));
  },
  // pulsante: { testo, azione, icona, spento }, se non è uno dei soliti due. tra: chi la fa, se non si sta guardando uno solo. nota: { detto, colore }, una frase prima di che cosa fa
  dettaglioUlti(c, id, pr, { u, sua, con, chiusa, compra, scelta, sola, tra, nota, pulsante = this.prendiUlti && { testo: compra ? this.sa('alla') : this.s('scegliQuesta'), azione: this.prendiUlti } }, { x, y, l, a }) {
    const { partita: p } = this, C = ASPETTO.colori, { tasto, palco: [minimo, massimo] } = ASPETTO.scheda.dettaglio, righe = [], ulti = p.nomeMossa(u), basso = l > a;
    const scrivi = (frase, colore, meno) => {  // con le parole da spiegare sottolineate. meno: se non ci sta tutto è tra le prime cose che si tolgono
      const { testo, ids } = Glossario.segna(frase, p.lingua, { tranne: ulti, visti: c.visti, chi: u });
      for (const r of c.aCapo(testo, l)) { const { pulita, parole } = Glossario.leggi(r, ids); righe.push([pulita, colore, parole, meno]); }
    };
    let fondo = y + a;
    if (pulsante) { fondo -= tasto; c.bottone(x, fondo, l, tasto, pulsante.testo, pulsante.azione, { vivo: !pulsante.spento, spento: pulsante.spento, icona: pulsante.icona, tasto: 'sblocca' }); fondo -= 14; }   // il nome del tasto sta a cavallo del bordo
    const chi = con && p.nomeEroe(con), altro = sola && p.nomeEroe(Glossario.altro(id)), regione = chiusa && !compra && p.nomeRegione(D.ulti[u].dopo);
    scrivi(con ? (tra ? this.elencoNomi(tra, 'e') : this.s('inDueCon', { chi })) : compra ? this.sa('daComprare') : chiusa ? this.s('bloccata') : this.s(sola ? 'sola' : D.ulti[u].di ? 'ulti' : 'insieme', { energia: this.energiaDi(u), altro }), C.tenue);
    righe.push(null);
    if (nota) { scrivi(nota.detto, nota.colore); righe.push(null); }
    if (compra) this.comeSiCompra(u).forEach(([frase, colore], i) => { if (i) righe.push(null); scrivi(frase, colore); });
    else if (chiusa) scrivi(this.s('ultiChiusa', { ulti, regione }), C.testo);
    else {
      const dopo = structuredClone(pr);
      if (!dopo.ultiComprate.includes(u) && R.ultiInVendita.includes(u)) dopo.ultiComprate.push(u);   // nella sala d'armi si legge anche prima di averla
      if (!con) this.ultiAScelta(id, dopo).scegli(u);
      const prova = con ? R.runInDue(dopo, u) : sola ? R.runSola(dopo, id) : R.runDiProva(dopo, id);
      scrivi(p.descrivi(prova, 'ulti', u, R.valoriUlti(prova, u)), C.testo);
    }
    const rinforzi = this.rinforzi(pr, u);
    if (rinforzi.length) { righe.push(null); scrivi(this.s('rinforzata', { pezzi: rinforzi.map(({ g, addosso }) => addosso ? this.s('pezzoAddosso', { pezzo: p.t('gear.' + g) }) : p.t('gear.' + g)).join(', ') }), rinforzi.some(r => r.addosso) ? C.bene : C.tenue, 2); }
    if (con) { righe.push(null); scrivi(Glossario.energieInDue(R.runInDue(pr, u), u, p), C.testo, 3); scrivi(this.s('inDueTesto'), C.tenue, 1); }
    const alte = r => r.reduce((t, q) => t + (q ? 14 : 6), 0), note = scelta ? c.aCapo(this.s(sola ? 'scegliSola' : 'scegliUlti', { altro }), l) : [], nome = c.aCapo(ulti, l - 20), { icona } = ASPETTO.mosse[u];
    // Se è troppo per quello spazio, prima si tolgono le frasi che si leggono anche altrove
    const manca = () => y + (basso ? 3 : 0) + nome.length * 14 + righe.reduce((t, q) => t + (q ? 14 : basso ? 9 : 6), 0) - fondo;
    for (const meno of [1, 2, 3]) if (manca() > 0) for (let i = righe.length; i--;) if (righe[i]?.[3] === meno) righe.splice(i, 1);
    while (righe.length && !righe.at(-1)) righe.pop();
    // Di lato, se c'è posto, l'icona è grande in un riquadro suo; altrimenti sta accanto al nome
    const resta = fondo - y - alte(righe) - nome.length * 14 - 4 - (note.length ? note.length * 14 + 8 : 0), grande = !basso && resta >= minimo + 10, h = Math.min(massimo, resta - 10);
    let Y = y;
    if (grande) {
      const scala = Math.min(4, Math.floor((h - 20) / 13)), { terra } = ASPETTO.negozio;
      c.scheda(x, Y, l, h, C.scheda, sua ? C.bene : C.bordo);
      c.fondo.fillStyle(C.fondo); c.fondo.fillRect(x + 1, Y + h - terra, l - 2, terra - 1);
      c.fondo.fillStyle(c.colore({ tipo: id })); c.fondo.fillRect(x + 1, Y + h - terra - 2, l - 2, 2);
      c.icona(x + Math.floor((l - 13 * scala) / 2), Y + Math.floor((h - 13 * scala) / 2), icona, scala).setAlpha(chiusa ? 0.45 : 1);
      Y += h + 10;
    } else if (basso) {
      c.scheda(x, Y, 34, 34, C.fondo, sua ? C.bene : C.bordo);
      c.icona(x + 4, Y + 4, icona, 2).setAlpha(chiusa ? 0.45 : 1);
      Y += 3;
    } else c.icona(x, Y - 1, icona).setAlpha(chiusa ? 0.45 : 1);
    const accanto = grande ? 0 : basso ? 44 : 19;
    nome.forEach(r => { c.testo(x + accanto, Y, r, C.oro); Y += 14; });
    if (sua && scelta) { const t = this.s('ultiSua'), da = l - c.larga(t); c.testo(x + da, Y - (accanto + c.larga(nome.at(-1)) + 8 <= da ? 14 : 0), t, C.bene); }   // accanto al nome, o sotto se è lungo
    for (const [i, q] of righe.entries()) {
      if (!q) { Y += basso ? 9 : 6; continue; }
      const [testo, colore, parole] = q, X = x + (basso && !i ? accanto : 0);   // in basso la prima riga sta ancora accanto all'icona
      c.testo(X, Y, testo, colore);
      c.sottolinea(X, Y, parole, (zona, parola) => c.tocchi.push({ ...zona, parola, azione: () => this.spiegazione.apri(parola, p) }));
      Y += 14;
    }
    if (note.length && Y + 8 + note.length * 14 <= fondo) note.forEach((r, i) => c.testo(x, fondo - (note.length - i) * 14, r, C.tenue));
  },
  // Su e giù passano alla ulti prima o dopo, e l'elenco la segue
  tastoUlti(e) {
    if (!this.elencoUlti || this.campo || this.spiegazione.aperta || this.tasto === e || e.ctrlKey || e.metaKey || e.altKey) return;
    const passo = { ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1 }[e.key], u = passo && this.elencoUlti[this.elencoUlti.indexOf(this.ultiVista) + passo];
    if (!u) return;
    this.tasto = e;
    this.ultiVista = u;
    this.velocita = 0;
    this.rifai();
    this.seguiScelta();
  },
});
