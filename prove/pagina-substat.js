// La pagina delle substat e la Vena nella versione grafica: tutto dentro al suo riquadro, slot chiusi, vuoti e pieni, scelta, ritiro, cambio, substat tolte, tocco, tastiera e controller: node --test prove/pagina-substat.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { Controller, ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni), SB = D.substat, FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 747], [412, 915], [541, 981]];
const ULTIMO = SB.gradi.length - 1, RIGHE = SB.slot.length;
const principale = id => { const { slot, per } = D.gear[id]; return slot !== 'arma' ? 'vita' : { vita: 'resaVita', difesa: 'resaDifesa' }[D.personaggi[per].scala] || 'attacco'; };
// livello: quello di ogni pezzo. Al 25 gli slot sono tutti aperti
function progressi(quante = REGIONI.length, rune = 50, livello = 25) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id] && DATI.personaggi[id].ruolo !== 'protagonista');
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  for (const id of Object.keys(p.gear)) p.gear[id] = Math.min(livello, D.gear[id].livelli.length);
  p.rune = rune;
  return p;
}
function apri(pr, ramo = 'lui', [largo, alto] = [640, 360], lingua = 'it', luogo = 'nani', nomi) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi);
  Object.assign(S.partita, { progressi: pr, stato: null }); S.partita.squadra.scelta = true;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(S, { ramo, luogo, disegnaCursore() {} });
  // Le scritte in grande occupano il doppio
  const c = S.cornice, scrive = c.testo; c.testo = (x, y, t, colore, scala = 1) => { const o = scrive.call(c, x, y, t, colore, scala), q = c.scritte.at(-1); q.l *= scala; q.a *= scala; q.scala = scala; return o; };
  S.vai(luogo);
  return S;
}
const premi = (S, tasto) => S.cornice.tocchi.find(t => t.tasto === tasto), tutto = S => [...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t).join(' ');
const conSeme = (seme, fai) => { const m = Math.random; Math.random = () => seme / 2 ** 31; try { return fai(); } finally { Math.random = m; } };
// Il primo seme con cui il tiro dà il grado che si vuole
function seme(pr, { id, posto, stat }, vuole) { for (let k = 0; k < 5000; k++) { const q = structuredClone(pr), x = stat ? R.scegliSubstat(q, id, posto, stat, k) : R.ritiraSubstat(q, id, posto, k); if (x && vuole(x)) return k; } throw new Error('nessun seme'); }
const libera = (pr, id, posto) => R.vociSubstat().find(k => R.bloccoScelta(pr, id, posto, k) === null);
const tira = (S, vuole) => { const k = seme(S.partita.progressi, S.sub, vuole); S.quietaTiro = 0; conSeme(k, () => premi(S, 'sblocca').azione()); };
const metti = (pr, id, righe, rune = 0) => { pr.substat[id] = { righe: Array.from({ length: RIGHE }, (_, i) => righe[i] || [null, 0]), rune }; };
const piene = (pr, id, grado = 0) => metti(pr, id, R.vociSubstat().slice(3, 3 + RIGHE).map(k => [k, grado]));
const scegli = (S, id, posto, altro = {}) => { S.sub = { id, posto, stat: null, cambia: false, ...altro }; S.uscito = S.togliendo = null; S.rifai(); };
const vivi = S => S.cornice.tocchi.filter(t => t.bottone && t.vivo);

function controlla(S, caso) {
  const { corpo: f, cornice: c, taglio: t } = S, { largo, alto } = S.partita.stanza.formato, verticale = alto > largo, scritte = `${caso}: ${tutto(S)}`;
  assert.ok(!/undefined|\{|NaN|grafica\.|Infinity/.test(tutto(S)), scritte);
  const titoli = ['arma', 'armatura'].map(k => S.b(k));   // i due titoli stanno fuori dalle caselle
  for (const q of f.scritte) { if (titoli.includes(q.t)) { assert.ok(q.x >= 0 && q.x + q.l <= t.width); continue; } const sua = f.schede.filter(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); assert.ok(sua.length && sua.every(r => dentro(q, r)), `${caso}: "${q.t}" esce dalla casella`); }
  assert.ok(vivi(S).length <= 1, `${caso}: più di un pulsante vivo`);
  assert.ok(t.height >= 100, `${caso}: l'elenco è alto solo ${t.height}`);
  // Il riquadro fermo: niente esce, niente si copre
  const r = verticale ? { x: 0, y: t.y + t.height, l: largo, a: alto - t.y - t.height } : { x: t.width, y: t.y, l: largo - t.width, a: alto - t.y }, qui = q => q.x >= r.x && q.y >= r.y, suoi = c.scritte.filter(qui), tasti = c.pulsanti.filter(qui), riquadri = c.schede.filter(qui);
  for (const b of riquadri) {
    assert.ok(dentro(b, r), `${caso}: un riquadro esce, ${JSON.stringify(b)} da ${JSON.stringify(r)}`);
    for (const o of riquadri) if (o !== b && !dentro(o, b) && !dentro(b, o)) assert.ok(!(o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.a && b.y < o.y + o.a), `${caso}: due riquadri si coprono, ${JSON.stringify([b, o])}`);
  }
  for (const t of c.tocchi.filter(t => t.riga !== undefined)) assert.ok(t.a >= 18, `${caso}: riga alta ${t.a}`);
  for (const q of suoi) {
    assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal riquadro`);
    for (const b of riquadri) assert.ok(dentro(q, b) || !(b.x < q.x + q.l && q.x < b.x + b.l && b.y < q.y + q.a && q.y < b.y + b.a), `${caso}: "${q.t}" sta a metà di un riquadro`);
    for (const o of suoi) assert.ok(o === q || !(o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${caso}: "${q.t}" sopra a "${o.t}"`);
  }
  const testi = [...Object.values(TESTI[S.partita.lingua].grafica.substat), S.v('annulla')];
  for (const b of tasti) {
    assert.ok(b.t === '' || testi.includes(b.t), `${caso}: il pulsante "${b.t}" è tagliato`);
    for (const o of tasti) assert.ok(o === b || !(o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.a && b.y < o.y + o.a), `${caso}: due pulsanti si coprono`);
    if (b.t === '') assert.ok(suoi.some(q => dentro(q, b) && [S.su('unaRuna'), ...[SB.scegli, SB.ritira].map(n => S.quanteRune(n))].includes(q.t)), `${caso}: un pulsante senza prezzo`);
  }
  // Le rune e la porta della Vena ci sono sempre, fuori dall'elenco e dal riquadro
  const v = c.pulsanti.find(b => b.t === S.su('vena') || b.t === S.partita.tVena('sospesa')); assert.ok(v && !dentro(v, r) && !dentro(v, { x: t.x, y: t.y, l: t.width, a: t.height }), `${caso}: la Vena`);
  assert.ok(c.scritte.some(q => q.t === S.su('rune', { numero: S.partita.breve(S.partita.progressi.rune) })), `${caso}: le rune`);
}

