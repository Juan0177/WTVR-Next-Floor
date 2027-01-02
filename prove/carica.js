// Legge DATI, TESTI e REGOLE da prototipo/index.html, senza la pagina
const fs = require('fs'), path = require('path');
const pagina = fs.readFileSync(path.join(__dirname, '../prototipo/index.html'), 'utf8');
const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map(m => m[1]).join('\n');
// Gli animali restano fuori dai gruppi, così ogni prova sa quali nemici incontra. animali: true li fa entrare come nel gioco
// difese: false toglie difesa e resistenza al fuoco ai nemici, per le prove che contano i danni di altro
// torre: false toglie il rinforzo a piani e regioni, per le prove che contano quante volte succede una cosa: quanto dura uno scontro non dipende da come è tarata la torre
module.exports = ({ difese = true, animali = false, torre = true } = {}) => {
  const gioco = new Function(script + '\nreturn { DATI, TESTI, traduci, creaRegole };')();
  if (!difese) for (const n of Object.values(gioco.DATI.nemici)) { delete n.difesa; delete n.resiste?.fuoco; }
  if (!animali) gioco.DATI.animali.probabilita = 0;
  if (!torre) for (const r of Object.values(gioco.DATI.regioni)) for (const x of [r, ...r.piani]) delete x.torre;
  return gioco;
};
// Quanto toglie davvero un colpo nemico, [vita, scudo], da confrontare con quanto era previsto: se un compagno lo segue ci sono dentro tutti e due i colpi. dopo: gli eventi dal colpo in poi
module.exports.tolto = (dopo, id, previsto) => {
  const colpi = dopo.filter(e => e.tipo === 'danno' && e.id === id).slice(0, previsto.segue && previsto.bersaglio === id ? 2 : 1);
  return ['valore', 'assorbito'].map(k => colpi.reduce((t, e) => t + e[k], 0));
};
// Riporta i nemici di una run salvata a com'erano prima della versione 28, senza difesa e con più vita
module.exports.primaDelleDifese = (run, DATI) => {
  for (const n of run.nemici) {
    const resta = (1 - (DATI.nemici[n.tipo].difesa || 0)) / (n.tipo === 'mirmillone' ? 0.5 : 1);
    for (const k of ['pv', 'pvMax', 'scudo']) n[k] = Math.round(n[k] / resta);
    delete n.tenacia;
  }
};
// Chi della gilda arriva parte da zero: qui lo si porta al passo di John e Jane, con il gear migliore in negozio e la tempra al massimo. Con ids mette in gilda anche chi non è stato assunto
module.exports.gildaCresciuta = (R, p, ids = p.gilda) => {
  const D = R.dati, livello = Math.min(p.livelli.lui, p.livelli.lei);
  p.gilda = [...ids];
  for (const id of ids) {
    p.livelli[id] = livello; p.esperienza[id] = 0;
    p.tempra[id] = p.completate[D.forgia.dopo] > 0 ? D.forgia.livelli.length : 0;
    for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello);
    const suoi = Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].iniziale);
    for (const g of suoi) p.gear[g] = R.livelloMassimo(p, g);
    p.equip[id] ??= Object.fromEntries(suoi.map(g => [D.gear[g].slot, g]));
  }
  return p;
};
// Le ulti condivise si comprano nella sala d'armi, e di base non c'è che Fuoco incrociato: qui ci sono tutte
module.exports.tutteLeUlti = (R, p) => Object.assign(p, { ultiComprate: [...R.ultiInVendita] });
// Quelle in due che restano a chi arriva da un salvataggio di prima della sala d'armi: si aprivano da sole, finendo la loro zona o con la gilda
module.exports.ultiDiPrima = (R, p) => R.ultiInDue.filter(id => !R.dati.personaggi[R.dati.ulti[id].di].dopo && (R.dati.ulti[id].dopo ? p.completate[R.dati.ulti[id].dopo] > 0 : !!p.gilda));
// Nei simulatori, con la variabile LIBERATO davanti al comando, chi gioca ha già finito il Mezzanino: chi era stato rapito è tornato, si va in cinque e in quattro, e John e Jane hanno un turno in due.
// LIBERATO=lui o lei: chi fa da guida. LIBERATO=dopo: una volta l'uno e una volta l'altra. LIBERATO=prima: gli stessi progressi, ma con i posti e i turni di prima: è il confronto
module.exports.LIBERATO = process.env.LIBERATO || '';
module.exports.liberati = (p, come = process.env.LIBERATO) => {
  if (!come) return p;
  if (!['prima', 'dopo', 'lui', 'lei'].includes(come)) throw new Error('LIBERATO: prima, dopo, lui o lei');
  p.stampede.vinte ||= 1;
  if (come === 'prima') return p;
  p.completate.mezzanino ||= 1;
  p.guida = come === 'dopo' ? (Math.random() < 0.5 ? 'lui' : 'lei') : come;
  p.liberato = p.guida === 'lui' ? 'lei' : 'lui';
  return p;
};
// I sei della gilda che ci sono dall'inizio: una squadra intera, con un ruolo a testa. Gli altri arrivano finito il Giardino d'inverno
module.exports.seiGilda = DATI => Object.keys(DATI.gilda.personaggi).filter(id => !DATI.gilda.personaggi[id].dopo);
// La sede nel borgo viene dopo Ribalta: qui le sue tre aree sono finite e si costruisce. Chi prova altro non deve passare di lì
module.exports.sede = (R, p) => { for (const id of Object.keys(R.dati.regioni)) if (R.rovescia(id)) p.completate[id] ||= 1; return R.costruisciGilda(p); };
// Per le prove dei salvataggi di prima della 68: li legge com'erano, anche di chi era andato oltre la gilda. Nel gioco chi è oltre torna indietro, e lo prova ribalta-regole.js
module.exports.comEra = R => { const leggi = R.leggiSalvataggio; R.leggiSalvataggio = testo => leggi(testo, { intero: true }); };
