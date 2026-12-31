/* MEZZANINO: la zona 9.5. Il rapimento, dopo la prima Stampede; il ritorno, quando si batte l'Entità; e ciò che si vede durante lo scontro della sua regola, le mosse da finire.
   Le regole stanno in REGOLE (R.daRapire, R.rapisci, R.regolaApertura). Le scene si leggono nel riquadro delle introduzioni (introduzione.js), con le voci di ASPETTO.mezzanino.
   Che cosa dice il borgo finché uno manca è in borgo.js, con le parole di grafica.sole. */

// Quello che succede attorno alla buca: si apre dietro a loro, ne esce qualcuno, e uno dei due ci finisce dentro. Ogni cosa è un numero da 0 a 1 e la scena si ridisegna da lì,
// così regge un cambio di formato a metà, e chi salta non lascia niente in giro
class Buca {
  constructor(stanza, preso, resta) {
    Object.assign(this, { stanza, preso: stanza.attori.get(preso), resta: stanza.attori.get(resta), larga: 0, sale: 0, passo: 0, presa: 0, corre: 0, giu: 0, strappo: 0, moti: [] });
    this.terra = stanza.add.graphics().setDepth(PIANI.ombre - 1);
  }
  // Alle loro spalle, tanto indietro quanto è lungo quel braccio. Se la stanza finisce prima, il passo indietro lo fa chi sta per essere preso
  get mano() { const { presa, piedi } = ASPETTO.unita.entita; return presa ? presa[0] - piedi[0] : 80; }
  get posto() {
    const { stanza: { formato: F }, preso, resta } = this, { buca } = ASPETTO.mezzanino;
    return [Math.max(F.inquadra[0] + buca.bordo, Math.min(preso.casa.x - this.mano, resta.casa.x - buca.dietro)), Math.max(preso.casa.y, resta.casa.y) - 4];
  }
  muovi(verso, ms, altro) { this.moti.push(this.stanza.tweens.add({ targets: this, ...verso, duration: ms, ease: 'Sine.easeInOut', onUpdate: () => this.posa(), ...altro })); }
  // Chi sta dentro alla buca si vede solo fino all'orlo. fuori: da 0 a 1, quanto ne sporge
  taglia(sprite, a, y, fuori) { const alto = Math.round(a.piedi[1] * (1 - fuori)); sprite.setY(y + alto).setCrop(0, 0, a.largo, fuori < 1 ? Math.max(0, a.piedi[1] - alto) : a.alto); }
  posa() {
    const { terra: g, preso, resta, entita, larga, presa, corre, giu } = this, { buca, presa: dove } = ASPETTO.mezzanino, [x, y] = this.posto, tra = (da, a, k) => Math.round(da + (a - da) * k), qui = preso.casa.x + Math.round(Math.max(0, x + this.mano - preso.casa.x) * this.passo);
    g.clear();
    buca.colori.forEach((c, i) => { const l = Math.round(buca.largo * larga) - i * 3, a = Math.round(buca.alto * larga) - i * 2; if (l > 2 && a > 1) g.fillStyle(c).fillEllipse(x, y, l * 2, a * 2, 40); });
    if (entita) { entita.setX(x); this.taglia(entita, ASPETTO.unita.entita, y, this.sale); }
    if (this.passo && !presa) preso.sprite.setX(qui);
    if (presa) {
      preso.sprite.setX(tra(qui, x + dove.preso * (1 - giu * 0.7), presa) + this.strappo);
      this.taglia(preso.sprite, preso.a, tra(preso.casa.y, y, presa), 1 - giu);
      if (giu) preso.ombra.setVisible(false);
    }
    if (corre) resta.sprite.setPosition(tra(resta.casa.x, x + dove.resta, corre) + this.strappo, tra(resta.casa.y, y + 3, corre));
  }
  async apre(scena) {
    const { stanza } = this, { tempi } = ASPETTO.mezzanino, [x, y] = this.posto, { regia } = stanza;
    Effetti.fai('schianto');
    stanza.scossa(8);
    regia.crepe(x, y, 62, { quante: 9, dura: 1200, colori: [0x14111c, 0x5a4438] });
    regia.sprizza(x, y, { quanti: 24, colori: [0x6a4e40, 0x8a6a54, 0x46322c], forza: 210, apertura: 110, dura: 760, misura: 4, suolo: y + 4 });
    this.muovi({ larga: 1 }, tempi.apre);
    await scena.attesa(tempi.apre + 260);
    for (const a of [this.preso, this.resta]) a.volta(true);
    await scena.attesa(320);
    if (scena.saltata) return;
    const a = ASPETTO.unita.entita, gira = a.guarda !== 'destra';
    this.entita = stanza.add.sprite(x, y, a.foglio).setFlipX(gira).setOrigin((gira ? a.largo - a.piedi[0] : a.piedi[0]) / a.largo, a.piedi[1] / a.alto).setDepth(PIANI.unita + y - 1).play(chiaveAnim('entita', 'fermo'));
    this.luce = stanza.luci.accendi(this.entita, ASPETTO.luci.colpoForte, 'fredda', -Math.round(a.piedi[1] / 2));
    this.posa();
    this.muovi({ sale: 1 }, tempi.sale);
    this.muovi({ passo: 1 }, tempi.passo, { delay: tempi.sale * 0.35 });
    await scena.attesa(tempi.sale + 300);
  }
  async afferra(scena) {
    const { stanza } = this, { tempi } = ASPETTO.mezzanino;
    if (ASPETTO.unita.entita.animazioni.prende) this.entita.play(chiaveAnim('entita', 'prende')).once('animationcomplete', () => this.entita?.play(chiaveAnim('entita', 'fermo')));
    await scena.attesa(ASPETTO.unita.entita.animazioni.prende ? 420 : 120);
    if (scena.saltata) return;
    Effetti.fai('fischi');
    this.preso.colpito();
    stanza.scossa(4);
    this.muovi({ presa: 1 }, tempi.trascina, { ease: 'Cubic.easeIn' });
    await scena.attesa(tempi.trascina * 0.6);
    this.muovi({ corre: 1 }, tempi.trascina, { ease: 'Cubic.easeOut' });
    await scena.attesa(tempi.trascina + 120);
    if (!stanza.fermi.matches) this.muovi({ strappo: 3 }, tempi.tira, { yoyo: true, repeat: -1 });   // tira uno, tira l'altra
  }
  async trascina(scena) {
    const { stanza } = this, { tempi } = ASPETTO.mezzanino;
    this.ferma();
    this.strappo = 0;
    this.preso.colpito();
    this.muovi({ giu: 1 }, tempi.giu, { ease: 'Quad.easeIn' });
    await scena.attesa(tempi.giu * 0.55);
    if (scena.saltata) return;
    this.resta.colpito();                     // la presa si apre, e chi tirava finisce indietro
    Effetti.fai('cade');
    this.muovi({ corre: 0.35 }, 260, { ease: 'Quad.easeOut' });
    await scena.attesa(tempi.giu * 0.45 + 200);
    this.preso.sprite.setVisible(false);
    stanza.luci.spegni(this.preso.luce);
  }
  async richiude(scena) {
    const { stanza } = this, { tempi, buca } = ASPETTO.mezzanino, [x, y] = this.posto;
    this.muovi({ sale: 0 }, tempi.sale * 0.8);
    await scena.attesa(tempi.sale * 0.8 + 120);
    if (scena.saltata) return;
    this.via();
    Effetti.fai('pietra');
    this.muovi({ larga: 0 }, tempi.chiude);
    stanza.regia.polvere(x, y, buca.largo * 2, [0x8a6a54, 0x46322c]);
    stanza.scossa(3);
    await scena.attesa(tempi.chiude + tempi.silenzio);   // e poi non si sente più niente
  }
  ferma() { for (const m of this.moti) m.remove(); this.moti = []; }
  via() { this.entita?.destroy(); this.stanza.luci.spegni(this.luce); this.entita = this.luce = null; }
  togli() { this.ferma(); this.via(); this.terra.destroy(); }
}

