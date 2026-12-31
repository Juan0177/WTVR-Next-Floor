// La sala d'armi nel borgo: quando c'è, che ci si arrivi a piedi, la prima volta con Ottavia e gli avvisi. node --test prove/sala-borgo.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI);
const grafica = path.join(__dirname, '../grafica'), leggi = f => fs.readFileSync(path.join(grafica, f), 'utf8');

const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; }, setDepth(v) { o.depth = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const { Borgo, MAPPE, mappaDi, caselleChiuse } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', ['mappe.js', 'borgo.js', 'quest.js', 'carro.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, mappaDi, caselleChiuse };')(
  ASPETTO, DATI, D, R, TESTI, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto);

const ZONE = Object.keys(DATI.regioni), finite = quante => { const p = R.nuoviProgressi(); for (const id of ZONE.slice(0, quante)) { p.completate[id] = 1; p.vinti[DATI.regioni[id].boss] = 1; } p.vinti.guardiano = p.vinti.re = quante ? 1 : 0; return p; };
const VECCHIE = [...Object.keys(ASPETTO.borgo.scene).filter(s => s !== 'ottavia'), 'moneta', 'sangue'];     // chi ha già visto tutto il resto
function villaggio(progressi, { scene = [...VECCHIE], lingua = 'it', dove = 'inizio', substat = false } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi, scene, scoperte: [], riserve: [], stato: null, salvati: 0, salva() { this.salvati++; } }), detto = [], fatto = [];
  p.squadra = p.squadraNuova(); p.schermate = { vai(x) { fatto.push(x); }, ...(substat && { substat() {} }) };
  const b = Object.assign(Object.create(Borgo.prototype), { partita: p, detto, fatto, mondo: [], gente: [], gruppo: [], tasti: [], cose: new Map(), dette: {}, bloccato: 0, attivo: false, salutato: true, schermo: finto, luci: finto, vita: finto, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite: (x, y, f) => sprite(f), image: (x, y, f) => sprite(f), rectangle: () => sprite(), graphics: () => sprite() }, inquadra() {}, async pausa() {}, passa: f => f(), async dice(chi, testo) { detto.push(`${chi.nome()}: ${testo()}`); } });
  b.arriva('borgo', dove);
  return b;
}
const quieto = () => new Promise(f => setImmediate(f));
async function va(b, x, y) {
  b.vaiVerso(x, y);
  assert.ok(b.strada, `a ${x},${y} non si arriva`);
  for (let i = 0; b.strada && i < 300; i++) { b.decidi(1e6, 0, true); for (const g of b.gruppo) g.avanza(1); }
  await quieto();
}

// Tutte le mappe del borgo che si possono incontrare: tappa, gilda, chi è tornato, i boss usciti dalle tombe
const TORNATI = [[], ['fratello'], ['tamburo'], ['fratello', 'tamburo', 'stivali']];
const mappe = bottega => [1, 2, 3, 4, 5].flatMap(livello => [0, 1, 2].flatMap(sede => TORNATI.flatMap(tornati => [false, true].map(risorti => ({ caso: `tappa ${livello}, gilda ${sede}, ${tornati}, ${risorti}`, m: mappaDi('borgo', livello, sede, tornati, risorti, undefined, bottega) })))));
// Le caselle a cui si arriva a piedi partendo da davanti alla torre, con la gente ferma al suo posto. in più: i compagni che aspettano
function visita(m, altri = []) {
  const chiuse = caselleChiuse(m), gente = new Set([...m.gente, ...altri].map(g => `${g.x},${g.y}`)), porte = new Set(m.porte.map(p => `${p.x},${p.y}`)), [x0, y0] = MAPPE.borgo.arrivi.torre, viste = new Set([`${x0},${y0}`]), coda = [[x0, y0]];
  for (const [x, y] of coda) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const X = x + dx, Y = y + dy, q = `${X},${Y}`;
    if (viste.has(q) || !m.terreno[Y]?.[X] || chiuse.has(q) || gente.has(q)) continue;
    viste.add(q); if (!porte.has(q)) coda.push([X, Y]);
  }
  return viste;
}
const accanto = ({ x, y }) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => `${x + dx},${y + dy}`);

