// Per le simulazioni: che substat vuole ognuno. maxa(R, p): cinque di quelle, al valore alto, su ogni pezzo che si ha, se i nani ci sono già
// Le simulazioni la chiamano con SUBSTAT=alte davanti al comando
const VOGLIE = { healer: ['ricarica', 'cure', 'vita', 'velocita', 'difesa'], tank: ['vita', 'ricarica', 'velocita', 'difesa', 'cureRicevute'], altri: ['critico', 'critDanno', 'attacco', 'velocita', 'danniSkill'] };
// Chi scala su vita o difesa vuole quella al posto dell'attacco
const vuole = ({ ruolo, scala }) => (ruolo === 'tank' && scala === 'difesa' ? ['difesa', 'vita', 'ricarica', 'velocita', 'cureRicevute'] : VOGLIE[ruolo] || VOGLIE.altri.map(k => (k === 'attacco' && scala) || k));
function maxa(R, p) {
  p.substat = {};
  if (R.substatAperte(p)) for (const g of Object.keys(R.dati.gear).filter(g => p.gear[g] > 0)) p.substat[g] = vuole(R.dati.personaggi[R.dati.gear[g].per]).map(k => [k, 2]);
  return p;
}
const seServe = (R, p) => (process.env.SUBSTAT === 'alte' ? maxa(R, p) : p);
module.exports = { vuole, maxa, seServe };
