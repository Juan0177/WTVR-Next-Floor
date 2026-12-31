// Bilanciamento delle zone a due squadre: node prove/simula-giardino.js [run per caso, predefinito 200] [casi separati da virgole] [giocatori] [scelte] [regione]
// Casi: tutto è il giocatore di riferimento (ha appena finito la zona prima e ha comprato tutto quello che c'è, livello massimo della zona, un tratto a testa); arrivo è lo stesso al livello con cui ci entra;
// dueTratti e tratti ne hanno due e tre a testa: il secondo si apre finito il Tribunale;
// metà ha metà dei nodi, il gear di prima e un livello di mezzo; senza alberi è una gilda mai allenata nello skill tree.
// Dopo il caso si possono mettere armi alternative, al massimo e in mano a chi le usa: tutto+spadone+ancora; tutto+armi le mette a tutti.
// Giocatori: medio fa a caso metà delle mosse, auto gioca sempre la mossa scelta dal gioco. bravo è l'auto che para come il bravo di simula.js; ignora e spende sono come lui, ma il primo non guarda mai chi è stato preso (la Giardiniera) e il secondo
// esprime un desiderio a round come se non costasse niente (la Custode e i suoi guardiani); mai non ne esprime. Scelte: storia o gilda sempre nella prima metà, acaso, giusta (la gilda dove i nemici hanno il guscio, se no chi soffre meno le resistenze di quella metà), sbagliata.
// Squadre: dove i posti sono contati (il Pozzo) chi viene lo dice STORIA=chierica,pietra e GILDA=selva,marina,vera,juan davanti al comando; senza, quelle che propone il gioco. Con SQUADRE=storia, o gilda, si provano tutte quelle possibili, una riga per squadra.
// Per ogni riga: guardiani e boss battuti (vinti / iniziati), run finite, oro a run, vita persa in media in un piano normale da ogni squadra, chi cade e dove, round contro guardiani e boss.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true }), { compraSala } = require('./simula-sala');
const premio = require('./premio');
// Per tarare senza toccare i dati: MOLT='{"orso":[1.5,1.2,0.8]}' moltiplica vita, attacco e scudo di quei nemici
for (const [id, [vita, attacco, cupola = 1]] of Object.entries(JSON.parse(process.env.MOLT || '{}'))) { DATI.nemici[id].vita *= vita; DATI.nemici[id].attacco *= attacco; DATI.nemici[id].cupola *= cupola; }
// RAPITO=lei: Jane non c'è, come dopo la Stampede, e nella squadra della storia al suo posto c'è l'Assassino. LAVORATORI=2: quanti processi insieme, se no uno per core
// TORRE='{"pozzo":{"vita":0.6,"danno":0.9}}' prova un altro rinforzo per tutta la regione, PIANI='{"pozzo":{"10":{"vita":0.8,"danno":0.9}}}' quello di un piano solo (si moltiplicano)
for (const [id, x] of Object.entries(JSON.parse(process.env.TORRE || '{}'))) DATI.regioni[id].torre = x;
for (const [id, piani] of Object.entries(JSON.parse(process.env.PIANI || '{}'))) for (const n in piani) DATI.regioni[id].piani[n - 1].torre = piani[n];
// ULTINUM='{"chiResta":{"energia":80}}' cambia i numeri di quelle ulti
for (const [id, numeri] of Object.entries(JSON.parse(process.env.ULTINUM || '{}'))) Object.assign(DATI.ulti[id], numeri);
const MONETA = process.env.MONETA !== '0';   // MONETA=0: nel Pozzo nessuno esprime desideri
const R = creaRegole(DATI), G = R.dati, idRegioni = Object.keys(DATI.regioni), r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

