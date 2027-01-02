// Le substat del gear: si aggiungono, si sostituiscono e si ritirano dai nani con le rune, e la Vena le dà. I numeri si leggono dai DATI. node --test prove/substat.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')(), { gildaCresciuta } = require('./carica'), R = creaRegole(DATI), D = R.dati, SB = DATI.substat, V = DATI.vena;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const TUTTI = Object.keys(D.personaggi), PEZZI = Object.keys(D.gear), ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), SEI = R.primiGilda.concat(DATI.gilda.quest.chi), COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'];
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, dove, scarto = 1e-9) => assert.ok(Math.abs(a - b) <= scarto, `${dove}: ${a} ${b}`);
// Chi ha finito le zone fino a quella compresa, con il gear di quel momento
function progressi(fino = 'tribunale', { gilda = false } = {}) {
  const p = R.nuoviProgressi(), finite = ZONE.slice(0, ZONE.indexOf(fino) + 1);
  for (const id of finite) { p.completate[id] = 1; p.vinti[DATI.regioni[id].capo] = 1; }
  p.vinti.guardiano = 1;
  for (const id of COMPAGNI.slice(0, finite.length)) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const id of Object.keys(p.livelli)) p.livelli[id] = DATI.regioni[fino].livelloMassimo || 1;
  for (const id of PEZZI) if (D.gear[id].iniziale && id in p.gear) p.gear[id] = R.livelloMassimo(p, id);
  if (gilda) { p.oro = 1e7; p.quest = 3; p.ingaggi = [...R.capitoli]; require('./carica').sede(R, p); for (const id of R.inVetrina(p)) assert.ok(R.arruola(p, id), id); gildaCresciuta(R, p); p.oro = 0; }
  p.rune = 1000;
  return p;
}
const arma = id => ({ lui: 'spada', lei: 'arco', chierica: 'bastone' }[id]);
// I quattro valori: basso, normale, alto, extra alto. Mette sul pezzo proprio queste stat, tutte con quello
const ALTO = 2, EXTRA = 3, conGrado = (stat, grado = ALTO) => stat.map(k => [k, grado]), metti = (p, id, stat, grado) => { p.substat[id] = conGrado(stat, grado); }, nomi = (p, id) => R.substatDi(p, id).map(([k]) => k);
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