Object.assign(Partita.prototype, {
  // --- Il rapimento e il ritorno ------------------------------------------
  // Si parte dal cimitero, dove la buca è ancora aperta. Chi salta la scena la perde, non quello che succede: porta via solo alla fine, e una volta sola. Chi chiude la pagina a metà la rivede
  async rapimento() {
    const { progressi } = this;
    if (!R.daRapire?.(progressi, this.stato) || R.inCorso(this.stato)) return this.schermate.vai('villaggio');
    const resta = progressi.guida === 'lei' ? 'lei' : 'lui', preso = resta === 'lei' ? 'lui' : 'lei', { voci, esce, afferra, giu, chiude } = ASPETTO.mezzanino.rapimento[preso];
    let buca = null;
    const letta = await this.scenaIn('cimitero', 1, {
      voci, chiave: 'grafica.mezzanino.rapimento.' + preso, titolo: () => '', nomi: { preso, resta }, posa: () => buca?.posa(),
      azioni: { [esce]: scena => { buca = new Buca(this.stanza, preso, resta); return buca.apre(scena); }, [afferra]: scena => buca.afferra(scena), [giu]: scena => buca.trascina(scena), [chiude]: scena => buca.richiude(scena) },
    }, this.inDue());
    buca?.togli();
    if (!letta || !R.rapisci(progressi, this.stato)) return;
    if (!this.scene.includes('risorti')) this.scene.push('risorti');   // della fossa non c'è più niente da scoprire
    this.salva();
    this.borgo.arriva('borgo', 'torre');
    this.schermate.vai('villaggio');
  },
  // Battuta l'Entità, l'altro si sveglia. Si vede una volta, prima di rivedere il villaggio
  attendeRitorno() { return this.progressi.completate?.mezzanino > 0 && !this.progressi.rapito && !this.scene.includes('ritorno') && !R.inCorso(this.stato); },
  async ritorno() {
    const torna = this.progressi.liberato || this.stato?.liberato?.chi || (this.progressi.guida === 'lei' ? 'lui' : 'lei'), resta = torna === 'lui' ? 'lei' : 'lui', { voci, sveglio } = ASPETTO.mezzanino.ritorno[torna], { stanza } = this;
    const letta = this.scenaIn('mezzanino', D.regioni.mezzanino.piani.length, {
      voci, chiave: 'grafica.mezzanino.ritorno.' + torna, titolo: () => '', nomi: { preso: torna, resta },
      azioni: { [sveglio]: async scena => { stanza.attori.get(torna).rialza(); Effetti.fai('scudo'); await scena.attesa(500); } },
    }, [this.inPiedi(torna, 0), this.inPiedi(resta)]);
    if (torna === 'lei') stanza.attori.get(resta).volta(true);   // sta per terra alle sue spalle
    if (!await letta) return;
    this.scene.push('ritorno');
    this.salva();
    this.schermate.vai('villaggio');
  },

  // --- Durante lo scontro: la mossa da finire --------------------------------
  tAperta(chiave, valori) { return this.t('grafica.aperture.' + chiave, valori); },
  // Come si vede adesso: { bersaglio, come, chi, serie, errori, tetto, percento, grazia, fatta }, o null se qui nessuno ne comincia
  vistaApertura() { const k = R.regolaApertura?.(this.stato); return k ? { ...k, chi: [k.chi].flat().filter(Boolean) } : null; },
  // Chi può finirla: chi si è scelto di essere, o chiunque se è a terra
  chiFinisce() { const e = this.vista.get(this.stato.guida); return e?.pv > 0 ? [e.id] : [...this.vista.values()].filter(u => u.lato === 'eroi' && u.pv > 0).map(u => u.id); },
  // Una mossa del genere giusto, qualunque sia il bersaglio. Il segno sui pulsanti è questo
  finirebbe(id) { const a = this.apertura, k = D.skill[id]; return !!a?.bersaglio && !a.fatta && !!k?.molt && (a.come === 'forte' ? k.costo > 0 : !!k.guadagno); },
  corrotto(tipo) { return !!D.nemici[tipo]?.corrotto; },
  ev_apertura(ev) {
    const { tetto } = this.apertura || this.vistaApertura() || {}, b = this.attore(ev.bersaglio), a = this.attore(ev.da), chiama = !this.corrotto(this.vista.get(ev.da)?.tipo);
    this.apertura = { serie: 0, errori: 0, percento: 0, tetto, ...this.apertura, bersaglio: ev.bersaglio, come: ev.come, da: ev.da, fatta: false, chi: this.chiFinisce() };
    this.dico(() => this.tAperta(chiama ? 'chiama' : 'apre', { da: this.nome(ev.da), bersaglio: this.nome(ev.bersaglio) }) + '\n' + this.tAperta(ev.come === 'forte' ? 'comeForte' : 'comeLeggera'));
    if (a?.a.animazioni.apre && a.vivo) a.anima('apre');
    if (b) {
      this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, 'calda', 500);
      this.stanza.regia.mirino(b, [ASPETTO.colori.fondo, ASPETTO.colori.oro], { dura: 420, da: 60, a: 22 });
    }
    return this.stanza.pausa(D.tempi.azione * 1.6);
  },
  ev_chiusa(ev) {
    const b = this.attore(ev.id);
    this.apertura = { ...this.apertura, fatta: true, serie: ev.serie, errori: 0, percento: 0 };
    this.dico(() => this.tAperta(ev.serie > 1 ? 'chiusaSerie' : 'chiusa', { di: this.nomeEroe(ev.di), serie: ev.serie }));
    if (b) {
      this.stanza.regia.bagliore(b.x, b.petto.y, 44 + 8 * Math.min(3, ev.serie), ASPETTO.regia.colori.oro, { dura: 360, punte: 4 + 2 * Math.min(3, ev.serie) });
      this.pannello.numero(b, this.tAperta(ev.serie > 1 ? 'serie' : 'fatta', ev), ASPETTO.colori.oro, true, -44);
    }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  },
  ev_lasciata(ev) {
    const { bersaglio, grazia, tetto } = this.apertura || {}, b = this.attore(bersaglio);
    this.apertura = { ...this.apertura, bersaglio: null, fatta: false, serie: 0, errori: ev.errori, percento: ev.percento, grazia: false };
    this.dico(() => this.tAperta('lasciata', ev) + (grazia ? '\n' + this.tAperta('prima') : ''));
    if (b) this.pannello.numero(b, this.tAperta('lasciataBreve', { errori: ev.errori, tetto }), ASPETTO.colori.male, false, -24);
    this.stanza.scossa(3);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  },
  // Il nemico è caduto prima, o chi doveva finirla non ha avuto un turno
  ev_sfuma() {
    this.apertura = { ...this.apertura, bersaglio: null, fatta: false };
    this.dico(() => this.tAperta('sfuma'));
    return this.stanza.pausa(D.tempi.azione);
  },
  // Una posa sua se il disegno ce l'ha, altrimenti resta fermo dove l'ha fermato il colpo
  posa(a, nome, eRimane) {
    if (!a) return;
    a.vivo = false;                           // non torna in guardia da solo
    a.proteggi(false);
    const an = a.a.animazioni;
    if (!an[nome]) { a.anima('colpito'); a.sprite.anims.stop(); return; }
    a.anima(nome);
    if (eRimane && an[eRimane]) a.sprite.once('animationcomplete', () => { if (!a.vivo) a.anima(eRimane); });
  },
  ev_inginocchia(ev) {
    this.posa(this.attore(ev.id), 'inginocchia', 'inGinocchio');
    this.dico(() => this.tAperta('inginocchia', { chi: this.nome(ev.id), turni: ev.turni }));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  },
  async ev_spezza(ev) {
    const c = this.attore(ev.id), { regia } = this.stanza;
    this.dico(() => this.tAperta('spezza', { chi: this.nome(ev.id) }));
    if (c) {
      c.sprite.setVisible(true);
      this.posa(c, 'spezza');
      this.stanza.scossa(9);
      this.stanza.luci.lampo(c.x, c.petto.y, ASPETTO.luci.ulti, 'fredda', 900);
      regia.sprizza(c.x, c.petto.y, { quanti: 18, colori: [0x8a8ca4, 0x4c4e66, 0xffffff], forza: 220, dura: 700, misura: 3, suolo: c.y + 3 });
      await this.stanza.pausa(D.tempi.azione * 1.5);
      this.libera(c);
    }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  },
  // Non è più dei nemici: torna com'era, si volta verso chi lo teneva, e resta lì a colpirlo
  libera(c) {
    const tipo = this.vista.get([...this.stanza.attori].find(([, a]) => a === c)?.[0])?.tipo, id = D.nemici[tipo]?.corrotto, capo = [...this.vista.values()].find(u => u.pv > 0 && u.regola?.id === 'aperture'), k = capo && this.attore(capo.id);
    if (id && c.tipo !== id) c.diventa(id);
    c.vivo = true;
    c.sprite.setVisible(true);
    c.ombra.setVisible(true);
    c.gira = (c.a.guarda === 'destra') !== (!!k && k.x > c.x);   // il disegno guarda dalla sua parte: si specchia se l'altro sta di là
    c.volta(false);
    c.anima('fermo');
  },
  async ev_aiuto(ev) {
    const c = this.attore(ev.da), b = this.attore(ev.id);
    this.dico(() => this.tAperta('aiuto', { chi: this.nome(ev.da), bersaglio: this.nome(ev.id) }));
    if (!c || !b) return;
    await c.attacca();
    this.stanza.regia.sfregio(b.x, b.petto.y, 35, 60, 7, ASPETTO.regia.colori.oro);
    Effetti.fai('colpo');
  },
  // Ricaricando a metà scontro: chi è in ginocchio o si è liberato si rivede com'era
  rimetteCorrotto() {
    for (const n of this.stato.nemici) if (this.corrotto(n.tipo)) {
      const c = this.attore(n.id);
      if (!c) continue;
      c.sprite.setVisible(true);
      if (n.libero) this.libera(c); else if (n.ginocchio) this.posa(c, 'inGinocchio');
    }
  },
});

