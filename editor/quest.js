/* QUEST DELL'EDITOR DEI SALVATAGGI: segna o toglie i passi delle quest. Non tocca la pagina e non contiene testi.
   Quali quest ci sono, con quali passi e a che punto si è lo dice sempre il gioco (grafica/elenco-quest.js): nel salvataggio una quest non c'è, si ricava dai progressi e dalle scene viste.
   Qui sta solo che cosa mettere o togliere perché un passo risulti fatto, o da fare. Un passo che non è in MOSSE si legge e basta: di solito segue da solo le zone. */
function creaQuest({ DATI, R, E, Quest, ASPETTO }) {
  const D = R.dati, { zona: MEZZANINO } = D.rapimento, { chi: CAPITANO } = DATI.gilda.quest, INDIZI = Object.keys(ASPETTO.borgo.indizi);
  const metti = (lista, ...ids) => { for (const id of ids) if (!lista.includes(id)) lista.push(id); }, togli = (lista, ...ids) => { const via = new Set(ids.flat()), restano = lista.filter(id => !via.has(id)); lista.splice(0, lista.length, ...restano); };
  const scritte = { t: chiave => chiave, nomeEroe: id => id, nomeRegione: id => id, nomeCapo: id => id, cifra: String };

  // Quello che elenco-quest.js si aspetta dalla partita del gioco. Le liste sono proprio quelle di altro: chi le cambia cambia il salvataggio
  function partita(progressi, altro, testi = scritte) {
    for (const k of ['scene', 'lezioni']) if (!Array.isArray(altro[k])) altro[k] = [];
    return { ...testi, progressi, altro, scene: altro.scene, lezioni: altro.lezioni, quest: Quest.letto(altro.quest) };
  }
  const voce = id => (id.startsWith('zona.') ? Quest.zona(id.slice(5)) : Quest.VOCI[id]);
  // chiave: come si riconosce un passo. L'id da solo non basta: la strega ha tre prove. "Noto" dice solo se il nome di un boss si sa già
  const passiDi = (p, id) => voce(id).passi(p).map(x => ({ ...x, id: x.id.replace(/Noto$/, ''), testo: x.id, fatto: x.fatto ?? x.conta[0] >= x.conta[1] })).map(x => ({ ...x, chiave: x.id + (x.valori?.numero ?? '') }));

  // --- Mettere e togliere ------------------------------------------------
  const almeno = (o, k, n = 1) => { o[k] = Math.max(o[k] || 0, n); };
  const capi = regione => Quest.capiDi(regione), guardiani = regione => capi(regione).filter(id => id !== D.regioni[regione].capo);
  // Una zona da finire tiene il guardiano già battuto
  const nonFinita = (q, regione) => { const erano = Object.fromEntries(guardiani(regione).map(id => [id, q.vinti[id]])); E.finisci(q, regione, 0); Object.assign(q.vinti, erano); };
  const battuti = (q, regione, si) => {
    for (const id of guardiani(regione)) if (si) almeno(q.vinti, id); else { q.vinti[id] = 0; if (id in q.ombre) q.ombre[id] = 0; }
    if (si) almeno(q.scalati, regione, R.pianiDi(regione).findIndex(x => x.gruppi?.some(g => g.nemici.some(n => guardiani(regione).includes(n)))) + 1);
  };
  const assumi = (q, ids) => { for (const id of ids) metti(R.comprabile(id) ? q.reclute : q.gilda ??= [], id); };
  const lascia = (q, ids) => { togli(q.reclute, ids); if (q.gilda) togli(q.gilda, ids); };
  const pezzi = (q, ids, n) => { for (const id of ids) E.pezzo(q, id, n(id)); }, via = () => 0;
  const addosso = (p, q) => Quest.eroi(p).flatMap(id => Object.values(q.equip[id])).filter(id => R.livelloMassimo(q, id) > 0), inBottega = (p, q) => Quest.eroi(p).flatMap(id => R.inBottega(q, id));
  const delNegozio = q => Object.keys(q.gear).filter(id => !D.gear[id].unico && !R.dellaGilda(D.gear[id].per));
  const nodi = (q, quali) => quali.flatMap(R.ramo), rami = q => R.rami(q).filter(ramo => R.conSede(q) || !R.dellaGilda(ramo)), aperti = (q, ids) => ids.filter(id => R.nodoAperto(q, id));
  const vendute = q => R.listinoUlti(q).filter(u => !['zona', 'chiusa', 'persone'].includes(u.blocco)).map(u => u.id);
  const ombreAperte = q => R.tombe.filter(id => R.tombaAperta(q, id));

  // Per ogni quest, che cosa fa ogni passo: (si, p, x) con si che dice se metterlo o toglierlo, p la partita e x il passo. FILA: quelle in cui un passo vuole tutti quelli prima
  const FILA = ['zona', 'corriera', 'nuovaSede', 'rapito', 'mancante', 'becchino', 'strega', 'vena', 'gilda'];
  const scena = (...ids) => (si, { scene }) => (si ? metti(scene, ids[0]) : togli(scene, ids));
  const MOSSE = {
    zona: {
      ribalta: (si, { progressi: q }) => { if (si) E.finisci(q, DATI.gilda.dopo, Math.max(1, q.completate[DATI.gilda.dopo])); },   // un passo che c'è solo finché non è fatto
      sede: (si, { progressi: q }) => E.sede(q, si),
      persone(si, { progressi: q, scene }, { conta: [, posti] }) {
        if (!si) return q.gilda?.splice(posti - 1);
        E.sede(q, true);
        const altri = () => Object.keys(DATI.gilda.personaggi).filter(id => R.nellaGilda(q, id) && !q.gilda.includes(id));
        if (q.gilda.length + altri().length < posti) { q.quest = 3; metti(scene, 'moneta'); }     // finché il Giardino è chiuso l'ultimo posto è del capitano, che prima va trovato
        assumi(q, altri().slice(0, posti - q.gilda.length));
      },
      guardiano: (si, { progressi: q }, x) => { if (!si) nonFinita(q, x.zona); battuti(q, x.zona, si); },
      boss: (si, { progressi: q }, x) => (si ? E.finisci(q, x.zona, Math.max(1, q.completate[x.zona])) : nonFinita(q, x.zona)),
    },
    // Chi non è ancora partito non ha la gilda; dopo un'area finita, invece, resta, e si rivede solo l'arrivo
    corriera: {
      lettera: scena('lettera', 'letteraGia'),
      viaggio: (si, p) => { const { progressi: q } = p; scena('ribalta', 'ribaltaGia', 'registroGiu')(si, p); if (si) R.arrivaARibalta(q); else if (q.trasferta && !E.finite(q).some(R.rovescia)) Object.assign(q, { gilda: null, trasferta: false }); },
      registro: scena('registroGiu'),
    },
    nuovaSede: { proposta: scena('proposta', 'propostaGia'), cantiere: (si, { progressi: q }) => E.sede(q, si) },
    stampede: {
      giardino: (si, { progressi: q }) => { q.stampede.persa = !si; },
      vinci: (si, { progressi: q }) => E.conArrivi(q, () => { if (si) return Object.assign(q.stampede, { vinte: Math.max(1, q.stampede.vinte), blocca: false, persa: false }); q.stampede.vinte = 0; if (!q.liberato) q.rapito = null; }),
    },
    rapito: {
      pozzo: (si, { progressi: q }) => { const { dopo } = D.regioni[MEZZANINO]; if (si) return E.finisci(q, dopo, Math.max(1, q.completate[dopo])); nonFinita(q, dopo); },
      guardiana: (si, { progressi: q }) => { if (!si) nonFinita(q, MEZZANINO); battuti(q, MEZZANINO, si); },
      entita: (si, { progressi: q }) => { if (si) E.finisci(q, MEZZANINO, Math.max(1, q.completate[MEZZANINO])); else nonFinita(q, MEZZANINO); },
    },
    lezioni: { fai: (si, { progressi: q, lezioni }) => (si ? metti(lezioni, ...R.lezioni.filter(id => R.lezioneAperta(q, id))) : togli(lezioni, R.lezioni)) },
    albero: {
      primo: (si, { progressi: q }) => (si ? metti(q.nodi, aperti(q, nodi(q, rami(q))).find(id => !R.nodoPrecedente(id))) : togli(q.nodi, nodi(q, rami(q)))),
      tutti: (si, { progressi: q }) => (si ? metti(q.nodi, ...aperti(q, nodi(q, rami(q))).flatMap(E.conAntenati)) : togli(q.nodi, nodi(q, rami(q)))),
    },
    negozio: {
      primo: (si, { progressi: q }) => pezzi(q, si ? delNegozio(q).filter(id => R.livelloMassimo(q, id) > 0).slice(0, 1) : delNegozio(q), id => (si ? Math.max(1, q.gear[id]) : 0)),
      massimo: (si, p) => { const { progressi: q } = p; pezzi(q, addosso(p, q), id => (si ? Math.max(q.gear[id], R.livelloMassimo(q, id)) : D.gear[id].iniziale ? 0 : Math.min(1, R.livelloMassimo(q, id) - 1))); },
    },
    sala: {
      conosci: scena('ottavia'),
      prima: (si, { progressi: q }) => { if (si) metti(q.ultiComprate, vendute(q)[0]); else q.ultiComprate = []; },
      ulti: (si, { progressi: q }) => { if (si) metti(q.ultiComprate, ...vendute(q)); else q.ultiComprate = []; },
      nodo: (si, { progressi: q }) => { const suoi = nodi(q, Object.keys(D.bottega.rami)); if (si) metti(q.nodi, aperti(q, suoi).find(id => !R.nodoPrecedente(id))); else togli(q.nodi, suoi); },
      gear: (si, p) => { const { progressi: q } = p, suoi = inBottega(p, q); pezzi(q, si ? suoi.slice(0, 1) : suoi, si ? () => 1 : via); },
    },
    vena: {
      conosci: scena('minatrice'),
      vinci: (si, { progressi: q }) => { if (si) almeno(q, 'rune', D.vena.rune); else q.rune = 0; },
      usa(si, { progressi: q }) {             // le rune spese dicono se si è mai aggiunta una substat
        q.runeUsate = si ? Math.max(D.substat.costo, q.runeUsate) : 0;
        if (!si) q.substat = {};
      },
    },
    fabbro: {
      prima: (si, p) => { const { tempra } = p.progressi; if (si) almeno(tempra, p.progressi.guida); else for (const id of Quest.eroi(p)) tempra[id] = 0; },
      tutti: (si, p) => { for (const id of Quest.eroi(p)) p.progressi.tempra[id] = si ? D.forgia.livelli.length : 0; },
      sovratempra: (si, p) => (si ? metti(p.progressi.sovratempra, ...Quest.eroi(p)) : togli(p.progressi.sovratempra, Quest.eroi(p))),
      ...Object.fromEntries(['votiva', 'inRosso'].map(k => [k, (si, { progressi: q }) => { q[k] = si; }])),
    },
    gilda: {
      sede: (si, { progressi: q }) => E.sede(q, si),
      assumi: (si, p) => (si ? assumi : lascia)(p.progressi, Quest.daAssumere(p)),
    },
    ingaggi: Object.fromEntries(R.capitoli.map(id => [id, (si, { progressi: q, scene }) => { if (si) return metti(q.ingaggi, id); togli(q.ingaggi, id); lascia(q, DATI.ingaggi.capitoli[id].chi || []); togli(scene, 'ingaggio' + id[0].toUpperCase() + id.slice(1)); }])),
    mancante: {
      altri: (si, { progressi: q }) => (si ? assumi : lascia)(q, R.primiGilda),
      chiedi: scena('indizio', 'passante'),
      prima: (si, { progressi: q }) => { q.quest = si ? Math.max(1, q.quest) : 0; }, poi: (si, { progressi: q }) => { q.quest = si ? Math.max(2, q.quest) : Math.min(1, q.quest); },
      sfida: (si, { progressi: q, scene }) => { if (si) { q.quest = 3; return; } q.quest = Math.min(2, q.quest); togli(scene, 'sfidaVinta', 'moneta', 'passante'); },
      assumi: (si, { progressi: q, scene }) => { (si ? assumi : lascia)(q, [CAPITANO]); if (si) metti(scene, 'moneta'); },
    },
    cimitero: {
      parla: (si, p) => { if (si || !R.stampedeArrivata(p.progressi)) scena('cimitero')(si, p); },
      ombre: (si, { progressi: q }) => { for (const id of ombreAperte(q)) q.ombre[id] = si ? Math.max(1, q.ombre[id]) : 0; },
    },
    strega: {
      conosci: scena('incontro'),
      prova: (si, { progressi: q }, { valori: { numero } }) => { q.prove = si ? Math.max(numero, q.prove) : Math.min(numero - 1, q.prove); },
      tratti: (si, p, { valori: { numero } }) => { const { tratti } = p.progressi; for (const id of Quest.eroi(p)) { const suoi = R.trattiDi(id); if (si) metti(tratti, ...suoi.slice(0, numero)); else togli(tratti, suoi.slice(numero - 1)); } },
    },
    becchino: {
      indizi: (si, { scene }) => (si ? metti(scene, ...INDIZI) : togli(scene, INDIZI)),
      scava: scena('sepolti'), ombra: scena('battuto', 'ombra'), riposo: scena('riposo', 'pietra'),
    },
    ritorni: { riporta: (si, { progressi: q }) => { if (!si) { q.tornati = []; return; } metti(q.tornati, ...R.riportabili); almeno(q.completate, 'casa', R.riportabili.length); } },
    finali: { vedi: (si, { progressi: q }) => { if (!si) { q.finali = [q.finale || q.finali[0]].filter(Boolean); return; } metti(q.finali, ...D.finali); q.finale ??= D.finali[0]; q.finaleAperto = false; } },
  };
  const famiglia = id => id.split('.')[0], mossa = (id, x) => MOSSE[famiglia(id)]?.[x.id];
  // Si può toccare: c'è una mossa, e se è ancora da fare non aspetta un'altra zona
  // La sede di chi l'aveva prima di Ribalta non si toglie da qui: le aree mancano, e nessun passo la ridarebbe
  const libero = (id, x, p) => !!mossa(id, x) && !(x.fatto && ['sede', 'cantiere'].includes(x.id) && E.sedeDaPrima(p.progressi)) && (x.fatto || !x.chiuso) && !(id === 'cimitero' && x.id === 'parla' && R.stampedeArrivata(p.progressi));

  // Porta quei passi a fatti (si) o da fare, uno per uno: dopo ognuno si riguarda a che punto è, perché ne può spostare altri
  function porta(p, id, chiavi, si) {
    for (const chiave of chiavi) {
      const x = passiDi(p, id).find(y => y.chiave === chiave);
      if (x && (!si || !x.fatto) && libero(id, x, p)) mossa(id, x)(si, p, { ...x, zona: id.slice(5) });
    }
  }

  // --- Per la pagina -----------------------------------------------------
  // Da passare a E.cambia. passo: la sua chiave, o null per tutta la quest
  const fai = (id, passo, si) => (progressi, altro) => {
    const p = partita(progressi, altro), chiavi = passiDi(p, id).map(x => x.chiave), i = chiavi.indexOf(passo), tutti = passo === null, fila = FILA.includes(famiglia(id));
    if (!tutti && i < 0) return false;
    porta(p, id, tutti ? (si ? chiavi : chiavi.reverse()) : !fila ? [passo] : si ? chiavi.slice(0, i + 1) : chiavi.slice(i).reverse(), si);
  };
  // Tutte quelle già cominciate, nell'ordine del gioco: { id, gruppo, stato, nome, testo, passi: [{ chiave, testo, fatto, conta, chiuso, libero }], segue }. testi: { t, nomeEroe, nomeRegione, nomeCapo, cifra }. Anche i passi che nel gioco non si vedono ancora
  function elenco({ progressi, altro }, testi) {
    const p = partita(progressi, { ...altro }, testi), T = 'grafica.elencoQuest.', tutte = Quest.tutte(p), segue = Quest.seguita(p, tutte)?.id;
    return tutte.map(({ id, gruppo, stato, nome, testo }) => {
      const v = voce(id), valori = v.valori?.(p) || {};
      const chiuso = z => (!z ? '' : z === true || !R.regioneAperta(progressi, z) ? p.t(T + 'avanti') : p.t(T + 'finisci', { zona: p.nomeRegione(z) }));
      return { id, gruppo, stato, nome, testo, segue: id === segue, passi: passiDi(p, id).map(x => ({ chiave: x.chiave, testo: p.t(`${T}voci.${v.testi || id}.passi.${x.testo}`, { ...valori, ...x.valori }), fatto: x.fatto, conta: x.conta || null, chiuso: x.fatto ? '' : chiuso(x.chiuso), libero: libero(id, x, p) })) };
    });
  }
  // --- La lista rapida ---------------------------------------------------
  // Le quest che a quel punto si possono aver finito, ognuna tutta intera. Non le zone né il rapimento, che seguono la zona scelta, e la Stampede solo finché non è una zona a darla per vinta.
  // Prima quelle che portano qualcuno: chi arriva ha il suo gear, i suoi nodi e le sue tempre, che contano nelle altre
  const PRIMA = ['corriera', 'nuovaSede', 'stampede', 'gilda', 'ingaggi', 'mancante'], RAPIDE = [...PRIMA, ...Object.keys(Quest.VOCI).filter(id => id !== 'rapito' && !PRIMA.includes(id))];
  // Ciò che serve perché cominci, se a quel punto poteva già essere cominciata
  const COMINCIA = {
    nuovaSede: ({ progressi: q, scene }) => { if (R.gildaAperta(q)) metti(scene, 'ribalta'); },
    ...Object.fromEntries(['ingaggi', 'mancante'].map(id => [id, ({ progressi: q }) => { if (R.gildaAperta(q)) E.sede(q, true); }])),
    becchino: ({ progressi: q, scene }) => { if (E.vista(q, 'pista')) metti(scene, 'pista'); },
    finali: ({ progressi: q }) => { if (!q.finali.length && E.puntoDi({ progressi: q }) === null) q.finali = [D.finali[0]]; },
  };
  const OTTO = Object.values(DATI.ingaggi.capitoli).flatMap(c => c.chi || []);
  // Chi c'è grazie a lei, dopo averla finita
  const PORTA = { stampede: () => E.reclute.filter(x => D.personaggi[x].dopoStampede), gilda: () => R.primiGilda, ingaggi: () => OTTO, mancante: () => [CAPITANO] };
  const copia = x => JSON.parse(JSON.stringify(x)), completa = (p, id) => { const suoi = passiDi(p, id).filter(x => libero(id, x, p)); return suoi.length > 0 && suoi.every(x => x.fatto); };
  // Come fai, per la quest intera. Finendola arrivano anche le persone che porta, al livello di chi c'è già
  const segna = (id, si) => (progressi, altro) => {
    const p = partita(progressi, altro), { livelli } = progressi, cera = new Set([...progressi.reclute, ...(progressi.gilda || [])]);
    if (!si) return fai(id, id === 'mancante' ? 'chiedi' : null, false)(progressi, altro);     // i primi della gilda restano: sono dell'altra quest
    COMINCIA[id]?.(p);
    porta(p, id, passiDi(p, id).map(x => x.chiave), true);
    if (id === 'ingaggi') assumi(progressi, OTTO);
    for (const x of [...progressi.reclute, ...(progressi.gilda || [])]) if (!cera.has(x)) livelli[x] = Math.max(livelli[x] || 1, Math.min((R.dellaGilda(x) && R.gradoGilda(progressi)?.livello) || Infinity, ...E.protagonisti.map(y => livelli[y])));
  };
  // [{ id, nome, fatta, porta }], nell'ordine in cui vanno segnate. L'albero c'è sempre: nel gioco aspetta la prima essenza, ma i primi nodi sono già lì
  function rapide(stato, testi) {
    return RAPIDE.flatMap(id => {
      const p = partita(stato.progressi, { ...stato.altro }, testi), q = partita(copia(stato.progressi), copia(stato.altro), testi), v = voce(id);
      COMINCIA[id]?.(q);
      if (!(v.c(q) || id === 'albero') || (id === 'stampede' && stato.progressi.completate[D.stampede.chiude] > 0) || !passiDi(q, id).some(x => libero(id, x, q))) return [];
      return [{ id, nome: Quest.leggi(q, id, v).nome, fatta: v.c(p) && completa(p, id), porta: PORTA[id]?.() || [] }];
    });
  }
  // scelte: Map da id a finita o no. Restituisce lo stato con quelle quest così, o null
  function segnaRapide(stato, scelte) {
    if (!scelte.size) return stato;
    return E.cambia(stato, (p, altro) => { for (const id of RAPIDE) if (scelte.has(id)) segna(id, scelte.get(id))(p, altro); })?.stato ?? null;
  }
  // Quella scelta da chi gioca: un id, null se decide il gioco, false se nessuna
  const scelta = altro => Quest.letto(altro.quest).segue, segui = id => (p, altro) => { altro.quest = { ...Quest.letto(altro.quest), segue: id }; };
  const passi = ({ progressi, altro }, id) => { const p = partita(progressi, { ...altro }); return voce(id).c(p) ? passiDi(p, id).map(x => ({ ...x, libero: libero(id, x, p) })) : null; };
  return { elenco, passi, fai, rapide, segnaRapide, scelta, segui, MOSSE };
}
if (typeof module !== 'undefined') module.exports = creaQuest;
