// Per le simulazioni: che substat vuole ognuno, e come si porta al massimo tutto il gear che si ha. maxa(R, p): le substat volute al grado più alto in ogni slot aperto, i loro upgrade e i refine che può permettersi chi ha comprato tutto fin lì.
// Le simulazioni la chiamano con SUBSTAT=alte davanti al comando
const VOGLIE = { healer: ['ricarica', 'cure', 'vita', 'velocita', 'difesa'], tank: ['vita', 'ricarica', 'velocita', 'difesa', 'cureRicevute'], altri: ['critico', 'critDanno', 'attacco', 'velocita', 'danniSkill'] };
// Chi scala su vita o difesa vuole quella al posto dell'attacco
const vuole = ({ ruolo, scala }) => (ruolo === 'tank' && scala === 'difesa' ? ['difesa', 'vita', 'ricarica', 'velocita', 'cureRicevute'] : VOGLIE[ruolo] || VOGLIE.altri.map(k => (k === 'attacco' && scala) || k));
// Quanti refine ha chi compra tutto quello che si è aperto: quelli che costano al massimo quanto l'ultima tappa del pezzo
const refineAllaPari = (D, g, livello) => { const { livelli } = D.gear[g], t = livelli[livello - 1].tappa, costo = livelli.filter(l => l.tappa === t).reduce((s, l) => s + (l.prezzo || 0), 0); return D.crescitaGear.refine.prezzi.filter(x => x <= costo).length; };
function maxa(R, p) {
  const D = R.dati; p.substat ||= {}; p.refine ||= {};
  for (const g of Object.keys(D.gear).filter(g => p.gear[g] > 0)) {
    p.substat[g] = { righe: vuole(D.personaggi[D.gear[g].per]).map((k, i) => (R.substatAperte(p) && p.gear[g] >= D.substat.slot[i] ? [k, D.substat.gradi.length - 1] : [null, 0])), rune: 0 };
    for (let i = 0; i < R.upgradeA(p.gear[g]); i++) R.potenziaSubstat(p, g, Math.floor(Math.random() * 2 ** 31));
    p.refine[g] = refineAllaPari(D, g, p.gear[g]);
  }
  return p;
}
const seServe = (R, p) => (process.env.SUBSTAT === 'alte' ? maxa(R, p) : p);
module.exports = { vuole, refineAllaPari, maxa, seServe };
