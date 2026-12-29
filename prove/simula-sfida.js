// La sfida del passante, solo John e Jane: node prove/simula-sfida.js [sfide per caso, predefinito 400] [solo questi giocatori]
// I nemici si adeguano alla squadra: le percentuali di una colonna devono restare vicine, dal minimo con cui si arriva alla sfida a tutto comprato.
// Obiettivo: circa 60% di sfide finite con il giocatore attento, quello delle ombre del cimitero. Per ogni riga: piani vinti / iniziati, sfide vinte e round
const { Worker, isMainThread, parentPort } = require('node:worker_threads');
const { DATI, creaRegole, para, CASI, GIOCATORI } = require('./simula');
const R = creaRegole(DATI), quante = Number(process.argv[2]) || 400, giocatori = process.argv[3]?.split(',') || ['medio', 'attento', 'auto'], Q = DATI.gilda.quest;
const scegli = l => l[Math.floor(Math.random() * l.length)], seme = () => Math.floor(Math.random() * 2 ** 31);
const con = (...pezzi) => p => pezzi.forEach(id => { p.completate.giardino = 0; p.gear[id] = R.livelloMassimo(p, id); R.equipaggia(p, id); }), ulti = id => p => { p.ulti = id; };
// Dove si è arrivati con il gear e i nodi (i casi di simula.js; "giardino" è chi ha finito il Tribunale), e che cosa si cambia
const STATI = [['tribunale', 'metà'], ['tribunale', 'tutto'], ['giardino', 'metà'], ['giardino', 'tutto'], ['giardino', 'tutto + 2 tratti'], ['giardino', 'tutto + tratti'],
  ['giardino', 'tutto', 'cannone', con('cannone')], ['giardino', 'tutto', 'unici', con('lamaVetro', 'arcoCristallo')], ['giardino', 'tutto', 'armi nuove', con('spadone', 'arcoCorto')],
  ['giardino', 'tutto', 'tempesta', ulti('tempesta')], ['giardino', 'tutto', 'schiena', ulti('schiena')], ['giardino', 'tutto', 'adesso', ulti('adesso')]];
function progressi([regione, caso, , cambia]) {
  const p = CASI(R, regione)[caso];
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = ['giardino', 'pozzo'].includes(id) ? 0 : 1;
  cambia?.(p);
  return Object.assign(p, { gilda: [], quest: 2 });
}
function gioca(p, nome, piani) {
  const s = R.iniziaSfida(p, seme()), g = GIOCATORI[nome];
  for (let piano = 0, i = 0; i < 20000; i++) {
    if (s.piano !== piano) { if (piano) piani[piano - 1][0]++; piano = s.piano; piani[piano - 1][1]++; }
    if (s.fase === 'uscita') piani[piano - 1][0]++;
    if (!R.inCorso(s)) return { vinta: s.fase === 'uscita', round: R.roundTotali(s) };
    if (s.fase === 'buff') { R.scegliBuff(s, scegli(s.offerta)); continue; }
    if (s.fase === 'parata') { R.risolviParata(s, para(R, s, nome)); continue; }
    const u = g.ulti(R, s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    const m = g.mossa(R, s);
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
  }
  throw new Error('sfida infinita');
}
const parte = ([a, b]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
function riga({ nome, i }) {
  const piani = Q.piani.map(() => [0, 0]), p = progressi(STATI[i]), esiti = Array.from({ length: quante }, () => gioca(p, nome, piani));
  return `${nome.padEnd(8)} ${STATI[i].slice(0, 3).join(' ').padEnd(28)} piani ${piani.map(parte).join(' ')}  sfide ${parte([esiti.filter(e => e.vinta).length, quante])}  round ${(esiti.reduce((t, e) => t + e.round, 0) / quante).toFixed(1)}`;
}
// Un lavoro alla volta per processore; le righe escono alla fine, in ordine
if (!isMainThread) parentPort.on('message', l => parentPort.postMessage(riga(l)));
else {
  const lavori = giocatori.flatMap(nome => STATI.map((_, i) => ({ nome, i }))), esiti = [];
  let prossimo = 0, finiti = 0;
  for (let k = 0; k < Math.min(require('node:os').availableParallelism(), lavori.length); k++) {
    const w = new Worker(__filename, { argv: process.argv.slice(2) });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(lavori[mio = prossimo++]) : w.terminate());
    w.on('message', testo => { esiti[mio] = testo; if (++finiti === lavori.length) console.log(esiti.join('\n')); dai(); });
    dai();
  }
}
