// Il gear a 25 livelli e tre ascese: righe e tappe, zone, prezzi, upgrade delle substat, azzeramento, refine e salvataggi. node --test prove/gear-livelli.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')(), { gildaCresciuta, tutteLeUlti, seiGilda } = require('./carica'), { tappa, upgrade, spesa, speso, primaDeiLivelli, stessiProgressi } = require('./gear-vecchio');
const R = creaRegole(DATI), D = R.dati, CG = DATI.crescitaGear, RF = CG.refine, SB = DATI.substat, ZONE = Object.keys(DATI.regioni), PEZZI = Object.keys(D.gear), STORIA = Object.keys(DATI.gear), copia = x => JSON.parse(JSON.stringify(x));
// Chi scala su vita o difesa ha sulle armi la resa, in percento con un decimale, al posto dell'attacco; e chi scala sulla difesa ne ha sulle armature
const scalaDi = id => D.personaggi[D.gear[id].per]?.scala, RESE = { vita: 'resaVita', difesa: 'resaDifesa' }, mainAttesa = id => (D.gear[id].slot !== 'arma' ? 'vita' : RESE[scalaDi(id)] || 'attacco');
const DA_SCALA = ['resaVita', 'resaDifesa', 'difesa'], PER_LIVELLO = ['attacco', 'vita', 'curaLuce', 'curaPiu', 'scudoMassimo'], FINE = [1, 3, 5, 10, 15, 20, 25, 26, 27, 28], APRE = [undefined, undefined, 'cripta', 'fucina', 'castello', 'osservatorio', 'teatro', 'tribunale', 'giardino', 'casa'];
const PREZZI = { arma: [60, 130, 160, 240, 340, 460, 1500, 3000, 6000, 12000], armatura: [50, 110, 130, 200, 280, 380, 1200, 2400, 4800, 9600] };   // quanto costa ogni tappa di un pezzo di partenza
const somma = l => l.reduce((a, b) => a + b, 0), perTappa = g => g.tappe.map((_, t) => somma(g.livelli.filter(l => l.tappa === t).map(l => l.prezzo || 0)));

