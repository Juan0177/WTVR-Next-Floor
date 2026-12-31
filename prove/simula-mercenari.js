// Quanto vale chi si compra per la storia: node prove/simula-mercenari.js [prove per caso, predefinito 300] [zone separate da virgole] [giocatore: auto, attento o medio] [solo questi ruoli]
// Squadre da quattro: John, Jane, un compagno fisso e il posto da riempire, prima con chi c'è già e poi con uno dei quattro nuovi. Stesso livello, stesso gear, stessa tempra, e nessun tratto: chi si compra non ne ha. TRATTI=1 ne dà uno a tutti gli altri.
// Zone: run intere, da 1 a 10, con i progressi di chi ha appena finito quella zona. Nel Pozzo conta solo la metà della storia. "stampede" sono invece i boss della Stampede uno alla volta, a piena vita.
// I nemici sono più forti o più deboli del vero (FORZA), quanto basta perché la squadra di sempre vinca circa metà delle volte: lì ogni differenza si vede. Per ogni caso: vinte su cento, e la media.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true }), { progressi, scontro } = require('./simula-stampede.js');
const premio = require('./premio');
const seme = () => Math.floor(Math.random() * 2 ** 31), scegli = l => l[Math.floor(Math.random() * l.length)];
const FORZA = { castello: 1.5, osservatorio: 1.3, teatro: 1.55, tribunale: 1.1, pozzo: 1, stampede: 1.5, ...JSON.parse(process.env.FORZA || '{}') };
const CONFRONTI = {   // con: chi occupa l'altro posto
  tank: { ci: ['pietra'], nuovi: ['carceriere'], con: ['chierica', 'fuochista', 'gladiatrice'] },
  healer: { ci: ['chierica'], nuovi: ['cerusico'], con: ['pietra', 'fuochista', 'gladiatrice'] },
  attacco: { ci: ['fuochista', 'gladiatrice'], nuovi: ['macellaio', 'cartomante'], con: ['chierica', 'pietra'] },
  // un protagonista solo, John o Jane, e tre compagni. Non nel Pozzo, dove ci sono sempre tutti e due
  solo: { ci: ['pietra+chierica+fuochista', 'pietra+chierica+gladiatrice'], nuovi: ['carceriere+chierica+fuochista', 'pietra+cerusico+fuochista', 'pietra+chierica+macellaio', 'pietra+chierica+cartomante', 'carceriere+cerusico+macellaio'], con: [], solo: true },
  insieme: { ci: ['pietra+chierica'], nuovi: ['carceriere+cerusico', 'macellaio+cartomante'], con: [] },
};
const regole = {};
function del(zona) {
  if (regole[zona]) return regole[zona];
  const dati = structuredClone(DATI), f = FORZA[zona];
  for (const n of Object.values(zona === 'stampede' ? dati.stampede.ombre : dati.nemici)) { for (const k of ['vita', 'danno', 'attacco']) if (n[k]) n[k] = zona === 'stampede' ? n[k] * f : Math.round(n[k] * f); }
  dati.stampede.quanti = 4;
  const R = creaRegole(dati);
  const p = progressi(R, zona === 'stampede' ? 'giardino' : zona);
  p.reclute.push(...Object.keys(DATI.personaggi).filter(R.comprabile));
  if (!process.env.TRATTI) p.tratti = [];
  return regole[zona] = { R, p };
}
// Nel Pozzo si gioca solo la metà della storia, contro i nemici senza guscio. Quella della gilda si vince sempre, e non conta
function pozzo(R, p, giocatore) {
  const s = R.iniziaRun(p, seme(), false, 'pozzo');
  for (let passi = 0; passi < 400 && R.inCorso(s); passi++) {
    if (s.fase === 'schieramento') {
      if (!s.schiera.meta && s.schiera.prima !== (R.mete(s)[0].guscio ? 'gilda' : 'storia')) R.scambiaMete(s);
      R.entraMeta(s);
      if (s.gilda) while (['avanza', 'azione', 'parata'].includes(s.fase)) {
        for (const e of s.eroi) e.pv = e.pvMax;
        for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, scudo: 0, lastre: 0 });
        if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
      }
    } else if (['avanza', 'azione', 'parata'].includes(s.fase)) scontro(R, s, giocatore);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else premio(R, s, scegli(s.offerta));
  }
  return s.fase === 'vittoria';
}
function misura({ zona, squadra, giocatore, n }) {
  const { R, p } = del(zona), t = [0, 0];
  for (let i = 0; i < n; i++) {
    if (zona === 'stampede') {
      const altra = ['vera', 'marina', 'selva', 'tullio'], k = i % 8, s = R.iniziaStampede(p, seme(), [squadra, altra]);
      Object.assign(s.stampede, { ondata: k >> 1, meta: k % 2, prima: k % 2 });
      R.entraOndata(s);
      if (!s.eroi.some(e => e.id === squadra[3])) throw new Error('non tocca a loro');
      premio(R, s, scegli(s.offerta));
      t[0] += scontro(R, s, giocatore); t[1]++;
      continue;
    }
    if (zona === 'pozzo') { p.scelte.storia[DATI.regioni.pozzo.posti] = squadra.slice(2); t[0] += pozzo(R, p, giocatore); t[1]++; continue; }
    const s = R.nuovaRun(seme(), p, false, zona, 0, null, squadra);
    for (let passi = 0; passi < 400 && R.inCorso(s); passi++) {
      if (['avanza', 'azione', 'parata'].includes(s.fase)) scontro(R, s, giocatore);
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      else premio(R, s, scegli(s.offerta));
    }
    t[0] += s.fase === 'vittoria'; t[1]++;
  }
  return t;
}
if (!isMainThread) { if (workerData?.mercenari) parentPort.on('message', l => parentPort.postMessage(misura(l))); }
else {
  const [n = 300, zone = 'castello,teatro,tribunale,pozzo,stampede', giocatore = 'attento', soli = Object.keys(CONFRONTI).join()] = process.argv.slice(2), ZONE = zone.split(',');
  const righe = soli.split(',').flatMap(ruolo => { const { ci, nuovi, con, solo } = CONFRONTI[ruolo]; return [...ci, ...nuovi].map(chi => ({ ruolo, chi, nuovo: nuovi.includes(chi), casi: ZONE.map(zona => (solo ? (zona === 'pozzo' ? [] : ['lui', 'lei']).map(x => [x, ...chi.split('+')]) : con.length ? con.map(x => ['lui', 'lei', x, chi]) : [['lui', 'lei', ...chi.split('+')]]).map(squadra => ({ zona, squadra }))) })); });
  const lavori = righe.flatMap(r => r.casi.flat().flatMap(c => { c.t = [0, 0]; return Array.from({ length: Math.ceil(n / 50) }, () => ({ c, zona: c.zona, squadra: c.squadra, giocatore, n: 50 })); }));
  let prossimo = 0;
  Promise.all(Array.from({ length: Number(process.env.PROCESSI) || 2 }, () => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { mercenari: true } });
    let mio;
    const dai = () => { if (prossimo >= lavori.length) { w.terminate(); return ok(); } const { c, ...l } = mio = lavori[prossimo++]; w.postMessage(l); };
    w.on('message', t => { mio.c.t[0] += t[0]; mio.c.t[1] += t[1]; dai(); }).on('error', no);
    dai();
  }))).then(() => {
    const media = l => l.reduce((t, [a, b]) => t + a / b, 0) / l.length * 100, cella = x => (Number.isNaN(x) ? '-' : x.toFixed(0)).padStart(13);
    console.log(`${n} prove per caso, ${giocatore}\n${''.padEnd(24)}${ZONE.map(z => z.padStart(13)).join('')}${'media'.padStart(13)}`);
    for (const r of righe) console.log(`${(r.nuovo ? '  ' : '') + r.chi}`.padEnd(24) + r.casi.map(z => cella(media(z.map(c => c.t)))).join('') + media(r.casi.flat().map(c => c.t)).toFixed(1).padStart(13));
  });
}
