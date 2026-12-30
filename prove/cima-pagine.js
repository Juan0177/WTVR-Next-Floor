// Ciò che si legge e si tocca nella cima: chi paga, il pianerottolo, l'offerta della Torre, i finali, i titoli e il borgo dopo. node --test prove/cima-pagine.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata');
const D = R.dati, ids = Object.keys(DATI.regioni), lingue = Object.keys(TESTI), MISURE = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 747]], CIMA = lingua => TESTI[lingua].grafica.cima, FINALE = lingua => TESTI[lingua].grafica.finale;
const forma = v => (Array.isArray(v) ? v.map(forma) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])])) : typeof v), frasi = v => (typeof v === 'string' ? [v] : Object.values(v).flatMap(frasi));
// Un testo che comincia in una scheda ci resta dentro, e nessuno esce dalla pagina
const sta = (f, q) => q.x >= f.x && q.x + q.l <= f.x + f.largo && f.schede.every(r => !dentro({ ...q, l: 1 }, r) || dentro(q, r));
const PULITO = /[{}—–]|undefined|null|NaN/;

function progressi() {
  const p = R.nuoviProgressi();
  for (const id of ids.slice(0, ids.indexOf('cima'))) p.completate[id] = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute.slice(0, 4)) R.scegliRecluta(p, id);
  return p;
}
// Davanti alla Torre, alla barra voluta, quando si sceglie chi paga. Dalla seconda in poi qualcuno ha già pagato
function davanti(barra) {
  const s = R.iniziaRun(progressi(), 5, false, 'cima');
  for (let i = 0; i < 6000 && R.inCorso(s); i++) {
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    const capo = s.nemici.find(n => n.pv > 0), qui = s.piano === D.regioni.cima.piani.length;
    if (qui && s.fase === 'paga' && (capo.barra || 1) === barra) return s;
    if (!qui || (capo && (capo.barra || 1) < barra)) for (const n of s.nemici) n.pv = Math.min(n.pv, 5);
    if (s.fase === 'paga') R.scegliPaga(s, R.pagaAutomatica(s)); else if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'percorso') R.scegliStrada(s, 0); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
  assert.fail(`mai alla barra ${barra}: ${s.fase} piano ${s.piano}`);
}
const barre = [1, 2, 3].map(davanti);
function pagina(luogo, lingua, largo, alto, stato = null, cambia = () => {}) {
  const S = schermata(lingua, largo, alto, S => S[luogo](S.corpo, S.partita)), p = S.partita;
  if (stato) Object.assign(p, { stato: structuredClone(stato) }), p.vista = new Map([...p.stato.eroi, ...p.stato.nemici].map(u => [u.id, { ...u, regola: u.lato === 'nemici' ? R.regolaAttiva(p.stato, u) : null }]));
  p.progressi = progressi();
  cambia(S, p);
  S.luogo = luogo;
  S.rifai();
  return S;
}

