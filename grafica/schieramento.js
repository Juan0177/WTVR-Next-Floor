/* SCHIERAMENTO: la pagina prima di ogni piano con due metà. Fa vedere chi c'è in ognuna, con vita, difesa e resistenze, e lascia scegliere
   quale squadra ci va. Le regole (R.mete, R.scambiaMete, R.entraMeta) sono in prototipo/index.html.
   Qui c'è anche la pagina della moneta del Pozzo, dove le metà si pagano i debiti a vicenda. */
const SEGNI = ['prende', 'perfora', 'lento', 'scotta'], ICONE_SEGNI = { prende: 'preso' }, ICONE_REGOLE = { immuni: 'immuneFisico', link: 'legame', guscio: 'guscio' }, ICONE_DESIDERI = { punti: 'punto', cura: 'cura', energia: 'fulmine' };   // che cosa fanno i nemici del Pozzo, e che cosa si può chiedere
const FITTI = 3;   // con più nemici di così in una metà, ognuno si scrive più stretto
Object.assign(Schermate.prototype, {
  meta(chiave, valori) { return this.partita.t('grafica.schieramento.' + chiave, valori); },
  nelPozzo(chiave, valori) { return this.partita.t('grafica.pozzo.' + chiave, valori); },
  nomeSquadra(quale) { return this.partita.t(quale === 'gilda' ? 'sede.squadra' : 'sede.storia'); },
  // Con due squadre, chi sta scegliendo un buff o come riposare
  chiSceglie(f, p, chiave) { if (p.stato.schiera) f.paragrafo(this.meta(chiave, { squadra: this.nomeSquadra(p.stato.gilda ? 'gilda' : 'storia') }), ASPETTO.colori.testo, true); },
  schieramento(f, p) {
    if (p.stato.stampede) return this.ondata(f, p);
    const { stato } = p, due = R.mete(stato), { meta } = stato.schiera, qui = due[meta], puo = !meta, barre = due.length > 2, dati = { piano: stato.piano, numero: meta, totale: due.length, squadra: this.nomeSquadra(qui.squadra) };
    const cambia = () => { if (R.scambiaMete(stato)) { Effetti.fai('tocco'); p.incassa([]); this.rifai(); } };
    this.finestra(() => {
      f.titolo(barre ? this.nelPozzo('titoloBarre', dati) : this.meta('titolo', dati));
      f.paragrafo(barre ? this.nelPozzo(puo ? 'testoBarre' : 'poiBarre', dati) : this.meta(puo ? (due.some(m => m.nemici.length > FITTI) ? 'testoFitto' : 'testo') : 'poi', dati), undefined, true);
      f.colonne(due.map((m, i) => () => this.cartaMeta(f, p, m, i, i === meta, puo ? cambia : null, barre)), barre ? 130 : 150);
      this.segniNemici(f, p, due);
      f.fila([puo && { testo: this.meta('scambia'), azione: cambia }, { testo: this.meta('entra'), vivo: true, azione: () => { if (R.entraMeta(stato)) { Effetti.fai('porta'); p.incassa([]); p.piano(); } } }], 30);
    });
  },
  // Una metà: la stagione, la squadra che ci va, e i nemici uno sotto all'altro. testa ed eroi: per uno scontro che non è di due stagioni, come quelli della Stampede
  cartaMeta(f, p, { regola, guscio, stagione, squadra, fatta, debiti, nemici, testa, eroi = (squadra === 'gilda') === !!p.stato.gilda ? p.stato.eroi : p.stato.schiera.altra.eroi }, i, qui, azione, barre) {
    const C = ASPETTO.colori, { x, y, largo: l } = f, A = testa || ASPETTO.stagioni[stagione], intesta = testa ? testa.nome : barre ? this.nelPozzo('barra', { numero: i + 1 }) : this.meta(`stagioni.${stagione}`), passo = Math.min(28, Math.floor((l - 16 - 26) / (eroi.length - 1)));
    const pezzi = [], scrivi = (X, Y, t, c) => pezzi.push(() => f.testo(X, Y, t, c)), dentro = l - 16;
    let Y = y + 8;
    scrivi(x + 26, Y, intesta, A.colore);
    const titolo = f.larga(intesta), nome = testa ? testa.squadra : barre ? this.nelPozzo(squadra) : this.nomeSquadra(squadra), ciSta = t => 26 + titolo + 8 + f.larga(t) <= l - 8, vinta = testa?.vinta || this.meta('superata');   // c'è tanto da leggere: due cose stanno sulla stessa riga, quando ci stanno
    if (fatta) scrivi(x + l - 8 - f.larga(vinta), Y + (ciSta(vinta) ? 0 : 16), vinta, C.bene);
    if (!fatta && ciSta(nome)) scrivi(x + l - 8 - f.larga(nome), Y, nome, C.testo);
    Y += 16;
    if (fatta || !ciSta(nome)) for (const r of f.aCapo(nome, dentro)) { scrivi(x + 8, Y, r, C.testo); Y += 14; }
    const facce = Y; Y += 32;
    // Le regole di questa metà, quando ci sono: di fianco ai ritratti, se ci stanno, o nella riga sotto, una dopo l'altra
    const regole = [regola, guscio && 'guscio'].filter(Boolean).map(id => ({ id, nome: this.meta('regole.' + id) })), X0 = x + 8 + (eroi.length - 1) * passo + 26 + 8;
    const accanto = regole.every(r => X0 + 17 + f.larga(r.nome) <= x + l - 6);
    let q = x + 8;
    regole.forEach(({ id, nome }, k) => {
      const serve = 17 + f.larga(nome);
      if (!accanto && q > x + 8 && q + serve > x + l - 6) { q = x + 8; Y += 17; }
      const [X, Y0] = accanto ? [X0, facce + (regole.length > 1 ? k * 15 : 7)] : [q, Y];
      pezzi.push(() => f.icona(X, Y0 - 2, ICONE_REGOLE[id]));
      pezzi.push(() => this.spiegabile(f, p, X + 17, Y0, nome, A.colore));   // toccando la parola si legge che cos'è
      q += serve + 10;
    });
    if (regole.length && !accanto) Y += 17;
    // I debiti si vedono prima di entrare: contano per chi ci va adesso
    if (debiti) {
      const Y0 = Y, righe = f.aCapo(this.nelPozzo('nemici', { percento: p.pesoDebiti(debiti, squadra) }), dentro - 18);
      pezzi.push(() => f.icona(x + 8, Y0 - 2, 'moneta'));
      righe.forEach((r, k) => scrivi(x + 26, Y0 + k * 13, r, C.male));
      Y += righe.length * 13 + 4;
    }
    const fitto = nemici.length > FITTI;
    for (const n of nemici) {
      const X = x + 36, su = Y, vita = `${p.breve(n.pv)}${n.barre > 1 ? ' x' + n.barre : ''}`, ruolo = D.nemici[n.tipo]?.ruolo, segnoRuolo = ruolo && ASPETTO.stati.nemici['ruolo' + ruolo[0].toUpperCase() + ruolo.slice(1)].icona;
      pezzi.push(() => { f.scheda(x + 7, su, 24, 24, C.spento, C.bordo); f.ritratto(x + 9, su + 2, { ...n, lato: 'nemici' }); });
      // In tanti non c'è posto per una riga a testa di ogni cosa: tutto di seguito, e ciò che teme e ciò a cui resiste si riconosce dal colore
      if (fitto) {
        const nomi = f.aCapo(p.t(`nemici.${n.tipo}.nome`), l - 42), numero = v => Math.round(Math.abs(v) * 100) + '%', elementi = (quali, tinta) => Object.entries(n.resiste).filter(([, v]) => quali(v)).map(([e, v]) => [ASPETTO.elementi[e], numero(v), tinta]);
        for (const r of nomi) { scrivi(X, Y, r, C.testo); Y += 15; }
        Y -= 15;
        let q = X + f.larga(nomi.at(-1)) + 6;
        for (const [icona, testo, tinta = C.testo] of [segnoRuolo && [segnoRuolo], ['cura', vita], n.scudo && ['cupola', p.breve(n.scudo)], n.difesa && ['corazza', numero(n.difesa)], ...SEGNI.filter(k => n[k]).map(k => [ICONE_SEGNI[k] || k]), ...elementi(v => v < 0, C.bene), ...elementi(v => v > 0, C.male)].filter(Boolean)) {
          const serve = testo ? 16 + f.larga(testo) : 14;
          if (q + serve > x + l - 5) { Y += 15; q = Y > su + 25 ? x + 8 : X; }   // finito il ritratto, c'è posto anche sotto
          const X0 = q, Y0 = Y;
          pezzi.push(() => { f.icona(X0, Y0 - 2, icona); if (testo) f.testo(X0 + 16, Y0, testo, tinta); });
          q += serve + 5;
        }
        Y = Math.max(Y + 15, su + 27) + 3;
        continue;
      }
      const righeNome = f.aCapo(p.t(`nemici.${n.tipo}.${barre ? 'breve' : 'nome'}`), l - 44 - (segnoRuolo ? 18 : 0));
      if (segnoRuolo) { const Y0 = Y; pezzi.push(() => f.icona(X + f.larga(righeNome[0]) + 5, Y0 - 2, segnoRuolo)); }
      for (const r of righeNome) { scrivi(X, Y, r, C.testo); Y += 14; }
      // Vita, scudo, difesa e segni, uno accanto all'altro: chi non ci sta va a capo
      let q0 = X;
      for (const [icona, testo] of [['cura', vita], n.scudo && ['cupola', p.breve(n.scudo)], n.difesa && ['corazza', Math.round(n.difesa * 100) + '%'], ...SEGNI.filter(k => n[k]).map(k => [ICONE_SEGNI[k] || k, ''])].filter(Boolean)) {
        const serve = testo ? 16 + f.larga(testo) : 13;
        if (q0 > X && q0 + serve > x + l - 5) { q0 = X; Y += 16; }
        const X0 = q0, Y0 = Y;
        pezzi.push(() => { f.icona(X0, Y0 - 2, icona); if (testo) f.testo(X0 + 16, Y0, testo, C.testo); });
        q0 += serve + (testo ? 5 : 2);
      }
      Y += 16;
      // Prima ciò che teme, che è quello che serve per scegliere
      let dopo = 0;                           // dove finisce ciò che teme: ciò a cui resiste può seguire
      for (const [chiave, colore, quali] of [['teme', C.bene, e => e < 0], ['resiste', C.male, e => e > 0]]) {
        const voci = Object.entries(n.resiste).filter(([, v]) => quali(v));
        if (!voci.length) continue;
        const nome = this.meta(chiave);
        const tutte = f.larga(nome) + 6 + voci.reduce((t, [, v]) => t + 22 + f.larga(Math.round(Math.abs(v) * 100) + '%'), -7), segue = dopo && dopo + 8 + tutte <= x + l - 8;
        if (segue) Y -= 15;
        let q = segue ? dopo + 8 : x + 8;
        scrivi(q, Y, nome, colore);
        q += f.larga(nome) + 6;
        for (const [e, v] of voci) {
          const numero = Math.round(Math.abs(v) * 100) + '%', serve = 15 + f.larga(numero);
          if (q + serve > x + l - 8) { q = x + 8 + f.larga(nome) + 6; Y += 15; }
          const X0 = q, Y0 = Y;
          pezzi.push(() => { f.icona(X0, Y0 - 2, ASPETTO.elementi[e]); f.testo(X0 + 15, Y0, numero, C.testo); });
          q += serve + 7;
        }
        dopo = q - 7;
        Y += 15;
      }
      Y += 3;
    }
    const a = Y - y + 2;
    f.scheda(x, y, l, a, fatta ? C.fatta : qui ? C.scheda : C.spento, qui ? A.colore : C.bordo, f.fondo, qui ? 2 : 1);
    f.icona(x + 8, y + 6, A.icona);
    for (const e of eroi.keys()) {
      const { tipo, pv } = eroi[e], X = x + 8 + e * passo;
      f.scheda(X, facce, 26, 26, C.spento, pv > 0 ? C.bene : C.male);
      f.fondo.fillStyle(f.colore({ tipo })); f.fondo.fillRect(X + 2, facce + 2, 22, 22);
      f.ritratto(X + 3, facce + 3, { tipo, lato: 'eroi' });
    }
    for (const fai of pezzi) fai();
    if (azione) f.tocchi.push({ x, y, l, a, azione });
    f.y += a + 6;
  },
  // Che cosa vogliono dire i segni accanto alla vita: solo quelli che ci sono, e toccandoli si legge tutto
  segniNemici(f, p, mete) {
    const ci = SEGNI.filter(k => mete.some(m => m.nemici.some(n => n[k])));
    this.parole(f, p, ci.map(k => ({ icona: ICONE_SEGNI[k] || k, testo: this.nelPozzo('segni.' + k) })));
  },
  // Voci in fila, a capo e centrate, ognuna con la sua icona. Le parole del glossario si possono toccare
  parole(f, p, voci) {
    const righe = [[]], larga = v => 17 + f.larga(v.testo), somma = r => r.reduce((t, v) => t + larga(v) + 14, -14);
    for (const v of voci) { if (righe.at(-1).length && somma([...righe.at(-1), v]) > f.largo) righe.push([]); righe.at(-1).push(v); }
    for (const r of righe.filter(r => r.length)) {
      let X = f.x + Math.floor((f.largo - somma(r)) / 2);
      for (const v of r) {
        f.icona(X, f.y - 1, v.icona);
        this.spiegabile(f, p, X + 17, f.y + 1, v.testo, v.colore);
        X += larga(v) + 14;
      }
      f.y += 16;
    }
    if (righe[0].length) f.y += 4;
  },
  spiegabile(f, p, x, y, testo, colore = ASPETTO.colori.tenue) {
    const s = Glossario.segna(testo, p.lingua, { visti: f.visti }), { pulita, parole } = Glossario.leggi(s.testo, s.ids);
    f.testo(x, y, pulita, colore);
    f.sottolinea(x, y, parole, (zona, id) => f.tocchi.push({ ...zona, parola: id, azione: () => this.spiegazione.apri(id, p) }));
  },

  // La moneta nel pozzo: quale desiderio, che cosa darebbe adesso e chi ne paga il conto. Si apre durante lo scontro, che intanto resta fermo
  desiderio(f, p) {
    const { stato } = p, C = ASPETTO.colori, m = R.monetaDi(stato), paga = R.chiPaga(stato), poi = R.pattiPoi(stato), { debiti, pagati } = stato.schiera, qui = stato.gilda ? 'gilda' : 'storia';
    const blocchi = Object.fromEntries(Object.keys(m.desideri).map(k => [k, R.bloccoDesiderio(stato, k)])), [primo] = Object.values(blocchi), tutti = primo && Object.values(blocchi).every(b => b === primo) && primo;
    const motivo = b => (['gia', 'debito', 'inutile'].includes(b) ? p.t('desideri.' + b) : this.nelPozzo('adesso'));
    this.finestra(() => {
      f.titolo(this.nelPozzo('titolo'));
      const testo = this.nelPozzo(paga ? 'testo' : 'testoSubito', { squadra: paga && this.nomeSquadra(paga), percento: p.pesoDebiti(1, paga || qui, poi) }), s = Glossario.segna(testo, p.lingua, { visti: f.visti });
      for (const r of f.aCapo(s.testo, f.largo)) {
        const { pulita, parole } = Glossario.leggi(r, s.ids), X = f.x + Math.floor((f.largo - f.larga(pulita)) / 2);
        f.testo(X, f.y, pulita, C.testo);
        f.sottolinea(X, f.y, parole, (zona, id) => f.tocchi.push({ ...zona, parola: id, azione: () => this.spiegazione.apri(id, p) }));
        f.y += 14;
      }
      if (poi.chi) f.paragrafo(this.nelPozzo('riscuote', { chi: p.t(`nemici.${poi.chi}.nome`), ognuno: Math.round(poi.interessi * 100), calma: Math.round(poi.calma * 100) }), C.intesa, true);   // chi riscuoterà questo debito
      f.y += 5;
      // I debiti di tutti: in oro chi paga questo
      const voci = Object.keys(debiti).map(k => ({ nome: this.nomeSquadra(k), quanti: debiti[k], tinta: k === paga ? C.oro : C.tenue })), larga = v => f.larga(v.nome) + 5 + m.massimo * 6, somma = voci.reduce((t, v) => t + larga(v) + 16, -16), insieme = somma <= f.largo;
      let X = f.x + Math.floor((f.largo - somma) / 2);
      for (const v of voci) {
        if (!insieme) X = f.x + Math.floor((f.largo - larga(v)) / 2);
        f.testo(X, f.y, v.nome, v.tinta);
        f.tacche(X + f.larga(v.nome) + 5, f.y, v.quanti, m.massimo);
        X += larga(v) + 16;
        if (!insieme) f.y += 15;
      }
      f.y += insieme ? 19 : 4;
      if (pagati) f.paragrafo(this.nelPozzo('pagate', { percento: p.pesoDebiti(pagati, qui) }), C.male, true);
      if (tutti) f.paragrafo(motivo(tutti), C.male, true);
      const valori = { punti: R.resaDesiderio(stato, 'punti'), energia: R.resaDesiderio(stato, 'energia'), cura: Math.round(R.resaDesiderio(stato, 'cura') * 100), percento: Math.round(R.resaDesiderio(stato, 'cura') * 100), danno: Math.round(m.danno * 100), massimo: m.massimo };
      f.colonne(Object.keys(m.desideri).map(k => () => f.carta({ titolo: p.t('desideri.' + k, { ...valori, valore: valori[k] }), icona: ICONE_DESIDERI[k], spenta: !!blocchi[k], minimo: p.stanza.formato.largo > 400 ? 90 : 0,
        righe: this.effettoDesiderio(f, p, k).map(testo => ({ testo, colore: blocchi[k] ? C.tenue : C.testo, piana: true })), stato: blocchi[k] && !tutti ? motivo(blocchi[k]) : '', azione: () => p.desidera(k) })), 170);
      f.fila([{ testo: p.t('grafica.nonOra'), azione: () => this.chiudi(), vivo: true }]);
    });
    this.indietro = () => this.chiudi();
  },
  // Quello che cambierebbe davvero, provato su una copia: "10 → 40" per ognuno che riceve qualcosa
  effettoDesiderio(f, p, quale) {
    const { stato } = p, copia = JSON.parse(JSON.stringify(stato));
    if (!R.desidera(copia, quale)) return [];
    const ora = (chi, prima, dopo) => this.nelPozzo('ora', { chi, prima, dopo }).trim().replaceAll(' ', SPAZIO_FERMO), eroi = stato.eroi.map((e, i) => [e, copia.eroi[i]]).filter(([e]) => e.pv > 0);
    const cambia = campo => eroi.filter(([e, d]) => e[campo] !== d[campo]).map(([e, d]) => ora(p.nomeEroe(e.id), e[campo], d[campo]));
    if (quale === 'punti') return [ora('', stato.punti, copia.punti)];
    const voci = quale === 'cura' ? cambia('pv') : [...(copia.energia !== stato.energia && R.coppia(stato).length ? [ora(p.t('grafica.pozzo.insieme'), stato.energia, copia.energia)] : []), ...cambia('energia')], liberi = eroi.filter(([e, d]) => (e.lento || e.scotta) && !d.lento && !d.scotta).map(([e]) => p.nomeEroe(e.id));
    return [voci.join(', '), ...(quale === 'cura' && liberi.length ? [this.nelPozzo('libera', { chi: liberi.join(', ') })] : [])].filter(Boolean);
  },
});
