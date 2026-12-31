// Le substat del gear: gli slot che si aprono con i livelli, sceglierle, ritirarle e toglierle con le rune, e la Vena che le dà. I numeri si leggono dai DATI. node --test prove/substat.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')(), { gildaCresciuta } = require('./carica'), R = creaRegole(DATI), D = R.dati, SB = DATI.substat, V = DATI.vena;
const { primaDegliSlot, primaDeiLivelli, stessiProgressi, diPartenza, speseAllora } = require('./gear-vecchio');
const TUTTI = Object.keys(D.personaggi), PEZZI = Object.keys(D.gear), ZONE = Object.keys(DATI.regioni), SEI = R.primiGilda.concat(DATI.gilda.quest.chi), COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'];
const ALTO = SB.gradi.length - 1, copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, dove, scarto = 1e-9) => assert.ok(Math.abs(a - b) <= scarto, `${dove}: ${a} ${b}`);
// Quanto valevano i tre gradi della versione 64: chi li aveva li tiene
const VALORI_64 = { vitaFissa: [5, 10, 15], vita: [1, 3, 5], attaccoFisso: [1, 2, 3], attacco: [1, 2, 3], difesaFissa: [1, 2, 3], difesa: [1, 2, 3], critico: [1, 2, 3], critDanno: [2, 4, 7], ricarica: [2, 5, 8], velocita: [1, 2, 3],
  danniSkill: [2, 3, 5], danniUlti: [2, 4, 6], resistenza: [3, 6, 10], rottura: [2, 4, 6], cure: [2, 4, 6], cureRicevute: [2, 4, 6] };

// Chi ha finito le zone fino a quella compresa, con il gear di quel momento
function progressi(fino = 'tribunale', { gilda = false } = {}) {
  const p = R.nuoviProgressi(), finite = ZONE.slice(0, ZONE.indexOf(fino) + 1);
  for (const id of finite) { p.completate[id] = 1; p.vinti[DATI.regioni[id].capo] = 1; }
  p.vinti.guardiano = 1;
  for (const id of COMPAGNI.slice(0, finite.length)) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const id of Object.keys(p.livelli)) p.livelli[id] = DATI.regioni[fino].livelloMassimo || 1;
  for (const id of PEZZI) if (D.gear[id].iniziale && id in p.gear) p.gear[id] = R.livelloMassimo(p, id);
  if (gilda) { p.oro = 1e7; p.quest = 3; p.ingaggi = [...R.capitoli]; R.costruisciGilda(p); for (const id of R.inVetrina(p)) assert.ok(R.arruola(p, id), id); gildaCresciuta(R, p); p.oro = 0; }
  p.rune = 1000;
  return p;
}
const arma = id => ({ lui: 'spada', lei: 'arco', chierica: 'bastone' }[id]);
// Mette sul pezzo proprio queste righe
const metti = (p, id, righe) => { p.substat[id] = { righe, rune: 0 }; };
const leggi = (p, s = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
// Uno scontro giocato con l'Auto, senza aiuti
function passo(s) {
  if (s.fase === 'avanza') return R.avanza(s);
  if (s.fase === 'parata') return R.risolviParata(s, 'perfetta');
  if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s));
  const u = R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  const m = R.sceltaAutomatica(s);
  return R.esegui(s, m.skill, m.bersaglio);
}
// Un passo della run, qualunque sia. facile: i nemici cadono al primo colpo e nessuno della squadra si fa male
function avanti(s, facile = true) {
  if (facile) { for (const n of s.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: D.nemici[n.tipo].barre || 1 }); for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax; }
  if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  else if (s.fase === 'riposo') R.riposa(s, 'cura');
  else if (s.fase === 'percorso') R.scegliStrada(s, 0);
  else if (s.fase === 'schieramento') (s.stampede ? R.entraOndata : R.entraMeta)(s);
  else if (s.fase === 'lato') R.scegliLato(s, 0);
  else if (s.fase === 'dimentica') R.dimentica(s, R.daDimenticare(s)[0], s.eroi.at(-1).id);
  else if (s.fase === 'bivio') { if (s.ondata < 4) R.rilancia(s); else R.esciOndate(s); }
  else passo(s);
}
function gioca(s, guarda = () => {}, facile = false) {
  for (let i = 0; i < 20000 && R.inCorso(s); i++) { guarda(s); avanti(s, facile); }
  assert.ok(!R.inCorso(s), `ferma al piano ${s.piano}, ${s.fase}`);
  return s;
}
function finoA(s, basta) { for (let i = 0; i < 20000 && R.inCorso(s) && !basta(s); i++) avanti(s); assert.ok(basta(s)); return s; }

// --- Gli slot ---
test('ogni pezzo ha cinque slot vuoti, e se ne apre uno ai livelli 5, 10, 15, 20 e 25', () => {
  assert.deepEqual(SB.slot, [5, 10, 15, 20, 25]);
  for (const id of PEZZI) for (let n = 0; n <= D.gear[id].livelli.length; n++) {
    const p = progressi(); p.gear[id] = n; p.substat = {};
    assert.deepEqual(R.substatDi(p, id), n ? SB.slot.map(() => [null, 0]) : [], `${id} ${n}`); assert.deepEqual(R.substatPiene(R.substatDi(p, id)), []);
    for (let posto = 0; posto < 5; posto++) {
      const aperto = n >= SB.slot[posto];
      assert.equal(R.slotAperto(p, id, posto), aperto, `${id} ${n} ${posto}`);
      assert.equal(R.bloccoSlot(p, id, posto), !n ? 'pezzo' : aperto ? null : 'slot', `${id} ${n} ${posto}`);
      assert.equal(R.bloccoScelta(p, id, posto, 'critico'), R.bloccoSlot(p, id, posto)); assert.equal(R.bloccoRitiro(p, id, posto), R.bloccoSlot(p, id, posto) || 'vuoto');
    }
  }
});
test('uno slot già pieno è aperto anche sotto al suo livello, come nei salvataggi di prima; vuotato si richiude', () => {
  const p = progressi('fucina'), id = 'spada'; p.gear[id] = 5; metti(p, id, ['attacco', 'critico', 'cure', 'vita', 'difesa'].map(k => [k, 0]));
  for (let posto = 0; posto < 5; posto++) { assert.ok(R.slotAperto(p, id, posto)); assert.equal(R.bloccoScelta(p, id, posto, 'velocita'), null); assert.equal(R.bloccoRitiro(p, id, posto), null); }
  assert.ok(R.scegliSubstat(p, id, 4, 'velocita', 1)); assert.ok(R.ritiraSubstat(p, id, 3, 1));
  assert.ok(R.azzeraSubstat(p, id)); assert.deepEqual([0, 1, 2, 3, 4].map(posto => R.bloccoSlot(p, id, posto)), [null, 'slot', 'slot', 'slot', 'slot']);
});
test('i quattro gradi crescono in ogni stat, tutti possono avere ogni stat, e i primi tre valgono quanto prima', () => {
  assert.equal(SB.gradi.length, 4); vicino(SB.gradi.reduce((a, b) => a + b), 1, 'gradi'); assert.equal(Object.keys(SB.voci).length, 16);
  for (const [stat, valori] of Object.entries(SB.voci)) {
    assert.equal(valori.length, 4); valori.forEach((v, i) => { assert.ok(v > (valori[i - 1] ?? 0), stat); assert.equal(R.valoreSubstat(stat, i), v); });
    assert.deepEqual(valori.slice(0, 3), VALORI_64[stat], `${stat}: chi l'aveva non deve perdere niente`);
  }
  assert.deepEqual(R.vociSubstat(), Object.keys(SB.voci)); for (const stat of SB.fisse) assert.ok(R.substatFissa(stat));
});

