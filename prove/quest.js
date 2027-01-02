// La quest di Juan nel borgo: la sagoma, l'indizio, il passante, la moneta. Le regole sono in juan.js: node --test prove/quest.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata');
const { MAPPE, mappaDi, caselleChiuse, CASELLA, TOMBE } = require('../grafica/mappe.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const Borgo = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'MAPPE', 'mappaDi', 'CASELLA', 'TOMBE', 'Phaser', 'Effetti', leggi('borgo.js') + leggi('quest.js') + leggi('carro.js') + '; return Borgo;')(ASPETTO, DATI, R.dati, R, TESTI, MAPPE, mappaDi, CASELLA, TOMBE, { Scene: class {} }, { fai() {} });
const { traduci } = require('./carica')(), LINGUE = Object.keys(TESTI), ALTRI = require('./carica').seiGilda(DATI).filter(id => id !== 'juan'), Q = DATI.gilda.quest;
function progressi({ quest = 0, assunti = [], costruita = true } = {}) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.oro = 1e6;
  if (costruita) require('./carica').sede(R, p);
  p.quest = 3;
  for (const id of assunti) assert.ok(R.arruola(p, id), id);
  p.quest = quest;
  return p;
}
// Un borgo che non disegna: segna chi parla e che cosa dice, e risponde sempre con la prima scelta
function borgo(pr, { lingua = 'it', scene = [], risponde = 0 } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: pr, scene, salva() {}, fatto: [], schermate: { vai(x) { p.fatto.push(x); } }, sfidaPassante() { p.fatto.push('sfida'); }, stato: null });
  p.squadra = p.squadraNuova();
  const detto = [], b = Object.assign(Object.create(Borgo.prototype), { partita: p, detto, lanci: [], gente: [], gruppo: [], dette: {},
    async dice(chi, testo, scelte) { detto.push({ chi: chi.volto || '', nome: chi.nome(), testo: testo(), scelte: scelte?.map(s => s()), vetrina: this.vetrina }); return scelte ? risponde : undefined; },
    async pausa() {}, async lancia(esito) { this.lanci.push(esito); }, async entraJuan() { this.gente.push({ id: 'juan' }); }, async esceJuan() {}, togliPassante() {}, disegnaDialogo() {}, passa: f => f() });
  return b;
}
const tutto = b => b.detto.map(d => `${d.nome}: ${d.testo}`).join('\n');

