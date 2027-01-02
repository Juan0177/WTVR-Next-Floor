// I salvataggi delle versioni dalla 54 alla 66 letti da quella di adesso: un livello di gear per zona, le substat scelte con il valore "alto", l'oro dei refine e le rune che tornano, e la run in corso. node --test prove/gear-salvataggi.js
// salvataggi-vecchi.json.gz tiene sette salvataggi veri, scritti dalle regole di allora, e i numeri di ogni pezzo ai 28 livelli che aveva dalla 61 alla 65. Non si può rifare: quelle regole non ci sono più
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { DATI, creaRegole } = require('./carica')(), { gildaCresciuta } = require('./carica'), R = creaRegole(DATI), D = R.dati, ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), PEZZI = Object.keys(D.gear), voci = R.vociSubstat();
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const { salvataggi, tabelle } = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'salvataggi-vecchi.json.gz')))), copia = x => JSON.parse(JSON.stringify(x));
// Dove finiva ogni tappa dei 28 livelli di allora, e quanto costava ogni refine
const FINE = [1, 3, 5, 10, 15, 20, 25, 26, 27, 28], REFINE = [80, 160, 320, 640, 1280, 2500, 5000, 10000], somma = l => l.reduce((a, b) => a + b, 0);
// La prima tappa di un pezzo: quelli che arrivano più avanti hanno meno livelli, e finiscono tutti insieme
const DOPO = [undefined, undefined, 'cripta', 'fucina', 'castello', 'osservatorio', 'teatro', 'tribunale', 'giardino', 'casa'], tappe = id => { const { livelli } = D.gear[id], i = livelli.findIndex(l => l.dopo), prima = DOPO.indexOf(livelli[i].dopo) - i; return FINE.slice(prima, prima + livelli.length); };
// Fino alla 66 una substat aveva un valore solo: è quello che adesso si chiama alto
const ALTO = 2, UNICO = { vitaFissa: 25, vita: 8, attaccoFisso: 5, attacco: 5, difesaFissa: 5, difesa: 5, critico: 5, critDanno: 12, ricarica: 12, velocita: 5, danniSkill: 8, danniUlti: 10, resistenza: 15, rottura: 10, cure: 10, cureRicevute: 10 };
const conNomi = substat => Object.fromEntries(Object.entries(substat).map(([id, sue]) => [id, sue.map(([stat, grado]) => { assert.equal(grado, ALTO, `${id} ${stat}`); return stat; })]));
const diAdesso = (id, n) => tappe(id).findIndex(fine => fine >= n) + 1, diAllora = (id, livello) => tappe(id)[livello - 1];
// Le cinque substat che ogni pezzo aveva da solo fino alla 64
const SERIE = { spada: ['attacco', 'vita', 'ricarica', 'difesaFissa', 'resistenza'], corazza: ['vita', 'velocita', 'critDanno', 'attaccoFisso', 'cureRicevute'], bastone: ['vitaFissa', 'critDanno', 'vita', 'difesaFissa', 'rottura'], veste: ['vita', 'critico', 'cure', 'vitaFissa', 'resistenza'] };
const eroiDi = s => [...s.eroi, ...(s.schiera?.altra.eroi || []), ...(s.stampede?.altra.eroi || []), ...s.dimenticati.map(x => x.eroe).filter(Boolean)], leggi = v => R.leggiSalvataggio(JSON.stringify(v));

