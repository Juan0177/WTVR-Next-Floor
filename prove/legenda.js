// Le icone degli stati e la loro legenda: ogni stato ha icona e spiegazione, e tutto sta nel suo riquadro: node --test prove/legenda.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const ASPETTO = require('../grafica/aspetto.js'), R = creaRegole(DATI), avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), memoria = new Map();
const localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) };
const { Stati, Legenda, Glossario } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'PIANI', 'Effetti', 'localStorage', 'Qte',
  ['mattoni.js', 'glossario.js', 'stati.js', 'legenda.js'].map(leggi).join('\n') + '; return { Stati, Legenda, Glossario };')(ASPETTO, DATI, DATI, R, TESTI, {}, { tocco: f => f() }, localStorage, { attesa: p => p.ulti || null });
const NOMI = { lui: 'Bartolomeo', lei: 'Maddalenaa', chierica: 'Maddalenaa', gladiatrice: 'Maddalenaa', assassino: 'Bartolomeo' }, eroi = Object.keys(DATI.personaggi), nemici = Object.keys(DATI.nemici);
const progressi = R.nuoviProgressi(), stato = R.iniziaRun(progressi, 1, false);
const tutti = Object.entries(ASPETTO.stati).flatMap(([gruppo, voci]) => Object.keys(voci).map(id => [gruppo, id]));

function legenda(lingua, largo, alto, vista = [], nomi = NOMI) {
  const pezzi = [], schede = [], niente = () => {}, zona = () => ({ input: { enabled: true }, x: 0, y: 0, setPosition(x, y) { Object.assign(this, { x, y }); return this; }, setSize(l, a) { Object.assign(this, { l, a }); return this; } });
  const F = ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto);
  const partita = { lingua, progressi, stato, vista: new Map(vista.map((u, i) => [i, u])), t: (k, v) => traduci(lingua, k, { ...nomi, ...v }) };
  const L = Object.assign(Object.create(Legenda.prototype), { scena: { formato: F }, pagina: 0, voluta: true, tasto: zona(), foglio: zona(), F, pezziSegnati: pezzi, schede, fondo: { setVisible: niente }, pezzi: { setVisible: niente },
    pulisci() { pezzi.length = schede.length = 0; }, scheda(x, y, l, a) { schede.push({ x, y, l, a }); }, larga: t => [...t].reduce((k, c) => k + (avanza.get(c.charCodeAt(0)) || 0), 0),
    testo(x, y, t) { if (t) pezzi.push({ x, y, l: this.larga(t), a: 11, t }); }, icona(x, y, t) { pezzi.push({ x, y, l: 13, a: 13, t }); } });
  L.pannello = { partita, sfidato: () => vista.some(u => u.sfida), disegna: () => L.disegna() };
  return L;
}
const carico = { marchiato: 2, sbilanciato: 1, fuoco: 2, braci: 6, calore: 1, lastre: 2, scudo: 12000, esposto: 1, posa: 1, ferita: 900, maledetto: 2, tenacia: 2, inCarica: true, faseDue: true, barra: 1, sfida: 1 };
const feriti = new Map([[1, { lato: 'eroi', pv: 1, pvMax: 2 }]]);
const eroePieno = Object.fromEntries(Object.keys(ASPETTO.stati.eroi).map(id => [id, 2]));

