// Zone 8 e 9: nella prima metà di ogni piano i nemici ignorano quasi tutto il danno, tranne quello delle reazioni. node --test prove/guscio.js
const test = require('node:test');
const assert = require('node:assert/strict');
const carica = require('./carica');
const { DATI, creaRegole } = carica(), R = creaRegole(DATI), { ignora } = DATI.generali.guscio;
const ZONE = ['giardino', 'pozzo'];

function pronti(zona) {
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
function dentro(zona, piano, meta, prima = 'storia') {
  const p = pronti(zona), s = R.iniziaRun(p, 7, false, zona), due = DATI.regioni[zona].piani[piano - 1].mete;
  s.piano = piano;
  s.schiera.prima = prima;
  s.schiera.gruppi = due.map((_, i) => due.slice(0, i).flat().length);
  s.schiera.meta = meta;
  R.entraMeta(s);
  for (const n of s.nemici) n.immune = null;
  return s;
}
const tocca = (s, id, punti = 5) => Object.assign(s, { fase: 'azione', attore: id, punti });
const senza = (s, f) => { const copia = JSON.parse(JSON.stringify(s)); for (const n of copia.nemici) delete n.guscio; return f(copia); };
const quinto = (piena, ridotta) => assert.ok(Math.abs(ridotta - piena * (1 - ignora)) <= 1, `${ridotta} contro ${piena}`);

test('ce l\'hanno i nemici della prima metà dei piani normali, e nessun altro', () => {
  assert.equal(ignora, 0.8);
  for (const zona of ZONE) {
    const piani = DATI.regioni[zona].piani, raro = piani.findIndex(p => p.raro) + 1;
    for (const n of [1, 4, 8]) {
      assert.ok(dentro(zona, n, 0).nemici.every(x => x.guscio));
      assert.ok(dentro(zona, n, 1).nemici.every(x => !x.guscio));
    }
    for (const n of [raro, piani.length]) assert.ok(dentro(zona, n, 0).nemici.every(x => !x.guscio), 'guardiani e boss no');
  }
});
test('un colpo normale arriva a un quinto, sulla vita e sullo scudo, e le previsioni lo sanno', () => {
  const s = dentro('giardino', 1, 0), n = s.nemici[0];
  tocca(s, 'lui');
  quinto(senza(s, c => R.dannoPrevisto(c, 'fendente', c.nemici[0])), R.dannoPrevisto(s, 'fendente', n));
  for (const scudo of [0, n.scudo]) {
    const perde = s => { const [n] = s.nemici, ev = []; Object.assign(n, { scudo, pv: n.pvMax }); R.ferisci(s, n, 5000, ev); return n.pvMax - n.pv + scudo - n.scudo; };
    quinto(senza(s, perde), perde(JSON.parse(JSON.stringify(s))));
  }
});
test('anche il danno puro, come il conto di Elio, si ferma lì', () => {
  const s = dentro('giardino', 1, 0), n = s.nemici[0];
  n.scudo = 0;
  const pv = n.pv;
  R.ferisci(s, n, 5000, [], { vero: true });
  assert.equal(pv - n.pv, 1000);
});
test('il danno di una reazione passa intero, quando arriva e nelle previsioni', () => {
  const s = dentro('giardino', 1, 0, 'gilda'), n = s.nemici[0], { personaggi } = R.dati;
  const eroe = s.eroi.find(e => personaggi[e.id].elemento === 'acqua'), mossa = personaggi[eroe.id].skill[0];
  tocca(s, eroe.id);
  n.traccia = 'fuoco';
  const danni = s => R.reazioniPreviste(s, mossa, [s.nemici[0]]).flatMap(r => r.colpi.map(c => c.danno));
  assert.ok(danni(s)[0] > 0);
  assert.deepEqual(danni(s), senza(s, danni));
  // La mossa intera: il colpo si riduce, la reazione no
  const colpo = R.dannoPrevisto(s, mossa, n), insieme = R.dannoIntero(s, mossa, n);
  assert.ok(Math.abs(insieme - colpo - danni(s)[0]) <= 1, `${insieme} ${colpo} ${danni(s)[0]}`);
  const ev = R.esegui(s, mossa, n.id), reazione = ev.filter(e => e.tipo === 'danno' && e.id === n.id && e.reazione).reduce((t, e) => t + e.valore + e.assorbito, 0);
  assert.ok(reazione > colpo, `${reazione} contro ${colpo}`);
});
test('il Rogo passa intero a ogni turno, le spore no, e chi guarda la vita che resta lo sa', () => {
  for (const [campo, intero] of [['rogo', true], ['spore', false]]) {
    const s = dentro('giardino', 1, 0, 'gilda'), dopo = s => {
      const [n] = s.nemici;
      Object.assign(n, { scudo: 0, ...(campo === 'rogo' ? { rogo: 5000, rogoTurni: 3 } : { spore: 2 }) });
      for (const x of [...s.eroi, ...s.nemici]) x.attesa = 50;
      Object.assign(n, { attesa: 0 });
      Object.assign(s, { fase: 'avanza', attore: null });
      return R.avanza(s).filter(e => e.tipo === 'danno' && e.id === n.id).reduce((t, e) => t + e.valore, 0);
    };
    const piena = senza(s, dopo), ora = dopo(s);
    assert.ok(piena > 0, campo);
    if (intero) assert.equal(ora, piena); else quinto(piena, ora);
  }
});
test('il salvataggio la tiene, e la pagina prima del piano la dice', () => {
  for (const zona of ZONE) {
    const p = pronti(zona), s = R.iniziaRun(p, 7, false, zona);
    assert.deepEqual(R.mete(s).map(m => m.guscio), [true, false]);
    R.entraMeta(s);
    const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.ok(letto.run.nemici.every(n => n.guscio));
    for (const n of s.nemici) delete n.guscio;      // una run cominciata prima che ci fosse
    assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run);
  }
});
test('sotto al guscio c\'è meno vita e meno scudo, com\'è scritto prima di entrare', () => {
  for (const zona of ZONE) {
    const s = R.iniziaRun(pronti(zona), 7, false, zona), [prima] = R.mete(s);
    R.entraMeta(s);
    assert.deepEqual(s.nemici.map(n => [n.pvMax, n.scudo]), prima.nemici.map(n => [n.pv, n.scudo]));
    const g = DATI.regioni[zona].piani[0].mete[0][s.gruppo % DATI.regioni[zona].piani[0].mete.flat().length];
    if (g.nemici.includes(s.nemici[0].tipo)) assert.equal(s.nemici[0].pvMax, Math.round(DATI.nemici[s.nemici[0].tipo].vita * g.vita * (R.pianiDi(zona)[0].torre?.vita ?? 1) * DATI.generali.guscio.vita));
  }
});
test('nei Sotterranei si scende con una squadra sola, e il guscio non c\'è', () => {
  const p = pronti('pozzo');
  for (const k in p.vinti) p.vinti[k] = 1;
  for (let seme = 0; seme < 12; seme++) assert.ok(R.iniziaOndate(p, seme, 'giardino').nemici.every(n => !n.guscio));
});