// Chi ha finito le zone fino a quella compresa, con tutti i compagni e la gilda
function progressi(fino = 'casa') {
  const p = R.nuoviProgressi(); for (const id of ZONE.slice(0, ZONE.indexOf(fino) + 1)) { p.completate[id] = 1; p.vinti[DATI.regioni[id].capo] = 1; }
  p.vinti.guardiano = 1; p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || DATI.personaggi[id].comprabile);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista']) assert.ok(R.scegliRecluta(p, id));
  for (const id of Object.keys(p.livelli)) p.livelli[id] = DATI.regioni[fino].livelloMassimo;
  Object.assign(p, { oro: 1e7, quest: 3, ingaggi: [...R.capitoli] }); require('./carica').sede(R, p); for (const id of Object.keys(DATI.gilda.personaggi)) assert.ok(R.arruola(p, id), id); gildaCresciuta(R, p);
  for (const id of Object.keys(p.gear)) p.gear[id] = D.gear[id].iniziale ? R.livelloMassimo(p, id) : 1;
  return p;
}
// Riporta un salvataggio scritto adesso a com'era in quella versione, dalla 54 alla 66: ogni passaggio toglie o rimette quello che la versione dopo ha cambiato
function comeNella(versione, p, s = null) {
  const v = JSON.parse(R.scriviSalvataggio(p, {}, s)), q = v.progressi, eroi = f => { if (v.run) for (const e of eroiDi(v.run)) f(e); }, senza = (...k) => eroi(e => { for (const x of [e, e.basi]) for (const y of k) delete x[y]; });
  if (versione <= 66) q.substat = Object.fromEntries(Object.entries(q.substat).map(([id, sue]) => [id, sue.map(([stat]) => stat)]));
  if (versione >= 61 && versione <= 65) { for (const [id, n] of Object.entries(q.gear)) if (n) q.gear[id] = diAllora(id, n); q.refine = {}; eroi(e => { e.refineUlti = e.perUlti.map(() => 0); }); }
  if (versione <= 64) { q.rune = Math.floor(q.rune / 5); delete q.runeUsate; Object.assign(q, { tiro: null, substat: {} }); if (versione >= 61) q.spesa = {}; }
  if (versione <= 63) { eroi(e => { e.basi.attacco = e.attacco; }); senza('scala', 'resa', 'difesa', 'para'); }
  if (versione <= 62) eroi(e => { delete e.intoccabile; });
  if (versione <= 61) { delete q.ingaggi; if (v.run) { delete v.run.ingaggio; delete v.run.cottimo; delete v.run.guadagni.oroIngaggio; } }
  if (versione <= 59) senza('vitaFissa', 'attaccoFisso', 'difesaFissa', 'difesaPiu', 'danniSkill', 'danniUlti', 'resistenza', 'rottura', 'cureRicevute');
  if (versione <= 54) { for (const k of ['rune', 'substat', 'tiro', 'scelte', 'finali', 'finale', 'finaleAperto', 'rapito', 'liberato']) delete q[k]; senza('ricarica'); if (v.run) { delete v.run.guadagni.rune; delete v.run.vena; delete v.run.avanzo; eroi(e => { delete e.avanzo; }); } }
  v.versione = versione;
  return v;
}
const VERSIONI = [54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66], A28 = VERSIONI.filter(v => v >= 61 && v <= 65), DA10 = VERSIONI.filter(v => !A28.includes(v));