// Le caselle della scelta si toccano col dito, e di quella scelta si leggono nome intero, frase e i tre valori con quanto escono
const letto = (S, frase) => tutto(S).replace(/\s+/g, ' ').includes(frase);
// A chi scala su vita o difesa la frase dice che quella dà anche attacco, e che quelle d'attacco non servono
function fraseAttesa(S, stat) {
  const { scala, ruolo } = D.personaggi[D.gear[S.sub.id].per], sue = scala && TESTI[S.partita.lingua].grafica.substat.frasiScala[scala];
  return ruolo === 'healer' && sue?.[stat + 'Cura'] || sue?.[stat] || S.su('frasi.' + stat);
}
function sceltaLetta(S, stat) {
  const caselle = S.cornice.tocchi.filter(t => t.stat), presi = R.substatDi(S.partita.progressi, S.sub.id)[S.sub.posto].slice(2);
  assert.deepEqual(caselle.map(t => t.stat), R.vociSubstat());
  for (const t of caselle) {
    assert.ok(t.a >= 20 && t.l >= 30, `${t.stat}: ${t.l}x${t.a}`);
    const dentroLei = S.cornice.scritte.filter(q => dentro(q, t)); assert.deepEqual(dentroLei.map(q => q.t), [S.su('sigle.' + t.stat)]);
    assert.ok(dentroLei[0].x - t.x >= 4 && t.x + t.l - dentroLei[0].x - dentroLei[0].l >= 4, `${t.stat}: la sigla tocca il bordo`);
  }
  for (const detto of [S.nomeStat(stat), fraseAttesa(S, stat), S.su('quanto'), S.quanteRune(SB.scegli)]) assert.ok(letto(S, detto), `${stat}: manca "${detto}"`);
  valoriLetti(S, stat, presi);
}
// I quattro valori possibili, con quanto spesso escono
function valoriLetti(S, stat, presi) { SB.gradi.forEach((n, g) => { for (const t of [S.su('gradi.' + g), S.valoreStat(stat, g, ...presi), `${S.partita.cifra(Math.round(n * 100))}%`]) assert.ok(S.cornice.scritte.some(q => q.t === t), `${stat}: manca ${t}`); }); }

for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`${formato.join('x')} ${lingua}: ci sta tutto, con slot chiusi, vuoti e pieni, e in ogni momento`, () => {
  const larghi = Object.fromEntries(TUTTI.map((id, i) => [id, i % 2 ? '@@@@@@@@@@' : '']));
  for (const ramo of TUTTI) {
    const S = apri(progressi(), ramo, formato, lingua, undefined, larghi), pr = S.partita.progressi;
    assert.equal(S.corpo.tocchi.length, S.pezziSubstat(ramo).length, 'la Vena non sta tra i pezzi');
    for (const id of S.pezziSubstat(ramo)) { scegli(S, id, 0); controlla(S, `${ramo} ${id}`); }
    const [id] = S.pezziSubstat(ramo), tutte = R.vociSubstat();
    for (const stat of tutte) { scegli(S, id, 0, { stat }); controlla(S, `${ramo} vuoto ${stat}`); sceltaLetta(S, stat); }
    // Un pezzo misto: due pieni, uno vuoto con un upgrade, due chiusi
    pr.gear[id] = 17; metti(pr, id, [[tutte[0], 1, 2], [tutte[7], 3], [null, 0, 1, 1]], 12);
    for (let posto = 0; posto < RIGHE; posto++) { scegli(S, id, posto); controlla(S, `${ramo} misto ${posto}`); }
    // Pieno al massimo, con le stat più lunghe e tutti gli upgrade sulla stessa
    pr.gear[id] = 25;
    for (let k = 0; k < tutte.length; k++) {
      metti(pr, id, Array.from({ length: RIGHE }, (_, i) => [tutte[(k + i) % tutte.length], k % 2 ? ULTIMO : 1, ...(i ? [] : Array(5).fill(ULTIMO))]), 1234);
      scegli(S, id, 0); controlla(S, `${ramo} pieno ${k}`); assert.ok(letto(S, fraseAttesa(S, tutte[k]))); valoriLetti(S, tutte[k], Array(5).fill(ULTIMO));
      const altra = tutte[(k + 7) % tutte.length]; scegli(S, id, 0, { cambia: true, stat: altra }); controlla(S, `${ramo} cambia ${altra}`); sceltaLetta(S, altra);
      if (ramo !== 'lui') continue;
      // Che cosa è uscito, per ogni stat e ogni grado
      for (let g = 0; g <= ULTIMO; g++) for (const prima of [[null, 0, ...Array(5).fill(ULTIMO)], [altra, 1, ...Array(5).fill(ULTIMO)]]) { scegli(S, id, 0); S.uscito = { id, posto: 0, stat: tutte[k], uscito: g, grado: g, prima, scelta: true, sale: true }; S.rifai(); controlla(S, `messa ${tutte[k]} ${g}`); }
      for (let g = 0; g <= ULTIMO; g++) { S.uscito = { id, posto: 0, stat: tutte[k], uscito: g, grado: Math.max(g, 1), prima: [tutte[k], 1, ...Array(5).fill(ULTIMO)], sale: g > 1 }; S.rifai(); controlla(S, `ritirata ${tutte[k]} ${g}`); }
    }
    S.quietaTiro = 0; scegli(S, id, 0); premi(S, 'indossa').azione(); assert.ok(S.togliendo); controlla(S, `${ramo} da togliere`);
    S.quietaTiro = 0; premi(S, 'indossa').azione(); controlla(S, `${ramo} tolte`); assert.ok(letto(S, S.su('tolte', { rune: S.quanteRune(Math.floor(1234 * SB.rimborso)) })));
    for (const rune of [0, 1, 4]) { pr.rune = rune; scegli(S, id, 0); controlla(S, `${ramo} vuoto con ${rune}`); metti(pr, id, [[tutte[3], 1]]); scegli(S, id, 0); controlla(S, `${ramo} pieno con ${rune}`); metti(pr, id, []); }
    for (const g of Object.keys(pr.gear)) if (D.gear[g].per === ramo) pr.gear[g] = 0;
    S.rifai(); controlla(S, `${ramo} senza pezzi`);
    assert.ok(letto(S, S.su('nessuno', { chi: S.partita.nomeEroe(ramo) }).split(' ').slice(-4).join(' ')));
  }
});

