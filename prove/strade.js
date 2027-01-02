// Prove delle strade dell'Osservatorio: node --test prove/strade.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
const R = creaRegole(DATI), { quante, oro, minimo, categorie } = DATI.strade, ZONA = DATI.regioni.osservatorio;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda

function progressi(compagni = ['chierica', 'pietra', 'fuochista']) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  p.completate.osservatorio = 0;
  p.reclute = [...compagni];
  for (const id of compagni) p[DATI.personaggi[id].ruolo] = id;
  return p;
}
const inizia = (seme = 1, regione = 'osservatorio', p = progressi()) => R.iniziaRun(p, seme, false, regione);
// Vince lo scontro in corso: l'ultimo nemico resta con 1 di vita e lo finisce chi è di turno
function vinci(s) {
  for (let i = 0; i < 500 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: DATI.nemici[n.tipo].barre || 1, ...(DATI.nemici[n.tipo].fase2 && { faseDue: true }) });
    for (const e of s.eroi) e.pv = e.pvMax;
    if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    else R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id);
  }
}
const quale = (s, premio) => s.strade.findIndex(x => x.premio === premio);
// Arriva alla scelta della strada per il piano 2
function alBivio(seme) { const s = inizia(seme); vinci(s); assert.ok(R.scegliBuff(s, s.offerta[0])); return s; }

test('ogni buff che può uscire dove ci sono le strade ha una categoria sola, e ogni categoria i suoi testi', () => {
  const elencati = Object.values(categorie).flat();
  assert.equal(new Set(elencati).size, elencati.length);
  for (const id of elencati) assert.ok(DATI.buff[id] && !DATI.buff[id].raro && !DATI.buff[id].regione, id);
  for (const [id, b] of Object.entries(DATI.buff)) if (!b.raro) assert.ok(R.categoriaDi(id) in categorie, `${id} non ha una categoria`);
  for (const T of Object.values(TESTI)) for (const c of [...Object.keys(categorie), 'oro']) assert.ok(T.strade[c].nome && T.strade[c].testo, c);
});

test('il piano 1 comincia subito, poi si sceglie tra categorie diverse e l\'oro, ognuna con i suoi nemici', () => {
  const viste = new Set();
  for (let seme = 0; seme < 40; seme++) {
    const s = alBivio(seme);
    assert.deepEqual([s.fase, s.piano, s.strade.length], ['percorso', 1, quante + 1]);
    const premi = s.strade.map(x => x.premio);
    assert.equal(new Set(premi).size, premi.length);
    assert.equal(premi.filter(x => x === 'oro').length, 1);
    assert.equal(new Set(s.strade.map(x => x.gruppo)).size, Math.min(premi.length, ZONA.piani[1].gruppi.length));
    premi.forEach(x => viste.add(x));
  }
  assert.equal(viste.size, Object.keys(categorie).length + 1);
});

test('la strada scelta decide nemici e buff', () => {
  for (const premio of Object.keys(categorie)) {
    let provate = 0;
    for (let seme = 0; seme < 30 && provate < 5; seme++) {
      const s = alBivio(seme), i = quale(s, premio);
      if (i < 0) continue;
      provate++;
      const { gruppo } = s.strade[i], aperte = R.stradeAperte(s)[i];
      assert.equal(R.scegliStrada(s, 9), false);
      assert.ok(R.scegliStrada(s, i));
      assert.deepEqual([s.fase, s.piano, s.strade], ['avanza', 2, []]);
      assert.deepEqual(s.nemici.map(n => n.tipo), ZONA.piani[1].gruppi[gruppo].nemici);
      assert.equal(aperte.nemici.reduce((t, n) => t + n.quanti, 0), s.nemici.length);
      const prima = R.totaleGuadagni(s).oro;
      vinci(s);
      assert.equal(s.fase, 'buff');
      assert.ok(s.offerta.length >= minimo && s.offerta.length <= DATI.generali.buffOfferti);
      for (const id of s.offerta) assert.equal(R.categoriaDi(id), premio, id);
      assert.equal(R.totaleGuadagni(s).oro - prima, ZONA.oroPiani[1] + s.nemici.filter(n => !n.evocato).reduce((t, n) => t + DATI.guadagni.oroNemici[n.tipo], 0));
    }
    assert.ok(provate, premio);
  }
});

