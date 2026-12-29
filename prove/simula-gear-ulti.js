// Bilanciamento del gear per le ulti: node prove/simula-gear-ulti.js [run per riga, predefinito 200] [solo questi personaggi o questi pezzi, separati da virgole, oppure "insieme"] [regione, predefinita tribunale] [giocatore, predefinito medio] [finita: la zona era già battuta e segue la squadra, solo per la storia]
// Per ogni pezzo la stessa squadra con la ulti a cui serve, tre volte: con il gear normale, con il pezzo di un boss (per la gilda l'arma alternativa) e con il pezzo per la ulti. Deve valere più del normale, e circa quanto quello del boss.
// "insieme": tutta la squadra con pezzi normali, dei boss o per le ulti. Per ogni caso: guardiano / boss battuti.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole, misura, conCompagni, CASI, SQUADRE } = require('./simula'), gilda = require('./simula-gilda');
const R = creaRegole(DATI), D = R.dati, idRegioni = Object.keys(DATI.regioni), pc = x => (Number.isFinite(x) ? Math.round(x * 100) : '-').toString().padStart(3);
const CON = { lui: ['C+R+L', 'C+B+E'], lei: ['C+R+L', 'C+B+E'], chierica: ['C+R+L', 'C+B+E'], pietra: ['C+R+L', 'R+B+E'], gladiatrice: ['C+R+L', 'L+B+E'], fuochista: ['C+B+E', 'L+B+E'], assassino: ['C+B+E', 'L+B+E'] };
const PEZZI = Object.keys(D.gear).filter(id => D.gear[id].come), dellaGilda = id => id in DATI.gilda.personaggi;
// L'ultimo pezzo dei boss già battuti per quel posto: quello che di solito si indossa
const delBoss = (per, slot, regione) => Object.keys(D.gear).filter(g => D.gear[g].per === per && D.gear[g].slot === slot && idRegioni.indexOf(D.gear[g].unico) < idRegioni.indexOf(regione) && D.gear[g].unico).at(-1);
const alternativa = per => Object.keys(D.gear).find(g => D.gear[g].dopoGilda && D.gear[g].per === per);

