/* RIBALTA: la seconda città, a una corriera dal borgo. Qui c'è ciò che ci succede: la corriera, il registro all'ingresso del buco, le scene tra un'area e l'altra e la palestra.
   La città si cammina come il borgo (borgo.js, mappe in mappe.js); le aree si scelgono nella pagina della torre (schermate.js, disegno in torre.js); i banchi aprono le pagine di sempre (ASPETTO.borgo.banchi).
   In quale dei due villaggi si è lo sa Partita.villaggio, che si salva. John e Jane scendono solo fino alla balaustra: sotto va la gilda.
   I suoi disegni arrivano con quelli degli scontri: ci si arriva sempre passando da un viaggio, che li aspetta. Aggiunto a Borgo e Schermate, va caricato dopo viaggio.js */
Object.assign(Borgo.prototype, {
  // Chi la sede nel borgo ce l'aveva già legge un'altra versione della stessa scena, se c'è
  comeGia(nome) { return R.conSede(this.partita.progressi) && ASPETTO.borgo.scene[nome + 'Gia'] ? nome + 'Gia' : nome; },
  // Che cosa c'è da vedere a Ribalta: chi si è unito alla fine di un'area, e la fine di tutto
  daDireRibalta() {
    const { progressi: q, scene } = this.partita, ce = id => !!q.gilda?.includes(id), finito = this.partita.areeFatte > 2;
    return [['ribalta', true], ['arrivaTullio', ce('tullio')], ['arrivaNerina', ce('nerina')], ['crollo', finito], ['proposta', finito]].filter(([s, vale]) => vale && !scene.includes(s)).map(([s]) => s);
  },
  // Si arriva, o si risale: una scena dopo l'altra, davanti al buco. Chi parla è già lì che aspetta
  async raccontaRibalta() {
    const { partita: p } = this;
    if (this.nome !== 'ribalta') return;
    for (const scena of this.daDireRibalta()) {
      if (scena === 'ribalta') { await this.primaVolta(); continue; }
      const { capo, nuovo } = MAPPE.ribalta.scena, arrivato = { arrivaTullio: 'tullio', arrivaNerina: 'nerina', crollo: 'vera' }[scena];
      if (!this.attorno(this.capo, 3, MAPPE.ribalta.arrivi.buco)) await this.passa(() => this.carica('ribalta', MAPPE.ribalta.arrivi.buco));
      const ospiti = [...(scena === 'crollo' ? [] : [['capoRibalta', ...capo, 'destra']]), ...(arrivato ? [[arrivato, ...nuovo, 'sinistra']] : [])].map(dati => this.ospite(...dati));
      this.affianca();
      await this.pausa(500);
      await this.battute(this.comeGia(scena));
      this.segnaScena(scena);
      for (const o of ospiti) { this.gente.splice(this.gente.indexOf(o), 1); this.togliDalMondo(o.sprite); }
    }
    this.rientrati = false;
  },
  attorno: (g, quanto, [x, y]) => Math.abs(g.x - x) + Math.abs(g.y - y) < quanto,
  // Qualcuno che in quel punto c'è solo per la scena
  ospite(id, x, y, verso) {
    const chi = Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, verso), { id, casa: { x, y, verso } });
    this.gente.push(chi);
    return chi;
  },
  // I due si mettono uno accanto all'altro
  affianca() {
    const altro = this.gruppo.slice(1).find(g => ['lui', 'lei'].includes(g.id)), lato = [1, -1].find(d => this.libera(this.capo.x + d, this.capo.y));
    if (altro && lato) { altro.metti(this.capo.x + lato, this.capo.y, this.capo.verso); altro.sprite.setVisible(true); }
    this.nascondiSovrapposti();
  },
  // Scesi dalla corriera: l'autista, il capogilda, e i primi della gilda che da adesso vengono con voi
  async primaVolta() {
    const { partita: p } = this, { corriera: [x, y] } = MAPPE.ribalta.arrivi, nuovi = R.arrivaARibalta(p.progressi);
    p.salva();                                // chi chiude la pagina adesso ha già la gilda, e rivede la scena
    if (!this.attorno(this.capo, 3, [x, y])) await this.passa(() => this.carica('ribalta', MAPPE.ribalta.arrivi.corriera));
    const capo = this.ospite('capoRibalta', x, y - 2, 'giu');
    this.affianca();
    await this.pausa(500);
    await this.battute('ribalta');
    for (const id of ['tullio', 'nerina']) if (p.progressi.gilda.includes(id)) p.scene.push('arriva' + id[0].toUpperCase() + id.slice(1));   // chi li aveva già assunti li conosce
    this.segnaScena('ribalta');
    const tutti = nuovi.length ? nuovi : p.progressi.gilda;
    await this.dice(this.cosa('avviso'), () => this.t('ribalta.uniti', { elenco: tutti.map(id => p.nomeEroe(id)).join(', ') }));
    this.gente.splice(this.gente.indexOf(capo), 1);
    this.togliDalMondo(capo.sprite);
  },
  // Davanti alle scale, o al montacarichi: la prima volta si firma il registro, poi si sceglie fin dove mandarli
  async alBuco() {
    const { partita: p } = this, indietro = () => this.formaGruppo(this.partita.areeFatte > 2 ? undefined : MAPPE.ribalta.arrivi.buco);
    if (!p.scene.includes('registroGiu')) {
      indietro();
      this.affianca();
      await this.battute('registroGiu');
      this.segnaScena('registroGiu');
    }
    if (R.inCorso(p.stato)) return this.sospesa(this.cosa('registroIngresso'), indietro);
    indietro();
    p.schermate.vai('torre');
  },
  // La corriera va avanti e indietro, ma solo con tutti e due a bordo
  async prendeCorriera() {
    const { partita: p } = this, torna = p.aRibalta, suStrada = !!this.portaA(this.capo.x, this.capo.y), resta = () => { if (suStrada) this.capo.passo(this.capo.x, this.capo.y - 1); };
    if (this.rapito) { await this.dice(this.cosa('corriera'), () => this.t('ribalta.parteSola')); return resta(); }
    const n = await this.dice(this.cosa('corriera'), () => this.t('ribalta.' + (torna ? 'casa' : 'corriera')), [() => this.t('ribalta.sali'), () => this.t('nonOra')]);
    if (n) return resta();
    const meta = torna ? { dove: 'borgo', nome: () => this.t('ribalta.casaNome') } : { dove: 'ribalta', nome: () => this.t('ribalta.verso') }, { destinazione } = this;
    Effetti.fai('porta');
    return this.passa(() => p.parti(() => {
      if (torna) this.arriva('borgo', 'strada'); else this.arriva('ribalta', 'corriera');
      p.schermate.vai('villaggio');
      this.destinazione = destinazione;       // chi aveva scelto un posto sulla mappa ci va
    }, false, meta, [R.squadra(p.progressi).filter(id => ASPETTO.borgo.passi[id])]));
  },
});

