/* LUOGHI: i posti d'interesse all'aperto, per la mappa che si apre con M. Qui c'è che cosa c'è, dove sta e come ci si arriva a piedi; la pagina è in pagina-mappa.js e non c'è niente da salvare.
   Ogni volta si guarda la mappa com'è adesso (mappaOra), quindi un posto che non si è ancora aperto non compare.

   Un'area nuova è un nome in AREE, lo stesso che ha in MAPPE, e una voce in VOCI. Un luogo nuovo è una voce in quella della sua area:
     icona       una di ASPETTO.icone
     meta        una lista: vale la prima che lì si trova. Come quelle delle quest: { torre }, { buco }, { chi } una persona, { apri } una cosa da usare, { tomba }, { indizio }, oppure { verso: [mappe] } un passaggio già aperto
     ogni(p)     se sono tanti dello stesso tipo: gli id di quelli che ci sono adesso. Allora meta è una funzione dell'id, e il luogo si chiama "nome:id"
   Le parole sono in grafica.mappa di testi.js. Aggiunto a Borgo, va caricato dopo segui-quest.js */
const Luoghi = {
  AREE: ['borgo', 'cimitero', 'miniera', 'vena', 'ribalta'],   // Ribalta solo da quando ci si è stati: prima i suoi disegni possono non esserci
  VOCI: {
    borgo: {
      torre: { icona: 'stendardo', meta: [{ torre: true }] },
      negozio: { icona: 'oro', meta: [{ verso: ['negozio', 'emporio'] }] },
      casa: { icona: 'casa', meta: [{ verso: ['casa'] }] },
      albero: { icona: 'radici', meta: [{ apri: 'albero' }] },
      sala: { icona: 'mischia', meta: [{ chi: 'ottavia' }] },
      fabbro: { icona: 'calore', meta: [{ chi: 'fabbro' }] },
      gilda: { icona: 'raduno', meta: [{ verso: ['gilda'] }, { apri: 'gilda' }] },   // la sede, o il cantiere
      carro: { icona: 'cartellino', meta: [{ apri: 'ingaggi' }] },
      cimitero: { icona: 'candela', meta: [{ verso: ['cimitero'] }] },
      miniera: { icona: 'runa', meta: [{ verso: ['miniera'] }] },
      corriera: { icona: 'stendardo', meta: [{ verso: ['ribalta'] }] },
    },
    cimitero: {
      borgo: { icona: 'casa', meta: [{ verso: ['borgo'] }] },
      strega: { icona: 'lacrima', meta: [{ verso: ['casaStrega'] }] },
      fossa: { icona: 'osso', meta: [{ apri: 'stampede' }] },
      becchino: { icona: 'candela', meta: [{ chi: 'becchino' }, { indizio: 'pietra' }] },   // la sua ombra davanti alle due pietre, poi la sua
      tomba: { icona: 'fossa', ogni: p => R.tombe.filter(id => R.tombaAperta(p.progressi, id)), meta: id => [{ tomba: id }] },
    },
    miniera: {
      borgo: { icona: 'casa', meta: [{ verso: ['borgo'] }] },
      vena: { icona: 'runa', meta: [{ verso: ['vena'] }] },
    },
    vena: {
      miniera: { icona: 'casa', meta: [{ verso: ['miniera'] }] },
      nani: { icona: 'oro', meta: [{ chi: 'minatrice' }] },
      filone: { icona: 'runa', meta: [{ apri: 'vena' }] },
    },
    ribalta: {
      buco: { icona: 'stendardo', meta: [{ buco: true }] },
      sede: { icona: 'raduno', meta: [{ verso: ['ribaltaSede'] }] },
      magazzini: { icona: 'oro', meta: [{ verso: ['ribaltaMagazzini'] }] },
      accademia: { icona: 'radici', meta: [{ verso: ['ribaltaAccademia'] }] },
      officina: { icona: 'calore', meta: [{ verso: ['ribaltaOfficina'] }] },
      palestra: { icona: 'mischia', meta: [{ verso: ['ribaltaPalestra'] }] },
      corriera: { icona: 'casa', meta: [{ verso: ['borgo'] }] },
    },
  },
  TENTATIVI: 20, ATTESA: 300,                 // quante volte si riprende la strada, prima di lasciar perdere, e ogni quanti ms se qualcuno la chiude
};

