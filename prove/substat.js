// Le substat del gear, i tiri con le rune e la Vena che le dà. I numeri si leggono dai DATI. node --test prove/substat.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')(), { gildaCresciuta } = require('./carica'), R = creaRegole(DATI), D = R.dati, SB = DATI.substat, V = DATI.vena;
const { primaDeiLivelli, stessiProgressi } = require('./gear-vecchio');
const TUTTI = Object.keys(D.personaggi), PEZZI = Object.keys(D.gear), ZONE = Object.keys(DATI.regioni), SEI = R.primiGilda.concat(DATI.gilda.quest.chi), COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'];
const ALTO = SB.gradi.length - 1, copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, dove, scarto = 1e-9) => assert.ok(Math.abs(a - b) <= scarto, `${dove}: ${a} ${b}`);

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
const libere = (p, id) => R.vociSubstat(D.gear[id].per).filter(k => !R.substatDi(p, id).some(([x]) => x === k));
// Mette sul pezzo proprio queste righe
const metti = (p, id, righe) => { p.substat[id] = { righe, mancati: 0 }; };
// Un tiro che va com'è: cerca il seme
function tira(p, id, posto, stat, voluta) {
  for (let seme = 0; seme < 500; seme++) { const x = copia(p), esce = R.tiraSubstat(x, id, posto, stat, seme); if (esce.voluta === voluta) { Object.assign(p, x); return esce; } }
  assert.fail(`non esce mai ${voluta ? '' : 'altro che '}${stat}`);
}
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

// --- Quelle di partenza ---
test('ogni pezzo di gear ha cinque substat di partenza: diverse, tutte basse e adatte a chi lo porta', () => {
  const p = progressi();
  for (const id of PEZZI) {
    const { per } = D.gear[id], righe = R.substatDi({ ...p, gear: { [id]: 1 } }, id);
    assert.equal(righe.length, 5, id);
    assert.equal(new Set(righe.map(([k]) => k)).size, 5, id);
    for (const [stat, grado] of righe) { assert.equal(grado, 0, id); assert.ok(R.vociSubstat(per).includes(stat), `${id} ${stat}`); }
    assert.deepEqual(R.substatDi({ ...p, gear: { [id]: 0 } }, id), [], `${id} non è suo`);
  }
});
test('basso, medio e alto crescono, e tutti possono avere ogni stat', () => {
  for (const [stat, valori] of Object.entries(SB.voci)) {
    assert.equal(valori.length, SB.gradi.length);
    valori.forEach((v, i) => { assert.ok(v > (valori[i - 1] ?? 0), stat); assert.equal(R.valoreSubstat(stat, i), v); });
  }
  vicino(SB.gradi.reduce((a, b) => a + b), 1, 'gradi');
  for (const id of TUTTI) for (const stat of Object.keys(SB.voci)) assert.ok(R.vociSubstat(id).includes(stat), id + stat);
  for (const stat of SB.fisse) assert.ok(R.substatFissa(stat)); assert.equal(Object.keys(SB.voci).length, 16);
});
test('un pezzo le ha appena lo si compra o lo si trova, e potenziandolo tiene quelle tirate, con un upgrade al livello 5', () => {
  const p = progressi('fucina'), id = PEZZI.find(x => D.gear[x].per === 'lui' && !D.gear[x].unico && !p.gear[x] && R.prossimoLivello(p, x));
  p.oro = 1e8; p.essenza = 1e8;
  assert.equal(R.bloccoTiro(p, id, 0, 'critico'), 'pezzo');
  R.compra(p, id);
  assert.equal(p.gear[id], 1); assert.equal(R.substatDi(p, id).length, 5);
  const spada = 'spada'; p.gear[spada] = 1;
  tira(p, spada, 0, libere(p, spada)[0], true);
  const righe = copia(R.substatDi(p, spada));
  R.compra(p, spada);
  assert.equal(p.gear[spada], 2); assert.deepEqual(R.substatDi(p, spada), righe);
  while (p.gear[spada] < 5) assert.ok(R.compra(p, spada));
  assert.deepEqual(R.substatDi(p, spada).map(([stat, grado]) => [stat, grado]), righe); assert.equal(R.upgradePresi(R.substatDi(p, spada)), 1);
});