// --- Salvataggi veri ---
for (const { nome, eroi, salvataggio } of salvataggi) test(`un salvataggio vero, versione ${nome}: si apre, la run continua con i suoi numeri, oro e rune tornano`, () => {
  const { versione, progressi: v } = salvataggio, letto = leggi(salvataggio); assert.ok(letto?.convertito); const { progressi: q, run } = letto;
  assert.ok(run); assert.deepEqual(eroiDi(run).map(e => [e.id, e.attacco, e.pvMax, e.velocita]), eroi); assert.ok(eroiDi(run).every(e => !('refineUlti' in e)));
  assert.equal(!!q.ripartenza, !!v.ripartenza); assert.ok(!['refine', 'tiro', 'spesa', 'perZona'].some(k => k in q));
  if (versione === 66) { assert.deepEqual(conNomi(q.substat), v.substat); const ribalta = Object.fromEntries(Object.keys(DATI.regioni).filter(R.rovescia).map(id => [id, 0])), capi = Object.fromEntries(Object.keys(q.vinti).filter(id => R.rovescia(R.postoCapo(id).regione)).map(id => [id, 0])); assert.equal(q.trasferta, false); const { trasferta, ...resto } = copia({ ...q, substat: 0 }); assert.deepEqual(resto, { ...v, substat: 0, completate: { ...v.completate, ...ribalta }, scalati: { ...v.scalati, ...ribalta }, vinti: { ...v.vinti, ...capi } }, 'e tutto il resto è com\'era'); }
  let oro = v.oro, rune = versione >= 65 ? v.rune : (v.rune + (v.tiro ? 1 : 0)) * 5;
  for (const [id, n] of Object.entries(v.gear)) {
    if (!n) { assert.ok(!q.gear[id] && !(id in q.substat), id); continue; }
    assert.equal(q.gear[id], A28.includes(versione) ? diAdesso(id, n) : n, `${id} al ${n}`); oro += somma(REFINE.slice(0, v.refine?.[id] || 0));
    if (versione === 66) continue;
    const { righe = [], rune: spese, mancati } = v.substat[id] || {}, sue = conNomi(q.substat)[id] || [], scelte = righe.filter(([stat, grado]) => stat && grado > 0).map(([stat]) => stat);
    assert.deepEqual(sue.filter(k => !righe.some(([x]) => x === k)).filter(k => !(versione < 64 && D.personaggi[D.gear[id].per].scala && k.startsWith(D.personaggi[D.gear[id].per].scala))), [], `${id}: nessuna che non aveva`);
    if (versione >= 64) assert.deepEqual(scelte.filter(k => !sue.includes(k)), [], `${id}: quelle scelte restano`);
    rune += versione === 65 ? Math.max(0, (spese || 0) - sue.length * 5) : mancati > 0 && !sue.length ? 1 : 0;
  }
  assert.deepEqual([q.oro, q.rune], [oro, rune]); assert.deepEqual(copia(leggi(JSON.parse(R.scriviSalvataggio(q, letto.altro, run)))), copia({ progressi: q, altro: letto.altro, run }), 'e si risalva');
  let passi = 0; for (; passi < 40 && R.inCorso(run); passi++) passo(run); assert.ok(passi > 0 && eroiDi(run).every(e => [e.attacco, e.pv].every(Number.isFinite)), 'e si gioca');
});
test('i salvataggi veri provano quello che serve: pezzi per le ulti, due squadre, Stampede, chi è stato dimenticato, ripartenza, tiro in sospeso, refine, slot vuoti', () => {
  const c = f => assert.ok(salvataggi.some(({ salvataggio: { progressi: p, run } }) => f(p, run)), String(f));
  for (const f of [(p, s) => eroiDi(s).some(e => e.refineUlti?.some(n => n > 0)), (p, s) => s.schiera?.altra.eroi.length, (p, s) => s.stampede?.altra.eroi.length, (p, s) => s.dimenticati.some(x => x.eroe), p => p.ripartenza, p => p.tiro, p => Object.values(p.refine || {}).includes(8), p => Object.values(p.substat).some(x => Array.isArray(x) && x.length === 5), p => Object.values(p.substat).some(x => Array.isArray(x) && x.length < 5), p => Object.values(p.substat).some(x => x.righe?.some(r => r[0] === null && r.length > 2)), p => Object.values(p.substat).some(x => x.mancati > 0)]) c(f);
});
function passo(s) {
  for (const n of s.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: D.nemici[n.tipo].barre || 1 }); for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
  if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else if (s.fase === 'schieramento') (s.stampede ? R.entraOndata : R.entraMeta)(s);
  else if (s.fase === 'lato') R.scegliLato(s, 0); else if (s.fase === 'dimentica') R.dimentica(s, R.daDimenticare(s)[0], s.eroi.at(-1).id); else if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
  else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
}

