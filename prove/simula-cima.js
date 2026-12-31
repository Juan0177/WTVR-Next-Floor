// Bilanciamento della cima, l'ultima zona: node prove/simula-cima.js [run per riga, predefinito 200] [giocatori] [casi] [squadre] [lavoratori, predefinito 2]
// Giocatori: giocano tutti con le mosse di Auto e fermano la barra come il bravo di simula-giardino.js; cambia chi fanno pagare.
//   rispetta: chi deve, scelto da R.pagaAutomatica tra quelli a cui tocca. turno: chi deve, ma il primo in fila, senza guardare i colpi del round.
//   ignora: sempre il tank, se c'è ed è in piedi, se no chi ha più vita. acaso: uno qualunque. medio: come rispetta, ma metà delle mosse sono a caso.
// Casi: tutto ha comprato tutto quello che c'è dopo aver finito Casa (livello massimo, gear, forgia, skill tree, tre tratti a testa).
//   metà ha metà dei nodi piccoli, le armature di prima, due livelli in meno, niente sovratempra e un tratto a testa: come in simula-giardino.js.
// Squadre: con tre lettere si sale in cinque, con John e Jane in un turno solo, come nel gioco; con due in quattro, ognuno con il suo turno, come prima. GUIDA=lei: il protagonista è Jane. Le lettere sono tra C (Clara), F (Fosca), R (Rocco), L (Livia), B (Brando), E (Elio), G (Gualtiero), T (Ettore), M (Ivo), Z (Zaira).
//   CR cure e tank; CE cure e chi para; CL cure e spalla; RB tank e danni nel tempo, niente cure; EB chi para e danni nel tempo, niente cure; FR Fosca e tank.
// Un piano perso si rigioca da capo com'era quando ci si è entrati, fino a cinque volte, e poi si passa lo stesso, con i nemici quasi senza vita e la squadra almeno a metà della sua: così alla Torre arrivano tutte le run, e una squadra debole pesa quanto le altre. Nelle percentuali conta solo la prima prova di ogni piano.
// Per ogni riga: prove vinte ai piani 1, 2, dal Portinaio e dalla Torre; run finite senza perdere mai; dove si cade alla prima prova (piano, o piano/barra contro i capi); round; errori, cioè round pagati da chi non doveva; premi.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true });
const premio = require('./premio');
// Per tarare senza toccare i dati: MOLT='{"torre":[1.5,1.2,1]}' moltiplica vita, attacco e velocità di quei nemici, REGOLA='{"torre":{"cresce":0.5}}' cambia la loro regola, GENERALI='{"cresce":0.3}' i numeri dei nemici normali
for (const [id, [vita, attacco, velocita = 1]] of Object.entries(JSON.parse(process.env.MOLT || '{}'))) { const n = DATI.nemici[id], k = n.regola || n; n.vita *= vita; n.attacco *= attacco; n.velocita *= velocita; k.uguali *= attacco; }
for (const [id, regola] of Object.entries(JSON.parse(process.env.REGOLA || '{}'))) Object.assign(DATI.nemici[id].regola, regola);
Object.assign(DATI.generali.quote, JSON.parse(process.env.GENERALI || '{}'));
// TORRE='{"vita":1.1,"danno":1.1}' prova un altro rinforzo per tutta la zona
if (process.env.TORRE) DATI.regioni.cima.torre = JSON.parse(process.env.TORRE);
const R = creaRegole(DATI), D = R.dati, r = Math.random, scegli = l => l[Math.floor(r() * l.length)], idRegioni = Object.keys(DATI.regioni), REGIONE = 'cima', piani = DATI.regioni[REGIONE].piani;
const LETTERE = { C: 'chierica', F: 'prefica', R: 'pietra', L: 'gladiatrice', B: 'fuochista', E: 'assassino', G: 'carceriere', T: 'cerusico', M: 'macellaio', Z: 'cartomante' }, LOTTA = ['avanza', 'azione', 'parata', 'paga'], TENTATIVI = 5;

