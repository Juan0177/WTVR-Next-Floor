/* QUEST: come si arriva al sesto della gilda. L'annuncio con la sua sagoma, l'indizio del capogilda, il passante con la sfida e il lancio della moneta.
   Prima ancora, il capogilda in bancarotta alla porta della zona 8. Sono scene del borgo: quando succedono lo dicono le regole (progressi.quest, R.passante, R.nellaGilda), le parole sono in grafica.quest e grafica.scene di TESTI. */
Object.assign(Borgo.prototype, {
  // Il passante sta davanti alla torre solo finché la sfida è da fare
  gentePassante(nome) { const [x, y, verso] = MAPPE.borgo.passante; return nome === 'borgo' && !this.rapito && R.passante(this.partita.progressi) ? [{ id: 'passante', x, y, verso }] : []; },
  // Assunti tutti gli altri, manca solo lui
  daCercare() {
    const { gilda } = this.partita.progressi, { chi } = DATI.gilda.quest;
    return R.conSede(this.partita.progressi) && !R.nellaGilda(this.partita.progressi, chi) && R.primiGilda.every(id => gilda.includes(id));
  },
  segnaScena(nome) { const { partita: p } = this; if (!p.scene.includes(nome)) { p.scene.push(nome); p.salva(); } },

  // La gilda apre. Mentre il capogilda parla si vedono tutti in fila, e uno è solo un'ombra
  async annuncioGilda() {
    const voci = ASPETTO.borgo.scene.sede;
    for (let i = 0; i < voci.length; i++) {
      this.vetrina = i ? R.inVetrina(this.partita.progressi) : null;
      await this.dice(this.chiunque(voci[i]), () => this.t(`scene.sede.${i}`));
    }
    this.vetrina = null;
    this.disegnaDialogo();
  },
  // Dove servono due squadre, senza la gilda non si sale: la porta butta fuori, e il capogilda spiega perché
  caccia() { this.cacciati = true; this.partita.schermate.porta('borgo', 'torre'); this.partita.schermate.vai('villaggio'); },
  async permesso() {
    const { partita: p } = this, nota = p.scene.includes('permesso') || p.scene.includes('ribalta'), valori = { costo: p.breve(DATI.gilda.costo) }, voci = ASPETTO.borgo.scene.permesso, [x, y] = MAPPE.borgo.recluta;
    this.gruppo.slice(1).forEach((g, i) => { g.metti(this.capo.x + (i % 2 ? 1 : -1), this.capo.y, 'giu'); g.sprite.setVisible(true); });
    const chi = Object.assign(new Passante(this, ASPETTO.borgo.passi.capogilda, x, y, 'su'), { id: 'capogilda', casa: { x, y } });
    this.gente.push(chi);
    Effetti.fai('colpoForte');
    this.cameras.main.shake(...ASPETTO.borgo.cacciati);
    await this.muoviTenda(1, 0);
    if (!nota) await this.dice(this.chiunque(voci[0]), () => this.t('scene.permesso.0'));
    await this.cammina(chi, this.capo.x, this.capo.y + 1);
    if (nota) await this.dice(this.persona('capogilda'), () => this.t(this.sede ? 'quest.fuoriCantiere' : 'quest.fuori', valori));
    else for (let i = 1; i < voci.length; i++) await this.dice(this.chiunque(voci[i]), () => this.t(`scene.permesso.${i}`, valori));
    this.segnaScena('permesso');
    await this.cammina(chi, x, y);
    await this.passa(() => { this.gente.splice(this.gente.indexOf(chi), 1); this.togliDalMondo(chi.sprite); });
  },
  // La prima volta è una scena; poi basta la riga che dice a che punto si è
  async indizio() {
    if (!this.partita.scene.includes('indizio')) { await this.battute('indizio'); this.segnaScena('indizio'); }
    const { quest } = this.partita.progressi;
    await this.dice(this.persona('capogilda'), () => this.t(this.rapito && quest > 1 ? 'sole.dove' : `quest.dove.${Math.min(2, quest)}`));   // il passante aspetta che siano di nuovo in due
  },
  async proponeSfida() {
    const { partita: p } = this, nota = p.scene.includes('passante');
    if (!nota) { await this.battute('passante'); this.segnaScena('passante'); }
    if (R.inCorso(p.stato)) return this.sospesa(this.persona('passante'));
    const n = await this.dice(this.persona('passante'), () => this.t(nota ? 'quest.ancora' : 'quest.proposta'), [() => this.t('quest.accetta'), () => this.t('nonOra')]);
    if (!n) return this.passa(() => p.sfidaPassante());
  },

  // --- Dopo la sfida: Juan arriva e il prezzo si gioca a testa o croce. Va sempre così: persa, persa, vinta -----------------------
  async moneta() {
    const { rilanci: [uno, due], prezzo: finale, chi } = DATI.gilda.quest, valori = { prezzo: this.partita.cifra(DATI.gilda.personaggi[chi].prezzo), uno: this.partita.cifra(uno), due: this.partita.cifra(due), finale: this.partita.cifra(finale) };
    const juan = () => ({ nome: () => this.partita.nomeEroe(chi), volto: chi }), dice = (voce, k, scelte) => this.dice(voce === chi ? juan() : this.chiunque(voce), () => this.t('quest.' + k, valori), scelte);
    const lancio = async (voce, k, vinta) => {
      const scelta = await dice(voce, k, [() => this.t('quest.testa'), () => this.t('quest.croce')]) ? 1 : 0;
      await this.lancia(vinta ? scelta : 1 - scelta, vinta);
    };
    await this.battute('sfidaVinta');
    await this.entraJuan(chi);
    await dice(chi, 'arrivo'); await dice('lui', 'viene'); await dice(chi, 'prezzo');
    await lancio('lei', 'testaCroce', false);
    await dice(chi, 'persa1');
    await lancio('lei', 'rilancio', false);
    await dice(chi, 'persa2'); await dice('lui', 'basta');
    await lancio(chi, 'tuttoNiente', true);
    await dice(chi, 'vinta'); await dice('lui', 'scontrino'); await dice(chi, 'addio');
    await this.esceJuan();
    await dice('avviso', 'nota');
    this.segnaScena('moneta');
  },
  async cammina(chi, X, Y) { while (chi.x !== X || chi.y !== Y) { chi.x !== X ? chi.passo(chi.x + Math.sign(X - chi.x), chi.y) : chi.passo(chi.x, chi.y + Math.sign(Y - chi.y)); await this.pausa(ASPETTO.borgo.passo + 20); } },
  async entraJuan(id) {
    const [[x, y], ...strada] = MAPPE.borgo.entraJuan;
    this.juan = Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, 'destra'), { id: 'juan', casa: { x, y } });
    this.gente.push(this.juan);
    for (const [X, Y] of strada) await this.cammina(this.juan, X, Y);
    this.juan.guarda(this.capo); this.capo.guarda(this.juan);
  },
  async esceJuan() {
    const { juan } = this;
    this.togliPassante();
    for (const [X, Y] of MAPPE.borgo.entraJuan.slice(0, -1).reverse()) await this.cammina(juan, X, Y);
    this.gente.splice(this.gente.indexOf(juan), 1);
    this.togliDalMondo(juan.sprite);
    this.juan = null;
  },
  togliPassante() {
    const g = this.gente.find(q => q.id === 'passante');
    if (!g) return;
    this.gente.splice(this.gente.indexOf(g), 1);
    this.togliDalMondo(g.sprite);
  },
  // La moneta sale, gira e ricade. faccia: 0 testa, 1 croce
  lancia(faccia, vinta) {
    const [x, y, l, a] = this.misure.vista, C = ASPETTO.colori, M = ASPETTO.borgo.moneta, cx = Math.round(x + l / 2), terra = Math.round(y + a * 0.5), alto = Math.min(M.alto, terra - y - M.raggio - 6);
    const g = this.add.graphics().setDepth(30), f = new Foglio(this, 31), via = () => { g.destroy(); f.fondo.destroy(); f.pezzi.destroy(); };
    this.cameras.main.ignore([g, f.fondo, f.pezzi]);
    f.ripulisci(0, 0, l);
    const disco = (Y, giro, lato) => {
      const r = M.raggio, k = Math.abs(Math.cos(giro)), w = Math.max(2, Math.round(r * k)), R0 = (raggio, c) => { g.fillStyle(c); g.fillEllipse(cx, Y, Math.max(2, Math.round(raggio * 2 * k)), raggio * 2); };
      R0(r + 2, M.colori.nero); R0(r, M.colori.bordo); R0(r - 4, M.colori.oro);
      if (w < r * 0.55) return;
      g.fillStyle(M.colori.bordo);          // testa: una corona; croce: un ferro di cavallo
      for (const [px, py, pl, pa] of M.facce[lato]) g.fillRect(cx + Math.round(px * k), Y + py, Math.max(1, Math.round(pl * k)), pa);
    };
    Effetti.fai('parato');
    return new Promise(fine => this.tweens.addCounter({ from: 0, to: 1, duration: M.ms, onUpdate: tw => {
      const k = tw.getValue(), giri = M.giri * Math.PI * k, Y = Math.round(terra - 4 * alto * k * (1 - k)), lato = Math.cos(giri) >= 0 ? faccia : 1 - faccia;
      g.clear();
      g.fillStyle(M.colori.nero); g.fillEllipse(cx, terra + M.raggio + 5, Math.round(M.raggio * (1 + k * (1 - k))), 6);
      disco(Y, giri, lato);
    }, onComplete: () => {
      g.clear(); g.fillStyle(M.colori.nero); g.fillEllipse(cx, terra + M.raggio + 5, M.raggio * 2, 6);
      disco(terra, 0, faccia);
      Effetti.fai(vinta ? 'sblocca' : 'no');
      const t = `${this.t('quest.' + (faccia ? 'croce' : 'testa'))}! ${this.t(vinta ? 'quest.vince' : 'quest.perde')}`, largo = f.larga(t) + 24;
      f.scheda(cx - Math.floor(largo / 2), terra + M.raggio + 14, largo, 26, C.fondo, vinta ? C.bene : C.male, f.fondo, 2);
      f.testo(cx - Math.floor(largo / 2) + 12, terra + M.raggio + 22, t, vinta ? C.bene : C.male);
      this.pausa(M.resta).then(() => { via(); fine(); });
    } }));
  },
  // Sopra al riquadro del testo: tutti in fila, e chi non si è ancora trovato è solo una sagoma
  disegnaVetrina() {
    const q = this.riquadro, C = ASPETTO.colori, { x, y, largo } = this.misure.dialogo, { alta, nera } = ASPETTO.borgo.vetrina, ids = this.vetrina, Y = y - alta - 6, passo = Math.floor((largo - 20) / ids.length);
    q.scheda(x, Y, largo, alta, C.scheda, C.oro, q.fondo, 2);
    q.fondo.fillStyle(C.spento); q.fondo.fillRect(x + 2, Y + alta - 20, largo - 4, 18);
    ids.forEach((id, i) => {
      const a = aspettoDi(id), X = x + 10 + passo * i + Math.floor(passo / 2) + (id === DATI.gilda.quest.chi ? 4 : 0), chiuso = !R.nellaGilda(this.partita.progressi, id), o = this.add.image(X, Y + alta - 10, a.foglio, 0).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto);
      if (chiuso) o.setTint(nera).setTintMode(Phaser.TintModes.FILL);
      q.pezzi.add(o);
    });
  },
});
