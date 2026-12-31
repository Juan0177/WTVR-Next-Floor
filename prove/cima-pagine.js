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
  for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id);   // quassù si sale in quattro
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
    for (const n of new Set(attesi.filter(Boolean))) assert.equal(scritte.filter(t => t === T.fuori.replace('{percento}', S.partita.cifra(Math.round(k.costa(n) * 1000) / 10))).length, attesi.filter(x => x === n).length);
  }
});
test('chi paga: in quattro le carte stanno due per riga; anche in sei tutto resta nella pagina', () => {
  const inSei = structuredClone(barre[0]);
  assert.equal(inSei.eroi.length, 4, 'quassù si sale in quattro');
  for (const id of Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo && !inSei.eroi.some(e => e.id === id)).slice(0, 2)) { inSei.eroi.push({ ...structuredClone(inSei.eroi[2]), id, tipo: id }); inSei.quote.possono.push(id); inSei.quote.conti[id] = 0; }
  for (const l of lingue) for (const [w, a] of MISURE) for (const [s, righe] of [[barre[0], 2], [inSei, 2]]) {
    const S = pagina('paga', l, w, a, s), f = S.corpo, carte = f.tocchi.filter(t => !t.ferma), quante = s.quote.possono.length, dove = `${l} ${w}x${a} in ${quante}`;
    assert.equal(carte.length, quante + 1, dove);
    if (w > a) assert.equal(new Set(carte.slice(0, quante).map(t => t.y)).size, righe, dove);
    for (const id of s.quote.possono) assert.ok(f.scritte.some(q => q.t === S.partita.nomeEroe(id)), `${dove}: ${id}`);
    for (const q of f.scritte) { assert.doesNotMatch(q.t, PULITO, dove); assert.ok(sta(f, q), `${dove}: esce "${q.t}"`); }
    for (const q of f.scritte) for (const r of f.scritte) assert.ok(q === r || q.y !== r.y || q.x + q.l <= r.x || r.x + r.l <= q.x, `${dove}: "${q.t}" tocca "${r.t}"`);
  }
});
test('chi paga: colpi, danno e "può cadere" sono quelli di tutto il round, con le mosse che arrivano', () => {
  let letti = 0;
  for (const l of lingue) for (const s of barre) for (const guardia of [0, 2]) {
    const S = pagina('paga', l, 1440, 760, s, (S, p) => { p.stato.eroi.find(e => e.id === 'lui').guardia = guardia; }), { stato } = S.partita, T = CIMA(l), { possono, quanti } = stato.quote, scritte = S.corpo.scritte.map(q => q.t), tutto = scritte.join(' ');
    const conti = possono.map(id => { const ids = quanti > 1 ? [id, S.compagnoDi(stato, id)] : [id], c = R.contoPaga(stato, ids); return { suo: c[id], copre: id === 'lei' && S.chiCopre(stato, c, ids) }; });
    for (const { suo } of conti) if (suo) { assert.ok(scritte.includes(S.colpiDi(suo)), `${S.colpiDi(suo)}: ${scritte}`); if (suo.colpi > 1) letti++; }
    assert.equal(scritte.filter(t => t === T.cade).length, conti.filter(c => c.suo?.cade).length);
    assert.equal(scritte.filter(t => t === T.niente).length, conti.filter(c => !c.suo && !c.copre).length);
    if (!guardia) assert.ok(conti.every(c => !c.copre), 'senza guardia John non copre nessuno');
    else if (quanti === 1) assert.ok(conti[possono.indexOf('lei')].copre, 'in guardia i colpi di Jane li prende John');
    for (const a of Object.values(R.azioniRound(stato)).flat()) assert.ok(tutto.includes(S.partita.nomeAzione(a.id)), a.id);
  }
  assert.ok(letti, 'almeno uno prende più di un colpo');
});
test('nessuno passa per illeso se viene colpito solo dopo la prima mossa', () => {
  const S = pagina('paga', 'it', 851, 424, barre[0]), { stato } = S.partita, contoPaga = R.contoPaga;
  const unico = stato.quote.possono[1], vero = contoPaga(stato, [unico])[unico];
  R.contoPaga = (s, ids) => (ids[0] === unico ? { [unico]: { ...vero, colpi: 2, danno: 16558, assorbito: 300, cade: true } } : {});
  try { S.rifai(); } finally { R.contoPaga = contoPaga; }
  const scritte = S.corpo.scritte.map(q => q.t);
  for (const t of ['2 colpi, 16.558', CIMA('it').cade, CIMA('it').scudo.replace('{danno}', '300')]) assert.ok(scritte.join(' ').includes(t), `${t}: ${scritte}`);
  assert.equal(scritte.filter(t => t === CIMA('it').niente).length, stato.quote.possono.length - 1);
});
test('prima di scegliere si può guardare il campo: ci sono le intenzioni e i turni, e la targa della regola tiene il suo conto', async () => {
  const stato = structuredClone(barre[0]), n = stato.nemici[0], p = Object.assign(Object.create(Partita.prototype), { stato, vista: new Map(), pannello: { disegna() {} }, attore: () => null, scaldano() {}, progressi: progressi(), giro: 0 });
  p.allinea();
  assert.deepEqual(Object.keys(p.previsioni), stato.nemici.filter(n => n.pv > 0).map(n => n.id));
  assert.ok(p.turni.length > 1);
  stato.quote.errori = 3;
  R.scegliPaga(stato, [stato.quote.possono.find(id => !R.avanzoDi(stato, id))]);
  p.allinea();
  const prima = p.vista.get(n.id).regola.errori, viste = [], { Effetti } = global;
  Object.assign(p, { stanza: { regia: { resta() {} }, rientrano() {} }, ev_x: () => viste.push(p.vista.get(n.id).regola.errori) });
  global.Effetti = { evento() {}, fai() {} };
  try { await p.mostra([{ tipo: 'x', id: n.id }]); } finally { global.Effetti = Effetti; }
  assert.deepEqual(viste, [prima]);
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

// --- Chi il Portinaio ha tenuto da parte --------------------------------
const TENUTI = ASPETTO.finale.trattenuto, SCENE = ['portinaio', 'pianerottolo', 'pagoIo', 'meta'], BASE = { portinaio: [], pianerottolo: ASPETTO.borgo.scene.pianerottolo, pagoIo: ASPETTO.finale.voci.pagoIo, meta: ASPETTO.finale.voci.meta };
// La sezione può non esserci ancora: qui si finge che ci sia, o che manchi
function conSezione(c, fai) {
  const { [TENUTI.regione]: vera, ...altre } = D.regioni, prima = D.regioni;
  D.regioni = c ? { ...prima, [TENUTI.regione]: vera || {} } : altre;
  try { return fai(); } finally { D.regioni = prima; }
}
const partita = (guida, volte, altro = {}) => { const p = Object.assign(Object.create(Partita.prototype), { progressi: progressi(), scene: [], lingua: 'it' }, altro); Object.assign(p.progressi, { guida }); if (volte === null) delete p.progressi.completate[TENUTI.regione]; else p.progressi.completate[TENUTI.regione] = volte; return p; };
test('chi era stato preso: l\'id della sezione sta in un posto solo', () => {   // gli stendardi sulla torre hanno la loro zona, come tutti
  const fs = require('fs'), dove = require('path').join(__dirname, '../grafica');
  const righe = fs.readdirSync(dove).filter(f => f.endsWith('.js')).flatMap(f => fs.readFileSync(`${dove}/${f}`, 'utf8').split('\n').filter(r => r.includes(`regione: '${TENUTI.regione}'`) && !r.includes('capo:')));   // gli stendardi del borgo hanno la loro riga per ogni zona
  assert.equal(righe.length, 1);
});
test('chi era stato preso: senza quella sezione, o se non è finita, la cima è quella di sempre', () => {
  for (const guida of ['lui', 'lei']) for (const [c, volte] of [[false, null], [false, 1], [true, null], [true, 0]]) conSezione(c, () => {
    const p = partita(guida, volte, { stato: { regione: 'cima', piano: 3, nemici: [{ id: 'n1', tipo: 'portinaio' }], eroi: [{ id: 'lui' }, { id: 'lei' }] } });
    assert.equal(p.trattenuto(), null);
    assert.equal(p.daRaccontare('portinaio'), false);
    for (const id of SCENE) assert.deepEqual(p.conTrattenuto(id, BASE[id]), BASE[id]);
  });
});
test('chi era stato preso: è chi non è la guida, e ogni battuta in più ha chi la dice, nelle due lingue', () => conSezione(true, () => {
  for (const l of lingue) assert.deepEqual(Object.keys(FINALE(l).trattenuto).sort(), [...SCENE].sort(), l);
  for (const [guida, preso] of [['lui', 'lei'], ['lei', 'lui']]) {
    const p = partita(guida, 1);
    assert.equal(p.trattenuto(), preso);
    for (const id of SCENE) {
      const voci = p.conTrattenuto(id, BASE[id]), altre = voci.filter(Array.isArray), { dopo } = TENUTI[id];
      assert.deepEqual(voci.filter(v => !Array.isArray(v)), BASE[id], 'le altre restano tutte, nello stesso ordine');
      assert.equal(voci.findIndex(Array.isArray), dopo);
      assert.ok(altre.some(([v]) => v === preso), `${id}: parla anche chi era stato preso`);
      for (const l of lingue) {
        assert.equal(FINALE(l).trattenuto[id][preso].length, altre.length, `${l} ${id} ${preso}`);
        for (const [, chiave] of altre) { const f = chiave.split('.').reduce((t, k) => t?.[k], TESTI[l]); assert.equal(typeof f, 'string', chiave); assert.ok(f.length < 130, f); }
      }
    }
    const pago = p.conTrattenuto('pagoIo', BASE.pagoIo).filter(Array.isArray).map(([v]) => v);
    assert.deepEqual(pago, [preso, guida], 'chi resta risponde per ultimo');
  }
  const it = FINALE('it').trattenuto;
  assert.match(it.portinaio.lui[4], /preso\. Ti ho tenuto/); assert.match(it.portinaio.lei[4], /presa\. Ti ho tenuta/);
  assert.match(it.pianerottolo.lui.at(-1), /arrivata/); assert.match(it.pianerottolo.lei.at(-1), /arrivato/);
}));
test('il Portinaio lo riconosce una volta sola, solo in cima e solo se ci sono tutti e due', () => conSezione(true, () => {
  const fatte = [], stato = { regione: 'cima', piano: 3, nemici: [{ id: 'n1', tipo: 'portinaio' }], eroi: [{ id: 'lui' }, { id: 'lei' }] }, p = partita('lui', 1, { stato, alPortinaio: () => fatte.push(1) });
  assert.equal(p.daRaccontare('portinaio'), true);
  for (const cambia of [{ regione: 'casa' }, { tomba: 'portinaio' }, { nemici: [{ id: 'n1', tipo: 'cappotto' }] }, { eroi: [{ id: 'lui' }] }]) { p.stato = { ...stato, ...cambia }; assert.equal(p.daRaccontare('portinaio'), false, JSON.stringify(cambia)); }
  Object.assign(p, { stato, scene: ['portinaio'] });
  assert.equal(p.daRaccontare('portinaio'), false);
  assert.ok(ASPETTO.borgo.segnate.includes('portinaio'), 'resta segnata anche nel salvataggio');
  assert.equal(fatte.length, 1);
}));
