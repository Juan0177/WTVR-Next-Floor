// Le scene delle ulti e delle mosse: node --test prove/coreografie.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI: STORIA } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const { RUMORI } = require('../grafica/effetti.js');
// Anche la gilda, che nei DATI sta per conto suo
const DATI = { ...STORIA, ...Object.fromEntries(['personaggi', 'skill', 'ulti'].map(k => [k, { ...STORIA[k], ...STORIA.gilda[k] }])) };

const suoni = [], Phaser = { TintModes: { FILL: 1, MULTIPLY: 0 } };
const { Regia, ULTI, MOSSE } = new Function('ASPETTO', 'DATI', 'D', 'PIANI', 'Effetti', 'Phaser', leggi('regia.js') + leggi('coreografie.js') + leggi('coreografie-gilda.js') + '; return { Regia, ULTI, MOSSE };')(
  ASPETTO, DATI, DATI, { ombre: 5, unita: 10, sopraLuci: 600, scritte: 700 }, { fai: s => suoni.push(s) }, Phaser);

// Una stanza finta: il tempo lo fa scorrere la prova, e chi disegna controlla che ogni numero sia un numero
function stanza({ fermi = false, nemici = 3, formato = ASPETTO.formati.orizzontale.disponi(640, 360) } = {}) {
  const attese = [], numeri = (...n) => { for (const v of n.flat()) assert.ok(Number.isFinite(typeof v === 'object' ? v.x + v.y : v), 'coordinate vere'); };
  const colore = c => assert.ok(Number.isInteger(c) && c >= 0 && c <= 0xffffff, `colore pieno: ${c}`);
  const penna = { clear() {}, setDepth() { return penna; }, fillStyle(c, a) { colore(c); assert.equal(a, undefined, 'niente trasparenze'); }, fillRect: numeri, fillTriangle: numeri, fillEllipse: numeri, fillPoints: p => numeri(p) };
  const oggetto = () => { const o = { active: true, x: 0, y: 0, texture: {}, frame: {}, destroy() { o.active = false; }, setPosition(x, y) { numeri(x, y); Object.assign(o, { x, y }); return o; } }; for (const k of ['setAlpha', 'setTint', 'setTintMode', 'setFlipX', 'setOrigin', 'setDepth', 'clearTint']) o[k] = () => o; return o; };
  const S = { formato, rapidita: 1, fermi: { matches: fermi }, scosse: 0, attori: new Map(), braci: [], grani: [], vicino: oggetto(), altroLato: oggetto(), fiamma: oggetto(), luci: { velo: oggetto(), lampo() {} }, pannello: { legenda: { disegna() {} } },
    add: { graphics: () => penna, sprite: oggetto }, anims: { pauseAll() {}, resumeAll() {} }, tweens: { pauseAll() {}, resumeAll() {} }, scossa() { S.scosse++; }, effetto: () => Promise.resolve(),
    pausa: ms => new Promise(r => attese.push({ ms, r })),
    muovi: (o, v, ms) => new Promise(r => attese.push({ ms, r: () => { for (const [k, w] of Object.entries(v)) if (typeof w === 'number') o[k] = w; v.onUpdate?.(); r(); } })) };
  S.regia = new Regia(S);
  const entra = (id, [x, y], eroe) => {
    const sprite = Object.assign(oggetto(), { x, y }), a = { id, eroe, sprite, ombra: oggetto(), a: { ...ASPETTO.unita[id] }, casa: { x, y }, quota: 0, vivo: true, get x() { return sprite.x; }, get y() { return sprite.y; }, get verso() { return eroe ? 1 : -1; },
      get petto() { return { x: sprite.x, y: sprite.y - 20 }; }, anima() {}, volta() {}, tingi() {}, colpito() {}, vai: (X, Y, ms) => S.muovi(sprite, { x: X, y: Y }, ms), attacca: () => S.pausa(250) };
    S.attori.set(id + S.attori.size, a);
    return a;
  };
  const eroi = Object.fromEntries(Object.keys(DATI.personaggi).map((id, i) => [id, entra(id, [Object.values(formato.posti.eroi)[i % 5][0], Object.values(formato.posti.eroi)[i % 5][1]], true)]));
  const contro = formato.posti.nemici[nemici - 1].map(p => entra('scheletro', p, false));
  // Fa scorrere il tempo finché la scena finisce; restituisce quanto è durata
  const gioca = async (promessa, massimo = 6000) => {
    let finita = false, errore = null, t = 0;
    promessa.then(() => { finita = true; }, e => { errore = e; });
    for (; !finita && !errore && t < massimo; t += 16) {
      S.regia.scorri(16);
      for (const a of [...attese]) if ((a.ms -= 16) <= 0) { attese.splice(attese.indexOf(a), 1); a.r(); }
      for (let i = 0; i < 6; i++) await null;
    }
    if (errore) throw errore;
    assert.ok(finita, 'la scena finisce');
    return t;
  };
  return { S, eroi, contro, gioca };
}
const bersagliDi = (id, eroi, contro) => ({ nemico: contro.slice(0, 1), tutti: contro, party: Object.values(eroi), coppia: [eroi.lui, eroi.lei], se: [eroi[DATI.ulti[id].di]] })[DATI.ulti[id].bersaglio];
const tavola = (id, { S, eroi, contro }) => { const tutti = DATI.ulti[id].di ? [eroi[DATI.ulti[id].di]] : [eroi.lui, eroi.lei], bersagli = bersagliDi(id, eroi, contro); return { G: S.regia, S, chi: tutti[0], tutti, b: bersagli[0], bersagli, m: { luce: 'calda', ...ASPETTO.mosse[id] } }; };

