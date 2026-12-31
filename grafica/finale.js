/* FINALE: l'ultimo pianerottolo, l'offerta della Torre, i tre finali e i titoli. Quali finali ci sono lo dice DATI.finali, chi parla e con quale quadro ASPETTO.finale, le frasi sono in testi.js.
   Le scene si leggono nel riquadro delle introduzioni (introduzione.js). La scelta si salva subito: chi chiude la pagina dopo aver scelto trova il borgo già cambiato, chi la chiude prima ritrova l'offerta. */
Object.assign(Partita.prototype, {
  tFinale(chiave, valori) { return this.t('grafica.finale.' + chiave, valori); },
  // La Torre è caduta e non le si è ancora risposto
  attendeFinale() { return !!R.finaleAperto?.(this.progressi) && !R.inCorso(this.stato); },
  // Chi il Portinaio aveva tenuto da parte: chi non è la guida, se quella sezione c'è ed è stata finita. liberato: chi era, salvato a parte, perché la guida dopo si può cambiare
  trattenuto() {
    const { regione } = ASPETTO.finale.trattenuto;
    return D.regioni[regione] && this.progressi.completate[regione] > 0 ? this.progressi.liberato || (this.chiPaga() === 'lui' ? 'lei' : 'lui') : null;
  },
  // Le voci di una scena, con in mezzo le battute in più se qualcuno era stato tenuto da parte
  conTrattenuto(scena, voci = []) {
    const preso = this.trattenuto(), { dopo, [preso]: altre = [] } = ASPETTO.finale.trattenuto[scena];
    return [...voci.slice(0, dopo), ...altre.map((v, i) => [v, `grafica.finale.trattenuto.${scena}.${preso}.${i}`]), ...voci.slice(dopo)];
  },
  // Prima di aprire una pagina, o di cominciare il piano: c'è una scena che viene prima? La fa partire e dice di sì
  daRaccontare(luogo) {
    if (luogo === 'portinaio') {
      const { stato } = this, c = (chi, lato) => stato[lato].some(u => u.tipo === chi || u.id === chi);
      if (stato.regione !== 'cima' || stato.tomba || this.scene.includes('portinaio') || !this.trattenuto() || !c('portinaio', 'nemici') || !c('lui', 'eroi') || !c('lei', 'eroi')) return false;
      this.alPortinaio();
      return true;
    }
    if (luogo === 'riposo' && this.stato?.regione === 'cima' && !this.scene.includes('pianerottolo')) { this.pianerottolo(); return true; }
    if (luogo === 'villaggio' && this.attendeRitorno?.()) { this.ritorno(); return true; }
    if (luogo === 'villaggio' && this.attendeFinale()) { this.offerta(); return true; }
    return false;
  },
  scenaCima(scena, chi, piano = D.regioni.cima.piani.length) { return this.scenaIn('cima', piano, scena, chi); },
  // Una scena sopra alla stanza di una zona, o del cimitero. Restituisce false se nel frattempo si è andati altrove. chi: chi si vede in piedi
  async scenaIn(luogo, piano, scena, chi = []) {
    this.ferma();
    this.occupato = true;
    const { stanza, pannello, schermate, giro } = this;
    schermate.chiudi();
    this.vista.clear();
    stanza.svuota();
    stanza.ambiente(luogo, piano);
    stanza.comparsa = { regione: luogo, eroi: chi };   // fuori da una run non c'è una squadra in campo: il posto lo dà chi è in scena
    for (const u of chi) stanza.entra(u, 'eroi');
    stanza.comparsa = null;
    pannello.nascondi(true);
    await stanza.introduzione.mostra(luogo, this, scena);
    pannello.nascondi(false);
    if (giro !== this.giro) return false;
    this.occupato = false;
    return true;
  },
  // Riconosce chi ha tenuto da parte. In piena luce, prima dello scontro e una volta sola
  async alPortinaio() {
    const nome = () => this.nomeCapo('portinaio');
    if (!await this.scenaCima({ voci: this.conTrattenuto('portinaio'), titolo: nome, nomi: { portinaio: nome }, sagoma: { prima: 0, mossa: 'fermo', luce: 'calda', scossa: 3, vero: 'portinaio' } }, this.stato.eroi, this.stato.piano)) return;
    this.scene.push('portinaio');
    this.salva();
    this.piano();
  },
  // Si siedono in due, prima dell'ultimo riposo. Gli altri li lasciano parlare
  async pianerottolo() {
    const chi = this.stato.eroi.filter(e => ['lui', 'lei'].includes(e.id));
    if (!await this.scenaCima({ voci: this.conTrattenuto('pianerottolo', ASPETTO.borgo.scene.pianerottolo), chiave: 'grafica.scene.pianerottolo', titolo: () => '' }, chi, this.stato.piano)) return;
    this.scene.push('pianerottolo');
    this.salva();
    this.prepara();
    this.schermate.vai('riposo');
  },
  inDue() { return ['lui', 'lei'].map(id => this.inPiedi(id)); },    // tutti e due, anche quando si rivede un finale e uno manca
  inPiedi(id, pv = 1) { return { id, tipo: id, lato: 'eroi', pv, pvMax: 1 }; },
  async offerta() {
    const quale = this.progressi.finali.length ? 'ancora' : 'offerta', torre = () => this.tFinale('torre');
    if (!await this.scenaCima({ voci: ASPETTO.finale.voci[quale], chiave: 'grafica.finale.' + quale, titolo: torre, nomi: { torre }, sagoma: ASPETTO.finale.sagoma }, this.inDue())) return;
    this.pannello.nascondi(true);           // dietro alla scelta non c'è più uno scontro
    this.schermate.vai('finale');
  },
  // Chi resta quassù, in "Pago io", è chi si è scelto di essere
  chiPaga() { return this.progressi.guida === 'lei' ? 'lei' : 'lui'; },
  async raccontaFinale(id, dopo = 'titoli') {   // si parla ancora lassù; il quadro arriva quando non parla più nessuno
    const { voci } = ASPETTO.finale, quadro = ASPETTO.finali[id], chi = this.chiPaga(), altro = chi === 'lui' ? 'lei' : 'lui';
    this.schermate.finaleVisto = id;
    const letta = await this.scenaCima({ voci: id in ASPETTO.finale.trattenuto ? this.conTrattenuto(id, voci[id]) : voci[id], chiave: `grafica.finale.${id}` + (id === 'pagoIo' ? '.' + chi : ''), titolo: () => '', quadro: quadro[chi] || quadro, nomi: { chi, altro, torre: () => this.tFinale('torre'), narra: () => '' }, sagoma: { ...ASPETTO.finale.sagoma, scossa: 0 } }, this.inDue());
    if (letta) this.schermate.vai(dopo);
  },
  rispondi(id) {
    if (!R.scegliFinale(this.progressi, id)) return;
    this.salva();
    this.raccontaFinale(id);
  },
});