Object.assign(Schermate.prototype, {
  // La palestra: uno scontro con uno della gilda, per vedere che cosa fa
  palestra(f, p) {
    const t = k => p.t('grafica.ribalta.' + k), C = ASPETTO.colori, sospesa = R.inCorso(p.stato), { gilda } = p.progressi;
    this.pagina(t('palestra'), () => {
      f.paragrafo(sospesa ? this.sede('sospesa') : t(gilda?.length ? 'palestraTesto' : 'nessuno'), sospesa ? C.male : C.testo);
      if (gilda?.length) f.carte(gilda.map(id => ({ titolo: p.nomeEroe(id), squadra: [id], stato: t('prova'), spenta: sospesa, azione: () => p.saggia(id) })), 150);
    }, 'villaggio');
  },
});
{
  // Chi riapre il gioco a Ribalta prima che i suoi disegni siano arrivati li aspetta in viaggio, e la città si ricarica quando ci sono
  const { vai } = Schermate.prototype;
  Schermate.prototype.vai = function (luogo, nota) {
    const { partita: p } = this;
    if (luogo !== 'villaggio' || !p.aRibalta || Disegni.pronti) return vai.call(this, luogo, nota);
    p.parti(() => { p.borgo.arriva(); vai.call(this, luogo, nota); }, false, { dove: 'ribalta', nome: () => p.t('grafica.luoghi.ribalta') }, [R.squadra(p.progressi).filter(id => ASPETTO.borgo.passi[id])]);
  };
}