test('l\'elenco è diviso in armi e armature: prima ciò che è addosso, poi per livello; ogni casella dice livello e stato degli slot', () => {
  for (const lingua of Object.keys(TESTI)) for (const ramo of TUTTI) {
    const pr = progressi(); let n = 0; for (const id of Object.keys(pr.gear)) if (D.gear[id].per === ramo) pr.gear[id] = 1 + n++ * 7 % 25;
    const S = apri(pr, ramo, [1276, 636], lingua), pezzi = S.pezziSubstat(ramo), titoli = ['arma', 'armatura'].map(k => S.corpo.scritte.find(q => q.t === S.b(k)));
    assert.deepEqual(pezzi.map(id => D.gear[id].slot), [...pezzi.map(id => D.gear[id].slot)].sort(), 'prima tutte le armi');
    for (const slot of ['arma', 'armatura']) {
      const suoi = S.pezziSubstat(ramo, slot), livelli = suoi.slice(1).map(id => pr.gear[id]);
      assert.equal(suoi[0], pr.equip[ramo][slot]); assert.deepEqual(livelli, [...livelli].sort((a, b) => b - a));
      for (const id of suoi) { const t = S.corpo.tocchi[pezzi.indexOf(id)], titolo = titoli[slot === 'arma' ? 0 : 1]; assert.ok(t.y > titolo.y && (slot === 'armatura' || t.y < titoli[1].y)); assert.ok(S.corpo.scritte.some(q => dentro(q, t) && q.t === S.livelloPezzo(pr.gear[id]))); }
    }
  }
  // I quadretti: pieno, aperto e vuoto, chiuso
  const pr = progressi(undefined, undefined, 17), S = apri(pr), visti = [], C = ASPETTO.colori; metti(pr, 'spada', [['critico', 0]]);
  S.quadrettiSlot({ fondo: { fillStyle(c) { this.c = c; }, fillRect(x, y, l) { visti.push([this.c, l]); } } }, 'spada', 200, 20, 100);
  assert.deepEqual(visti.map(([c]) => c), [C.oro, C.oro, C.fondo, C.oro, C.fondo, C.bordo, C.bordo]);
});

