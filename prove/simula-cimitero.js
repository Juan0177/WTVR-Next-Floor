// Bilanciamento del cimitero: node prove/simula-cimitero.js [sfide per caso, predefinito 300] [solo queste ombre, separate da virgole] [solo questi giocatori] [volte, predefinito 1]
// "strega" è la sua prova, i due boss insieme: la incontra solo chi è nell'Osservatorio, e la prima difficoltà deve cadere circa 6 volte su 10 con il giocatore medio.
// "becchino" è la sua ombra, che si affronta vinta la prima Stampede: bravo rispetta la sua regola, ignoraRegistro no.
// Per ogni ombra: quante sfide si vincono e quanti round durano, con squadre e potenziamenti diversi, dall'arrivo nell'Arena a tutto comprato.
// Le ombre si adeguano alla squadra: le percentuali di una riga devono restare vicine. Ultime colonne: essenza ogni 100 round, contando le sconfitte,
// dalla seconda vittoria in poi; sotto, quella di una run nella torre.
// volte: quante volte insieme si affronta ogni ombra, anche più numeri separati da virgole: "node prove/simula-cimitero.js 30 tutte attento 1,2,3" fa una riga per ognuno.
// In fondo, per ogni numero, la media dei guardiani e quella dei boss: l'essenza ogni 100 round deve restare vicina a quella di una volta sola. La strega si affronta sempre una volta.
// Con LIBERATO=dopo davanti si gioca dopo la liberazione: finito il Pozzo, John e Jane con un turno in due e tre compagni; LIBERATO=prima è la stessa cosa in sei e con un turno a testa. Della strega c'è l'ultima difficoltà. Vedi prove/carica.js
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, SEGUE, creaRegole, gioca, para, conCompagni, CASI, haTutto, GIOCATORI } = require('./simula'), { compraSala } = require('./simula-sala'), { LIBERATO, liberati } = require('./carica');
const REGIONI = Object.keys(DATI.regioni), seme = () => Math.floor(Math.random() * 2 ** 31);
// Regione in cui si è, potenziamenti, squadra
const TAPPE = LIBERATO === 'prima' ? [['tutto', 'C+R+L+B'], ['tutto', 'C+R+L+E'], ['tutto', 'R+L+B+E'], ['tutto + 2 tratti', 'C+R+L+E'], ['tutto + 2 tratti', 'C+L+B+E'], ['tutto + tratti', 'C+R+L+B'], ['tutto + tratti', 'C+R+B+E']].map(x => ['pozzo', ...x])
  : LIBERATO ? [['tutto', 'C+R+L'], ['tutto', 'C+L+B'], ['tutto', 'R+L+E'], ['tutto + 2 tratti', 'C+R+E'], ['tutto + 2 tratti', 'C+L+B'], ['tutto + tratti', 'C+R+E'], ['tutto + tratti', 'R+L+B']].map(x => ['pozzo', ...x])
  : [['arena', 'arrivo', 'C+R'], ['arena', 'metà', 'C+B'], ['arena', 'tutto', 'R+B'], ['castello', 'metà', 'C+L'], ['castello', 'tutto', 'C+R'], ['osservatorio', 'arrivo', 'C+R'],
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
  p.stampede.vinte = +(fino >= REGIONI.indexOf('pozzo'));
  if (LIBERATO) p.prove = 2;
  compraSala(R, liberati(p), haTutto(caso) ? 'tutto' : 'metà');
  return haTutto(caso) ? require('./maxati').seServe(R, p) : p;   // SUBSTAT=alte: chi ha tutto ha anche le substat al massimo
}
function sfida(R, p, tipo, nome, volte = 1) {
  for (const id of Object.keys(p.ombre)) { p.vinti[id] = 1; p.ombre[id] = 1; }
  const inizio = seme(), s = R.iniziaOmbra(p, inizio, tipo, null, volte), g = GIOCATORI[nome];
  const dove = () => `${tipo} x${volte}, ${s.eroi.map(e => e.id).join('+')}, seme ${inizio}, ${nome}`;
  let turni = 0;                       // quanti turni hanno avuto i nemici
  for (let i = 0; i < 20000 * volte; i++) {
    if (s.fase === 'uscita' || s.fase === 'sconfitta') return { vinta: s.fase === 'uscita', round: R.roundTotali(s), turni };
    if (s.fase === 'parata') { R.risolviParata(s, para(R, s, nome)); continue; }
    const u = g.ulti(R, s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { turni += R.avanza(s).filter(e => e.tipo === 'turno' && !s.eroi.some(x => x.id === e.id)).length; continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
    const m = g.mossa(R, s);
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error(`mossa rifiutata: ${m.skill}, ${dove()}`);
  }
  throw new Error('sfida infinita: ' + dove());
}
// Una squadra incontra solo le ombre delle regioni finite; quelle dall'Osservatorio in poi, mentre ci si è, le vede solo chi ha tutto
const incontra = (R, tipo, [regione, caso]) => (LIBERATO ? tipo !== R.PROVA || caso.includes('2 tratti') : tipo === R.PROVA ? regione === 'osservatorio' : tipo === R.BECCHINO ? regione === 'pozzo' || (regione === 'giardino' && caso.startsWith('tutto')) : REGIONI.indexOf(R.postoCapo(tipo).regione) < REGIONI.indexOf(regione) + (['osservatorio', 'teatro', 'tribunale', 'giardino', 'pozzo'].includes(regione) && caso.startsWith('tutto')));
function misura({ tipo, nome, tappa, n, volte }) {
  const R = creaRegole(DATI), p = party(R, tappa, tappa[1].startsWith('tutto')), esiti = Array.from({ length: n }, () => sfida(R, p, tipo, nome, volte));
  const vinte = esiti.filter(e => e.vinta).length / n, round = esiti.reduce((t, e) => t + e.round, 0) / n, turni = esiti.reduce((t, e) => t + e.turni, 0) / n;
  return { vinte, round, turni, essenza: vinte * R.premioOmbra(p, tipo, p.ombre[tipo], volte) / round * 100 };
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
  const n = Number(process.argv[2]) || 300, R = creaRegole(DATI), ombre = process.argv[3] && process.argv[3] !== 'tutte' ? process.argv[3].split(',') : [...R.tombe, R.PROVA, R.BECCHINO], giocatori = process.argv[4]?.split(',') || ['medio', 'attento', 'auto'], lavori = [];
  const volte = (process.argv[5] || (LIBERATO ? '1' : undefined))?.split(',').map(Number), quante = tipo => (volte || [1]).filter(v => v <= R.volteMassime(tipo));
  if (volte?.some(v => !(Number.isInteger(v) && v >= 1 && v <= DATI.cimitero.volte))) throw new Error('volte: numeri interi da 1 a ' + DATI.cimitero.volte);
  for (const nome of giocatori) {
    for (const tipo of ombre) for (const v of quante(tipo)) TAPPE.forEach((tappa, i) => { if (incontra(R, tipo, tappa)) lavori.push({ tipo, nome, tappa, i, n, volte: v }); });
    // La torre di una regione a due squadre si misura con simula-giardino.js
    if (ombre.some(x => x !== R.BECCHINO)) TAPPE.forEach((tappa, i) => !DATI.regioni[tappa[0]].stagioni && lavori.push({ nome, tappa, i, n: Math.ceil(n / 5) }));
  }
  const pc = e => (e ? Math.round(e.vinte * 100) + '%' : '-').padStart(6);
  let prossimo = 0, finiti = 0;
  const scrivi = () => {
    console.log(' '.repeat(volte ? 30 : 22) + TAPPE.map(t => t[0].slice(0, 3) + ' ' + t[1].slice(0, 3)).map(x => x.padStart(8)).join('') + '\n' + ' '.repeat(volte ? 30 : 22) + TAPPE.map(t => t[2].padStart(8)).join(''));
    for (const nome of giocatori) for (const [tipo, v] of [...ombre.flatMap(x => quante(x).map(v => [x, v])), ...(LIBERATO ? [] : [[]])]) {
      const riga = TAPPE.map((_, i) => lavori.find(l => l.nome === nome && l.tipo === tipo && l.volte === v && l.i === i)?.esito);
      const media = f => { const x = riga.filter(Boolean).map(f); return x.reduce((a, b) => a + b, 0) / x.length; };
      console.log(((tipo || 'torre') + (volte && tipo ? ' x' + v : '')).padEnd(volte ? 21 : 13) + nome.padEnd(9) + riga.map(e => (tipo ? pc(e) : (e ? String(Math.round(e.essenza)) : '-').padStart(6)) + '  ').join('') + (tipo ? ` media ${Math.round(media(e => e.vinte) * 100)}%  round ${media(e => e.round).toFixed(1)}` : '') + (tipo ? `  turni nemici ogni 10 round ${(media(e => e.turni) / media(e => e.round) * 10).toFixed(1)}` : '') + `  essenza ogni 100 round ${media(e => e.essenza).toFixed(0)}`);
    }
    if (!volte) return;
    // Ogni ombra pesa uguale, quante che siano le tappe dove la si incontra
    const guardiano = tipo => { const { regione, piano } = R.postoCapo(tipo); return !!DATI.regioni[regione].piani[piano - 1].raro; }, medie = l => l.reduce((a, b) => a + b, 0) / l.length;
    for (const nome of giocatori) for (const [gruppo, tipi] of [['guardiani', ombre.filter(x => ![R.PROVA, R.BECCHINO].includes(x) && guardiano(x))], ['boss', ombre.filter(x => ![R.PROVA, R.BECCHINO].includes(x) && !guardiano(x))]]) for (const v of tipi.length ? volte : []) {
      const [vinte, round, essenza] = ['vinte', 'round', 'essenza'].map(k => medie(tipi.map(tipo => medie(lavori.filter(l => l.nome === nome && l.tipo === tipo && l.volte === v).map(l => l.esito[k])))));
      console.log(`${gruppo} x${v}`.padEnd(21) + nome.padEnd(9) + `vinte ${Math.round(vinte * 100)}%  round ${round.toFixed(1)}  essenza ogni 100 round ${essenza.toFixed(0)}`);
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