test('ogni stato ha un\'icona che esiste e una spiegazione in tutte le lingue, con i suoi numeri', () => {
  for (const [gruppo, id] of tutti) {
    assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.stati[gruppo][id].icona), id);
    for (const lingua of Object.keys(TESTI)) { const L = legenda(lingua, 640, 360), { righe } = L.voce([gruppo, id], 260); assert.doesNotMatch(righe.join(' '), /undefined|NaN|\{|\}/, `${lingua}: ${id}`); }
  }
  for (const lingua of Object.keys(TESTI)) for (const gruppo of ['nemici', 'eroi']) assert.deepEqual(Object.keys(TESTI[lingua].grafica.legenda[gruppo]), Object.keys(ASPETTO.stati[gruppo]));
});
test('la stessa icona non vuol dire due cose diverse', () => {
  const usate = new Map();
  for (const [gruppo, id] of tutti) { const { icona } = ASPETTO.stati[gruppo][id], prima = usate.get(icona); assert.ok(!prima || icona === 'scudo', `${icona}: ${prima} e ${id}`); usate.set(icona, id); }
});
test('ogni nemico e ogni eroe trovano le loro icone', () => {
  for (const tipo of nemici) for (const [id, numero] of Stati.nemico({ tipo, ...carico }, new Map([[1, { evocato: true, pv: 1 }]]))) { assert.ok(ASPETTO.stati.nemici[id], id); assert.equal(typeof numero, 'string'); }
  for (const [id, n] of Stati.eroe(eroePieno, true, feriti)) { assert.ok(ASPETTO.stati.eroi[id], id); assert.ok(n > 0); }
  assert.deepEqual(Stati.nemico({ tipo: 'scheletro' }, new Map()), []);
  assert.deepEqual(Stati.eroe({}, false, feriti), []);
});
for (const [largo, alto] of [[640, 360], [851, 424], [1440, 760], [360, 640], [360, 653], [412, 915]]) for (const lingua of Object.keys(TESTI)) test(`legenda ${largo}x${alto} ${lingua}: niente esce, e nessuno stato si perde tra le pagine`, () => {
  const L = legenda(lingua, largo, alto, [...nemici.map(tipo => ({ tipo, lato: 'nemici', pv: 1, ...carico })), ...eroi.map(tipo => ({ tipo, lato: 'eroi', pv: 1, ...eroePieno }))]), viste = [];
  L.disegna();
  const [px, py, massimo, alta] = L.F.legenda.foglio;
  for (let i = 0; i < 40; i++) {
    const [, foglio] = L.schede;
    assert.ok(foglio.x >= px && foglio.x + foglio.l <= px + massimo && foglio.y >= py && foglio.y + foglio.a <= py + alta, JSON.stringify(foglio));
    const [bottone] = L.schede;
    for (const q of L.pezziSegnati) assert.ok([bottone, foglio].some(r => q.x >= r.x && q.x + q.l <= r.x + r.l && q.y >= r.y && q.y + q.a <= r.y + r.a), `"${q.t}" esce`);
    viste.push(...L.pagine[L.pagina].voci.map(v => v.icona));
    const ultima = L.pagina === L.pagine.length - 1;
    L.avanti();
    if (ultima) break;
  }
  assert.equal(L.aperta, false, 'dopo l\'ultima pagina si chiude');
  assert.deepEqual(viste, L.presenti().map(([g, id]) => ASPETTO.stati[g][id].icona));
});
test('aperta e chiusa si ricordano, e senza stati resta solo il pulsante', () => {
  memoria.clear();
  assert.equal(Legenda.leggi(), undefined);
  const L = legenda('it', 640, 360);
  L.disegna();
  assert.equal(L.schede.length, 1); assert.equal(L.foglio.input.enabled, false);
  L.cambia(); assert.equal(Legenda.leggi(), false);
  L.cambia(); assert.equal(Legenda.leggi(), true);
  L.voluta = undefined;
  assert.equal(L.aperta, true);
  L.scena.formato = ASPETTO.formati.verticale.disponi(360, 640);
  assert.equal(L.aperta, false, 'in verticale stretto parte chiusa: coprirebbe il party');
});
test('con il richiamo di una ulti il foglio si toglie, poi torna, e il tasto non la chiude', () => {
  const L = legenda('en', 640, 360, [{ tipo: 'scheletro', lato: 'nemici', pv: 1, marchiato: 1 }]);
  L.disegna(); assert.equal(L.foglio.input.enabled, true);
  L.pannello.partita.ulti = 'fuocoIncrociato';
  L.avanti(); L.disegna(); assert.equal(L.foglio.input.enabled, false); assert.equal(L.aperta, true);
  L.pannello.partita.ulti = null;
  L.disegna(); assert.equal(L.foglio.input.enabled, true);
});
test('le spiegazioni sono corte: con i nomi di partenza poche vanno a capo, e mai oltre due righe', () => {
  for (const lingua of Object.keys(TESTI)) {
    const stretta = legenda(lingua, 640, 360, [], {}), L = legenda(lingua, 792, 360, [], {}), righe = (L, s) => L.voce(s, L.F.legenda.foglio[2] - 28).righe;   // 792x360: il telefono di Juan, di lato
    for (const s of tutti) assert.ok(righe(stretta, s).length < 3, `${lingua}: ${s[1]}`);
    const lunghe = tutti.filter(s => righe(L, s).length > 1).map(([, id]) => id);
    assert.ok(lunghe.length <= 4, `${lingua}: ${lunghe}`);
  }
});
test('lo stesso disegno su un nemico e su un personaggio ha due voci', () => {
  const L = legenda('it', 640, 360, [{ tipo: 'guardiano', lato: 'nemici', pv: 1 }, { tipo: 'scheletro', lato: 'nemici', pv: 1, evocato: true }, { tipo: 'lui', lato: 'eroi', pv: 1, guardia: 1 }]);
  assert.deepEqual(L.presenti(), [['nemici', 'difesa'], ['nemici', 'scorta'], ['eroi', 'guardia']]);
});

test('icone: nel foglio ce n\'è una per ogni nome, nello stesso ordine', () => {
  const png = fs.readFileSync(path.join(__dirname, '../grafica', ASPETTO.icone.foglio));
  assert.equal(png.readUInt32BE(16), ASPETTO.icone.nomi.length * ASPETTO.icone.largo, 'una in più o in meno sposta tutte quelle dopo');
});
