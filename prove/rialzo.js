// Prima del guardiano: un buff, o i caduti di nuovo in piedi e immuni a una mossa nemica: node --test prove/rialzo.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')();
DATI.generali.restanoGiu = true;            // adesso è spento: queste prove tengono viva la regola di chi resta a terra
const R = creaRegole(DATI), ZONE = Object.keys(DATI.regioni), { vita, colpi } = DATI.generali.rialzo;

function inZona(regione, seme = 1) {
  const p = R.nuoviProgressi();
  for (const id of ZONE.slice(0, ZONE.indexOf(regione))) p.completate[id] = 1;
  p.reclute = ['chierica', 'pietra'];
  p.healer = 'chierica'; p.tank = 'pietra';
  return R.nuovaRun(seme, p, false, regione);
}
// Vince lo scontro in corso con questi a terra
function vinci(s, giu = []) {
  for (let i = 0; i < 60 && !['buff', 'percorso', 'riposo', 'schieramento', 'vittoria', 'dimentica'].includes(s.fase); i++) {
    for (const e of s.eroi) Object.assign(e, { pv: giu.includes(e.id) ? 0 : e.pvMax });
    if (giu.includes(s.attore)) s.attore = s.eroi.find(e => e.pv > 0).id;
    for (const n of s.nemici) Object.assign(n, { pv: Math.min(n.pv, 1), scudo: 0, lastre: 0, difesa: 0, attesa: 1e6, barra: DATI.nemici[n.tipo].barre || 1, faseDue: true });
    if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'lato') R.scegliLato(s, 0);
    else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    else R.esegui(s, DATI.personaggi[s.attore].skill[0], R.vivi(s.nemici)[0].id);
  }
}
// Alla scelta dopo un piano, con questi a terra
function allaScelta(regione, piano, giu, premio = null) {
  const s = inZona(regione);
  Object.assign(s, { piano, premio });
  vinci(s, giu);
  return s;
}
const uno = (s, id) => s.eroi.find(e => e.id === id);

test('i numeri: 10% di vita e una mossa', () => assert.deepEqual([vita, colpi], [0.1, 1]));

test('si può scegliere solo prima del guardiano e solo con qualcuno a terra', () => {
  for (const [piano, giu, si] of [[3, ['lei'], false], [4, ['lei'], true], [4, [], false], [6, ['lei'], false]]) {
    const s = allaScelta('arena', piano, giu);
    assert.equal(s.fase, 'buff');
    assert.equal(R.puoRialzare(s), si, `piano ${piano}`);
    assert.equal(R.rialzaCaduti(s), si);
    assert.equal(uno(s, 'lei').pv > 0, si || !giu.length);
  }
});

test('rialzare: tutti i caduti al 10%, nessun buff, e nello scontro col guardiano hanno l\'immunità', () => {
  const s = allaScelta('castello', 4, ['lei', 'pietra']);
  assert.ok(R.rialzaCaduti(s));
  assert.equal(s.buff.length, 0);
  assert.ok(R.pianoAttuale(s).raro);
  for (const id of ['lei', 'pietra']) { const e = uno(s, id); assert.deepEqual([e.pv, e.intoccabile], [Math.round(e.pvMax * vita), 1]); }
  assert.ok(['lui', 'chierica'].every(id => uno(s, id).intoccabile === 0));
  assert.equal(R.rialzaCaduti(s), false);
});

test('con il buff restano a terra', () => {
  const s = allaScelta('castello', 4, ['lei']), id = s.offerta[0];
  assert.ok(R.scegliBuff(s, id));
  assert.deepEqual([s.buff, uno(s, 'lei').pv, uno(s, 'lei').intoccabile], [[id], 0, 0]);
});

test('la strada dell\'oro: o l\'oro o i caduti, e senza nessuno a terra l\'oro arriva da solo', () => {
  const oro = DATI.regioni.osservatorio.oroPiani[3], strada = oro * DATI.strade.oro;
  const liscio = allaScelta('osservatorio', 4, [], 'oro');
  assert.deepEqual([liscio.fase, liscio.guadagni.oroPiani], ['percorso', oro + strada]);
  const tiene = allaScelta('osservatorio', 4, ['lei'], 'oro');
  assert.deepEqual([tiene.fase, tiene.offerta, R.puoRialzare(tiene), tiene.guadagni.oroPiani], ['buff', [], true, oro]);
  assert.ok(R.scegliBuff(tiene));
  assert.deepEqual([tiene.fase, tiene.guadagni.oroPiani, uno(tiene, 'lei').pv], ['percorso', oro + strada, 0]);
  const rialza = allaScelta('osservatorio', 4, ['lei'], 'oro');
  assert.ok(R.rialzaCaduti(rialza));
  assert.deepEqual([rialza.fase, rialza.piano, rialza.guadagni.oroPiani, uno(rialza, 'lei').intoccabile], ['avanza', 5, oro, 1]);
});

