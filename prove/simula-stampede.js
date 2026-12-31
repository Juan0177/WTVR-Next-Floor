// La Stampede dei boss: node prove/simula-stampede.js [stampede per caso, predefinito 200] [tappe separate da virgole] [giocatori] [squadre] [scontri]
// Tappe: giardino è il giocatore di riferimento (ha appena finito la zona 8 e ha comprato tutto), metà ha metà dei nodi, il gear di prima e un livello di mezzo, pozzo e casa hanno finito anche quelle zone.
// Giocatori: auto segue sempre il gioco, attento sbaglia una mossa su quattro, medio una su due. I buff li prendono a caso.
// Squadre: proposte sono quelle che il gioco mette all'inizio, divise tiene insieme storia e gilda, miste ne mette metà e metà, acaso le tira a sorte.
// Per ogni riga: stampede vinte, dove si cade (ondata), scontri vinti e round per scontro. Con "scontri" in fondo si gioca invece uno scontro alla volta a piena vita, e si legge ogni boss.
// Con LIBERATO=dopo davanti (e la tappa pozzo o casa) si gioca dopo la liberazione: cinque e quattro, con John e Jane insieme nella prima e un turno in due; con LIBERATO=prima gli stessi progressi, ma quattro e quattro. Vedi prove/carica.js
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { gildaCresciuta } = require('./carica'), { compraSala } = require('./simula-sala'), { liberati } = require('./carica'), { DATI, creaRegole } = require('./carica')({ animali: true });
const REGIONI = Object.keys(DATI.regioni), r = Math.random, seme = () => Math.floor(r() * 2 ** 31), scegli = l => l[Math.floor(r() * l.length)], SBAGLIA = { auto: 0, attento: 0.25, medio: 0.5 };