Object.assign(Schermate.prototype, {
  // La scelta: una carta per ogni finale che c'è. Non si torna indietro: la Torre aspetta
  finale(f, p) {
    const C = ASPETTO.colori, t = (k, v) => p.tFinale(k, v), { finali } = p.progressi;
    this.finestra(() => {
      f.titolo(t('scegli'));
      f.carte(DATI.finali.map(id => ({ titolo: t('nomi.' + id), icona: ASPETTO.finale.icone[id], righe: [{ testo: t('scelte.' + id, { chi: p.nomeEroe(p.chiPaga()) }), piana: true, colore: C.testo }], stato: finali.includes(id) ? t('visto') : '', minimo: 96, azione: () => p.rispondi(id) })), 170);
      f.paragrafo(t('chiede'), undefined, true);
    });
  },
  titoli(f, p) {
    const F = p.stanza.formato, c = this.cornice, C = ASPETTO.colori, t = (k, v) => p.tFinale(k, v), id = this.finaleVisto, salito = Object.keys(D.personaggi).filter(x => !R.dellaGilda(x) && R.disponibile(p.progressi, x)), l = Math.min(F.largo - 32, 460), x = Math.floor((F.largo - l) / 2);
    c.fondo.fillStyle(ASPETTO.finale.notte); c.fondo.fillRect(0, 0, F.largo, F.alto);
    const nomi = c.aCapo(salito.map(x => p.nomeEroe(x)).join(', '), l), nome = c.aCapo(t('nomi.' + id), Math.floor(l / 2)), ritratti = salito.length * 28 - 2;
    let y = Math.floor((F.alto - (nome.length * 26 + nomi.length * 15 + 30 + 190)) / 2);
    c.centrata(x, y, l, TESTI[p.lingua].grafica.iniziale.logo.join(' '), C.tenue); y += 26;
    for (const r of nome) { c.centrata(x, y, l, r, C.oro, 2); y += 26; }
    y += 12;
    c.centrata(x, y, l, t('scale'), C.tenue); y += 18;
    c.ritratti(x + Math.floor((l - ritratti) / 2), y, salito); y += 32;
    for (const r of nomi) { c.centrata(x, y, l, r, C.testo); y += 15; }
    y += 14;
    c.centrata(x, y, l, t('conto'), C.tenue); y += 16;
    c.centrata(x, y, l, t('paganti.' + id, { chi: p.nomeEroe(p.chiPaga()) }), C.testo); y += 28;
    c.centrata(x, y, l, t('grazie'), C.oro); y += 24;
    const largo = c.larga(t('torna')) + 40;
    c.bottone(Math.floor((F.largo - largo) / 2), y, largo, 34, t('torna'), () => { p.borgo.arriva('borgo', 'torre'); this.vai('villaggio'); }, { vivo: true });
    this.taglia(0, 0, 1, 1, 0);
  },
  // Dal menu: quelli già visti si rivedono, degli altri si sa solo che ci sono
  finali(f, p) {
    const t = (k, v) => p.tFinale(k, v);
    this.pagina(t('voce'), () => {
      f.paragrafo(t('testo'));
      f.colonne(DATI.finali.map(id => () => {
        const visto = p.progressi.finali.includes(id);
        f.carta({ titolo: t(visto ? 'nomi.' + id : 'mai'), icona: visto ? ASPETTO.finale.icone[id] : 'coperto', righe: [{ testo: visto ? t('scelte.' + id, { chi: p.nomeEroe(p.chiPaga()) }) : t('maiTesto'), piana: true }], stato: visto ? t('rivedi') : '', minimo: 96, spenta: !visto, scelta: p.progressi.finale === id, azione: visto ? () => p.raccontaFinale(id, 'finali') : undefined });
      }), 190);
    }, 'menu');
  },
});