// --- I tiri ---
test('si tira solo finita la zona giusta, su un pezzo proprio, con una runa e su una stat che ci può stare', () => {
  const prima = progressi(ZONE[ZONE.indexOf(DATI.bottega.sezioni.substat) - 1]), p = progressi(DATI.bottega.sezioni.substat), id = 'spada', [nuova] = libere(p, id), no = (p, atteso, ...altro) => {
    const com = copia(p);
    assert.equal(R.bloccoTiro(p, id, ...altro), atteso); assert.equal(R.tiraSubstat(p, id, ...altro, 1), null); assert.deepEqual(copia(p), com, 'non costa niente');
  };
  assert.equal(R.substatAperte(prima), false); assert.equal(R.substatAperte(p), true);
  no(prima, 'chiusa', 0, nuova);
  assert.equal(R.iniziaVena(prima, 1), null);
  no(p, 'chiusa', 0, 'boh'); no(p, 'pezzo', 5, nuova);
  no({ ...p, gear: { ...p.gear, [id]: 0 } }, 'pezzo', 0, nuova);
  no({ ...p, rune: 0 }, 'rune', 0, nuova);
  no(p, 'doppia', 0, R.substatDi(p, id)[1][0]);
  const [stat] = R.substatDi(p, id)[0];
  metti(p, id, R.substatDi(p, id).map(([k], i) => [k, i ? 0 : ALTO]));
  no(p, 'alta', 0, stat);
  assert.equal(R.bloccoTiro(p, id, 0, nuova), null, 'ma la si può cambiare');
});
test('il tiro: una runa l\'uno, la voluta va subito sul pezzo, un\'altra aspetta che si scelga', () => {
  const visti = { voluta: 0, tutti: 0, gradi: SB.gradi.map(() => 0) }, id = 'spada', base = progressi(), stat = libere(base, id)[0], prima = R.substatDi(base, id);
  assert.equal(R.tiroSicuro(base, id, 1, stat), SB.garanzia <= 1);
  for (let seme = 0; seme < 4000; seme++) {
    const p = copia(base), esce = R.tiraSubstat(p, id, 1, stat, seme * 7919);
    assert.equal(p.rune, base.rune - 1);
    visti.tutti++; visti.voluta += esce.voluta; visti.gradi[esce.grado]++;
    if (esce.voluta) { assert.equal(p.tiro, null); assert.deepEqual(p.substat[id], { righe: prima.with(1, [stat, esce.grado]), mancati: 0 }); continue; }
    assert.ok(R.vociSubstat('lui').includes(esce.stat) && esce.stat !== stat && !prima.some(([k]) => k === esce.stat), esce.stat);
    assert.deepEqual([p.substat[id].righe, p.substat[id].mancati, p.tiro], [prima, 1, { id, posto: 1, stat: esce.stat, grado: esce.grado }]);
    assert.equal(R.bloccoTiro(p, id, 0, stat), 'scelta'); assert.equal(R.bloccoTiro(p, 'corazza', 0, 'critico'), 'scelta', 'neanche su un altro pezzo');
  }
  vicino(visti.voluta / visti.tutti, SB.probabilita, 'quanto spesso esce la voluta', 0.03);
  visti.gradi.forEach((n, i) => vicino(n / visti.tutti, SB.gradi[i], 'grado ' + i, 0.03));
});
test('la garanzia: entro quei tiri sullo stesso pezzo la voluta esce, e mai con un tiro peggiore del garantito', () => {
  const id = 'spada';
  let sicuri = 0;
  for (let seme = 0; seme < 600; seme++) {
    const p = progressi('fucina'), stat = libere(p, id)[0];
    for (let n = 1; ; n++) {
      assert.ok(n <= SB.garanzia, 'oltre la garanzia');
      const sicuro = R.tiroSicuro(p, id, 0, stat), esce = R.tiraSubstat(p, id, 0, stat, seme * 31 + n);
      assert.equal(sicuro, n === SB.garanzia); assert.equal(esce.sicuro, sicuro);
      if (sicuro) { sicuri++; assert.ok(esce.voluta && esce.grado >= SB.garantito); }
      if (esce.voluta) break;
      assert.ok(R.chiudiTiro(p, false));
    }
    assert.equal(p.substat[id].mancati, 0, 'si ricomincia a contare');
  }
  assert.ok(sicuri > 0);
});
test('la garanzia è di ogni pezzo: i tiri mancati su uno non contano per un altro', () => {
  const p = progressi(), stat = libere(p, 'spada')[0];
  for (let i = 1; i < SB.garanzia; i++) { tira(p, 'spada', 0, stat, false); R.chiudiTiro(p, false); }
  assert.ok(R.tiroSicuro(p, 'spada', 0, stat)); assert.equal(R.tiroSicuro(p, 'arco', 0, libere(p, 'arco')[0]), false);
});
test('ritirando la stat che la riga ha già si sale ogni volta, fino al massimo', () => {
  for (let seme = 0; seme < 300; seme++) {
    const p = progressi(), id = 'corazza', [stat] = R.substatDi(p, id)[2];
    p.substat[id] = { righe: copia(R.substatDi(p, id)), mancati: 1 };
    for (let grado = 0, n = 0; grado < ALTO; n++) {
      assert.ok(R.tiroSicuro(p, id, 2, stat));
      const esce = R.tiraSubstat(p, id, 2, stat, seme * 13 + n);
      assert.ok(esce.voluta && esce.grado > grado); grado = esce.grado;
      assert.deepEqual(R.substatDi(p, id)[2], [stat, grado]); assert.equal(p.substat[id].mancati, 1, 'la garanzia non si consuma');
    }
    assert.equal(R.bloccoTiro(p, id, 2, stat), 'alta');
  }
});
test('un tiro andato altrove si tiene o si lascia, una volta sola', () => {
  for (const tiene of [true, false]) {
    const p = progressi(), id = 'spada', prima = copia(R.substatDi(p, id)), stat = libere(p, id)[0], esce = tira(p, id, 2, stat, false), rune = p.rune;
    assert.ok(R.chiudiTiro(p, tiene));
    assert.deepEqual(R.substatDi(p, id), tiene ? prima.with(2, [esce.stat, esce.grado]) : prima);
    assert.deepEqual([p.tiro, p.rune, p.substat[id].mancati], [null, rune, 1]);
    assert.equal(R.chiudiTiro(p, true), false); assert.equal(R.bloccoTiro(p, id, 2, stat), null);
  }
});
test('a caso per mille tiri, su ogni pezzo, non escono mai doppie né stat di altri', () => {
  const p = progressi('giardino', { gilda: true });   // da qui ci sono anche i quattro che arrivano dopo
  for (const id of PEZZI) p.gear[id] ||= 1;
  p.rune = 1e6;
  PEZZI.forEach((id, k) => {
    for (let n = 0; n < 30; n++) {
      const posto = n % 3, voci = R.vociSubstat(D.gear[id].per), stat = voci[(n * 5 + k) % voci.length];
      if (R.bloccoTiro(p, id, posto, stat)) continue;
      const esce = R.tiraSubstat(p, id, posto, stat, k * 1000 + n);
      if (!esce.voluta) R.chiudiTiro(p, n % 2 === 0);
      const righe = R.substatDi(p, id);
      assert.equal(new Set(righe.map(([x]) => x)).size, 5, id);
      assert.ok(righe.every(([x, grado]) => voci.includes(x) && grado >= 0 && grado <= ALTO), id);
    }
  });
  assert.deepEqual(leggi(p).progressi.substat, p.substat);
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
  assert.deepEqual(R.sommaSubstat(R.allaPari(p, 'casa'), 'lui'), Object.fromEntries(Object.keys(SB.voci).map(k => [k, 0])));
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
  for (const fino of ZONE.slice(ZONE.indexOf(DATI.bottega.sezioni.substat))) {
    const p = progressi(fino), zone = R.zoneVena(p), uscite = new Set(Array.from({ length: 80 }, (_, x) => R.iniziaVena(p, x).regione));
    assert.deepEqual(zone, daVena(p).slice(-V.zone), fino); assert.ok(zone.every(id => DATI.adatta.zone[id]), fino); assert.deepEqual([...uscite].sort(), [...zone].sort(), fino);
  }
});
test('si gioca dall\'inizio alla fine in ogni zona con l\'Auto: chi la vince ha le rune, chi la perde niente, e il resto non si muove', () => {
  for (const regione of daVena(progressi('tribunale')).filter(id => ZONE.indexOf(id) <= ZONE.indexOf('tribunale'))) {
    const p = progressi(ZONE.indexOf(regione) < ZONE.indexOf(DATI.bottega.sezioni.substat) ? DATI.bottega.sezioni.substat : regione); let vinte = 0;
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
    const p = progressi(ZONE.indexOf(regione) < ZONE.indexOf(DATI.bottega.sezioni.substat) ? DATI.bottega.sezioni.substat : regione), s = R.iniziaVena(p, seme(p, regione)), visti = new Set(); let i = 0;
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
test('substat, rune e tiro in sospeso si salvano e si ritrovano', () => {
  const p = progressi(), id = 'spada', stat = libere(p, id)[0];
  tira(p, 'corazza', 0, 'critico', true); tira(p, id, 1, stat, false);
  const q = leggi(p).progressi;
  assert.deepEqual([q.substat, q.tiro, q.rune], [p.substat, p.tiro, p.rune]);
  assert.ok(R.chiudiTiro(q, true)); assert.deepEqual(q.substat[id].righe[1], [p.tiro.stat, p.tiro.grado]);
});
test('un salvataggio rovinato nelle substat le perde, ma il resto no', () => {
  const p = progressi(), id = 'spada', base = R.substatDi(p, id), resto = [['ricarica', 0], ['difesa', 0], ['cure', 0]], buone = { righe: [['critico', 1], ['vita', 2], ...resto], mancati: 1 };
  assert.ok(SB.garanzia > 1);
  const letto = (substat, tiro = null) => { const x = JSON.parse(R.scriviSalvataggio(p)); Object.assign(x.progressi, { substat, tiro }); const q = R.leggiSalvataggio(JSON.stringify(x))?.progressi; assert.ok(q, JSON.stringify([substat, tiro])); assert.equal(q.oro, p.oro); return q; };
  assert.deepEqual(letto({ [id]: buone }).substat, { [id]: buone });
  for (const righe of [null, 'x', [], buone.righe.slice(1), [...buone.righe, ['velocita', 0]], [['critico', 0], ['critico', 1], ...resto], [['boh', 0], ['vita', 0], ...resto], [['critico', ALTO + 1], ['vita', 0], ...resto], [['critico', 0.5], ['vita', 0], ...resto], [['toString', 0], ['vita', 0], ['ricarica', 0]], [null, null, null]])
    assert.deepEqual(R.substatDi(letto({ [id]: { ...buone, righe } }), id), base, JSON.stringify(righe));
  for (const niente of [null, undefined, [], { [id]: null }, { boh: buone }, { constructor: buone }]) assert.deepEqual(letto(niente).substat, {});
  assert.deepEqual(letto({ zannaRe: buone }).substat, {}, 'un pezzo che non ha');
  for (const mancati of [-1, 1.5, 'x', null]) assert.equal(letto({ [id]: { ...buone, mancati } }).substat[id].mancati, 0);
  assert.equal(letto({ [id]: { ...buone, mancati: 99 } }).substat[id].mancati, SB.garanzia - 1);
  const tiro = { id, posto: 0, stat: 'velocita', grado: 1 };
  assert.deepEqual(letto({ [id]: buone }, tiro).tiro, tiro);
  for (const cambia of [{ id: 'arco' }, { id: 'boh' }, { id: 'constructor' }, { id: null }, { posto: 5 }, { posto: 'length' }, { posto: -1 }, { stat: 'cure' }, { stat: 'vita' }, { stat: 'boh' }, { grado: ALTO + 1 }, { grado: null }]) assert.equal(letto({ [id]: buone }, { ...tiro, ...cambia }).tiro, null, JSON.stringify(cambia));
  for (const rune of [-1, 1.5, 'x', null]) { const x = JSON.parse(R.scriviSalvataggio(p)); x.progressi.rune = rune; assert.equal(R.leggiSalvataggio(JSON.stringify(x)), null); }
});
// Com'era scritta la 54: senza niente di quello che la 54 aggiunge
const della54 = (p, s = null) => JSON.stringify({ ...primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p, {}, s), (k, v) => (['ricarica', 'avanzo', 'vena', 'rune', 'substat', 'tiro'].includes(k) ? undefined : v))), versione: 54 });
test('versione 54: i progressi si leggono, senza rune e con le substat di partenza più gli upgrade che spettano al gear', () => {
  for (const fino of ZONE) {
    const p = progressi(fino), letto = R.leggiSalvataggio(della54(p));
    assert.ok(letto.convertito); stessiProgressi(DATI, letto.progressi, { ...p, rune: 0, substat: {}, tiro: null });
    assert.equal(R.substatDi(letto.progressi, 'spada').length, 5);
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