// --- Il gear ---
test('ogni pezzo, a ognuno dei 28 livelli di allora, va al primo livello di adesso che vale almeno quanto prima', () => {
  const p = progressi(); assert.deepEqual(Object.keys(tabelle).sort(), [...PEZZI].sort());
  for (const versione of [61, 65]) for (let n = 1; n <= 28; n++) {
    const v = comeNella(versione, p); for (const id of PEZZI) v.progressi.gear[id] = n; const { gear } = leggi(v).progressi;
    for (const id of PEZZI) {
      const adesso = R.effettiGear(id, gear[id]), { [n - 1]: sotto } = tappe(id); assert.equal(gear[id], diAdesso(id, n), `${id} ${n}`); if (gear[id] > 1) assert.ok(tappe(id)[gear[id] - 2] < n, `${id} ${n}: uno sotto valeva meno`);
      // La resa ha un decimale solo: al livello 3 quattro armi ne perdono uno, perché salendo per due livelli ne guadagnavano due
      for (const [k, valori] of Object.entries(tabelle[id])) assert.ok((adesso[k] ?? 0) >= valori[n - 1] - (k.startsWith('resa') && n === 3 ? 0.1 + 1e-9 : 0), `${id} ${k} al ${n}: ${valori[n - 1]} -> ${adesso[k]}`);
    }
  }
});
test('fino alla 60, e nella 66, il gear era già a un livello per zona, e resta dov\'è', () => {
  for (const versione of DA10) for (let n = 1; n <= 10; n++) { const p = progressi(), v = comeNella(versione, p); for (const id of PEZZI) v.progressi.gear[id] = Math.min(n, D.gear[id].livelli.length); assert.deepEqual(leggi(v).progressi.gear, v.progressi.gear, `${versione} ${n}`); }
});
test('un livello che non esisteva non si legge', () => {
  for (const [versione, n] of [[65, 29], [65, 1.5], [65, -1], [65, 'x'], [61, 1e300], [60, 11], [60, 28], [66, 11], [66, -1]]) { const v = comeNella(versione, progressi()); v.progressi.gear.spada = n; assert.equal(leggi(v), null, `${versione} ${n}`); }
  const v = comeNella(65, progressi()); v.progressi.gear.boh = 28; v.progressi.refine.boh = 3; v.progressi.substat.boh = { righe: [], rune: 50 }; assert.ok(leggi(v)); assert.ok(!('boh' in leggi(v).progressi.gear));
});
test('l\'oro dei refine torna tutto, per ogni pezzo che si ha', () => {
  const p = progressi();
  for (const versione of A28) for (let n = 0; n <= 8; n++) { const v = comeNella(versione, p); v.progressi.refine = { spada: n, veste: 8, bastone: 1 }; assert.equal(leggi(v).progressi.oro, p.oro + somma(REFINE.slice(0, n)) + 19980 + 80, `${versione} ${n}`); }
  const v = comeNella(65, p); v.progressi.gear.lamaPozzo = 0; v.progressi.refine = { lamaPozzo: 8, spada: 'x', arco: -1, corazza: null }; assert.equal(leggi(v).progressi.oro, p.oro, 'refine che non possono essere non danno niente'); v.progressi.refine = null; assert.ok(leggi(v));
});

