/* COMANDI: il messaggio, i punti abilità con l'Intesa, le mosse di chi è di turno (tre, o sei con Promessa da bambini) e il pulsante che annulla. Dove stanno lo dice scontro/posti.js. */
Object.assign(Pannello.prototype, {
  disegnaMessaggio() {
    const p = this.partita, C = ASPETTO.colori, M = this.scena.formato.messaggio;
    const letta = p.lettura || (p.mioTurno && p.anteprima);   // ciò che sta sotto al mouse, o al cursore
    const testo = letta && letta !== p.scelta ? `${p.nomeMossa(letta)}\n${p.testoMossa(letta)}` : p.detto();
    const mossa = letta || p.mostrata, tranne = mossa ? p.nomeMossa(mossa) : '';
    const chi = Glossario.diMossa(mossa || p.detto.di, p.stato.attore);   // di chi si legge: energia e ulti si spiegano per lui
    const segnato = Glossario.segna(testo, p.lingua, { tranne, chi });
    let intere = this.aCapo(segnato.testo, M.largo), nome = 0;
    // Una descrizione troppo lunga non si taglia: prima si accorcia l'invito, e se non basta resta soltanto il nome della mossa, con il testo subito dopo
    const [titolo, ...altro] = segnato.testo.split('\n');
    if (mossa && altro.length && (intere.length > M.righe || this.larga(titolo) > M.largo)) {
      const breve = !letta && p.detto.breve?.();
      if (breve) intere = this.aCapo([breve, ...altro].join('\n'), M.largo);
      if (!breve || intere.length > M.righe) { intere = this.aCapo(`${tranne}: ${altro.join(' ')}`, M.largo); nome = this.larga(tranne + ':'); }
    }
    const righe = intere.slice(0, M.righe), y = M.y + Math.floor((M.righe - righe.length) * 6);
    this.parole = [];
    righe.forEach((r, i) => {
      const { pulita, parole } = Glossario.leggi(r, segnato.ids);
      this.testo(M.x, y + i * 14, pulita, i || nome || !mossa ? C.testo : C.oro);
      if (nome && !i) this.testo(M.x, y, tranne + ':', C.oro);
      this.sottolinea(M.x, y + i * 14, parole, (zona, id) => this.parole.push({ ...zona, id }));
    });
  },

  disegnaPunti() {
    const p = this.partita, C = ASPETTO.colori, max = R.puntiMassimi(p.stato), maxIntesa = R.intesaMassima(p.stato);
    const F = this.comandi(), y = F.punti[1], mossa = p.mioTurno && p.mostrata, k = mossa && D.skill[mossa];
    const dopo = !k ? p.punti : k.guadagno ? Math.min(max, p.punti + R.guadagno(p.stato, k)) : p.punti - R.costoDi(p.stato, mossa);   // quanti ne resterebbero
    let x = F.punti[0];
    const punti = p.t('ui.punti', { punti: p.punti, massimo: max }), intesa = p.t('ui.intesa', { livello: p.intesa, massimo: maxIntesa });
    this.testo(x, y, punti);
    x += this.larga(punti) + 5;
    // Con i buff che alzano i massimi, e poco posto, prima si stringono i punti e poi le tacche dell'Intesa
    const misura = tacca => { const fine = F.intesa - maxIntesa * tacca; return { tacca, fine, passo: Math.min(14, Math.floor((fine - this.larga(intesa) - 9 - x) / max)) }; };
    const { tacca, fine, passo } = [9, 7, 5].map(misura).find(m => m.passo >= 9) || misura(5);
    for (let i = 0; i < max; i++) this.icona(x + i * passo, y - 2, i < (this.pulsa ? dopo : p.punti) ? 'punto' : 'puntoVuoto');   // quelli che cambierebbero lampeggiano
    if (!this.insieme()) return;              // l'Intesa è di John e Jane
    x = fine;
    for (let i = 0; i < maxIntesa; i++) {
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(x + i * tacca, y - 1, tacca - (tacca > 5 ? 2 : 1), 12);
      this.fondo.fillStyle(i < p.intesa ? C.intesa : C.spento); this.fondo.fillRect(x + i * tacca + 1, y, tacca - (tacca > 5 ? 4 : 3), 10);
    }
    this.testo(x - this.larga(intesa) - 5, y, intesa);
  },

  // Chi colpisce o aiuta una mossa, in due parole
  suChi(id) {
    const { stato } = this.partita, k = mossaDi(id);
    return this.partita.t('grafica.scontro.suChi.' + (k.soloSe ? 'se' : k.bersaglio === 'alleato' ? 'alleato' : R.colpisceTutti(stato, id) ? 'tutti' : 'nemico'));
  },
  // Il numero di una mossa: il danno, la cura, lo scudo o quante volte vale
  quantoFa(id, eroe) {
    const p = this.partita, k = D.skill[id], v = R.valoriSkill(p.stato, eroe, id);
    return k.benedice ? `+${v.percento}%` : k.molt ? p.cifra(v.danno) : k.para || k.apposta ? `x${v.colpi}` : k.provoca || k.copre ? '' : k.braci ? `x${v.accende}` : v.cura ? '+' + p.cifra(v.cura) : v.scudo ? '+' + p.cifra(v.scudo) : '';
  },
  // Quando sono sei: nome e costo sulla prima riga, il numero sotto. Una riga di colore a sinistra dice di chi è la mossa
  mossaBassa(r, id, { libera, scelta, vietata, tinta, eroe, di }) {
    const p = this.partita, C = ASPETTO.colori, k = D.skill[id], nome = p.nomeMossa(id), costo = k.guadagno ? `+${R.guadagno(p.stato, k)}` : `−${R.costoDi(p.stato, id)}`, poco = !k.guadagno && R.costoDi(p.stato, id) > p.punti;
    this.fondo.fillStyle(libera ? this.colore(p.vista.get(di)) : C.bordo); this.fondo.fillRect(r.x + 3, r.y + 4, 3, r.a - 8);
    const giu = r.y + r.a - 13, danno = this.quantoFa(id, eroe);
    this.testo(r.x + 9, r.y + 3, this.corto(nome, r.l - 12), vietata ? C.male : scelta ? C.oro : tinta);
    this.testo(r.x + 9, giu, costo, poco ? C.male : k.guadagno ? (R.guadagno(p.stato, k) ? C.bene : C.male) : tinta);
    this.icona(r.x + 10 + this.larga(costo), giu - 2, poco ? 'puntoVuoto' : 'punto');
    this.testo(r.x + r.l - 5 - (Controller.modo ? 15 : 0) - this.larga(danno), giu, danno, tinta);   // a destra resta il posto del tasto
  },
  disegnaSkill() {
    const p = this.partita, C = ASPETTO.colori, { posti, largo, alto } = this.comandi().skill;
    this.mosse().slice(0, posti.length).forEach((id, i) => {
      const r = { x: posti[i][0], y: posti[i][1], l: largo, a: alto }, k = D.skill[id], libera = p.mioTurno && !R.blocco(p.stato, id), scelta = p.mioTurno && p.scelta === id, vietata = libera && R.vietata(p.stato, id).length > 0;
      this.scheda(r.x, r.y, r.l, r.a, scelta ? 0x5a4020 : libera ? C.scheda : C.spento, vietata ? C.male : scelta ? C.bordoVivo : libera ? 0x8a93bd : C.bordo, this.fondo, scelta ? 2 : 1);
      if (p.copertaIn(i)) return this.dorso(r.x, r.y, r.l, r.a, R.coperte(p.stato) && p.mioTurno);
      const tinta = libera ? C.testo : C.tenue, giu = r.y + r.a - 17, eroe = this.chiMostra().id, di = Object.keys(D.personaggi).find(e => D.personaggi[e].skill.includes(id));
      if (r.a < 40) { this.mossaBassa(r, id, { libera, scelta, vietata, tinta, eroe, di }); return; }
      const nome = p.nomeMossa(id), righe = this.larga(nome) <= r.l - 9 ? [nome] : this.aCapo(nome, r.l - 6), due = righe.length > 1;   // un nome lungo va su due righe
      righe.forEach((t, i) => this.testo(r.x + Math.min(6, Math.floor((r.l - this.larga(t)) / 2)), r.y + (due ? 2 + i * 11 : 6), t, scelta ? C.oro : tinta));
      // Su chi va, oppure perché conviene pensarci due volte
      const annoia = p.mioTurno && R.annoia(p.stato, id), avviso = vietata ? p.t('grafica.vietata') : annoia ? p.t('grafica.annoia', { favore: segno(D.generali.favore.ripete) }) : '';
      this.testo(r.x + 6, r.y + (due ? 27 : 20) + (r.a > 60 && !due ? 3 : 0), avviso || this.suChi(id), avviso ? C.male : C.tenue);
      const costo = k.guadagno ? `+${R.guadagno(p.stato, k)}` : `−${R.costoDi(p.stato, id)}`, poco = !k.guadagno && R.costoDi(p.stato, id) > p.punti;
      this.testo(r.x + 6, giu + 2, costo, poco ? C.male : k.guadagno ? (R.guadagno(p.stato, k) ? C.bene : C.male) : tinta);
      this.icona(r.x + 7 + this.larga(costo), giu, poco ? 'puntoVuoto' : 'punto');
      const danno = this.quantoFa(id, eroe);
      this.testo(r.x + r.l - 6 - this.larga(danno), giu + 2, danno, tinta);
      this.icona(r.x + r.l - 21 - this.larga(danno), giu, iconaSkill(di, id));
    });
  },
  // Compare solo quando c'è qualcosa da lasciar perdere. Sta in basso nella scena, dalla parte dove non ci sono le targhe dei nemici
  disegnaAnnulla() {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, nome = p.t('grafica.controller.aiuti.annulla'), l = this.larga(nome) + 14, a = 22, x = F.largo > F.alto ? 4 : F.largo - 4 - l, y = F.scena - a - 3;
    const c = p.daAnnullare && !(p.dettagli && !p.scelta);
    this.metti(this.zonaAnnulla, c && [x, y - 2, l, a + 4]);
    if (!c) return;
    this.scheda(x, y, l, a, C.scheda, C.male);
    this.testo(x + 7, y + 6, nome);
  },
});