test('la strada dell\'oro dà solo oro, e si passa al bivio dopo', () => {
  const s = alBivio(3), i = quale(s, 'oro'), previsto = R.stradeAperte(s)[i].oro, buff = [...s.buff];
  assert.equal(previsto, ZONA.oroPiani[1] * oro);
  R.scegliStrada(s, i);
  assert.equal(R.oroTrovato(s), 0);
  vinci(s);
  assert.deepEqual([s.fase, s.piano, s.buff], ['percorso', 2, buff]);
  assert.equal(R.oroTrovato(s), previsto);
  assert.equal(s.guadagni.oroPiani, ZONA.oroPiani[0] + ZONA.oroPiani[1] + previsto);
});

test('una run intera sempre verso l\'oro: prima di guardiano e riposo la strada è una sola, e i buff presi sono due', () => {
  const s = inizia(5), scelte = [];
  for (let giri = 0; s.fase !== 'vittoria' && giri < 60; giri++) {
    if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else if (s.fase === 'percorso') { scelte.push([s.piano + 1, s.strade.length]); assert.ok(R.scegliStrada(s, Math.max(0, quale(s, 'oro')))); } else vinci(s);
  }
  assert.equal(s.fase, 'vittoria');
  assert.deepEqual(scelte, [[2, 4], [3, 4], [4, 4], [5, 1], [6, 4], [7, 4], [8, 4], [9, 1]]);
  assert.equal(s.buff.length, 2);            // il piano 1 e quello raro del guardiano
});

test('con i buff, prima di guardiano e riposo non ci si ferma', () => {
  const s = inizia(6), fermate = [];
  for (let giri = 0; s.fase !== 'vittoria' && giri < 60; giri++) {
    if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else if (s.fase === 'percorso') { fermate.push(s.piano + 1); R.scegliStrada(s, 0); } else vinci(s);
  }
  assert.deepEqual(fermate, [2, 3, 4, 6, 7, 8]);
  assert.equal(s.buff.length, 8);
});

test('una categoria con troppo pochi buff ancora da prendere non esce', () => {
  for (let seme = 0; seme < 30; seme++) {
    const s = inizia(seme);
    s.buff = categorie.fuoco.slice(1);
    vinci(s);
    s.offerta = ['piuCritico'];
    R.scegliBuff(s, 'piuCritico');
    assert.equal(quale(s, 'fuoco'), -1);
  }
});

test('ripartendo dal guardiano si comincia scegliendo la strada del piano 6', () => {
  const p = progressi(), s = R.iniziaRun(p, 2, false, 'osservatorio');
  while (s.piano < 6 && !(s.piano === 5 && s.fase === 'percorso')) {
    if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else vinci(s);
    R.incassa(p, s);
  }
  const q = R.iniziaRun(p, 9, true);
  assert.deepEqual([q.fase, q.piano, q.strade.length, q.buff], ['percorso', 5, quante + 1, s.buff]);
  assert.ok(R.scegliStrada(q, 0));
  assert.equal(q.piano, 6);
});

test('le altre zone, i Sotterranei e il cimitero non hanno strade', () => {
  const s = inizia(1, 'castello');
  vinci(s);
  R.scegliBuff(s, s.offerta[0]);
  assert.deepEqual([s.fase, s.piano], ['avanza', 2]);
  const p = progressi();
  p.vinti.guardiano = p.vinti.orologiaio = 1;
  for (const x of [R.iniziaOndate(p, 1, 'osservatorio'), R.iniziaOmbra(p, 1, 'orologiaio')]) {
    assert.equal(x.fase, 'avanza');
    vinci(x);
    assert.ok(['bivio', 'uscita'].includes(x.fase), x.fase);
    if (x.fase === 'bivio') { R.rilancia(x); assert.equal(x.fase, 'avanza'); }
  }
});

test('la scelta si salva e si riprende; una strada che non esiste no; le run di prima si leggono ancora', () => {
  const p = progressi(), s = R.iniziaRun(p, 4, false, 'osservatorio');
  vinci(s);
  R.scegliBuff(s, s.offerta[0]);
  const giro = x => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run;
  assert.deepEqual(giro(s), s);
  for (const guasta of [x => { x.strade[0].gruppo = 9999; }, x => { x.strade[0].premio = 'boh'; }, x => { x.strade = []; }]) {
    const x = JSON.parse(JSON.stringify(s));
    guasta(x);
    assert.equal(giro(x), null);
  }
  const i = quale(s, 'oro');
  R.scegliStrada(s, i);
  assert.equal(giro(s).premio, 'oro');
  const vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  vecchio.versione = 19;
  delete vecchio.run.strade;
  delete vecchio.run.premio;
  const { run } = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.deepEqual([run.strade, run.premio, run.piano], [[], null, 2]);
});
