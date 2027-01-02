// Gli scudi dell'Osservatorio nelle zone a due squadre: node --test prove/scudi.js
const test = require('node:test');
const assert = require('node:assert/strict');
const carica = require('./carica');
const { DATI, TESTI, creaRegole } = carica(), R = creaRegole(DATI);
const ZONE = ['giardino', 'pozzo'];
const tutti = zona => [...new Set(DATI.regioni[zona].piani.flatMap(p => (p.mete || []).flat().flatMap(g => g.nemici)))];

function pronti(R, zona) {
  const p = R.nuoviProgressi(), id = Object.keys(DATI.regioni);
  for (const r of id.slice(0, id.indexOf(zona))) p.completate[r] = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(k => DATI.personaggi[k].arrivo);
  for (const r of p.reclute.filter(k => k !== 'assassino')) R.scegliRecluta(p, r);
  Object.assign(p, { oro: 1e7, quest: 3 });
  require('./carica').sede(R, p);
  p.ingaggi = [...R.capitoli];
  for (const k of Object.keys(DATI.gilda.personaggi)) R.arruola(p, k);
  return p;
}
function dentro(zona, piano, meta, R1 = R, seme = 7, gruppo = null) {
  const s = R1.iniziaRun(pronti(R1, zona), seme, false, zona), due = DATI.regioni[zona].piani[piano - 1].mete;
  s.piano = piano; s.fase = 'schieramento';
  s.schiera.gruppi = due.map((_, i) => due.slice(0, i).flat().length);
  if (gruppo !== null) s.schiera.gruppi[meta] = gruppo;
  s.schiera.meta = meta;
  R1.entraMeta(s);
  return s;
}

test('nelle zone 8 e 9 ogni nemico, guardiano e boss ha uno scudo, e la luce che torna', () => {
  for (const zona of ZONE) for (const id of tutti(zona)) assert.ok(DATI.nemici[id].cupola > 0 && DATI.nemici[id].riverbero > 0, id);
});

test('lo scudo c\'è da subito, su ogni piano e in ogni metà', () => {
  for (const zona of ZONE) DATI.regioni[zona].piani.forEach((p, i) => (p.mete || []).forEach((_, meta) => {
    const s = dentro(zona, i + 1, meta);
    for (const n of s.nemici) { assert.ok(n.scudo > 0, `${zona} ${i + 1}.${meta} ${n.tipo}`); assert.equal(n.scudo, R.scudoMassimo(s, n)); }
  }));
});

test('ha uno scudo anche l\'animale che prende il posto di un nemico: grande come quelli del gruppo, senza vita in più', () => {
  const D2 = structuredClone(DATI);
  for (const zona of ZONE) for (const id of tutti(zona)) D2.nemici[id].cupola = 0;
  const senza = creaRegole(D2), passa = id => 1 - (DATI.nemici[id].difesa || 0) * (1 - DATI.generali.difesaAperta);
  for (const zona of ZONE) DATI.animali.tipi.forEach((tipo, i) => {
    const { gruppi } = { gruppi: DATI.regioni[zona].piani[0].mete.flat() }, numero = (i + 1) * gruppi.length;
    const s = dentro(zona, 1, 0, R, 7, numero), n = s.nemici.find(x => x.tipo === tipo), m = dentro(zona, 1, 0, senza, 7, numero).nemici.find(x => x.tipo === tipo);
    const media = gruppi[0].nemici.reduce((t, x) => t + DATI.nemici[x].cupola / passa(x), 0) / gruppi[0].nemici.length * passa(tipo) * gruppi[0].vita * (R.pianiDi(zona)[0].torre?.vita ?? 1) * DATI.generali.guscio.vita;   // nella prima metà c'è il guscio
    assert.ok(Math.abs(n.scudo / media - 1) < 0.001, `${zona} ${tipo} ${n.scudo} ${media}`);
    assert.equal(n.scudo, R.scudoMassimo(s, n));
    assert.equal(n.pvMax, m.pvMax);
    assert.ok(DATI.nemici[tipo].riverbero > 0);
  });
});

test('nell\'Osservatorio gli animali restano senza scudo', () => {
  const p = pronti(R, 'osservatorio'), s = R.iniziaRun(p, 7, false, 'osservatorio');
  assert.ok(!DATI.animali.scudati.includes('osservatorio'));
  s.gruppo = DATI.regioni.osservatorio.piani[0].gruppi.length;
  assert.equal(R.scudoMassimo(s, { tipo: 'randagio' }), 0);
});

test('una mossa forte che non rompe lo scudo brucia tutta la squadra, e lo scudo torna intero', () => {
  for (const zona of ZONE) {
    const s = dentro(zona, 1, 0), n = s.nemici[0], lui = s.eroi.find(e => e.id === 'lui');
    Object.assign(s, { fase: 'azione', attore: 'lui', punti: 5 });
    n.immune = null;
    lui.attacco = 1000;                                   // un colpo piccolo: non rompe niente
    const skill = R.dati.personaggi.lui.skill.find(k => R.dati.skill[k].costo > 0 && !R.blocco(s, k)), prima = s.eroi.map(e => e.pv + e.scudo);
    assert.equal(R.esitoColpo(s, skill, n), 'regge');
    R.esegui(s, skill, n.id);
    assert.equal(n.pv, n.pvMax);
    assert.equal(n.scudo, R.scudoMassimo(s, n));
    s.eroi.forEach((e, i) => assert.ok(e.pv + e.scudo < prima[i], e.id));
  }
});

test('a ogni barra di vita nuova lo scudo torna su, e i boss lo rialzano', () => {
  for (const id of ['spaventapasseri', 'orso', 'verricello', 'riflesso', 'custode']) assert.ok(DATI.nemici[id].barre > 1, id);
  const { giardiniera, custode } = DATI.nemici;
  assert.ok(giardiniera.schema.includes('rialzaSe') && giardiniera.fase2.schema.includes('rialzaSe'));
  assert.ok(custode.atti.every(a => a.includes('rialzaSe')));
});

test('la pagina prima del piano dice quanto è grande lo scudo', () => {
  for (const zona of ZONE) {
    const s = R.iniziaRun(pronti(R, zona), 7, false, zona), qui = R.mete(s)[0];
    assert.ok(qui.nemici.every(n => n.scudo > 0));
    R.entraMeta(s);
    assert.deepEqual(s.nemici.map(n => n.scudo), qui.nemici.map(n => n.scudo));
  }
});

test('le due zone dicono che ci sono gli scudi, in inglese e in italiano', () => {
  for (const [l, parola] of [['en', /shield/i], ['it', /scud/i]]) for (const zona of ZONE) assert.match(TESTI[l].regioni[zona].testo, parola);
});
