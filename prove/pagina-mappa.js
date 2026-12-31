// La pagina della mappa: tutto si legge e niente esce dal suo posto, in ogni formato e in ogni momento, e si sceglie dove andare: node --test prove/pagina-mappa.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Valute, Quest, schermata, dentro } = require('./schermata'), D = R.dati, ZONE = Object.keys(D.regioni), LINGUE = Object.keys(TESTI);
const leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8'), FORMATI = [[640, 360], [851, 400], [934, 461], [1276, 636], [1920, 1000], [360, 640], [412, 747], [540, 990]];
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto }), nomi = ['ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Quest', 'Valute', 'Phaser'];
const { Borgo, Luoghi, siToccano } = new Function(...nomi, ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js', 'carro.js', 'segui-quest.js', 'luoghi.js'].map(leggi).join('\n') + '; return { Borgo, Luoghi, siToccano };')(ASPETTO, DATI, D, R, TESTI, Quest, Valute, { Scene: class {} });
global.siToccano = siToccano;

const INDIZI = Object.keys(ASPETTO.borgo.indizi), TUTTE = [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate].filter(s => !['pista', 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra', ...INDIZI].includes(s)), gilda = p => { p.gilda = Object.keys(DATI.gilda.personaggi); };
const MOMENTI = { inizio: [0, []], cimitero: [2, ['cimitero']], cantiere: [7, TUTTE], tutto: [ZONE.length, TUTTE, p => { gilda(p); p.stampede.vinte = 1; p.liberato = 'lui'; }], becchino: [9, [...TUTTE, 'pista', ...INDIZI, 'sepolti'], p => { gilda(p); p.stampede.vinte = 1; }] };
function apri(lingua, largo, alto, momento = 'tutto', { area = null, luogo = null, tocco = alto > largo } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo]?.(S.corpo, S.partita), {}, tocco), p = S.partita, [n, scene, altro = () => {}] = MOMENTI[momento];
  for (const id of ZONE.slice(0, n)) { p.progressi.completate[id] = 1; for (const c of Quest.capiDi(id)) { p.progressi.vinti[c] = 1; p.progressi.bestiario.volte[c] = 1; } }
  altro(p.progressi); p.scene = [...scene];
  const b = p.borgo = Object.assign(Object.create(Borgo.prototype), { partita: p, nome: 'borgo', gente: [], dito: { matches: tocco }, capo_: null, gruppo: [{ id: 'lui', x: 13, y: 14, px: 216, py: 238 }], andati: [], vaiAlLuogo(...x) { this.andati.push(x); } });
  b.mappa = b.mappaOra('borgo');
  b.gente = [...b.mappa.gente, ...b.gentePassante('borgo')];
  S.textures = { getFrame: () => ({ width: 32, height: 40 }) };
  Object.assign(S, { base: 'villaggio', dallaPausa: false, parte: area, luogoVisto: luogo, luogo: 'mappa' });
  S.rifai();
  return S;
}
const casi = function* () { for (const momento of Object.keys(MOMENTI)) { const b = apri('it', 640, 360, momento).partita.borgo; for (const area of b.areeNote()) yield { momento, area, luoghi: b.luoghiDi(area) }; } };

test('ogni luogo ha un nome e un testo, e ogni area un nome e un\'icona, in tutte e due le lingue', () => {
  for (const lingua of LINGUE) for (const area of Luoghi.AREE) {
    const { voci } = TESTI[lingua].grafica.mappa;
    assert.ok(TESTI[lingua].grafica.luoghi[area] && ASPETTO.icone.nomi.includes(ASPETTO.mappa.aree[area]), area);
    for (const id of Object.keys(Luoghi.VOCI[area])) assert.ok(id === 'tomba' ? typeof voci[area].tomba === 'string' : voci[area][id]?.length === 2, `${lingua} ${area}/${id}`);
  }
});
for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) test(`${largo}x${alto} ${lingua}: niente esce e niente si copre, qualunque luogo si legga`, () => {
  for (const { momento, area, luoghi } of casi()) for (const { id } of luoghi) for (const tocco of alto > largo ? [true] : [false, true]) {
    const S = apri(lingua, largo, alto, momento, { area, luogo: id, tocco }), { cornice: c, corpo: f } = S, chi = `${momento} ${area}/${id}`, [nome, testo] = S.paroleLuogo(luoghi.find(l => l.id === id)), T = TESTI[lingua].grafica.mappa;
    assert.equal(S.luogoVisto, id);
    for (const t of [...c.scritte, ...f.scritte]) assert.ok(t.x >= 0 && t.x + t.l <= largo, `${chi}: "${t.t}" esce di lato`);
    for (const t of c.scritte) assert.ok(t.y >= 0 && t.y + t.a <= alto, `${chi}: "${t.t}" esce dallo schermo`);
    for (const [i, q] of c.scritte.entries()) for (const o of c.scritte.slice(i + 1)) assert.ok(!siToccano(q, o), `${chi}: "${q.t}" sopra a "${o.t}"`);
    // Il riquadro di quello scelto: si legge tutto, sopra al pulsante
    const vai = c.pulsanti.find(b => b.t === T.vai), righe = c.scritte.filter(t => t.x >= vai.x && t.x < vai.x + vai.l && t.y < vai.y && t.y > vai.y - 130), letto = righe.map(t => t.t).join(' ');
    assert.ok(vai.y + vai.a <= alto - 8 && letto.includes(testo), `${chi}: "${letto}"`);
    for (const t of righe) assert.ok(t.y + t.a <= vai.y - (tocco ? 0 : 6), `${chi}: "${t.t}" finisce sotto al nome del tasto`);
    assert.ok(c.scritte.some(t => nome.startsWith(t.t.replace(/\.+$/, '').trim())), `${chi}: manca il nome`);
    // Un segno e una riga per ogni luogo
    const elenco = f.tocchi.filter(t => t.elenco), segni = c.tocchi.filter(t => t.elenco);
    assert.deepEqual(elenco.map(t => t.elenco[1]).sort(), luoghi.map(l => l.id).sort(), chi);
    assert.deepEqual(segni.map(t => t.elenco[1]).sort(), luoghi.map(l => l.id).sort(), chi);
    for (const [i, q] of elenco.entries()) for (const o of elenco.slice(i + 1)) assert.ok(!siToccano(q, o), chi);
    assert.doesNotMatch([...c.scritte, ...f.scritte].map(t => t.t).join(' '), /undefined|\{|NaN|null|\[object|grafica\./, chi);
  }
});
test('toccare un segno o una riga lo fa leggere, il pulsante ci porta, e M chiude', () => {
  const S = apri('it', 934, 461), { borgo } = S.partita;
  S.vai = x => { S.andato = x; };
  S.corpo.tocchi.find(t => t.elenco?.[1] === 'fabbro').azione();
  assert.equal(S.luogoVisto, 'fabbro');
  S.cornice.tocchi.find(t => t.elenco?.[1] === 'albero').azione();
  assert.equal(S.luogoVisto, 'albero');
  S.prendiUlti();
  assert.deepEqual(borgo.andati, [['borgo', 'albero']]);
  S.apriParte(1);
  assert.equal(S.parte, 'cimitero');
  const e = { key: 'm' };
  S.indietro = () => { S.andato = 'indietro'; };
  S.tastoMappa(e);
  assert.equal(S.andato, 'indietro'); assert.equal(S.tasto, e, 'il borgo non la riapre con lo stesso tasto');
});
test('appena aperta si legge dove porta la quest seguita, nell\'area in cui si è', () => {
  const S = apri('it', 934, 461, 'inizio');
  assert.equal(S.parte, 'borgo'); assert.equal(S.luogoVisto, 'torre');
  assert.equal(S.cornice.scritte.filter(t => t.t === 'Siete qui').length, 1);
});