test('i testi della quest ci sono in tutte le lingue, una frase per ogni voce', () => {
  const chiavi = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chiavi(v).map(x => k + '.' + x) : [k])).sort();
  for (const l of LINGUE) {
    assert.deepEqual(chiavi(TESTI[l].grafica.quest), chiavi(TESTI.en.grafica.quest), l);
    for (const nome of ['permesso', 'sede', 'indizio', 'passante', 'sfidaVinta']) assert.equal(TESTI[l].grafica.scene[nome].length, ASPETTO.borgo.scene[nome].length, `${l} ${nome}`);
  }
});
test('l\'annuncio mostra tutti e sei, con Juan solo come sagoma, e John e Jane chiedono chi manca', async () => {
  for (const lingua of LINGUE) {
    const p = progressi(); p.completate.giardino = 0;   // la sede apre prima: gli ultimi quattro non si fanno ancora vedere
    const b = borgo(p, { lingua });
    await b.annuncioGilda();
    assert.ok(b.detto.some(d => d.vetrina?.length === 6));
    assert.ok(!b.vetrina, 'alla fine si chiude');
    assert.doesNotMatch(tutto(b), /Juan/);
    for (const chi of ['lui', 'lei']) assert.ok(b.detto.some(d => d.chi === chi && d.testo.includes('?')), chi);
    assert.ok(b.detto.some(d => d.chi === 'capogilda'));
  }
});
test('assunti gli altri cinque il capogilda dà l\'indizio, e lo ridice a ogni passo', async () => {
  assert.ok(!borgo(progressi({ assunti: ALTRI.slice(1) })).daCercare(), 'manca ancora qualcuno');
  const viste = new Set();
  for (const quest of [0, 1, 2]) {
    const b = borgo(progressi({ quest, assunti: ALTRI }));
    assert.ok(b.daCercare());
    await b.indizio(); await b.indizio();
    assert.equal(b.partita.scene.filter(s => s === 'indizio').length, 1);
    viste.add(b.detto.at(-1).testo);
    assert.doesNotMatch(tutto(b), /Juan|undefined|\{/);
  }
  assert.equal(viste.size, 3);
  assert.ok(!borgo(progressi({ quest: 3, assunti: ALTRI })).daCercare());
});
test('il passante c\'è solo quando le regole lo dicono, e nessuno gli sta già sopra', () => {
  for (const quest of [0, 1, 2, 3]) assert.equal(borgo(progressi({ quest })).gentePassante('borgo').length, quest === 2 ? 1 : 0);
  assert.equal(borgo(progressi({ quest: 2 })).gentePassante('gilda').length, 0);
  const [px, py] = MAPPE.borgo.passante, [ax, ay] = MAPPE.borgo.arrivi.passante;
  for (let livello = 1; livello <= 5; livello++) for (const sede of [1, 2]) {
    const m = mappaDi('borgo', livello, sede), chiuse = caselleChiuse(m);
    for (const [x, y] of [[px, py], [ax, ay], ...MAPPE.borgo.entraJuan.slice(1).flatMap(([X, Y], i) => { const [x, y] = MAPPE.borgo.entraJuan[i], n = Math.max(Math.abs(X - x), Math.abs(Y - y)); return Array.from({ length: n + 1 }, (_, k) => [x + Math.sign(X - x) * k, y + Math.sign(Y - y) * k]); })]) {
      assert.ok(!chiuse.has(x + ',' + y), `${x},${y} al livello ${livello}`);
      assert.ok(!m.gente.some(g => g.x === x && g.y === y) && !MAPPE.borgo.riserve.some(r => r[0] === x && r[1] === y), `${x},${y} occupata`);
    }
  }
  assert.ok(ASPETTO.borgo.passi.passante);
});
test('il passante propone la sfida: si accetta o si torna dopo', async () => {
  const si = borgo(progressi({ quest: 2 })), g = { id: 'passante' };
  await si.proponeSfida(g);
  assert.deepEqual(si.partita.fatto, ['sfida']);
  const no = borgo(progressi({ quest: 2 }), { risponde: 1 });
  await no.proponeSfida(g);
  assert.deepEqual(no.partita.fatto, []);
  const prima = no.detto.length;
  await no.proponeSfida(g);
  assert.ok(no.detto.length - prima < prima, 'la seconda volta è più breve');
});
test('la moneta: due volte persa, poi tutto o niente ed è vinta, e il prezzo scende a 12.690', async () => {
  for (const lingua of LINGUE) for (const risponde of [0, 1]) {
    const b = borgo(progressi({ quest: 3 }), { lingua, risponde });
    await b.moneta();
    const scelte = b.detto.filter(d => d.scelte), due = b.lanci.map(l => l === risponde);
    assert.deepEqual(due, [false, false, true], 'qualunque faccia si scelga');
    assert.equal(scelte.length, 3);
    const t = tutto(b), dove = x => t.indexOf(traduci(lingua, 'numero', { n: x }));
    const cifre = [DATI.gilda.personaggi.juan.prezzo, ...Q.rilanci, Q.prezzo].map(dove);
    assert.ok(cifre.every(i => i >= 0), cifre.join());
    assert.deepEqual([...cifre].sort((a, c) => a - c), cifre, 'in ordine');
    assert.match(t, lingua === 'it' ? /[Tt]utto o niente/ : /[Dd]ouble or nothing|[Aa]ll or nothing/);
    assert.ok(b.partita.scene.includes('moneta'));
  }
});
// Ricaricare la pagina: il testo salvato si rilegge e torna in una partita nuova
const ricarica = p => { const q = Object.assign(Object.create(Partita.prototype), { lingua: 'it', stato: null, vesti() {} }); q.squadra = q.squadraNuova(); q.applica(R.leggiSalvataggio(p.testoSalvataggio())); return q; };
const pronta = pr => { const p = borgo(pr).partita; return Object.assign(p, { scoperte: [], riserve: [] }); };
test('vista la moneta, ricaricando la pagina non riparte, e non cambia né oro né gilda', async () => {
  for (const assunti of [ALTRI, []]) {
    const b = borgo(progressi({ quest: 3, assunti })), p = Object.assign(b.partita, { scoperte: [], riserve: [] }), prima = JSON.stringify(p.progressi);
    await b.moneta();
    assert.equal(JSON.stringify(p.progressi), prima, 'la scena non tocca i progressi');
    const dopo = ricarica(ricarica(p));
    assert.ok(dopo.scene.includes('moneta'));
    assert.equal(JSON.stringify(dopo.progressi), prima);
  }
});
test('chi ha già Juan la moneta l\'ha vista, anche se il salvataggio non lo dice; chi non l\'ha ancora assunto la vede', () => {
  assert.ok(ricarica(pronta(progressi({ quest: 3, assunti: [...ALTRI, 'juan'] }))).scene.includes('moneta'));
  assert.ok(!ricarica(pronta(progressi({ quest: 3, assunti: ALTRI }))).scene.includes('moneta'));
  assert.ok(!ricarica(pronta(progressi({ costruita: false }))).scene.includes('moneta'));
});
test('ogni scena segnata come vista resta tale dopo una ricarica', () => {
  const nomi = new Set(fs.readdirSync(path.join(__dirname, '../grafica')).filter(f => f.endsWith('.js')).flatMap(f => [...leggi(f).matchAll(/(?:segnaScena|scene\.push|scene\.includes)\('(\w+)'\)/g)].map(m => m[1])));
  assert.ok(nomi.has('moneta') && nomi.size > 5);
  const p = Object.assign(pronta(progressi()), { scene: [...nomi, 'inventata'] });
  assert.deepEqual(ricarica(p).scene, [...nomi]);
});
const FORMATI = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]];
const pagina = (pr, ramo, lingua, largo, alto, nome = 'gilda') => { const S = schermata(lingua, largo, alto, s => s[nome](s.corpo, s.partita)); S.partita.progressi = pr; S.ramo = ramo; S.rifai(); return S; };
const scritte = S => [...S.cornice.scritte, ...S.corpo.scritte].map(x => x.t).join(' ');
test('nella gilda Juan è una sagoma senza nome e senza pulsanti, finché non lo si è trovato', () => {
  for (const lingua of LINGUE) for (const [largo, alto] of FORMATI) for (const assunti of [[], ALTRI]) {
    const S = pagina(progressi({ assunti }), 'juan', lingua, largo, alto);
    assert.doesNotMatch(scritte(S), /Juan|undefined|NaN/);
    assert.match(scritte(S), /\?\?\?/);
    assert.ok(![...S.cornice.pulsanti, ...S.corpo.pulsanti].some(b => new RegExp(TESTI[lingua].sede.prova).test(b.t)));
  }
});
test('trovato, si vede il prezzo intero e si assume per quello', () => {
  for (const lingua of LINGUE) for (const [largo, alto] of FORMATI) {
    const pr = progressi({ quest: 3, assunti: ALTRI }), S = pagina(pr, 'juan', lingua, largo, alto);
    assert.ok(scritte(S).includes(traduci(lingua, 'numero', { n: 12690 })));
    assert.match(scritte(S), /Juan/);
  }
});
test('il cantiere parla di cinque e lascia il sesto in ombra', () => {
  for (const lingua of LINGUE) for (const [largo, alto] of FORMATI) {
    const S = pagina(progressi({ costruita: false }), null, lingua, largo, alto);
    assert.doesNotMatch(scritte(S), /Juan|\bsei\b|\bsix\b/);
  }
});
test('la fine della sfida, vinta o persa, dice che cosa succede dopo', () => {
  for (const lingua of LINGUE) for (const fase of ['uscita', 'sconfitta']) {
    const S = schermata(lingua, 360, 640, s => s.riepilogo(s.corpo, s.partita), {}, true);
    S.finestra = f => f(); S.partita.stato = { sfida: true, fase, piano: 2 };
    S.rifai();
    assert.doesNotMatch(scritte(S), /undefined|\{|grafica\./); assert.ok(scritte(S).length > 20);
  }
});

// --- Zona 8 senza la gilda ---
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), apply: () => finto });   // una sprite che accetta tutto
const cacciato = (lingua, scene = []) => {
  const q = progressi({ costruita: false }); delete q.completate.fondamenta;
  const b = borgo(q, { lingua, scene }), [x, y, verso] = MAPPE.borgo.arrivi.torre, fa = (id, x, y, verso) => ({ id, x, y, verso, sprite: { setVisible() {} }, metti(...dove) { [this.x, this.y] = dove; } });
  Object.assign(b, { salutato: true, gruppo: ['lui', 'lei'].map(id => fa(id, x, y, verso)), cameras: { main: { shake() { b.scossa = true; } } }, nelMondo: o => o, add: { sprite: () => finto }, async muoviTenda() {}, async cammina(chi, X, Y) { Object.assign(chi, { x: X, y: Y }); }, togliDalMondo() {}, arriva(...dove) { b.dove = dove; } });
  b.partita.borgo = b; b.partita.schermate.porta = (...dove) => b.arriva(...dove);
  return b;
};
for (const lingua of LINGUE) test(`senza gilda la torre butta fuori e il capogilda parla di Ribalta, ${lingua}`, async () => {
  const b = cacciato(lingua), costo = b.partita.breve(DATI.gilda.costo);   // del prezzo si parla solo finite le tre aree
  b.caccia();
  assert.deepEqual(b.dove, ['borgo', 'torre']); assert.deepEqual(b.partita.fatto, ['villaggio']);
  await b.racconta();
  assert.ok(b.scossa); assert.equal(b.detto.length, ASPETTO.borgo.scene.permesso.length);
  assert.ok(tutto(b).includes('Ribalta'), 'dice dove si va'); assert.ok(!tutto(b).includes(costo)); assert.doesNotMatch(tutto(b), /Juan|undefined|NaN|\{|scene\./);
  for (const chi of ['lui', 'lei', 'capogilda']) assert.ok(b.detto.some(d => d.chi === chi), chi);
  assert.equal(b.gente.length, 0, 'poi se ne va'); assert.ok(b.partita.scene.includes('permesso')); assert.equal(b.partita.progressi.gilda, null);
  // Dalla seconda volta basta una battuta
  b.detto.length = 0; b.caccia(); await b.racconta();
  assert.equal(b.detto.length, 1); assert.ok(b.detto[0].testo.includes('Ribalta')); assert.doesNotMatch(tutto(b), /undefined|\{|quest\./);
  b.detto.length = 0; b.scossa = false; await b.racconta();
  assert.ok(!b.scossa && !b.detto.some(d => d.testo.includes(costo)), 'tornando al borgo non si ripete');
});