// --- Scegliere ---
// Che una mossa non si può fare: dice perché, non fa niente e non costa niente
function no(p, atteso, id, posto, stat) {
  const com = copia(p), dove = JSON.stringify([id, posto, stat]);
  if (stat !== undefined) { assert.equal(R.bloccoScelta(p, id, posto, stat), atteso, dove); assert.equal(R.scegliSubstat(p, id, posto, stat, 1), null, dove); }
  else { assert.equal(R.bloccoRitiro(p, id, posto), atteso, dove); assert.equal(R.ritiraSubstat(p, id, posto, 1), null, dove); }
  assert.deepEqual(copia(p), com, `${dove}: non tocca niente`);
}
test('scegliere costa cinque rune e si può solo dai nani, su un pezzo proprio, in uno slot aperto e con una stat che sul pezzo non c\'è', () => {
  const prima = progressi(ZONE[ZONE.indexOf(SB.dopo) - 1]), p = progressi(SB.dopo), id = 'spada'; assert.equal(SB.scegli, 5);
  assert.equal(R.substatAperte(prima), false); assert.equal(R.substatAperte(p), true); assert.equal(R.iniziaVena(prima, 1), null);
  prima.gear[id] = 5; no(prima, 'chiusa', id, 0, 'critico'); assert.equal(R.bloccoAzzera(prima, id), 'chiusa');
  assert.equal(p.gear[id], 10); no(p, 'slot', id, 2, 'critico'); no(p, 'pezzo', id, 5, 'critico'); no(p, 'pezzo', id, -1, 'critico');
  for (const stat of ['boh', 'toString', 'constructor', '', null, 0]) no(p, 'chiusa', id, 0, stat);
  no({ ...p, gear: { ...p.gear, [id]: 0 } }, 'pezzo', id, 0, 'critico');
  for (const rune of [4, 0, -1, -1000]) no({ ...p, rune }, 'rune', id, 0, 'critico');
  p.rune = 5; const su = R.upgradePresi(R.substatDi(p, id)), esce = R.scegliSubstat(p, id, 0, 'critico', 1);
  assert.deepEqual([p.rune, p.runeUsate, p.substat[id].rune, esce.stat, esce.prima], [0, 5, 5, 'critico', [null, 0]]); assert.deepEqual(R.substatDi(p, id)[0].slice(0, 2), ['critico', esce.grado]); assert.equal(R.upgradePresi(R.substatDi(p, id)), su);
  no(p, 'rune', id, 1, 'vita'); p.rune = 100;
  no(p, 'uguale', id, 0, 'critico'); no(p, 'doppia', id, 1, 'critico'); no(p, 'slot', id, 3, 'critico');
  assert.ok(R.scegliSubstat(p, 'corazza', 0, 'critico', 1), 'su un altro pezzo si può');
});
test('la stat scelta esce sempre, e il suo valore ha le probabilità dei DATI', () => {
  const base = progressi(), quanti = 8000, gradi = SB.gradi.map(() => 0);
  for (let i = 0; i < quanti; i++) { const p = { ...base, substat: {} }, esce = R.scegliSubstat(p, 'spada', i % 5, 'ricarica', i * 7919); assert.equal(esce.stat, 'ricarica'); assert.deepEqual(p.substat.spada.righe[i % 5], ['ricarica', esce.grado]); gradi[esce.grado]++; }
  gradi.forEach((n, i) => vicino(n / quanti, SB.gradi[i], `grado ${i}`, 0.02));
  const con = seme => R.scegliSubstat(copia(base), 'spada', 0, 'vita', seme); for (const seme of [undefined, 0, -3, 123456789]) assert.deepEqual(con(seme), con(seme), 'stesso seme, stesso valore');
});
test('cambiare una substat che c\'è costa uguale, prende un valore nuovo anche più basso, e gli upgrade restano dello slot', () => {
  let scesi = 0;
  for (let seme = 0; seme < 200; seme++) {
    const p = progressi(), id = 'spada'; metti(p, id, [['critico', ALTO, 2, 1], ['vita', 1], [null, 0, 3], [null, 0], ['cure', 0]]); const prima = copia(p.substat[id].righe), rune = p.rune;
    const esce = R.scegliSubstat(p, id, 0, 'velocita', seme * 31); scesi += esce.grado < ALTO;
    assert.deepEqual(esce.prima, prima[0]); assert.deepEqual(p.substat[id].righe, prima.with(0, ['velocita', esce.grado, 2, 1])); assert.equal(rune - p.rune, 5);
    assert.ok(R.scegliSubstat(p, id, 0, 'critico', seme), 'quella tolta si può rimettere');
    const x = R.scegliSubstat(p, id, 2, 'attacco', seme); assert.deepEqual(p.substat[id].righe[2], ['attacco', x.grado, 3], 'l\'upgrade di uno slot vuoto aspettava'); assert.equal(p.substat[id].rune, 15);
  }
  assert.ok(scesi > 100);
});

// --- Ritirare ---
test('ritirare costa una runa: il valore non scende mai, la stat e gli upgrade restano, e al massimo non si ritira più', () => {
  assert.equal(SB.ritira, 1); let uguali = 0, saliti = 0;
  for (let seme = 0; seme < 300; seme++) for (let grado = 0; grado < ALTO; grado++) {
    const p = progressi(), id = 'corazza'; metti(p, id, [['vita', 0], ['critico', grado, 1, 3], [null, 0], [null, 0], [null, 0]]); const prima = copia(p.substat[id].righe), rune = p.rune, esce = R.ritiraSubstat(p, id, 1, seme * 13 + grado);
    assert.deepEqual([esce.stat, esce.grado, esce.prima], ['critico', Math.max(grado, esce.uscito), prima[1]]); assert.deepEqual(p.substat[id], { righe: prima.with(1, ['critico', esce.grado, 1, 3]), rune: 1 });
    assert.deepEqual([rune - p.rune, p.runeUsate], [1, 1], 'anche quando non cambia niente'); if (esce.grado > grado) saliti++; else uguali++;
  }
  assert.ok(uguali && saliti);
  const p = progressi(), id = 'corazza'; metti(p, id, [['vita', ALTO], ['critico', 0], [null, 0, 3], [null, 0], [null, 0]]);
  no(p, 'massimo', id, 0); no(p, 'vuoto', id, 2); no({ ...p, gear: { ...p.gear, [id]: 14 } }, 'slot', id, 2); no(p, 'pezzo', id, 5); for (const rune of [0, -1]) no({ ...p, rune }, 'rune', id, 1);
  no({ ...p, gear: { ...p.gear, [id]: 0 } }, 'pezzo', id, 0); no({ ...p, completate: { ...p.completate, [SB.dopo]: 0 } }, 'chiusa', id, 1);
  p.rune = 1; assert.ok(R.ritiraSubstat(p, id, 1, 3)); assert.equal(p.rune, 0);
});
test('i ritiri hanno le stesse probabilità, e insistendo si arriva sempre al massimo', () => {
  const quanti = 8000, gradi = SB.gradi.map(() => 0), base = progressi(); metti(base, 'arco', [['critico', 0], ...Array(4).fill([null, 0])]);
  for (let i = 0; i < quanti; i++) { const p = { ...base, substat: { ...base.substat } }; gradi[R.ritiraSubstat(p, 'arco', 0, i * 104729).uscito]++; }
  gradi.forEach((n, i) => vicino(n / quanti, SB.gradi[i], `grado ${i}`, 0.02));
  for (let seme = 0; seme < 100; seme++) { const p = copia(base); let grado = 0; for (let n = 0; R.bloccoRitiro(p, 'arco', 0) !== 'massimo'; n++) { assert.ok(n < 500); const x = R.ritiraSubstat(p, 'arco', 0, seme * 1009 + n * 7919); assert.ok(x.grado >= grado); grado = x.grado; } assert.equal(grado, ALTO); }
});

