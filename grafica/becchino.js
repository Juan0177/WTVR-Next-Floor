/* BECCHINO: che fine ha fatto. Vinta la prima Stampede, nel cimitero ci sono quattro indizi; trovati tutti si scava davanti alle due pietre piccole, in fondo al viale.
   Dove sono le cose lo dice mappe.js (fase, finoA, indizio), chi parla ASPETTO.borgo.indizi e ASPETTO.borgo.scene (pista, sepolti, pietra), le parole sono in grafica.becchino e grafica.scene di TESTI.
   Non c'è niente di nuovo nel salvataggio: gli indizi trovati sono scene viste. */
Object.assign(Borgo.prototype, {
  // Il prossimo da cercare, contando dall'ingresso; trovati tutti, si va alle due pietre
  prossimoIndizio() { const { trovati } = this.indagine; return Object.keys(ASPETTO.borgo.indizi).find(id => !trovati.includes(id)) || 'lapidi'; },
  // Nel cimitero John e Jane, invece delle solite frasi, dicono dove guardare
  suggerisce(id) { return this.nome === 'cimitero' && this.indagine.fase === 1 && ['lui', 'lei'].includes(id); },
  dove() { const id = this.prossimoIndizio(); return () => this.t('becchino.dove.' + id); },
  // Da quando gli si è chiesto come si chiama, si usa il suo nome
  egidio() { return { nome: () => this.t('becchino.nome'), volto: 'becchino' }; },

  esamina(id) { return id === 'lapidi' ? this.davantiAllePietre() : id === 'pietra' ? this.parlaBecchino() : this.trova(id); },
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
    R.lascitoBecchino(this.partita.progressi);
    this.segnaScena('sepolti');               // salva anche l'essenza: chi chiude qui non la prende due volte
    await this.passa(() => this.arriva('cimitero', 'pietra'));
    await this.parlaBecchino();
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
  // Dalla sua pietra. La prima volta, anche se si era chiuso il gioco prima di arrivarci, c'è la fine della storia
  async parlaBecchino() {
    const { scene } = this.partita;
    if (!scene.includes('pietra')) {
      const numero = D.cimitero.lascito;
      for (const [i, chi] of ASPETTO.borgo.scene.pietra.entries()) await this.dice(chi === 'becchino' ? this.egidio() : this.chiunque(chi), () => this.t('scene.pietra.' + i, { numero }));
      return this.segnaScena('pietra');
    }
    const n = (this.dette ??= {}).sotto || 0;
    this.dette.sotto = n + 1;
    await this.dice(this.egidio(), () => { const { sotto } = TESTI[this.partita.lingua].grafica.becchino; return this.t('becchino.sotto.' + n % sotto.length); });
  },
});