test('testi: le stesse voci nelle due lingue, senza trattini lunghi', () => {
  for (const quale of ['cima', 'finale']) {
    assert.deepEqual(forma(TESTI.it.grafica[quale]), forma(TESTI.en.grafica[quale]), quale);
    for (const l of lingue) for (const f of frasi(TESTI[l].grafica[quale])) { assert.ok(f.trim(), `${l} ${quale}`); assert.doesNotMatch(f, /[—–]/); }
  }
  for (const l of lingue) for (const f of [...TESTI[l].grafica.scene.pianerottolo, ...TESTI[l].grafica.scene.torre, ...TESTI[l].grafica.introduzioni.cima]) assert.doesNotMatch(f, /[—–]/);
});
test('ogni battuta ha chi la dice', () => {
  for (const l of lingue) {
    const T = TESTI[l].grafica;
    for (const id of ['pianerottolo', 'torre']) assert.equal(T.scene[id].length, ASPETTO.borgo.scene[id].length, `${l} ${id}`);
    assert.equal(T.introduzioni.cima.length, ASPETTO.introduzioni.cima.voci.length, l);
    for (const [id, voci] of Object.entries(ASPETTO.finale.voci)) for (const f of id === 'pagoIo' ? Object.values(T.finale[id]) : [T.finale[id]]) assert.equal([f].flat().length, voci.length, `${l} ${id}`);
    assert.deepEqual(Object.keys(T.finale.pagoIo).sort(), ['lei', 'lui']);
  }
});
test('ogni finale di DATI ha nome, scelta, battute, quadro, icona, titoli, frasi e un segno nel borgo', () => {
  for (const id of DATI.finali) {
    const q = ASPETTO.finali[id];
    for (const f of [q].flatMap(q => (typeof q === 'string' ? [q] : [q.lui, q.lei]))) assert.ok(require('fs').existsSync(require('path').join(__dirname, '../grafica', f)), `${id}: ${f}`);
    assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.finale.icone[id]), id);
    assert.ok(ASPETTO.finale.voci[id].includes('narra'), `${id}: il quadro arriva quando non parla nessuno`);
    assert.ok(ASPETTO.finale.borgo[id], id);
    for (const l of lingue) { const T = FINALE(l); assert.ok(T.nomi[id] && T.scelte[id] && T.paganti[id] && T[id], `${l} ${id}`); for (const chi of ['capogilda', 'madre', 'lui', 'lei']) assert.ok(T.gente[chi][id].length, `${l} ${chi} ${id}`); assert.ok(T.cartelli[id].torre, id); }
  }
});

test('chi paga: tutto sta nella pagina, in ogni barra, lingua e misura', () => {
  for (const l of lingue) for (const [w, a] of MISURE) barre.forEach((s, i) => {
    const S = pagina('paga', l, w, a, s), f = S.corpo, { possono, quanti } = S.partita.stato.quote, dove = `${l} ${w}x${a} barra ${i + 1}`;
    assert.equal(f.tocchi.filter(t => !t.ferma).length, possono.length + 1, dove);
    assert.equal(quanti, i === 1 ? 2 : 1, dove);
    if (i === 2) assert.deepEqual([...possono].sort(), ['lei', 'lui'], dove);
    for (const id of possono) assert.ok(f.scritte.some(q => q.t === S.partita.nomeEroe(id)), `${dove}: ${id}`);
    for (const q of f.scritte) { assert.doesNotMatch(q.t, PULITO, `${dove}: ${q.t}`); assert.ok(sta(f, q), `${dove}: esce "${q.t}"`); }
    for (const q of f.scritte) for (const r of f.scritte) assert.ok(q === r || q.y !== r.y || q.x + q.l <= r.x || r.x + r.l <= q.x, `${dove}: "${q.t}" tocca "${r.t}"`);
  });
});
test('chi paga: turno, fuori turno e premio sono quelli delle regole', () => {
  for (const s of barre) {
    const S = pagina('paga', 'it', 640, 360, s), { stato } = S.partita, T = CIMA('it'), k = R.regolaPaga(stato), scritte = S.corpo.scritte.map(q => q.t);
    const attesi = stato.quote.possono.map(id => R.avanzoCon(stato, stato.quote.quanti > 1 ? [id, S.compagnoDi(stato, id)] : [id]));
    assert.equal(scritte.filter(t => t === T.turno).length, attesi.filter(n => !n).length);
    for (const n of new Set(attesi.filter(Boolean))) assert.equal(scritte.filter(t => t === T.fuori.replace('{percento}', Math.round(k.costa(n) * 100))).length, attesi.filter(x => x === n).length);
  }
});
test('uno: basta un tocco. Due: il primo si segna, di nuovo ci si ripensa, il secondo conferma', () => {
  const prese = [], prova = s => pagina('paga', 'en', 640, 360, s, (S, p) => { p.scegliePaga = ids => prese.push(ids); });
  prova(barre[0]).sceglieChiPaga('lei');
  assert.deepEqual(prese.splice(0), [['lei']]);
  const S = prova(barre[1]);
  S.sceglieChiPaga('lui');
  assert.equal(S.primoPaga, 'lui');
  S.sceglieChiPaga('lui');
  assert.equal(S.primoPaga, null);
  S.sceglieChiPaga('lui'); S.sceglieChiPaga('lei');
  assert.deepEqual(prese, [['lui', 'lei']]);
  assert.equal(S.primoPaga, null);
});
test('nel resto del round la pagina si legge soltanto', () => {
  const S = pagina('paga', 'it', 640, 360, barre[0], (S, p) => R.scegliPaga(p.stato, ['lei']));
  assert.equal(S.corpo.tocchi.filter(t => !t.ferma).length, 1);
  assert.ok(S.corpo.scritte.some(q => q.t === CIMA('it').leggi));
});

