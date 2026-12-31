// Bilanciamento delle zone già finite, che seguono la squadra: node prove/simula-adatta.js [run per caso, predefinito 200] [zone separate da virgole, o tutte] [giocatori] [casi a caso per zona, predefinito 8]
// Ogni caso è una squadra a caso con progressi a caso, da chi ha appena finito quella zona a chi le ha finite tutte: livelli, gear, tempra, nodi, tratti, compagni, squadra della gilda.
// Le percentuali sono run finite dal piano 1 al boss: con "attento", che sbaglia una mossa su quattro, devono restare vicine a 60.
// Al posto del numero di casi si può scrivere tutto: ogni combinazione di compagni, con tutto comprato, per chi ha appena finito quella zona e per chi le ha finite tutte, e la gilda, cresciuta e appena assunta.
// tara: node prove/simula-adatta.js tara [casi per zona] [zone] [file] cerca, per ogni caso, di quanto servirebbe moltiplicare i nemici per arrivare a 60, e lo scrive nel file; poi dice per quanto moltiplicare vita e danno di ogni zona. Quando cambiano personaggi o nemici basta tara tutto.
// Con LIBERATO=dopo davanti si gioca dopo la liberazione, John e Jane con un turno in due, in cinque e la gilda in quattro; con LIBERATO=prima gli stessi casi ma in sei e con un turno a testa. Tutto comprato, metà casi della storia e metà della gilda, con HEALER=prefica cura lei: vedi prove/carica.js
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, SEGUE, GIOCATORI, creaRegole, para, truccatore } = require('./simula'), { compraSala } = require('./simula-sala'), { LIBERATO, liberati } = require('./carica');
const premio = require('./premio'), { maxa } = require('./maxati');
const R = creaRegole(DATI), D = R.dati, ZONE = Object.keys(DATI.regioni), r = Math.random, scegli = l => l[Math.floor(r() * l.length)], tra = (a, b) => a + r() * (b - a);
const ALTRO_HEALER = process.env.HEALER === 'prefica' ? 'chierica' : 'prefica';   // solo con LIBERATO: chi non cura nella squadra della storia
const ERRORI = { perfetto: 0, auto: 0, bravo: 0.1, attento: 0.25, medio: 0.5 };

