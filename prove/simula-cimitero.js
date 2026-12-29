// Bilanciamento del cimitero: node prove/simula-cimitero.js [sfide per caso, predefinito 300] [solo queste ombre, separate da virgole] [solo questi giocatori]
// "strega" è la sua prova, i due boss insieme: la incontra solo chi è nell'Osservatorio, e la prima difficoltà deve cadere circa 6 volte su 10 con il giocatore medio.
// Per ogni ombra: quante sfide si vincono e quanti round durano, con squadre e potenziamenti diversi, dall'arrivo nell'Arena a tutto comprato.
// Le ombre si adeguano alla squadra: le percentuali di una riga devono restare vicine. Ultime colonne: essenza ogni 100 round, contando le sconfitte,
// dalla seconda vittoria in poi; sotto, quella di una run nella torre.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, SEGUE, creaRegole, gioca, para, conCompagni, CASI, GIOCATORI } = require('./simula');
const REGIONI = Object.keys(DATI.regioni), seme = () => Math.floor(Math.random() * 2 ** 31);
// Regione in cui si è, potenziamenti, squadra
const TAPPE = [['arena', 'arrivo', 'C+R'], ['arena', 'metà', 'C+B'], ['arena', 'tutto', 'R+B'], ['castello', 'metà', 'C+L'], ['castello', 'tutto', 'C+R'], ['osservatorio', 'arrivo', 'C+R'],
               ['osservatorio', 'metà', 'C+B'], ['osservatorio', 'tutto', 'C+R'], ['osservatorio', 'tutto', 'C+L'], ['osservatorio', 'tutto', 'C+E'], ['osservatorio', 'tutto', 'R+E'],
               ['osservatorio', 'arrivo', 'C+R+L'], ['osservatorio', 'metà', 'C+R+B'], ['osservatorio', 'tutto', 'C+L+B'], ['osservatorio', 'tutto', 'R+L+B'], ['osservatorio', 'tutto', 'C+R+E'],
               ['osservatorio', 'tutto + 1 tratto', 'C+R+L'], ['osservatorio', 'tutto + tratti', 'C+R+L'], ['osservatorio', 'tutto + tratti', 'R+L+B'], ['osservatorio', 'tutto + tratti', 'C+R+E'],
               ['teatro', 'metà', 'C+R+L'], ['teatro', 'tutto', 'C+L+B'], ['teatro', 'tutto', 'R+L+E'], ['teatro', 'tutto', 'C+B+E'], ['teatro', 'tutto', 'C+R+L'],
               ['teatro', 'metà + 1 tratto', 'C+R+E'], ['teatro', 'tutto + tratti', 'C+R+E'], ['teatro', 'tutto + tratti', 'R+L+B'], ['teatro', 'tutto + tratti', 'C+L+B'],
               ['tribunale', 'metà', 'C+R+L'], ['tribunale', 'tutto', 'C+L+B'], ['tribunale', 'tutto', 'R+L+E'], ['tribunale', 'tutto', 'C+R+E'], ['tribunale', 'tutto + tratti', 'C+R+E'], ['tribunale', 'tutto + tratti', 'R+L+B'], ['tribunale', 'tutto + tratti', 'C+L+B'],
               ['giardino', 'metà', 'C+R+L+B'], ['giardino', 'tutto', 'C+R+L+B'], ['giardino', 'tutto', 'C+R+L+E'], ['giardino', 'tutto', 'R+L+B+E'], ['giardino', 'tutto + 2 tratti', 'C+R+L+E'], ['giardino', 'tutto + tratti', 'C+R+L+B'], ['giardino', 'tutto + tratti', 'C+R+B+E'],
               ['pozzo', 'metà', 'C+R+L+B'], ['pozzo', 'tutto', 'C+R+L+B'], ['pozzo', 'tutto', 'C+R+L+E'], ['pozzo', 'tutto', 'R+L+B+E'], ['pozzo', 'tutto + 2 tratti', 'C+R+L+E'], ['pozzo', 'tutto + tratti', 'C+R+L+B'], ['pozzo', 'tutto + tratti', 'C+R+B+E']];

