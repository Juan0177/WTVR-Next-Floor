// Bilanciamento della prima volta con i personaggi maxati: node prove/simula-maxati.js [run per zona, predefinito 200] [zone separate da virgole, o tutte] [giocatori] [casi: tutto, comprato, metà]
// tutto: ha appena finito la zona prima e ha comprato e alzato tutto quello che c'è, con una substat voluta al terzo valore in ogni slot aperto se i nani ci sono già, i loro upgrade e i refine alla sua portata. metà: circa metà di tutto, con gli slot vuoti.
// comprato: come tutto, ma con gli slot vuoti, senza essere passati dai nani.
// Ogni run ha una squadra a caso tra chi si è già unito. Giocatori: bravo non sbaglia mosse e para bene, è quello su cui si tara; attento sbaglia una mossa su quattro, medio una su due; dritto, ignoraCalore, cieco, ignora, ignoraPubblico, ignoraPosa, ignoraLeggi
// sono bravi che non badano alla regola del boss; "ignoranti" prende per ogni zona il suo.
// Per ogni riga: chi supera i piani 1-4, il guardiano, i piani 6-9 e il boss tra chi ci arriva, le run finite, e da chi è fatta la squadra che va meglio e peggio.
// tara: node prove/simula-maxati.js tara [run per zona] [zone]: prova nemici più e meno forti e dice per quanto moltiplicare vita e danno di quei piani per arrivare agli obiettivi (OBIETTIVI, qui sotto).
// FORZE='{"arena":{"sale":[1.1,1.1],"5":[1,1],"dopo":[1,1],"10":[1.2,1.1]}}' moltiplica vita e danno di quei piani senza toccare i dati. PROCESSI=2 usa meno processori. SENZA='elio,zaira' lascia fuori qualcuno.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const premio = require('./premio');
const TRATTI = ['sale', '5', 'dopo', '10'], tratto = piano => (piano < 5 ? 'sale' : piano === 5 ? '5' : piano < 10 ? 'dopo' : '10');
const OBIETTIVI = { sale: 0.97, 5: 0.9, dopo: 0.97, 10: 0.78 };
const IGNARO = { cripta: 'dritto', fucina: 'ignoraCalore', arena: 'ignoraPubblico', castello: 'cieco', osservatorio: 'ignora', teatro: 'ignoraPosa', tribunale: 'ignoraLeggi', giardino: 'ignoraPresi', pozzo: 'bravo' };
const FORZE = JSON.parse(process.env.FORZE || '{}');

