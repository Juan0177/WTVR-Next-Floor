// La miniera a sinistra del borgo: quando si apre, che ci si arrivi a piedi, i testi, Betta e il ritorno dalla Vena. node --test prove/miniera.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI);
const grafica = path.join(__dirname, '../grafica'), leggi = f => fs.readFileSync(path.join(grafica, f), 'utf8');
const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const { Borgo, MAPPE, mappaDi, caselleChiuse } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', ['mappe.js', 'borgo.js', 'quest.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, mappaDi, caselleChiuse };')(
  ASPETTO, DATI, D, R, TESTI, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto);

const ZONE = Object.keys(DATI.regioni), finite = quante => { const p = R.nuoviProgressi(); for (const id of ZONE.slice(0, quante)) { p.completate[id] = 1; p.vinti[DATI.regioni[id].boss] = 1; } p.vinti.guardiano = p.vinti.re = quante ? 1 : 0; return p; };
const APRE = ZONE.indexOf(DATI.substat.dopo) + 1;
function villaggio(progressi, { scene = [], lingua = 'it', nome = 'borgo', dove = 'inizio' } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi, scene, scoperte: [], riserve: [], stato: null, salva() {}, ferma() {} }), detto = [], fatto = [];
  p.squadra = p.squadraNuova(); p.schermate = { venaDa: null, vai(x) { fatto.push(x); }, apriVena() { fatto.push('apriVena'); }, apriSubstat() { fatto.push('apriSubstat'); } };
  const b = p.borgo = Object.assign(Object.create(Borgo.prototype), { partita: p, detto, fatto, mondo: [], gente: [], gruppo: [], tasti: [], cose: new Map(), dette: {}, bloccato: 0, attivo: false, salutato: true, schermo: finto, luci: finto, vita: finto, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite: (x, y, f) => sprite(f), image: (x, y, f) => sprite(f), rectangle: () => sprite(), graphics: () => sprite() }, inquadra() {}, async pausa() {}, passa: f => f(), async dice(chi, testo) { detto.push(`${chi.nome()}: ${testo()}`); } });
  b.arriva(nome, dove);
  return b;
}
const quieto = () => new Promise(f => setImmediate(f));
async function va(b, x, y) {
  b.vaiVerso(x, y);
  assert.ok(b.strada, `a ${x},${y} non si arriva`);
  let passi = 0;
  for (; b.strada && passi < 300; passi++) { b.decidi(1e6, 0, true); for (const g of b.gruppo) g.avanza(1); }
  if (b.portaA(b.capo.x, b.capo.y)) b.arrivato();
  await quieto();
  return passi;
}
// Le caselle a cui si arriva a piedi da un arrivo, con la gente ferma al suo posto
function visita(m, [x0, y0]) {
  const chiuse = caselleChiuse(m), gente = new Set(m.gente.map(g => `${g.x},${g.y}`)), porte = new Set(m.porte.map(p => `${p.x},${p.y}`)), viste = new Set([`${x0},${y0}`]), coda = [[x0, y0]];
  assert.ok(!chiuse.has(`${x0},${y0}`) && !gente.has(`${x0},${y0}`), `arrivo ${x0},${y0}`);
  for (const [x, y] of coda) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const X = x + dx, Y = y + dy, q = `${X},${Y}`;
    if (viste.has(q) || !m.terreno[Y]?.[X] || chiuse.has(q) || gente.has(q)) continue;
    viste.add(q); if (!porte.has(q)) coda.push([X, Y]);
  }
  return viste;
}
const accanto = ({ x, y }) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => `${x + dx},${y + dy}`);