// --- Substat e rune ---
const conSubstat = (versione, substat, altro = {}) => { const v = comeNella(versione, { ...progressi(), rune: 0 }); Object.assign(v.progressi, { substat, rune: 7 }, altro); const { progressi: q } = leggi(v); return { sue: conNomi(q.substat), rune: q.rune, usate: q.runeUsate }; }, diSerie = (id, piu = {}) => SERIE[id].map((k, i) => piu[i] || [k, 0]);
test('dalla 55 alla 64: quelle di serie mai toccate spariscono, quelle scelte restano, le rune valgono cinque', () => {
  for (const versione of [60, 61, 62, 63, 64]) {
    for (const id of Object.keys(SERIE)) assert.deepEqual(conSubstat(versione, { [id]: { righe: diSerie(id), mancati: 0 } }), { sue: {}, rune: 35, usate: 0 }, `${versione} ${id}`);
    assert.deepEqual(conSubstat(versione, { spada: { righe: diSerie('spada', { 1: ['critico', 0, 2], 2: ['ricarica', 2], 4: ['resistenza', 0, 1, 1] }), mancati: 0 } }), { sue: { spada: ['critico', 'ricarica'] }, rune: 35, usate: 10 }, `${versione}: cambiata, o alzata di grado. Un upgrade non è una scelta`);
    assert.deepEqual(conSubstat(versione, { spada: { righe: ['critico', 'critDanno', 'cure', 'rottura', 'danniUlti'].map((k, i) => [k, i % 3]), mancati: 2 } }), { sue: { spada: ['critico', 'critDanno', 'cure', 'rottura', 'danniUlti'] }, rune: 35, usate: 25 });
    assert.deepEqual(conSubstat(versione, {}, { tiro: { id: 'spada', posto: 0, stat: 'critico', grado: 1 } }), { sue: {}, rune: 40, usate: 0 }, `${versione}: il tiro da decidere torna indietro`);
    assert.deepEqual(conSubstat(versione, { spada: { righe: diSerie('spada'), mancati: 1 } }).rune, 36, `${versione}: e anche la runa andata a vuoto`);
  }
  for (const versione of [55, 59]) assert.deepEqual(conSubstat(versione, { corazza: { righe: [['vita', 0], ['critico', 0], ['critDanno', 1]], mancati: 0 } }), { sue: { corazza: ['critico', 'critDanno'] }, rune: 35, usate: 10 }, `${versione}: allora erano tre`);
  assert.deepEqual(conSubstat(54, undefined, { rune: undefined }), { sue: {}, rune: 0, usate: 0 });
});
test('fino alla 63: le substat d\'attacco scelte da chi scala sulla vita diventano di vita', () => {
  for (const versione of [59, 60, 61, 63]) {
    assert.deepEqual(conSubstat(versione, { bastone: { righe: [['attacco', 2], ['critDanno', 0], ['critico', 1], ['attaccoFisso', 1], ['rottura', 0]].slice(0, versione < 60 ? 3 : 5), mancati: 0 } }).sue, { bastone: versione < 60 ? ['vita', 'critico'] : ['vita', 'critico', 'vitaFissa'] }, String(versione));
    assert.deepEqual(conSubstat(versione, { bastone: { righe: [['attacco', 0], ['critDanno', 0], ['vita', 0]].concat(versione < 60 ? [] : [['difesaFissa', 0], ['rottura', 0]]), mancati: 0 } }).sue, {}, `${versione}: quella di serie sparisce`);
  }
  assert.deepEqual(conSubstat(64, { bastone: { righe: [['attacco', 2], ['critDanno', 0], ['vita', 0], ['difesaFissa', 0], ['rottura', 0]], mancati: 0 } }).sue, { bastone: ['attacco'] }, 'dalla 64 chi la sceglieva la voleva');
});
test('dalla 65: gli slot vuoti non lasciano niente, e le rune spese oltre cinque per substat tornano', () => {
  const casi = [
    [[['critico', 0], [null, 0], [null, 0, 3], [null, 0], [null, 0]], 5, ['critico'], 0], [[['critico', 3, 1, 1], ['vita', 2], [null, 0], [null, 0], [null, 0]], 37, ['critico', 'vita'], 27], [[[null, 0, 1], [null, 0], [null, 0], [null, 0], [null, 0]], 0, undefined, 0],
    [diSerie('spada'), 0, undefined, 0], [diSerie('spada', { 3: ['difesaFissa', 1] }), 1, ['difesaFissa'], 0], [diSerie('spada').with(1, ['vita', 0]), 5, undefined, 5],
    [['critico', 'cure', 'rottura', 'velocita', 'danniSkill'].map(k => [k, 3, 3]), 61, ['critico', 'cure', 'rottura', 'velocita', 'danniSkill'], 36],
  ];
  for (const [righe, rune, sue, tornano] of casi) assert.deepEqual(conSubstat(65, { spada: { righe, rune } }, { runeUsate: 80 }), { sue: sue ? { spada: sue } : {}, rune: 7 + tornano, usate: 80 }, JSON.stringify(righe));
});
test('dalla 64 e dalla 65 le rune tornano contando cinque per substat, quanto costava allora, qualunque sia il costo di adesso', () => {
  const tre = [['critico', 1], ['cure', 2], ['rottura', 1]], v64 = comeNella(64, progressi()), v65 = comeNella(65, progressi());
  Object.assign(v64.progressi, { rune: 7, substat: { spada: { righe: [...tre, ['vita', 0], ['ricarica', 0]], mancati: 0 }, corazza: { righe: diSerie('corazza'), mancati: 2 } }, tiro: { id: 'arco', posto: 0, stat: 'critico', grado: 1 } });
  Object.assign(v65.progressi, { rune: 7, runeUsate: 90, substat: { spada: { righe: [...tre, [null, 0], [null, 0]], rune: 40 }, corazza: { righe: [['critico', 0], [null, 0], [null, 0], [null, 0], [null, 0]], rune: 5 }, arco: { righe: [[null, 0]], rune: 8 } } });
  for (const [costo, ritira] of [[DATI.substat.costo, DATI.substat.ritira], [5, 1], [1, 1], [10, 5], [37, 20]]) {
    const allora = creaRegole({ ...DATI, substat: { ...DATI.substat, costo, ritira } }), dopo = v => { const { rune, runeUsate, substat } = allora.leggiSalvataggio(JSON.stringify(v)).progressi; return [rune, runeUsate, conNomi(substat)]; }; assert.equal(allora.dati.substat.costo, costo);
    assert.deepEqual(dopo(v64), [7 * 5 + 5 + 1, 16, { spada: ['critico', 'cure', 'rottura'] }], `64, ${costo}: sette in tasca, il tiro da decidere e la runa andata a vuoto`);
    assert.deepEqual(dopo(v65), [7 + (40 - 3 * 5) + 8, 90, { spada: ['critico', 'cure', 'rottura'], corazza: ['critico'] }], `65, ${costo}: quelle spese oltre cinque per substat`);
  }
});
test('substat rovinate in un salvataggio di prima non fermano la lettura, e non danno rune dal niente', () => {
  const buona = { righe: [['critico', 2], ...diSerie('corazza').slice(1)], mancati: 0, rune: 5 };
  for (const versione of VERSIONI.filter(v => v >= 55 && v <= 65)) for (const x of [null, 3, 'x', {}, [], { righe: null }, { righe: 'x' }, { righe: [] }, { righe: [null, 1] }, { righe: [[]] }, { righe: [['boh', 2]] }, { righe: [['toString', 2]] }, { righe: [['critico', 'x']] }, { righe: [[{}, 1]] }]) {
    const { sue, rune } = conSubstat(versione, { spada: x, corazza: buona }, versione === 65 ? { runeUsate: 5 } : {}); assert.ok(sue.corazza.includes('critico'), `${versione} ${JSON.stringify(x)}`); assert.ok(!sue.spada || sue.spada.every(k => voci.includes(k))); assert.equal(rune, versione === 65 ? 7 : 35);
  }
  const doppie = conSubstat(65, { spada: { righe: [['critico', 1], ['critico', 2], ['vita', 1], ['cure', 1], ['cure', 1]], rune: 25 } }, { runeUsate: 25 }); assert.deepEqual([doppie.sue.spada, doppie.rune], [['critico', 'vita', 'cure'], 17]);
  for (const rune of [-50, 1.5, 1e300, 'x', null, undefined]) assert.equal(conSubstat(65, { spada: { righe: [['critico', 1]], rune } }, { runeUsate: 5 }).rune, 7, `rune spese: ${rune}`);
  for (const substat of [null, undefined, 'x', []]) for (const versione of [60, 64, 65]) assert.deepEqual(conSubstat(versione, substat, versione === 65 ? { runeUsate: 5 } : {}).sue, {}, `${versione} ${substat}`);
});