// --- Togliere ---
test('togliere le substat vuota gli slot e rende il 75% delle rune spese, per difetto: livello, refine e upgrade restano', () => {
  assert.equal(SB.rimborso, 0.75);
  for (const [rune, torna] of [[0, 0], [1, 0], [2, 1], [3, 2], [4, 3], [5, 3], [6, 4], [20, 15], [37, 27], [1001, 750]]) {
    const p = progressi('teatro'), id = 'spada'; p.refine[id] = 4; assert.ok(R.equipaggia(p, id)); p.substat[id] = { righe: [['critico', 2, 1, 1], [null, 0, 3], ['vita', 3], [null, 0], ['cure', 0, 2, 0]], rune }; p.runeUsate = 5000;
    const prima = copia(p); assert.equal(R.bloccoAzzera(p, id), null); assert.equal(R.rimborsoRune(p, id), torna, `${rune}`); assert.equal(R.azzeraSubstat(p, id), true);
    assert.deepEqual(copia(p), { ...prima, rune: prima.rune + torna, substat: { ...prima.substat, [id]: { righe: [[null, 0, 1, 1], [null, 0, 3], [null, 0], [null, 0], [null, 0, 2, 0]], rune: 0 } } }, 'e nient\'altro cambia');
    assert.deepEqual([R.bloccoAzzera(p, id), R.rimborsoRune(p, id), R.azzeraSubstat(p, id), p.rune], ['vuoto', 0, false, prima.rune + torna], 'due volte no');
    const { grado } = R.scegliSubstat(p, id, 0, 'velocita', 9); assert.deepEqual(p.substat[id], { righe: [['velocita', grado, 1, 1], [null, 0, 3], [null, 0], [null, 0], [null, 0, 2, 0]], rune: 5 }, 'gli upgrade valgono per quella nuova');
  }
  const p = progressi(); for (const id of ['arco', 'zannaRe']) { assert.equal(R.bloccoAzzera(p, id), 'vuoto'); assert.equal(R.azzeraSubstat(p, id), false); }
});
test('a caso per migliaia di mosse, rune comprese: mai doppie, mai una runa dal niente, e gli upgrade sono sempre quelli del livello', () => {
  let caso = 4321; const dado = n => { caso = Math.imul(caso ^ (caso >>> 15), 0x2C1B3C6D) + 0x9E3779B9 | 0; return (caso >>> 0) % n; };
  for (let giro = 0; giro < 40; giro++) {
    const p = progressi('teatro'), pezzi = ['spada', 'corazza', 'bastone', 'zannaRe', 'lamaPozzo'], voci = R.vociSubstat(); p.oro = 1e7; p.rune = 400; for (const id of pezzi) p.gear[id] = 1; let rese = 0;
    for (let i = 0; i < 300; i++) {
      const id = pezzi[dado(5)], posto = dado(6), stat = voci[dado(16)], azione = dado(12), prima = copia(p), righe = R.substatDi(prima, id);
      if (azione < 3) R.compra(p, id); else if (azione === 3) { const torna = R.rimborsoRune(p, id); if (R.azzeraSubstat(p, id)) { rese += torna; assert.equal(p.rune, prima.rune + torna); } } else if (azione < 8) { if (R.scegliSubstat(p, id, posto, stat, caso)) assert.equal(p.rune, prima.rune - 5); }
      else if (R.ritiraSubstat(p, id, posto, caso)) { assert.equal(p.rune, prima.rune - 1); assert.ok(R.substatDi(p, id)[posto][1] >= righe[posto][1]); }
      assert.ok(p.rune >= 0); assert.equal(p.rune + p.runeUsate - rese, 400, 'ogni runa è in tasca o spesa'); assert.ok(p.runeUsate >= prima.runeUsate, 'quelle usate non scendono');
      assert.ok(rese <= p.runeUsate * SB.rimborso);
      for (const x of pezzi) { const sue = R.substatDi(p, x), piene = R.substatPiene(sue).map(([k]) => k); assert.equal(sue.length, 5); assert.equal(new Set(piene).size, piene.length); assert.equal(R.upgradePresi(sue), R.upgradeA(p.gear[x])); sue.forEach((r, j) => assert.ok(r[0] === null && r.length === 2 || p.gear[x] >= SB.slot[j], `${x} ${j}`)); }
    }
    assert.deepEqual(leggi(p).progressi, copia(p));
  }
});
test('provando a romperle: pezzi e posti che non esistono non danno né tolgono niente', () => {
  const p = progressi(); for (const id of ['boh', '', undefined, null]) { no(p, 'pezzo', id, 0, 'critico'); no(p, 'pezzo', id, 0); assert.equal(R.bloccoAzzera(p, id), 'vuoto', String(id)); assert.equal(R.azzeraSubstat(p, id), false); assert.equal(R.rimborsoRune(p, id), 0); assert.equal(R.potenziaSubstat(p, id, 1), null); }
  for (const posto of [5, -1, 1.5, NaN, undefined, null, 'x']) { no(p, 'pezzo', 'spada', posto, 'critico'); no(p, 'pezzo', 'spada', posto); }
  const vuote = R.substatDi(p, 'spada'); assert.ok(R.scegliSubstat(p, 'spada', 0, 'critico', 1)); assert.deepEqual(vuote, SB.slot.map(() => [null, 0]), 'gli slot vuoti degli altri pezzi restano vuoti'); assert.deepEqual(R.substatDi(p, 'arco'), vuote);
});
test('il gear trovato da un boss parte con gli slot chiusi, e si aprono alzandolo', () => {
  for (const id of R.unici) {
    const p = progressi('casa', { gilda: true }); p.gear[id] = 0; p.oro = 1e8; if (D.gear[id].per === 'prefica') p.reclute.push('prefica'); no(p, 'pezzo', id, 0, 'critico'); p.gear[id] = 1; no(p, 'slot', id, 0, 'critico'); assert.equal(R.bloccoAzzera(p, id), 'vuoto');
    while (p.gear[id] < 5) assert.ok(R.compra(p, id), id);
    assert.equal(R.upgradePresi(R.substatDi(p, id)), 1); assert.ok(R.scegliSubstat(p, id, 0, 'critico', 2)); no(p, 'slot', id, 1, 'vita');
  }
});