test('in ogni tappa a Ottavia, al manichino e al cartello si arriva a piedi, e la sala non chiude la strada a niente', () => {
  const riserve = MAPPE.borgo.riserve.map(([x, y]) => ({ x, y })), [px, py] = MAPPE.borgo.passante;
  for (const [i, { caso, m }] of mappe(true).entries()) for (const altri of [[], [...riserve, { x: px, y: py }]]) {
    const viste = visita(m, altri), prima = visita(mappe(false)[i].m, altri), ottavia = m.gente.find(g => g.id === 'ottavia');
    assert.ok(viste.has(`${ottavia.x},${ottavia.y + 1}`), `${caso}: davanti a Ottavia`);
    for (const a of m.azioni.filter(a => ['fantoccio', 'salaArmi'].includes(a.dico))) assert.ok(viste.has(`${a.x},${a.y + 1}`), `${caso}: ${a.dico}`);
    // Tutto ciò che si usava prima si usa ancora, e di caselle si perdono solo quelle del cortile
    for (const q of [...m.gente, ...m.azioni.filter(a => !a.parla), ...m.porte]) assert.ok(accanto(q).some(k => viste.has(k)) || !accanto(q).some(k => prima.has(k)), `${caso}: ${q.id || q.dico || q.verso} ${q.x},${q.y}`);
    const perse = [...prima].filter(k => !viste.has(k)).sort();
    assert.deepEqual(perse, ['18,18', '18,19', '19,18', '19,19', '20,18', '20,19'], caso);
  }
});
test('la sala non sta sopra a niente: oggetti, azioni, gente, arrivi e posti delle scene', () => {
  for (const { caso, m } of mappe(true)) {
    const posti = m.oggetti.filter(o => !o.aperto).flatMap(o => Array.from({ length: o.l * o.a }, (_, i) => `${o.x + i % o.l},${o.y - Math.floor(i / o.l)}`)), azioni = m.azioni.map(a => `${a.x},${a.y}`), gente = m.gente.map(g => `${g.x},${g.y}`);
    for (const [nome, l] of [['cose', posti], ['azioni', azioni], ['persone', gente]]) assert.equal(new Set(l).size, l.length, `${caso}: due ${nome} nella stessa casella`);
    const sala = m.oggetti.find(o => o.tipo === 'salaArmi'), dentro = ([x, y]) => x >= sala.x && x < sala.x + sala.l && y <= sala.y && y > sala.y - sala.a;
    const { arrivi, riserve, recluta, passante, entraJuan } = MAPPE.borgo;
    for (const q of [...Object.values(arrivi), ...riserve, recluta, passante, ...entraJuan]) assert.ok(!dentro(q), `${caso}: ${q}`);
    assert.deepEqual(m.gente.filter(g => dentro([g.x, g.y])).map(g => g.id), ['ottavia'], caso);
  }
});
test('prima di finire la Cripta non c\'è niente: né sala, né Ottavia, né luce, e lì si cammina', async () => {
  for (const { m } of mappe(false)) assert.ok(![...m.oggetti, ...m.gente, ...m.azioni, ...m.luci].some(o => o.bottega));
  const b = villaggio(finite(0));
  assert.ok(!b.salaAperta && !b.cose.has('salaArmi') && !b.gente.some(g => g.id === 'ottavia'));
  for (const x of [18, 19, 20]) for (const y of [18, 19]) assert.ok(b.libera(x, y) && !b.azioneA(x, y));
  b.rientrati = true; await b.racconta(); assert.deepEqual(b.detto, []);
});
test('da quando si finisce la Cripta la sala c\'è, con ogni altra zona finita', () => {
  for (let n = 1; n <= ZONE.length; n++) {
    const b = villaggio(finite(n)), sala = b.cose.get('salaArmi'), o = b.gente.find(g => g.id === 'ottavia');
    assert.ok(b.salaAperta && o, `${n} zone`); assert.equal(sala.foglio, ASPETTO.borgo.cose.salaArmi[0]);
    // Ottavia si vede sopra al cortile; chi passa dietro finisce sotto al tetto
    assert.ok(o.sprite.depth > sala.depth, 'Ottavia sta davanti'); b.capo.metti(19, 17); assert.ok(b.capo.sprite.depth < sala.depth, 'chi passa dietro');
  }
});
test('la prima volta Ottavia si presenta, poi dice una battuta; ogni volta si apre la sua pagina', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio(finite(1), { lingua }), testi = TESTI[lingua].grafica, scena = testi.scene.ottavia, { frasi: [frasi] } = testi.gente.ottavia;
    assert.equal(scena.length, ASPETTO.borgo.scene.ottavia.length);
    await va(b, 19, 19);
    assert.deepEqual([b.capo.x, b.capo.y], [19, 20], 'ci si ferma davanti');
    assert.equal(b.detto.length, scena.length); assert.deepEqual(b.fatto, ['bottega']); assert.ok(b.partita.scene.includes('ottavia') && b.partita.salvati);
    for (let i = 0; i < frasi.length + 1; i++) { b.detto.length = 0; b.premiA(); await quieto(); assert.equal(b.detto.length, 1); assert.ok(b.detto[0].endsWith(frasi[i % frasi.length])); }
    assert.equal(b.fatto.length, frasi.length + 2); assert.ok(b.fatto.every(x => x === 'bottega'));
    assert.equal(b.gente.find(g => g.id === 'ottavia').verso, 'giu', 'torna a guardare davanti');
  }
});
test('manichino e cartello si leggono; toccando la tettoia si va da Ottavia', async () => {
  for (const lingua of LINGUE) {
    const { cartelli, cose } = TESTI[lingua].grafica;
    for (const [x, y, k] of [[18, 19, 'fantoccio'], [20, 19, 'salaArmi']]) { const b = villaggio(finite(1), { lingua }); await va(b, x, y); assert.deepEqual(b.detto, [`${cose[k]}: ${cartelli[k]}`]); assert.deepEqual(b.fatto, []); }
  }
  const b = villaggio(finite(1), { scene: [...VECCHIE, 'ottavia'] }); await va(b, 19, 17); assert.deepEqual(b.fatto, ['bottega']);
});