// --- Aggiungerle ---
// Che una mossa non si può fare: dice perché, non fa niente e non costa niente
function no(p, atteso, id, stat, posto) {
  const com = copia(p), dove = JSON.stringify([id, stat, posto]);
  assert.equal(R.bloccoSubstat(p, id, stat, posto), atteso, dove); assert.equal(R.mettiSubstat(p, id, stat, posto, 1), null, dove); assert.deepEqual(copia(p), com, `${dove}: non tocca niente`);
}
// Solo qui i costi sono scritti a mano: le altre prove li leggono dai DATI
test('i numeri: cinque posti, dieci rune per metterne una, cinque per ritirarne il valore, e quattro valori che salgono per ognuna delle sedici stat', () => {
  assert.deepEqual([SB.posti, SB.costo, SB.ritira, SB.gradi.length, Object.keys(SB.voci).length], [5, 10, 5, 4, 16]); assert.ok(V.rune >= SB.costo, 'una discesa nella Vena basta per metterne una'); assert.deepEqual(R.vociSubstat(), Object.keys(SB.voci));
  vicino(SB.gradi.reduce((a, b) => a + b, 0), 1, 'le probabilità'); assert.ok(SB.gradi.every(x => x > 0)); assert.equal(Math.min(...SB.gradi), SB.gradi[EXTRA], 'il più alto è il più raro');
  for (const [stat, valori] of Object.entries(SB.voci)) {
    assert.equal(valori.length, 4, stat); valori.forEach((x, i) => { assert.ok(Number.isInteger(x) && x > (valori[i - 1] || 0), `${stat} ${i}`); assert.equal(R.valoreSubstat(stat, i), x); }); assert.equal(R.substatFissa(stat), SB.fisse.includes(stat));
  }
});
// Il primo seme che dà quel valore
const semeDi = grado => { for (let x = 1; x < 1000; x++) { const p = progressi(); if (R.mettiSubstat(p, 'spada', 'vita', 0, x).grado === grado) return x; } assert.fail(`${grado} non esce mai`); }, SEMI = SB.gradi.map((_, g) => semeDi(g));
test('un pezzo non ha substat finché non gliele si aggiunge, e alzarlo, comprarlo o trovarlo non gliene dà', () => {
  const p = progressi('casa', { gilda: true }); p.oro = 1e8; assert.deepEqual(p.substat, {});
  for (const id of PEZZI) { assert.deepEqual(R.substatDi({ ...p, gear: { [id]: 1 } }, id), []); assert.deepEqual(R.substatDi({ ...p, gear: { [id]: 0 }, substat: { [id]: [['vita', 1]] } }, id), [], `${id} non è suo`); }
  p.gear.spada = 1; assert.ok(R.mettiSubstat(p, 'spada', 'critico', 0, SEMI[1])); while (R.compra(p, 'spada')); assert.equal(p.gear.spada, D.gear.spada.livelli.length); assert.deepEqual(p.substat, { spada: [['critico', 1]] }, 'e quelle che ha restano');
});
test('aggiungere: ognuna costa le sue rune, una dopo l\'altra, fino a cinque, su ogni pezzo, con ogni stat e con ogni valore', () => {
  const voci = R.vociSubstat();
  PEZZI.forEach((id, k) => {
    const p = progressi(), sue = [0, 1, 2, 3, 4].map(i => [voci[(k + i * 3) % 16], (k + i) % 4]); p.gear[id] = 1; const avute = p.rune = 5 * SB.costo + 2;
    sue.forEach(([stat, grado], i) => { assert.equal(R.bloccoSubstat(p, id, stat), null); assert.deepEqual(R.mettiSubstat(p, id, stat, undefined, SEMI[grado]), { stat, grado, prima: null }); assert.deepEqual([p.substat[id], p.rune, p.runeUsate], [sue.slice(0, i + 1), avute - SB.costo * (i + 1), SB.costo * (i + 1)], id); });
    p.rune = 10 * SB.costo; no(p, 'piena', id, voci.find(x => !sue.some(([y]) => y === x))); assert.deepEqual(Object.keys(p.substat), [id]);
  });
});
test('sostituire: la nuova va al posto di quella con il suo valore, anche più basso, le altre non si muovono, e costa uguale', () => {
  for (let posto = 0; posto < 5; posto++) for (let grado = 0; grado < 4; grado++) {
    const p = progressi(), sue = ['vita', 'critico', 'cure', 'velocita', 'ricarica'].map((k, i) => [k, (i + posto) % 4]), prima = p.substat.spada = copia(sue); const { rune } = p;
    assert.equal(R.bloccoSubstat(p, 'spada', 'attacco', posto), null); assert.deepEqual(R.mettiSubstat(p, 'spada', 'attacco', posto, SEMI[grado]), { stat: 'attacco', grado, prima: sue[posto] });
    assert.deepEqual([p.substat.spada, rune - p.rune, p.runeUsate], [sue.with(posto, ['attacco', grado]), SB.costo, SB.costo]); assert.deepEqual(prima, sue, 'la lista di prima non cambia sotto a chi la guarda');
    no(p, 'uguale', 'spada', 'attacco', posto); no(p, 'doppia', 'spada', sue[(posto + 1) % 5][0], posto);
    assert.ok(R.mettiSubstat(p, 'spada', sue[posto][0], posto, SEMI[1]), 'quella tolta si può rimettere'); assert.deepEqual(p.substat.spada, sue.with(posto, [sue[posto][0], 1]), 'ma il valore di prima è perso');
  }
  const p = progressi(); metti(p, 'arco', ['vita', 'critico']); assert.ok(R.mettiSubstat(p, 'arco', 'cure', 2, 1), 'il posto dopo l\'ultima aggiunge'); assert.deepEqual(nomi(p, 'arco'), ['vita', 'critico', 'cure']); no(p, 'doppia', 'arco', 'vita'); no(p, 'piena', 'arco', 'attacco', 4);
});
test('perché non si può: la bottega chiusa, una stat che non esiste, un pezzo che non si ha, un posto che non c\'è, le rune', () => {
  const prima = progressi(ZONE[ZONE.indexOf(SB.dopo) - 1]), p = progressi(SB.dopo), id = 'spada';
  assert.deepEqual([R.substatAperte(prima), R.substatAperte(p)], [false, true]); assert.equal(R.iniziaVena(prima, 1), null); no(prima, 'chiusa', id, 'critico');
  for (const stat of ['boh', 'toString', 'constructor', '__proto__', '', null, undefined, 0, ['critico'], ['critico', 2]]) no(p, 'chiusa', id, stat);
  for (const x of ['zannaRe', 'boh', '', null, undefined]) no(p, 'pezzo', x, 'critico'); no({ ...p, gear: { ...p.gear, [id]: 0 } }, 'pezzo', id, 'critico', 0);
  for (const posto of [-1, 1, 5, 1.5, NaN, null, '0', 'length']) no(p, 'piena', id, 'critico', posto);
  for (const rune of [SB.costo - 1, 0, -1, -1000]) no({ ...p, rune }, 'rune', id, 'critico');
  p.rune = SB.costo; assert.ok(R.mettiSubstat(p, id, 'critico')); assert.deepEqual([p.rune, p.runeUsate], [0, SB.costo]); no(p, 'rune', id, 'vita'); no(p, 'uguale', id, 'critico', 0); no(p, 'doppia', id, 'critico');
  p.rune = SB.costo; assert.ok(R.mettiSubstat(p, 'corazza', 'critico'), 'su un altro pezzo si può');
});

