// Chi cade resta a terra fino al guardiano o al riposo, e quanto si recupera tra uno scontro e l'altro: node --test prove/a-terra-regole.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')();
DATI.generali.restanoGiu = true;            // adesso è spento: queste prove tengono viva la regola di chi resta a terra
const R = creaRegole(DATI), ZONE = Object.keys(DATI.regioni), G = DATI.generali, DOPO = ['giardino', 'pozzo', 'mezzanino', 'casa', 'cima'];

function inZona(regione, buff = []) {
  const p = R.nuoviProgressi();
  for (const id of ZONE.slice(0, ZONE.indexOf(regione))) p.completate[id] = 1;
  p.reclute = ['chierica', 'pietra'];
  p.healer = 'chierica'; p.tank = 'pietra';
  const s = R.nuovaRun(1, p, false, regione);
  s.buff.push(...buff);
  return s;
}
// Vince lo scontro in corso con uno a terra e gli altri a metà vita
function vinci(s, giu = s.eroi[0].id) {
  if (s.fase === 'avanza') while (s.fase === 'avanza') R.avanza(s);
  if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
  while (s.fase === 'avanza') R.avanza(s);
  for (const e of s.eroi) Object.assign(e, { pv: e.id === giu ? 0 : Math.round(e.pvMax / 2), scudo: 0 });
  if (s.attore === giu) s.attore = s.eroi.find(e => e.pv > 0).id;
  for (const n of s.nemici) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, difesa: 0, attesa: 1e6, barra: DATI.nemici[n.tipo].barre || 1, faseDue: true });
  for (let i = 0; i < 40 && s.fase !== 'buff' && s.fase !== 'percorso'; i++) {
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (s.fase === 'parata') { R.risolviParata(s, 'perfetta'); continue; }
    R.esegui(s, DATI.personaggi[s.attore].skill[0], R.vivi(s.nemici)[0].id);
  }
}
const quota = e => e.pv / e.pvMax;

test('i numeri: 10% dal Giardino in poi, Stampede compresa, 25% prima; il riposo è al 40% ovunque', () => {
  for (const id of ZONE) assert.equal(DATI.regioni[id].recupero, DOPO.includes(id) ? 0.1 : undefined, id);
  assert.deepEqual([G.recuperoTraPiani, G.ritornoCaduti, G.curaRiposo, DATI.stampede.recupero, DATI.stampede.ritorno], [0.25, 0.25, 0.4, 0.1, 0.1]);
});

test('dopo uno scontro normale chi è caduto resta a terra, anche con Innesto, e gli altri recuperano', () => {
  for (const [regione, buff, parte] of [['arena', [], 0.25], ['arena', ['innesto'], 0.35], ['tribunale', [], 0.25]]) {
    const s = inZona(regione, buff);
    vinci(s);
    const prima = s.eroi.map(e => e.pvPrima / e.pvMax);
    s.eroi.forEach((e, i) => (i ? assert.ok(Math.abs(quota(e) - Math.min(1, prima[i] + parte)) < 0.01, `${regione} ${e.id} ${quota(e)}`) : assert.equal(e.pv, 0)));
  }
});

test('lo scontro dopo comincia con chi è a terra ancora a terra: niente turni, niente scudi o granito, e nessun calo di morale', () => {
  const s = inZona('arena');
  vinci(s, 'pietra');
  R.scegliBuff(s, s.offerta[0]);
  const giu = s.eroi.find(e => e.id === 'pietra');
  assert.equal(s.fase, 'avanza');
  assert.deepEqual([giu.pv, giu.scudo, giu.granito], [0, 0, 0]);
  assert.ok(s.eroi.every(e => !e.sconforto));
  for (let i = 0; i < 12 && s.fase !== 'sconfitta'; i++) {
    const ev = s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, 'perfetta') : (m => R.esegui(s, m.skill, m.bersaglio))(R.sceltaAutomatica(s));
    assert.ok(!ev.some(e => e.tipo === 'turno' && e.id === 'pietra'));
  }
  assert.equal(giu.pv, 0);
});

