// Bilanciamento delle zone a due squadre: node prove/simula-giardino.js [run per caso, predefinito 200] [casi separati da virgole] [giocatori] [scelte] [regione]
// Casi: tutto è il giocatore di riferimento (ha appena finito la zona prima e ha comprato tutto quello che c'è, livello massimo della zona, un tratto a testa); arrivo è lo stesso al livello con cui ci entra;
// dueTratti e tratti ne hanno due e tre a testa: il secondo si apre finito il Tribunale;
// metà ha metà dei nodi, il gear di prima e un livello di mezzo; senza alberi è una gilda mai allenata nello skill tree.
// Dopo il caso si possono mettere armi alternative, al massimo e in mano a chi le usa: tutto+spadone+ancora; tutto+armi le mette a tutti.
// Giocatori: medio fa a caso metà delle mosse, auto gioca sempre la mossa scelta dal gioco. Scelte: storia o gilda sempre nella prima metà, acaso, giusta (la gilda dove i nemici hanno il guscio, se no chi soffre meno le resistenze di quella metà), sbagliata.
// Per ogni riga: guardiani e boss battuti (vinti / iniziati), run finite, oro a run, vita persa in media in un piano normale da ogni squadra, chi cade e dove, round contro guardiani e boss.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true });
// Per tarare senza toccare i dati: MOLT='{"orso":[1.5,1.2,0.8]}' moltiplica vita, attacco e scudo di quei nemici
for (const [id, [vita, attacco, cupola = 1]] of Object.entries(JSON.parse(process.env.MOLT || '{}'))) { DATI.nemici[id].vita *= vita; DATI.nemici[id].attacco *= attacco; DATI.nemici[id].cupola *= cupola; }
const MONETA = process.env.MONETA !== '0';   // MONETA=0: nel Pozzo nessuno esprime desideri
const R = creaRegole(DATI), G = R.dati, idRegioni = Object.keys(DATI.regioni), r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

const ALTERNATIVE = Object.keys(G.gear).filter(id => G.gear[id].dopoGilda);
const { HEALER = 'chierica', ULTI } = process.env;   // chi cura nella squadra della storia, e con quale ulti: HEALER=prefica ULTI=bloodCurse
function progressi(regione, casoArmi) {
  const [caso, ...armi] = casoArmi.split('+');
  const p = R.nuoviProgressi(), fatte = idRegioni.slice(0, idRegioni.indexOf(regione)), aperti = Object.keys(G.nodi).filter(id => !G.nodi[id].regione || fatte.includes(G.nodi[id].regione));
  const massimo = DATI.regioni[regione].livelloMassimo, prima = DATI.regioni[fatte.at(-1)].livelloMassimo, metà = caso === 'metà';
  for (const id of fatte) p.completate[id] = 1;
  const livello = { arrivo: prima, metà: Math.round((prima + massimo) / 2) }[caso] || massimo;
  p.gilda = Object.keys(DATI.gilda.personaggi);
  for (const id of Object.keys(G.gear)) if (G.gear[id].iniziale) p.gear[id] = G.gear[id].livelli.filter(l => !l.dopo || p.completate[l.dopo]).length - (metà && G.gear[id].slot !== 'arma' ? 1 : 0);
  for (const id of Object.keys(G.personaggi)) { p.livelli[id] = livello; p.tempra[id] = 3; for (const k of G.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  p.sovratempra = metà ? [] : Object.keys(DATI.personaggi);
  p.nodi = aperti.filter(id => (!metà || !G.nodi[id].piccolo || G.nodi[id].posto[1] % 2 === 0) && (caso !== 'senzaAlberi' || !DATI.gilda.nodi[id]));
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, { dueTratti: 2, tratti: 3 }[caso] || 1));
  for (const id of armi[0] === 'armi' ? ALTERNATIVE : armi) { p.gear[id] = R.livelloMassimo(p, id); if (!p.equip[G.gear[id].per]) p.equip[G.gear[id].per] = { arma: id, armatura: Object.keys(G.gear).find(x => G.gear[x].iniziale && G.gear[x].slot === 'armatura' && G.gear[x].per === G.gear[id].per) }; else R.equipaggia(p, id); }
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute.filter(id => id !== 'assassino' && id !== (HEALER === 'prefica' ? 'chierica' : 'prefica'))) R.scegliRecluta(p, id);
  if (ULTI) p.proprie[HEALER] = ULTI;
  return p;
}
function mossaACaso(s) {
  const id = scegli(G.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)));
  return { skill: id, bersaglio: scegli(R.bersagliValidi(s, id)).id };
}
// Quanto una squadra soffre le resistenze di una metà: la media delle resistenze agli elementi, che contano solo per la gilda
function peso(meta) { const l = meta.nemici; return l.reduce((t, n) => t + ['acqua', 'fulmine', 'natura', 'fuoco'].reduce((x, k) => x + (n.resiste?.[k] || 0), 0) - (n.difesa || 0) * 2, 0) / l.length; }
function schiera(s, scelta) {
  const m = R.mete(s), prima = { storia: 'storia', gilda: 'gilda', acaso: scegli(['storia', 'gilda']) }[scelta] || ((m[0].guscio || (!m[1].guscio && peso(m[0]) < peso(m[1]))) === (scelta === 'giusta') ? 'gilda' : 'storia');
  if (s.schiera.meta === 0 && s.schiera.prima !== prima) R.scambiaMete(s);
}
function gioca({ regione, caso, giocatore, scelta }, t) {
  const p = progressi(regione, caso), s = R.iniziaRun(p, Math.floor(r() * 1e9), false, regione), quanto = giocatore === 'medio' ? 0.5 : 0, piani = DATI.regioni[regione].piani;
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
    const chi = s.eroi, u = ['avanza', 'azione'].includes(s.fase) && r() >= quanto && R.ultiAutomatica(s);
    if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'azione') { const d = MONETA && R.desiderioAutomatico(s); if (d) { R.desidera(s, d); t.monete++; } const m = r() < quanto ? mossaACaso(s) : R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else R.scegliBuff(s, scegli(s.offerta));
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
  for (const caso of casi.split(',')) for (const giocatore of giocatori.split(',')) for (const scelta of scelte.split(',')) righe.push({ regione, caso, giocatore, scelta });
  const quanti = require('node:os').cpus().length, pc = ([a, b]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(4);
  Promise.all(Array.from({ length: quanti }, () => new Promise((ok, no) => new Worker(__filename, { workerData: { righe, quante: Math.ceil(quante / quanti) } }).on('message', ok).on('error', no)))).then(tutti => righe.forEach((x, i) => {
    const t = tutti.reduce((a, b) => unisci(a, b[i]), nuovo());
    console.log(`${x.caso.padEnd(22)}${x.giocatore.padEnd(6)}${x.scelta.padEnd(10)}guardiani ${pc(t.guardiano)}  boss ${pc(t.boss)}  run ${pc([t.boss[0], t.run])}  oro ${Math.round(t.oro / t.run)}  monete ${(t.monete / t.run).toFixed(1)}  persa storia ${pc(t.persa.storia)} gilda ${pc(t.persa.gilda)}  cade ${JSON.stringify(t.cade)}`);
    console.log('    ' + Object.entries(t.metà).sort().map(([k, v]) => `${k} ${pc(v).trim()}`).join(', ') + '; round ' + Object.entries(t.round).sort().map(([k, [a, b]]) => `${k} ${(a / b).toFixed(1)}`).join(', '));
  }));
} else parentPort.postMessage(workerData.righe.map(x => { const t = nuovo(); for (let i = 0; i < workerData.quante; i++) gioca(x, t); return t; }));