// --- Il valore a caso ---
test('ognuno dei quattro valori esce quanto dicono i dati, mettendola e ritirandola, con semi in fila o sparsi', () => {
  const p = progressi(), N = 20000, sparsi = i => Math.imul(i + 1, 0x9E3779B9), conta = (esce, semi) => { const volte = [0, 0, 0, 0]; for (let i = 0; i < N; i++) { p.rune = SB.costo + SB.ritira; volte[esce(semi(i))]++; } return volte.map(n => n / N); };
  const messa = x => { delete p.substat.spada; return R.mettiSubstat(p, 'spada', 'critico', 0, x).grado; }, ritirata = x => { metti(p, 'spada', ['critico'], 0); return R.ritiraSubstat(p, 'spada', 0, x).uscito; };
  for (const [nome, esce] of Object.entries({ messa, ritirata })) for (const semi of [i => i, sparsi, i => -i]) conta(esce, semi).forEach((parte, g) => vicino(parte, SB.gradi[g], `${nome}: ${g}`, 0.015));
});
test('lo stesso seme dà lo stesso valore, a chiunque, su ogni pezzo e con ogni stat, e non tocca altro', () => {
  const voci = R.vociSubstat();
  for (let x = 0; x < 60; x++) {
    const usciti = new Set([['spada', 'vita'], ['corazza', voci[x % 16]], ['arco', voci[(x * 7) % 16]]].flatMap(([id, stat]) => { const p = progressi('teatro'), q = copia(p), uno = R.mettiSubstat(p, id, stat, 0, x * 7919); assert.deepEqual(R.mettiSubstat(q, id, stat, 0, x * 7919), uno); assert.deepEqual(copia(p), copia(q)); metti(q, id, [stat], 0); return [uno.grado, R.ritiraSubstat(q, id, 0, x * 7919).uscito]; }));
    assert.equal(usciti.size, 1, String(x)); assert.ok([0, 1, 2, 3].includes([...usciti][0]));
  }
  for (const x of [undefined, null, NaN, 1.5, -3, 2 ** 31, 2 ** 40]) { const p = progressi(); assert.ok([0, 1, 2, 3].includes(R.mettiSubstat(p, 'spada', 'vita', 0, x).grado), String(x)); }
});
// Che un valore non si può ritirare: dice perché, non fa niente e non costa niente
function noRitiro(p, atteso, id, posto) {
  const com = copia(p), dove = JSON.stringify([id, posto]);
  assert.equal(R.bloccoRitiro(p, id, posto), atteso, dove); assert.equal(R.ritiraSubstat(p, id, posto, SEMI[EXTRA]), null, dove); assert.deepEqual(copia(p), com, `${dove}: non tocca niente`);
}
test('ritirare: costa le sue rune, cambia solo il valore di quella, e non scende mai', () => {
  for (let da = 0; da < EXTRA; da++) for (let esce = 0; esce < 4; esce++) for (let posto = 0; posto < 5; posto++) {
    const p = progressi(), sue = ['vita', 'critico', 'cure', 'velocita', 'ricarica'].map((k, i) => [k, i === posto ? da : (i + esce) % 4]), prima = p.substat.spada = copia(sue), altro = p.substat.arco = [['vita', 0]], { rune } = p, resta = Math.max(da, esce);
    assert.equal(R.bloccoRitiro(p, 'spada', posto), null); assert.deepEqual(R.ritiraSubstat(p, 'spada', posto, SEMI[esce]), { stat: sue[posto][0], uscito: esce, grado: resta, prima: sue[posto] });
    assert.deepEqual(p.substat, { spada: sue.with(posto, [sue[posto][0], resta]), arco: altro }); assert.deepEqual([rune - p.rune, p.runeUsate], [SB.ritira, SB.ritira], 'anche quando resta com\'era'); assert.deepEqual(prima, sue, 'la lista di prima non cambia sotto a chi la guarda');
  }
});
test('perché non si può ritirare: la bottega chiusa, un posto vuoto, un pezzo che non si ha, un valore che è già il massimo, le rune', () => {
  const prima = progressi(ZONE[ZONE.indexOf(SB.dopo) - 1]), p = progressi(SB.dopo), id = 'spada'; for (const q of [prima, p]) q.substat[id] = [['vita', 0], ['critico', EXTRA]];
  noRitiro(prima, 'chiusa', id, 0); noRitiro(p, 'massimo', id, 1); noRitiro({ ...p, rune: 0 }, 'massimo', id, 1);
  for (const posto of [2, 5, -1, 0.5, NaN, null, undefined, 'length', 'map', '0']) noRitiro(p, 'vuoto', id, posto);
  for (const x of ['arco', 'zannaRe', 'boh', '', null, undefined]) noRitiro(p, 'vuoto', x, 0); noRitiro({ ...p, gear: { ...p.gear, [id]: 0 } }, 'vuoto', id, 0);
  for (const rune of [SB.ritira - 1, 0, -1, -1000]) noRitiro({ ...p, rune }, 'rune', id, 0);
  p.rune = SB.ritira; assert.ok(R.ritiraSubstat(p, id, 0, SEMI[0])); assert.deepEqual([p.rune, p.runeUsate, p.substat[id]], [0, SB.ritira, [['vita', 0], ['critico', EXTRA]]]); noRitiro(p, 'rune', id, 0);
});
test('a caso per migliaia di mosse: mai doppie, mai più di cinque, e ogni runa è in tasca o spesa', () => {
  let caso = 4321; const dado = n => { caso = Math.imul(caso ^ (caso >>> 15), 0x2C1B3C6D) + 0x9E3779B9 | 0; return (caso >>> 0) % n; }, voci = R.vociSubstat(); let ritirate = 0;
  for (let giro = 0; giro < 30; giro++) {
    const p = progressi('teatro'), pezzi = ['spada', 'corazza', 'bastone', 'zannaRe', 'lamaPozzo']; const avute = p.rune = 60 * SB.costo; p.gear.zannaRe = 1;
    for (let i = 0; i < 250; i++) {
      const id = pezzi[dado(5)], { rune } = p, prima = copia(R.substatDi(p, id)), ritira = dado(5) < 2, stat = voci[dado(16)], posto = ritira ? dado(6) : dado(3) ? undefined : dado(6), blocco = ritira ? R.bloccoRitiro(p, id, posto) : R.bloccoSubstat(p, id, stat, posto);
      const fatto = ritira ? R.ritiraSubstat(p, id, posto, dado(1e9)) : R.mettiSubstat(p, id, stat, posto, dado(1e9)), sue = R.substatDi(p, id); ritirate += ritira && !blocco;
      assert.equal(!fatto, !!blocco); assert.equal(rune - p.rune, blocco ? 0 : ritira ? SB.ritira : SB.costo); assert.ok(p.rune >= 0); assert.equal(p.rune + p.runeUsate, avute);
      assert.ok(sue.length <= 5 && new Set(sue.map(x => x[0])).size === sue.length && sue.every(x => x.length === 2 && voci.includes(x[0]) && [0, 1, 2, 3].includes(x[1])));
      if (ritira) { assert.deepEqual(sue.map(x => x[0]), prima.map(x => x[0])); assert.ok(sue.every(([, g], k) => g >= prima[k][1])); } if (blocco) assert.deepEqual(copia(sue), prima);
    }
    assert.deepEqual(leggi(p).progressi, copia(p));
  }
  assert.ok(ritirate > 200, String(ritirate));
});
test('un valore più alto alza davvero la statistica, per ogni stat e a ogni gradino', () => {
  const p = progressi('tribunale');
  for (const stat of R.vociSubstat()) for (let g = 0; g < 4; g++) { metti(p, p.equip.lui.arma, [stat], g); metti(p, p.equip.lui.armatura, [stat], EXTRA - g); vicino(R.sommaSubstat(p, 'lui')[stat], (SB.voci[stat][g] + SB.voci[stat][EXTRA - g]) / (R.substatFissa(stat) ? 1 : 100), `${stat} ${g}`); }
  p.substat = {}; for (const [stat, campo] of [['attacco', 'attacco'], ['vita', 'vita'], ['critico', 'critico'], ['ricarica', 'ricarica'], ['difesa', 'difesaPiu'], ['attaccoFisso', 'attacco']]) { const valori = [0, 1, 2, 3].map(g => { metti(p, p.equip.lui.arma, [stat], g); return R.statistiche(p, 'lui')[campo]; }); assert.ok(valori.every((x, i) => !i || x > valori[i - 1]), `${stat}: ${valori}`); }
});