// --- Che cosa cambiano ---
test('le statistiche salgono di quanto dice ogni riga, e solo con i pezzi indossati', () => {
  const p = progressi(), righe = { arma: ['attacco', 'critico', 'ricarica'], armatura: ['vita', 'velocita', 'cure'] };
  for (const [slot, stat] of Object.entries(righe)) metti(p, p.equip.chierica[slot], stat.map(k => [k, ALTO]));
  const somma = R.sommaSubstat(p, 'chierica'), con = R.statistiche(p, 'chierica', 1), senza = R.statistiche({ ...p, substat: null }, 'chierica', 1), v = k => SB.voci[k][ALTO];
  for (const k of Object.values(righe).flat()) vicino(somma[k], v(k) / 100, k);
  assert.equal(somma.critDanno, 0);
  for (const k of ['vita', 'velocita']) vicino(con[k], senza[k] * (1 + v(k) / 100), k, 1);
  // lei colpisce in base alla vita: la riga d'attacco non le serve, quella di vita alza anche i suoi colpi e parte delle sue cure
  vicino(con.attacco, senza.attacco * (1 + v('vita') / 100), 'attacco', 2);
  vicino(con.critico - senza.critico, v('critico') / 100, 'critico'); assert.equal(con.critDanno, senza.critDanno);
  vicino(con.piuCure - senza.piuCure, v('cure') + v('vita') * DATI.scale.cure, 'cure', 0.05); vicino(con.ricarica - senza.ricarica, v('ricarica'), 'ricarica', 0.05); assert.equal(senza.ricarica, 0);
  const altro = PEZZI.find(id => D.gear[id].per === 'chierica' && D.gear[id].slot === 'arma' && !Object.values(p.equip.chierica).includes(id));
  metti(p, altro, [['attacco', ALTO], ['critDanno', ALTO], ['vita', ALTO]]); p.gear[altro] = 1;
  assert.deepEqual(R.sommaSubstat(p, 'chierica'), somma);
  // la stessa stat su due pezzi si somma
  for (const slot of ['arma', 'armatura']) metti(p, p.equip.chierica[slot], [['critDanno', ALTO], ['attacco', 0], ['vita', 0]]);
  vicino(R.sommaSubstat(p, 'chierica').critDanno, 2 * v('critDanno') / 100, 'due pezzi');
  vicino(R.statistiche(p, 'chierica').critDanno - senza.critDanno, 2 * v('critDanno') / 100, 'danno critico');
});
test('gli upgrade si sommano al valore della substat, e finché lo slot è vuoto non contano', () => {
  const p = progressi(), id = 'spada', nudo = R.statistiche({ ...p, substat: null }, 'lui'), zero = R.sommaSubstat({ ...p, substat: {} }, 'lui'); assert.ok(Object.values(zero).every(n => n === 0));
  metti(p, id, [[null, 0, 3, 2], [null, 0, 1], [null, 0], [null, 0], [null, 0]]); assert.deepEqual(R.sommaSubstat(p, 'lui'), zero); assert.deepEqual(R.statistiche(p, 'lui'), nudo);
  const { grado } = R.scegliSubstat(p, id, 0, 'attaccoFisso', 5), v = SB.voci.attaccoFisso; assert.equal(R.sommaSubstat(p, 'lui').attaccoFisso, v[grado] + v[3] + v[2]); assert.equal(R.statistiche(p, 'lui').attacco, nudo.attacco + v[grado] + v[3] + v[2]);
  assert.ok(R.azzeraSubstat(p, id)); assert.deepEqual(R.statistiche(p, 'lui'), nudo, 'tolta la substat torna come prima');
});
test('in campo si cura di più con le cure', () => {
  const p = progressi(), cura = p => R.valoriSkill(R.nuovaRun(1, p), 'chierica', 'cura').cura, senza = cura({ ...p, substat: null });
  // le righe di vita dei suoi pezzi contano in parte anche per le cure: qui si toglie quella dell'arma, e si contano le due insieme
  metti(p, p.equip.chierica.arma, [['critico', 0]]);
  metti(p, p.equip.chierica.armatura, [['vita', 0], ['critico', 0], ['cure', ALTO]]);
  const base = R.statistiche({ ...p, substat: null }, 'chierica').piuCure, piu = SB.voci.cure[ALTO] + SB.voci.vita[0] * DATI.scale.cure;
  vicino(cura(p), senza * (1 + (base + piu) / 100) / (1 + base / 100), 'cura', 1);
});
// Quanta energia arriva con molti attacchi base di quel personaggio, senza mai riempirla
function energia(p, chi, skill, di) {
  const s = R.nuovaRun(1, p); let tot = 0;
  for (let i = 0; i < 200; i++) {
    const n = s.nemici[0]; Object.assign(n, { pv: 1e9, pvMax: 1e9, attesa: 5000 });
    di(s).energia = 0; Object.assign(s, { fase: 'azione', attore: chi, punti: 3, intesa: 0 }); s.buff = [];
    assert.ok(R.esegui(s, skill, n.id)); tot += di(s).energia;
  }
  return tot;
}
test('la ricarica dà tutta l\'energia che promette, anche quando a ogni colpo è meno di uno', () => {
  for (const grado of [0, ALTO]) {
    const p = progressi('tribunale'), P = DATI.generali.energiaPropria.base, r = SB.voci.ricarica[grado], righe = [['ricarica', grado], ['attacco', 0], ['critDanno', 0]];
    const nudo = { ...p, substat: null }, chierica = s => R.unita(s, 'chierica');
    metti(p, p.equip.chierica.arma, righe); metti(p, p.equip.chierica.armatura, [['vita', 0], ['critico', 0], ['cure', 0]]);
    assert.equal(energia(nudo, 'chierica', 'luce', chierica), 200 * P);
    vicino(energia(p, 'chierica', 'luce', chierica), 200 * P * (1 + r / 100), 'Sacerdotessa, grado ' + grado, 1.01);
    // John e Jane hanno un'energia sola: conta la media dei due
    for (const id of ['lui', 'lei']) for (const slot of ['arma', 'armatura']) metti(p, p.equip[id][slot], [['attacco', 0], ['vita', 0], ['critico', 0]]);
    metti(p, p.equip.lui.arma, righe);
    vicino(energia(p, 'lei', 'freccia', s => s), energia(nudo, 'lei', 'freccia', s => s) * (1 + r / 200), 'John e Jane, grado ' + grado, 1.01);
  }
});
test('in Casa il gear è uguale per tutti: le substat non contano', () => {
  const p = progressi('pozzo', { gilda: true }), q = copia(p);
  for (const id of COMPAGNI.concat('lui', 'lei')) for (const x of Object.values(p.equip[id])) metti(p, x, [['attacco', ALTO], ['critico', ALTO], ['velocita', ALTO]]);
  const casa = R.allaPari(p, 'casa'); assert.equal(casa.substat, null); assert.deepEqual(R.substatDi(casa, 'spada'), []); assert.equal(R.potenziaSubstat(casa, 'spada', 1), null); no(casa, 'pezzo', 'spada', 0, 'critico'); no(casa, 'pezzo', 'spada', 0); assert.equal(R.azzeraSubstat(casa, 'spada'), false);
  assert.deepEqual(R.sommaSubstat(casa, 'lui'), Object.fromEntries(Object.keys(SB.voci).map(k => [k, 0])));
  const [a, b] = [p, q].map(x => R.iniziaRun(x, 5, false, 'casa'));
  assert.deepEqual(a.eroi, b.eroi); assert.ok(a.eroi.every(e => e.ricarica === 0));
});
test('la gilda le ha anche lei, e salendo di livello a metà run restano', () => {
  const p = progressi('fucina', { gilda: false });
  metti(p, arma('lui'), [['attacco', ALTO], ['ricarica', ALTO], ['critico', ALTO]]);
  for (const id in p.livelli) p.livelli[id] = 1;
  const s = R.nuovaRun(1, p, false, 'arena');
  for (const e of s.eroi) e.esperienza = 60;
  finoA(s, x => x.eroi[0].livello > 1);
  const lui = R.unita(s, 'lui'), atteso = R.statistiche(p, 'lui', lui.livello);
  for (const k of ['attacco', 'velocita', 'critico', 'ricarica']) assert.equal(lui[k], atteso[k], k);
  assert.equal(lui.pvMax, atteso.vita);
  const g = progressi('tribunale', { gilda: true }), id = SEI[0], pezzo = g.equip[id].arma, prima = R.statistiche(g, id).attacco;
  metti(g, pezzo, [['attacco', ALTO], ['ricarica', ALTO], ['critico', ALTO]]);
  assert.ok(R.statistiche(g, id).attacco > prima);
  assert.equal(R.iniziaSeconda(g, 1, 'arena').eroi.find(e => e.id === id).ricarica, R.statistiche(g, id).ricarica);
});
test('Promessa da bambini prende metà delle statistiche, substat comprese, e poi torna tutto com\'era', () => {
  const p = progressi(); Object.assign(p, { ulti: 'promessa', ultiComprate: ['promessa'], nodi: Object.keys(DATI.nodi).filter(id => DATI.nodi[id].ramo === 'coppia') });
  metti(p, arma('lei'), [['attacco', ALTO], ['ricarica', ALTO], ['critico', ALTO]]);
  const s = R.nuovaRun(3, p), [lui, lei] = s.eroi, numeri = e => ['attacco', 'velocita', 'critico', 'critDanno', 'ricarica', 'pvMax'].map(k => e[k]), prima = [lui, lei].map(numeri);
  for (const n of s.nemici) Object.assign(n, { pv: 1e9, pvMax: 1e9, attacco: 0 });
  Object.assign(s, { fase: 'azione', attore: 'lui', guida: 'lui', energia: DATI.ulti.promessa.energia });
  assert.ok(R.lanciaUlti(s, 'promessa', null));
  assert.equal(lui.attacco, prima[0][0] + Math.round(lei.attacco * DATI.ulti.promessa.somma));
  assert.equal(copia(leggi(p, s).run).eroi[0].attacco, lui.attacco, 'si riprende a metà');
  assert.equal(R.leggiSalvataggio(della54(p, s)).run.eroi[0].attacco, lui.attacco, 'anche dalla versione 54');
  for (let i = 0; i < 400 && lui.unione; i++) passo(s);
  assert.equal(lui.unione, null); assert.deepEqual([lui, lei].map(numeri), prima);
});