// Chi ha finito le zone fino a "fino". cura: da 0 a 1, quanto ha comprato di quello che c'è. cresciuta: lo stesso per la gilda, che arriva al livello 1 e senza niente
function progressi(fino, cura, chi, cresciuta = 1) {
  const p = R.nuoviProgressi(), fatte = ZONE.slice(0, fino + 1);
  for (const id of fatte) { p.completate[id] = 1; p.scalati[id] = 10; }
  for (const id of Object.keys(p.vinti)) p.vinti[id] = fatte.includes(R.postoCapo(id)?.regione) ? 1 : 0;
  liberati(p);
  const massimo = R.massimoEroi(p), pari = Math.max(1, Math.round(massimo * (0.6 + 0.4 * cura))), gilda = p.completate.tribunale > 0;
  if (gilda) { p.quest = 3; Object.assign(p, R.tuttaLaGilda({ ...p, gilda: [] })); }
  const nuovo = id => Object.hasOwn(DATI.gilda.personaggi, id), quanta = id => (nuovo(id) ? cura * cresciuta : cura);
  for (const id of Object.keys(p.livelli)) { const livello = nuovo(id) ? Math.max(1, Math.round(massimo * cresciuta * (0.6 + 0.4 * cura))) : pari; p.livelli[id] = livello; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = Math.max(1, Math.round(R.massimoSkill(livello) * (0.6 + 0.4 * cura))); }
  for (const id of Object.keys(D.gear)) {                   // di quelli che non si hanno dall'inizio se ne porta qualcuno; almeno un pezzo unico per zona c'è sempre
    const g = D.gear[id], sua = quanta(g.per), massimo = Math.round(R.livelloMassimo(p, id) * (nuovo(g.per) ? cresciuta : 1)), primo = g.unico && fatte.includes(g.unico) && R.uniciDi(g.unico)[0] === id;
    if (g.iniziale || primo || ((g.unico ? fatte.includes(g.unico) : massimo > 0) && r() < sua / 2)) p.gear[id] = Math.max(g.iniziale ? 0 : 1, r() > cura ? g.prime.filter(x => x < massimo).at(-1) ?? 1 : massimo);
    if (p.gear[id] && !g.iniziale && p.equip[g.per] && r() < 0.3) R.equipaggia(p, id);
  }
  if (R.forgiaAperta(p)) for (const id of Object.keys(p.tempra)) p.tempra[id] = Math.round(3 * quanta(id));
  if (R.forgiaAperta(p) && cura > 0.9) p.sovratempra = Object.keys(DATI.personaggi);
  const ramoGilda = ramo => nuovo(ramo) || D.bottega.rami[ramo] === 'gilda', quantoRamo = ramo => (ramoGilda(ramo) ? cura * cresciuta : cura);
  p.nodi = Object.keys(D.nodi).filter(id => R.nodoAperto(p, id) && !(D.nodi[id].ramo in D.bottega.rami) && r() < quantoRamo(D.nodi[id].ramo));
  const prima = p.nodi.length;                              // della sala d'armi una ulti ogni tanto, e i nodi solo di quelle prese
  compraSala(R, p);
  p.ultiComprate = p.ultiComprate.filter(id => r() < quantoRamo(D.ulti[id].di));
  p.nodi = p.nodi.filter((id, i) => i < prima || ((!D.nodi[id].su || p.ultiComprate.includes(D.nodi[id].su)) && r() < quantoRamo(D.nodi[id].ramo)));
  const svegli = Math.min(3, Math.max(0, p.completate.castello + p.completate.tribunale + p.completate.pozzo)) * cura;
  p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, Math.round(svegli)));
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  const posti = R.postiCompagni(p), quanti = chi === 'pochi' ? Math.floor(r() * posti) : posti;
  for (const id of [...p.reclute].sort(() => r() - 0.5).slice(0, quanti)) R.scegliRecluta(p, id);
  for (const id of Object.keys(DATI.personaggi).concat(p.gilda || [])) { const sue = R.ultiAperteDi(p, id); if (sue.length > 1 && r() < 0.4) R.scegliPropria(p, id, scegli(sue)); }
  if (process.env.SUBSTAT ? process.env.SUBSTAT === 'alte' : r() < cura - 0.5) maxa(R, p);   // chi ha comprato tutto, una volta su due ha anche le substat al massimo. SUBSTAT=alte: sempre, SUBSTAT=base: mai
  return p;
}
// Un caso: da dove viene la squadra e chi c'è
function casoCaso(zona) {
  if (LIBERATO) {
    const chi = !R.conMete(zona) && r() < 0.5 ? 'gilda' : 'storia', fino = scegli(['mezzanino', 'casa']), p = progressi(ZONE.indexOf(fino), 1, chi);
    for (const id of p.reclute) R.lasciaRecluta(p, id);
    for (const id of p.reclute.filter(id => id !== ALTRO_HEALER).sort(() => r() - 0.5)) R.scegliRecluta(p, id, false, zona);   // squadra sempre piena
    return { zona, fino, cura: 1, chi, p, ids: chi === 'gilda' ? [...p.gilda].sort(() => r() - 0.5).slice(0, R.postiGilda(p, zona)) : null };
  }
  const z = ZONE.indexOf(zona), fino = z + Math.floor(r() * (ZONE.length - z)), due = R.conMete(zona), cura = scegli([1, 1, tra(0.5, 1), tra(0.3, 1)]);
  const chi = !due && fino >= ZONE.indexOf('tribunale') && r() < 0.35 ? 'gilda' : !due && r() < 0.15 ? 'pochi' : 'storia', p = progressi(fino, cura, chi, scegli(due ? [1, 1, tra(0.7, 1)] : [1, 1, 0, tra(0, 1)]));
  const ids = chi === 'gilda' ? [...p.gilda].sort(() => r() - 0.5).slice(0, r() < 0.6 ? 6 : 3 + Math.floor(r() * 3)) : null;
  return { zona, fino: ZONE[fino], cura, chi, p, ids };
}
// Ogni combinazione di compagni che riempie la squadra, con tutto comprato e il gear normale
const gruppi = (l, n) => (n === 0 ? [[]] : l.length < n ? [] : [...gruppi(l.slice(1), n - 1).map(x => [l[0], ...x]), ...gruppi(l.slice(1), n)]);
function tuttoComprato(zona, fino, compagni, cresciuta) {
  const p = progressi(ZONE.indexOf(fino), 1, 'storia', cresciuta);
  for (const id of [...p.reclute]) R.lasciaRecluta(p, id);
  if (!compagni) return gruppi(p.reclute, Math.min(p.reclute.length, R.postiCompagni(p)));
  for (const id of compagni) R.scegliRecluta(p, id);
  for (const id of Object.keys(p.equip)) for (const g of Object.keys(D.gear)) if (D.gear[g].per === id && D.gear[g].iniziale) R.equipaggia(p, g);
  p.proprie = {};
  return { zona, fino, cura: 1, chi: 'storia', p, ids: null };
}
const tuttiCompleti = zona => [...new Set([zona, ZONE.at(-1)])].flatMap(fino => [...tuttoComprato(zona, fino).map(compagni => ({ zona, fino, compagni })), ...(R.conMete(zona) || fino === zona ? [] : [{ zona, fino, gilda: 1 }, { zona, fino, gilda: 0 }])]);
function completo({ zona, fino, compagni, gilda }) {
  const c = tuttoComprato(zona, fino, compagni || [], gilda);
  return gilda !== undefined ? { ...c, chi: 'gilda', ids: c.p.gilda.slice(0, DATI.gilda.massimo) } : c;
}
// CAMPIONE=40 davanti al comando: con tutto, solo quaranta squadre della storia a caso per zona. Con dieci compagni sono centinaia
const campione = l => { const n = Number(process.env.CAMPIONE), storia = l.filter(c => c.gilda === undefined); return n && storia.length > n ? [...storia.sort(() => r() - 0.5).slice(0, n), ...l.filter(c => c.gilda !== undefined)] : l; };
const quale = l => (l.fino ? completo(l) : casoCaso(l.zona));
const entra = ({ zona, p, ids }) => { const q = JSON.parse(JSON.stringify(p)), seme = Math.floor(r() * 2 ** 31); return ids ? R.iniziaSeconda(q, seme, zona, ids) : R.iniziaRun(q, seme, false, zona); };