// Un gioco intero con quei piani più o meno forti: le prove tengono i DATI per sé, quindi si rileggono da capo
const mondi = new Map();
function mondo(forze) {
  const chiave = JSON.stringify(forze);
  if (mondi.has(chiave)) return mondi.get(chiave);
  for (const id of Object.keys(require.cache)) if (/simula|carica/.test(id) && id !== __filename) delete require.cache[id];
  const S = require('./simula');
  for (const [zona, suoi] of Object.entries(forze)) S.DATI.regioni[zona].piani.forEach((p, i) => { const [vita, danno] = suoi[tratto(i + 1)] || [1, 1], t = p.torre || { vita: 1, danno: 1 }; p.torre = { ...t, vita: t.vita * vita, danno: t.danno * danno }; });
  const { progressi } = require('./simula-adatta'), { vesti } = require('./simula-substat'), R = S.creaRegole(S.DATI);
  const m = { S, R, D: R.dati, progressi, vesti, ZONE: Object.keys(S.DATI.regioni) };
  mondi.set(chiave, m);
  return m;
}
const r = Math.random, scegli = l => l[Math.floor(r() * l.length)], ERRORI = { attento: 0.25, medio: 0.5 };
function prepara({ D, R, ZONE, progressi, vesti }, zona, caso) {
  const z = ZONE.indexOf(zona), p = progressi(z - 1, caso === 'metà' ? 0.5 : 1, 'storia'), via = (process.env.SENZA || '').split(',').filter(id => p.reclute.includes(id));
  if (via.length) { for (const id of [...p.reclute]) R.lasciaRecluta(p, id); for (const id of p.reclute.filter(x => !via.includes(x)).sort(() => r() - 0.5)) R.scegliRecluta(p, id); }
  if (caso !== 'metà') for (const id of Object.keys(p.equip)) for (const g of Object.keys(D.gear)) if (D.gear[g].per === id && D.gear[g].iniziale) R.equipaggia(p, g);
  if (D.rapimento.chiude.includes(zona) || zona === D.rapimento.zona || zona === 'pozzo') { p.stampede.vinte = 1; R.rapisci(p); const c = p.reclute.filter(() => true).sort(() => r() - 0.5); for (const id of c) R.scegliRecluta(p, id); }   // uno dei due manca, e il suo posto va a un compagno
  return vesti(p, Object.keys(D.personaggi).filter(id => p.equip[id]), { tutto: R.substatAperte(p) ? 'alte+su+refine' : 'vuoti+su+refine', comprato: 'vuoti+su+refine' }[caso] || 'vuoti');
}
// La gilda dove i nemici hanno il guscio, se no la storia
function schiera(R, s) { const m = R.mete(s), prima = m[0].guscio ? 'gilda' : 'storia'; if (s.schiera.meta === 0 && m[0].guscio !== m[1].guscio && s.schiera.prima !== prima) R.scambiaMete(s); }
// Come in simula-giardino.js: non guarda chi è stato preso
const senzaPresi = (f, s) => { const m = f(s), b = m && s.nemici.find(n => n.id === m.bersaglio); return b?.chi ? f({ ...s, nemici: s.nemici.filter(n => !n.chi) }) : m; };
function gioca({ S, R, D }, s, nome) {
  const sbaglia = ERRORI[nome] || 0, G = S.GIOCATORI[nome] || S.GIOCATORI.bravo, parate = S.PARATE[nome] ? nome : 'bravo', esiti = {};
  const mossaACaso = () => { const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(id => !R.blocco(s, id))); return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; };
  const ultiACaso = () => { const pronte = Object.keys(D.ulti).filter(id => !R.bloccoUlti(s, id) && r() < 0.5), ulti = pronte.length && scegli(pronte); return ulti ? { ulti, bersaglio: scegli(R.bersagliValidi(s, ulti)).id } : null; };
  const chi = nome === 'ignoraPresi' ? { mossa: () => senzaPresi(R.sceltaAutomatica, s), ulti: () => senzaPresi(R.ultiAutomatica, s) } : sbaglia ? { mossa: () => R.sceltaAutomatica(s), ulti: () => R.ultiAutomatica(s) } : { mossa: () => G.mossa(R, s), ulti: () => G.ulti(R, s) };
  while (R.inCorso(s) && R.round(s) <= 60) {
    esiti.piano = s.piano; if ((s.piano === 5 || s.piano === 10) && ['avanza', 'azione', 'parata'].includes(s.fase)) esiti['r' + s.piano] = R.round(s);
    if (s.fase === 'schieramento') { schiera(R, s); R.entraMeta(s); continue; }
    if (s.fase === 'buff') { S.truccatore(R, s); premio(R, s, scegli(s.offerta)); continue; }
    if (s.fase === 'percorso') { const buone = s.strade.flatMap((x, i) => (x.premio === 'oro' ? [] : [i])); R.scegliStrada(s, buone.length ? scegli(buone) : 0); continue; }
    if (s.fase === 'riposo') {
      S.truccatore(R, s);
      const scelte = R.potenziabili(s), vita = s.eroi.reduce((t, e) => t + e.pv / e.pvMax, 0) / s.eroi.length;
      if (!scelte.length || vita < 0.6) R.riposa(s, 'cura'); else R.riposa(s, 'potenzia', scegli(scelte));
      continue;
    }
    if (s.fase === 'parata') { R.risolviParata(s, S.para(R, s, parate)); continue; }
    const u = r() < sbaglia ? ultiACaso() : chi.ulti();
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, S.SEGUE[parate])); continue; }
    const d = s.schiera && R.desiderioAutomatico(s);
    if (d) R.desidera(s, d);
    const m = r() < sbaglia ? mossaACaso() : chi.mossa();
    if (!R.esegui(s, m.skill, m.bersaglio) && !R.esegui(s, ...Object.values(mossaACaso()))) throw new Error('mossa rifiutata: ' + m.skill);
  }
  const vinta = s.fase === 'vittoria', cade = vinta ? 11 : esiti.piano;
  return { r5: esiti.r5, r10: esiti.r10, ...Object.fromEntries(TRATTI.map((t, i) => [t, cade < [1, 5, 6, 10][i] ? null : cade > [4, 5, 9, 10][i] ? 1 : 0])) };
}
function lavora({ zona, caso, nome, n, forze }) {
  const m = mondo(forze), esiti = [];
  for (let i = 0; i < n; i++) {
    const p = prepara(m, zona, caso), s = m.R.iniziaRun(p, Math.floor(r() * 2 ** 31), false, zona), chi = [...s.eroi, ...(s.schiera?.altra.eroi || [])].map(e => e.id);
    esiti.push({ ...gioca(m, s, nome), chi });
  }
  return esiti;
}
// p = 1 / (1 + e^(b x - a)): dove si arriva all'obiettivo
function dove(punti, obiettivo) {
  let a = 1, b = 4;
  for (let giro = 0; giro < 80; giro++) {
    let ga = -a * 0.01, gb = -(b - 4) * 0.3, haa = 0.01, hab = 0, hbb = 0.3;
    for (const { x, v } of punti) { const q = 1 / (1 + Math.exp(b * x - a)), w = q * (1 - q), e = v - q; ga += e; gb -= e * x; haa += w; hab -= w * x; hbb += w * x * x; }
    const det = haa * hbb - hab * hab, da = (hbb * ga - hab * gb) / det, db = (haa * gb - hab * ga) / det, passo = Math.min(1, 1 / Math.max(Math.abs(da), Math.abs(db)));
    a += da * passo; b = Math.max(0.8, b + db * passo);
  }
  return { x: (a - Math.log(obiettivo / (1 - obiettivo))) / b, qui: 1 / (1 + Math.exp(-a)) };
}