// --- La Vena ---
// Casa, la cima e ciò che sta tra le scale sono solo storia: lì i nemici non seguono la squadra
const daVena = p => ZONE.filter(id => p.completate[id] > 0 && !R.conMete(id) && !R.soloStoria(id));
const seme = (p, regione, da = 0) => { for (let x = da; x < da + 400; x++) if (R.iniziaVena(p, x).regione === regione) return x; assert.fail(`${regione} non esce mai`); };
const RESTA = ['oro', 'essenza', 'materiali', 'lacrime', 'livelli', 'esperienza', 'completate', 'vinti', 'scalati', 'ombre', 'gear', 'ripartenza', 'quest', 'prove', 'stampede', 'substat', 'nodi', 'reclute'];
const fermo = p => copia(Object.fromEntries(RESTA.map(k => [k, p[k]])));

test('i nemici vengono dalle ultime zone finite, mai da quelle a due squadre né da quelle che sono solo storia', () => {
  for (const fino of ZONE.slice(ZONE.indexOf(DATI.substat.dopo))) {
    const p = progressi(fino), zone = R.zoneVena(p), uscite = new Set(Array.from({ length: 80 }, (_, x) => R.iniziaVena(p, x).regione));
    assert.deepEqual(zone, daVena(p).slice(-V.zone), fino); assert.ok(zone.every(id => DATI.adatta.zone[id]), fino); assert.deepEqual([...uscite].sort(), [...zone].sort(), fino);
  }
});
test('si gioca dall\'inizio alla fine in ogni zona con l\'Auto: chi la vince ha le rune, chi la perde niente, e il resto non si muove', () => {
  for (const regione of daVena(progressi('tribunale')).filter(id => ZONE.indexOf(id) <= ZONE.indexOf('tribunale'))) {
    const p = progressi(ZONE.indexOf(regione) < ZONE.indexOf(DATI.substat.dopo) ? DATI.substat.dopo : regione); let vinte = 0;
    for (let x = 0, da = 0; x < 6; x++, da++) {
      da = seme(p, regione, da);
      const s = R.iniziaVena(p, da), prima = fermo(p), rune = p.rune, piani = [];
      assert.ok(s.vena && s.adatta && s.piano === V.piani[0] && s.scontro > 0 && !s.buff.length);
      gioca(s, y => { if (piani.at(-1) !== y.piano) piani.push(y.piano); assert.ok(['avanza', 'azione', 'parata'].includes(y.fase), y.fase); });
      const vinta = s.fase === 'uscita'; vinte += vinta;
      assert.ok(vinta || s.fase === 'sconfitta', s.fase);
      if (vinta) assert.deepEqual(piani, V.piani);
      assert.deepEqual(R.totaleGuadagni(s), { oro: 0, essenza: 0, lacrime: 0, rune: vinta ? V.rune : 0, medaglie: 0, pergamene: 0, esperienza: 0 });
      R.incassa(p, s); R.incassa(p, s);       // due volte: non si prende doppio
      assert.equal(p.rune, rune + (vinta ? V.rune : 0)); assert.deepEqual(fermo(p), prima, regione);
    }
    assert.ok(vinte > 0, `${regione}: mai vinta in 6`);
  }
});
test('i nemici seguono la squadra, e la gilda ci può andare da sola', () => {
  const debole = progressi(), forte = copia(debole);
  for (const id of COMPAGNI.concat('lui', 'lei')) for (const x of Object.values(forte.equip[id])) metti(forte, x, [['attacco', ALTO], ['vita', ALTO], ['critico', ALTO]]);
  const [a, b] = [debole, forte].map(p => R.iniziaVena(p, 1));
  assert.equal(a.regione, b.regione); assert.ok(b.adatta.vita > a.adatta.vita && b.adatta.danno > a.adatta.danno);
  const p = progressi('tribunale', { gilda: true }), s = R.iniziaVena(p, 2, SEI);
  assert.ok(s.gilda && s.adatta); assert.deepEqual(s.eroi.map(e => e.id).sort(), [...SEI].sort());
  assert.deepEqual(copia(leggi(p, s).run), copia(s));
  gioca(s, undefined, true); R.incassa(p, s);
  assert.equal(p.rune, 1000 + V.rune);
  assert.equal(R.iniziaVena(progressi(), 1, SEI), null, 'non assunti'); assert.equal(R.iniziaVena(p, 1, []), null);
});
test('le clausole lì non valgono, e scegliendole i nemici restano uguali', () => {
  const p = progressi(), q = copia(p); q.clausole = Object.keys(DATI.clausole.lista);
  const [a, b] = [p, q].map(x => R.iniziaVena(x, 4));
  assert.deepEqual(b.clausole, []); assert.deepEqual(b.nemici, a.nemici); assert.equal(q.clausole.length, Object.keys(DATI.clausole.lista).length, 'restano scelte per la torre');
});
test('la ripartenza della torre resta intatta, vinta o persa, anche riprendendo la Vena da un salvataggio', () => {
  const p = progressi(), torre = finoA(R.iniziaRun(p, 3, false, 'arena'), s => s.ripartenza && s.fase !== 'buff');
  R.incassa(p, torre);
  assert.ok(p.ripartenza);
  const prima = copia(p.ripartenza);
  for (const persa of [false, true]) {
    let s = R.iniziaVena(p, 6);
    for (let i = 0; i < 5; i++) passo(s);
    s = leggi(p, s).run;
    assert.ok(s?.vena);
    if (persa) { for (let i = 0; i < 20000 && s.fase !== 'sconfitta'; i++) { for (const n of s.nemici) n.pv = n.pvMax; for (const e of s.eroi) if (e.pv > 0) Object.assign(e, { pv: 1, scudo: 0 }); passo(s); } } else gioca(s, undefined, true);
    R.incassa(p, s);
    assert.deepEqual(p.ripartenza, prima); assert.equal(s.fase, persa ? 'sconfitta' : 'uscita');
  }
  assert.equal(R.iniziaRun(p, 8, true).piano, prima.piano, 'e si riparte da lì');
});
test('si incontra solo chi c\'è davvero', () => {
  const p = progressi('arena');
  for (let x = 0; x < 40; x++) { const s = R.iniziaVena(p, x); assert.deepEqual(Object.keys(s.bestiario.volte).sort(), [...new Set(s.nemici.map(n => n.tipo))].sort()); }
});
test('una Vena a metà si salva e si riprende uguale, in ogni zona e a ogni scontro; rovinata non si riprende', () => {
  for (const regione of daVena(progressi('tribunale'))) {
    const p = progressi(ZONE.indexOf(regione) < ZONE.indexOf(DATI.substat.dopo) ? DATI.substat.dopo : regione), s = R.iniziaVena(p, seme(p, regione)), visti = new Set(); let i = 0;
    gioca(s, x => {
      if (visti.has(x.piano) && i++ % 4) return;
      visti.add(x.piano);
      const { run } = leggi(p, x);
      assert.ok(run, `${regione} ${x.piano} ${x.fase}`);
      const senza = y => { const { conto, contoPrima, primato, nemici, ...altro } = copia(y); return { ...altro, nemici: nemici.filter(n => n.pv > 0) }; };
      assert.deepEqual(senza(run), senza(x));
    }, true);
    assert.equal(visti.size, V.piani.length);
  }
  const p = progressi(), s = R.iniziaVena(p, 1), rotta = cambia => { const x = copia(s); cambia(x); return leggi(p, x).run; };
  assert.ok(rotta(() => {}));
  for (const cambia of [x => { x.piano = [1, 2, 3, 4, 6, 7, 8].find(n => !V.piani.includes(n)); }, x => { x.adatta = null; }, x => { x.buff = ['piuPunti']; }, x => { x.fase = 'buff'; x.offerta = ['piuPunti']; }, x => { x.ondata = 1; }, x => { delete x.guadagni.rune; }, x => { x.eroi[0].avanzo = null; }, x => { x.vena = 1; }]) assert.equal(rotta(cambia), null, String(cambia));
  assert.equal(leggi({ ...p, completate: { ...p.completate, [s.regione]: 0 } }, s).run, null, 'quella zona non è finita');
});