const SEGNI = ['salaUlti', 'salaAlbero', 'salaSubstat', 'salaGear'], sezione = (lingua, ...ids) => ids.map(id => TESTI[lingua].grafica.sala.sezioni[id]);
const torna = async b => { b.detto.length = 0; b.rientrati = true; await b.racconta(); return b.detto; };
test('ogni sezione che si apre si annuncia una volta sola, al ritorno dalla torre', async () => {
  assert.deepEqual(DATI.bottega.sezioni, { ulti: 'cripta', albero: 'fucina', substat: 'fucina', gear: 'castello' });
  for (const lingua of LINGUE) for (const substat of [false, true]) {
    const b = villaggio(finite(0), { lingua, substat }), p = b.partita, { sala } = TESTI[lingua].grafica;
    for (const [n, attese] of [[1, ['ulti']], [2, substat ? ['albero', 'substat'] : ['albero']], [3, []], [4, ['gear']], [5, []]]) {
      p.progressi = finite(n);
      assert.equal(b.novita, attese.length > 0, `${n}: finché c'è da dirlo si passa dal borgo`);
      const detto = [...await torna(b)];
      assert.equal(detto.length, attese.length ? 1 : 0, `${n} zone: ${detto}`);
      if (!attese.length) continue;
      const [inizio] = sala[n === 1 ? 'apre' : 'nuovo'].split('{elenco}');
      assert.ok(detto[0].includes(inizio) && detto[0].endsWith(sezione(lingua, ...attese).join(` ${sala.e} `) + '.'), detto[0]);
      assert.doesNotMatch(detto[0], /undefined|\{/);
      assert.equal(b.novita, false); assert.deepEqual(await torna(b), [], 'una volta sola');
    }
    assert.deepEqual(SEGNI.filter(s => p.scene.includes(s)), SEGNI.filter(s => substat || s !== 'salaSubstat'));
  }
});
test('chi carica un salvataggio più avanti legge un avviso solo, con tutto dentro', async () => {
  for (const lingua of LINGUE) for (const substat of [false, true]) {
    const b = villaggio(finite(8), { lingua, substat }), detto = [...await torna(b)], elenco = sezione(lingua, ...(substat ? ['ulti', 'albero', 'substat', 'gear'] : ['ulti', 'albero', 'gear']));
    const sala = detto.filter(t => elenco.some(e => t.includes(e)));
    assert.equal(sala.length, 1); assert.ok(sala[0].endsWith(`${elenco.slice(0, -1).join(', ')} ${TESTI[lingua].grafica.sala.e} ${elenco.at(-1)}.`), sala[0]);
    assert.equal(sala[0].includes(sezione(lingua, 'substat')[0]), substat, 'le substat si nominano solo se c\'è la loro pagina');
    // Se la pagina delle substat arriva dopo, manca solo quella
    if (!substat) { b.partita.schermate.substat = () => {}; const poi = await torna(b); assert.equal(poi.length, 1); assert.ok(poi[0].endsWith(sezione(lingua, 'substat')[0] + '.')); }
    assert.deepEqual(await torna(b), []);
  }
});
test('ciò che si è già letto resta letto anche ricaricando la pagina', () => {
  const b = villaggio(finite(4), { scene: [...VECCHIE, 'ottavia', ...SEGNI] }), q = Object.assign(Object.create(Partita.prototype), { stato: null, vesti() {} });
  q.squadra = q.squadraNuova(); q.applica(R.leggiSalvataggio(b.partita.testoSalvataggio()));
  for (const s of ['ottavia', ...SEGNI]) assert.ok(q.scene.includes(s), s);
});
test('ogni frase sta nel riquadro, in una pagina sola, in tutte e due le lingue', () => {
  const LUNGO = 'Maddalenaa';
  for (const lingua of LINGUE) for (const [largo, alto] of [[640, 360], [360, 640], [390, 844], [1280, 720]]) {
    const S = schermata(lingua, largo, alto, () => {}), { largo: l, righe } = S.partita.stanza.formato.borgo.dialogo, g = TESTI[lingua].grafica, i = Object.keys(g.sala.sezioni).map(k => g.sala.sezioni[k]);
    const sta = (testo, volto) => { const n = S.cornice.aCapo(testo.replace(/\{lu?i?e?i\}/g, LUNGO), l - 28 - (volto ? 68 : 0)).length; assert.ok(n <= righe, `${lingua} ${largo}x${alto}: ${n} righe su ${righe}: ${testo}`); };
    g.scene.ottavia.forEach(t => sta(t, true)); g.gente.ottavia.frasi.flat().forEach(t => sta(t, true));
    for (const k of ['salaArmi', 'fantoccio']) sta(g.cartelli[k]);
    const elenco = v => (v.length > 1 ? `${v.slice(0, -1).join(', ')} ${g.sala.e} ${v.at(-1)}` : v[0]);
    for (const [k, voci] of [['apre', [i[0]]], ['apre', i], ['nuovo', i.slice(1, 3)], ['nuovo', [i[3]]]]) sta(g.sala[k].replace('{elenco}', elenco(voci)));
  }
});
test('i disegni di Ottavia e della sala ci sono, e si spengono come gli altri', () => {
  const { tintaDi } = require('../grafica/strumenti/tinte.js');
  for (const f of [ASPETTO.borgo.passi.ottavia, ...ASPETTO.borgo.cose.salaArmi]) assert.ok(fs.existsSync(path.join(grafica, f)), f);
  assert.ok(tintaDi(path.basename(ASPETTO.borgo.cose.salaArmi[0], '.png'))); assert.equal(tintaDi('passo-ottavia'), null);
});