test('la scelta e i titoli: tutto sta nella pagina, e chi resta è chi si è scelto di essere', () => {
  for (const l of lingue) for (const [w, a] of MISURE) for (const guida of ['lui', 'lei']) {
    let dette = [];
    const S = pagina('finale', l, w, a, null, (S, p) => { Object.assign(p.progressi, { guida, finali: ['tetto'] }); p.rispondi = id => dette.push(id); }), f = S.corpo, dove = `${l} ${w}x${a} ${guida}`;
    for (const t of f.tocchi) t.azione();
    assert.deepEqual(dette, DATI.finali, dove);
    assert.equal(f.scritte.filter(q => q.t === FINALE(l).visto).length, 1, dove);
    assert.ok(f.scritte.some(q => q.t.includes(S.partita.nomeEroe(guida))), dove);
    for (const q of f.scritte) { assert.doesNotMatch(q.t, PULITO, dove); assert.ok(sta(f, q), `${dove}: esce "${q.t}"`); }
    for (const id of DATI.finali) {
      const T = pagina('titoli', l, w, a, null, (S, p) => { p.progressi.guida = guida; S.finaleVisto = id; }).cornice;
      for (const q of T.scritte) { assert.doesNotMatch(q.t, PULITO, dove); assert.ok(q.x >= 4 && q.x + q.l <= w - 4 && q.y >= 4 && q.y + 11 <= a - 4, `${dove} titoli ${id}: esce "${q.t}"`); }
      assert.equal(T.pulsanti.length, 1, dove);
    }
  }
});
test('rivederli: solo quelli già visti', () => {
  for (const l of lingue) for (const [w, a] of MISURE) {
    const riviste = [], S = pagina('finali', l, w, a, null, (S, p) => { p.progressi.finali = ['meta']; p.raccontaFinale = (...x) => riviste.push(x); });
    for (const t of S.corpo.tocchi) if (!t.ferma) t.azione();
    assert.deepEqual(riviste, [['meta', 'finali']], `${l} ${w}x${a}`);
    assert.ok(!S.corpo.scritte.some(q => [FINALE(l).nomi.pagoIo, FINALE(l).nomi.tetto].includes(q.t)), 'degli altri non si dice il nome');
  }
});

test('quando si racconta: il pianerottolo una volta sola, l\'offerta finché non si risponde, anche riaprendo il gioco', () => {
  const p = Object.assign(Object.create(Partita.prototype), { progressi: R.nuoviProgressi(), scene: [], stato: { regione: 'cima', piano: 4, fase: 'riposo' } }), fatte = [];
  Object.assign(p, { pianerottolo: () => fatte.push('pianerottolo'), offerta: () => fatte.push('offerta') });
  assert.equal(p.daRaccontare('riposo'), true);
  p.scene.push('pianerottolo');
  assert.equal(p.daRaccontare('riposo'), false);
  Object.assign(p, { scene: [], stato: { regione: 'casa', piano: 4, fase: 'riposo' } });
  assert.equal(p.daRaccontare('riposo'), false);
  p.stato = null;
  assert.equal(p.daRaccontare('villaggio'), false);
  p.progressi.completate.cima = p.progressi.vinti.torre = 1;
  p.progressi.finaleAperto = true;
  p.progressi = R.leggiSalvataggio(R.scriviSalvataggio(p.progressi)).progressi;
  assert.equal(p.daRaccontare('villaggio'), true);
  assert.equal(p.daRaccontare('titolo'), false);
  assert.ok(R.scegliFinale(p.progressi, 'meta'));
  assert.equal(p.daRaccontare('villaggio'), false);
  assert.deepEqual(fatte, ['pianerottolo', 'offerta']);
});