// --- Salvataggi ---
test('slot, valori, upgrade e rune si salvano e si ritrovano, anche a metà di una run', () => {
  const p = progressi(); p.gear.zannaRe = 1; p.oro = 1e7; p.gear.spada = 1; while (p.gear.spada < 20) R.compra(p, 'spada');
  R.scegliSubstat(p, 'spada', 1, 'vita', 3); R.scegliSubstat(p, 'spada', 3, 'critico', 4); R.ritiraSubstat(p, 'spada', 3, 5); R.scegliSubstat(p, 'corazza', 4, 'cure', 6); R.azzeraSubstat(p, 'corazza');
  assert.equal(JSON.parse(R.scriviSalvataggio(p, {})).versione, 65);
  const letto = leggi(p); assert.deepEqual(letto.progressi, copia(p)); assert.ok(!('convertito' in letto)); assert.deepEqual(copia(leggi(letto.progressi)), copia(letto));
  for (const s of [R.iniziaRun(p, 4, false, 'arena'), R.iniziaVena(p, 4)]) { for (let i = 0; i < 12; i++) avanti(s, false); const x = leggi(p, s); assert.deepEqual(x.progressi, copia(p)); assert.equal(x.run.eroi[0].attacco, s.eroi[0].attacco); }
});
test('righe rovinate: il pezzo perde le sue substat, ma il resto si legge', () => {
  const p = progressi('teatro'), id = 'spada', resto = [[null, 0, 1], [null, 0], ['cure', 0]], buone = { righe: [['critico', 1, 2], ['vita', 3], ...resto], rune: 7 }, altro = { righe: [['ricarica', 2], ...Array(4).fill([null, 0])], rune: 5 };
  const letto = (substat, cambia = () => {}) => { const x = JSON.parse(R.scriviSalvataggio(p)); x.progressi.substat = substat; cambia(x.progressi); const q = R.leggiSalvataggio(JSON.stringify(x))?.progressi; assert.ok(q, JSON.stringify(substat)); assert.equal(q.oro, p.oro); return q; };
  assert.deepEqual(letto({ [id]: buone, arco: altro }).substat, { [id]: buone, arco: altro });
  const [a, b] = buone.righe;
  for (const righe of [null, 'x', {}, [], buone.righe.slice(1), [...buone.righe, [null, 0]], [a, ['critico', 0], ...resto], [['boh', 0], b, ...resto], [['toString', 0], b, ...resto], [[undefined, 0], b, ...resto].map(r => r.map(x => x ?? 7)), [['', 0], b, ...resto], [['critico', 4], b, ...resto], [['critico', -1], b, ...resto], [['critico', 0.5], b, ...resto], [['critico', '1'], b, ...resto],
    [['critico'], b, ...resto], [[null], b, ...resto], [[], b, ...resto], [null, b, ...resto], ['critico', b, ...resto], [['critico', 0, 4], b, ...resto], [['critico', 0, null], b, ...resto], [[null, 0, 9], b, ...resto], [['critico', 0, 1, 1, 1, 1, 1], b, ...resto]]) {
    const q = letto({ [id]: { ...buone, righe }, arco: altro }); assert.deepEqual(q.substat, { arco: altro }, JSON.stringify(righe)); assert.equal(R.substatDi(q, id).length, 5); assert.ok(R.scegliSubstat(q, id, 0, 'critico', 1));
  }
  for (const niente of [null, undefined, [], { [id]: null }, { [id]: 3 }, { boh: buone }, { constructor: buone }, { zannaRe: buone }]) assert.deepEqual(letto(niente).substat, {}, JSON.stringify(niente));
  assert.deepEqual(letto({ [id]: buone }, v => { v.gear[id] = 5; }).substat, {}, 'al livello 5 due upgrade sono troppi'); assert.deepEqual(letto({ [id]: buone }, v => { v.gear[id] = 10; }).substat, { [id]: buone });
  for (const rune of [-1, 1.5, 'x', null, undefined, {}]) assert.equal(letto({ [id]: { ...buone, rune } }).substat[id].rune, 0, 'rune spese impossibili: non ne torna nessuna');
  for (const k of ['rune', 'runeUsate']) for (const n of [-1, 1.5, 'x', null, undefined, 1e300]) { const x = JSON.parse(R.scriviSalvataggio(p)); x.progressi[k] = n; assert.equal(R.leggiSalvataggio(JSON.stringify(x)), null, `${k} ${n}`); }
});
test('rune spese enormi scritte a mano su un pezzo non rovinano il salvataggio dopo averle riavute', () => {
  const p = progressi(), x = JSON.parse(R.scriviSalvataggio(p)); x.progressi.substat = { spada: { righe: [['critico', 0], ...Array(4).fill([null, 0])], rune: 1e300 } };
  const q = R.leggiSalvataggio(JSON.stringify(x)).progressi; assert.ok(R.azzeraSubstat(q, 'spada')); assert.ok(leggi(q), 'si risalva e si rilegge');
});