function caso({ ulti, squadra, pezzi, nome, quante, regione, finita }) {
  if (!squadra) {
    const t = { guardiano: [0, 0], boss: [0, 0] };
    for (let i = 0; i < quante; i++) { const x = gilda.gioca(regione, Object.keys(DATI.gilda.personaggi), nome === 'auto' ? 0 : 0.5, [], ulti, pezzi); for (const k in t) x[k].forEach((v, j) => { t[k][j] += v; }); }
    return `${pc(t.guardiano[0] / t.guardiano[1])} /${pc(t.boss[0] / t.boss[1])}`;
  }
  const casi = CASI(R, regione), p = casi['tutto + 1 tratto'] || casi.tutto, { coppia, ...proprie } = ulti;
  Object.assign(p, { proprie }, coppia && { ulti: coppia });
  for (const id of idRegioni.slice(0, idRegioni.indexOf(regione) + (finita ? 1 : 0))) p.completate[id] = 1;
  for (const g of pezzi) { p.gear[g] = R.livelloMassimo(p, g) || 1; if (!R.equipaggia(p, g)) throw new Error('non si indossa: ' + g); }
  const { piani } = misura(R, conCompagni(p, squadra), nome, quante, regione);
  return `${pc(piani[4])} /${pc(piani[9])}`;
}
function lavoriDi(solo, regione, comuni) {
  const righe = [], finite = idRegioni.slice(0, idRegioni.indexOf(regione)), pronto = g => finite.includes(D.gear[g].da) || dellaGilda(D.gear[g].per) && D.gear[g].da === regione;
  for (const g of PEZZI.filter(g => pronto(g) && (!solo || solo.includes(D.gear[g].per) || solo.includes(g)))) {
    const { per, slot, ulti } = D.gear[g], sua = ulti && (D.ulti[ulti].torna ?? ulti), porta = ulti ? { [D.ulti[sua].di || 'coppia']: sua } : {};
    const altro = slot === 'arma' && dellaGilda(per) ? alternativa(per) : delBoss(per, slot, regione);
    for (const squadra of dellaGilda(per) ? [null] : CON[per]) righe.push({ nome: `${per.padEnd(12)}${g.padEnd(21)}${(ulti || 'in due').padEnd(16)}${(squadra || 'gilda').padEnd(6)}`, casi: [[], altro && [altro], [g]].map(pezzi => pezzi && { ulti: porta, squadra, pezzi, ...comuni }) });
  }
  if (solo && !solo.includes('insieme')) return righe;
  // Tutti insieme: ognuno con l'arma o l'armatura della ulti che porta, e nell'altro posto quella per le ulti in due, se è libero
  const vestiti = (ids, scelte) => ids.flatMap(per => {
    const suoi = PEZZI.filter(g => pronto(g) && D.gear[g].per === per), sua = suoi.find(g => D.gear[g].ulti && (scelte[per] ?? scelte.coppia) === (D.ulti[D.gear[g].ulti].torna ?? D.gear[g].ulti)), due = suoi.find(g => D.gear[g].inDue && D.gear[g].slot !== D.gear[sua]?.slot);
    return [sua, due].filter(Boolean);
  });
  const boss = ids => ids.flatMap(per => ['arma', 'armatura'].map(slot => (dellaGilda(per) ? slot === 'arma' && alternativa(per) : delBoss(per, slot, regione)))).filter(Boolean), sei = Object.keys(DATI.gilda.personaggi);
  // Con i pezzi per le ulti, dove non ce n'è uno si tiene quello del boss
  const conBoss = (ids, scelte) => { const v = vestiti(ids, scelte); return [...boss(ids).filter(b => !v.some(g => D.gear[g].per === D.gear[b].per && D.gear[g].slot === D.gear[b].slot)), ...v]; };
  for (const squadra of ['C+R+L', 'C+B+E', 'R+B+E', 'L+B+E']) for (const coppia of ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'schiena', 'promessa']) {
    const ids = ['lui', 'lei', ...SQUADRE[squadra]], scelte = { coppia, ...Object.fromEntries(SQUADRE[squadra].map(id => [id, R.ultiDi(id)])) };
    righe.push({ nome: `insieme     ${squadra.padEnd(7)}${coppia.padEnd(36)}`, casi: [[], boss(ids), conBoss(ids, scelte)].map(pezzi => ({ ulti: scelte, squadra, pezzi, ...comuni })) });
  }
  const prime = Object.fromEntries(sei.map(id => [id, R.ultiDi(id)]));
  righe.push({ nome: 'insieme     gilda'.padEnd(55), casi: [[], boss(sei), conBoss(sei, prime)].map(pezzi => ({ ulti: prime, squadra: null, pezzi, ...comuni })) });
  return righe;
}
if (!isMainThread && workerData?.gearUlti) parentPort.on('message', l => parentPort.postMessage(caso(l)));
else if (require.main === module) {
  const [quante = 200, solo, regione = 'tribunale', nome = 'medio', finita] = process.argv.slice(2), righe = lavoriDi(solo?.split(','), regione, { nome, quante: Number(quante), regione, finita: !!finita });
  console.log(`${''.padEnd(55)}normale   boss      ulti   (guardiano / boss, ${regione}, ${nome}, ${quante} run)`);
  const lavori = righe.flatMap((r, i) => r.casi.map((c, j) => ({ i, j, c }))).filter(l => l.c), esiti = righe.map(r => r.casi.map(c => c && undefined));
  let prossimo = 0, stampate = 0;
  for (let n = 0; n < Math.min(require('node:os').availableParallelism(), lavori.length); n++) {
    const w = new Worker(__filename, { workerData: { gearUlti: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage((mio = lavori[prossimo++]).c) : w.terminate());
    w.on('error', e => { throw e; });
    w.on('message', testo => { esiti[mio.i][mio.j] = testo; while (righe[stampate]?.casi.every((c, j) => !c || esiti[stampate][j])) { console.log(righe[stampate].nome + righe[stampate].casi.map((c, j) => (c ? esiti[stampate][j] : ' -  /  -').padEnd(10)).join('')); stampate++; } dai(); });
    dai();
  }
}
