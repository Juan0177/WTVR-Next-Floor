/* PROVA: aprendo la pagina con ?prova si entra subito nel Castello con l'Assassino e tutto comprato, anche se la regione che lo fa arrivare non c'è ancora.
   ?prova=fuochista sceglie uno degli altri due compagni. Vive solo in memoria: non legge, non scrive e non copia i salvataggi veri. */
const Prova = {
  attiva: new URLSearchParams(location.search).has('prova'),
  progressi() {
    const p = R.nuoviProgressi(), altro = new URLSearchParams(location.search).get('prova');
    for (const id of Object.keys(D.regioni)) p.completate[id] = 1;
    for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
    for (const id of Object.keys(p.gear)) p.gear[id] = D.gear[id].iniziale ? D.gear[id].livelli.length : 0;
    for (const id of Object.keys(p.tempra)) p.tempra[id] = D.forgia.livelli.length;
    p.sovratempra = Object.keys(p.livelli);
    p.votiva = true;
    p.nodi = Object.keys(DATI.nodi).filter(id => id !== 'contoAperto');   // il tetto della ulti c'è ancora: si può togliere dallo skill tree
    Object.assign(p, { oro: 2000, essenza: 1500, materiali: { medaglie: 200, pergamene: 200 }, reclute: Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id)) });
    for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 20;
    p.prove = 1;
    for (const id of Object.keys(p.livelli)) p.livelli[id] = D.regioni.castello.livelloMassimo;
    for (const id of ['assassino', ...(p.reclute.includes(altro) ? [altro] : []), 'chierica', 'pietra']) R.scegliRecluta(p, id);   // i primi tre che ci stanno
    return p;
  },
};
