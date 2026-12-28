// Legge DATI, TESTI e REGOLE da prototipo/index.html, senza la pagina
const fs = require('fs'), path = require('path');
const pagina = fs.readFileSync(path.join(__dirname, '../prototipo/index.html'), 'utf8');
const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map(m => m[1]).join('\n');
// difese: false toglie difesa e resistenza al fuoco ai nemici, per le prove che contano i danni di altro
module.exports = ({ difese = true } = {}) => {
  const gioco = new Function(script + '\nreturn { DATI, TESTI, traduci, creaRegole };')();
  if (!difese) for (const n of Object.values(gioco.DATI.nemici)) { delete n.difesa; delete n.resiste?.fuoco; }
  return gioco;
};
// Riporta i nemici di una run salvata a com'erano prima della versione 28, senza difesa e con più vita
module.exports.primaDelleDifese = (run, DATI) => {
  for (const n of run.nemici) {
    const resta = n.tipo === 'mirmillone' ? 1 : 1 - (DATI.nemici[n.tipo].difesa || 0);
    for (const k of ['pv', 'pvMax', 'scudo']) n[k] = Math.round(n[k] / resta);
    delete n.tenacia; delete n.ritardato;
  }
};
