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
// I sei della gilda che ci sono dall'inizio: una squadra intera, con un ruolo a testa. Gli altri arrivano finito il Giardino d'inverno
module.exports.seiGilda = DATI => Object.keys(DATI.gilda.personaggi).filter(id => !DATI.gilda.personaggi[id].dopo);
