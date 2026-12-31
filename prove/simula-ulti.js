// Bilanciamento delle ulti a scelta: node prove/simula-ulti.js [run per riga, predefinito 100] [solo questi, separati da virgole: coppia o i nomi dei personaggi] [regione, predefinita tribunale] [giocatori, predefiniti medio,auto]
// Ogni ulti di ogni personaggio con la stessa squadra e lo stesso gear, una riga per una: la prima è quella che ha da subito. Per la storia chi ha comprato tutto, per la gilda chi non ha skill tree.
// Per ogni riga: guardiano e boss battuti (vinti / iniziati), round contro il boss.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole, misura, conCompagni, CASI } = require('./simula'), gilda = require('./simula-gilda');
// Con chi si misura ognuno: due squadre dove la sua ulti serve a cose diverse
const CON = { coppia: ['C+R+L', 'C+B+E'], chierica: ['C+R+L', 'C+B+E'], pietra: ['C+R+L', 'R+B+E'], gladiatrice: ['C+R+L', 'L+B+E'], fuochista: ['C+R+B', 'L+B+E'], assassino: ['C+R+E', 'L+B+E'] };
const pc = x => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '-').padStart(5);

function riga({ chi, ulti, squadra, nome, quante, regione }) {
  let esito;
  if (squadra) {
    const R = creaRegole(DATI), casi = CASI(R, regione), p = casi['tutto + 1 tratto'] || casi.tutto;
    Object.assign(p, chi === 'coppia' ? { ulti } : { proprie: { [chi]: ulti } });
    const { piani, round } = misura(R, conCompagni(p, squadra), nome, quante, regione);
    esito = [piani[4], piani[9], round.re[0] / round.re[1]];
  } else {
    const t = { guardiano: [0, 0], boss: [0, 0], round: 0 };
    for (let i = 0; i < quante; i++) { const x = gilda.gioca(regione, require('./carica').seiGilda(DATI), nome === 'auto' ? 0 : 0.5, [], { [chi]: ulti }); for (const k of ['guardiano', 'boss']) x[k].forEach((v, j) => { t[k][j] += v; }); t.round += x.round; }
    esito = [t.guardiano[0] / t.guardiano[1], t.boss[0] / t.boss[1], t.round / t.boss[0]];
  }
  return `${chi.padEnd(13)}${ulti.padEnd(17)}${(squadra || 'gilda').padEnd(7)}${nome.padEnd(7)}guardiano ${pc(esito[0])}  boss ${pc(esito[1])}  round ${Number.isFinite(esito[2]) ? esito[2].toFixed(1) : '-'}`;
}

if (!isMainThread && workerData?.ulti) parentPort.on('message', l => parentPort.postMessage(riga(l)));
else if (require.main === module) {
  const [quante = 100, solo, regione = 'tribunale', nomi = 'medio,auto'] = process.argv.slice(2), R = creaRegole(DATI), lavori = [];
  const tutti = ['coppia', ...Object.keys(R.dati.personaggi).filter(id => R.ultiDi(id))];
  for (const chi of solo ? solo.split(',') : tutti) for (const squadra of CON[chi] || [null]) for (const nome of nomi.split(','))
    for (const ulti of chi === 'coppia' ? Object.keys(DATI.ulti).filter(id => !DATI.ulti[id].di && !DATI.ulti[id].torna) : R.ultiPer(chi)) lavori.push({ chi, ulti, squadra, nome, quante: Number(quante), regione });
  // Un lavoro alla volta per processore; le righe escono comunque in ordine
  const esiti = [];
  let prossimo = 0, stampate = 0;
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { ulti: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(lavori[mio = prossimo++]) : w.terminate());
    w.on('message', testo => { esiti[mio] = testo; while (esiti[stampate] !== undefined) console.log(esiti[stampate++]); dai(); });
    dai();
  }
}