// SUBSTAT=alte: tutte le substat al grado più alto, quelle che servono al ruolo. Senza, quelle che ogni pezzo ha da subito
const SUBSTAT = { healer: ['ricarica', 'cure', 'vita'], tank: ['vita', 'ricarica', 'velocita'], altri: ['critico', 'critDanno', 'attacco'] };
function progressi(caso, squadra) {
  const p = R.nuoviProgressi(), fatte = idRegioni.slice(0, idRegioni.indexOf(REGIONE)), metà = caso === 'metà', livello = DATI.regioni[REGIONE].livelloMassimo - (metà ? 2 : 0), aperto = x => !x || fatte.includes(x);
  for (const id of fatte) p.completate[id] = 1;
  for (const id in DATI.gear) if (D.gear[id].iniziale) { const n = D.gear[id].livelli.filter(l => aperto(l.dopo)).length; p.gear[id] = metà && D.gear[id].slot === 'armatura' ? require('./gear-vecchio').tappaPrima(DATI, id, n) : n; }
  for (const id in DATI.personaggi) { p.livelli[id] = livello; p.tempra[id] = D.forgia.livelli.length; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  p.sovratempra = metà ? [] : Object.keys(DATI.personaggi);
  p.nodi = Object.keys(DATI.nodi).filter(id => aperto(D.nodi[id].regione) && (!metà || !D.nodi[id].piccolo || D.nodi[id].posto[1] % 2 === 0));
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, metà ? 1 : 3));
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || R.comprabile(id));
  if (squadra.length > 2) p.liberato = 'lei';   // da quando è tornato chi mancava: tre compagni, e il turno in due
  p.guida = process.env.GUIDA || p.guida;
  for (const x of squadra) if (!R.scegliRecluta(p, LETTERE[x])) throw new Error('non entra ' + x);
  if (process.env.SUBSTAT === 'alte') for (const id in p.equip) for (const g of Object.values(p.equip[id]).filter(g => p.gear[g] > 0)) p.substat[g] = { righe: (SUBSTAT[D.personaggi[id].ruolo] || SUBSTAT.altri).map(k => [k, D.substat.gradi.length - 1]), mancati: 0 };
  return p;
}
function paga(s, chi) {
  const { possono, quanti, conti } = s.quote, eroi = possono.map(id => s.eroi.find(e => e.id === id));
  if (chi === 'ignora') return [...eroi].sort((a, b) => (D.personaggi[b.id].ruolo === 'tank') - (D.personaggi[a.id].ruolo === 'tank') || b.pv - a.pv).slice(0, quanti).map(e => e.id);
  if (chi === 'acaso') return [...possono].sort(() => r() - 0.5).slice(0, quanti);
  if (chi === 'turno') return [...possono].sort((a, b) => conti[a] - conti[b]).slice(0, quanti);
  return R.pagaAutomatica(s);
}
const difende = () => { const x = r(); return x < 0.28 ? 'perfetta' : x < 0.97 ? 'blocco' : 'fallita'; };
function mossaACaso(s) {
  const skill = scegli(D.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)));
  return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
}
function gioca({ giocatore: chi, caso, squadra }, t) {
  let s = R.iniziaRun(progressi(caso, squadra), Math.floor(r() * 1e9), false, REGIONE), entrata = null, volte = 0, regalo = false, pulita = true, round = 0;
  const acaso = chi === 'medio' ? 0.5 : 0;
  for (let i = 0; R.inCorso(s); i++) {
    if (i > 50000) throw new Error('run infinita');
    const piano = s.piano;
    if (LOTTA.includes(s.fase) && entrata?.piano !== piano) { entrata = { piano, s: structuredClone(s) }; volte = 0; regalo = false; round = s.roundPrecedenti; }
    const lotta = LOTTA.includes(s.fase), u = ['avanza', 'azione'].includes(s.fase) && r() >= acaso && R.ultiAutomatica(s);
    let ev = [];
    if (regalo) { for (const n of s.nemici) n.pv = Math.min(n.pv, Math.round(n.pvMax * 0.02)); for (const e of s.eroi) if (!e.preso && !e.panca) e.pv = Math.max(e.pv, Math.round(e.pvMax / 2)); }
    if (u) ev = R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'paga') { ev = R.scegliPaga(s, paga(s, chi)); if (!ev) throw new Error('non può pagare'); t.paga[1]++; if (s.quote.avanzo) t.paga[0]++; }
    else if (s.fase === 'avanza') ev = R.avanza(s);
    else if (s.fase === 'azione') { const m = r() < acaso ? mossaACaso(s) : R.sceltaAutomatica(s); ev = R.esegui(s, m.skill, m.bersaglio); if (!ev) throw new Error('mossa rifiutata ' + m.skill); }
    else if (s.fase === 'parata') ev = R.risolviParata(s, difende());
    else if (s.fase === 'buff') premio(R, s, scegli(s.offerta));
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    t.premi += ev.filter(x => x.tipo === 'premioRegola').length;
    if (!lotta || LOTTA.includes(s.fase)) continue;
    const vinto = s.fase !== 'sconfitta', x = t.piani[piano] ??= [0, 0];
    if (!volte) { x[1]++; if (vinto) x[0]++; }
    if (vinto && regalo) continue;
    if (vinto) { const q = t.round[piano] ??= [0, 0]; q[0] += s.roundPrecedenti - round; q[1]++; continue; }
    pulita = false;
    const n = s.nemici.find(n => D.nemici[n.tipo].capo), k = n ? `${piano}/${n.barra}` : piano;
    if (volte > 20) throw new Error(`fermi al piano ${piano}`);
    if (!volte) t.cade[k] = (t.cade[k] || 0) + 1;
    if (piano < piani.length) regalo = ++volte >= TENTATIVI, s = Object.assign(structuredClone(entrata.s), { seme: Math.floor(r() * 1e9) });
  }
  t.run[1]++; if (pulita && s.fase === 'vittoria') t.run[0]++;
}
const nuovo = () => ({ run: [0, 0], piani: {}, round: {}, cade: {}, paga: [0, 0], premi: 0 });
function unisci(a, b) { for (const k in b) if (typeof b[k] === 'object') a[k] = unisci(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]); else a[k] = (a[k] || 0) + b[k]; return a; }
if (!isMainThread) parentPort.postMessage(workerData.righe.map(x => { const t = nuovo(); for (let i = 0; i < workerData.quante; i++) gioca(x, t); return t; }));
else if (require.main === module) {
  const [quante = 200, giocatori = 'rispetta,ignora', casi = 'metà,tutto', squadre = 'CRL,CRE,CEL,CLB,RBE,FRL', quanti = 2] = process.argv.slice(2), righe = [];
  for (const caso of casi.split(',')) for (const giocatore of giocatori.split(',')) for (const squadra of squadre.split(',')) righe.push({ giocatore, caso, squadra });
  const pc = ([a, b] = [0, 0]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(4), somme = {};
  Promise.all(Array.from({ length: +quanti }, () => new Promise((ok, no) => new Worker(__filename, { workerData: { righe, quante: Math.ceil(quante / quanti) } }).on('message', ok).on('error', no)))).then(tutti => {
    righe.forEach((x, i) => {
      const t = tutti.reduce((a, b) => unisci(a, b[i]), nuovo()), k = `${x.caso} ${x.giocatore}`;
      somme[k] = unisci(somme[k] || nuovo(), t);
      console.log(`${x.caso.padEnd(6)}${x.giocatore.padEnd(9)}${x.squadra}  piani ${pc(t.piani[1])} ${pc(t.piani[2])}  portinaio ${pc(t.piani[3])}  torre ${pc(t.piani[5])}  run ${pc(t.run)}  round ${Object.entries(t.round).map(([k, [a, b]]) => `${k}:${(a / b).toFixed(1)}`).join(' ')}  errori ${pc(t.paga).trim()}  premi ${(t.premi / t.run[1]).toFixed(1)}  cade ${Object.entries(t.cade).map(([k, n]) => `${k}:${n}`).join(' ')}`);
    });
    for (const [k, t] of Object.entries(somme)) console.log(`${k.padEnd(19)} piani ${pc(t.piani[1])} ${pc(t.piani[2])}  portinaio ${pc(t.piani[3])}  torre ${pc(t.piani[5])}  run ${pc(t.run)}`);
  });
}
module.exports = { R, progressi, gioca, nuovo };