test('uno slot chiuso dice a che livello si apre e porta ad alzare il pezzo; non si spende niente', () => {
  const pr = progressi(undefined, undefined, 1), S = apri(pr), { id } = S.sub, prima = structuredClone(pr);
  for (const livello of SB.slot) assert.ok(letto(S, S.su('siApre', { livello })), `${livello}`);
  for (let i = 0; i < RIGHE; i++) { S.scegliSlot(i); assert.ok(!S.cornice.tocchi.some(t => t.stat) && letto(S, S.su('siApreCome'))); S.sub.stat = 'critico'; S.mettiStat(); S.sub.stat = null; S.tiraValore(); }
  assert.deepEqual(pr, prima); assert.ok(!premi(S, 'indossa'), 'niente da togliere');
  assert.equal(vivi(S)[0], premi(S, 'sblocca')); premi(S, 'sblocca').azione(); assert.deepEqual([S.luogo, S.pezzoAperto.id], ['paginaPezzo', id]);
  S.dalPezzo(); assert.deepEqual([S.luogo, S.ramo, S.sub.id], ['nani', 'lui', id]);
});
test('in uno slot vuoto prima si sceglie la substat, poi si mette; toccare non spende niente', () => {
  const pr = progressi(); metti(pr, 'spada', [['critico', 0]]); const S = apri(pr), prima = structuredClone(pr), M = R.vociSubstat(), voci = () => S.cornice.tocchi.filter(t => t.stat);
  assert.deepEqual([S.sub.id, S.sub.posto], ['spada', 1], 'si apre sul primo vuoto');
  assert.ok(premi(S, 'sblocca').ferma, 'senza una stat scelta non si mette'); premi(S, 'sblocca').azione(); S.prendiSubstat();
  assert.equal(S.cornice.tocchi.filter(t => t.riga !== undefined).length, RIGHE);
  assert.deepEqual(voci().map(t => t.ferma), M.map(k => k === 'critico'), 'spenta solo quella che c\'è già');
  voci()[M.indexOf('ricarica')].azione(); assert.equal(S.sub.stat, 'ricarica'); assert.deepEqual(pr, prima);
  for (const n of SB.voci.ricarica) assert.ok(S.cornice.scritte.some(t => t.t === `+${S.partita.cifra(n)}%`));
  tira(S, x => x.grado === 2);
  assert.deepEqual([R.substatDi(pr, 'spada')[1], pr.rune, S.partita.salvati], [['ricarica', 2], prima.rune - SB.scegli, 1]);
  assert.ok(letto(S, S.su('eraVuoto')) && letto(S, S.su('uscito', { grado: S.su('gradi.2'), stat: '' })), tutto(S));
  premi(S, 'sblocca').azione(); assert.equal(pr.rune, prima.rune - SB.scegli, 'un doppio tocco non spende un\'altra runa');
  S.cornice.tocchi.filter(t => t.riga !== undefined)[2].azione(); assert.deepEqual([S.sub.posto, S.sub.stat, S.uscito], [2, null, null], 'cambiando slot si sceglie di nuovo');
});
test('ritirare il valore costa una runa, non scende mai, e si legge che cosa è uscito e che cosa resta', () => {
  const pr = progressi(); metti(pr, 'spada', [['critico', 1, 0]]); const S = apri(pr); S.scegliSlot(0);
  const g = n => S.su('gradi.' + n), sale = quando => letto(S, S.su('sale', { percento: Math.round(SB.gradi.slice(quando + 1).reduce((a, b) => a + b, 0) * 100) }));
  assert.ok(sale(1) && letto(S, S.quanteRune(SB.ritira)) && letto(S, S.quanteRune(SB.scegli)));
  tira(S, x => x.uscito === 0); assert.deepEqual([R.substatDi(pr, 'spada')[0], pr.rune], [['critico', 1, 0], 49]);
  assert.ok(letto(S, S.su('resta', { uscito: g(0), prima: g(1) })), tutto(S));
  premi(S, 'sblocca').azione(); assert.equal(pr.rune, 49, 'subito dopo non vale');
  tira(S, x => x.uscito === 1); assert.ok(letto(S, S.su('resta', { uscito: g(1), prima: g(1) })));
  tira(S, x => x.uscito === 2); assert.deepEqual([R.substatDi(pr, 'spada')[0], pr.rune], [['critico', 2, 0], 47]);
  assert.ok(letto(S, S.su('salito', { uscito: g(2), prima: g(1) })) && letto(S, `${S.valoreStat('critico', 1, 0)} → ${S.valoreStat('critico', 2, 0)}`) && sale(2), tutto(S));
  tira(S, x => x.uscito === ULTIMO); assert.ok(letto(S, S.su('massimo')) && premi(S, 'sblocca').ferma);
  S.quietaTiro = 0; premi(S, 'sblocca').azione(); S.tiraValore(); assert.equal(pr.rune, 46, 'al massimo non si spende più');
});
test('cambiare una substat apre la stessa scelta, si può rinunciare, e gli upgrade restano allo slot', () => {
  const pr = progressi(); metti(pr, 'spada', [['critico', 3, 1, 2]]); const S = apri(pr); S.scegliSlot(0); const prima = structuredClone(pr);
  const cambia = () => S.cornice.tocchi.find(t => t.tasto?.[1] === 'C').azione();
  cambia(); assert.ok(S.cornice.tocchi.find(t => t.stat === 'critico').ferma && premi(S, 'sblocca').ferma);
  premi(S, 'indossa').azione(); assert.ok(!S.sub.cambia && !S.cornice.tocchi.some(t => t.stat)); assert.deepEqual(pr, prima, 'annullato');
  cambia(); S.cornice.tocchi.find(t => t.stat === 'vita').azione(); tira(S, x => x.grado === 0);
  assert.deepEqual([R.substatDi(pr, 'spada')[0], pr.rune], [['vita', 0, 1, 2], prima.rune - SB.scegli]);
  assert.ok(letto(S, S.su('era', { stat: `${S.nomeStat('critico')} ${S.valoreStat('critico', 3, 1, 2)}` })), tutto(S));
});
test('togliere le substat chiede un secondo tocco, dice quante rune tornano e che cosa resta', () => {
  const pr = progressi(); metti(pr, 'spada', [['critico', 1, 2], ['vita', 0]], 11); pr.refine.spada = 2; const S = apri(pr), torna = Math.floor(11 * SB.rimborso), prima = structuredClone(pr);
  premi(S, 'indossa').azione(); assert.deepEqual(pr, prima);
  assert.ok(letto(S, S.su('togliTesto', { rune: S.quanteRune(torna), percento: 75 })) && letto(S, S.su('togliResta')), tutto(S)); assert.ok(!S.cornice.tocchi.some(t => t.stat));
  premi(S, 'indossa').azione(); assert.deepEqual(pr, prima, 'un doppio tocco non basta');
  premi(S, 'sblocca').azione(); assert.ok(!S.togliendo); assert.deepEqual(pr, prima, 'annulla');
  S.quietaTiro = 0; premi(S, 'indossa').azione(); S.scegliSlot(1); assert.ok(!S.togliendo, 'guardando altro la domanda non vale più');
  S.quietaTiro = 0; premi(S, 'indossa').azione(); S.quietaTiro = 0; premi(S, 'indossa').azione();
  assert.deepEqual([R.substatPiene(R.substatDi(pr, 'spada')), R.substatDi(pr, 'spada')[0], pr.rune, pr.gear.spada, pr.refine.spada], [[], [null, 0, 2], 50 + torna, 25, 2]);
  assert.ok(letto(S, S.su('tolte', { rune: S.quanteRune(torna) })) && !premi(S, 'indossa'));
  // Chi non ha speso niente lo sa prima
  metti(pr, 'spada', [['critico', 1]]); S.uscito = null; S.rifai(); S.quietaTiro = 0; premi(S, 'indossa').azione(); assert.ok(letto(S, S.su('togliSenza')));
});
test('senza rune si legge quante ne mancano, e si accende la porta della Vena', () => {
  const pr = progressi(REGIONI.length, 0), S = apri(pr), vena = () => S.cornice.tocchi.find(t => t.tasto?.[1] === 'V');
  for (const [rune, righe, stat, detto] of [[2, [], 'vita', ['mancano', 3]], [4, [], null, ['mancaUna', 1]], [0, [['critico', 0]], null, ['mancaUna', 1]]]) {
    pr.rune = rune; metti(pr, 'spada', righe); scegli(S, 'spada', 0, { stat });
    assert.ok(letto(S, S.su(detto[0], { numero: detto[1] })), tutto(S)); assert.ok(premi(S, 'sblocca').ferma); assert.deepEqual(vivi(S), [vena()]);
  }
  pr.rune = 5; scegli(S, 'spada', 0); assert.ok(!vena().vivo); vena().azione(); assert.equal(S.luogo, 'vena');
});
test('le substat di prima restano, anche dove lo slot non sarebbe ancora aperto', () => {
  const pr = progressi(undefined, undefined, 1), S = apri(pr); piene(pr, 'spada'); scegli(S, 'spada', 4);
  assert.ok(!letto(S, S.su('siApre', { livello: 25 })) && !premi(S, 'sblocca').ferma);
  S.quietaTiro = 0; S.togliSubstat(); S.quietaTiro = 0; S.togliSubstat(); assert.ok(letto(S, S.su('tolteSenza')) && letto(S, S.su('siApre', { livello: 25 })), tutto(S));
});

