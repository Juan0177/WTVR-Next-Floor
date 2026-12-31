/* SQUADRA: una scheda per personaggio, con tutto ciò che lo riguarda: volto, vita, quanto sta per perdere, scudo, nome e in fondo la sua ulti.
   Quella di John e Jane è in comune, e la sua striscia passa sotto a tutte e due le schede; chi dei due è in campo senza l'altro ha la sua, come un compagno. Dove stanno lo dice scontro/posti.js.
   Un segno in più accanto al nome è una voce di SEGNI_SCHEDA: (u, p) => null oppure { testo, colore, icona }. Una zona può averne di suoi: SEGNI_SCHEDA.push(...) dal suo file. */
const SEGNI_SCHEDA = [];
Object.assign(Pannello.prototype, {
  ultiDi(e) { return R.ultiScelta(e); },       // la ulti che ha portato con sé
  // Tutte quelle che si possono toccare, da sinistra: { id, di: chi la lancia, posto, zona }, poi quelle in due già pronte (insieme.js). L'ordine è anche quello dei tasti
  listaUlti() {
    const { stato } = this.partita, P = this.comandi();
    if (!stato) return [];
    return [...(P.insieme ? [{ id: this.partita.ulti, posto: P.insieme }] : []), ...stato.eroi.flatMap((e, i) => { const id = this.ultiDi(e); return id ? [{ id, di: e.id, posto: P.striscia(i) }] : []; }), ...this.coppiePronte()].map((u, i) => ({ ...u, zona: this.zoneUlti?.[i] }));
  },
  disegnaSquadra() {
    const p = this.partita, { schede } = this.comandi(), alza = id => (p.diTurno === id ? 3 : 0);   // chi è di turno sporge un po'
    p.stato.eroi.forEach((e, i) => { const [x, y, l, a] = schede[i]; this.disegnaEroe(p.vista.get(e.id), x, y - alza(e.id), l, a - POSTI.ulti + alza(e.id)); });
    this.disegnaLegame();
    for (const { id, di, con, posto } of this.listaUlti()) if (con) continue; else if (di) this.disegnaPropria(di, id, ...posto); else this.disegnaInsieme(id, ...posto);
  },
  // Il turno in due: un ponte tra le due schede, con le frecce del pulsante che li scambia. Dice che agiscono in un turno solo
  disegnaLegame() {
    const p = this.partita, C = ASPETTO.colori, { schede } = this.comandi(), due = R.inUno(p.stato).map(e => p.stato.eroi.indexOf(e)).sort((a, b) => a - b);
    if (due.length < 2 || due[1] !== due[0] + 1 || due.some(i => !(p.vista.get(p.stato.eroi[i].id).pv > 0))) return;
    const [x, y, l] = schede[due[0]], cx = x + l + 1;
    this.scheda(cx - 7, y - 3, 15, 13, C.fondo, C.oro);   // sopra c'è il messaggio: sporge il meno possibile
    this.scambio(cx - 5, y - 1, C.oro);
  },
  // Quanto perderà prima del suo prossimo turno: tutti i colpi già annunciati, tolto ciò che para lo scudo
  inArrivo(id) {
    const p = this.partita;
    if (p.occupato || p.vitaNascosta(id)) return 0;
    return Object.values(p.previsioni || {}).filter(i => i.tipo === 'colpo' && !i.nascosta).flatMap(i => i.colpi || []).reduce((t, c) => t + (c.id === id ? c.danno : 0), 0);
  },
  // La parte di sopra della scheda. l: da 53 (in sei nella finestra più piccola) in su
  disegnaEroe(u, x, y, l, a) {
    const p = this.partita, C = ASPETTO.colori, vivo = u.pv > 0, attivo = p.diTurno === u.id, parte = u.pv / u.pvMax, nascosta = p.vitaNascosta(u.id) && vivo, rischia = vivo && !nascosta && p.inPericolo.has(u.id);
    const aiuto = p.aiuti().get(u.id), m = l < 56 ? 2 : l < 64 ? 3 : 5, X = x + m + (m < 5 ? 21 : 24), spazio = x + l - (m < 3 ? 1 : m) - X, giu = y + a - 52;       // m: il margine ai lati, più piccolo quando si è in tanti; giu: l'altezza di sempre, anche quando la scheda sporge
    const bordo = aiuto?.mirabile && this.pulsa ? C.bene : rischia && this.pulsa ? C.male : this.puntato === u.id ? C.testo : attivo ? C.bordoVivo : C.bordo;
    this.scheda(x, y, l, a + 1, vivo ? C.scheda : C.spento, bordo, this.fondo, attivo || rischia || aiuto?.mirabile ? 2 : 1);
    this.fondo.fillStyle(this.colore(u)); this.fondo.fillRect(x + m, giu + 3, 20, 20);
    const volto = this.ritratto(x + m, giu + 3, u);
    if (!vivo) volto?.setAlpha(0.4);

    const cheSta = (scritte, largo) => scritte.find(t => this.larga(t) <= largo + 1) ?? '', cifra = n => { const b = p.breve(n).replace(/\s/, ''), mila = n >= 1e3 && n < 1e4 ? (Math.floor(n / 100) / 10).toLocaleString(p.lingua) + 'K' : b; return [p.cifra(n), b, mila, mila.replace(/[.,]\d/, '')]; };   // dal più preciso al più corto: 2392, 2,3K, 2K
    // Chi è a terra lo dice al posto della vita, chi è stato preso o sta in panchina anche
    if (!vivo) {
      const come = u.panca ? [p.t('grafica.promessa.panca', { turni: [...p.vista.values()].find(e => e.unione?.con === u.id)?.unione.turni ?? '' }).trim(), p.t('grafica.promessa.pancaBreve')] : u.preso ? [p.t('grafica.legenda.nemici.preso.0')] : u.rialzato ? [p.t('stati.nonSiRialza'), p.t('stati.nonSiRialzaBreve')] : [p.t('stati.aTerra')];
      const accanto = cheSta(come, spazio);
      const tinta = u.panca ? C.testo : C.male;   // in panchina sta bene: niente rosso
      if (accanto) this.testo(X, giu + 8, accanto, tinta);
      this.testo(x + m + 1, giu + 38, accanto ? this.nomeStretto(u.id, l - m * 2) : cheSta(come, l - m * 2 + 1) || come.at(-1), accanto ? C.tenue : tinta);
      return;
    }
    // La vita massima si legge solo se ci sta per tutti. Il numero può entrare un po' nel margine: quattro cifre larghe, come 2392, altrimenti non ci starebbero
    this.testo(X, giu + 2, cheSta(nascosta ? [p.t('ui.vitaNascosta')] : [...(p.stato.eroi.every(e => this.larga(`${p.cifra(e.pvMax)}/${p.cifra(e.pvMax)}`) <= spazio - 3) ? [`${p.cifra(u.pv)}/${p.cifra(u.pvMax)}`] : []), ...cifra(u.pv)], spazio + Math.max(0, m - 2)), nascosta || parte > 0.3 ? C.testo : C.male);
    // Sotto alla vita, ciò che conta di più adesso: che cosa farebbe la mossa scelta, poi il danno in arrivo, poi lo scudo
    const arriva = aiuto ? 0 : this.inArrivo(u.id), scudo = u.scudo ? cifra(u.scudo).map(n => '+' + n) : [], perde = arriva ? cifra(arriva).map(n => '−' + n) : [];
    if (aiuto?.testo) this.testo(X, giu + 13, cheSta([aiuto.testo, aiuto.breve || '', (aiuto.breve || '').split(' ')[0]].filter(Boolean), spazio), aiuto.male ? C.male : C.bene);
    else if (arriva) {
      const t = cheSta(perde, spazio);
      this.testo(X, giu + 13, t, C.male);
      const dopo = X + this.larga(t) + 4;
      this.testo(dopo, giu + 13, cheSta(scudo, x + l - m - dopo), C.scudo);
    } else this.testo(X, giu + 13, cheSta(scudo, spazio), C.scudo);
    // La barra: la parte in arrivo lampeggia. In fondo, in grigio, la vita massima persa fino a fine scontro (Requiem e le cure della Prefica): la barra intera è quella di partenza, e il resto si misura su quella.
    // Subito sotto lo scudo, lungo quanto la vita che protegge: uno piccolo si vede piccolo, e il suo riquadro finisce con lui
    const bl = l - m * 2, intera = u.pvMax + (u.vitaTolta || 0), persa = u.vitaTolta ? Math.min(bl - 1, Math.max(1, Math.round(bl * u.vitaTolta / intera))) : 0, resta = bl - persa, piena = Math.round(resta * parte), via = Math.min(piena, Math.round(resta * arriva / u.pvMax));
    if (nascosta) this.barra(this.fondo, x + m, giu + 25, bl, 5, 1, ASPETTO.carte.dorso.fondo);   // piena per tutti: non dice niente
    else {
      this.barra(this.fondo, x + m, giu + 25, bl, 5, parte * resta / bl, parte > 0.3 ? C.vita : C.vitaBassa);
      if (persa) { this.fondo.fillStyle(C.vitaPersa); this.fondo.fillRect(x + m + resta, giu + 25, persa, 5); }
      if (via) { this.fondo.fillStyle(this.pulsa ? C.vitaVuota : C.vitaBassa); this.fondo.fillRect(x + m + piena - via, giu + 25, via, 5); }
    }
    if (u.scudo) this.barraScudo(this.fondo, x + m, giu + 30, Math.max(3, Math.min(resta, Math.round(bl * u.scudo / intera))), 1, m - 1);
    let fine = x + l - m;
    for (const s of SEGNI_SCHEDA.map(f => f(u, p)).filter(Boolean)) {
      const ls = (s.icona ? 14 : 0) + this.larga(s.testo || '');
      fine -= ls;
      if (s.icona) this.icona(fine, giu + 36, s.icona);
      this.testo(fine + (s.icona ? 14 : 0), giu + 38, s.testo || '', s.colore ?? C.testo);
      fine -= 3;
    }
    this.testo(x + m + 1, giu + 38, this.nomeStretto(u.id, fine - x - m), attivo ? C.oro : C.testo);
  },
  nomeStretto(id, largo) { const p = this.partita, nome = p.nome(id); return this.corto(this.larga(nome) > largo ? p.nomeBreve(id) : nome, largo); },
  // Un nome che non ci sta finisce con un punto; senza posto nemmeno per l'iniziale non si scrive
  corto(nome, largo) { let n = nome; while (this.larga(n) > largo && n.length > 2) n = n.slice(0, -2) + '.'; return this.larga(n) > largo ? '' : n; },

  // --- Ulti: la striscia in fondo si riempie con l'energia, e quando è pronta diventa dorata ---
  // Rosso quando una legge la vieta: lampeggia lo stesso, perché si può usare
  bordoUlti(id, scelta, pronta) {
    const C = ASPETTO.colori, vietata = pronta && R.vietata(this.partita.stato, id).length > 0;
    return vietata ? (scelta || this.pulsa ? C.male : C.pericolo) : scelta || (pronta && this.pulsa) ? C.bordoVivo : C.bordo;
  },
  // parte: quanto è carica; piena: si può lanciare; numero: ciò che si legge al posto della percentuale; minimo: da dove si può già lanciare
  strisciaUlti(id, x, y, l, a, { parte, piena, numero, minimo, danno = '', spenta = false }) {
    const p = this.partita, C = ASPETTO.colori, pronta = !R.bloccoUlti(p.stato, id), scelta = p.scelta === id || p.ultiChiesta === id, tasto = pronta && !p.auto && Controller.modo ? 15 : 0;   // tasto: il posto della sua lettera
    this.scheda(x, y, l, a, C.spento, this.bordoUlti(id, scelta, pronta), this.fondo, scelta || pronta ? 2 : 1);
    if (!spenta) { this.fondo.fillStyle(piena ? C.energiaPiena : C.energia); this.fondo.fillRect(x + 2, y + 2, Math.round((l - 4) * parte), a - 4); }
    if (minimo) { this.fondo.fillStyle(C.bordoVivo); this.fondo.fillRect(x + 2 + Math.round((l - 4) * minimo), y + 1, 2, 5); }   // una tacca in cima, lontana dal numero
    const detto = numero ?? (piena ? p.t('grafica.scontro.pronta') : Math.floor(parte * 100) + '%'), fine = x + l - 4 - tasto, dx = fine - this.larga(detto), su = y + Math.floor((a - 11) / 2);
    const conIcona = dx - x >= 18, icona = conIcona && this.icona(x + 4, y + Math.floor((a - 13) / 2), ASPETTO.mosse[id].icona);
    if (icona && piena) icona.setTint(C.testo).setTintMode(Phaser.TintModes.FILL);
    else if (icona) icona.setAlpha(spenta ? 0.3 : 0.7);
    // Dove c'è posto anche il nome e i danni
    let xx = x + 20;
    for (const t of [this.larga(p.nomeMossa(id)) <= dx - xx - this.larga(danno) - 14 ? p.nomeMossa(id) : '', danno]) if (t && conIcona && this.larga(t) <= dx - xx - 6) { this.testo(xx, su, t, piena ? C.testo : C.tenue); xx += this.larga(t) + 8; }
    this.testo(Math.max(x + 3, dx), su, detto, spenta ? C.tenue : C.testo);
  },
  disegnaInsieme(id, x, y, l, a) {
    // Promessa da bambini e quella che la segue si lanciano solo nel turno della guida: fino ad allora la striscia è piena ma non dorata, e dice di chi si aspetta il turno
    const p = this.partita, fa = R.valoriUlti(p.stato, id).danno, serve = D.ulti[id].energia, parte = serve ? Math.min(1, p.energia / serve) : 1, blocco = parte >= 1 && R.bloccoUlti(p.stato, id), aspetta = ['prossimo', 'suoTurno'].includes(blocco) && !(p.occupato && p.mioTurno);
    const numero = aspetta ? [p.t('grafica.promessa.' + blocco, { chi: p.nomeEroe(p.stato.guida) }), p.t('grafica.promessa.dopo'), p.t('grafica.promessa.breve')].find(t => this.larga(t) <= l - 26) : undefined;
    this.strisciaUlti(id, x, y, l, a, { parte, piena: parte >= 1 && !aspetta, numero, danno: aspetta || !fa ? '' : p.cifra(fa) });   // Ora o mai più non colpisce nessuno
  },
  disegnaPropria(di, id, x, y, l, a) {
    const p = this.partita, u = p.vista.get(di), { parte, danno, minimo } = R.caricaPropria(u, p.stato.nodi);
    this.strisciaUlti(id, x, y, l, a, { parte, piena: parte >= (minimo || 1), minimo, spenta: u.pv <= 0,
      numero: !minimo ? undefined : parte < minimo ? Math.floor(parte / minimo * 100) + '%' : D.ulti[id].conto ? p.breve(danno).replace(/\s/, '') : undefined });   // con un minimo si conta fino a lì; poi, se cresce ancora, i danni che farebbe adesso
  },
});
