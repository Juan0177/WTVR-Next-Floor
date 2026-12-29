// Il branco dei Sotterranei: node --test prove/branchi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), B = DATI.ondate.branchi, ids = Object.keys(DATI.regioni), ANIMALI = [...new Set(B.gruppi.flat())];

function progressi(regione, squadra = ['chierica', 'pietra']) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  for (const id of ids.slice(0, ids.indexOf(regione))) p.completate[id] = 1;
  p.reclute = squadra;
  for (const id of squadra) R.scegliRecluta(p, id);
  return p;
}
// Uno scontro con questi animali e basta, e i nemici con molta vita
function scontro(...tipi) {
  const s = R.iniziaOndate(progressi('arena'), 5, 'arena'), prova = creaRegole({ ...DATI, ondate: { ...DATI.ondate, branchi: { ...B, dalla: 1, probabilita: 1, gruppi: [tipi] } } });
  const t = prova.iniziaOndate(progressi('arena'), 5, 'arena');
  assert.ok(s && t);
  for (const e of t.eroi) e.pv = e.pvMax = 1e6;
  return { s: t, R: prova, n: t.nemici[0] };
}
// Porta il gioco fino al turno di n, e dice che cosa era previsto e che cosa è successo
function turnoDi(R, s, n) {
  for (const x of [...s.eroi, ...s.nemici]) x.attesa = x === n ? 0 : 50;
  const prima = R.previsioni(s)[n.id], ev = R.avanza(s);
  return { prima, ev, azione: ev.find(e => e.tipo === 'azioneNemico' && e.id === n.id) };
}

test('arrivano solo nei Sotterranei, mai alla prima ondata, circa quante volte dicono i dati', () => {
  for (const regione of ids) for (const piano of DATI.regioni[regione].piani) for (const g of piano.gruppi || []) assert.ok(!g.nemici.some(t => ANIMALI.includes(t)), regione);
  let quanti = 0;
  for (let seme = 1; seme <= 2000; seme++) {
    const s = R.iniziaOndate(progressi('arena'), seme, 'arena');
    assert.ok(!s.nemici.some(n => ANIMALI.includes(n.tipo)));
    s.fase = 'bivio'; s.nemici = [];
    R.rilancia(s);
    quanti += s.nemici.some(n => ANIMALI.includes(n.tipo));
  }
  assert.ok(Math.abs(quanti / 2000 - B.probabilita) < 0.04, String(quanti));
});

for (const regione of ids) test(`${regione}: un branco ha in tutto la vita e l'attacco di un gruppo medio, e la run si salva e si riprende`, () => {
  const p = progressi(regione, ids.indexOf(regione) > 1 ? ['chierica', 'pietra'] : ids.indexOf(regione) ? ['chierica'] : []), s = R.iniziaOndate(p, 3, regione);
  s.fase = 'bivio'; s.nemici = [];
  do { s.ondata = 1; s.fase = 'bivio'; s.nemici = []; R.rilancia(s); } while (!ANIMALI.includes(s.nemici[0].tipo));
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, JSON.parse(JSON.stringify(s)));
  const { gruppi } = R.pianoAttuale(s), branco = R.gruppiQui(s).slice(gruppi.length), N = DATI.nemici;
  assert.equal(branco.length, B.gruppi.length);
  const colpi = g => g.nemici.reduce((t, x) => t + N[x].attacco * N[x].velocita, 0) * g.danno, media = gruppi.reduce((t, g) => t + colpi(g), 0) / gruppi.length;
  for (const g of branco) assert.ok(Math.abs(colpi(g) / media - B.danno) < 1e-9);
});

test('il Randagio: chi morde non si sa, ma il danno detto è giusto', () => {
  const visti = new Set(), { s, R, n } = scontro('randagio');
  for (let i = 0; i < 60; i++) {
    for (const e of s.eroi) e.guardia = 0;     // altrimenti John si prende i colpi di Jane
    const { prima, azione, ev } = turnoDi(R, s, n);
    assert.equal(prima.nascosta, true);
    assert.deepEqual(prima.colpi.map(c => c.id).sort(), R.vivi(s.eroi).map(e => e.id).sort(), 'può toccare a tutti');
    const [chi] = azione.bersagli, danno = ev.find(e => e.tipo === 'danno' && e.id === chi);
    assert.equal(danno.valore, prima.colpi.find(c => c.id === chi).danno);
    visti.add(chi);
  }
  assert.equal(visti.size, s.eroi.length, 'prima o poi tocca a tutti');
});

test('il Randagio: chi provoca lo attira e scopre le carte, e con uno solo in piedi non c\'è niente da nascondere', () => {
  const { s, R, n } = scontro('randagio'), pietra = s.eroi.find(e => e.id === 'pietra');
  pietra.provoca = 1;
  assert.deepEqual([R.previsioni(s)[n.id].nascosta, R.previsioni(s)[n.id].bersaglio], [undefined, 'pietra']);
  pietra.provoca = 0;
  assert.equal(R.previsioni(s)[n.id].nascosta, true);
  for (const e of s.eroi) if (e !== pietra) e.pv = 0;
  assert.deepEqual([R.previsioni(s)[n.id].nascosta, R.previsioni(s)[n.id].bersaglio], [undefined, 'pietra']);
});

for (const tipo of ANIMALI.filter(t => DATI.nemici[t].estrae)) test(`${tipo}: la mossa esce a caso, ed è sempre quella che si vedeva`, () => {
  const { s, R, n } = scontro(tipo), { schema } = DATI.nemici[tipo], conta = {};
  for (let i = 0; i < 800; i++) {
    n.pv = Math.round(n.pvMax / 2); s.punti = 1;
    const { prima, azione } = turnoDi(R, s, n), a = DATI.azioniNemici[azione.azione];
    assert.equal(azione.azione, prima.azione);
    if (a.regala) assert.deepEqual([s.punti, prima.regala], [1 + a.regala, a.regala]);
    if (a.rubaPunti) assert.equal(s.punti, 1 - a.rubaPunti);
    if (a.curaSe) assert.equal(n.pv - Math.round(n.pvMax / 2), prima.cura);
    conta[azione.azione] = (conta[azione.azione] || 0) + 1;
  }
  for (const id of new Set(schema)) assert.ok(Math.abs(conta[id] / 800 - schema.filter(x => x === id).length / schema.length) < 0.07, `${id} ${conta[id]}`);
});

test('nomi e mosse ci sono in tutte e due le lingue', () => {
  for (const lingua of Object.keys(TESTI)) for (const tipo of ANIMALI) {
    assert.ok(TESTI[lingua].nemici[tipo].nome && TESTI[lingua].nemici[tipo].breve);
    for (const id of DATI.nemici[tipo].schema) assert.ok(TESTI[lingua].azioniNemici[id], `${lingua} ${id}`);
  }
});
