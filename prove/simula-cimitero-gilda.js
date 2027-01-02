// Le ombre del cimitero contro la squadra della gilda: node prove/simula-cimitero-gilda.js [sfide per caso, predefinito 100] [solo queste ombre, separate da virgole]
// Il giocatore è quello attento: segue Auto e una volta su quattro sbaglia. Obiettivi: guardiani circa 97% in 5 round, boss circa 60%, come per la squadra della storia.
// Ogni colonna è una tappa: regione appena finita, parte dello skill tree comprata, quanti della gilda. Con tutto lo skill tree ci sono anche tutte le ulti condivise e i loro nodi, se no solo le ulti delle zone prima. In ogni casella: vinte e round.
// Con LIBERATO=dopo davanti: finito il Pozzo con tutto comprato, solo squadre da quattro, come si va dopo la liberazione; con LIBERATO=prima in sei, per confronto. Vedi prove/carica.js
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { gildaCresciuta } = require('./carica'), { compraSala } = require('./simula-sala'), { LIBERATO, liberati } = require('./carica'), { DATI, creaRegole } = require('./carica')({ animali: true });
const REGIONI = Object.keys(DATI.regioni), SEI = require('./carica').seiGilda(DATI), seme = () => Math.floor(Math.random() * 2 ** 31), scegli = l => l[Math.floor(Math.random() * l.length)];
const QUATTRO = [['juan', 'vera', 'selva', 'marina'], ['juan', 'tullio', 'selva', 'nerina'], ['juan', 'vera', 'nerina', 'marina'], ['vera', 'tullio', 'selva', 'marina']];   // con chi: gli altri numeri dicono solo quanti
const TAPPE = LIBERATO === 'prima' ? [['pozzo', 0.5, 6], ['pozzo', 1, 6]] : LIBERATO ? [['pozzo', 0.5, QUATTRO[0]], ...QUATTRO.map(l => ['pozzo', 1, l])] : [['tribunale', 0, 6], ['tribunale', 0.5, 6], ['tribunale', 1, 6], ['giardino', 1, 6], ['pozzo', 1, 6], ['tribunale', 0, 5], ['tribunale', 1, 5], ['tribunale', 1, 4], ['tribunale', 0, 3], ['tribunale', 1, 2], ['pozzo', 1, 5]], SBAGLIA = 0.25;

function progressi(R, [regione, nodi, quanti]) {
  const p = R.nuoviProgressi(), fatte = REGIONI.slice(0, REGIONI.indexOf(regione) + 1);
  for (const id of fatte) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  Object.assign(p, { oro: 1e7, quest: 3 });
  const livello = Math.max(...fatte.map(id => DATI.regioni[id].livelloMassimo || 1));
  for (const id of ['lui', 'lei']) p.livelli[id] = livello;
  require('./carica').sede(R, p);
  for (const id of SEI) R.arruola(p, id);
  if (process.env.APPENA !== '1') gildaCresciuta(R, p);     // al passo di John e Jane. APPENA=1: come sono appena assunti
  const elenco = SEI.map(id => Object.keys(DATI.gilda.nodi).filter(n => DATI.gilda.nodi[n].ramo === id));
  p.nodi = elenco.flatMap(l => l.slice(0, Math.round(l.length * nodi)));
  compraSala(R, p, nodi === 1 ? 'tutto' : 'metà');
  liberati(p);
  return { p, ids: Array.isArray(quanti) ? quanti : quanti === 6 ? SEI : Array.from({ length: quanti }, (_, i) => ['vera', 'selva', 'tullio', 'marina', 'nerina'][i]) };
}
function mossa(R, s) {
  if (Math.random() >= SBAGLIA) return R.sceltaAutomatica(s);
  const skill = scegli(DATI.gilda.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)));
  return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
}
function sfida(R, p, tipo, ids) {
  const s = R.iniziaOmbra(p, seme(), tipo, ids);
  for (let i = 0; i < 3000; i++) {
    if (!R.inCorso(s)) return { vinta: s.fase === 'uscita', round: R.roundTotali(s) };
    if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
    const u = R.ultiAutomatica(s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s)); continue; }
    const m = mossa(R, s);
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
  }
  return { vinta: false, round: R.roundTotali(s) };   // in pochi, contro chi si cura, può non finire: conta come persa
}
function misura({ tipo, tappa, n, ombra }) {   // ombra: numeri da provare al posto di quelli del gioco
  if (ombra) Object.assign(DATI.cimitero.ombre[tipo], ombra);
  const R = creaRegole(DATI), { p, ids } = progressi(R, tappa), esiti = Array.from({ length: n }, () => sfida(R, p, tipo, ids));
  return { vinte: esiti.filter(e => e.vinta).length / n, round: esiti.reduce((t, e) => t + e.round, 0) / n };
}
module.exports = { TAPPE, misura };
if (!isMainThread && workerData?.gilda) parentPort.on('message', l => parentPort.postMessage(misura(l)));
else if (isMainThread && require.main === module) {
  const n = Number(process.argv[2]) || 100, ombre = process.argv[3]?.split(',') || Object.keys(DATI.cimitero.ombre), lavori = ombre.flatMap(tipo => TAPPE.map(tappa => ({ tipo, tappa, n })));
  let prossimo = 0, finiti = 0;
  const scrivi = () => {
    console.log(' '.repeat(16) + TAPPE.map(([r, nodi, q]) => `${r.slice(0, 3)} ${nodi * 100}% ${Array.isArray(q) ? q.map(x => x[0]).join('') : q}`.padStart(12)).join(''));
    for (const tipo of ombre) console.log(tipo.padEnd(16) + lavori.filter(l => l.tipo === tipo).map(({ esito: e }) => `${Math.round(e.vinte * 100)}% ${e.round.toFixed(1)}`.padStart(12)).join(''));
  };
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { gilda: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(mio = lavori[prossimo++]) : w.terminate());
    w.on('message', esito => { mio.esito = esito; if (++finiti === lavori.length) scrivi(); dai(); });
    dai();
  }
}