// Un salvataggio della 64: p è scritto da adesso, e cambia ci mette le substat, i tiri e le rune di allora
const della64 = (p, cambia = () => {}, s = null) => { const v = primaDegliSlot(DATI, JSON.parse(R.scriviSalvataggio(p, {}, s))); cambia(v.progressi, v); return R.leggiSalvataggio(JSON.stringify(v)); };
const perStat = righe => copia(righe).sort(([a], [b]) => (a < b ? -1 : 1)), numeri = p => Object.fromEntries(TUTTI.filter(e => p.livelli[e]).map(e => [e, R.statistiche(p, e)]));
test('dalla 64: i pezzi mai toccati tengono le cinque di partenza, piene, e non si è speso niente', () => {
  const p = progressi('casa', { gilda: true }); p.rune = 0; const { progressi: q, convertito } = della64(p); assert.ok(convertito);
  const miei = PEZZI.filter(id => p.gear[id] > 0); assert.deepEqual(Object.keys(q.substat).sort(), [...miei].sort());
  for (const id of miei) { assert.deepEqual(q.substat[id], { righe: diPartenza(DATI, id), rune: 0 }, id); assert.deepEqual([R.bloccoAzzera(q, id), R.rimborsoRune(q, id)], [null, 0]); }
  assert.deepEqual([q.rune, q.runeUsate], [0, 0]); assert.ok(!('spesa' in q) && !('tiro' in q));
  const resto = ({ substat, ...altro }) => altro; assert.deepEqual(resto(q), resto(copia(p)));
});
test('dalla 64: a caso, con upgrade, substat cambiate, tiri mancati e in sospeso, non si perde niente e i numeri dei personaggi sono gli stessi', () => {
  let caso = 99; const dado = n => { caso = Math.imul(caso ^ (caso >>> 15), 0x2C1B3C6D) + 0x9E3779B9 | 0; return (caso >>> 0) % n; }, voci = R.vociSubstat(), visti = { sospesi: 0, mancati: 0, cambiate: 0, sotto: 0 };
  for (let giro = 0; giro < 80; giro++) {
    const p = progressi(['fucina', 'castello', 'teatro', 'casa'][giro % 4], { gilda: giro % 4 === 3 }), allora = {}, rune = dado(30); p.rune = rune * 5; for (const id of PEZZI) if (p.gear[id]) p.gear[id] = 1 + dado(R.livelloMassimo(p, id));
    for (const id of PEZZI) if (p.gear[id] && (dado(3) || p.gear[id] >= 5)) {
      const righe = diPartenza(DATI, id); for (let i = dado(6); i > 0; i--) { const stat = voci[dado(16)], posto = dado(5), dove = righe.findIndex(([k]) => k === stat); if (dove < 0 || dove === posto) righe[posto] = [stat, dado(3)]; }
      for (let n = R.upgradeA(p.gear[id]); n > 0; n--) righe[dado(5)].push(dado(3)); allora[id] = { righe, mancati: dado(2) };
    }
    const spada = allora.spada ??= { righe: diPartenza(DATI, 'spada'), mancati: 0 }, libera = voci.find(k => !spada.righe.some(([x]) => x === k)), posto = spada.righe.findIndex(r => r.length === 2), tiro = giro % 2 && posto >= 0 ? { id: 'spada', posto, stat: libera, grado: 1 } : null;
    const letto = della64(p, v => { v.substat = copia(allora); v.tiro = tiro; v.rune = rune; v.spesa = { spada: 100 }; }), q = letto.progressi;
    assert.equal(q.rune, (rune + (tiro ? 1 : 0)) * 5, 'ogni runa ne vale cinque, e quella del tiro in sospeso torna'); visti.sospesi += !!tiro; assert.deepEqual(q.gear, p.gear);
    let spese = 0;
    for (const id of PEZZI) {
      if (!p.gear[id]) { assert.ok(!(id in q.substat)); continue; }
      const { righe, mancati } = allora[id] ?? { righe: diPartenza(DATI, id), mancati: 0 }, sue = q.substat[id], attese = speseAllora(DATI, id, righe, mancati); spese += attese;
      assert.deepEqual(perStat(sue.righe), perStat(righe), id); assert.equal(sue.rune, attese, id); visti.mancati += attese === 1; visti.cambiate += attese >= 5;
      const quanti = sue.righe.map(r => r.length); assert.deepEqual(quanti, [...quanti].sort((a, b) => b - a)); sue.righe.forEach((r, i) => { assert.equal(R.bloccoSlot(q, id, i), null, 'tutte si possono ancora toccare'); visti.sotto += p.gear[id] < SB.slot[i]; if (r.length > 2) assert.ok(p.gear[id] >= SB.slot[i], 'uno slot con upgrade resta aperto anche vuoto'); });
    }
    assert.equal(q.runeUsate, spese); assert.deepEqual(numeri(q), numeri({ ...p, substat: Object.fromEntries(PEZZI.filter(id => p.gear[id]).map(id => [id, allora[id] ?? { righe: diPartenza(DATI, id) }])) }));
    assert.deepEqual(leggi(q).progressi, copia(q), 'si risalva uguale'); assert.deepEqual(della64(p, v => { v.substat = copia(allora); v.tiro = tiro; v.rune = rune; }), letto, 'e a rileggerlo è lo stesso');
  }
  assert.ok(Object.values(visti).every(n => n > 10), JSON.stringify(visti));
});
test('dalla 64: togliendo le substat a un pezzo tornano le rune di quelle cambiate, e si riaprono solo gli slot del suo livello', () => {
  const p = progressi('fucina'), base = diPartenza(DATI, 'spada'), righe = base.with(1, ['critico', 2, 1]).with(4, ['cure', 0, 0]).with(3, [base[3][0], 1]); p.rune = 0;
  const { progressi: q } = della64(p, v => { v.substat.spada = { righe, mancati: 1 }; }); assert.equal(q.substat.spada.rune, 15); assert.equal(R.rimborsoRune(q, 'spada'), 11);
  assert.ok(R.azzeraSubstat(q, 'spada')); assert.equal(q.rune, 11); assert.deepEqual(q.substat.spada.righe, [[null, 0, 1], [null, 0, 0], [null, 0], [null, 0], [null, 0]]); assert.deepEqual([0, 1, 2, 3, 4].map(i => R.bloccoSlot(q, 'spada', i)), [null, null, 'slot', 'slot', 'slot']);
});
test('dalla 64: substat rovinate non fermano la lettura', () => {
  const p = progressi('teatro'), base = diPartenza(DATI, 'spada');
  for (const x of [null, 3, {}, { righe: null }, { righe: 'x' }, { righe: [] }, { righe: base.slice(1) }, { righe: [null, ...base.slice(1)] }]) assert.deepEqual(della64(p, v => { v.substat.spada = x; }).progressi.substat.spada, { righe: base, rune: 0 }, JSON.stringify(x));
  for (const riga of [['boh', 0], ['critico', 9], [], [base[1][0], 0]]) { const q = della64(p, v => { v.substat.spada = { righe: base.with(0, riga), mancati: 0 }; })?.progressi; assert.ok(q, JSON.stringify(riga)); assert.equal(R.substatDi(q, 'spada').length, 5); assert.ok(q.substat.arco); }
  for (const substat of [null, undefined, 'x', []]) assert.ok(della64(p, v => { v.substat = substat; }), String(substat));
});
test('dalla 64: una run in corso si riprende con i suoi numeri, in ogni forma, e si finisce', () => {
  const p = progressi('giardino', { gilda: true }), c = progressi('pozzo');
  for (const [nome, q, s] of [['torre', p, R.iniziaRun(p, 4, false, 'arena')], ['gilda', p, R.iniziaSeconda(p, 4, 'arena')], ['due squadre', p, R.iniziaRun(p, 4, false, 'giardino')], ['ondate', p, R.iniziaOndate(p, 4)], ['Vena', p, R.iniziaVena(p, 4)], ['Stampede', p, R.iniziaStampede(p, 4, R.squadreProposte(p))], ['Casa', c, R.iniziaRun(c, 4, false, 'casa')]]) {
    assert.ok(s, nome); for (let i = 0; i < 10; i++) avanti(s); assert.ok(R.inCorso(s), nome);
    const { run, progressi: dopo } = della64(q, () => {}, s); assert.ok(run, nome); assert.deepEqual(copia(run), copia(leggi(q, s).run), `${nome}: uguale a una di adesso`); assert.deepEqual(R.tutti(run).map(e => [e.attacco, e.pvMax]), R.tutti(s).map(e => [e.attacco, e.pvMax]), nome);
    gioca(run, undefined, true); R.incassa(dopo, run); assert.ok(leggi(dopo), nome);
  }
});
// Com'era scritta la 54: senza niente di quello che la 54 aggiunge
const della54 = (p, s = null) => JSON.stringify({ ...primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}, s), (k, v) => (['ricarica', 'avanzo', 'vena', 'rune', 'runeUsate', 'substat'].includes(k) ? undefined : v))), versione: 54 });
test('versione 54: i progressi si leggono, senza rune e con le substat di partenza più gli upgrade che spettano al gear', () => {
  for (const fino of ZONE) {
    const p = progressi(fino), letto = R.leggiSalvataggio(della54(p));
    assert.ok(letto.convertito); stessiProgressi(DATI, letto.progressi, { ...p, rune: 0, substat: {} });
  }
});
test('versione 54: una run a metà si riprende in ogni forma, e si finisce', () => {
  const G = progressi('giardino', { gilda: true }), C = progressi('pozzo', { gilda: true }), T = progressi();
  const run = {
    torre: [T, R.iniziaRun(T, 2, false, 'arena')], 'prima volta': [T, R.iniziaRun(Object.assign(progressi('teatro')), 2, false, 'tribunale'), 'teatro'], ondate: [T, R.iniziaOndate(T, 2)], gilda: [G, R.iniziaSeconda(G, 2, 'arena')],
    'ondate della gilda': [G, R.iniziaOndate(G, 2, R.regioneOndate(G), SEI)], 'due squadre': [G, R.iniziaRun(G, 2, false, 'giardino')], ombra: [T, R.iniziaOmbra(T, 2, 're')],
    Stampede: [G, R.iniziaStampede(G, 2, R.squadreProposte(G))], Casa: [C, R.iniziaRun(C, 2, false, 'casa')],
  };
  for (const [nome, [tutti, s, fino]] of Object.entries(run)) {
    assert.ok(s, nome);
    const p = fino ? progressi(fino) : tutti; let quante = 0, passi = 0; const fasi = new Set();
    for (; passi < 6000 && R.inCorso(s); passi++) {
      if (!fasi.has(s.fase + s.piano) || passi % 60 === 0) {
        fasi.add(s.fase + s.piano);
        const x = R.leggiSalvataggio(della54(p, s)).run;
        assert.ok(x, `${nome}: piano ${s.piano}, ${s.fase}`); quante++;
        assert.ok(!x.vena && x.avanzo === 0 && x.guadagni.rune === 0 && R.tutti(x).every(e => e.ricarica === 0 && e.basi.ricarica === 0 && e.avanzo === 0), nome);
        const lui = R.tutti(x)[0]; assert.equal(lui.attacco, R.tutti(s)[0].attacco, 'finisce con i numeri di prima');
        if (quante % 5 === 1) { const y = copia(x); gioca(y, undefined, true); assert.ok(leggi(p, x).run, `${nome} si risalva`); }
      }
      avanti(s);
    }
    assert.ok(quante > 1, `${nome}: ${quante}`);
  }
});