test('in Casa si rinuncia al buff della porta', () => {
  for (const rialza of [true, false]) {
    const s = inZona('casa'), porta = 'tempra';
    if (s.fase === 'percorso') R.scegliStrada(s, 0);
    Object.assign(s, { piano: 4, porta });
    vinci(s, ['pietra']);
    assert.deepEqual([s.fase, s.offerta, s.porta], ['buff', [porta], null]);
    assert.ok(rialza ? R.rialzaCaduti(s) : R.scegliBuff(s, porta));
    assert.deepEqual([s.buff.includes(porta), uno(s, 'pietra').pv > 0], [!rialza, rialza]);
  }
});

// Il guardiano contro la squadra, con un solo nemico in campo che fa la mossa voluta
function colGuardiano(regione = 'castello') {
  const s = allaScelta(regione, 4, ['lei']);
  R.rialzaCaduti(s);
  s.nemici.length = 1;
  Object.assign(s.nemici[0], { attesa: 0.001, mira: 'lei', faseDue: false });
  uno(s, 'lui').guardia = 0;
  for (const e of s.eroi) if (e.id !== 'lei') e.pv = e.pvMax = 1e6;   // nessun altro cade
  return s;
}
const colpisce = (s, azione) => {
  const n = s.nemici[0], schema = DATI.nemici[n.tipo], prima = { ...schema };
  Object.assign(schema, { schema: [azione], fase2: undefined, atti: undefined });
  try { const prevista = R.previsioni(s)[n.id], ev = []; Object.assign(n, { turni: 0 }); ev.push(...R.avanza(s)); return { prevista, ev }; } finally { for (const k of Object.keys(schema)) if (!(k in prima)) delete schema[k]; Object.assign(schema, prima); }
};

test('la prima mossa nemica non fa niente, la seconda arriva intera, e le previsioni lo sanno', () => {
  const s = colGuardiano(), lei = uno(s, 'lei'), pv = lei.pv;
  const { prevista, ev } = colpisce(s, 'palata');
  assert.ok(prevista.colpi.length > 1);
  const suo = prevista.colpi.find(c => c.id === 'lei');
  assert.deepEqual([suo.danno, suo.cade, suo.intoccabile], [0, false, true]);
  assert.deepEqual([lei.pv, lei.intoccabile, lei.sconforto], [pv, 0, 0]);
  assert.ok(ev.some(e => e.tipo === 'intoccato' && e.id === 'lei') && !ev.some(e => e.tipo === 'danno' && e.id === 'lei'));
  assert.ok(ev.some(e => e.tipo === 'danno' && e.id !== 'lei'));
  while (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  s.nemici[0].attesa = 0.0001; s.fase = 'avanza';
  const dopo = colpisce(s, 'palata');
  assert.ok(dopo.prevista.colpi.find(c => c.id === 'lei').danno > 0);
  assert.ok(dopo.ev.some(e => e.tipo === 'danno' && e.id === 'lei'));
});

test('anche rallentamenti e scottature si fermano, e chi è immune non apre la parata', () => {
  const s = colGuardiano(), lei = uno(s, 'lei');
  colpisce(s, 'pioggiaMonete');
  assert.deepEqual([lei.scotta, lei.intoccabile], [0, 0]);
  assert.ok(uno(s, 'lui').scotta > 0);
});

test('a fine scontro l\'immunità non usata finisce, e la run salvata la conserva', () => {
  const p = R.nuoviProgressi();
  p.completate.cripta = 1;
  const s = R.iniziaRun(p, 7, false, 'fucina');
  s.piano = 4;
  vinci(s, ['lei']);
  const aperta = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.ok(aperta?.run && R.puoRialzare(aperta.run));
  assert.ok(R.rialzaCaduti(s));
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.equal(letto.run.eroi.find(e => e.id === 'lei').intoccabile, 1);
  const vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  vecchio.versione = 62; for (const e of vecchio.run.eroi) delete e.intoccabile;
  assert.equal(R.leggiSalvataggio(JSON.stringify(vecchio)).run.eroi[0].intoccabile, 0);
  vinci(s);
  assert.ok(s.eroi.every(e => !e.intoccabile));
});

test('una strada dell\'oro lasciata a metà della scelta si riprende', () => {
  const p = R.nuoviProgressi();
  for (const id of ZONE.slice(0, ZONE.indexOf('osservatorio'))) p.completate[id] = 1;
  const s = R.iniziaRun(p, 5, false, 'osservatorio');
  if (s.fase === 'percorso') R.scegliStrada(s, 0);
  Object.assign(s, { piano: 4, premio: 'oro' });
  vinci(s, ['lei']);
  assert.deepEqual([s.fase, s.offerta], ['buff', []]);
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s))?.run);
});

test('John non si mette davanti a Jane finché è immune', () => {
  const s = colGuardiano(), lui = uno(s, 'lui'), pv = lui.pv;
  lui.guardia = 1; uno(s, 'lei').attira = 1;
  const { prevista } = colpisce(s, 'mazzata');
  assert.deepEqual([prevista.colpi.map(c => c.id), prevista.alPostoDi], [['lei'], null]);
  assert.deepEqual([lui.pv, lui.guardia, uno(s, 'lei').intoccabile], [pv, 1, 0]);
});