const vero = S => {
  const sorgente = ['controller.js', 'suggerimenti.js'].map(f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8')).join('\n'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S;
  return Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
};
test('dalla tastiera: su e giù il pezzo, F lo slot, A e D la stat, Spazio mette o ritira, C cambia, R rinuncia o toglie, L alza, V la Vena', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), batti = key => { S.quietaTiro = 0; S.tasto = null; const e = { key, target: {} }; S.tastoSubstat(e); S.tastoPezzo(e); io.daTastiera(e); }, pezzi = S.pezziSubstat('lui'), riga = () => R.substatDi(pr, S.sub.id)[S.sub.posto];
  S.taglio.height = 200; S.massimo = 1e4;
  batti('ArrowDown'); assert.equal(S.sub.id, pezzi[1]); batti('w'); assert.equal(S.sub.id, pezzi[0]);
  batti('f'); assert.equal(S.sub.posto, 1);
  batti(' '); assert.equal(pr.rune, 50, 'senza una stat Spazio non mette niente');
  const voci = R.vociSubstat(); batti('d'); assert.equal(S.sub.stat, voci[0]); batti('d'); assert.equal(S.sub.stat, voci[1]); batti('a'); assert.equal(S.sub.stat, voci[0]);
  batti(' '); assert.deepEqual([riga()[0], pr.rune], [voci[0], 45]);
  pr.substat[S.sub.id].righe[1][1] = 0; batti('d'); assert.equal(S.sub.stat, null, 'qui non c\'è niente da scegliere');
  batti(' '); assert.equal(pr.rune, 44); pr.substat[S.sub.id].righe[1][1] = 0;
  batti('c'); assert.ok(S.sub.cambia); batti('d'); assert.equal(S.sub.stat, voci[1], 'quella che c\'è si salta'); batti('r'); assert.ok(!S.sub.cambia); assert.equal(pr.rune, 44);
  batti('r'); assert.ok(S.togliendo); batti(' '); assert.ok(!S.togliendo && riga()[0], 'Spazio rinuncia'); batti('r'); batti('r'); assert.equal(riga()[0], null);
  batti('l'); assert.equal(S.luogo, 'paginaPezzo'); S.dalPezzo(); batti('v'); assert.equal(S.luogo, 'vena');
});
test('con il controller: si sceglie con il cursore, X toglie le substat o rinuncia', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), su = t => io.vaiSu(io.voci().find(v => v.t === t)), fai = a => { S.quietaTiro = 0; io.premi(a); };
  io.attivo = true; S.taglio.height = 200; S.massimo = 1e4; Object.defineProperty(Controller, 'fuoco', { get: () => io.fuoco, set() {}, configurable: true });
  const stat = libera(pr, S.sub.id, 0), { id } = S.sub;
  su(S.cornice.tocchi.find(t => t.stat === stat)); fai('conferma'); assert.equal(S.sub.stat, stat); assert.equal(pr.rune, 50);
  su(premi(S, 'sblocca')); conSeme(seme(pr, S.sub, x => x.grado === 0), () => fai('conferma')); assert.deepEqual([R.substatDi(pr, id)[0][0], pr.rune], [stat, 45]);
  io.premi('conferma'); assert.ok(pr.rune === 45 && !S.sub.cambia, 'premuto due volte non spende ancora'); fai('conferma'); assert.equal(pr.rune, 44, 'il cursore è già su Ritira');
  fai('ulti'); assert.ok(S.togliendo); fai('ulti'); assert.equal(R.substatDi(pr, id)[0][0], null);
  Object.defineProperty(Controller, 'fuoco', { value: null, writable: true, configurable: true });
});

test('le substat si leggono anche nella scheda e, dove ci stanno, nel negozio', () => {
  const pr = progressi(), S = schermata('it', 412, 915, S => S.schedaGear(S.corpo, 'lui')); S.partita.progressi = pr; S.rifai();
  const arma = pr.equip.lui.arma; assert.ok(!tutto(S).includes('Substat: '), 'niente negli slot, niente riga'); metti(pr, arma, [['critico', 1], [null, 0, 2], ['vita', 3, 1]]); S.rifai(); for (const [stat, ...grado] of R.substatPiene(R.substatDi(pr, arma))) assert.ok(letto(S, `${S.su('sigle.' + stat).replace('%', '')} ${S.valoreStat(stat, ...grado)}`), stat);
  assert.ok(letto(S, 'Substat: ') && !/null/.test(tutto(S)));
  const N = schermata('it', 1276, 636, S => S.negozio(S.corpo, S.partita)); N.partita.progressi = pr; Object.assign(N, { ramo: 'lui', pezzo: pr.equip.lui.arma }); N.rifai();
  assert.ok(tutto(N).includes('Substat: '));
  pr.gear[pr.equip.lui.arma] = 0; assert.equal(N.rigaSubstat(pr.equip.lui.arma), '');
});