// --- Le stat che solo le substat danno ---
test('ogni stat nuova fa quello che dice, su chi la porta e su nessun altro', () => {
  const p = progressi('teatro'), pulito = () => { const q = copia(p); q.substat = null; return q; }, con = (stat, grado = ALTO) => { const q = copia(p); for (const id of Object.values(q.equip.lui)) metti(q, id, []); metti(q, 'spada', [[stat, grado]]); for (const [e, x] of Object.entries(q.equip)) if (e !== 'lui') for (const id of Object.values(x)) metti(q, id, []); return q; };
  const vuoto = R.statistiche(pulito(), 'lui'), v = stat => R.valoreSubstat(stat, ALTO);
  assert.equal(R.statistiche(con('vitaFissa'), 'lui').vita, vuoto.vita + v('vitaFissa'), 'punti veri, che il livello non moltiplica');
  assert.equal(R.statistiche(con('attaccoFisso'), 'lui').attacco, vuoto.attacco + v('attaccoFisso'));
  const run = q => R.nuovaRun(3, q), base = run(pulito()), danno = (s, skill) => { Object.assign(s, { attore: 'lui' }); Object.assign(s.nemici[0], { scudo: 0, lastre: 0, pv: 1e9, pvMax: 1e9 }); return R.dannoPrevisto(s, skill, s.nemici[0]); };
  vicino(danno(run(con('danniSkill')), 'affondo') / danno(base, 'affondo'), 1 + v('danniSkill') / 100, 'skill', 0.001);
  assert.equal(danno(run(con('danniSkill')), 'fendente'), danno(base, 'fendente'), 'non gli attacchi base');
  vicino(danno(run(con('danniUlti')), 'fuocoIncrociato') / danno(base, 'fuocoIncrociato'), 1 + v('danniUlti') / 200, 'ulti in due: vale la media', 0.001);
  assert.equal(danno(run(con('danniUlti')), 'affondo'), danno(base, 'affondo'));
  const scudato = s => { danno(s, 'fendente'); s.nemici[0].scudo = 1e8; return R.dannoPrevisto(s, 'fendente', s.nemici[0]); };
  vicino(scudato(run(con('rottura'))) / scudato(base), 1 + v('rottura') / 100, 'break', 0.001); assert.equal(danno(run(con('rottura')), 'fendente'), danno(base, 'fendente'), 'senza scudo niente');
});
