// Legge DATI, TESTI e REGOLE da prototipo/index.html, senza la pagina
const fs = require('fs'), path = require('path');
const pagina = fs.readFileSync(path.join(__dirname, '../prototipo/index.html'), 'utf8');
const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map(m => m[1]).join('\n');
// Gli animali restano fuori dai gruppi, così ogni prova sa quali nemici incontra. animali: true li fa entrare come nel gioco
// difese: false toglie difesa e resistenza al fuoco ai nemici, per le prove che contano i danni di altro
module.exports = ({ difese = true, animali = false } = {}) => {
  const gioco = new Function(script + '\nreturn { DATI, TESTI, traduci, creaRegole };')();
  if (!difese) for (const n of Object.values(gioco.DATI.nemici)) { delete n.difesa; delete n.resiste?.fuoco; }
  if (!animali) gioco.DATI.animali.probabilita = 0;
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