Object.assign(Borgo.prototype, {
  // Una mappa qualsiasi com'è adesso: quella aperta, o una in cui non si è
  vistaDi(nome) { return nome === this.nome ? this.mappa : this.mappaOra(nome); },
  // Le aree a cui si arriva a piedi, nell'ordine di AREE
  areeNote() {
    const viste = new Set([this.partita.villaggio, this.nome]);
    for (const nome of viste) for (const { passaggio, chiuso } of this.passaggi(nome, this.vistaDi(nome))) if (!chiuso) viste.add(passaggio);
    return Luoghi.AREE.filter(nome => viste.has(nome) && (nome !== 'ribalta' || this.partita.ribaltaVista));
  },
  // I luoghi di un'area: { id, area, icona, caselle, x, y }, e per una tomba anche di chi è. x e y sono il punto della mappa, in pixel, su cui poggia il segno
  luoghiDi(area) {
    const mappa = this.vistaDi(area), voci = [];
    const metti = (id, icona, mete, altro) => {
      const dove = mete.map(m => this.metaIn(m, area, mappa)).find(m => m?.caselle.length);
      if (dove) voci.push({ id, area, icona, caselle: dove.caselle, ...this.postoSu(mappa, dove.caselle), ...altro });
    };
    for (const [nome, { icona, meta, ogni }] of Object.entries(Luoghi.VOCI[area])) {
      if (ogni) for (const id of ogni(this.partita)) metti(`${nome}:${id}`, icona, meta(id), { [nome]: id }); else metti(nome, icona, meta);
    }
    return voci;
  },
  // Dove si è: { area, x, y }, il punto su cui si poggiano i piedi. Dentro a una casa è la porta da cui ci si entra, nell'area più vicina
  doveSiete() {
    if (Luoghi.AREE.includes(this.nome)) return { area: this.nome, x: this.capo.px, y: this.capo.py };
    const coda = [this.nome], visti = new Set(coda);
    for (const da of coda) for (const { passaggio } of this.passaggi(da, this.vistaDi(da))) {
      if (Luoghi.AREE.includes(passaggio)) {
        const mappa = this.vistaDi(passaggio), porta = this.passaggi(passaggio, mappa).find(p => p.passaggio === da);
        if (porta) return { area: passaggio, x: this.postoSu(mappa, porta.caselle).x, y: (Math.max(...porta.caselle.map(([, y]) => y)) + 1) * CASELLA - 2 };
      }
      if (!visti.has(passaggio)) { visti.add(passaggio); coda.push(passaggio); }
    }
    return null;
  },
  // Dove manda la quest seguita, visto da quell'area: { x, y, luogo }. luogo è l'id di quello che sta lì, se c'è. null se non se ne segue nessuna, o se non c'è un punto preciso
  metaQuest(area) {
    const seguita = Quest.seguita(this.partita, Quest.tutte(this.partita)), meta = seguita && this.versoLa(seguita.meta, area);
    if (!meta?.caselle.length) return null;
    const mappa = this.vistaDi(area), porta = ([x, y]) => [...mappa.azioni, ...mappa.porte].some(v => v.x === x && v.y === y && v.verso === meta.passaggio);
    const qui = this.luoghiDi(area).find(l => l.caselle.some(c => meta.caselle.some(([X, Y]) => c[0] === X && c[1] === Y) || (meta.passaggio && porta(c))));   // da due uscite per lo stesso posto se ne segna una
    return qui ? { x: qui.x, y: qui.y, luogo: qui.id } : { ...this.postoSu(mappa, meta.caselle), luogo: null };
  },

  allaMappa() { if (!this.bloccato && !this.dialogo) this.partita.schermate.vai('mappa'); },
  // Dalla mappa si torna nel villaggio e ci si va a piedi, da un'area all'altra se serve, come toccando quel punto. Prima vengono le scene che aspettavano; ogni comando di chi gioca la interrompe
  vaiAlLuogo(area, id) {
    this.partita.schermate.vai('villaggio');  // mostra() dimentica dove si stava andando
    if (this.luoghiDi(area).some(l => l.id === id)) this.destinazione = { area, id, tentativi: 0 };
  },
  // Quando si è fermi e liberi: il pezzo di strada in questa mappa. Si riprende anche se qualcuno si mette in mezzo; se la strada è chiusa si aspetta un po', poi si resta dove si è
  riprende(ora) {
    const d = this.destinazione;
    if (ora < d.dopo) return;
    const arrivati = this.nome === d.area, dove = arrivati ? this.luoghiDi(d.area).find(l => l.id === d.id) : this.versoLa({ luogo: d.area });
    if (!dove || ++d.tentativi > Luoghi.TENTATIVI) this.destinazione = null;
    if (!dove || d.tentativi > Luoghi.TENTATIVI) return;
    const { x, y } = this.capo, lontana = ([X, Y]) => Math.abs(X - x) + Math.abs(Y - y);
    for (const [X, Y] of [...dove.caselle].sort((a, b) => b[1] - a[1] || lontana(a) - lontana(b))) { this.vaiVerso(X, Y); if (this.strada) return; }   // prima quelle davanti
    d.dopo = ora + Luoghi.ATTESA;
  },
});