test('ogni substat indossata si legge nelle statistiche della scheda, e nei confronti', () => {
  for (const lingua of Object.keys(TESTI)) for (const stat of R.vociSubstat()) {
    const pr = progressi(), S = schermata(lingua, 412, 915, S => S.schedaStatistiche(S.corpo, 'lui')), { arma, armatura } = pr.equip.lui, altre = R.vociSubstat().filter(k => k !== stat).slice(0, RIGHE - 1).map(k => [k, 0]);
    S.partita.progressi = pr; pr.substat[arma] = { righe: [[stat, ULTIMO], ...altre], rune: 0 }; pr.substat[armatura] = { righe: [[stat, ULTIMO], ...altre], rune: 0 };
    S.rifai(); assert.ok(!/undefined|NaN/.test(tutto(S)), tutto(S));
    const nome = S.su('voci.' + stat).replace(/ %$/, '').toLowerCase(), numero = `+${S.partita.cifra(SB.voci[stat][ULTIMO] * 2)}${SB.fisse.includes(stat) ? '' : '%'}`;
    if (['difesaFissa', 'difesa', 'danniSkill', 'danniUlti', 'resistenza', 'rottura', 'cureRicevute'].includes(stat)) assert.ok(letto(S, `${numero} ${nome}`) || letto(S, `${numero} ${S.maiuscola(nome)}`), `${numero} ${nome}: ${tutto(S)}`);
    for (const g of S.pezziSubstat('lui').filter(g => !R.effettiUlti(g))) for (const q of S.confrontoGear('lui', g)) assert.ok(!/undefined|NaN/.test(q.testo), q.testo);
  }
});
test('chi scala su vita o difesa: la pagina dice che le substat d\'attacco non gli servono, e in rosso', () => {
  for (const lingua of Object.keys(TESTI)) for (const ramo of TUTTI) {
    const S = apri(progressi(), ramo, [640, 360], lingua), { scala } = D.personaggi[ramo], c = S.cornice, scrive = c.testo; let rosse = '';
    c.testo = (x, y, t, colore, ...altro) => { if (colore === ASPETTO.colori.male) rosse += t + ' '; return scrive.call(c, x, y, t, colore, ...altro); };
    for (const stat of ['attacco', 'attaccoFisso', 'vita', 'difesa']) {
      S.partita.progressi.substat[S.sub.id] = { righe: [['critico', 0], ['critDanno', 0], ['ricarica', 0], ['velocita', 0], ['danniUlti', 0]], rune: 0 };
      rosse = ''; scegli(S, S.sub.id, 0, { cambia: true, stat });
      assert.ok(letto(S, fraseAttesa(S, stat)), `${ramo} ${stat}`);
      assert.equal(rosse.includes(S.su(`frasiScala.${scala || 'vita'}.attacco`).split(' ').slice(0, 2).join(' ')), !!scala && stat.startsWith('attacco'), `${ramo} ${stat}: ${rosse}`);
    }
  }
});
test('in testa al pezzo la stat principale: ATK per le armi, HP per le armature, al livello che ha; per chi scala su vita o difesa la resa, in percento', () => {
  for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) {
    let senza = 0;
    for (const alto of [false, true]) {
      const pr = progressi(undefined, undefined, 1); if (alto) for (const id of Object.keys(pr.gear)) { pr.gear[id] = D.gear[id].livelli.length; pr.refine[id] = D.crescitaGear.refine.prezzi.length; }
      for (const ramo of TUTTI) {
        const S = apri(pr, ramo, formato, lingua);
        for (const id of S.pezziSubstat(ramo)) {
          S.sub = { id, posto: 0, stat: null }; S.rifai(); controlla(S, `${id} ${pr.gear[id]}`);
          const k = principale(id), resa = k.startsWith('resa'), { [k]: quanto } = D.gear[id].livelli[pr.gear[id] - 1], sigla = { attacco: 'ATK', vita: 'HP', resaVita: 'HP→ATK', resaDifesa: 'DEF→ATK' }[k], cresce = quanto && quanto * (1 + D.crescitaGear.refine.base * R.refineDi(pr, id)), mostrato = resa ? Math.round(cresce * 10) / 10 : Math.round(cresce), grandi = S.cornice.scritte.filter(q => q.scala === 2).map(q => q.t);
          if (resa) {                         // è lunga: dove il doppio non ci sta è in piccolo
            const valore = `${S.partita.cifra(mostrato < 100 ? mostrato : Math.round(mostrato))}%`;
            if (grandi.length) assert.deepEqual(grandi, [sigla, valore], `${formato} ${id}`); else for (const t of [sigla, valore]) assert.ok(S.cornice.scritte.some(q => q.t === t), `${formato} ${id}: manca ${t}`);
          } else if (quanto) assert.deepEqual(grandi, [sigla, S.partita.cifra(mostrato)], `${formato} ${id}`);
          else { senza++; assert.equal(S.mainStat(id), null); assert.deepEqual(grandi, [], `${id}: niente riga vuota`); }
        }
      }
    }
    const zero = Object.keys(D.gear).filter(id => TUTTI.includes(D.gear[id].per)).flatMap(id => [D.gear[id].livelli[0], D.gear[id].livelli.at(-1)].filter(l => !l[principale(id)]));
    assert.equal(senza, zero.length);
  }
});
test('le stat che sono punti si scrivono senza "%", le altre con', () => {
  assert.ok(SB.fisse.length); assert.equal(R.vociSubstat().length, 16);
  for (const lingua of Object.keys(TESTI)) {
    const pr = progressi(), S = apri(pr, 'lui', [640, 360], lingua), { id } = S.sub, scritto = t => S.cornice.scritte.some(q => q.t === t), N = schermata(lingua, 1276, 636, S => S.negozio(S.corpo, S.partita)), G = schermata(lingua, 412, 915, S => S.schedaGear(S.corpo, 'lui'));
    N.partita.progressi = G.partita.progressi = pr;
    for (const stat of R.vociSubstat()) SB.voci[stat].forEach((n, grado) => {
      const numero = `+${S.partita.cifra(n)}${SB.fisse.includes(stat) ? '' : '%'}`, detto = S.statScritta([stat, grado]);
      assert.equal(S.valoreStat(stat, grado), numero);
      assert.ok(detto.endsWith(' ' + numero) && detto.split('%').length === (SB.fisse.includes(stat) ? 1 : 2), detto);
      const altre = R.vociSubstat().filter(k => k !== stat).slice(0, RIGHE - 1).map(k => [k, 0]);
      // Sulla riga, tra i quattro valori, quando è uscita, quando c'era prima
      metti(pr, id, [[stat, grado], ...altre]); scegli(S, id, 0); assert.ok(scritto(numero), `riga ${detto}`);
      const voluta = libera(pr, id, 0); S.uscito = { id, posto: 0, stat: voluta, uscito: 0, grado: 0, prima: [stat, grado], scelta: true, sale: true }; S.rifai(); assert.ok(S.cornice.scritte.some(q => q.t.startsWith(S.su('era', { stat: '' })) && q.t.endsWith(' ' + numero)), `c'era ${detto}`);
      metti(pr, id, altre); scegli(S, id, RIGHE - 1, { stat }); assert.ok(scritto(numero), `valori ${detto}`);
      // La scheda e il negozio
      const suo = pr.equip.lui.arma, era = pr.substat[suo]; pr.substat[suo] = { righe: [[stat, grado], ...altre], rune: 0 };
      const corto = `${S.su('sigle.' + stat).replace('%', '')} ${numero}`;
      G.rifai(); assert.ok(letto(G, corto), `scheda ${corto}`); Object.assign(N, { ramo: 'lui', pezzo: suo }); N.rifai(); assert.ok(letto(N, corto), `negozio ${corto}`);
      if (era) pr.substat[suo] = era; else delete pr.substat[suo];
    });
  }
});
test('ogni stat ha nome, sigla, frase e icona, in tutte e due le lingue', () => {
  const voci = R.vociSubstat(), S = apri(progressi()), nomi = ASPETTO.icone.nomi;
  for (const [lingua, T] of Object.entries(TESTI)) {
    const { voci: n, sigle, frasi } = T.grafica.substat;
    for (const gruppo of [n, sigle, frasi]) {
      assert.deepEqual(Object.keys(gruppo), voci, lingua);
      assert.equal(new Set(Object.values(gruppo)).size, voci.length, `${lingua}: due uguali`);
      for (const t of Object.values(gruppo)) assert.ok(t && !/[—–]/.test(t), t);
    }
    // Due righe accanto, a 640x360, e una sola in verticale, a 360x640
    const dentro = ASPETTO.substat.riquadro(640) - 24, largo = dentro - Math.floor(dentro * ASPETTO.substat.sinistra) - 10;
    for (const k of voci) { assert.ok(S.cornice.aCapo(frasi[k], largo).length <= 2, `${lingua} ${k}: più di due righe`); assert.ok(S.cornice.larga(frasi[k]) <= 336, `${lingua} ${k}: più di una riga in verticale`); }
  }
  for (const k of voci) assert.ok(nomi.includes(ASPETTO.substat.icone[k]), k);
});

