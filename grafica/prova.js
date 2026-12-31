/* PROVA: aprendo la pagina con ?prova si entra subito nel Castello con l'Assassino e tutto comprato, anche se la regione che lo fa arrivare non c'è ancora.
   ?prova=fuochista sceglie uno degli altri compagni, anche la Prefica (?prova=prefica, al posto della Sacerdotessa). &ulti=bloodCurse gli dà un'altra delle sue ulti.
   ?prova=stampede apre invece la fossa con tutti, gilda compresa: lì la Prefica e la Sacerdotessa si possono mettere insieme.
   ?prova=becchino comincia la quest del becchino, dal villaggio. Con &ombra gli indizi ci sono già tutti, e si è davanti alle due pietre.
   Vive solo in memoria: non legge, non scrive e non copia i salvataggi veri. */
const Prova = {
  attiva: new URLSearchParams(location.search).has('prova'),
  get fossa() { return new URLSearchParams(location.search).get('prova') === R.STAMPEDE; },
  get becchino() { return new URLSearchParams(location.search).get('prova') === 'becchino'; },
  get ombra() { return new URLSearchParams(location.search).has('ombra'); },
  // Le scene si danno tutte per viste, tranne quelle che si vogliono provare
  scene() {
    const { borgo, introduzioni } = ASPETTO, viste = [...Object.keys(borgo.scene), ...Object.keys(introduzioni), ...borgo.segnate];
    return !this.becchino ? viste : viste.filter(s => (this.ombra || (s !== 'pista' && !(s in borgo.indizi))) && !['sepolti', 'ombra', 'battuto', 'riposo', 'pietra'].includes(s));
  },
  progressi() {
    const p = R.nuoviProgressi(), chiesto = new URLSearchParams(location.search), altro = chiesto.get('prova');
    for (const id of Object.keys(D.regioni)) p.completate[id] = 1;
    for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
    for (const id of Object.keys(p.gear)) p.gear[id] = D.gear[id].iniziale ? D.gear[id].livelli.length : 0;
    for (const id of Object.keys(p.tempra)) p.tempra[id] = D.forgia.livelli.length;
    p.sovratempra = Object.keys(p.livelli);
    p.votiva = true;
    p.nodi = Object.keys(DATI.nodi).filter(id => id !== 'contoAperto');   // il tetto della ulti c'è ancora: si può togliere dallo skill tree
    p.ultiComprate = [...R.ultiInVendita];
    Object.assign(p, { oro: 2000, essenza: 1500, materiali: { medaglie: 200, pergamene: 200 }, reclute: Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id)) });
    for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 20;
    p.prove = 1;
    p.bestiario.volte = Object.fromEntries([...Object.keys(D.regioni).flatMap(R.nemiciDi), ...D.animali.tipi].map(id => [id, 1]));
    p.stampede.vinte = 1;
    for (const id of Object.keys(p.livelli)) p.livelli[id] = D.regioni.castello.livelloMassimo;
    for (const id of ['assassino', ...(p.reclute.includes(altro) ? [altro] : []), 'chierica', 'pietra']) R.scegliRecluta(p, id, false);   // i primi tre che ci stanno. Chi c'è già non lascia il posto a chi ha il suo stesso ruolo
    if (chiesto.has('ulti') && p.reclute.includes(altro)) R.scegliPropria(p, altro, chiesto.get('ulti'));
    return this.fossa ? R.tuttaLaGilda(p) : p;
  },
};