test('ogni ulti ha una scena sua, e chi la lancia ha i suoi colori nella presentazione', () => {
  for (const id of Object.keys(DATI.ulti)) assert.ok(ULTI[id], id);
  for (const id of Object.keys(DATI.personaggi)) assert.equal(ASPETTO.regia.presenta.tinte[id]?.length, 3, id);
});
test('ogni scena è di una mossa o di una ulti che esiste', () => {
  for (const id of Object.keys(ULTI)) assert.ok(id === 'comune' || DATI.ulti[id], id);
  const nemiche = Object.keys(DATI.azioniNemici), risposte = Object.keys(ASPETTO.mosse);
  for (const id of Object.keys(MOSSE)) assert.ok(DATI.skill[id] || nemiche.includes(id) || risposte.includes(id), id);
});
for (const formato of ['orizzontale', 'verticale']) for (const nemici of [1, 4]) for (const id of Object.keys(DATI.ulti))
  test(`${id}: la scena finisce, in ${formato} contro ${nemici}`, async () => {
    const s = stanza({ nemici, formato: ASPETTO.formati[formato].disponi(...ASPETTO.formati[formato].minimo) }), t = tavola(id, s), { fondale, scena } = ULTI[id] || ULTI.comune;
    suoni.length = 0;
    s.S.regia.apri(fondale(t.G, t));
    const durata = await s.gioca(scena(t));
    assert.ok(durata < 2200, `dura ${durata} ms`);
    for (const suono of suoni) assert.ok(RUMORI[suono], suono);
    assert.ok(t.tutti.every(a => a.x > t.G.vista.x && a.x < t.G.vista.destra), 'nessuno finisce fuori dallo schermo');
  });
test('una ulti senza una scena sua usa quella comune, con ogni luce', async () => {
  for (const luce of [...Object.keys(ASPETTO.regia.venti), 'altra']) for (const scossa of [0, 6]) {
    const s = stanza(), t = { ...tavola('frana', s), m: { luce, scossa } };
    s.S.regia.apri(ULTI.comune.fondale(t.G, t));
    await s.gioca(ULTI.comune.scena(t));
  }
});
test('chi esce a metà non si porta dietro niente', async () => {
  for (const id of Object.keys(DATI.ulti)) {
    const s = stanza(), t = tavola(id, s), G = s.S.regia;
    let finita = false;
    G.apri((ULTI[id] || ULTI.comune).fondale(G, t));
    (ULTI[id] || ULTI.comune).scena(t).then(() => { finita = true; });
    await s.gioca(s.S.pausa(400));
    G.togli();
    await s.gioca(s.S.pausa(4000));
    assert.ok(!finita && !G.pezzi.size && !G.copie.size && !G.cinema && !G.sfondo, id);
  }
});
test('con meno movimento niente lampi e niente sagome', async () => {
  const s = stanza({ fermi: true }), G = s.S.regia;
  G.negativo(0xffffff, 0);
  G.sagoma(s.eroi.lui, [0xffffff]);
  assert.equal(G.pezzi.size + G.copie.size, 0);
});