// --- Gli upgrade --------------------------------------------------------------------
for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`${formato.join('x')} ${lingua}: uno slot con gli upgrade somma i valori e dice quanti ne ha, anche da vuoto`, () => {
  for (const ramo of ['lui', 'pietra', 'vera']) for (const stat of R.vociSubstat()) {
    const pr = progressi(), S = apri(pr, ramo, formato, lingua), { id } = S.sub, scritto = t => S.cornice.scritte.some(q => q.t === t);
    metti(pr, id, [[stat, ULTIMO, ...Array(3).fill(ULTIMO)], [null, 0, 1, 1]]); scegli(S, id, 0); controlla(S, `${ramo} ${stat}`);
    const somma = `+${S.partita.cifra(R.valoreSubstat(stat, ...Array(4).fill(ULTIMO)))}${SB.fisse.includes(stat) ? '' : '%'}`;
    assert.ok(scritto(somma) && scritto('+3') && scritto('+2') && (scritto(S.su('vuoto')) || scritto(S.su('vuotoSolo'))), `${stat}: ${somma} in ${tutto(S)}`);
    const altra = R.vociSubstat().find(k => k !== stat); scegli(S, id, 1, { stat: altra }); controlla(S, `${ramo} vuoto con upgrade`); valoriLetti(S, altra, [1, 1]);
  }
});