const caso = {
  mossa(s) { const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(id => !R.blocco(s, id))); return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; },
  ulti(s) { const pronte = Object.keys(D.ulti).filter(id => !R.bloccoUlti(s, id) && r() < 0.5), ulti = pronte.length && scegli(pronte); return ulti ? { ulti, bersaglio: scegli(R.bersagliValidi(s, ulti)).id } : null; },
};
// La gilda dove i nemici hanno il guscio, se no la storia
function schiera(s) {
  const m = R.mete(s), prima = m[0].guscio ? 'gilda' : 'storia';
  if (s.schiera.meta === 0 && m[0].guscio !== m[1].guscio && s.schiera.prima !== prima) R.scambiaMete(s);
}
function gioca(s, nome) {
  const sbaglia = ERRORI[nome];
  while (R.inCorso(s) && R.round(s) <= 60) {              // oltre i 60 round uno scontro non finisce più: conta come perso
    if (s.fase === 'schieramento') { schiera(s); R.entraMeta(s); continue; }
    if (s.fase === 'buff') { truccatore(R, s); premio(R, s, scegli(s.offerta)); continue; }
    if (s.fase === 'percorso') { const buone = s.strade.flatMap((x, i) => (x.premio === 'oro' ? [] : [i])); R.scegliStrada(s, buone.length ? scegli(buone) : 0); continue; }
    if (s.fase === 'riposo') {
      truccatore(R, s);
      const scelte = R.potenziabili(s), vita = s.eroi.reduce((t, e) => t + e.pv / e.pvMax, 0) / s.eroi.length;
      if (!scelte.length || vita < 0.6) R.riposa(s, 'cura'); else R.riposa(s, 'potenzia', scegli(scelte));
      continue;
    }
    if (s.fase === 'parata') { R.risolviParata(s, para(R, s, nome)); continue; }
    const u = r() < sbaglia ? caso.ulti(s) : R.ultiAutomatica(s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
    const d = s.schiera && R.desiderioAutomatico(s);
    if (d) R.desidera(s, d);
    const m = r() < sbaglia ? caso.mossa(s) : R.sceltaAutomatica(s);
    if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
  }
  return s;
}
const vinte = (c, nome, n) => { let v = 0; for (let i = 0; i < n; i++) v += gioca(entra(c), nome).fase === 'vittoria'; return v / n; };

// Vittorie in funzione del logaritmo del moltiplicatore: p = 1 / (1 + e^(b (x - x50))). Restituisce dove p = 0,6
function logistica(punti) {
  let a = 0, b = 5;                                         // logit = a - b x
  for (let giro = 0; giro < 60; giro++) {
    let ga = -a * 0.001, gb = -(b - 7) * 0.1, haa = 0.001, hab = 0, hbb = 0.1;
    for (const { x, v } of punti) { const q = 1 / (1 + Math.exp(-(a - b * x))), w = q * (1 - q), e = v - q; ga += e; gb -= e * x; haa += w; hab -= w * x; hbb += w * x * x; }
    const det = haa * hbb - hab * hab, da = (hbb * ga - hab * gb) / det, db = (haa * gb - hab * ga) / det, passo = Math.min(1, 2 / Math.max(Math.abs(da), Math.abs(db)));
    a += da * passo; b = Math.max(1, b + db * passo);
  }
  return { x60: (a - Math.log(0.6 / 0.4)) / b, b };
}
// Che cosa può spiegare quanto è forte una squadra, oltre ad attacco e vita
function segni(s) {
  const di = q => ({ gilda: !!q.gilda, chi: q.eroi.map(e => e.id), nodi: R.parteNodi(q), tratti: q.tratti.filter(id => q.eroi.some(e => e.id === D.tratti[id].per)).length / (3 * q.eroi.length), livello: q.eroi.reduce((t, e) => t + e.livello, 0) / q.eroi.length, adatta: q.adatta, vita: q.eroi.reduce((t, e) => t + e.pvMax, 0) / q.eroi.length });
  return s.schiera ? [di(s), di(s.schiera.altra)] : [di(s)];
}
function tara({ zona, n = 120, ...resto }) {
  const c = quale({ zona, ...resto }), Z = DATI.adatta.zone[zona], prima = Z.piu || 0, punti = [];
  Z.piu = 0;
  const squadre = segni(entra(c)), prova = x => { Z.piu = x; const s = gioca(entra(c), 'attento'), v = s.fase === 'vittoria' ? 1 : 0; punti.push({ x, v, round: R.roundTotali(s) }); return v; };
  let basso = -1.5, alto = 3.5;
  for (let i = 0; i < 7; i++) { const x = (basso + alto) / 2; let v = 0; for (let k = 0; k < 5; k++) v += prova(x); if (v >= 3) basso = x; else alto = x; }
  for (let giro = 0; giro < 3; giro++) { const { x60 } = logistica(punti), da = Math.max(-2.5, Math.min(4, x60)); for (let k = 0; k < n / 3; k++) prova(da + tra(-0.25, 0.25)); }
  Z.piu = prima;
  const { x60, b } = logistica(punti), finite = punti.filter(q => q.v && Math.abs(q.x - x60) < 0.3), round = finite.reduce((t, q) => t + q.round, 0) / finite.length;
  return { zona, fino: c.fino, cura: c.cura, tipo: c.chi, x60, b, round, squadre, p: c.p, ids: c.ids };
}
function misura({ zona, n, nomi, ...resto }) {
  const c = quale({ zona, ...resto }), [s, altra] = segni(entra(c));
  return { zona, fino: c.fino, cura: c.cura, tipo: resto.gilda === 0 ? 'nuova' : c.chi, chi: s.chi, due: !!altra, adatta: s.adatta, esiti: nomi.map(nome => vinte(c, nome, n)) };
}

module.exports = { progressi, casoCaso, entra, gioca };
if (!isMainThread && workerData?.adatta) parentPort.on('message', l => parentPort.postMessage(l.tara ? tara(l) : misura(l)));
else if (require.main === module) {
  const [primo, ...resto] = process.argv.slice(2), conTara = primo === 'tara', tutte = x => (x && x !== 'tutte' ? x.split(',') : ZONE.filter(id => DATI.adatta.zone[id]));
  const n = conTara ? 120 : Number(primo) || 200, zone = tutte(resto[conTara ? 1 : 0]), quanti = resto[conTara ? 0 : 2], nomi = (!conTara && resto[1]?.split(',')) || ['attento'], file = resto[2], esiti = [];
  const lavori = zone.flatMap(zona => (quanti === 'tutto' ? campione(tuttiCompleti(zona)) : Array.from({ length: Number(quanti) || 8 }, () => ({ zona }))).map(c => ({ ...c, n, nomi, tara: conTara })));
  const pc = x => (Math.round(x * 100) + '%').padStart(5);
  let prossimo = 0, vivi = 0;
  const fine = () => {
    if (conTara) {
      if (file) require('node:fs').writeFileSync(file, JSON.stringify(esiti));
      for (const zona of zone) for (const [nome, sua] of [['storia', e => e.tipo !== 'gilda'], ['gilda', e => e.tipo === 'gilda']]) {
        const l = esiti.filter(e => e.zona === zona && sua(e)).map(e => e.x60), m = l.reduce((a, b) => a + b, 0) / l.length;
        if (l.length) console.log(`${zona} ${nome}: ${m.toFixed(2)} in media su ${l.length}, scarto ${Math.sqrt(l.reduce((t, x) => t + (x - m) ** 2, 0) / l.length).toFixed(2)}, vita e danno in adatta.zone per ${Math.exp(-m).toFixed(3)}`);
      }
      return;
    }
    console.log('zona         finite fino a  comprato  ' + nomi.map(x => x.padStart(8)).join('') + '  squadra');
    for (const zona of zone) {
      const suoi = esiti.filter(e => e.zona === zona).sort((a, b) => ZONE.indexOf(a.fino) - ZONE.indexOf(b.fino));
      for (const e of suoi) console.log(zona.padEnd(13) + e.fino.padEnd(15) + pc(e.cura) + '     ' + e.esiti.map(x => pc(x).padStart(8)).join('') + '  ' + (e.due ? 'due squadre: ' : e.tipo === 'gilda' ? 'gilda: ' : e.tipo === 'nuova' ? 'gilda appena assunta: ' : '') + e.chi.join(' '));
      const inMedia = (chi, suoi) => suoi.length && console.log(`${chi}: in media ${nomi.map((nome, i) => { const l = suoi.map(e => e.esiti[i]), m = l.reduce((a, b) => a + b, 0) / l.length; return `${nome} ${pc(m).trim()} (da ${pc(Math.min(...l)).trim()} a ${pc(Math.max(...l)).trim()}, scarto ${pc(Math.sqrt(l.reduce((t, x) => t + (x - m) ** 2, 0) / l.length)).trim()})`; }).join(', ')}`);
      if (LIBERATO && !R.conMete(zona)) for (const tipo of ['storia', 'gilda']) inMedia(`${zona}, ${tipo}`, suoi.filter(e => e.tipo === tipo));
      inMedia(zona, suoi);
      console.log();
    }
  };
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { adatta: true } });
    vivi++;
    const dai = () => { if (prossimo < lavori.length) w.postMessage(lavori[prossimo++]); else { w.terminate(); if (!--vivi) fine(); } };
    w.on('message', e => { esiti.push(e); dai(); }).on('error', e => { throw e; });
    dai();
  }
}
