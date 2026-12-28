// Guardiani e boss della torre contro squadre sempre più forti: node prove/simula-capi.js [run per caso, predefinito 100] [regioni, separate da virgole, predefinite tutte] [giocatori, predefinito medio] [solo questi casi]
// Per ogni regione: quante volte cadono il guardiano (g) e il boss (b), e in quanti round, per chi ci arriva la prima volta e per chi ci torna con quello che si prende nelle regioni dopo.
// I capi in "misuraCapi" si misurano sulla squadra: più si scende nella tabella, meno la percentuale deve salire.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole, misura, conCompagni, CASI } = require('./simula');
const REGIONI = Object.keys(DATI.regioni);
// Fin dove si è arrivati, potenziamenti, squadre
const TAPPE = [['cripta', 'metà', ['due']], ['cripta', 'tutto', ['due']], ['fucina', 'metà', ['tre']], ['fucina', 'tutto', ['tre']], ['arena', 'metà', ['C+R', 'C+B']], ['arena', 'tutto', ['C+R', 'C+B']],
               ['castello', 'metà', ['C+R', 'C+L', 'R+L']], ['castello', 'tutto', ['C+R', 'C+L', 'R+L']], ['osservatorio', 'metà', ['C+R+L', 'C+R+B', 'C+L+B', 'R+L+B']],
               ['osservatorio', 'tutto + 1 tratto', ['C+R+L', 'C+R+B', 'C+L+B', 'R+L+B']], ['teatro', 'tutto + 1 tratto', ['C+R+L', 'C+R+B', 'C+L+B', 'R+L+B', 'C+R+E']]];

if (!isMainThread && workerData?.capi) parentPort.on('message', ({ regione, qui, caso, squadra, nome, n }) => {
  const R = creaRegole(DATI), { piani, round } = misura(R, conCompagni(CASI(R, qui)[caso], squadra), nome, n, regione);
  parentPort.postMessage({ g: piani[4], b: piani[9], round: [round.guardiano, round.re].map(([somma, quanti]) => somma / quanti) });
});
else if (require.main === module) {
  const n = Number(process.argv[2]) || 100, regioni = process.argv[3] && process.argv[3] !== 'tutte' ? process.argv[3].split(',') : REGIONI, giocatori = process.argv[4]?.split(',') || ['medio'], casi = process.argv[5]?.split(',');
  const lavori = regioni.flatMap(regione => TAPPE.filter(([qui, caso]) => REGIONI.indexOf(qui) >= REGIONI.indexOf(regione) && (!casi || casi.includes(caso)))
    .flatMap(([qui, caso, squadre]) => giocatori.flatMap(nome => squadre.map(squadra => ({ regione, qui, caso, squadra, nome, n })))));
  const pc = x => (Number.isNaN(x) ? '-' : Math.round(x * 100) + '%').padStart(5), media = l => l.reduce((a, b) => a + b, 0) / l.length;
  let prossimo = 0, finiti = 0;
  const scrivi = () => {
    for (const regione of regioni) for (const nome of giocatori) {
      console.log(`\n${regione}, ${nome}`);
      for (const [qui, caso] of TAPPE) {
        const suoi = lavori.filter(l => l.regione === regione && l.nome === nome && l.qui === qui && l.caso === caso);
        if (suoi.length) console.log(`${qui} ${caso}`.padEnd(32) + `g${pc(media(suoi.map(l => l.esito.g)))} b${pc(media(suoi.map(l => l.esito.b)))}  round ${[0, 1].map(i => media(suoi.map(l => l.esito.round[i])).toFixed(0)).join('/')}`.padEnd(30) + suoi.map(l => `${l.squadra} ${Math.round(l.esito.g * 100)}/${Math.round(l.esito.b * 100)}`).join('  '));
      }
    }
  };
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { capi: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(mio = lavori[prossimo++]) : w.terminate());
    w.on('message', esito => { mio.esito = esito; if (++finiti === lavori.length) scrivi(); dai(); });
    dai();
  }
}