if (!isMainThread) { if (workerData?.maxati) parentPort.on('message', l => parentPort.postMessage(lavora(l))); }
else if (require.main === module) {
  const argomenti = process.argv.slice(2), conTara = argomenti[0] === 'tara', [quante, quali, giocatori = 'bravo', casi = 'tutto'] = conTara ? argomenti.slice(1) : argomenti;
  const TUTTE = Object.keys(IGNARO), zone = !quali || quali === 'tutte' ? TUTTE : quali.split(','), n = Number(quante) || 200, passo = 10, lavori = [];
  const PROVE = conTara ? (process.env.PROVE || '-0.35,-0.2,-0.1,0,0.1,0.2,0.35').split(',').map(Number) : [0];
  for (const zona of zone) for (const caso of casi.split(',')) for (const g of giocatori.split(',')) for (let k = 0; k < n; k += passo) {
    const x = PROVE[(k / passo) % PROVE.length], e = Math.exp(x), forze = { ...FORZE };
    if (x) forze[zona] = Object.fromEntries(TRATTI.map(t => { const [v, d] = FORZE[zona]?.[t] || [1, 1]; return [t, [v * e, d * e]]; }));
    lavori.push({ zona, caso, g, x, nome: g === 'ignoranti' ? IGNARO[zona] : g, n: Math.min(passo, n - k), forze });
  }
  const esiti = lavori.map(() => null), pc = x => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '-').padStart(6);
  let prossimo = 0, vivi = 0;
  const fine = () => {
    console.log('zona         caso   giocatore      1-4     5   6-9    10  finite' + (conTara ? '   per quanto moltiplicare: 1-4, 5, 6-9, 10' : ' round: 5    10   peggio / meglio con'));
    for (const zona of zone) for (const caso of casi.split(',')) for (const g of giocatori.split(',')) {
      const l = lavori.flatMap((x, i) => (x.zona === zona && x.caso === caso && x.g === g ? esiti[i].map(e => ({ ...e, x: x.x })) : [])), quota = (l, t) => { const q = l.filter(e => e[t] !== null); return q.reduce((s, e) => s + e[t], 0) / q.length; };
      const finita = e => e[10] === 1, testa = zona.padEnd(13) + caso.padEnd(7) + g.padEnd(12);
      if (conTara) { const tare = TRATTI.map(t => dove(l.filter(e => e[t] !== null).map(e => ({ x: e.x, v: e[t] })), OBIETTIVI[t])); console.log(testa + tare.map(t => pc(t.qui)).join('') + pc(tare.reduce((a, t) => a * t.qui, 1)) + '    ' + tare.map(t => Math.exp(t.x).toFixed(2)).join('  ')); continue; }
      const nomi = [...new Set(l.flatMap(e => e.chi))], di = nomi.map(id => { const suoi = l.filter(e => e.chi.includes(id)); return [id, suoi.filter(finita).length / suoi.length, suoi.length]; }).filter(x => x[2] >= 15).sort((a, b) => a[1] - b[1]);
      console.log(testa + TRATTI.map(t => pc(quota(l, t))).join('') + pc(l.filter(finita).length / l.length) + ['5', '10'].map(k => { const q = l.filter(e => e[k] === 1); return (q.reduce((t, e) => t + e['r' + k], 0) / q.length || 0).toFixed(1).padStart(6); }).join('') + '   ' + (process.env.TUTTI ? di : di.length > 6 ? [...di.slice(0, 3), ...di.slice(-3)] : di).map(([id, x]) => id + pc(x)).join('  '));
    }
  };
  for (let i = 0; i < Math.min(Number(process.env.PROCESSI) || require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { maxati: true } });
    let mio; vivi++;
    const dai = () => { if (prossimo < lavori.length) w.postMessage(lavori[mio = prossimo++]); else { w.terminate(); if (!--vivi) fine(); } };
    w.on('message', e => { esiti[mio] = e; dai(); }).on('error', e => { throw e; });
    dai();
  }
}