// --- Dalla 66 ---
test('dalla 66: il valore solo di prima diventa alto, e nessuna substat vale meno di prima', () => {
  for (const [stat, valore] of Object.entries(UNICO)) assert.ok(R.valoreSubstat(stat, ALTO) >= valore, `${stat}: chi l'aveva scelta aveva questo, e non deve perderlo`); assert.deepEqual(Object.keys(UNICO).sort(), [...voci].sort());
  const p = progressi(), nude = Object.fromEntries(Object.keys(D.personaggi).map(e => [e, R.statistiche(p, e)])); PEZZI.forEach((id, k) => { if (p.gear[id] && k % 7) p.substat[id] = voci.map((_, i) => voci[(k + i * 3) % 16]).slice(0, k % 6).map(stat => [stat, ALTO]); if (!p.substat[id]?.length) delete p.substat[id]; }); Object.assign(p, { rune: 41, runeUsate: 320 });
  const v = comeNella(66, p), letto = leggi(v), q = letto.progressi; assert.ok(letto.convertito); assert.ok(Object.values(v.progressi.substat).flat().every(x => typeof x === 'string')); assert.deepEqual(conNomi(q.substat), v.progressi.substat); assert.deepEqual(copia(q), copia(p)); let conta = 0;
  for (const e of Object.keys(D.personaggi)) {
    const attesa = Object.fromEntries(voci.map(k => [k, 0])); for (const id of Object.values(q.equip[e] || {})) for (const stat of v.progressi.substat[id] || []) attesa[stat] += R.valoreSubstat(stat, ALTO) / (R.substatFissa(stat) ? 1 : 100);
    const somma = R.sommaSubstat(q, e); for (const k of voci) assert.ok(Math.abs(somma[k] - attesa[k]) < 1e-9, `${e} ${k}`); assert.deepEqual(R.statistiche(q, e), R.statistiche(p, e)); conta += JSON.stringify(R.statistiche(q, e)) !== JSON.stringify(nude[e]);
  }
  assert.ok(conta > 10, String(conta));
});
test('dalla 66: substat rovinate o con una stat che non c\'è si perdono solo su quel pezzo, e nella 67 i nomi senza valore non si leggono', () => {
  const dalla = (versione, substat) => { const v = JSON.parse(R.scriviSalvataggio(progressi(), {})); Object.assign(v, { versione }); v.progressi.substat = substat; const letto = leggi(v); assert.ok(letto, JSON.stringify(substat)); return letto.progressi.substat; };
  for (const sue of [null, 3, 'vita', {}, [], ['boh'], ['vita', 'vita'], ['toString'], [null], [3], [['vita']], ['vita', 'critico', 'cure', 'velocita', 'ricarica', 'attacco']]) assert.deepEqual(dalla(66, { spada: sue, arco: ['critico', 'vita'] }), { arco: [['critico', ALTO], ['vita', ALTO]] }, JSON.stringify(sue));
  for (const niente of [null, undefined, [], 'x', { boh: ['vita'] }, { lamaPozzo: null }]) assert.deepEqual(dalla(66, niente), {}, JSON.stringify(niente));
  assert.deepEqual(dalla(67, { spada: ['vita', 'critico'], arco: [['critico', 0]] }), { arco: [['critico', 0]] });
});

