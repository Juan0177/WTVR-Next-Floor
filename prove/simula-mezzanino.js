// Bilanciamento del Mezzanino: node prove/simula-mezzanino.js [run per riga, predefinito 20, meno di un minuto] [giocatori] [casi] [squadre] [lavoratori, predefinito 2]
// In squadra c'è un protagonista solo, l'altro è con l'Entità. Giocano tutti con le mosse di Auto e fermano la barra come il bravo di simula-giardino.js; cambia se finiscono le mosse aperte.
//   rispetta: le finisce come Auto. medio: come rispetta, ma metà delle mosse sono a caso. ignora: gioca come se la regola non ci fosse, e ne finisce qualcuna per caso.
// Casi: come in simula-cima.js, ma con quello che c'è dopo aver finito il Pozzo.
// Squadre: J (John) o N (Jane), che è la guida, e tre compagni: C (Clara), F (Fosca), R (Rocco), L (Livia), B (Brando), E (Elio), G (Gualtiero), T (Ettore), M (Ivo), Z (Zaira). Quassù si sale in quattro. Dopo i due punti la ulti in solitaria della guida, se no la prima: JCRL:chiResta. SOLA='chiResta,fiatoSospeso' la cambia a tutte.
// Un piano perso si passa lo stesso, rifatto da come ci si era entrati ma con i nemici a un filo di vita: così all'Entità arrivano tutte le run. Nelle percentuali conta solo la prima prova di ogni piano.
// PIANI='5' gioca davvero solo quei piani, e gli altri li passa così: per tarare in fretta.
// Per ogni riga: prove vinte ai piani 1, 2, dalla Guardarobiera e dall'Entità; dove si cade contro i capi (piano/barra); round; mosse finite su quelle che contano; quante volte il corrotto è andato in ginocchio, per run.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true });
const premio = require('./premio');
// Per tarare senza toccare i dati: MOLT='{"entita":[1.5,1.2,1]}' moltiplica vita, attacco e velocità di quei nemici, REGOLA='{"entita":{"cresce":0.5}}' cambia la loro regola, AZIONI='{"ultimoGancio":{"molt":2}}' le loro mosse
for (const [id, [vita, attacco, velocita = 1]] of Object.entries(JSON.parse(process.env.MOLT || '{}'))) { const n = DATI.nemici[id], k = n.regola || n; n.vita *= vita; n.attacco *= attacco; n.velocita *= velocita; k.uguali *= attacco; }
for (const [id, regola] of Object.entries(JSON.parse(process.env.REGOLA || '{}'))) Object.assign(DATI.nemici[id].regola, regola);
for (const [id, azione] of Object.entries(JSON.parse(process.env.AZIONI || '{}'))) Object.assign(DATI.azioniNemici[id], azione);
const R = creaRegole(DATI), D = R.dati, r = Math.random, scegli = l => l[Math.floor(r() * l.length)], idRegioni = Object.keys(DATI.regioni), REGIONE = 'mezzanino', piani = DATI.regioni[REGIONE].piani;
const LETTERE = { J: 'lui', N: 'lei', C: 'chierica', F: 'prefica', R: 'pietra', L: 'gladiatrice', B: 'fuochista', E: 'assassino', G: 'carceriere', T: 'cerusico', M: 'macellaio', Z: 'cartomante' }, LOTTA = ['avanza', 'azione', 'parata'], DAVVERO = (process.env.PIANI || '1,2,3,5').split(',').map(Number);

