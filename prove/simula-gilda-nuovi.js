// Quanto vale ognuno dei quattro arrivati dopo il Giardino al posto di chi ha lo stesso ruolo: node prove/simula-gilda-nuovi.js [sfide per ombra, predefinito 40] [gruppi: sei, quattro, sparsi, squadre] [scontri: ombre, ondate]
// Stesso livello, stesso gear (quello di partenza al massimo) e tutto lo skill tree. "attento": segue Auto e una mossa su quattro la sbaglia.
// ombre: quante ne vince tra tutte quelle del cimitero, con i nemici più deboli o più forti di FORZA (SEI=1.25, QUATTRO=1.4) perché non si vinca sempre. ondate: a quale arriva in media nei Sotterranei.
// Tra parentesi la differenza dalla prima riga del gruppo (in "sparsi" dalla prima o dalla quarta), in punti per le ombre e in percento per le ondate.
// PROVA='{"skill.crosta.brucia":0.5}' prova un numero al posto di quello del gioco. LAVORI: quanti processori usare
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { gildaCresciuta } = require('./carica'), { DATI, creaRegole } = require('./carica')({ animali: true });
for (const [dove, n] of Object.entries(JSON.parse(process.env.PROVA || '{}'))) { const passi = dove.split('.'), ultimo = passi.pop(); passi.reduce((o, k) => o[k], DATI.gilda)[ultimo] = n; }
const seme = () => Math.floor(Math.random() * 2 ** 31), scegli = l => l[Math.floor(Math.random() * l.length)], SBAGLIA = 0.25, FORZA = { 6: Number(process.env.SEI) || 1.25, 4: Number(process.env.QUATTRO) || 1.4 };
const POSTO = { cesira: 'marina', linda: 'selva', nilo: 'vera', zeno: 'tullio' }, BASE = { sparsi: [0, 0, 0, 3, 3, 3] }, SEI = require('./carica').seiGilda(DATI), QUATTRO = ['vera', 'marina', 'selva', 'tullio'];
const cambia = (ids, id) => ids.map(x => (x === POSTO[id] ? id : x)), GRUPPI = {
  sei: [SEI, ...Object.keys(POSTO).map(id => cambia(SEI, id))],
  quattro: [QUATTRO, ...Object.keys(POSTO).map(id => cambia(QUATTRO, id))],
  // Le stesse prove dove chi arriva non ripete l'elemento di un altro: in "quattro" Cesira e Zeno sono fuoco accanto a Vera, Linda acqua accanto a Marina
  sparsi: [['nilo', 'marina', 'selva', 'tullio'], ['nilo', 'cesira', 'selva', 'tullio'], ['nilo', 'marina', 'selva', 'zeno'], ['vera', 'cesira', 'selva', 'tullio'], ['vera', 'cesira', 'linda', 'tullio'], ['nilo', 'cesira', 'selva', 'tullio']],
  // A coppie, senza nessuno in comune: devono reggere tutte e due
  squadre: [QUATTRO, ['juan', 'cesira', 'linda', 'nilo'], ['nerina', 'cesira', 'linda', 'zeno'], ['vera', 'marina', 'selva', 'juan'], ['cesira', 'linda', 'nilo', 'zeno'], ['nilo', 'marina', 'selva', 'zeno'], ['vera', 'cesira', 'linda', 'tullio'], ['juan', 'marina', 'linda', 'vera'], ['tullio', 'cesira', 'selva', 'nilo']],
};
function progressi(R) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  Object.assign(p, { oro: 1e9, quest: 3 });
  const livello = Math.max(...Object.values(DATI.regioni).map(r => r.livelloMassimo || 1));
  for (const id of ['lui', 'lei']) p.livelli[id] = livello;
  require('./carica').sede(R, p);
  p.ingaggi = [...R.capitoli];
  for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id);
  gildaCresciuta(R, p);
  p.nodi = Object.keys(DATI.gilda.nodi);
  return Object.assign(p, { proprie: JSON.parse(process.env.ULTI || '{}') });
}
// Un passo di chi gioca
function passo(R, s) {
  if (s.fase === 'parata') return R.risolviParata(s, R.parataAutomatica(s).esito);
  const u = R.ultiAutomatica(s);
  if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) return;
  if (s.fase === 'avanza') return R.avanza(s);
  if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s));
  let m = R.sceltaAutomatica(s);
  if (Math.random() < SBAGLIA) { const skill = scegli(DATI.gilda.personaggi[s.attore].skill.filter(k => !R.blocco(s, k))); m = { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; }
  if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
}
function ombra(R, p, tipo, ids) {
  const s = R.iniziaOmbra(p, seme(), tipo, ids);
  for (const n of s.nemici) { const f = FORZA[ids.length] ?? 1; for (const k of ['pv', 'pvMax', 'scudo', 'attacco']) if (n[k]) n[k] = Math.round(n[k] * f); }
  for (let i = 0; i < 3000 && R.inCorso(s); i++) passo(R, s);
  return { conta: s.fase === 'uscita' ? 1 : 0, round: R.roundTotali(s) };
}
function ondate(R, p, ids) {
  const s = R.iniziaOndate(p, seme(), 'pozzo', ids);
  for (let i = 0; i < 60000 && R.inCorso(s); i++) if (s.fase !== 'bivio') passo(R, s); else if (R.inFondo(s)) break; else R.rilancia(s);
  return { conta: s.ondata, round: R.roundTotali(s) };
}
let R, p;
function misura({ ids, tipo, n }) {
  R ??= creaRegole(DATI); p ??= progressi(R);
  const t = { n, conta: 0, round: 0 };
  for (let i = 0; i < n; i++) { const e = tipo === 'ondate' ? ondate(R, p, ids) : ombra(R, p, tipo, ids); t.conta += e.conta; t.round += e.round; }
  return t;
}
if (!isMainThread && workerData?.nuovi) parentPort.on('message', l => parentPort.postMessage(misura(l)));
else if (isMainThread && require.main === module) {
  const [n = 40, gruppi = 'sei,quattro,sparsi,squadre', come = 'ombre,ondate'] = process.argv.slice(2), righe = gruppi.split(',').flatMap(g => (GRUPPI[g] || [g.split('+')]).map((ids, i) => ({ g: GRUPPI[g] ? g : 'scelta', ids, i, ombre: { n: 0, conta: 0, round: 0 }, ondate: { n: 0, conta: 0, round: 0 } })));
  const lavori = righe.flatMap(r => [...(come.includes('ombre') ? Object.keys(DATI.cimitero.ombre).map(tipo => ({ r, tipo, n: Number(n) })) : []), ...(come.includes('ondate') ? Array.from({ length: 4 }, () => ({ r, tipo: 'ondate', n: Math.ceil(n / 4) })) : [])]);
  let prossimo = 0, finiti = 0;
  const scrivi = () => {
    for (const r of righe) {
      const base = righe.find(x => x.g === r.g && x.i === (BASE[r.g]?.[r.i] ?? 0)), { ombre: o, ondate: w } = r, pc = x => x.ombre.conta / x.ombre.n * 100, on = x => x.ondate.conta / x.ondate.n, segno = x => (x > 0 ? '+' : '') + x.toFixed(1);
      console.log(`${r.g.padEnd(9)}${r.ids.join(' ').padEnd(44)}` + (o.n ? `ombre ${pc(r).toFixed(1).padStart(5)}% (${segno(pc(r) - pc(base))}) in ${(o.round / o.n).toFixed(1)}  ` : '') + (w.n ? `ondata ${on(r).toFixed(1).padStart(5)} (${segno((on(r) / on(base) - 1) * 100)}%)` : ''));
    }
  };
  for (let i = 0; i < Math.min(Number(process.env.LAVORI) || 2, lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { nuovi: true } });
    let mio;
    const dai = () => { if (prossimo < lavori.length) { mio = lavori[prossimo++]; w.postMessage({ ids: mio.r.ids, tipo: mio.tipo, n: mio.n }); } else w.terminate(); };
    w.on('message', t => { const x = mio.r[mio.tipo === 'ondate' ? 'ondate' : 'ombre']; for (const k in t) x[k] += t[k]; if (++finiti === lavori.length) scrivi(); dai(); }).on('error', e => { throw e; });
    dai();
  }
}