// --- La run in corso ---
test('una run in corso si riprende da ogni versione, in ogni forma, con i numeri che aveva', () => {
  const p = progressi(), c = progressi('pozzo'); for (const q of [p, c]) for (const id of ['lamaCrocevia', 'mantoComunione', 'maglioBonaccia']) { q.gear[id] = D.gear[id].livelli.length; assert.ok(R.equipaggia(q, id)); }
  const fino = (s, basta) => { for (let i = 0; i < 5000 && R.inCorso(s) && !basta(s, i); i++) passo(s); assert.ok(R.inCorso(s)); return s; };
  const forme = { torre: [p, fino(R.iniziaRun(p, 4, false, 'arena'), s => s.ripartenza)], 'due squadre': [p, fino(R.iniziaRun(p, 4, false, 'giardino'), (s, i) => i > 20)], Stampede: [p, fino(R.iniziaStampede(p, 4, R.squadreProposte(p)), (s, i) => i > 20)], gilda: [p, fino(R.iniziaSeconda(p, 4, 'arena'), (s, i) => i > 20)], Casa: [c, fino(R.iniziaRun(c, 4, false, 'casa'), s => s.dimenticati.some(x => x.eroe))] };
  assert.ok(eroiDi(forme.torre[1]).some(e => e.perUlti.length)); p.ripartenza = null; R.incassa(p, forme.torre[1]); assert.ok(p.ripartenza);
  for (const [nome, [q, s]] of Object.entries(forme)) for (const versione of VERSIONI) {
    const letto = leggi(comeNella(versione, q, s)); assert.ok(letto?.run, `${nome}, ${versione}`);
    assert.deepEqual(eroiDi(letto.run).map(e => [e.id, e.attacco, e.pvMax, e.pv, e.perUlti]), eroiDi(s).map(e => [e.id, e.attacco, e.pvMax, e.pv, e.perUlti]), `${nome}, ${versione}`); assert.ok(!JSON.stringify(letto).includes('refineUlti')); if (versione >= 64) assert.deepEqual(copia(letto.run), copia(leggi(JSON.parse(R.scriviSalvataggio(q, {}, s))).run), `${nome}, ${versione}`);
    if (versione >= 56) assert.deepEqual(copia(letto.progressi.ripartenza), copia(q.ripartenza), `${nome}, ${versione}`);
    for (let i = 0; i < 40 && R.inCorso(letto.run); i++) passo(letto.run); assert.ok(eroiDi(letto.run).every(e => [e.attacco, e.pv].every(Number.isFinite)));
  }
});