// Chi ha finito le zone fino a quella compresa, con tutti i compagni e, se si vuole, la gilda. gear: a che livello è ogni pezzo di partenza
function progressi(fino = 'casa', { gilda = false, gear = (p, id) => R.livelloMassimo(p, id) } = {}) {
  const p = R.nuoviProgressi();
  if (fino) for (const id of ZONE.slice(0, ZONE.indexOf(fino) + 1)) { p.completate[id] = 1; p.vinti[DATI.regioni[id].capo] = 1; }
  p.vinti.guardiano = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || DATI.personaggi[id].comprabile); p.ingaggi = ['galera', 'banco'];   // chi si compra per la storia è già stato liberato
  for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id);
  for (const id of Object.keys(p.livelli)) p.livelli[id] = DATI.regioni[fino]?.livelloMassimo || 1;
  if (gilda) { p.oro = 1e7; p.quest = 3; p.ingaggi = R.capitoli.slice(0, 4); R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) assert.ok(R.arruola(p, id), id); gildaCresciuta(R, p); }
  for (const id of Object.keys(p.gear)) if (D.gear[id].iniziale) p.gear[id] = gear(p, id);
  p.oro = 1e8;
  return p;
}
const righeNude = righe => righe.map(([stat, grado]) => [stat, grado]), leggi = (p, s = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
const alza = (p, id, livello) => { while (p.gear[id] < livello) assert.ok(R.compra(p, id), `${id} dal ${p.gear[id]}`); return p; };

// --- Righe e tappe ---
test('ogni pezzo, della storia e della gilda, ha 28 livelli in dieci tappe, e ogni livello sa in quale sta', () => {
  assert.deepEqual(CG.tappe.map(x => [x.fino, x.dopo]), FINE.map((n, i) => [n, APRE[i]])); assert.equal(CG.livelli, 25);
  for (const id of PEZZI) {
    const g = D.gear[id];
    assert.equal(g.livelli.length, 28, id);
    assert.deepEqual(g.tappe.map(x => x.fino), FINE, id);
    assert.deepEqual(g.prime, FINE.slice(-g.prime.length), `${id}: le righe di prima arrivano fino in fondo`);
    g.livelli.forEach((l, i) => { const t = FINE.findIndex(n => n > i); assert.deepEqual([l.tappa, l.dopo], [t, g.tappe[t].dopo], `${id} ${i + 1}`); });
    // dalla tappa in cui arriva in poi vuole le zone di tutti. Prima vuole solo la sua, o niente
    const arriva = FINE.indexOf(g.prime[0]);
    g.tappe.forEach(({ dopo }, t) => assert.equal(dopo, t > arriva ? APRE[t] : g.da, `${id}, tappa ${t + 1}`));
  }
});
test('la stat principale non scende mai, cresce a ogni tappa, e nemmeno il resto scende', () => {
  for (const id of PEZZI) {
    const g = D.gear[id], k = R.principale(id);
    assert.equal(k, mainAttesa(id)); if (scalaDi(id)) assert.ok(!g.livelli.some(l => 'attacco' in l), `${id}: niente attacco`);
    assert.equal(g.livelli.every(l => l.difesa > 0), g.slot === 'armatura' && scalaDi(id) === 'difesa', `${id}: la difesa ce l'ha solo l'armatura di chi ci fa i danni`);
    g.livelli.forEach((l, i) => {
      const prima = g.livelli[i - 1]; if (!prima) return;
      for (const x of PER_LIVELLO) assert.ok((l[x] || 0) >= (prima[x] || 0), `${id} ${x}, livello ${i + 1}: ${prima[x]} -> ${l[x]}`);
      for (const [x, v] of Object.entries(prima)) if (typeof v === 'number' && !['prezzo', 'tappa'].includes(x)) assert.ok(l[x] >= v, `${id} ${x}, livello ${i + 1}`);
    });
    FINE.slice(1).forEach((n, i) => { const [a, b] = [g.livelli[FINE[i] - 1], g.livelli[n - 1]]; if (b[k]) assert.ok(b[k] > (a[k] || 0), `${id}: dal ${FINE[i]} al ${n}`); });
  }
});
test('in mezzo a una tappa si cresce a passi uguali, e critico, riflesso e il resto cambiano solo alla fine', () => {
  for (const id of PEZZI) for (let t = 1; t < FINE.length; t++) {
    const { livelli } = D.gear[id], [da, a] = [FINE[t - 1], FINE[t]], [giu, su] = [livelli[da - 1], livelli[a - 1]];
    for (let n = da + 1; n < a; n++) {
      const l = livelli[n - 1];
      for (const k of PER_LIVELLO) if (su[k]) assert.equal(l[k], Math.round((giu[k] || 0) + (su[k] - (giu[k] || 0)) * (n - da) / (a - da)), `${id} ${k} ${n}`);
      const fermi = m => Object.keys(R.effettiGear(id, m)).filter(k => !PER_LIVELLO.includes(k) && !DA_SCALA.includes(k));
      assert.deepEqual(fermi(n).map(k => l[k]), fermi(da).map(k => giu[k]), `${id} ${n}`);
      for (const k of ['resaVita', 'resaDifesa']) if (k in l) assert.ok(l[k] > livelli[n - 2][k], `${id} ${k} ${n}: ogni livello dà qualcosa`);
      if (l.difesa) { const { difesa, vita } = D.personaggi[D.gear[id].per]; assert.equal(l.difesa, Math.round(l.vita * difesa / vita), `${id} difesa ${n}`); }
    }
  }
});
test('quello che si mostra di un livello sono solo i suoi effetti: niente prezzi, zone o tappe', () => {
  for (const id of PEZZI) for (const n of [1, 6, 25, 28]) for (const r of [0, 8]) for (const k of ['prezzo', 'dopo', 'tappa', 'ascesa']) assert.ok(!(k in R.effettiGear(id, n, r)), `${id} ${k}`);
  assert.deepEqual([1, 25, 26, 28].map(R.livelloGear), [{ livello: 1, oltre: 0 }, { livello: 25, oltre: 0 }, { livello: 25, oltre: 1 }, { livello: 25, oltre: 3 }]);
});

// --- Zone ---
test('zona per zona: fino al 3 da subito, poi 5, 10, 15, 20, 25, e le tre ascese', () => {
  const attesi = [['cripta', 5], ['fucina', 10], ['arena', 10], ['castello', 15], ['osservatorio', 20], ['teatro', 25], ['tribunale', 26], ['giardino', 27], ['pozzo', 27], ['casa', 28]], p = R.nuoviProgressi();
  const tutti = (n, dove) => { for (const id of STORIA) if (D.gear[id].iniziale) assert.equal(R.livelloMassimo(p, id), n, `${id} ${dove}`); };
  tutti(3, 'all\'inizio'); assert.equal(R.zonaGear(p, 'spada'), 'cripta');
  for (const [zona, n] of attesi) { p.completate[zona] = 1; tutti(n, zona); assert.equal(R.zonaGear(p, 'spada'), APRE[FINE.findIndex(x => x > n)] ?? null, zona); }
  p.completate[ZONE.at(-1)] = 1; tutti(28, 'alla fine');
});
test('chi arriva più avanti si vende dalla sua zona, si compra al livello 1 e sale subito fin dove sono arrivati gli altri', () => {
  const p = R.nuoviProgressi(); p.oro = 1e9; p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const zona of ['cripta', 'fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'giardino']) {
    p.completate[zona] = 1;
    for (const id of STORIA.filter(id => D.gear[id].come)) assert.equal(R.livelloMassimo(p, id), ZONE.indexOf(D.gear[id].da) > ZONE.indexOf(zona) ? 0 : R.livelloMassimo(p, D.gear[id].come), `${id} dopo ${zona}`);
    for (const id of STORIA.filter(id => D.gear[id].dopoGilda)) assert.equal(R.livelloMassimo(p, id), 0, `${id} senza la gilda`);
  }
  assert.equal(R.livelloInVendita(p, 'lamaCrocevia'), 1); assert.ok(R.compra(p, 'lamaCrocevia')); assert.equal(p.gear.lamaCrocevia, 1); assert.deepEqual(p.spesa, {}, 'comprarlo non conta nell\'oro dei livelli');
  while (R.compra(p, 'lamaCrocevia')); assert.equal(p.gear.lamaCrocevia, 27); assert.equal(R.zonaGear(p, 'lamaCrocevia'), 'casa');
  p.gilda = []; for (const id of STORIA.filter(id => D.gear[id].dopoGilda)) assert.equal(R.livelloMassimo(p, id), 27, id);
});
test('un pezzo dei boss si trova al livello 1, e si alza solo dopo averlo trovato', () => {
  const p = progressi('teatro');
  for (const id of R.unici) { assert.equal(R.livelloInVendita(p, id), 0, id); assert.equal(R.prossimoLivello(p, id), null); assert.equal(R.compra(p, id), false); }
  p.gear.lamaSipario = 1; alza(p, 'lamaSipario', 25); assert.equal(R.compra(p, 'lamaSipario'), false, 'serve il Tribunale');
});

// --- Prezzi ---
test('una tappa costa sempre lo stesso, divisa tra i suoi livelli', () => {
  for (const id of PEZZI) {
    const g = D.gear[id], base = PREZZI[g.slot], arriva = FINE.indexOf(g.prime[0]), suoi = perTappa(g);
    assert.deepEqual(suoi.slice(arriva + 1), base.slice(arriva + 1), id);
    const prima = !arriva ? [base[0]] : g.unico ? [0, ...base.slice(1, arriva + 1).map(n => Math.round(n * CG.trovato))] : null;   // chi si trova non paga il pezzo, e le tappe fino a lì costano un quarto
    if (prima) assert.deepEqual(suoi.slice(0, arriva + 1), prima, id);
    else { assert.equal(suoi[0], Math.round(suoi[arriva] * CG.acquisto), `${id}: comprarlo`); assert.deepEqual(suoi.slice(1, arriva), base.slice(1, arriva), id); }
    g.livelli.forEach((l, i) => assert.ok(i === 0 && g.unico ? l.prezzo === undefined : Number.isInteger(l.prezzo) && l.prezzo > 0, `${id} ${i + 1}`));
  }
});
test('ascese: il primo livello di una tappa, dal 5 in su, costa il doppio degli altri', () => {
  for (const id of PEZZI) {
    const { livelli } = D.gear[id];
    assert.deepEqual(livelli.flatMap((l, i) => (l.ascesa ? [i + 1] : [])), [6, 11, 16, 21, 26, 27, 28], id);
    for (const n of [6, 11, 16, 21]) for (let i = 1; i < 5; i++) assert.ok(Math.abs(livelli[n - 1].prezzo - CG.ascesa * livelli[n - 1 + i].prezzo) <= 2, `${id} ${n}: ${livelli[n - 1].prezzo} ${livelli[n - 1 + i].prezzo}`);
    for (const [a, b] of [[2, 3], [4, 5]]) assert.ok(Math.abs(livelli[a - 1].prezzo - livelli[b - 1].prezzo) <= 1, `${id} ${a}`);
  }
});
test('si paga scontato solo quello che sta in una tappa già superata', () => {
  const p = progressi('fucina', { gear: () => 0 });
  for (let n = 1; n <= 10; n++) {
    const { prezzo, sconto } = R.prossimoLivello(p, 'spada'), { oro } = p, sc = n <= 5 ? DATI.generali.scontoSuperati : 0;
    assert.deepEqual([sconto, prezzo], [sc, Math.round(D.gear.spada.livelli[n - 1].prezzo * (1 - sc))], String(n));
    assert.ok(R.compra(p, 'spada')); assert.equal(oro - p.oro, prezzo);
  }
  const q = R.nuoviProgressi(); q.oro = 1e6; for (let n = 1; n <= 3; n++) { assert.equal(R.prossimoLivello(q, 'spada').sconto, 0, 'prima della Cripta niente sconti'); R.compra(q, 'spada'); }
});

// --- Upgrade ---
test('un upgrade ai livelli 5, 10, 15, 20 e 25, e a nessun altro: una riga prende un grado in più', () => {
  for (const id of ['spada', 'mantello', 'cannone', 'torcia', 'lamaPozzo']) {
    const p = progressi('casa', { gilda: true }); p.gear[id] = 1;
    for (let n = 2; n <= 28; n++) {
      const prima = copia(R.substatDi(p, id)); assert.ok(R.compra(p, id, n * 31)); const dopo = R.substatDi(p, id), cambiate = dopo.flatMap((r, i) => (r.length !== prima[i].length ? [i] : []));
      assert.equal(R.upgradeA(n), upgrade(n)); assert.equal(R.upgradePresi(dopo), upgrade(n), `${id} ${n}`);
      assert.equal(cambiate.length, [5, 10, 15, 20, 25].includes(n) ? 1 : 0, `${id} ${n}`);
      dopo.forEach((r, i) => { assert.deepEqual(r.slice(0, prima[i].length), prima[i], 'quello che c\'era resta'); assert.ok(r.every((x, j) => !j || (Number.isInteger(x) && x >= 0 && x < SB.gradi.length))); });
    }
  }
});
test('i valori degli upgrade si sommano, sulla riga e nelle statistiche', () => {
  for (const [stat, voci] of Object.entries(SB.voci)) { assert.equal(R.valoreSubstat(stat, 0, 2, 2), voci[0] + voci[2] * 2); assert.equal(R.valoreSubstat(stat, 1), voci[1]); }
  const p = progressi('teatro'), v = SB.voci, righe = piu => [['attacco', 0, ...piu], ['critico', 1], ['vitaFissa', 2, ...piu], ['ricarica', 0], ['cure', 0]];
  p.substat.spada = { righe: righe([]), mancati: 0 }; const prima = R.sommaSubstat(p, 'lui'), a = R.statistiche(p, 'lui', 1);
  p.substat.spada = { righe: righe([2, 1]), mancati: 0 }; const dopo = R.sommaSubstat(p, 'lui'), b = R.statistiche(p, 'lui', 1);
  assert.ok(Math.abs(dopo.attacco - prima.attacco - (v.attacco[2] + v.attacco[1]) / 100) < 1e-9); assert.equal(dopo.vitaFissa - prima.vitaFissa, v.vitaFissa[2] + v.vitaFissa[1]); assert.equal(dopo.critico, prima.critico);
  assert.ok(b.attacco > a.attacco && b.vita > a.vita); assert.equal(b.critico, a.critico);
  const nudo = R.statistiche({ ...p, substat: null }, 'lui', 1).attacco; assert.ok(Math.abs(b.attacco / nudo - (1 + dopo.attacco)) < 0.01, `${b.attacco / nudo} ${1 + dopo.attacco}`);
});
test('stesso seme, stesso upgrade; e senza dirlo due partite uguali danno lo stesso', () => {
  const base = alza(progressi('fucina', { gear: () => 1 }), 'spada', 4), con = seme => { const p = copia(base); assert.ok(R.compra(p, 'spada', seme)); return copia(p.substat); };
  for (const seme of [undefined, 0, 7, -5, 123456789]) assert.deepEqual(con(seme), con(seme), String(seme));
  assert.ok(new Set(Array.from({ length: 60 }, (_, i) => JSON.stringify(con(i * 97)))).size > 8, 'semi diversi danno upgrade diversi');
});
test('la riga è a caso tra le cinque, e i gradi escono con le stesse probabilità dei tiri', () => {
  const base = progressi('fucina'), posti = [0, 0, 0, 0, 0], gradi = SB.gradi.map(() => 0), quanti = 6000;
  for (let i = 0; i < quanti; i++) { const p = { ...base, substat: {} }, x = R.potenziaSubstat(p, 'spada', i * 7919), riga = R.substatDi(p, 'spada')[x.posto]; posti[x.posto]++; gradi[x.grado]++; assert.deepEqual([riga[0], riga.at(-1)], [x.stat, x.grado]); }
  for (const n of posti) assert.ok(Math.abs(n / quanti - 0.2) < 0.03, posti.join());
  gradi.forEach((n, i) => assert.ok(Math.abs(n / quanti - SB.gradi[i]) < 0.03, gradi.join()));
});
test('una riga già salita non si tira, le altre sì; e finché c\'è un tiro da tenere o lasciare il pezzo non sale e non si azzera', () => {
  const p = progressi('fucina', { gear: () => 4 }), id = 'spada'; p.rune = 50;
  assert.ok(R.compra(p, id, 3));
  const righe = R.substatDi(p, id), salita = righe.findIndex(r => r.length > 2), libera = R.vociSubstat().find(k => !righe.some(([x]) => x === k)), altra = (salita + 1) % 5;
  assert.equal(R.bloccoTiro(p, id, salita, libera), 'salita'); assert.equal(R.bloccoTiro(p, id, salita, righe[salita][0]), 'salita', 'nemmeno per un grado migliore');
  const com = copia(p); assert.equal(R.tiraSubstat(p, id, salita, libera, 1), null); assert.deepEqual(copia(p), com, 'e non costa niente');
  assert.equal(R.bloccoTiro(p, id, altra, libera), null);
  const q = copia(p); let seme = 0, x; do { x = copia(q); } while (R.tiraSubstat(x, id, altra, libera, seme++).voluta && seme < 500);
  assert.ok(x.tiro); const { oro } = x;
  assert.equal(R.compra(x, id), false); assert.equal(R.azzeraGear(x, id), false); assert.equal(R.bloccoAzzera(x, id), 'scelta'); assert.equal(R.compraMax(x, id), 0); assert.equal(R.finoGear(x, id), null); assert.equal(x.oro, oro);
  assert.ok(R.compra(x, 'corazza'), 'gli altri pezzi salgono');
  assert.ok(R.chiudiTiro(x, true)); assert.ok(R.compra(x, id));
  assert.ok(R.azzeraGear(p, id)); for (let i = 0; i < 5; i++) assert.equal(R.bloccoTiro(p, id, i, libera), null, 'azzerato torna libero');
});

// --- Azzerare ---
test('azzerare riporta al livello 1 con metà esatta dell\'oro speso nei livelli: restano substat, refine e il pezzo addosso', () => {
  for (const zona of [null, 'cripta', 'teatro', 'casa']) for (const id of ['spada', 'mantello', 'lamaSipario']) {
    const p = progressi(zona, { gear: () => 0 }); p.substat = {};
    if (D.gear[id].unico) p.gear[id] = 1; else R.compra(p, id);
    assert.equal(R.bloccoAzzera(p, id), 'primo'); assert.equal(R.azzeraGear(p, id), false); assert.equal(R.rimborsoGear(p, id), 0);
    p.substat[id] = { righe: R.vociSubstat().slice(3, 8).map((k, i) => [k, i % 3]), mancati: 2 }; p.refine[id] = 3; assert.ok(R.equipaggia(p, id));
    const righe = copia(p.substat[id].righe), prima = p.oro, spesi = { oro: 0 };
    while (R.prossimoLivello(p, id)) { spesi.oro += R.prossimoLivello(p, id).prezzo; assert.ok(R.compra(p, id)); }
    assert.equal(prima - p.oro, spesi.oro); assert.equal(p.spesa[id], spesi.oro);
    const torna = Math.floor(spesi.oro * CG.rimborso), alto = p.oro; assert.equal(R.rimborsoGear(p, id), torna);
    assert.ok(R.azzeraGear(p, id));
    assert.deepEqual([p.gear[id], p.oro - alto, p.spesa[id], p.refine[id], p.substat[id]], [1, torna, undefined, 3, { righe, mancati: 2 }], `${id} ${zona}`);
    assert.equal(p.equip[D.gear[id].per][D.gear[id].slot], id); assert.equal(R.azzeraGear(p, id), false, 'due volte no');
  }
  assert.equal(R.bloccoAzzera(R.nuoviProgressi(), 'spada'), 'primo', 'chi non ce l\'ha non azzera niente');
});
test('alzando, azzerando e finendo zone in mezzo non si guadagna mai oro', () => {
  let caso = 12345; const dado = n => { caso = Math.imul(caso ^ (caso >>> 15), 0x2C1B3C6D) + 0x9E3779B9 | 0; return (caso >>> 0) % n; };
  for (let giro = 0; giro < 60; giro++) {
    const p = progressi(null, { gear: () => 1 }), pezzi = ['spada', 'corazza', 'arco', 'zannaRe', 'lamaPozzo', 'lamaCrocevia']; p.gear.zannaRe = p.gear.lamaPozzo = 1; p.oro = 30000;
    let zona = 0, pagato = 0;
    for (let i = 0; i < 200; i++) {
      const id = pezzi[dado(pezzi.length)], prima = p.oro, spesi = p.spesa[id] || 0, azione = dado(12);
      if (azione === 0 && zona < ZONE.length) { p.completate[ZONE[zona++]] = 1; continue; }
      if (azione < 4) { if (R.azzeraGear(p, id)) { assert.equal(p.oro - prima, Math.floor(spesi / 2)); pagato -= p.oro - prima; } } else if (R.compra(p, id)) { assert.ok(p.oro < prima); pagato += prima - p.oro; }
      assert.ok(p.oro >= 0 && p.oro <= 30000 && 30000 - p.oro === pagato);
      const speso = Object.values(p.spesa).reduce((a, b) => a + b, 0); assert.ok(30000 - p.oro >= speso / 2, 'nemmeno azzerando tutto adesso');
      for (const [x, n] of Object.entries(p.spesa)) assert.ok(n <= spesa(DATI, x, p.gear[x]), 'mai più di quanto costano quei livelli');
    }
  }
});
test('compraMax è come prendere i livelli uno a uno, upgrade e spesa compresi, e finoGear lo dice prima senza toccare niente', () => {
  for (const id of ['spada', 'veste', 'lamaCrocevia', 'lamaVerdetto', 'torcia']) for (const oro of [0, 90, 700, 5000, 1e7]) {
    const p = progressi('giardino', { gilda: true, gear: () => 1 }); p.oro = oro; if (D.gear[id].unico) p.gear[id] = 1;
    const prima = copia(p), fino = R.finoGear(p, id); assert.deepEqual(copia(p), prima, 'guardare non cambia niente');
    const uno = copia(p); let quanti = 0; while (R.compra(uno, id)) quanti++;
    assert.equal(R.compraMax(p, id), quanti); assert.deepEqual(copia(p), copia(uno), `${id} con ${oro}`);
    if (quanti) assert.deepEqual([fino.quanti, fino.livello, fino.costo.oro], [quanti, p.gear[id], oro - p.oro]); else assert.equal(fino, null);
  }
});

// --- Refine ---
test('refine: otto, con i loro prezzi, da subito, e poi basta', () => {
  assert.equal(RF.prezzi.length, 8);
  const p = R.nuoviProgressi(); p.oro = 1e6;
  assert.equal(R.bloccoRefine(p, 'spada'), 'pezzo', 'va prima comprato'); assert.equal(R.compraRefine(p, 'spada'), false);
  R.compra(p, 'spada');
  RF.prezzi.forEach((prezzo, i) => {
    assert.deepEqual([R.refineDi(p, 'spada'), R.prossimoRefine(p, 'spada'), R.bloccoRefine(p, 'spada')], [i, { refine: i + 1, prezzo }, null]);
    const { oro } = p; p.oro = prezzo - 1; assert.equal(R.bloccoRefine(p, 'spada'), 'oro'); assert.equal(R.compraRefine(p, 'spada'), false); assert.equal(p.oro, prezzo - 1);
    p.oro = oro; assert.ok(R.compraRefine(p, 'spada')); assert.equal(oro - p.oro, prezzo);
  });
  assert.deepEqual([p.refine, R.prossimoRefine(p, 'spada'), R.bloccoRefine(p, 'spada'), R.compraRefine(p, 'spada'), p.gear.spada, p.spesa], [{ spada: 8 }, null, 'massimo', false, 1, {}]);
  p.gear.bastone = 1; assert.equal(R.bloccoRefine(p, 'bastone'), 'via', 'chi lo porta non c\'è ancora');
});
test('refine: la stat principale cresce dell\'1% l\'uno, quello che il pezzo fa in più del 5%, e i difetti non si muovono', () => {
  const vicino = (a, b, dove, scarto) => assert.ok(Math.abs(a - b) <= scarto + 1e-9, `${dove}: ${a} ${b}`); let difetti = 0, passive = 0, senza = 0;
  for (const id of PEZZI) for (const n of [1, 15, 28]) {
    const nudo = R.effettiGear(id, n); assert.deepEqual(R.effettiGear(id, n, 0), nudo);
    for (let r = 1; r <= 8; r++) {
      const con = R.effettiGear(id, n, r), piu = 1 + 0.05 * r; assert.deepEqual(Object.keys(con), Object.keys(nudo));
      for (const [k, v] of Object.entries(nudo)) {
        const dove = `${id} ${n} +${r} ${k}`;
        if (k.startsWith('resa')) assert.equal(con[k], Math.round(v * (1 + 0.01 * r) * 10) / 10, dove);
        else if (k === R.principale(id) || k === 'difesa') assert.equal(con[k], Math.round(v * (1 + 0.01 * r)), dove);
        else if (v < 0 || (k.startsWith('molt') && v < 1)) { assert.equal(con[k], v, dove); difetti++; }
        else if (k.startsWith('molt')) { vicino(con[k], 1 + (v - 1) * piu, dove, 0.001); passive++; }
        else { vicino(con[k], v * piu, dove, PER_LIVELLO.includes(k) ? 0.5 : k === 'intesaIniziale' ? 2 : 0.05); assert.ok(con[k] >= v, dove); passive++; }
      }
      if (Object.keys(nudo).length === 1) senza++;
    }
  }
  assert.ok(difetti && passive && senza, 'ce n\'è di tutti e tre i tipi');
});
test('refine: un pezzo senza passiva alza solo la sua stat, e nelle statistiche arriva', () => {
  const p = progressi('teatro'), prima = R.statistiche({ ...p, substat: null }, 'lui', 1); assert.deepEqual(Object.keys(R.effettiGear('spada', 25)), ['attacco']);
  p.refine.spada = 8; const dopo = R.statistiche({ ...p, substat: null }, 'lui', 1), piu = R.effettiGear('spada', 25, 8).attacco - R.effettiGear('spada', 25).attacco;
  assert.ok(piu > 0); assert.deepEqual({ ...dopo, attacco: 0 }, { ...prima, attacco: 0 }); assert.equal(dopo.attacco - prima.attacco, piu);
  p.refine = { arco: 8 }; assert.deepEqual(R.statistiche({ ...p, substat: null }, 'lui', 1), prima, 'conta solo addosso');
});
test('refine delle ulti: cresce quello che si mostra, e turni, colpi e punti restano interi', () => {
  const interi = ['turni', 'colpi', 'punti', 'attira', 'braci', 'cova', 'vigila', 'raffica', 'salve', 'tuoni', 'spore', 'impeto', 'difesa', 'crostaDura', 'granitoTutti', 'corrode', 'rigenera']; let visti = 0;
  for (const id of PEZZI.filter(id => D.gear[id].ulti || D.gear[id].inDue)) {
    const [a, b] = [R.effettiUlti(id), R.effettiUlti(id, 8)];
    assert.deepEqual(R.effettiUlti(id, 0), a);
    if (a.inDue) { assert.equal(b.inDue, Math.round(D.gear[id].inDue * 140), id); continue; }
    a.voci.forEach(([voce, n, dentro], i) => { const [, m] = b.voci[i], k = dentro ?? voce; if (interi.includes(k)) assert.equal(m, n, `${id} ${k}`); else if (RF.crescono.includes(k)) { assert.ok(m > n && Math.abs(m - n * 1.4) <= 1.2, `${id} ${k}: ${n} -> ${m}`); visti++; } });
  }
  assert.ok(visti > 30);
});
test('refine delle ulti in campo: la run tiene quelli con cui si è entrati, e la ulti ne tiene conto', () => {
  const p = tutteLeUlti(R, progressi('teatro')); p.oro = 1e8; assert.ok(R.compra(p, 'lamaCrocevia')); assert.ok(R.equipaggia(p, 'lamaCrocevia'));
  const { ulti, piu } = D.gear.lamaCrocevia, base = R.comeUlti({ nodi: [], eroi: [] }, ulti).molt, entra = () => R.iniziaRun(Object.assign(p, { nodi: [] }), 3, false, 'arena');
  const senza = entra(); for (let i = 0; i < 8; i++) assert.ok(R.compraRefine(p, 'lamaCrocevia')); const con = entra(), lui = s => R.unita(s, 'lui');
  assert.deepEqual([lui(senza).perUlti, lui(senza).refineUlti, lui(con).refineUlti], [['lamaCrocevia'], [0], [8]]);
  assert.ok(Math.abs(R.comeUlti(senza, ulti).molt - base - piu.molt) < 1e-6); assert.ok(Math.abs(R.comeUlti(con, ulti).molt - base - piu.molt * 1.4) < 1e-6);
  assert.deepEqual(leggi(p, con).run, copia(con), 'e si salva');
  for (const x of [[9], [-1], [0.5], ['1'], [], [0, 0], null, undefined]) { const s = copia(con); s.eroi[0].refineUlti = x; const letto = leggi(p, s); assert.ok(letto); assert.equal(letto.run, null, JSON.stringify(x)); }
});
test('refine di chi risparmia nelle ulti in due: paga di meno, ma paga', () => {
  const parte = D.gear.mantoComunione.inDue;
  for (const refine of [0, 1, 8]) {
    const p = Object.assign(tutteLeUlti(R, progressi('teatro')), { nodi: [] }); p.gear.mantoComunione = 1; assert.ok(R.equipaggia(p, 'mantoComunione')); if (refine) p.refine.mantoComunione = refine;
    const s = R.iniziaRun(p, 5, false, 'arena'), e = R.unita(s, 'chierica'); for (const x of s.eroi) x.energia = x.energiaMassima; for (const n of s.nemici) Object.assign(n, { pv: 1e9, pvMax: 1e9 });
    Object.assign(s, { fase: 'azione', attore: 'chierica', punti: 3 }); const prima = e.energia, costo = R.costoPropria(s, e);
    assert.equal(R.bloccoUlti(s, 'santuario'), null); assert.ok(R.lanciaUlti(s, 'santuario', R.bersagliValidi(s, 'santuario')[0]?.id));
    assert.equal(prima - e.energia, Math.round(costo * (1 - parte * (1 + 0.05 * refine))), `+${refine}`);
  }
});

// --- Casa ---
test('in Casa il gear è uguale per tutti: né livelli, né upgrade, né refine', () => {
  const a = progressi('pozzo'), b = copia(a);
  for (const p of [a, b]) for (const id of ['lamaCrocevia', 'mantoComunione']) { p.gear[id] = 1; R.equipaggia(p, id); }
  for (const id of Object.values(b.equip).flatMap(x => Object.values(x))) { if (!b.gear[id]) continue; b.refine[id] = 8; b.substat[id] = { righe: R.substatDi(b, id).map(([k]) => [k, 2, 2]), mancati: 0 }; b.gear[id] = Math.max(1, b.gear[id] - 3); }
  assert.notEqual(R.statistiche(a, 'lui').attacco, R.statistiche(b, 'lui').attacco, 'fuori contano');
  const q = R.allaPari(b, 'casa'); assert.deepEqual([q.refine, q.spesa, q.substat], [{}, {}, null]); assert.equal(q.gear.spada, 27, 'tutto quello che si apre prima di Casa');
  const [x, y] = [a, b].map(p => R.iniziaRun(p, 5, false, 'casa')); assert.deepEqual(copia(x.eroi), copia(y.eroi)); assert.ok(y.eroi.some(e => e.perUlti.length)); assert.ok(R.tutti(y).every(e => e.refineUlti.every(n => n === 0)));
  assert.deepEqual([b.refine.spada, b.gear.spada], [undefined, a.gear.spada], 'e i progressi restano com\'erano');
});

// --- Salvataggi ---
test('versione 61: andata e ritorno, con upgrade, refine, spesa e una run in corso', () => {
  const p = progressi('giardino', { gilda: true, gear: () => 1 }); p.rune = 9; p.gear.lamaVerdetto = 1;
  ['spada', 'arco', 'torcia', 'lamaVerdetto', 'mantello', 'lamaCrocevia'].forEach((id, i) => { if (!p.gear[id]) R.compra(p, id); alza(p, id, 5 + i * 4); for (let k = 0; k < i; k++) R.compraRefine(p, id); });
  assert.ok(R.azzeraGear(p, 'arco')); assert.ok(R.equipaggia(p, 'lamaCrocevia'));
  const giu = leggi(p); assert.deepEqual(giu, { progressi: copia(p), altro: {}, run: null }); assert.ok(!('convertito' in giu));
  for (const s of [R.iniziaRun(p, 4, false, 'arena'), R.iniziaSeconda(p, 4, 'arena'), R.iniziaRun(p, 4, false, 'giardino'), R.iniziaStampede(p, 4, R.squadreProposte(p))]) { assert.ok(s); const x = leggi(p, s); assert.deepEqual([x.progressi, x.run], [copia(p), copia(s)]); }
});
test('dalla versione 60: ogni pezzo arriva alla fine della sua tappa, con gli upgrade che gli spettano e l\'oro dei livelli', () => {
  for (const zona of [null, 'cripta', 'castello', 'teatro', 'casa']) {
    const p = progressi(zona, { gilda: zona === 'casa' }), v = primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}))); assert.equal(v.versione, 60);
    if (zona === 'casa') assert.equal(v.progressi.gear.spada, 10); assert.ok(!('refine' in v.progressi) && !('spesa' in v.progressi));
    const letto = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(letto.convertito); stessiProgressi(DATI, letto.progressi, p);
    assert.deepEqual(R.leggiSalvataggio(JSON.stringify(v)), letto, 'a leggerlo due volte è uguale'); assert.deepEqual(leggi(letto.progressi).progressi, letto.progressi, 'e si risalva');
  }
  // ogni pezzo, a ogni livello che aveva. prime dice già dove finisce: qui si guarda che valga quanto la riga di allora
  const p = progressi('casa', { gilda: true });
  for (let n = 1; n <= 10; n++) {
    const v = primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}))); for (const id of PEZZI) v.progressi.gear[id] = Math.min(n, D.gear[id].prime.length);
    const { progressi: q } = R.leggiSalvataggio(JSON.stringify(v)); for (const id of PEZZI) { const l = tappa(DATI, id, Math.min(n, D.gear[id].prime.length)); assert.equal(q.gear[id], l, id); assert.equal(R.upgradePresi(R.substatDi(q, id)), upgrade(l), id); assert.equal(q.spesa[id] || 0, speso(DATI, id, l), id); }
  }
  // un livello che non esisteva non si legge
  const v = primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}))); v.progressi.gear.spada = 11; assert.equal(R.leggiSalvataggio(JSON.stringify(v)), null);
});
test('dalla versione 60: gli upgrade non cadono sempre sulla stessa riga', () => {
  const p = progressi('casa', { gilda: true }), v = primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}))); for (const id of PEZZI) v.progressi.gear[id] = D.gear[id].prime.length;
  const { progressi: q } = R.leggiSalvataggio(JSON.stringify(v)), posti = [0, 0, 0, 0, 0]; for (const id of PEZZI) R.substatDi(q, id).forEach((r, i) => { posti[i] += r.length - 2; });
  const tutti = somma(posti); assert.equal(tutti, PEZZI.length * 5); for (const n of posti) assert.ok(Math.abs(n / tutti - 0.2) < 0.06, posti.join());
  assert.ok(new Set(PEZZI.map(id => R.substatDi(q, id).map(r => r.length).join())).size > 20, 'e i pezzi sono saliti in modi diversi');
});
test('dalla versione 60: le substat già tirate restano, e un tiro in sospeso resta solo se la sua riga non è salita', () => {
  let resta = 0, via = 0;
  for (const id of ['spada', 'arco', 'corazza', 'mantello', 'bastone', 'veste']) for (let posto = 0; posto < 5; posto++) {
    const p = progressi('cripta'), righe = R.vociSubstat().slice(2, 7).map((k, i) => [k, i % 3]), tiro = { id, posto, stat: R.vociSubstat()[9], grado: 1 }; p.substat[id] = { righe, mancati: 1 }; p.tiro = tiro;
    const { progressi: q } = R.leggiSalvataggio(JSON.stringify(primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}))))), sue = R.substatDi(q, id);
    const attese = scalaDi(id) === 'vita' ? righe.map(([k, g]) => [{ attacco: 'vita', attaccoFisso: 'vitaFissa' }[k] || k, g]) : righe;   // alla Sacerdotessa le righe d'attacco diventano di vita
    assert.deepEqual([righeNude(sue), q.substat[id].mancati, R.upgradePresi(sue)], [attese, 1, 1]);
    if (sue[posto].length > 2) { assert.equal(q.tiro, null); via++; } else { assert.deepEqual(q.tiro, tiro); resta++; }
  }
  assert.ok(resta && via);
});
test('dalla versione 60: una run a metà si riprende con i numeri che aveva, e si finisce', () => {
  const p = progressi('giardino', { gilda: true }); for (const id of ['lamaCrocevia', 'mantoComunione', 'maglioBonaccia']) { p.gear[id] = tappa(DATI, id, 1); assert.ok(R.equipaggia(p, id)); }
  const c = progressi('pozzo');
  for (const [nome, q, s] of [['torre', p, R.iniziaRun(p, 4, false, 'arena')], ['gilda', p, R.iniziaSeconda(p, 4, 'arena', seiGilda(DATI))], ['due squadre', p, R.iniziaRun(p, 4, false, 'giardino')], ['Stampede', p, R.iniziaStampede(p, 4, R.squadreProposte(p))], ['Casa', c, R.iniziaRun(c, 4, false, 'casa')]]) {
    assert.ok(s, nome);
    const avanti = s => {
      if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else if (s.fase === 'schieramento') (s.stampede ? R.entraOndata : R.entraMeta)(s);
      else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else if (s.fase === 'lato') R.scegliLato(s, 0); else if (s.fase === 'dimentica') R.dimentica(s, R.daDimenticare(s)[0], s.eroi.at(-1).id); else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else return false;
      return true;
    };
    for (let i = 0; i < 30; i++) avanti(s);
    assert.ok(R.inCorso(s), nome);
    const letto = R.leggiSalvataggio(JSON.stringify(primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(q, {}, s))))); assert.ok(letto?.run, nome);
    assert.deepEqual(copia(letto.run), copia(s), `${nome}: nessun numero cambia`);
    const { run } = letto; let i = 0; for (; i < 20000 && R.inCorso(run); i++) { for (const n of run.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: D.nemici[n.tipo].barre || 1 }); for (const e of run.eroi) if (e.pv > 0) e.pv = e.pvMax; assert.ok(avanti(run), `${nome}: ferma in ${run.fase}`); }
    assert.ok(!R.inCorso(run), nome); R.incassa(letto.progressi, run); assert.ok(leggi(letto.progressi), nome);
  }
});
test('salvataggi rovinati: quello che non può essere si rifiuta o si toglie, e il resto si legge', () => {
  const p = progressi('teatro', { gear: () => 1 }); alza(p, 'spada', 10); alza(p, 'arco', 5); R.compraRefine(p, 'spada');
  const rotto = f => { const v = JSON.parse(R.scriviSalvataggio(p, {})); f(v.progressi); return R.leggiSalvataggio(JSON.stringify(v)); };
  // substat con troppi upgrade, o gradi che non esistono: si torna a quelle di partenza
  const base = righeNude(R.substatDi({ ...p, substat: {} }, 'spada'));
  for (const f of [r => r[0].push(0), r => r[1].push(0, 1, 2), r => r.forEach(x => x.push(1)), r => { r[0] = [r[0][0]]; }, r => { r[0][1] = 3; }, r => { r[2] = [r[2][0], 0, 7]; }, r => { r[2] = [r[2][0], 0, null]; }, r => { r[0] = null; }, r => r.pop()]) {
    const x = rotto(v => f(v.substat.spada.righe)); assert.ok(x, String(f)); assert.deepEqual(R.substatDi(x.progressi, 'spada'), base, String(f)); assert.deepEqual(x.progressi.substat.arco, p.substat.arco); assert.ok(R.compra(x.progressi, 'spada'));
  }
  assert.equal(R.upgradePresi(rotto(v => { v.gear.spada = 5; }).progressi.substat.spada?.righe ?? []), 0, 'al livello 5 due upgrade sono troppi');
  // spesa enorme: al massimo quello che costano i suoi livelli, a prezzo pieno
  const ricca = rotto(v => { v.spesa = { spada: 9e15, arco: 10, corazza: 5000, mantello: 0 }; }).progressi; assert.deepEqual(['spada', 'arco', 'corazza', 'mantello'].map(id => ricca.spesa[id] || 0), [spesa(DATI, 'spada', 10), 10, 0, 0]);
  assert.deepEqual(rotto(v => { v.gear.cannone = 0; v.refine.cannone = 5; v.spesa.cannone = 50; }).progressi.refine, { spada: 1 }, 'un pezzo che non si ha non ha refine');
  for (const f of [v => { v.refine.spada = 9; }, v => { v.refine.spada = -1; }, v => { v.refine.spada = 1.5; }, v => { v.refine.spada = 'x'; }, v => { v.spesa.spada = -1; }, v => { v.spesa.spada = 1e300; }, v => { v.gear.spada = 29; }, v => { delete v.refine; }, v => { delete v.spesa; }]) assert.equal(rotto(f), null, String(f));
  for (const f of [v => { v.refine.boh = 3; v.spesa.boh = 3; v.substat.boh = { righe: [] }; }, v => { v.substat = {}; }]) assert.ok(rotto(f), String(f));
});
test('i DATI restano dati: letti da un JSON sono gli stessi', () => { assert.deepEqual(copia(DATI), DATI); });