const { HEALER = 'chierica', ULTI } = process.env;   // chi cura nella squadra della storia, e con quale ulti: HEALER=prefica ULTI=bloodCurse
function progressi(R, tappa) {
  const D = R.dati, metà = tappa === 'metà', p = R.nuoviProgressi(), fatte = REGIONI.slice(0, REGIONI.indexOf(metà ? 'giardino' : tappa) + 1);
  for (const id of fatte) p.completate[id] = p.vinti[id] = 1;
  p.quest = 3;
  liberati(p);
  const massimo = Math.max(...fatte.map(id => DATI.regioni[id].livelloMassimo || 1)), livello = metà ? Math.round((massimo + DATI.regioni[fatte.at(-2)].livelloMassimo) / 2) : massimo;
  for (const id of Object.keys(DATI.personaggi)) { p.livelli[id] = livello; p.tempra[id] = 3; for (const k of DATI.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  p.gilda = require('./carica').seiGilda(DATI);
  gildaCresciuta(R, p);
  for (const id of Object.keys(D.gear)) if (D.gear[id].iniziale) { const n = D.gear[id].livelli.filter(l => !l.dopo || p.completate[l.dopo]).length; p.gear[id] = metà && D.gear[id].slot !== 'arma' ? D.gear[id].prime.filter(x => x < n).at(-1) : n; }
  p.sovratempra = metà ? [] : Object.keys(DATI.personaggi);
  p.nodi = Object.keys(D.nodi).filter(id => (!D.nodi[id].regione || fatte.includes(D.nodi[id].regione)) && (!metà || !D.nodi[id].piccolo || D.nodi[id].posto[1] % 2 === 0));
  compraSala(R, p, metà ? 'metà' : 'tutto');
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, 1));
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute.filter(id => id !== 'assassino' && id !== (HEALER === 'prefica' ? 'chierica' : 'prefica'))) R.scegliRecluta(p, id);
  if (ULTI) p.proprie[HEALER] = ULTI;
  return require('./maxati').seServe(R, p);   // SUBSTAT=alte: pg maxati
}
const MISTE = [['lui', 'chierica', 'pietra', 'vera'], ['lei', 'fuochista', 'selva', 'juan']], MISTE_DOPO = [['lui', 'lei', 'chierica', 'pietra', 'vera'], ['fuochista', 'selva', 'juan', 'marina']];
function squadre(R, p, come) {
  if (come === 'miste') return p?.liberato ? MISTE_DOPO : MISTE;
  const [prima, seconda] = R.quantiStampede(p), tutti = R.perStampede(p), storia = tutti.filter(id => !DATI.gilda.personaggi[id]), gilda = tutti.filter(id => DATI.gilda.personaggi[id]);
  if (come === 'divise') return [storia.slice(0, prima), R.squadraGilda(p, DATI.stampede.chiude)];
  if (come === 'acaso') { const l = tutti.map(id => [p.liberato && ['lui', 'lei'].includes(id) ? -1 : r(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return [l.slice(0, prima), l.slice(prima, prima + seconda)]; }
  return R.squadreProposte(p);
}
function scontro(R, s, giocatore) {
  const quanto = SBAGLIA[giocatore];
  for (let i = 0; i < 4000 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
    const u = R.ultiAutomatica(s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s)); continue; }
    let m = R.sceltaAutomatica(s);
    if (r() < quanto) { const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(k => !R.blocco(s, k))); m = { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; }
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
  }
  return s.fase !== 'sconfitta' && !['avanza', 'azione', 'parata'].includes(s.fase);   // se non finisce mai conta come perso
}
function nuovo() { return { n: 0, vinte: 0, cade: [0, 0, 0, 0], scontri: [0, 0], round: [0, 0], massimo: 0, vita: [0, 0], capi: {} }; }
function unScontro(R, s, giocatore, t) {
  const chi = s.stampede.coppie[s.stampede.ondata * 2 + s.stampede.meta], prima = s.roundPrecedenti, eroi = (R.entraOndata(s), s.eroi);
  R.scegliBuff(s, scegli(s.offerta));
  const vinta = scontro(R, s, giocatore), round = (vinta ? s.roundPrecedenti : R.roundTotali(s)) - prima, gilda = eroi.filter(e => DATI.gilda.personaggi[e.id]).length;
  t.scontri[1]++; t.round[0] += round; t.round[1]++; t.massimo = Math.max(t.massimo, round);
  if (vinta) { t.scontri[0]++; t.vita[0] += eroi.reduce((x, e) => x + Math.max(0, e.pvPrima) / e.pvMax, 0) / eroi.length; t.vita[1]++; }
  for (const c of chi) { const x = t.capi[c] ??= { storia: [0, 0, 0], gilda: [0, 0, 0] }, q = x[gilda * 2 > eroi.length || (gilda * 2 === eroi.length && r() < 0.5) ? 'gilda' : 'storia']; q[0] += vinta; q[1]++; q[2] += round; }
  return vinta;
}
function misura({ tappa, giocatore, come, n, soli, dati }) {   // dati: numeri da provare al posto di quelli del gioco
  if (dati) for (const [k, v] of Object.entries(dati)) DATI.stampede[k] = v;
  const R = creaRegole(DATI), p = progressi(R, tappa), t = nuovo();
  for (let i = 0; i < n; i++) {
    if (soli) {
      for (let k = 0; k < 8; k++) {
        const s = R.iniziaStampede(p, seme(), squadre(R, p, come));
        s.stampede.ondata = Math.floor(k / 2); s.stampede.prima = i % 2; s.stampede.meta = k % 2;
        unScontro(R, s, giocatore, t);
      }
      t.n++; continue;
    }
    const s = R.iniziaStampede(p, seme(), squadre(R, p, come));
    t.n++;
    while (R.inCorso(s)) { const { ondata } = s.stampede; if (!unScontro(R, s, giocatore, t)) { t.cade[ondata]++; break; } }
    if (s.fase === 'uscita') t.vinte++;
  }
  return t;
}
function unisci(a, b) { for (const k in b) if (k === 'massimo') a[k] = Math.max(a[k], b[k]); else if (typeof b[k] === 'object') a[k] = unisci(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]); else a[k] = (a[k] || 0) + b[k]; return a; }
// Divide il lavoro tra i processori
function insieme(righe, n) {
  const pezzi = 8, lavori = righe.flatMap((x, i) => Array.from({ length: pezzi }, () => ({ ...x, i, n: Math.ceil(n / pezzi) }))), esiti = righe.map(nuovo);
  let prossimo = 0;
  return Promise.all(Array.from({ length: Math.min(require('node:os').availableParallelism(), lavori.length) }, () => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { stampede: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(mio = lavori[prossimo++]) : (w.terminate(), ok()));
    w.on('message', t => { unisci(esiti[mio.i], t); dai(); }).on('error', no);
    dai();
  }))).then(() => esiti);
}
module.exports = { progressi, squadre, scontro, insieme };
if (!isMainThread && workerData?.stampede) parentPort.on('message', l => parentPort.postMessage(misura(l)));
else if (isMainThread && require.main === module) {
  const [n = 200, tappe = 'giardino', giocatori = 'attento', come = 'proposte', soli] = process.argv.slice(2), pc = ([a, b]) => (b ? Math.round(a / b * 100) + '%' : '-');
  const righe = tappe.split(',').flatMap(tappa => giocatori.split(',').flatMap(giocatore => come.split(',').map(c => ({ tappa, giocatore, come: c, soli: !!soli, dati: process.env.DATI && JSON.parse(process.env.DATI) }))));
  insieme(righe, Number(n)).then(esiti => esiti.forEach((t, i) => {
    const x = righe[i];
    console.log(`${x.tappa.padEnd(10)}${x.giocatore.padEnd(9)}${x.come.padEnd(10)}` + (soli ? '' : `stampede ${pc([t.vinte, t.n]).padStart(4)}  cade ${t.cade.join(' ')}  `) + `scontri ${pc(t.scontri).padStart(4)}  round ${(t.round[0] / t.round[1]).toFixed(1)}, massimo ${t.massimo}  vita che resta ${pc(t.vita)}`);
    if (soli) for (const [id, q] of Object.entries(t.capi).sort()) console.log('    ' + id.padEnd(16) + ['storia', 'gilda'].map(k => `${k} ${pc(q[k]).padStart(4)} ${(q[k][2] / q[k][1]).toFixed(1).padStart(5)} round`).join('   '));
  }));
}