// --- La Vena -------------------------------------------------------------------------
for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`la Vena ${formato.join('x')} ${lingua}: pagina, run in corso, vinta e persa`, () => {
  for (const pr of [progressi(3), progressi()]) {
    const S = apri(pr, 'lui', formato, lingua, 'vena'), p = S.partita, ok = caso => { assert.ok(!/undefined|\{|NaN|grafica\./.test(tutto(S)), `${caso}: ${tutto(S)}`); for (const f of [S.corpo, S.cornice]) for (const q of f.scritte) assert.ok(q.x >= 0 && q.x + q.l <= formato[0], `${caso}: "${q.t}" esce`); };
    p.borgo = { novita: false, arriva(...x) { this.dove = x; } }; p.schermate = S; p.piano = () => {}; p.ferma = () => {};
    ok('pagina'); assert.ok(!premi(S, 'entra').ferma);
    premi(S, 'entra').azione();
    assert.ok(p.stato.vena && R.inCorso(p.stato)); assert.deepEqual(p.numeroVena(), { scontro: 1, scontri: D.vena.piani.length });
    S.vai('vena'); ok('in corso'); assert.ok(premi(S, 'entra').ferma); assert.ok(tutto(S).includes(p.tVena('inCorso', p.stato)));
    const suo = p.stato; premi(S, 'entra').azione(); assert.equal(p.stato, suo, 'non si perde la run in corso');
    S.corpo.tocchi.find((t, i) => S.corpo.pulsanti[i]?.t === S.v('abbandona') || (t.bottone && !t.vivo)).azione();
    assert.equal(S.luogo, 'abbandona'); ok('abbandona'); assert.ok(S.corpo.scritte.map(q => q.t).join(' ').includes(p.tVena('abbandonaTesto', suo)));
    S.corpo.tocchi.at(-1).azione(); assert.deepEqual([p.stato, S.luogo], [null, 'vena'], 'abbandonata, si torna qui');
    for (const fase of ['uscita', 'sconfitta']) {
      p.entraVena(); Object.assign(p.stato, { fase, piano: D.vena.piani.at(-1) }); if (fase === 'uscita') p.stato.guadagni.rune = D.vena.rune;
      S.vai('riepilogo'); ok(fase);
      assert.ok(tutto(S).includes(p.tVena(fase === 'uscita' ? 'vinta' : 'persa')));
      assert.equal(tutto(S).includes(`+${D.vena.rune}`), fase === 'uscita');
      const ripeti = S.cornice.tocchi.find(t => t.tasto === 'ripeti'), prima = p.stato; assert.ok(ripeti); ripeti.azione(); assert.ok(p.stato !== prima && p.stato.vena, 'si ripete');
      p.stato = prima; S.venaDa = 'nani'; p.esci(); assert.equal(S.luogo, 'nani');
    }
  }
});
test('nella Vena va anche la squadra della gilda, e si ripete con la stessa', () => {
  const S = apri(progressi(), 'lui', undefined, undefined, 'vena'), p = S.partita;
  p.borgo = { novita: false, arriva() {} }; p.schermate = S; p.piano = () => {};
  assert.ok(S.puoSeconda('vena')); S.conGilda = true; S.rifai(); premi(S, 'entra').azione();
  assert.ok(p.stato.gilda && p.stato.vena && p.stato.eroi.every(e => R.dellaGilda(e.id)));
  p.stato.fase = 'sconfitta'; S.conGilda = false; S.vai('riepilogo');
  S.cornice.tocchi.find(t => t.tasto === 'ripeti').azione(); assert.ok(p.stato.gilda);
});
test('dalla Vena si torna da dove si era venuti: dai nani, o nella miniera se ci si era arrivati dal filone', () => {
  for (const lingua of Object.keys(TESTI)) {
    const S = apri(progressi(undefined, 0), 'lui', undefined, lingua), p = S.partita, t = TESTI[lingua].grafica, fine = () => { p.stato = { ...R.iniziaVena(p.progressi, 1), fase: 'sconfitta' }; const nome = S.tornando(p.stato); p.stato = null; return nome; };
    assert.ok(tutto(S).includes(t.substat.titolo));
    for (const apre of [() => { S.tasto = null; S.tastoSubstat({ key: 'v' }); }, () => S.cornice.tocchi.find(t => t.tasto?.[1] === 'V').azione()]) {
      S.apriSubstat(); apre(); assert.deepEqual([S.luogo, S.venaDa, fine()], ['vena', 'nani', t.vena.torna]);
      S.indietro(); assert.equal(S.luogo, 'nani');
    }
    S.apriVena(); assert.deepEqual([S.luogo, S.venaDa, fine()], ['vena', null, t.vena.tornaMiniera]);
    S.villaggio = () => null; S.vai('squadraVena'); S.vai('vena'); S.indietro(); assert.equal(S.luogo, 'villaggio', 'cambiare squadra non cambia da dove si viene');
  }
});
test('chiuse finché non si finisce la zona giusta', () => {
  const pr = progressi(REGIONI.indexOf(SB.dopo)), S = apri(pr); S.sub.stat = 'critico';
  const prima = JSON.stringify(pr); S.mettiStat(); S.tiraValore(); S.togliSubstat();
  assert.ok(!R.substatAperte(pr)); assert.equal(JSON.stringify(pr), prima); assert.equal(R.iniziaVena(pr, 1), null);
});
test('se l\'ultimo nemico cade nel suo turno, la stanza del secondo scontro si rifà lo stesso', async () => {
  const p = progressi(3); let prima = null;
  const passo = s => { if (s.fase === 'avanza') return R.avanza(s); if (s.fase === 'parata') return R.risolviParata(s, 'perfetta'); if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s)); const u = R.ultiAutomatica(s); if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio); const m = R.sceltaAutomatica(s); return R.esegui(s, m.skill, m.bersaglio); };
  for (let k = 0; k < 600 && !prima; k++) for (const s = R.iniziaVena(p, k * 7919 + 3), piano = s.piano; R.inCorso(s) && s.piano === piano;) { const era = structuredClone(s); passo(s); if (era.fase === 'avanza' && s.piano !== piano && R.inCorso(s)) { prima = era; break; } }
  assert.ok(prima, 'capita');
  const P = schermata('it', 640, 360, () => {}).partita; let rifatta = 0;
  Object.assign(P, { progressi: p, stato: prima, giro: 0, occupato: false, auto: false, inScena: prima.piano, incassa: e => e, mostra: async () => false, dico() {}, invita: () => assert.fail('la mano passa al giocatore senza la stanza nuova'),
    allinea() { assert.equal(this.stato.piano, this.inScena, 'non si disegna chi non è ancora in scena'); }, piano() { rifatta++; }, stanza: { pausa: async () => {} }, schermate: { dopoScontro: (conto, poi) => poi(), chiudi() {}, vai() {} } });
  await P.ciclo(); assert.equal(rifatta, 1);
});