{ // Chi si siede sul trono e chi si inginocchia si rialzano con lo stesso evento
  const { ev_siRialza, prepara } = Partita.prototype;
  Partita.prototype.ev_siRialza = function (ev) {
    if (!this.corrotto(this.vista.get(ev.id)?.tipo)) return ev_siRialza.call(this, ev);
    const a = this.attore(ev.id);
    a?.rialza();
    if (a?.a.animazioni.siRialza) a.anima('siRialza');
    this.dico(() => this.tAperta('siRialza', { chi: this.nome(ev.id) }));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  };
  Partita.prototype.prepara = function () { prepara.call(this); if (this.stato.apertura) this.rimetteCorrotto(); };
}

if (typeof EVENTI !== 'undefined') Object.assign(EVENTI, { apertura: 'attento', chiusa: 'combo', lasciata: 'fallita', inginocchia: 'cade', spezza: 'vetro' });

if (typeof Pannello !== 'undefined') {
  const { targaNemico, disegnaTarghe, disegnaSkill } = Pannello.prototype, ALTO_SEGNO = 17, SOTTO_AI_TASTI = 38;
  // Oro pieno: una mossa che costa punti. Scura con il bordo d'oro: un attacco base. Oltre al colore cambiano il segno, pieno o vuoto, e le parole
  Pannello.prototype.targhetta = function (g, x, y, l, a, come) { const C = ASPETTO.colori; this.scheda(x, y, l, a, come === 'forte' ? C.oro : C.fondo, come === 'forte' ? C.fondo : C.oro, g, come === 'forte' ? 1 : 2); };
  Pannello.prototype.segnoAperta = come => ASPETTO.icone.nomi.indexOf(come === 'forte' ? 'punto' : 'puntoVuoto');
  // Sopra al nome del nemico su cui va finita
  Pannello.prototype.targaNemico = function (q, mirando) {
    const nome = targaNemico.call(this, q, mirando), p = this.partita, a = p.apertura;
    if (a?.bersaglio !== q.n.id || a.fatta) return nome;
    const { attore, su, t } = q, C = ASPETTO.colori, detto = p.tAperta(a.come), l = this.larga(detto) + 26, [da, fino] = this.bordi(), centro = attore.casa.x, x = Math.max(da, Math.min(fino - l, centro - Math.floor(l / 2)));
    const petto = nome.y - ALTO_SEGNO - 1 < this.scena.formato.inquadra[1] + SOTTO_AI_TASTI;   // chi è alto ha il nome già contro i pulsanti: il segno gli sta addosso
    return { ...nome, disegna: scarto => {
      const [rx, ry, rl, ra] = nome.disegna(scarto), y = petto ? attore.casa.y - Math.round(q.alta * 0.34) : ry - ALTO_SEGNO - 1, X = x - centro, Y = y - attore.casa.y;
      this.targhetta(t.g, X, Y, l, ALTO_SEGNO, a.come);
      t.pezzi.add(this.scena.add.image(X + 4, Y + 2, ASPETTO.icone.foglio, this.segnoAperta(a.come)).setOrigin(0));
      su(X + 20, Y + 4, detto, a.come === 'forte' ? C.fondo : C.oro);
      if (petto) return [rx, ry, rl, ra];
      const inizio = Math.min(rx, x);
      return [inizio, y, Math.max(rx + rl, x + l) - inizio, ra + ALTO_SEGNO + 1];
    } };
  };
  // Chi è in ginocchio, o si è liberato, non ha più vita da leggere: resta una riga sola, che dice perché è ancora lì
  Pannello.prototype.disegnaTarghe = function () {
    disegnaTarghe.call(this);
    const p = this.partita, C = ASPETTO.colori;
    for (const u of p.vista.values()) if (u.lato === 'nemici' && p.corrotto(u.tipo) && (u.ginocchio || u.libero)) {
      const attore = this.scena.attori.get(u.id), t = this.targhe.get(u.id);
      if (!attore || !t) continue;
      const detto = u.libero ? p.tAperta('libero') : p.tAperta('ginocchio', { turni: u.ginocchio }), nome = p.nome(u.id), l = Math.max(this.larga(detto), this.larga(nome)) + 12, [da, fino] = this.bordi(), x = Math.max(da, Math.min(fino - l, attore.casa.x - Math.floor(l / 2))) - attore.casa.x, y = -attore.a.piedi[1] - 34;
      t.c.setVisible(true).setAlpha(1);
      this.scheda(x, y, l, 30, C.fondo, u.libero ? C.bene : C.bordo, t.g);
      for (const [dy, testo, tinta] of [[4, nome, C.testo], [16, detto, u.libero ? C.bene : C.tenue]]) t.pezzi.add(this.scritta(x + Math.floor((l - this.larga(testo)) / 2), y + dy, testo, tinta));
    }
  };
  // Sui pulsanti: lo stesso segno, nell'angolo delle mosse che la finirebbero
  Pannello.prototype.disegnaSkill = function () {
    disegnaSkill.call(this);
    const p = this.partita, a = p.apertura;
    if (!p.mioTurno || !a?.chi?.includes(p.stato.attore) || R.coperte(p.stato)) return;
    const { posti, largo, alto } = this.comandi().skill;
    this.mosse().slice(0, posti.length).forEach((id, i) => {
      if (!p.finirebbe(id) || R.blocco(p.stato, id)) return;
      const [x, y] = posti[i];
      this.targhetta(this.fondo, x + largo - 17, y - 6, 19, 17, a.come);
      this.pezzi.add(this.scena.add.image(x + largo - 14, y - 4, ASPETTO.icone.foglio, this.segnoAperta(a.come)).setOrigin(0));
    });
  };
  // La targa in alto: su chi va finita e come. È sempre lì, anche quando la mossa è già finita
  ETICHETTE.push({ id: 'apertura', c: p => !!p.apertura, tocca: q => q.spiega('aperture'), parole: ['aperture'], disegna(q, x, y, spazio) {
    const p = q.partita, a = p.apertura, C = ASPETTO.colori, viva = !!a.bersaglio && !a.fatta && p.vista.has(a.bersaglio), sua = viva && a.come === 'forte';
    const valori = viva && { chi: a.chi.includes(p.stato.guida) ? p.nomeEroe(p.stato.guida) : p.tAperta('chiunque'), bersaglio: p.nome(a.bersaglio) }, voci = viva ? TESTI[p.lingua].grafica.aperture.dove[a.come].map((_, i) => p.tAperta(`dove.${a.come}.${i}`, valori)) : [a.fatta ? p.tAperta(a.serie > 1 ? 'finitaSerie' : 'finita', a) : p.tAperta('nessuna')];
    const voce = voci.find(v => q.larga(v) + 28 <= spazio) ?? voci.at(-1), l = 28 + q.larga(voce);
    if (viva) q.targhetta(q.fondo, x, y, l, ALTA_ETICHETTA, a.come); else q.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, a.fatta ? C.bene : C.bordo);
    if (viva) q.pezzi.add(q.scena.add.image(x + 5, y + 4, ASPETTO.icone.foglio, q.segnoAperta(a.come)).setOrigin(0)); else q.icona(x + 5, y + 4, a.fatta ? 'mantenuta' : 'puntoVuoto');
    q.testo(x + 22, y + 5, voce, sua ? C.fondo : viva ? C.oro : a.fatta ? C.bene : C.tenue);
    return l;
  } });
}
