// La gilda nelle pagine e nel pannello: icone dei nodi, clausole, nomi delle mosse, ulti con un minimo. node --test prove/pagine-gilda.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, Partita } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const LINGUE = Object.keys(TESTI), SEI = Object.keys(DATI.gilda.personaggi), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const larga = testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0);
function finita(p) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.oro = 1e6; p.quest = 3;
  R.costruisciGilda(p);
  for (const id of SEI) assert.ok(R.arruola(p, id));
  return p;
}
const pagina = (disegna, prepara = () => {}, lingua = 'it') => { const S = schermata(lingua, 1280, 720, disegna); finita(S.partita.progressi); prepara(S); S.rifai(); return S; };

test('ogni nodo grande della gilda ha la sua icona', () => {
  const S = pagina(() => {});
  for (const id in DATI.gilda.nodi) { const nome = S.iconaNodo(id); assert.notEqual(nome, 'altro', id); assert.ok(ASPETTO.icone.nomi.includes(nome), nome); }
});
test('il negozio non parla dei pezzi unici a chi non ne può avere', () => {
  for (const [ramo, attesi] of [['lui', true], ['vera', false]]) {
    const S = pagina(s => s.negozio(s.corpo, s.partita), s => { s.ramo = ramo; });
    assert.equal(S.corpo.scritte.some(t => t.t.includes('unici')), attesi, ramo);
  }
});
test('le clausole non valgono per la gilda, e il pulsante sparisce', () => {
  const pulsanti = conGilda => pagina(s => s.torre(s.corpo, s.partita), s => { Object.assign(s, { conGilda, regioneScelta: 'arena', torreVista: { setViewport() {}, setVisible() {}, ignore() {} }, quadro: { mostra: () => [] } }); s.partita.scoperte = Object.keys(DATI.regioni); }).cornice.pulsanti.map(b => b.t);
  assert.ok(pulsanti(false).some(t => t.startsWith(TESTI.it.villaggio.clausoleTitolo)));
  assert.ok(!pulsanti(true).some(t => t.startsWith(TESTI.it.villaggio.clausoleTitolo)));
});
test('la pagina del mancante sta nello schermo e usa tutta la larghezza in orizzontale', () => {
  const S = pagina(s => s.gilda(s.corpo, s.partita), s => { s.partita.progressi.quest = 0; s.partita.progressi.gilda = SEI.filter(id => id !== 'juan'); s.ramo = 'juan'; });
  assert.ok(S.corpo.scritte.some(t => t.t === S.partita.t('grafica.quest.capitano')));
  for (const t of S.corpo.scritte) assert.ok(t.x + t.l <= S.partita.stanza.formato.largo - ASPETTO.scheda.lato - 8, t.t);
});

const mossaDi = id => R.dati.skill[id] || R.dati.ulti[id];
const D = R.dati, Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'aspettoDi', 'mossaDi', 'Controller', 'Phaser', leggi('mattoni.js') + leggi('stati.js') + require('./pannello') + '; return Pannello;')(ASPETTO, D, D, R, TESTI, id => ASPETTO.unita[id], mossaDi, { modo: 'tasti' }, { TintModes: {} });
const FORMATI = [['orizzontale', [[640, 360], [720, 400], [851, 424], [1280, 720]]], ['verticale', [[360, 640], [412, 915]]]];
for (const [formato, misure] of FORMATI) for (const [largo, alto] of misure) test(`nomi delle mosse in sei, ${largo}x${alto}`, () => {
  const F = ASPETTO.formati[formato].disponi(largo, alto), pr = finita(R.nuoviProgressi()), stato = R.iniziaGilda(pr, 7, 'arena', SEI);
  for (const lingua of LINGUE) for (const eroe of stato.eroi) {
    const scritte = [], niente = () => {}, p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: pr, stato, scelta: null, vista: new Map(stato.eroi.map(e => [e.id, e])) });
    Object.defineProperty(p, 'mioTurno', { value: false }); p.squadra = p.squadraNuova();
    const P = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato: F }, fondo: { fillStyle: niente, fillRect: niente }, scheda: niente, icona: niente, larga,
      mosse: () => D.personaggi[eroe.id].skill, testo(x, y, t) { if (t) scritte.push({ x, y, l: larga(t), t }); } });
    const { posti, largo: l, alto: a } = P.comandi().skill;
    P.disegnaSkill();
    for (const q of scritte) {
      assert.ok(posti.some(([x, y]) => q.x >= x + 2 && q.x + q.l <= x + l - 1 && q.y >= y && q.y + 11 <= y + a), `${lingua} "${q.t}" esce dal pulsante`);
      for (const k of scritte) if (k !== q && Math.abs(k.y - q.y) < 10) assert.ok(k.x + k.l <= q.x || q.x + q.l <= k.x, `${lingua} "${q.t}" e "${k.t}" si toccano`);
    }
  }
});
test('nella striscia di una ulti niente esce, e la tacca del minimo non passa sopra al numero', () => {
  const pr = finita(R.nuoviProgressi()), stato = R.iniziaGilda(pr, 7, 'arena', SEI), juan = stato.eroi.find(e => e.id === 'juan');
  stato.fase = 'azione';
  for (const lingua of LINGUE) for (const l of [53, 56, 64, 85, 104, 174]) for (const energia of [0, 7, 40, 60, 100]) {
    const scritte = [], tacche = [], niente = () => {}, p = Object.assign(Object.create(Partita.prototype), { lingua, auto: false, progressi: pr, stato, scelta: null, vista: new Map([['juan', { ...juan, energia }]]) });
    juan.energia = energia; p.squadra = p.squadraNuova();
    const P = Object.assign(Object.create(Pannello.prototype), { partita: p, fondo: { fillStyle: niente, fillRect: (x, y, w, h) => { if (h === 5) tacche.push({ x, y, h }); } }, scheda: niente, bordoUlti: niente, larga,
      icona: (x, y) => { scritte.push({ x, y, l: 13, a: 13 }); const o = { setTint: () => o, setTintMode: () => o, setAlpha: () => o }; return o; }, testo(x, y, t) { if (t) scritte.push({ x, y, l: larga(t), a: 11, t }); } });
    P.disegnaPropria('juan', 'carica', 0, 0, l, 27);
    assert.equal(tacche.length, 1);
    for (const q of scritte) {
      assert.ok(q.x >= 2 && q.x + q.l <= l - (R.bloccoUlti(stato, 'carica') ? 2 : 16), `${lingua} largo ${l}, energia ${energia}: "${q.t}" esce`);
      for (const t of tacche) assert.ok(t.x < q.x || t.x >= q.x + q.l || t.y + t.h <= q.y || t.y >= q.y + q.a, `largo ${l}, energia ${energia}`);
      for (const k of scritte) if (k !== q) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `largo ${l}, energia ${energia}: si toccano`);
    }
  }
});
