/* BECCHINO: che fine ha fatto. Vinta la prima Stampede, nel cimitero ci sono quattro indizi; trovati tutti si scava davanti alle due pietre piccole, in fondo al viale.
   Lì esce la sua ombra, che li crede morti e va battuta (R.BECCHINO, una tomba come le altre ma da vincere una volta sola). Poi riposa, e resta la sua pietra.
   Dove sono le cose lo dice mappe.js (fase, finoA, indizio), chi parla ASPETTO.borgo.indizi e ASPETTO.borgo.scene (pista, sepolti, ombra, riposo, pietra), le parole sono in grafica.becchino e grafica.scene di TESTI.
   Non c'è niente di nuovo nel salvataggio: gli indizi trovati sono scene viste, e "battuto" è la vittoria, che partita.js segna insieme al premio. */
Object.assign(Borgo.prototype, {
  // Il prossimo da cercare, contando dall'ingresso; trovati tutti, si va alle due pietre
  prossimoIndizio() { const { trovati } = this.indagine; return Object.keys(ASPETTO.borgo.indizi).find(id => !trovati.includes(id)) || 'lapidi'; },
  // Nel cimitero John e Jane, invece delle solite frasi, dicono dove guardare
  suggerisce(id) { return this.nome === 'cimitero' && [1, 2].includes(this.indagine.fase) && ['lui', 'lei'].includes(id); },
  dove() { const id = this.indagine.fase > 1 ? 'becchino' : this.prossimoIndizio(); return () => this.t('becchino.dove.' + id); },
  esamina(id) { return id === 'lapidi' ? this.davantiAllePietre() : id === 'pietra' ? this.leggePietra() : this.trova(id); },
  contaIndizi() { return this.dice(this.cosa('avviso'), () => this.t('becchino.conto', { numero: this.indagine.trovati.length, totale: Object.keys(ASPETTO.borgo.indizi).length })); },
  // La prima volta se ne parla; poi si rilegge solo che cosa c'è
  async trova(id) {
    const voci = ASPETTO.borgo.indizi[id], nuovo = !this.indagine.trovati.includes(id);
    for (let i = 0; i < (nuovo ? voci.length : 1); i++) await this.dice(this.chiunque(voci[i]), () => this.t(`becchino.indizi.${id}.${i}`));
    if (!nuovo) return;
    this.segnaScena(id);
    if (id === 'vanga') this.togliVanga();
    Effetti.fai('sblocca');
    await this.contaIndizi();
    if (this.prossimoIndizio() !== 'lapidi') return;
    for (const [i, chi] of ['lei', 'lui'].entries()) await this.dice(this.eroe(chi), () => this.t('becchino.tutti.' + i));
  },
  // John se la porta via: lì si torna a camminare
  togliVanga() {
    const { mappa } = this, resta = o => o.finoA !== 'vanga', o = mappa.oggetti.find(q => q.tipo === 'vanga');
    this.togliDalMondo(this.cose.get('vanga'));
    this.cose.delete('vanga');
    this.chiuse.delete(o.x + ',' + o.y);
    Object.assign(mappa, { oggetti: mappa.oggetti.filter(resta), azioni: mappa.azioni.filter(resta) });
  },
  async davantiAllePietre() {
    const pronti = this.prossimoIndizio() === 'lapidi', n = await this.dice(this.cosa('lapidi'), () => this.t('becchino.impronte'), pronti ? [() => this.t('becchino.scavate'), () => this.t('nonOra')] : undefined);
    if (!pronti) { await this.dice(this.eroe('lui'), () => this.t('becchino.presto')); return this.contaIndizi(); }
    if (n) return;
    await this.scava();
    await this.battute('sepolti');
    this.segnaScena('sepolti');
    await this.passa(() => this.arriva('cimitero', R.BECCHINO));
    await this.davantiAllOmbra();
  },
  async scava() {
    const { colpi, ogni, scossa, terra } = ASPETTO.borgo.scavo, x = this.capo.px, y = MAPPE.cimitero.oggetti.find(o => o.tipo === 'lapidi').y * CASELLA + CASELLA;
    for (let i = 0; i < colpi; i++) {
      Effetti.fai('colpoForte');
      this.cameras.main.shake(...scossa);
      for (let k = 0; k < 14; k++) this.vita.lancia(x - 14 + k * 2, y + (k * 5) % 8, 3, terra[k % 2], { vx: (k % 5 - 2) * 0.8, vy: -3 - k % 3, giu: 1, scatti: 7 + k % 4 });
      await this.pausa(ogni);
    }
  },
  // La sua ombra fa la guardia alle due pietre finché non la si batte. La prima volta non li riconosce e dice che cosa farà; poi si va subito a chi la sfida
  async davantiAllOmbra() {
    const { partita: p } = this;
    if (p.scene.includes('battuto')) return this.riposa();
    if (!p.scene.includes('ombra')) { await this.battute('ombra'); this.segnaScena('ombra'); }
    else {
      const n = (this.dette ??= {}).ombra || 0;
      this.dette.ombra = n + 1;
      await this.dice(this.persona('becchino'), () => { const { ancora } = TESTI[p.lingua].grafica.becchino; return this.t('becchino.ancora.' + n % ancora.length); });
    }
    if (R.inCorso(p.stato)) return this.sospesa(this.persona('becchino'));
    p.schermate.tombaScelta = R.BECCHINO;
    p.schermate.vai('tomba');
  },
  // Battuta: li riconosce, dice come si chiama e se ne va. Chi chiude il gioco prima la ritrova lì, e il premio l'ha già preso
  async riposa() {
    const voci = ASPETTO.borgo.scene.riposo;
    for (let i = 0; i < voci.length; i++) {
      if (i === voci.length - 1) await this.svanisce();
      await this.dice(this.chiunque(voci[i]), () => this.t('scene.riposo.' + i));
    }
    this.segnaScena('riposo');
    await this.passa(() => this.arriva('cimitero', 'pietra'));
    await this.leggePietra();
  },
  async svanisce() {
    const ombra = this.gente.find(g => g.id === 'becchino');
    if (!ombra) return;
    const { px: x, py: y } = ombra;
    this.luci.lampo(x, y - 10, [48, 32, 16], 'ombre', 700);
    for (const ms of [0, 200, 400]) this.time.delayedCall(ms, () => { if (this.attivo) this.luci.disegna(); });
    this.time.delayedCall(760, () => { if (this.attivo) this.luci.disegna(); });
    this.gente.splice(this.gente.indexOf(ombra), 1);
    this.togliDalMondo(ombra.sprite);
    for (let k = 0; k < 22; k++) this.vita.lancia(x - 8 + (k * 7) % 16, y - 26 + (k * 11) % 26, 2, ASPETTO.borgo.vita.ombra[k % 2], { vx: (k % 5 - 2) / 3, vy: -1, scatti: 12 + k % 8, profondita: 6001 });
    await this.pausa(900);
  },
  // La sua pietra. La prima volta c'è la fine della storia, poi si rilegge che cosa c'è scritto e uno dei due dice qualcosa
  async leggePietra() {
    if (!this.partita.scene.includes('pietra')) { await this.battute('pietra'); return this.segnaScena('pietra'); }
    const n = (this.dette ??= {}).pietra || 0;
    this.dette.pietra = n + 1;
    await this.dice(this.cosa('tombaBecchino'), () => this.t('cartelli.tombaBecchino'));
    await this.dice(this.eroe(n % 2 ? 'lui' : 'lei'), () => { const { davanti } = TESTI[this.partita.lingua].grafica.becchino; return this.t('becchino.davanti.' + n % davanti.length); });
  },
});