test('battuto il guardiano si rialza: tutta la vita nelle prime tre zone, 25% dal Castello', () => {
  for (const [regione, parte] of [['cripta', 1], ['arena', 1], ['castello', 0.25], ['tribunale', 0.25]]) {
    const s = inZona(regione);
    Object.assign(s, { piano: 4, fase: 'buff', offerta: ['tempra'] });
    R.scegliBuff(s, 'tempra');
    if (s.fase === 'percorso') R.scegliStrada(s, 0);
    assert.ok(R.pianoAttuale(s).raro, regione);
    vinci(s);
    assert.ok(Math.abs(quota(s.eroi[0]) - parte) < 0.01, `${regione} ${quota(s.eroi[0])}`);
  }
});

test('al riposo si rialza qualunque cosa si scelga: 40% riposando, la vita di ritorno della zona allenandosi', () => {
  for (const [regione, ritorno] of [['arena', 0.25], ['casa', 0.1]]) for (const cura of [true, false]) {
    const s = inZona(regione, ['tempra']);
    s.piano = 9; s.fase = 'riposo'; s.potenziati = [];
    for (const e of s.eroi) e.pv = Math.round(e.pvMax / 2);
    s.eroi[0].pv = 0;
    const allenabile = R.potenziabili(s)[0], altri = s.eroi.slice(1).map(quota);
    assert.ok(allenabile);
    assert.equal(R.riposa(s, 'potenzia', 'inesistente'), false);
    assert.equal(s.eroi[0].pv, 0);
    assert.ok(R.riposa(s, ...(cura ? ['cura'] : ['potenzia', allenabile])));
    assert.ok(Math.abs(quota(s.eroi[0]) - (cura ? 0.4 : ritorno)) < 0.01, `${regione} ${quota(s.eroi[0])}`);
    s.eroi.slice(1).forEach((e, i) => assert.ok(Math.abs(quota(e) - altri[i] - (cura ? 0.4 : 0)) < 0.01));
  }
});

test('nei Sotterranei si rialza solo dopo l\'ondata con il miniboss', () => {
  const p = R.nuoviProgressi();
  for (const k of Object.keys(p.vinti)) p.vinti[k] = 1;
  for (const [ondata, su] of [[4, false], [5, true]]) {
    const t = R.nuovaRun(3, p, false, 'cripta', ondata);
    t.vinti = { ...p.vinti };
    while (t.fase === 'avanza') R.avanza(t);
    t.eroi[0].pv = 0;
    if (t.attore === t.eroi[0].id) t.attore = t.eroi[1].id;
    for (const n of t.nemici) Object.assign(n, { pv: 1, scudo: 0, attesa: 1e6, barra: DATI.nemici[n.tipo].barre || 1 });
    for (let i = 0; i < 40 && t.fase !== 'bivio'; i++) {
      if (t.fase === 'azione') R.esegui(t, DATI.personaggi[t.attore].skill[0], R.vivi(t.nemici)[0].id); else R.avanza(t);
    }
    assert.equal(t.fase, 'bivio');
    assert.equal(t.eroi[0].pv > 0, su, `ondata ${ondata}`);
  }
});

test('una run salvata con qualcuno a terra a inizio scontro si riprende', () => {
  const p = R.nuoviProgressi();
  p.completate.cripta = 1;
  const s = R.iniziaRun(p, 7, false, 'fucina');
  vinci(s, 'lei');
  R.scegliBuff(s, s.offerta[0]);
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.ok(letto?.run);
  assert.equal(letto.run.eroi.find(e => e.id === 'lei').pv, 0);
});

test('la regola di adesso: chi cade si rialza dopo ogni scontro in tutte le zone, con il 25% o il 10%, e non c\'è niente da scegliere', () => {
  const gioco = require('./carica')();
  assert.equal(gioco.DATI.generali.restanoGiu, false);
  G.restanoGiu = false;
  try {
    for (const regione of ['cripta', 'arena', 'tribunale', 'mezzanino']) for (const piano of [1, 2]) {
      const s = inZona(regione);
      s.piano = piano;
      vinci(s);
      assert.ok(s.eroi.length && Math.abs(quota(s.eroi[0]) - (DOPO.includes(regione) ? 0.1 : 0.25)) < 0.01, `${regione} ${piano}: ${quota(s.eroi[0])}`);
      assert.equal(R.puoRialzare(s), false);
    }
  } finally { G.restanoGiu = true; }
});
