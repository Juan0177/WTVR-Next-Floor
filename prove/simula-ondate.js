// Bilanciamento dei Sotterranei: node prove/simula-ondate.js [discese per caso, predefinito 1000] [regione dove si è arrivati, predefinite tutte] [solo questi giocatori, separati da virgole]
// Chi gioca rilancia sempre. Per ogni ondata: quanti la vincono tra chi la comincia. Poi, fermandosi all'ondata che rende di più: quale, e quanto oro, medaglie e pergamene
// porta in media ogni discesa e ogni 100 round, contando anche chi muore. torre: lo stesso party che fa una run dal piano 1, oro ogni 100 round: medaglie e pergamene lì arrivano solo la prima volta.
// I nemici, il bottino e il miniboss sono quelli dell'ultima regione finita, cioè la prima di quella dove si è arrivati. Con FINITA=1 davanti è finita anche quella.
// Con LIBERATO=dopo davanti si gioca dopo la liberazione, nel Pozzo con tutto comprato: John e Jane con un turno in due e tre compagni, poi la gilda in quattro. LIBERATO=prima: la stessa cosa in sei, per confronto. Vedi prove/carica.js
const { DATI, creaRegole, gioca, para, conCompagni, CASI, GIOCATORI, SEGUE } = require('./simula');
const { LIBERATO, liberati, gildaCresciuta, seiGilda } = require('./carica'), { compraSala } = require('./simula-sala');
const { FINITA = LIBERATO ? 1 : 0 } = process.env, ULTIMA = 14, REGIONI = Object.keys(DATI.regioni), CASI_DI = { cripta: ['niente', 'metà', 'tutto'], castello: ['arrivo', 'metà', 'tutto'], giardino: ['metà', 'tutto'], pozzo: ['metà', 'tutto'] };
const seme = () => Math.floor(Math.random() * 2 ** 31), pc = x => (Number.isNaN(x) ? '-' : Math.round(x * 100) + '%').padStart(5);

// Round giocati fino alla fine di ogni ondata vinta; morto: quelli dell'ondata persa
function scende(R, p, nome, regione, ids) {
  const s = R.iniziaOndate(liberati(p), seme(), regione, ids), g = GIOCATORI[nome], vinte = [];
  for (let i = 0; i < 50000; i++) {
    if (s.fase === 'sconfitta') return { vinte, morto: R.roundTotali(s) };
    if (s.fase === 'bivio') {
      vinte.push(R.roundTotali(s));
      if (vinte.length === ULTIMA || R.inFondo(s)) return { vinte, morto: null };
      R.rilancia(s);
    } else if (s.fase === 'parata') R.risolviParata(s, para(R, s, nome));
    else {
      const u = g.ulti(R, s);
      if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
      const m = g.mossa(R, s);
      if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
    }
  }
  throw new Error('discesa infinita');
}

function caso(regione, nomeCaso, squadra, nome, n) {
  const R = creaRegole(DATI), gilda = squadra === 'gilda', p = conCompagni(CASI(R, regione)[nomeCaso], gilda ? 'due' : squadra);
  for (const id of REGIONI) p.completate[id] = REGIONI.indexOf(id) < REGIONI.indexOf(regione) + Number(FINITA) ? 1 : 0;
  if (LIBERATO) for (const id in p.vinti) p.vinti[id] = 1;
  else for (const id of REGIONI.slice(0, REGIONI.indexOf(regione) + (nomeCaso === 'tutto' || Number(FINITA) ? 1 : 0))) for (const g of (x => x.gruppi || x.mete.flat())(DATI.regioni[id].piani.find(x => x.raro))) p.vinti[g.nemici[0]] = 1;   // con tutto comprato il guardiano di qui è già caduto
  p.vinti.guardiano = 1;
  const nemici = R.regioneOndate(p);
  if (gilda) { p.quest = 3; gildaCresciuta(R, p, seiGilda(DATI)); p.nodi.push(...Object.keys(DATI.gilda.nodi)); compraSala(R, p); }
  liberati(p); if (nomeCaso === 'tutto') require('./maxati').seServe(R, p);   // SUBSTAT=alte: pg maxati
  const discese = Array.from({ length: n }, () => scende(R, p, nome, nemici, gilda ? R.squadraGilda(p) : null));
  const arrivati = k => discese.filter(d => d.vinte.length >= k).length;
  const ondate = Array.from({ length: ULTIMA }, (_, i) => (i ? arrivati(i) : n) >= 20 && !(i % DATI.ondate.miniboss.ogni === DATI.ondate.miniboss.ogni - 1 && !p.vinti[R.minibossOndata(i + 1)]) ? arrivati(i + 1) / (i ? arrivati(i) : n) : NaN);
  const { oroOndata, materiali = { medaglie: 0, pergamene: 0 } } = DATI.regioni[nemici], volte = Array.from({ length: ULTIMA }, (_, i) => R.bottino({ regione: 'cripta' }, i + 1).oro / DATI.regioni.cripta.oroOndata);
  const rese = ondate.map((_, i) => {
    const k = i + 1, round = discese.reduce((t, d) => t + (d.vinte[i] ?? d.morto), 0) / n, parte = arrivati(k) / n * volte[i];
    return { k, oro: parte * oroOndata, medaglie: parte * materiali.medaglie, pergamene: parte * materiali.pergamene, round };
  }), migliore = rese.reduce((a, b) => (b.oro > a.oro ? b : a));
  let oro = 0, round = 0;            // la stessa squadra nella torre, dove basta quella
  for (let i = 0; i < n / 4 && !R.conMete(regione); i++) {
    const s = gioca(R, R.iniziaRun(JSON.parse(JSON.stringify(p)), seme(), false, regione), nome);
    oro += R.totaleGuadagni(s).oro; round += R.roundTotali(s);
  }
  const cento = (x, r) => (x / r * 100).toFixed(0).padStart(5);
  console.log(regione.slice(0, 8).padEnd(9) + nomeCaso.padEnd(8) + squadra.padEnd(8) + nome.padEnd(8) + ondate.map(pc).join('') +
    `  | si ferma alla ${String(migliore.k).padStart(2)}: ${migliore.oro.toFixed(0).padStart(4)} oro ${migliore.medaglie.toFixed(0).padStart(4)} med ${migliore.pergamene.toFixed(0).padStart(4)} perg in ${migliore.round.toFixed(0).padStart(3)} round | ogni 100: ${cento(migliore.oro, migliore.round)} oro` + (round ? ` | torre: ${cento(oro, round)} oro, ${(4 * oro / n).toFixed(0)} oro a run` : ''));
}

const n = Number(process.argv[2]) || 1000;
console.log(' '.repeat(32) + Array.from({ length: ULTIMA }, (_, i) => String(i + 1).padStart(5)).join(''));
if (LIBERATO) for (const nome of process.argv[4]?.split(',') || ['attento', 'medio', 'auto']) for (const squadra of LIBERATO === 'prima' ? ['C+R+L+B', 'C+R+L+E', 'R+L+B+E', 'gilda'] : ['C+R+L', 'C+R+E', 'C+L+B', 'R+L+E', 'gilda']) caso('pozzo', 'tutto', squadra, nome, n);
else for (const regione of process.argv[3] && process.argv[3] !== 'tutte' ? [process.argv[3]] : REGIONI)
  for (const c of CASI_DI[regione] || ['arrivo', 'metà', 'tutto'])
    for (const nome of process.argv[4]?.split(',') || ['medio', 'auto']) caso(regione, c, { cripta: 'due', fucina: 'tre', osservatorio: 'C+R+L', teatro: 'C+R+L' }[regione] || 'C+R', nome, n);