function party(R, [regione, caso, squadra], finita = false) {
  const p = conCompagni(CASI(R, regione)[caso], squadra), fino = REGIONI.indexOf(regione) + finita;
  REGIONI.forEach((id, i) => { p.completate[id] = i < fino ? 1 : 0; });
  return p;
}
function sfida(R, p, tipo, nome) {
  for (const id of Object.keys(p.ombre)) { p.vinti[id] = 1; p.ombre[id] = 1; }
  const s = R.iniziaOmbra(p, seme(), tipo), g = GIOCATORI[nome];
  let turni = 0;                       // quanti turni hanno avuto i nemici
  for (let i = 0; i < 20000; i++) {
    if (s.fase === 'uscita' || s.fase === 'sconfitta') return { vinta: s.fase === 'uscita', round: R.roundTotali(s), turni };
    if (s.fase === 'parata') { R.risolviParata(s, para(R, s, nome)); continue; }
    const u = g.ulti(R, s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { turni += R.avanza(s).filter(e => e.tipo === 'turno' && !s.eroi.some(x => x.id === e.id)).length; continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
    const m = g.mossa(R, s);
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
  }
  throw new Error('sfida infinita');
}
// Una squadra incontra solo le ombre delle regioni finite; quelle dall'Osservatorio in poi, mentre ci si è, le vede solo chi ha tutto
const incontra = (R, tipo, [regione, caso]) => (tipo === R.PROVA ? regione === 'osservatorio' : REGIONI.indexOf(R.postoCapo(tipo).regione) < REGIONI.indexOf(regione) + (['osservatorio', 'teatro', 'tribunale', 'giardino', 'pozzo'].includes(regione) && caso.startsWith('tutto')));
function misura({ tipo, nome, tappa, n }) {
  const R = creaRegole(DATI), p = party(R, tappa, tappa[1].startsWith('tutto')), esiti = Array.from({ length: n }, () => sfida(R, p, tipo, nome));
  const vinte = esiti.filter(e => e.vinta).length / n, round = esiti.reduce((t, e) => t + e.round, 0) / n, turni = esiti.reduce((t, e) => t + e.turni, 0) / n;
  return { vinte, round, turni, essenza: vinte * R.premioOmbra(p, tipo) / round * 100 };
}
function torre({ nome, tappa, n }) {
  const R = creaRegole(DATI), p = party(R, tappa);
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  let essenza = 0, round = 0;
  for (let i = 0; i < n; i++) { const s = gioca(R, R.iniziaRun(JSON.parse(JSON.stringify(p)), seme(), false, tappa[0]), nome); essenza += R.totaleGuadagni(s).essenza; round += R.roundTotali(s); }
  return { essenza: essenza / round * 100 };
}

module.exports = { TAPPE, party, sfida, incontra };
if (!isMainThread && workerData?.cimitero) parentPort.on('message', l => parentPort.postMessage(l.tipo ? misura(l) : torre(l)));
else if (require.main === module) {
  const n = Number(process.argv[2]) || 300, R = creaRegole(DATI), ombre = process.argv[3] && process.argv[3] !== 'tutte' ? process.argv[3].split(',') : [...R.tombe, R.PROVA], giocatori = process.argv[4]?.split(',') || ['medio', 'attento', 'auto'], lavori = [];
  for (const nome of giocatori) {
    for (const tipo of ombre) TAPPE.forEach((tappa, i) => { if (incontra(R, tipo, tappa)) lavori.push({ tipo, nome, tappa, i, n }); });
    // La torre di una regione a due squadre si misura con simula-giardino.js
    TAPPE.forEach((tappa, i) => !DATI.regioni[tappa[0]].stagioni && lavori.push({ nome, tappa, i, n: Math.ceil(n / 5) }));
  }
  const pc = e => (e ? Math.round(e.vinte * 100) + '%' : '-').padStart(6);
  let prossimo = 0, finiti = 0;
  const scrivi = () => {
    console.log(' '.repeat(22) + TAPPE.map(t => t[0].slice(0, 3) + ' ' + t[1].slice(0, 3)).map(x => x.padStart(8)).join('') + '\n' + ' '.repeat(22) + TAPPE.map(t => t[2].padStart(8)).join(''));
    for (const nome of giocatori) for (const tipo of [...ombre, undefined]) {
      const riga = TAPPE.map((_, i) => lavori.find(l => l.nome === nome && l.tipo === tipo && l.i === i)?.esito);
      const media = f => { const x = riga.filter(Boolean).map(f); return x.reduce((a, b) => a + b, 0) / x.length; };
      console.log((tipo || 'torre').padEnd(13) + nome.padEnd(9) + riga.map(e => (tipo ? pc(e) : (e ? String(Math.round(e.essenza)) : '-').padStart(6)) + '  ').join('') + (tipo ? ` media ${Math.round(media(e => e.vinte) * 100)}%  round ${media(e => e.round).toFixed(1)}` : '') + (tipo ? `  turni nemici ogni 10 round ${(media(e => e.turni) / media(e => e.round) * 10).toFixed(1)}` : '') + `  essenza ogni 100 round ${media(e => e.essenza).toFixed(0)}`);
    }
  };
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { cimitero: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(mio = lavori[prossimo++]) : w.terminate());
    w.on('message', esito => { mio.esito = esito; if (++finiti === lavori.length) scrivi(); dai(); });
    dai();
  }
}
