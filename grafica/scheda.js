/* SCHEDA: tutto ciò che c'è da sapere di un personaggio, in una pagina sola: statistiche, poi gear, poi abilità.
   È una delle schermate, con le stesse tab. Di lato in orizzontale, in cima in verticale, chi è: disegno, nome e livello. */
Object.assign(Schermate.prototype, {
  // La prima volta serve a scegliere chi si vuole essere: la tab aperta è già la scelta, e il pulsante entra nella torre
  eroi(f, p) {
    const C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, prima = !p.squadra.scelta, verticale = F.alto > F.largo, { lato } = ASPETTO.scheda, cima = 41 + this.altoTab();
    const area = verticale ? undefined : { x: lato, y: cima, l: F.largo - lato, a: F.alto - cima };
    if (prima) this.ramo = p.squadra.protagonista;
    this.paginaTab(prima ? p.t('ui.chiSei') : this.v('personaggi'), { scegli: id => { this.ramo = id; this.slotAperto = null; if (prima && D.personaggi[id].ruolo === 'protagonista') { p.squadra.protagonista = id; p.salva(); } } }, id => {
      if (verticale) this.schedaChi(f, id);
      else {
        Object.assign(c, { x: 8, y: cima + 8, largo: lato - 12 });
        this.schedaChi(c, id);
        f.largo = area.l - 16;
      }
      if (prima) f.paragrafo(p.t('ui.chiSeiTesto'));
      this.schedaStatistiche(f, id);
      this.schedaGear(f, id);
      this.schedaAbilita(f, id);
    }, area);
  },
  s(chiave, valori) { return this.partita.t('grafica.scheda.' + chiave, valori); },
  // Il nome di una parte della scheda, con una riga che arriva fino in fondo. nota: due parole a destra
  sezione(f, testo, nota = '') {
    const C = ASPETTO.colori, da = f.x + f.larga(testo) + 8, a = f.x + f.largo - (nota ? f.larga(nota) + 8 : 0);
    f.testo(f.x, f.y, testo, C.oro);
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
        Object.assign(squadra, { protagonista: id, scelta: true });
        p.salva();
        prima ? p.entra(false) : this.rifai();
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
    f.bottone(f.x, f.y, f.largo, 30, this.scriveLivello(id, prossimo), () => this.alza(() => R.alzaEroe(pr, id)), { spento: !!prossimo.blocco });
    f.y += 36;
  },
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
  statisticheDi(pr, id) { const { percento, molt } = R.criticoDi(pr, id); return { ...R.statistiche(pr, id), critico: percento, dannoCritico: molt }; },
  // Quelle di adesso e, in verde, quanto viene da gear, skill tree e tempra
  valoriScheda(id, pr = this.partita.progressi) {
    const scrive = n => n.toLocaleString(this.partita.lingua, { maximumFractionDigits: 2, useGrouping: false }), nudo = { ...pr, equip: { ...pr.equip, [id]: {} }, nodi: [], tempra: {}, sovratempra: [], votiva: false };
    const [ora, senza] = [pr, nudo].map(x => this.statisticheDi(x, id));
    return ['vita', 'attacco', 'velocita', 'critico', 'dannoCritico'].map(nome => {
      const [prima, dopo] = [nome === 'dannoCritico' ? 'x' : '', nome === 'critico' ? '%' : ''], piu = Math.round((ora[nome] - senza[nome]) * 100) / 100;
      return { nome, valore: prima + scrive(ora[nome]) + dopo, piu: piu ? this.conSegno(piu) + dopo : '' };
    });
  },
  conSegno(n) { return (n < 0 ? '−' : '+') + Math.abs(n).toLocaleString(this.partita.lingua, { maximumFractionDigits: 2, useGrouping: false }); },
  // Che cosa cambia mettendosi quel pezzo, con tutto il resto addosso: una riga verde per ciò che sale e una rossa per ciò che scende
  confrontoGear(id, g) {
    const pr = this.partita.progressi, dopo = structuredClone(pr);
    R.equipaggia(dopo, g);
    const [a, b] = [pr, dopo].map(x => this.statisticheDi(x, id));
    const voci = [], cambia = k => Math.round((b[k] - a[k]) * 100) / 100;
    for (const k of ['vita', 'attacco', 'velocita', 'critico', 'dannoCritico']) voci.push([cambia(k), n => `${this.s(k)} ${this.conSegno(n)}${k === 'critico' ? '%' : ''}`]);
    for (const k of this.altriEffetti(a)) voci.push([cambia(k), n => this.partita.t(`effettiGear.${k}`, { valore: Math.abs(n) }).replace(/^\+/, n < 0 ? '−' : '+')]);
    return [[1, 'bene'], [-1, 'male']].map(([verso, colore]) => ({ testo: voci.filter(([n]) => n * verso > 0).map(([n, scrive]) => scrive(n)).join(', '), colore: ASPETTO.colori[colore] })).filter(q => q.testo);
  },
  // Ciò che il gear dà oltre ai numeri in cima alla scheda: energia, scudo, cure...
  altriEffetti(statistiche) { return Object.keys(statistiche).filter(k => !['vita', 'attacco', 'velocita', 'critico', 'critDanno', 'dannoCritico'].includes(k)); },
  schedaStatistiche(f, id, pr = this.partita.progressi) {
    const { partita: p } = this, C = ASPETTO.colori, { icone, riga } = ASPETTO.scheda, voci = this.valoriScheda(id, pr), effetto = R.effettoDi(pr, id);
    this.sezione(f, this.s('statistiche'), voci.some(v => v.piu) ? this.s('daDove') : '');
    const mette = (icona, nome, valore, piu, colore = C.testo) => () => {
      const { x, y, largo } = f, fine = x + largo - 5, verde = piu ? f.larga(piu) + 5 : 0;
      f.scheda(x, y, largo, riga, C.scheda, C.bordo, f.fondo);
      f.icona(x + 4, y + 5, icona);
      f.testo(x + 20, y + 6, nome, C.tenue);
      f.testo(fine - verde - f.larga(valore), y + 6, valore, colore);
      if (piu) f.testo(fine - verde + 5, y + 6, piu, piu[0] === '+' ? C.bene : C.male);
      f.y += riga + 4;
    };
    const righe = voci.map(({ nome, valore, piu }) => mette(icone[nome], this.s(nome), valore, piu));
    if (effetto) righe.push(mette(effetto, this.s('effetto'), p.t(`effettiCritici.${effetto}.nome`), '', C.oro));
    f.colonne(righe, 168);
    const tutte = R.statistiche(pr, id);
    const testi = this.altriEffetti(tutte).filter(k => tutte[k] !== (k.startsWith('molt') ? 1 : 0)).map(k => this.effettoGear(k, tutte[k]));
    if (testi.length) { f.y += 2; f.paragrafo(testi.join(', ') + '.', C.bene); }
    f.y += 4;
  },

  // --- Gear ---------------------------------------------------------------
  // Ciò che indossa. Se ha altro da mettersi, toccando un pezzo si apre l'elenco, con il risultato vero di ogni cambio
  schedaGear(f, id) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, addosso = pr.equip[id];
    const suoi = slot => Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].slot === slot && R.possiede(pr, g));
    const nome = g => p.t('gear.' + g) + (D.gear[g].livelli.length > 1 ? ' ' + this.v('lvBreve', { livello: pr.gear[g] }) : '');
    this.sezione(f, this.s('gear'));
    f.colonne(Object.entries(addosso).map(([slot, g]) => () => {
      const altri = suoi(slot).length - 1, aperto = altri > 0 && this.slotAperto === slot;
      f.carta({ titolo: nome(g), icona: slot === 'arma' ? aspettoDi(id).icona || aspettoDi(id).modo : 'scudo', righe: [{ testo: p.t('slot.' + slot), colore: C.oro }, this.effetti(g, pr.gear[g])], scelta: aperto,
        stato: aperto ? this.s('chiudi') : altri > 0 ? this.s('cambia', { altri }) : '', azione: altri > 0 && (() => { this.slotAperto = aperto ? null : slot; this.rifai(); }) });
    }), 150);
    const slot = this.slotAperto, scelte = addosso[slot] ? suoi(slot) : [];
    if (scelte.length > 1) {
      f.paragrafo(this.s('scegli', { slot: p.t('slot.' + slot) }), C.testo);
      f.colonne(scelte.map(g => () => {
        const su = addosso[slot] === g;
        f.carta({ titolo: nome(g), righe: [this.effetti(g, pr.gear[g]), ...(su ? [] : this.confrontoGear(id, g))], scelta: su, stato: su ? this.v('indossato') : '',
          azione: () => { if (!su && R.equipaggia(pr, g)) { Effetti.fai('buff'); p.salva(); this.rifai(); } } });
      }), 190);
    }
    f.y += 4;
  },

  // --- Abilità --------------------------------------------------------------
  // sale: se da qui si alzano i livelli
  schedaAbilita(f, id, pr = this.partita.progressi, sale = this.siSale()) {
    const { partita: p } = this, C = ASPETTO.colori, d = D.personaggi[id], prova = R.runDiProva(pr, id);   // stato di partenza: serve solo a calcolare i numeri dei kit
    const voci = d.skill.map(k => ({ gruppo: 'skill', id: k, icona: iconaSkill(id, k), tipo: this.s(D.skill[k].guadagno ? 'base' : 'skill', { guadagno: D.skill[k].guadagno, costo: R.costoDi(prova, k) }), valori: R.valoriSkill(prova, id, k) }));
    voci.push({ gruppo: 'passive', id: d.passiva, icona: 'buff', tipo: p.t('ui.passiva'), valori: R.valoriPassiva(prova, id, d.passiva) });
    const { aperte } = this.ultiAScelta(id, pr);
    if (aperte.length < 2) voci.push({ ...this.voceUlti(prova, id), valori: R.valoriUlti(prova, aperte[0]) });
    this.sezione(f, this.s('abilita'));
    if (sale) { f.paragrafo(this.m('tutti', pr.materiali), C.oro); f.y -= 4; f.paragrafo(this.m('testo')); }
    f.colonne([...voci.map(v => () => this.cartaAbilita(f, id, { ...v, ferma: !sale, nome: p.t(`${v.gruppo}.${v.id}.nome`), testo: p.descrivi(prova, v.gruppo, v.id, v.valori) })),
      ...R.trattiDi(id).filter(t => pr.tratti.includes(t)).map(t => () => this.cartaAbilita(f, id, { gruppo: 'tratti', id: t, icona: 'stella', tipo: this.s('tratto'), nome: p.t(`tratti.${t}.nome`), testo: p.t(`tratti.${t}.testo`, R.valoriTratto(t)) })),
      ...R.sinergieDi(this.presenti()).filter(k => D.sinergie[k].tra.includes(id)).map(k => () => this.cartaAbilita(f, id, { gruppo: 'sinergie', id: k, icona: 'buff', nome: p.t(`sinergie.${k}.nome`), testo: p.t(`sinergie.${k}.testo`, R.valoriSinergia(k)),
        tipo: p.t('ui.sinergia', { altro: p.nomeEroe(D.sinergie[k].tra.find(e => e !== id)) }) }))], 190);
    f.y += 4;
    this.schedaUlti(f, id, pr);
  },
  // Le ulti tra cui può scegliere, quella che porta e come si cambia. John e Jane ne hanno una in due
  ultiAScelta(id, pr) {
    if (!R.ultiDi(id)) return { aperte: R.ultiAperte(pr), sua: pr.ulti, scegli: u => R.scegliUlti(pr, u), chiuse: [] };
    const aperte = R.ultiAperteDi(pr, id);
    return { aperte, sua: R.propriaDi(pr, id), scegli: u => R.scegliPropria(pr, id, u), chiuse: R.ultiPer(id).filter(u => !aperte.includes(u)) };
  },
  voceUlti(prova, id, ulti = R.ultiScelta(R.unita(prova, id)) ?? prova.ulti) {
    const { partita: p } = this;
    return { gruppo: 'ulti', id: ulti, icona: ASPETTO.mosse[ulti].icona, tipo: !D.ulti[ulti].energia ? p.t('ui.propria') : this.s(D.ulti[ulti].di ? 'ulti' : 'insieme', D.ulti[ulti]) };
  },
  // Una carta per ognuna: si tocca quella che si vuole portare nella prossima run. pr può essere una copia, come per chi della gilda è solo in prova: la scelta va nei progressi veri
  schedaUlti(f, id, pr) {
    const { partita: p } = this, C = ASPETTO.colori, { aperte, sua, chiuse } = this.ultiAScelta(id, pr);
    if (aperte.length > 1) {
      this.sezione(f, this.s('ultiSezione'));
      f.paragrafo(this.s('scegliUlti'));
      f.colonne(aperte.map(u => () => {
        const dopo = structuredClone(pr);
        this.ultiAScelta(id, dopo).scegli(u);
        const prova = R.runDiProva(dopo, id), { icona, tipo } = this.voceUlti(prova, id, u);
        f.carta({ titolo: p.nomeMossa(u), icona, scelta: u === sua, righe: [{ testo: tipo, colore: C.oro }, p.descrivi(prova, 'ulti', u, R.valoriUlti(prova, u))], stato: u === sua ? this.s('ultiSua') : '',
          azione: () => { if (u !== sua && this.ultiAScelta(id, p.progressi).scegli(u)) { Effetti.fai('buff'); p.salva(); this.rifai(); } } });
      }), 190);
    }
    for (const u of chiuse) f.paragrafo(this.s('ultiChiusa', { ulti: p.nomeMossa(u), regione: p.nomeRegione(D.ulti[u].dopo) }));
    this.schedaInDue(f, id, pr);
  },
  // Le ulti insieme a un altro compagno: non si scelgono, partono quando sono carichi tutti e due. Solo con chi si conosce già: il sesto della gilda resta segreto
  schedaInDue(f, id, pr) {
    const { partita: p } = this, C = ASPETTO.colori, altro = u => (D.ulti[u].di === id ? D.ulti[u].con : D.ulti[u].di), sue = R.inDuePer(id).filter(u => (R.dellaGilda(id) ? R.nellaGilda(p.progressi, altro(u)) : R.disponibile(pr, altro(u))));
    if (!sue.length) return;
    const aperte = sue.filter(u => R.inDueAperta(pr, u));
    this.sezione(f, this.s('inDueSezione'));
    f.paragrafo(this.s('inDueTesto'));
    f.colonne(aperte.map(u => () => {
      const prova = R.runInDue(pr, u);
      f.carta({ titolo: p.nomeMossa(u), icona: ASPETTO.mosse[u].icona, righe: [{ testo: this.s('inDueCon', { chi: p.nomeEroe(altro(u)) }), colore: C.oro }, p.descrivi(prova, 'ulti', u, R.valoriUlti(prova, u))] });
    }), 190);
    for (const u of sue.filter(u => !aperte.includes(u))) f.paragrafo(this.s('inDueChiusa', { ulti: p.nomeMossa(u), chi: p.nomeEroe(altro(u)), regione: p.nomeRegione(D.ulti[u].dopo) }));
  },
  // Davanti alla torre: chi viene, con la ulti che porta. Toccando la carta si passa a quella dopo
  ultiCompagni(f, ids) {
    const { partita: p } = this, { progressi } = p, chi = ids.filter(id => R.ultiDi(id) && R.ultiAperteDi(progressi, id).length > 1);
    if (!chi.length) return;
    f.paragrafo(this.s('ultiCompagni'));
    f.colonne(chi.map(id => () => {
      const { aperte, sua, scegli } = this.ultiAScelta(id, progressi), prova = R.runDiProva(progressi, id), i = aperte.indexOf(sua);
      f.carta({ titolo: p.nomeEroe(id), icona: ASPETTO.mosse[sua].icona, righe: [{ testo: p.nomeMossa(sua), colore: ASPETTO.colori.oro }, p.descrivi(prova, 'ulti', sua, R.valoriUlti(prova, sua))],
        stato: this.s('ultiCambia', { numero: i + 1, totale: aperte.length }), azione: () => { scegli(aperte[(i + 1) % aperte.length]); p.salva(); this.rifai(); } });
    }), 190);
  },
  // Una mossa, una passiva, un tratto o una sinergia. gruppo e id dicono quale. Le skill hanno un livello: toccando la carta si alza
  cartaAbilita(f, eroe, { gruppo, id, icona, tipo, nome, testo, ferma }) {
    const pr = this.partita.progressi, sale = gruppo === 'skill' && !ferma && this.siSale(), prossimo = sale && R.prossimoLivelloSkill(pr, eroe, id), pronto = prossimo && !prossimo.blocco;
    f.carta({ titolo: nome, icona, righe: [{ testo: tipo, colore: ASPETTO.colori.oro }, ...(sale ? [{ testo: this.m('livello', { livello: R.livelloSkill(pr, eroe, id) }), colore: ASPETTO.colori.testo }] : []), testo],
      ...(sale && { stato: this.scriveLivello(eroe, prossimo) }), ...(pronto && { azione: () => this.alza(() => R.alzaSkill(pr, eroe, id)) }) });
  },
});