function progressi(caso, scelta) {
  const [squadra, ulti = (process.env.SOLA || '').split(',').find(id => D.ulti[id]?.di === LETTERE[scelta[0]])] = scelta.split(':');
  const p = R.nuoviProgressi(), fatte = idRegioni.slice(0, idRegioni.indexOf(REGIONE)), metà = caso === 'metà', livello = DATI.regioni[REGIONE].livelloMassimo - (metà ? 2 : 0), aperto = x => !x || fatte.includes(x);
  for (const id of fatte) p.completate[id] = 1;
  p.stampede.vinte = 1;                       // apre le ulti in solitaria
  for (const id in DATI.gear) if (D.gear[id].iniziale) { const n = D.gear[id].livelli.filter(l => aperto(l.dopo)).length; p.gear[id] = metà && D.gear[id].slot === 'armatura' ? require('./gear-vecchio').tappaPrima(DATI, id, n) : n; }
  for (const id in DATI.personaggi) { p.livelli[id] = livello; p.tempra[id] = D.forgia.livelli.length; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  p.sovratempra = metà ? [] : Object.keys(DATI.personaggi);
  p.nodi = Object.keys(DATI.nodi).filter(id => aperto(D.nodi[id].regione) && (!metà || !D.nodi[id].piccolo || D.nodi[id].posto[1] % 2 === 0));
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, metà ? 1 : 3));
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || R.comprabile(id));
  p.guida = LETTERE[squadra[0]];
  for (const x of squadra.slice(1)) p[D.personaggi[LETTERE[x]].ruolo] = LETTERE[x];
  if (!R.rapisci(p)) throw new Error('nessuno da rapire');   // l'altro è con l'Entità
  if (ulti && !R.scegliPropria(p, p.guida, ulti)) throw new Error('ulti non sua: ' + ulti);
  return require('./maxati').seServe(R, p);   // SUBSTAT=alte: pg maxati
}
const comincia = (p, seme) => R.iniziaRun(p, seme, false, REGIONE);
const difende = () => { const x = r(); return x < 0.28 ? 'perfetta' : x < 0.97 ? 'blocco' : 'fallita'; };
function mossaACaso(s) {
  const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(k => !R.blocco(s, k)));
  return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
}
const sfinisce = s => { for (const n of s.nemici) Object.assign(n, { pv: 1, pvMax: 1, scudo: 0, attesa: 1e4, ...(D.nemici[n.tipo].barre && { barra: D.nemici[n.tipo].barre }) }); return s; };
const finta = s => (s.apertura ? { ...s, apertura: { ...s.apertura, fatta: true } } : s);   // chi la ignora non la vede
function gioca({ giocatore: chi, caso, squadra }, t) {
  let s = comincia(progressi(caso, squadra), Math.floor(r() * 1e9)), entrata = null, volte = 0, pulita = true, round = 0;
  const acaso = chi === 'medio' ? 0.5 : 0, vede = x => (chi === 'ignora' ? finta(x) : x);
  for (let i = 0; R.inCorso(s); i++) {
    if (i > 50000) throw new Error('run infinita');
    const piano = s.piano;
    if (LOTTA.includes(s.fase) && entrata?.piano !== piano) { if (!DAVVERO.includes(piano)) sfinisce(s); entrata = { piano, s: structuredClone(s) }; volte = 0; round = s.roundPrecedenti; }
    const lotta = LOTTA.includes(s.fase), u = ['avanza', 'azione'].includes(s.fase) && r() >= acaso && R.ultiAutomatica(vede(s));
    let ev = [];
    if (u) ev = R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') ev = R.avanza(s);
    else if (s.fase === 'azione') { const m = r() < acaso ? mossaACaso(s) : R.sceltaAutomatica(vede(s)); ev = R.esegui(s, m.skill, m.bersaglio); if (!ev) throw new Error('mossa rifiutata ' + m.skill); }
    else if (s.fase === 'parata') ev = R.risolviParata(s, difende());
    else if (s.fase === 'buff') premio(R, s, scegli(s.offerta));
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    for (const x of ev) { if (x.tipo === 'chiusa') { t.mosse[0]++; t.mosse[1]++; } if (x.tipo === 'lasciata') t.mosse[1]++; if (x.tipo === 'sfuma') t.sfuma++; if (x.tipo === 'inginocchia') t.ginocchia++; }
    if (!lotta || LOTTA.includes(s.fase)) continue;
    const vinto = s.fase !== 'sconfitta', x = t.piani[piano] ??= [0, 0];
    if (!volte) { x[1]++; if (vinto) x[0]++; }
    if (vinto) { if (!volte) { const q = t.round[piano] ??= [0, 0]; q[0] += s.roundPrecedenti - round; q[1]++; } continue; }
    pulita = false;
    const n = s.nemici.find(n => D.nemici[n.tipo].capo), k = n ? `${piano}/${n.barra}` : piano;
    t.cade[k] = (t.cade[k] || 0) + 1;
    if (piano === piani.length) return t.run[1]++;
    volte++;
    s = sfinisce(Object.assign(structuredClone(entrata.s), { seme: Math.floor(r() * 1e9) }));
  }
  t.run[1]++; if (pulita && s.fase === 'vittoria') t.run[0]++;
}
const nuovo = () => ({ run: [0, 0], piani: {}, round: {}, cade: {}, mosse: [0, 0], sfuma: 0, ginocchia: 0 });
function unisci(a, b) { for (const k in b) if (typeof b[k] === 'object') a[k] = unisci(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]); else a[k] = (a[k] || 0) + b[k]; return a; }
if (!isMainThread) parentPort.postMessage(workerData.righe.map(x => { const t = nuovo(); for (let i = 0; i < workerData.quante; i++) gioca(x, t); return t; }));
else if (require.main === module) {
  const [quante = 20, giocatori = 'rispetta,ignora', casi = 'metà,tutto', squadre = 'JCRL:chiResta,JFRL:ancoraInPiedi,JCRB:fiancoVuoto,JFRE:chiResta,NCRL:fiatoSospeso,NFRL:frecciaPerDue,NCRB:unaDopoLaltra,NFRE:fiatoSospeso', quanti = 2] = process.argv.slice(2), righe = [];
  for (const caso of casi.split(',')) for (const giocatore of giocatori.split(',')) for (const squadra of squadre.split(',')) righe.push({ giocatore, caso, squadra });
  const pc = ([a, b] = [0, 0]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(4), somme = {};
  Promise.all(Array.from({ length: +quanti }, () => new Promise((ok, no) => new Worker(__filename, { workerData: { righe, quante: Math.ceil(quante / quanti) } }).on('message', ok).on('error', no)))).then(tutti => {
    righe.forEach((x, i) => {
      const t = tutti.reduce((a, b) => unisci(a, b[i]), nuovo()), k = `${x.caso} ${x.giocatore}`;
      somme[k] = unisci(somme[k] || nuovo(), t);
      console.log(`${x.caso.padEnd(6)}${x.giocatore.padEnd(9)}${x.squadra.padEnd(19)} piani ${pc(t.piani[1])} ${pc(t.piani[2])}  guardarobiera ${pc(t.piani[3])}  entità ${pc(t.piani[5])}  round ${Object.entries(t.round).map(([k, [a, b]]) => `${k}:${(a / b).toFixed(1)}`).join(' ')}  finite ${pc(t.mosse)}  ginocchio ${(t.ginocchia / t.run[1]).toFixed(1)}  cade ${Object.entries(t.cade).map(([k, v]) => `${k}:${v}`).join(' ')}`);
    });
    for (const [k, t] of Object.entries(somme)) console.log(`${k.padEnd(16)} run ${t.run[1]}  piani ${pc(t.piani[1])} ${pc(t.piani[2])}  guardarobiera ${pc(t.piani[3])}  entità ${pc(t.piani[5])}  tutte senza perdere ${pc(t.run)}  finite ${pc(t.mosse)}`);
  });
}
module.exports = { R, progressi, comincia, gioca, nuovo };