// --- Che cosa cambiano ---
test('le statistiche salgono di quanto dice ogni substat, e solo con i pezzi indossati', () => {
  const p = progressi(), righe = { arma: ['attacco', 'critico', 'ricarica'], armatura: ['vita', 'velocita', 'cure'] };
  for (const [slot, stat] of Object.entries(righe)) metti(p, p.equip.chierica[slot], stat);
  const somma = R.sommaSubstat(p, 'chierica'), con = R.statistiche(p, 'chierica', 1), senza = R.statistiche({ ...p, substat: null }, 'chierica', 1), v = k => SB.voci[k][ALTO];
  for (const k of Object.values(righe).flat()) vicino(somma[k], v(k) / 100, k);
  assert.equal(somma.critDanno, 0);
  for (const k of ['vita', 'velocita']) vicino(con[k], senza[k] * (1 + v(k) / 100), k, 1);
  // lei colpisce in base alla vita: la riga d'attacco non le serve, quella di vita alza anche i suoi colpi e parte delle sue cure
  vicino(con.attacco, senza.attacco * (1 + v('vita') / 100), 'attacco', 2);
  vicino(con.critico - senza.critico, v('critico') / 100, 'critico'); assert.equal(con.critDanno, senza.critDanno);
  vicino(con.piuCure - senza.piuCure, v('cure') + v('vita') * DATI.scale.cure, 'cure', 0.05); vicino(con.ricarica - senza.ricarica, v('ricarica'), 'ricarica', 0.05); assert.equal(senza.ricarica, 0);
  const altro = PEZZI.find(id => D.gear[id].per === 'chierica' && D.gear[id].slot === 'arma' && !Object.values(p.equip.chierica).includes(id));
  metti(p, altro, ['attacco', 'critDanno', 'vita']); p.gear[altro] = 1;
  assert.deepEqual(R.sommaSubstat(p, 'chierica'), somma);
  // la stessa stat su due pezzi si somma
  for (const slot of ['arma', 'armatura']) metti(p, p.equip.chierica[slot], ['critDanno', 'attacco', 'vita']);
  vicino(R.sommaSubstat(p, 'chierica').critDanno, 2 * v('critDanno') / 100, 'due pezzi');
  vicino(R.statistiche(p, 'chierica').critDanno - senza.critDanno, 2 * v('critDanno') / 100, 'danno critico');
});
test('ogni stat, su ognuno, alza solo quello che dice: chi scala su vita o difesa ci guadagna anche nei colpi, e dall\'attacco niente', () => {
  const g = progressi('casa', { gilda: true }), p = { ...g, equip: { ...R.nuoviProgressi().equip, ...g.equip } }, CAMPI = { critico: 'critico', critDanno: 'critDanno', velocita: 'velocita', ricarica: 'ricarica', cure: 'piuCure', cureRicevute: 'cureRicevute', danniSkill: 'danniSkill', danniUlti: 'danniUlti', resistenza: 'resistenza', rottura: 'rottura' };
  for (const e of TUTTI) {
    const { scala, ruolo } = D.personaggi[e], sulPezzo = stat => R.statistiche({ ...p, substat: { [p.equip[e].armatura]: [[stat, ALTO]] } }, e, 10), nudo = R.statistiche({ ...p, substat: {} }, e, 10), diversi = (a, da = nudo) => Object.keys(da).filter(k => !['vitaFissa', 'attaccoFisso', 'difesaFissa', 'difesaPiu'].includes(k) && a[k] !== da[k]).sort();
    for (const [stat, campo] of Object.entries(CAMPI)) assert.deepEqual(diversi(sulPezzo(stat)), [campo], `${e} ${stat}`);
    assert.deepEqual(diversi(sulPezzo('attacco')), scala ? [] : ['attacco'], e); assert.deepEqual(diversi(sulPezzo('attaccoFisso')), scala ? [] : ['attacco'], e);
    const conVita = scala === 'vita' ? ['attacco', 'vita'] : ['vita'], conDifesa = scala === 'difesa' ? ['attacco', 'difesa'] : [];
    assert.deepEqual(diversi(sulPezzo('vita')), [...conVita, ...(scala === 'vita' && ruolo === 'healer' ? ['piuCure'] : [])].sort(), e); assert.deepEqual(diversi(sulPezzo('vitaFissa')), conVita, e); assert.equal(sulPezzo('vitaFissa').vita - nudo.vita, SB.voci.vitaFissa[ALTO], e);
    assert.deepEqual(diversi(sulPezzo('difesa')), [...conDifesa, ...(scala === 'difesa' ? ['para', ...(ruolo === 'healer' ? ['piuCure'] : [])] : [])].sort(), e); assert.deepEqual(diversi(sulPezzo('difesaFissa')), conDifesa, e);
    vicino(sulPezzo('difesa').difesaPiu, SB.voci.difesa[ALTO] / 100, `${e}: la difesa in percento`);
  }
});
test('in campo si cura di più con le cure', () => {
  const p = progressi(), cura = p => R.valoriSkill(R.nuovaRun(1, p), 'chierica', 'cura').cura, senza = cura({ ...p, substat: null });
  // le righe di vita dei suoi pezzi contano in parte anche per le cure: qui si toglie quella dell'arma, e si contano le due insieme
  metti(p, p.equip.chierica.arma, ['critico']);
  metti(p, p.equip.chierica.armatura, ['vita', 'critico', 'cure']);
  const base = R.statistiche({ ...p, substat: null }, 'chierica').piuCure, piu = SB.voci.cure[ALTO] + SB.voci.vita[ALTO] * DATI.scale.cure;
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
    const p = progressi('tribunale'), P = DATI.generali.energiaPropria.base, r = SB.voci.ricarica[ALTO], sue = ['ricarica', 'attacco', 'critDanno'];
  const nudo = { ...p, substat: null }, chierica = s => R.unita(s, 'chierica');
  metti(p, p.equip.chierica.arma, sue); metti(p, p.equip.chierica.armatura, ['vita', 'critico', 'cure']);
  assert.equal(energia(nudo, 'chierica', 'luce', chierica), 200 * P);
  vicino(energia(p, 'chierica', 'luce', chierica), 200 * P * (1 + r / 100), 'Sacerdotessa', 1.01);
  // John e Jane hanno un'energia sola: conta la media dei due
  for (const id of ['lui', 'lei']) for (const slot of ['arma', 'armatura']) metti(p, p.equip[id][slot], ['attacco', 'vita', 'critico']);
  metti(p, p.equip.lui.arma, sue);
  vicino(energia(p, 'lei', 'freccia', s => s), energia(nudo, 'lei', 'freccia', s => s) * (1 + r / 200), 'John e Jane', 1.01);
});
test('in Casa il gear è uguale per tutti: le substat non contano', () => {
  const p = progressi('pozzo', { gilda: true }), q = copia(p);
  for (const id of COMPAGNI.concat('lui', 'lei')) for (const x of Object.values(p.equip[id])) metti(p, x, ['attacco', 'critico', 'velocita']);
  const casa = R.allaPari(p, 'casa'); assert.equal(casa.substat, null); assert.deepEqual(R.substatDi(casa, 'spada'), []);
  assert.deepEqual(R.sommaSubstat(casa, 'lui'), Object.fromEntries(Object.keys(SB.voci).map(k => [k, 0])));
  const [a, b] = [p, q].map(x => R.iniziaRun(x, 5, false, 'casa'));
  assert.deepEqual(a.eroi, b.eroi); assert.ok(a.eroi.every(e => e.ricarica === 0));
});
test('la gilda le ha anche lei, e salendo di livello a metà run restano', () => {
  const p = progressi('fucina', { gilda: false });
  metti(p, arma('lui'), ['attacco', 'ricarica', 'critico']);
  for (const id in p.livelli) p.livelli[id] = 1;
  const s = R.nuovaRun(1, p, false, 'arena');
  for (const e of s.eroi) e.esperienza = 60;
  finoA(s, x => x.eroi[0].livello > 1);
  const lui = R.unita(s, 'lui'), atteso = R.statistiche(p, 'lui', lui.livello);
  for (const k of ['attacco', 'velocita', 'critico', 'ricarica']) assert.equal(lui[k], atteso[k], k);
  assert.equal(lui.pvMax, atteso.vita);
  const g = progressi('tribunale', { gilda: true }), id = SEI[0], pezzo = g.equip[id].arma, prima = R.statistiche(g, id).attacco;
  metti(g, pezzo, ['attacco', 'ricarica', 'critico']);
  assert.ok(R.statistiche(g, id).attacco > prima);
  assert.equal(R.iniziaSeconda(g, 1, 'arena').eroi.find(e => e.id === id).ricarica, R.statistiche(g, id).ricarica);
});
test('Promessa da bambini prende metà delle statistiche, substat comprese, e poi torna tutto com\'era', () => {
  const p = progressi(); Object.assign(p, { ulti: 'promessa', ultiComprate: ['promessa'], nodi: Object.keys(DATI.nodi).filter(id => DATI.nodi[id].ramo === 'coppia') });
  metti(p, arma('lei'), ['attacco', 'ricarica', 'critico']);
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
  for (const id of COMPAGNI.concat('lui', 'lei')) for (const x of Object.values(forte.equip[id])) metti(forte, x, ['attacco', 'vita', 'critico']);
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
test('substat, valori e rune si salvano e si ritrovano, anche a metà di una run', () => {
  const p = progressi(); p.gear.zannaRe = 1; [['spada', 'vita'], ['spada', 'critico'], ['zannaRe', 'cure'], ['corazza', 'difesaFissa']].forEach(([id, stat], g) => assert.ok(R.mettiSubstat(p, id, stat, undefined, SEMI[g]))); assert.ok(R.mettiSubstat(p, 'spada', 'ricarica', 0, SEMI[0])); assert.ok(R.ritiraSubstat(p, 'spada', 0, SEMI[EXTRA]));
  assert.equal(JSON.parse(R.scriviSalvataggio(p, {})).versione, 68);
  const letto = leggi(p); assert.deepEqual(letto.progressi, copia(p)); assert.ok(!('convertito' in letto)); assert.deepEqual([p.substat, p.runeUsate], [{ spada: [['ricarica', 3], ['critico', 1]], zannaRe: [['cure', 2]], corazza: [['difesaFissa', 3]] }, 5 * SB.costo + SB.ritira]);
  for (const s of [R.iniziaRun(p, 4, false, 'arena'), R.iniziaVena(p, 4)]) { for (let i = 0; i < 12; i++) avanti(s, false); const x = leggi(p, s); assert.deepEqual(x.progressi, copia(p)); assert.deepEqual(R.tutti(x.run).map(e => [e.attacco, e.pvMax]), R.tutti(s).map(e => [e.attacco, e.pvMax])); }
});
test('substat rovinate: il pezzo perde le sue, ma quelle degli altri e il resto si leggono', () => {
  const p = progressi('teatro'), id = 'spada', altro = [['ricarica', 0], ['vita', 3]], buone = [['critico', 0], ['vita', 1], ['cure', 2], ['velocita', 3], ['attacco', 0]];
  const letto = (substat, cambia = () => {}) => { const x = JSON.parse(R.scriviSalvataggio(p)); x.progressi.substat = substat; cambia(x.progressi); const q = R.leggiSalvataggio(JSON.stringify(x))?.progressi; assert.ok(q, JSON.stringify(substat)); assert.equal(q.oro, p.oro); return q; };
  assert.deepEqual(letto({ [id]: buone, arco: altro }).substat, { [id]: buone, arco: altro }); assert.deepEqual(letto({ [id]: [['critico', 2, 9]] }).substat, { [id]: [['critico', 2]] }, 'quello che c\'è in più si perde');
  for (const sue of [null, 'critico', 3, {}, [], [['critico', 1], ['critico', 2]], [...buone, ['ricarica', 1]], [['boh', 1]], [['critico', 1], ['toString', 1]], [['constructor', 0]], [null], [['critico', 1], null], [0], [''], [[]], ['critico', 'vita'],
    ...[4, -1, 0.5, 1e300, '1', null, [1], true].map(g => [['vita', 1], ['critico', g]]), [['critico']], [[['critico'], 1]], [{ stat: 'critico', grado: 1 }]]) {
    const q = letto({ [id]: sue, arco: altro }); assert.deepEqual(q.substat, { arco: altro }, JSON.stringify(sue)); assert.ok(R.mettiSubstat(q, id, 'critico')); assert.ok(Object.values(R.statistiche(q, 'lui')).every(x => typeof x !== 'number' || Number.isFinite(x)));
  }
  for (const niente of [null, undefined, [], 'x', { boh: buone }, { constructor: buone }, { zannaRe: buone }]) assert.deepEqual(letto(niente).substat, {}, JSON.stringify(niente));
  assert.deepEqual(letto({ [id]: buone }, v => { v.gear[id] = 0; }).substat, {}, 'un pezzo che non si ha');
  for (const k of ['rune', 'runeUsate']) for (const n of [-1, 1.5, 'x', null, undefined, 1e300]) { const x = JSON.parse(R.scriviSalvataggio(p)); x.progressi[k] = n; assert.equal(R.leggiSalvataggio(JSON.stringify(x)), null, `${k} ${n}`); }
});
// Com'era scritta la 54: senza niente di quello che la 54 aggiunge
const della54 = (p, s = null) => JSON.stringify({ ...JSON.parse(R.scriviSalvataggio(p, {}, s), (k, v) => (['ricarica', 'avanzo', 'vena', 'rune', 'runeUsate', 'substat'].includes(k) ? undefined : v)), versione: 54 });
test('versione 54: i progressi si leggono uguali, senza rune né substat', () => {
  for (const fino of ZONE) { const p = progressi(fino), letto = R.leggiSalvataggio(della54(p)); assert.ok(letto.convertito); assert.deepEqual(letto.progressi, { ...copia(p), rune: 0 }); }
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
  const p = progressi('teatro'), pulito = () => { const q = copia(p); q.substat = null; return q; }, con = stat => { const q = copia(p); for (const id of Object.values(q.equip.lui)) metti(q, id, []); metti(q, 'spada', [stat]); for (const [e, x] of Object.entries(q.equip)) if (e !== 'lui') for (const id of Object.values(x)) metti(q, id, []); return q; };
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
