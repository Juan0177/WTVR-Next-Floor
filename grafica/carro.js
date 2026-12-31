/* CARRO: gli otto che la gilda aveva assunto e che non sono mai arrivati. Il carro sta sulla strada in fondo al villaggio, e il registro delle consegne si apre da lì (ingaggi.js).
   La prima volta il capogilda racconta che cosa è successo; chi torna da un capitolo scende davanti al carro e dice la sua; trovati tutti, il Caporale viene di persona.
   Che cosa è aperto lo dicono le regole (R.ingaggiAperti, R.capitoloAperto, progressi.ingaggi), chi parla ASPETTO.borgo.scene, i posti MAPPE.borgo.ingaggi, le parole sono in grafica.scene e grafica.sole di TESTI. */
Object.assign(Borgo.prototype, {
  // Con uno scontro in sospeso prima si sceglie che cosa farne: da qui se ne comincia un altro
  alCarro() {
    const { partita: p } = this;
    if (R.inCorso(p.stato)) return this.scena(() => this.sospesa(this.cosa('carro')));
    if (p.scene.includes('carro')) return p.schermate.vai('ingaggi');
    return this.scena(async () => { await this.arrivaCarro(); this.segnaScena('carro'); p.schermate.vai('ingaggi'); });
  },
  // Le scene ancora da vedere, in ordine. Chi aveva già assunto tutti e due quelli di una pagina non li ha mai dovuti cercare
  ingaggiDaDire() {
    const { progressi: q, scene } = this.partita;
    if (!this.carroArrivato || !scene.includes('carro')) return [];
    const { trovati } = ASPETTO.ingaggi, presi = [...(q.gilda || []), ...q.reclute], tornano = Object.keys(trovati).filter(id => q.ingaggi.includes(id) && DATI.ingaggi.capitoli[id].chi.some(x => !presi.includes(x))).map(id => trovati[id]);
    return [...tornano, ...(q.ingaggi.includes('caporale') ? ['fineRapporto'] : R.capitoloAperto(q, 'caporale') ? ['caporale'] : [])].filter(s => !scene.includes(s));
  },
  async raccontaIngaggi() {
    for (let scena; [scena] = this.ingaggiDaDire(), scena;) {
      const { trovati } = ASPETTO.ingaggi, { capitoli } = DATI.ingaggi, id = Object.keys(trovati).find(c => trovati[c] === scena);
      await this.davantiAlCarro(scena, scena === 'caporale' ? ['caporale'] : id ? capitoli[id].chi : Object.values(capitoli).flatMap(c => c.chi || []));
      this.segnaScena(scena);
      if (scena === 'fineRapporto') Effetti.fai('sblocca');
    }
    await this.passa(() => this.porta('carro'));
  },
  // Si cambia posto senza che valga come un ritorno dalla torre
  porta(dove) { const { rientrati } = this; this.arriva('borgo', dove); this.rientrati = rientrati; },
  // Il capogilda arriva dalla sede, gli altri dalla strada. Chi arriva resta in scena finché non si è letto tutto
  async davantiAlCarro(scena, chi) {
    const { di, capogilda, caporale, otto } = MAPPE.borgo.ingaggi;
    await this.passa(() => {
      this.porta('strada');
      const altro = this.gruppo.find(g => g !== this.capo && ['lui', 'lei'].includes(g.id));
      if (altro) altro.metti(...di);
      this.nascondiSovrapposti();
    });
    const [cx, cy] = capogilda.at(-1), vengono = chi.map((id, i) => [id, id === 'caporale' ? caporale[0] : [13, MAPPE.borgo.terreno.length - 1], id === 'caporale' ? caporale.at(-1) : otto[i]]);
    const arrivano = [['capogilda', capogilda[0], [cx, cy]], ...vengono].map(([id, [x, y], fine], i) => ({ g: Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, 'su'), { id, casa: { x, y } }), fine, aspetta: Math.max(0, i - 1) * ASPETTO.borgo.passo * 1.5 }));
    await Promise.all(arrivano.map(async ({ g, fine, aspetta }) => {
      g.sprite.setVisible(false);
      await this.pausa(aspetta);
      g.sprite.setVisible(true);
      this.gente.push(g);
      await this.cammina(g, ...fine);
      g.guarda(this.capo);
    }));
    await this.battute(scena, { premio: this.partita.cifra(DATI.ingaggi.premio) });
  },
  // La prima volta: il carro è vuoto, e il capogilda ha già contato gli stivali
  async arrivaCarro() {
    await this.davantiAlCarro('carro', []);
    await this.passa(() => this.porta('carro'));
  },
});