const ALTERNATIVE = Object.keys(G.gear).filter(id => G.gear[id].dopoGilda);
// SOLO=lui:fiancoVuoto: nella squadra della storia c'è solo quel protagonista, con quella ulti in solitaria (senza niente dopo i due punti non ne ha), e tre compagni
const [SOLO, SOLA] = (process.env.SOLO || '').split(':');
const { HEALER = 'chierica', ULTI, COMPAGNI = 'pietra,gladiatrice' } = process.env;   // chi cura nella squadra della storia, e con quale ulti: HEALER=prefica ULTI=bloodCurse
const scelte4 = (l, n) => (n === 0 ? [[]] : l.length < n ? [] : [...scelte4(l.slice(1), n - 1).map(x => [l[0], ...x]), ...scelte4(l.slice(1), n)]);
// Mette nei posti contati chi si vuole. storia: i compagni; gilda: tutti
function conSquadre(p, regione, storia, gilda) {
  const { posti } = DATI.regioni[regione];
  if (!posti) return p;
  if (storia) { p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo); p.scelte.storia[posti] = storia; }
  if (gilda) p.scelte.gilda[posti] = gilda;
  return p;
}
function tutteLeSquadre(regione, quale) {
  const p = progressi(regione, 'tutto');
  if (quale === 'gilda') return scelte4(p.gilda, R.postiGilda(p, regione)).map(gilda => ({ gilda }));
  return scelte4(p.reclute, R.postiCompagni(p, regione)).filter(l => new Set(l.map(id => DATI.personaggi[id].ruolo)).size === l.length).map(storia => ({ storia }));
}
function progressi(regione, casoArmi) {
  const [caso, ...armi] = casoArmi.split('+');
  const p = R.nuoviProgressi(), fatte = idRegioni.slice(0, idRegioni.indexOf(regione)), aperti = Object.keys(G.nodi).filter(id => !G.nodi[id].regione || fatte.includes(G.nodi[id].regione));
  const massimo = DATI.regioni[regione].livelloMassimo, prima = DATI.regioni[fatte.at(-1)].livelloMassimo, metà = caso === 'metà';
  for (const id of fatte) p.completate[id] = 1;
  const livello = { arrivo: prima, metà: Math.round((prima + massimo) / 2) }[caso] || massimo;
  p.gilda = require('./carica').seiGilda(DATI);
  for (const id of Object.keys(G.gear)) if (G.gear[id].iniziale) { const n = G.gear[id].livelli.filter(l => !l.dopo || p.completate[l.dopo]).length; p.gear[id] = metà && G.gear[id].slot !== 'arma' ? G.gear[id].prime.filter(x => x < n).at(-1) : n; }
  for (const id of [...Object.keys(DATI.personaggi), ...p.gilda]) { p.livelli[id] = livello; p.tempra[id] = 3; for (const k of G.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  p.sovratempra = metà ? [] : Object.keys(DATI.personaggi);
  p.nodi = aperti.filter(id => (!metà || !G.nodi[id].piccolo || G.nodi[id].posto[1] % 2 === 0) && (caso !== 'senzaAlberi' || !DATI.gilda.nodi[id]));
  compraSala(R, p, metà ? 'metà' : 'tutto');
  if (caso === 'senzaAlberi') p.nodi = p.nodi.filter(id => !DATI.gilda.nodi[id]);
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, { dueTratti: 2, tratti: 3 }[caso] || 1));
  for (const id of armi[0] === 'armi' ? ALTERNATIVE : armi) { p.gear[id] = R.livelloMassimo(p, id); if (!p.equip[G.gear[id].per]) p.equip[G.gear[id].per] = { arma: id, armatura: Object.keys(G.gear).find(x => G.gear[x].iniziale && G.gear[x].slot === 'armatura' && G.gear[x].per === G.gear[id].per) }; else R.equipaggia(p, id); }
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute.filter(id => id !== 'assassino' && id !== (HEALER === 'prefica' ? 'chierica' : 'prefica'))) R.scegliRecluta(p, id);
  if (ULTI) p.proprie[HEALER] = ULTI;
  if (process.env.RAPITO) {                   // manca uno dei due, e il suo posto va all'Assassino
    p.stampede.vinte = 1; p.guida = process.env.RAPITO === 'lui' ? 'lei' : 'lui';
    if (R.rapisci(p) !== process.env.RAPITO || !R.scegliRecluta(p, 'assassino')) throw new Error('rapimento non riuscito');
  }
  return p;
}
function mossaACaso(s) {
  const id = scegli(G.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)));
  return { skill: id, bersaglio: scegli(R.bersagliValidi(s, id)).id };
}
// Chi non guarda i presi colpisce sempre qualcun altro: li prende solo con le mosse su tutti
function senzaPresi(f, s) { const m = f(s), b = m && s.nemici.find(n => n.id === m.bersaglio); return b?.chi ? f({ ...s, nemici: s.nemici.filter(n => !n.chi) }) : m; }
// Il desiderio che serve di più adesso, senza pensare a chi lo paga
function gratis(s) {
  const puo = q => !R.bloccoDesiderio(s, q), chi = s.eroi.filter(e => !e.preso), vita = chi.reduce((t, e) => t + Math.max(0, e.pv) / e.pvMax, 0) / chi.length;
  if (!R.monetaDi(s)) return null;
  if (vita < 0.7 && puo('cura')) return 'cura';
  if (s.punti <= R.puntiMassimi(s) - 2 && puo('punti')) return 'punti';
  return puo('energia') ? 'energia' : vita < 0.9 && puo('cura') ? 'cura' : null;
}
const auto = { mossa: s => R.sceltaAutomatica(s), ulti: s => R.ultiAutomatica(s), desiderio: s => R.desiderioAutomatico(s), parata: s => R.parataAutomatica(s).esito };
const bravo = { ...auto, parata: () => { const x = r(), [perfetta, blocco] = [0.28, 0.69]; return x < perfetta ? 'perfetta' : x < perfetta + blocco ? 'blocco' : 'fallita'; } };
const GIOCATORI = { auto, medio: auto, bravo, ignora: { ...bravo, mossa: s => senzaPresi(auto.mossa, s), ulti: s => senzaPresi(auto.ulti, s) }, spende: { ...bravo, desiderio: gratis }, mai: { ...bravo, desiderio: () => null } };
// Quanto una squadra soffre le resistenze di una metà: la media delle resistenze agli elementi, che contano solo per la gilda
function peso(meta) { const l = meta.nemici; return l.reduce((t, n) => t + ['acqua', 'fulmine', 'natura', 'fuoco'].reduce((x, k) => x + (n.resiste?.[k] || 0), 0) - (n.difesa || 0) * 2, 0) / l.length; }
function schiera(s, scelta) {
  const m = R.mete(s), prima = { storia: 'storia', gilda: 'gilda', acaso: scegli(['storia', 'gilda']) }[scelta] || ((m[0].guscio || (!m[1].guscio && peso(m[0]) < peso(m[1]))) === (scelta === 'giusta') ? 'gilda' : 'storia');
  if (s.schiera.meta === 0 && s.schiera.prima !== prima) R.scambiaMete(s);
}
function daSolo(p, storia, inizia) {
  if (!SOLO) return inizia(p);
  p.stampede.vinte = 1;
  if (SOLA) R.scegliPropria(p, SOLO, SOLA);
  const s = inizia({ ...p, inCampo: { storia: [SOLO, ...(storia || [HEALER, ...COMPAGNI.split(',')])] } }), io = s.eroi.find(e => e.id === SOLO), nessuna = R.iniziaRun(p, 1).eroi.find(e => e.id === SOLO);
  if (!SOLA) Object.assign(io, { ulti: nessuna.ulti, energiaMassima: nessuna.energiaMassima });
  return Object.assign(s, { guida: SOLO });
}
function gioca({ regione, caso, giocatore, scelta, storia, gilda }, t) {
  const p = conSquadre(progressi(regione, caso), regione, storia, gilda), s = daSolo(p, storia, q => R.iniziaRun(q, Math.floor(r() * 1e9), false, regione)), g = GIOCATORI[giocatore], quanto = giocatore === 'medio' ? 0.5 : 0, piani = DATI.regioni[regione].piani;
  const vita = () => s.eroi.reduce((x, e) => x + Math.max(0, e.pv) / e.pvMax, 0) / s.eroi.length;
  let dove = null, prima = 0, round = 0;
  while (R.inCorso(s)) {
    if (s.fase === 'schieramento') {
      schiera(s, scelta); R.entraMeta(s);
      const { raro } = piani[s.piano - 1], tipo = raro ? 'guardiano' : s.piano === piani.length ? 'boss' : 'normale';
      dove = { tipo, chi: s.gilda ? 'gilda' : 'storia', meta: s.schiera.meta, ultima: s.schiera.meta === R.mete(s).length - 1, dove: tipo === 'boss' ? `barra ${s.schiera.meta + 1}` : DATI.regioni[regione].stagioni[s.schiera.meta], piano: s.piano }; prima = vita(); round = s.roundPrecedenti;
      if (tipo !== 'normale' && !dove.meta) t[tipo][1]++;
      continue;
    }
    const chi = s.eroi, u = ['avanza', 'azione'].includes(s.fase) && r() >= quanto && g.ulti(s);
    if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'azione') { const d = MONETA && g.desiderio(s); if (d) { R.desidera(s, d); t.monete++; } const m = r() < quanto ? mossaACaso(s) : g.mossa(s); R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'parata') R.risolviParata(s, g.parata(s));
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else premio(R, s, scegli(s.offerta));
    if (dove && !['avanza', 'azione', 'parata'].includes(s.fase)) {
      const vinta = s.fase !== 'sconfitta', k = `${dove.chi} ${dove.dove}`;
      t.metà[`${dove.tipo} ${k}`] ??= [0, 0]; t.metà[`${dove.tipo} ${k}`][1]++; if (vinta) t.metà[`${dove.tipo} ${k}`][0]++;
      if (vinta && dove.tipo === 'normale') { const dopo = chi.reduce((x, e) => x + Math.max(0, e.pvPrima ?? e.pv) / e.pvMax, 0) / chi.length; t.persa[dove.chi][0] += prima - dopo; t.persa[dove.chi][1]++; }
      if (vinta) { const q = t.round[dove.tipo === 'normale' ? k : `${dove.tipo} ${dove.dove}`] ??= [0, 0]; q[0] += s.roundPrecedenti - round; q[1]++; }
      if (vinta && dove.ultima && dove.tipo !== 'normale') t[dove.tipo][0]++;
      if (!vinta) t.cade[dove.piano] = (t.cade[dove.piano] || 0) + 1;
      dove = null;
    }
  }
  t.run++; t.oro += R.totaleOro ? R.totaleOro(s) : ['oroNemici', 'oroPiani', 'oroUnici', 'oroOndate'].reduce((x, k) => x + s.guadagni[k], 0);
}
const nuovo = () => ({ run: 0, oro: 0, monete: 0, guardiano: [0, 0], boss: [0, 0], metà: {}, round: {}, persa: { storia: [0, 0], gilda: [0, 0] }, cade: {} });
function unisci(a, b) { for (const k in b) if (typeof b[k] === 'object') a[k] = unisci(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]); else a[k] = (a[k] || 0) + b[k]; return a; }
if (isMainThread) {
  const [quante = 200, casi = 'tutto,arrivo,metà', giocatori = 'medio,auto', scelte = 'giusta', regione = 'giardino'] = process.argv.slice(2), righe = [];
  for (const caso of casi.split(',')) for (const giocatore of giocatori.split(',')) for (const scelta of scelte.split(',')) for (const squadre of process.env.SQUADRE ? tutteLeSquadre(regione, process.env.SQUADRE) : [{}]) righe.push({ regione, caso, giocatore, scelta, storia: process.env.STORIA?.split(','), gilda: process.env.GILDA?.split(','), ...squadre });
  const quanti = +process.env.LAVORATORI || require('node:os').cpus().length, pc = ([a, b]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(4);
  Promise.all(Array.from({ length: quanti }, () => new Promise((ok, no) => new Worker(__filename, { workerData: { righe, quante: Math.ceil(quante / quanti) } }).on('message', ok).on('error', no)))).then(tutti => righe.forEach((x, i) => {
    const t = tutti.reduce((a, b) => unisci(a, b[i]), nuovo());
    console.log(`${x.caso.padEnd(22)}${x.giocatore.padEnd(6)}${x.scelta.padEnd(10)}guardiani ${pc(t.guardiano)}  boss ${pc(t.boss)}  run ${pc([t.boss[0], t.run])}  oro ${Math.round(t.oro / t.run)}  monete ${(t.monete / t.run).toFixed(1)}  persa storia ${pc(t.persa.storia)} gilda ${pc(t.persa.gilda)}  cade ${JSON.stringify(t.cade)}${x.storia || x.gilda ? '  ' + [x.storia?.join(' '), x.gilda?.join(' ')].filter(Boolean).join(' / ') : ''}`);
    console.log('    ' + Object.entries(t.metà).sort().map(([k, v]) => `${k} ${pc(v).trim()}`).join(', ') + '; round ' + Object.entries(t.round).sort().map(([k, [a, b]]) => `${k} ${(a / b).toFixed(1)}`).join(', '));
  }));
} else parentPort.postMessage(workerData.righe.map(x => { const t = nuovo(); for (let i = 0; i < workerData.quante; i++) gioca(x, t); return t; }));
