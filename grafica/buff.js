/* BUFF: la pagina che si apre quando un piano è superato, con i buff tra cui scegliere. Di ognuno si legge che cosa fa, chi aiuta nella squadra e con quali di quelli già presi si combina.
   Chi aiuta e che cosa si combina lo dicono le regole (R.aiutati e R.combinati, da legamiBuff in DATI); icone, colori e misure sono in ASPETTO.buff.
   La pagina è fatta di pezzi che vanno bene anche altrove: sceltaBuff disegna le carte di un elenco qualsiasi, vitaRecuperata la riga con la squadra. */
Object.assign(Schermate.prototype, {
  delBuff(chiave, valori) { return this.partita.t('grafica.buff.' + chiave, valori); },
  buff(f, p) {
    const { stato } = p, C = ASPETTO.colori, fatto = (riuscito, suono) => { if (riuscito) { Effetti.fai(suono); p.incassa([]); ['percorso', 'buff'].includes(stato.fase) ? this.poi(p) : stato.stampede ? p.risorgono() : p.piano(); } }, scegli = id => fatto(R.scegliBuff(stato, id), 'buff'), rialza = R.puoRialzare(stato), oro = rialza && !stato.offerta.length;
    this.finestra(() => {
      const { x, y, largo } = f, fondo = p.stanza.formato.alto - 24;
      const disegna = stretta => {            // stretta: con meno spazio e un solo buff combinato per carta (1), o nessuno (2), quando altrimenti si dovrebbe scorrere
        f.titolo(stato.stampede ? this.st('offre') : rialza ? p.t(oro ? 'ui.pianoRialzaOro' : 'ui.pianoRialza', { piano: stato.piano }) : R.pianoAttuale(stato).raro ? p.t('ui.guardianoVinto') : p.t('ui.pianoSuperato', { piano: stato.piano }));
        this.chiSceglie(f, p, 'buff');
        if (stato.stampede) f.paragrafo(this.st('perScontro', { squadra: this.nomeSquadraStampede(p) }), C.testo, true);
        if (stato.trovati) f.paragrafo(p.t('materiali.primaVolta', stato.trovati), C.oro, true);
        if (stato.saliti.length) f.paragrafo(p.testoSaliti(stato.saliti), C.oro, true);
        f.y += stretta ? 1 : 4;               // sul bordo delle carte c'è il numero da premere
        if (oro) this.cartaLarga(f, p, { icona: 'oro', colore: C.oro, titolo: p.t('ui.tieniOro'), testo: p.t('ui.tieniOroTesto', { oro: p.cifra(R.oroStrada(stato, stato.piano)) }) }, () => scegli());
        else this.sceltaBuff(f, p, stato.offerta, scegli, stretta ? 2 - stretta : undefined);
        if (rialza) {
          f.y += stretta ? 0 : 4;
          this.cartaLarga(f, p, { icona: 'intoccabile', colore: C.bene, titolo: p.t('ui.rialza'), testo: p.t('ui.rialzaTesto', { percento: Math.round(D.generali.rialzo.vita * 100) }), chi: stato.eroi.filter(e => e.pv <= 0) }, () => fatto(R.rialzaCaduti(stato), 'cura'));
        }
        f.y += stretta ? 0 : 4;
        this.vitaRecuperata(f, p);
        f.y += stretta ? 0 : 3;
        if (!stato.stampede) this.piedeBuff(f, p);
      };
      disegna(0);
      for (const stretta of rialza ? [1, 2] : [1]) if (f.y > fondo) { f.ripulisci(x, y, largo); disegna(stretta); }
    });
  },

  // --- Le carte ---
  // Una accanto all'altra se ci stanno, altrimenti una sotto all'altra, tutte alte uguali
  sceltaBuff(f, p, ids, scegli, combinati) {
    const { x, y, largo } = f, quante = largo >= ids.length * 160 + (ids.length - 1) * 8 ? ids.length : 1, l = quante > 1 || ids.length > 1 ? Math.floor((largo - (quante - 1) * 8) / quante) : Math.min(largo, 300);
    const da = x + Math.floor((largo - quante * l - (quante - 1) * 8) / 2), carte = ids.map(id => this.misuraBuff(f, p, id, l, combinati)), alta = ['testa', 'testo', 'piede'].reduce((t, k) => t + Math.max(...carte.map(c => c[k])), 0);
    for (const k of ['testa', 'piede']) { const m = Math.max(...carte.map(c => c[k])); for (const c of carte) c[k] = m; }
    carte.forEach((c, i) => this.cartaScelta(f, p, c, { x: da + i % quante * (l + 8), y: y + Math.floor(i / quante) * (alta + 10), l, a: alta }, () => scegli(c.id)));
    f.y = y + Math.ceil(ids.length / quante) * (alta + 10) - 2;
  },
  // Una scelta che non è un buff, larga quanto la pagina: l'oro della strada, o rialzare chi è a terra. chi: i ritratti in fondo, sotto al testo se di fianco non ci stanno
  cartaLarga(f, p, { icona, colore, titolo, testo, chi = [] }, azione) {
    const C = ASPETTO.colori, { x, y, largo: l } = f, volti = chi.length * 24, sotto = volti > 0 && l - 60 - volti < 260, righe = f.aCapo(testo, l - 60 - (sotto ? 0 : volti)), a = 22 + righe.length * 14 + (sotto ? 24 : 0);
    f.scheda(x, y, l, a, C.scheda, colore, f.fondo, 2);
    f.tocchi.push({ x, y, l, a, azione });
    f.icona(x + 12, y + Math.floor((a - 26) / 2), icona, 2);
    f.testo(x + 48, y + 5, titolo, colore);
    righe.forEach((r, i) => f.testo(x + 48, y + 19 + i * 14, r, C.testo));
    chi.forEach((e, i) => {
      const X = sotto ? x + 48 + i * 24 : x + l - 10 - volti + i * 24 + 4, Y = sotto ? y + a - 26 : y + Math.floor((a - 20) / 2);
      f.fondo.fillStyle(f.colore({ tipo: e.id })); f.fondo.fillRect(X, Y, 20, 20);
      f.ritratto(X, Y, { id: e.id, tipo: e.id, lato: 'eroi' });
    });
    f.y = y + a + 6;
  },
  // La parola sotto al nome e il colore del riquadro: raro, della zona, della gilda, o la categoria che ha nelle strade
  tipoBuff(p, id) {
    const { colori } = ASPETTO.buff, { raro, regione } = D.buff[id], categoria = R.categoriaDi(id), zona = regione && p.t(`regioni.${regione}.breve`);
    if (raro) return { nome: [this.delBuff('raro'), zona].filter(Boolean).join(', '), colore: colori.raro };
    if (zona) return { nome: zona, colore: colori.stelle };
    return categoria ? { nome: p.t(`strade.${categoria}.nome`), colore: colori[categoria] } : { nome: this.delBuff('gilda'), colore: colori.gilda };
  },
  // Le righe di una carta larga l, e quanto è alta ogni sua parte
  // massimo: quanti buff combinati si nominano; con 0 quella parte non c'è
  misuraBuff(f, p, id, l, massimo = ASPETTO.buff.combinati) {
    const { stato } = p, { riquadro } = ASPETTO.buff, dentro = l - 20, nome = p.t(`buff.${id}.nome`), nomi = f.aCapo(nome, dentro - riquadro - 8);
    const forte = (stato.stampede && !!D.buff[id].potenziato) || undefined;   // nella Stampede arrivano già potenziati
    const { testo, ids } = Glossario.segna(p.t(`buff.${id}.testo`, R.valoriBuff(stato, id, forte)), p.lingua, { mosse: true, tranne: nome, visti: f.visti, chi: Glossario.delBuff(id, p.lingua) }), righe = f.aCapo(testo, dentro).map(r => Glossario.leggi(r, ids));
    // I buff già presi con cui si combina: icona e nome, uno di fianco all'altro finché ci stanno. Senza buff presi non c'è niente da dire
    const con = R.combinati(stato, id), pezzi = con.slice(0, massimo).map(x => ({ icona: ASPETTO.buff.icone[x], testo: p.t(`buff.${x}.nome`) })), resto = con.length - pezzi.length;
    const file = [[]], quanto = v => 17 + f.larga(v.testo) + (v.piu ? 6 + f.larga(v.piu) : 0), somma = r => r.reduce((t, v) => t + quanto(v) + 10, 0);
    if (resto && massimo) pezzi.at(-1).piu = this.delBuff('altri', { numero: resto });
    for (const v of pezzi) { if (file.at(-1).length && somma(file.at(-1)) + quanto(v) > dentro) file.push([]); file.at(-1).push(v); }
    const combina = stato.buff.length > 0 && massimo > 0;
    return { id, nomi, righe, file, con, quanto, combina, testa: 10 + Math.max(riquadro, nomi.length * 14 + 14) + 8, testo: righe.length * 14 + 9, piede: 26 + (combina ? 20 + (con.length ? file.length * 16 : 0) : 0) + 6 };
  },
  cartaScelta(f, p, { id, nomi, righe, file, con, quanto, combina, testa, piede }, { x, y, l, a }, azione) {
    const C = ASPETTO.colori, { riquadro, icone, spenti } = ASPETTO.buff, { stato } = p, tipo = this.tipoBuff(p, id), X = x + 10, alto = Math.max(riquadro, nomi.length * 14 + 14);
    f.scheda(x, y, l, a, C.scheda, D.buff[id].raro ? tipo.colore : 0x8a93bd, f.fondo, D.buff[id].raro ? 2 : 1);
    f.tocchi.push({ x, y, l, a, azione });
    f.scheda(X, y + 10, riquadro, riquadro, C.fondo, tipo.colore, f.fondo, 2);
    f.icona(X + Math.floor((riquadro - 26) / 2), y + 10 + Math.floor((riquadro - 26) / 2), icone[id], 2);
    const da = y + 10 + Math.floor((alto - nomi.length * 14 - 14) / 2) + 2;
    nomi.forEach((r, i) => f.testo(X + riquadro + 8, da + i * 14, r, C.testo));
    f.testo(X + riquadro + 8, da + nomi.length * 14, tipo.nome, tipo.colore);
    righe.forEach(({ pulita, parole }, i) => {
      f.testo(X, y + testa + i * 14, pulita, C.testo);
      f.sottolinea(X, y + testa + i * 14, parole, (zona, parola) => f.tocchi.push({ ...zona, parola, azione: () => this.spiegazione.apri(parola, p) }));
    });
    // In fondo, alla stessa altezza in ogni carta: la squadra, con chi non c'entra spento, e i buff che si combinano
    let Y = y + a - piede;
    const chi = R.aiutati(stato, id), detto = this.delBuff('aiuta'), inizio = X + f.larga(detto) + 8, passo = Math.min(24, Math.floor((x + l - 10 - inizio - 20) / Math.max(1, stato.eroi.length - 1)));
    f.testo(X, Y + 5, detto, C.tenue);
    stato.eroi.forEach((e, i) => {
      const qui = inizio + i * passo, si = chi.includes(e.id);
      f.fondo.fillStyle(si ? f.colore({ tipo: e.id }) : C.spento); f.fondo.fillRect(qui, Y, 20, 20);
      f.ritratto(qui, Y, { id: e.id, tipo: e.id, lato: 'eroi' }).setAlpha(si ? 1 : spenti);
    });
    if (!combina) return;
    Y += 28;
    f.testo(X, Y, this.delBuff(con.length ? 'combina' : 'nonCombina'), con.length ? C.bene : C.tenue);
    Y += 15;
    file.forEach((riga, i) => {
      let q = X;
      for (const v of riga) {
        f.icona(q, Y + i * 16 - 1, v.icona);
        f.testo(q + 17, Y + i * 16, v.testo, C.testo);
        if (v.piu) f.testo(q + quanto(v) - f.larga(v.piu), Y + i * 16, v.piu, C.tenue);
        q += quanto(v) + 10;
      }
    });
  },

  // --- Sotto alle carte ---
  // Quanta vita ha ognuno, e quanta ne ha appena recuperata
  vitaRecuperata(f, p) {
    const C = ASPETTO.colori, { eroi } = p.stato, voci = eroi.map(e => ({ e, vita: e.pv > 0 ? p.breve(e.pv) : p.t('ui.giu', { chi: '' }).trim(), piu: e.pv > e.pvPrima ? '+' + p.breve(e.pv - e.pvPrima) : '' })), l = Math.max(...voci.map(v => 25 + f.larga(v.vita) + (v.piu ? 5 + f.larga(v.piu) : 0)));
    const quante = Math.max(1, Math.min(voci.length, Math.floor((f.largo + 12) / (l + 12))));
    for (let i = 0; i < voci.length; i += quante) {
      const riga = voci.slice(i, i + quante);
      let x = f.x + Math.floor((f.largo - riga.length * l - (riga.length - 1) * 12) / 2);
      for (const { e, vita, piu } of riga) {
        f.fondo.fillStyle(f.colore({ tipo: e.id })); f.fondo.fillRect(x, f.y, 20, 20);
        f.ritratto(x, f.y, { id: e.id, tipo: e.id, lato: 'eroi' });
        f.testo(x + 25, f.y + 5, vita, e.pv > 0 ? C.testo : C.male);
        if (piu) f.testo(x + 30 + f.larga(vita), f.y + 5, piu, C.bene);
        x += l + 12;
      }
      f.y += 24;
    }
    f.y += 4;
    if (!R.puoRialzare(p.stato)) this.restaGiu(f, p);
  },
  // Quanto si è guadagnato finora e, di fianco se ci stanno, il camerino e il pulsante per rileggere i buff che si hanno
  piedeBuff(f, p) {
    const { stato } = p, finora = p.finora(), n = stato.buff.length, largo = v => f.larga(v.testo) + (v.icona ? 18 : 0) + 20;
    const voci = [R.camerinoAperto(stato) && { testo: p.t('ui.camerino'), icona: 'cerone', azione: () => { this.daCamerino = 'buff'; this.vai('camerino'); } },
      n && { testo: this.delBuff('presi', { numero: n }), azione: () => this.vai('buffPresi') }].filter(Boolean), tutti = voci.reduce((t, v) => t + largo(v) + 8, 0);
    if (!voci.length || f.larga(finora) + 12 + tutti > f.largo) { f.paragrafo(finora, undefined, true); if (voci.length) f.fila(voci, 28); return; }
    f.testo(f.x, f.y + 9, finora, ASPETTO.colori.tenue);
    let x = f.x + f.largo - tutti + 8;
    for (const v of voci) { f.bottone(x, f.y, largo(v), 28, v.testo, v.azione, v); x += largo(v) + 8; }
    f.y += 34;
  },
});