test('il passaggio si libera proprio quando si aprono le substat, e prima c\'è la frana', () => {
  for (let k = 0; k <= ZONE.length; k++) {
    const pr = finite(k), m = villaggio(pr).mappa, aperto = m.porte.some(p => p.verso === 'miniera');
    assert.equal(aperto, R.substatAperte(pr), `${k} zone finite`);
    assert.equal(m.oggetti.some(o => o.tipo === 'frana'), !aperto);
    const viste = visita(m, MAPPE.borgo.arrivi.torre), bordo = [13, 14].map(y => `0,${y}`);
    assert.equal(bordo.some(q => viste.has(q)), aperto, `${k} zone finite: il bordo`);
    for (const a of m.azioni.filter(a => ['frana', 'minieraChiusa', 'miniera'].includes(a.dico) && a.x === 1)) assert.ok(accanto(a).some(q => viste.has(q)), `${a.dico} non si può leggere`);
    if (aperto) assert.ok(viste.has(MAPPE.borgo.arrivi.miniera.slice(0, 2).join()));
  }
});
test('nella cava e sottoterra si arriva a tutto, da ogni ingresso, e niente sta sopra a qualcos\'altro', () => {
  for (const nome of ['miniera', 'vena']) {
    const m = mappaDi(nome, 2), largo = m.terreno[0].length;
    assert.ok(m.terreno.every(r => r.length === largo), nome);
    const posti = m.oggetti.filter(o => !o.aperto).flatMap(o => Array.from({ length: o.l * o.a }, (_, i) => `${o.x + i % o.l},${o.y - Math.floor(i / o.l)}`)), azioni = m.azioni.map(a => `${a.x},${a.y}`);
    for (const l of [posti, azioni]) assert.equal(new Set(l).size, l.length, `${nome}: due cose nella stessa casella`);
    for (const [da, arrivo] of Object.entries(m.arrivi)) {
      const viste = visita(m, arrivo);
      for (const q of [...m.gente.filter(g => !m.azioni.some(a => a.parla === g.id)), ...m.azioni]) assert.ok(accanto(q).some(k => viste.has(k)), `${nome} da ${da}: ${q.id || q.dico || q.apri || q.parla} ${q.x},${q.y}`);
      for (const p of m.porte) assert.ok(viste.has(`${p.x},${p.y}`), `${nome} da ${da}: porta ${p.x},${p.y}`);
    }
    for (const p of m.porte) assert.ok(MAPPE[p.verso].arrivi[p.arrivo], `${nome}: ${p.verso} ${p.arrivo}`);
  }
});
test('dalla torre al filone sono pochi passi, e al ritorno ci si ritrova all\'altro capo del passaggio', async () => {
  const b = villaggio(finite(APRE), { dove: 'torre' });
  let passi = await va(b, 0, 14); assert.equal(b.nome, 'miniera');
  passi += await va(b, 6, 3); assert.equal(b.nome, 'vena');
  passi += await va(b, 3, 5); assert.deepEqual(b.fatto, ['apriVena']);
  assert.ok(passi < 60, `${passi} passi`);
  await va(b, 8, 13); assert.deepEqual([b.nome, b.capo.x, b.capo.y], ['miniera', ...MAPPE.miniera.arrivi.vena.slice(0, 2)]);
  await va(b, 17, 7); assert.deepEqual([b.nome, b.capo.x, b.capo.y], ['borgo', ...MAPPE.borgo.arrivi.miniera.slice(0, 2)]);
});
test('Betta si presenta una volta sola, poi apre la sua bottega; anche quando si è rimasti in uno', async () => {
  for (const lingua of LINGUE) for (const rapito of [null, 'lui', 'lei']) {
    const pr = finite(rapito ? 8 : APRE); if (rapito) { pr.rapito = rapito; pr.stampede.vinte = 1; }
    const b = villaggio(pr, { lingua, nome: 'vena', dove: 'porta' }), { scene, gente } = TESTI[lingua].grafica;
    await va(b, 12, 7);
    assert.deepEqual([b.detto.length, b.fatto], [ASPETTO.borgo.scene.minatrice.length, ['nani']]); assert.ok(b.partita.scene.includes('minatrice'));
    assert.equal(b.detto[0], `${gente.minatrice.nome[0]}: ${scene.minatrice[0]}`);
    if (rapito) assert.ok(!b.detto.some(r => r.startsWith(b.partita.nomeEroe(rapito) + ':')), 'chi manca non parla');
    b.detto.length = b.fatto.length = 0; b.premiA(); await quieto();
    assert.deepEqual([b.detto, b.fatto], [[`${gente.minatrice.nome[0]}: ${gente.minatrice.frasi[0][0]}`], ['nani']]);
  }
});
test('che la miniera è aperta lo si dice una volta', async () => {
  const chiusa = villaggio(finite(APRE - 1)), b = villaggio(finite(APRE));
  assert.ok(!chiusa.daDire().includes('miniera')); assert.ok(b.daDire().includes('miniera'));
  await b.cresciuto(); assert.ok(b.detto.some(r => r.includes(TESTI.it.grafica.scene.miniera[0]))); assert.ok(!b.daDire().includes('miniera'));
});
test('finiti gli scontri della Vena si torna davanti al filone, e dai nani solo se si veniva da lì', () => {
  for (const [da, apre] of [[null, 'villaggio'], ['nani', 'apriSubstat']]) for (const fase of ['vittoria', 'sconfitta']) {
    const b = villaggio(finite(APRE)), p = b.partita; p.stato = { vena: 1, fase }; p.schermate.venaDa = da;
    p.esci(); assert.deepEqual([b.nome, b.fatto, b.capo.x, b.capo.y], ['vena', [apre], ...MAPPE.vena.arrivi.filone.slice(0, 2)]);
    b.capo.verso = 'su'; assert.equal(b.azioneA(b.capo.x, b.capo.y - 1).apri, 'vena');
  }
});
test('ogni cosa e ogni nano hanno nome, frasi e disegni, nelle due lingue', () => {
  const immagini = leggi('generati/immagini.js');
  for (const nome of ['miniera', 'vena']) {
    const m = MAPPE[nome];
    for (const lingua of LINGUE) {
      const g = TESTI[lingua].grafica; assert.ok(g.luoghi[nome]);
      for (const { dico } of m.azioni) if (dico) assert.ok(g.cose[dico] && g.cartelli[dico], `${lingua}: ${dico}`);
      for (const { id } of m.gente) assert.ok(g.gente[id].nome[0] && g.gente[id].frasi[0].length > 1, `${lingua}: ${id}`);
    }
    for (const f of [...ASPETTO.borgo.mappe[`mappa-${nome}`], ...m.gente.map(g => ASPETTO.borgo.passi[g.id])]) assert.ok(immagini.includes(f), f);
  }
  assert.equal(TESTI.en.grafica.scene.minatrice.length, ASPETTO.borgo.scene.minatrice.length); assert.equal(TESTI.it.grafica.scene.minatrice.length, ASPETTO.borgo.scene.minatrice.length);
});
