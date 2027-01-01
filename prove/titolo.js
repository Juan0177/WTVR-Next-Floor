// Ciò che sta attorno al paese sulla schermata del titolo: node --test prove/titolo.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, creaRegole } = require('./carica')(), grafica = path.join(__dirname, '../grafica');
const R = globalThis.R = creaRegole(DATI), ASPETTO = globalThis.ASPETTO = require('../grafica/aspetto.js'), Dintorni = require('../grafica/dintorni.js');
const Attorno = new Function(fs.readFileSync(path.join(grafica, 'dintorni.js'), 'utf8') + '; return Attorno;')();
const { fogli, dintorni: { posti, bivacco, lapidi, file, menuAlto } } = ASPETTO.titolo, tutti = Object.keys(posti), regioni = Object.keys(DATI.regioni);

const progressi = (...finite) => { const p = R.nuoviProgressi(); for (const id of finite) p.completate[id] = p.vinti[DATI.regioni[id].capo] = 1; return p; };
const misura = foglio => { const b = fs.readFileSync(path.join(grafica, foglio)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
// Tutte le misure provate, a passi, con gli estremi di ogni formato
const passi = (da, a, passo) => [...Array.from({ length: Math.ceil((a - da) / passo) }, (_, i) => da + i * passo), a];
const schermi = Object.entries(ASPETTO.formati).flatMap(([nome, { minimo, massimo, disponi }]) => passi(minimo[0], massimo[0], 37).flatMap(l => passi(minimo[1], massimo[1], 31).filter(a => (nome === 'verticale' ? a >= l : l > a)).map(a => ({ nome, caso: `${nome} ${l}x${a}`, F: disponi(l, a) }))));

// Disegna i dintorni senza Phaser e restituisce il riquadro di ogni disegno e il punto di ogni eroe
function disegna(F, p, noti) {
  const pezzi = [], eroi = [], finto = () => new Proxy({}, { get: (_, k, io) => (k === 'width' ? 0 : () => io) });
  const T = { formato: F, progressi: p, cielo: ASPETTO.titolo.cieli[0], camini: [], add: new Proxy({}, { get: () => finto }), metti: o => o, eroe: (id, x, y) => eroi.push({ id, x, y }),
    immagine(nome, x, y, profondita, ox = 0, oy = 0) { assert.ok(fogli[nome], nome); const [l, a] = misura(fogli[nome]); pezzi.push({ nome, x: x - l * ox, y: y - a * oy, l, a }); return finto(); } };
  new Attorno(T, noti).scatto(0);
  return { pezzi, eroi };
}

test('dintorni: ogni posto compare solo quando le regole lo aprono, cimitero e strega dopo la loro scena', () => {
  const chiusi = { gilda: [DATI.gilda.dopo], cimitero: [DATI.cimitero.dopo, 'cimitero'], strega: [DATI.strega.dopo, 'incontro'] }, scene = ['cimitero', 'incontro'], sempre = tutti.filter(id => !chiusi[id]);
  assert.deepEqual(Dintorni.noti(R.nuoviProgressi(), []), sempre);
  assert.deepEqual(Dintorni.noti(R.nuoviProgressi(), scene), sempre, 'le scene da sole non aprono niente');
  for (const [id, [dopo, scena]] of Object.entries(chiusi)) {
    const prima = regioni.slice(0, regioni.indexOf(dopo)), vede = (finite, viste) => Dintorni.noti(progressi(...finite), viste).includes(id);
    assert.ok(!vede(prima, scene), `${id}: troppo presto`);
    assert.ok(vede([...prima, dopo], scena ? [scena] : []), `${id}: non compare`);
    if (scena) assert.ok(!vede([...prima, dopo], scene.filter(s => s !== scena)), `${id}: prima della sua scena`);
  }
  assert.deepEqual(Dintorni.noti(progressi(...regioni), scene), tutti, 'dal più importante');
});

test('dintorni: i posti stanno nei loro tratti e nello schermo, senza sovrapporsi', () => {
  for (const { caso, F } of schermi) for (const noti of [tutti, Dintorni.noti(R.nuoviProgressi(), [])]) {
    const tratti = Dintorni.tratti(F), { messi } = Dintorni.posa(tratti, noti), lati = messi.map(({ id, x }) => [x - posti[id].largo / 2, x + posti[id].largo / 2, id]).sort((a, b) => a[0] - b[0]);
    assert.ok(messi.every(m => noti.includes(m.id)) && new Set(messi.map(m => m.id)).size === messi.length, caso);
    for (const [da, a, id] of lati) {         // mezzo pixel in più o in meno: i centri sono arrotondati
      assert.ok(da >= 0 && a <= F.largo, `${caso}: ${id} esce dallo schermo`);
      assert.ok(tratti.some(([x0, x1]) => da >= x0 - 0.5 && a <= x1 + 0.5), `${caso}: ${id} esce dal suo tratto`);
    }
    lati.slice(1).forEach(([da, , id], i) => assert.ok(da >= lati[i][1], `${caso}: ${id} sopra a ${lati[i][2]}`));
  }
});
test('dintorni: posti e alberi non finiscono sotto ai pulsanti', () => {
  const p = progressi(...regioni), sfondo = ['velo', 'pipistrello-0', 'pipistrello-1', ...ASPETTO.titolo.dintorni.prato.cose];
  p.gilda = [];
  for (const { caso, F } of schermi) for (const { nome, x, y, l, a } of disegna(F, p, tutti).pezzi) {
    const m = F.titolo.menu;
    assert.ok(sfondo.includes(nome) || x + l <= m.x || x >= m.x + m.largo || y + a <= m.y || y >= m.y + menuAlto, `${caso}: ${nome}`);
  }
});
test('dintorni: su uno schermo di computer, con tutto aperto, ci sono gilda, cimitero e strega', () => {
  const messi = Dintorni.posa(Dintorni.tratti(ASPETTO.formati.orizzontale.disponi(1265, 626)), tutti).messi.map(m => m.id);
  for (const id of ['gilda', 'cimitero', 'strega']) assert.ok(messi.includes(id), id);
});

test('dintorni: ognuno della gilda ha il suo posto attorno al fuoco, e si vede con ogni schermo', () => {
  const ids = Object.keys(DATI.gilda.personaggi), p = progressi(...regioni);
  assert.deepEqual(Object.keys(bivacco.attorno).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(bivacco.attorno).map(String)).size, ids.length);
  p.gilda = ids;
  for (const { caso, F } of schermi) for (const { id, x, y } of disegna(F, p, tutti).eroi) assert.ok(x >= 0 && x <= F.largo && y <= F.alto, `${caso}: ${id} è a ${x}, ${y}`);
});
test('dintorni: una lapide per ogni zona che lascia una tomba, e nessuna per il Mezzanino, la casa e la cima', () => {
  const regioni = Object.keys(DATI.regioni).filter(id => !R.rovescia(id));   // chi sta sotto Ribalta è sepolto già lì
  assert.deepEqual(regioni.filter(id => !R.tombe.includes(DATI.regioni[id].capo)), regioni.filter(R.soloStoria));
  assert.deepEqual([...lapidi].sort(), regioni.filter(id => !R.soloStoria(id)).map(id => DATI.regioni[id].capo).sort());
  assert.equal(file.length, lapidi.length);
});
test('titolo: ogni foglio esiste', () => {
  for (const [nome, foglio] of Object.entries(fogli)) assert.ok(fs.existsSync(path.join(grafica, foglio)), `${nome}: ${foglio}`);
});
