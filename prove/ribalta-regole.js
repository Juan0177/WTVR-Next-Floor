// Le regole dell'arco di Ribalta: chi arriva e quando, la gilda che cresce un'area alla volta, la sede, e i salvataggi di chi era già andato oltre. node --test prove/ribalta-regole.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), D = R.dati, G = DATI.gilda, copia = x => JSON.parse(JSON.stringify(x));
const ZONE = Object.keys(DATI.regioni), AREE = ZONE.filter(R.rovescia), PRIMA = ZONE.slice(0, ZONE.indexOf(G.arrivo) + 1), DOPO = ZONE.filter(id => !PRIMA.includes(id));
const { salvataggi } = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'salvataggi-vecchi.json.gz'))));
const vivo = zone => { const p = R.nuoviProgressi(); for (const id of zone) { p.completate[id] = 1; p.scalati[id] = R.pianiDi(id).length; p.vinti[DATI.regioni[id].capo] = 1; } for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id); return p; };
const giu = quante => { const p = vivo(PRIMA); R.arrivaARibalta(p); for (const id of AREE.slice(0, quante)) { p.completate[id] = 1; p.scalati[id] = R.pianiDi(id).length; R.raggiungono(p); } return p; };
const rilegge = (p, run = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run));

test('a Ribalta si va finito il Tribunale, e i primi tre si uniscono senza pagare', () => {
  const presto = vivo(PRIMA.slice(0, -1)); assert.deepEqual(R.arrivaARibalta(presto), []); assert.equal(presto.gilda, null);
  const p = vivo(PRIMA), { oro } = p;
  for (const id of AREE) assert.ok(!R.regioneAperta(p, id), 'prima si deve arrivare');
  assert.deepEqual(R.arrivaARibalta(p), G.arrivi[0].chi);
  assert.deepEqual([p.gilda, p.trasferta, R.conSede(p), p.oro], [G.arrivi[0].chi, true, false, oro]);
  assert.deepEqual(R.arrivaARibalta(p), [], 'una volta sola');
  assert.deepEqual(AREE.map(id => R.regioneAperta(p, id)), [true, false, false]);
});
test('gli altri arrivano un\'area alla volta, al livello di chi c\'è già', () => {
  const p = giu(0); for (const id of p.gilda) p.livelli[id] = 7;
  for (const [i, x] of G.arrivi.slice(1).entries()) { assert.deepEqual(R.raggiungono(p), []); p.completate[AREE[i]] = 1; assert.deepEqual(R.raggiungono(p), x.chi); for (const id of x.chi) assert.equal(p.livelli[id], 7); }
  assert.ok(!p.gilda.includes(G.quest.chi), 'il capitano non c\'è');
});
test('livelli, gear, tempra e nodi si fermano al grado dell\'area, e finita l\'ultima sono quelli di John e Jane', () => {
  const salto = [0, 1, 2, 3].map(n => { const p = giu(n), [chi] = p.gilda, arma = Object.keys(G.gear).find(g => G.gear[g].per === chi && G.gear[g].iniziale); return [R.massimoEroi(p, chi), R.livelloMassimo(p, arma), R.ramo(chi).filter(id => R.nodoAperto(p, id)).length, R.massimoEroi(p, 'lui')]; });
  assert.deepEqual(salto.slice(0, 3).map(x => x[0]), G.gradi.map(g => g.livello));
  for (const k of [0, 1, 2]) for (let i = 1; i < salto.length; i++) assert.ok(salto[i][k] >= salto[i - 1][k] && salto[3][k] > salto[0][k], `${k} ${i}`);
  assert.equal(salto[3][0], salto[3][3]); assert.ok(salto.every(x => x[3] === salto[0][3]), 'John e Jane non aspettano');
});
test('lo skill tree non ha un anello per Ribalta', () => { assert.ok(Object.values(D.nodi).every(n => !R.rovescia(n.regione))); });
test('sotto gioca solo la gilda, e si riparte dal guardiano con chi c\'era', () => {
  for (const [i, area] of AREE.entries()) {
    const p = giu(i), s = R.iniziaGilda(p, 3, area, p.gilda); assert.ok(s, area); assert.ok(s.eroi.every(e => R.dellaGilda(e.id)));
    const l = rilegge(p, s); assert.deepEqual([l.progressi, l.run], [copia(p), copia(JSON.parse(R.scriviSalvataggio(p, {}, s)).run)], area); assert.ok(!('tornato' in l));
  }
});
test('la sede si paga solo finite le Fondamenta, e da lì la trasferta è finita', () => {
  const p = giu(2); p.oro = 1e6; assert.ok(!R.costruisciGilda(p));
  const q = giu(3), chi = [...q.gilda]; q.oro = G.costo - 1; assert.ok(!R.costruisciGilda(q)); q.oro = G.costo; assert.ok(R.costruisciGilda(q));
  assert.deepEqual([q.oro, q.trasferta, R.conSede(q), q.gilda], [0, false, true, chi]); assert.ok(!R.costruisciGilda(q), 'una volta sola');
  for (const x of [p, q]) assert.deepEqual(rilegge(x).progressi, copia(x));
});
test('Auto gioca un\'area intera, e a ogni tanto il salvataggio si rilegge uguale', () => {
  for (const [i, area] of AREE.entries()) {
    const p = giu(i), s = R.iniziaGilda(p, 11 + i, area, p.gilda); let n = 0;
    for (; R.inCorso(s) && n < 6000; n++) {
      R.incassa(p, s); if (n % 40 === 0) { const l = rilegge(p, s); assert.ok(l?.run, `${area}, piano ${s.piano}, ${s.fase}`); assert.deepEqual(copia(l.run), JSON.parse(R.scriviSalvataggio(p, {}, s)).run, `${area} ${n}`); }
      for (const e of s.eroi) e.pv = e.basi.vita = e.pvMax = 1e7; if (n % 5 === 0) for (const x of s.nemici) Object.assign(x, { pv: Math.min(x.pv, 1), scudo: 0, ...(x.errori && { errori: 0 }) });
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
      if (u) R.lanciaUlti(s, u.ulti, u.bersaglio); else if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio)); }
      else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else R.riposa(s, 'cura');
    }
    assert.ok(!R.inCorso(s), area); assert.equal(s.fase, 'vittoria', area);
  }
});
test('chi reagisce da solo non manda mai in corto il circuito', () => {
  const p = giu(1); let corti = 0;
  for (let seme = 0; seme < 6; seme++) {
    const s = R.iniziaGilda(p, seme, 'centrale', p.gilda); let giri = 0; for (const e of s.eroi) e.pv = e.pvMax = 1e6;
    while (s.piano < 10 && ++giri < 3000) { for (const n of s.nemici) if (n.pv > 1) { n.pv = 1; n.scudo = 0; n.barra = D.nemici[n.tipo].barre || 1; } passo(s); }
    for (const n of s.nemici) { n.pv = n.pvMax = 1e7; }
    for (let i = 0; i < 150 && R.inCorso(s); i++) {
      for (const e of s.eroi) e.pv = e.pvMax;
      if (s.fase === 'azione') {
        const k = R.sceltaAutomatica(s), dette = R.erroriPrevisti(s, k.skill, D.skill[k.skill].bersaglio === 'tutti' ? s.nemici.filter(n => n.pv > 0) : s.nemici.filter(n => n.id === k.bersaglio)), ev = R.esegui(s, k.skill, k.bersaglio), fatti = ev.filter(e => e.tipo === 'corrente' && e.uguale).length;
        if (fatti) { corti++; assert.ok(dette.length, `${k.skill}: corto senza avviso`); }
      } else { const ev = passo(s); assert.ok(!(ev || []).some?.(e => e.tipo === 'corrente' && e.uguale)); }
    }
  }
});
function passo(s) {
  if (s.fase === 'avanza') return R.avanza(s); if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); return R.esegui(s, m.skill, m.bersaglio); }
  if (s.fase === 'parata') return R.risolviParata(s, 'perfetta'); if (s.fase === 'buff') return R.scegliBuff(s, s.offerta[0]); if (s.fase === 'percorso') return R.scegliStrada(s, 0); return R.riposa(s, 'cura');
}

// --- Chi era già andato oltre ---
for (const { nome, salvataggio } of salvataggi) test(`un salvataggio vero, versione ${nome}: torna a prima della gilda, e da lì si gioca`, () => {
  const testo = JSON.stringify(salvataggio), era = R.leggiSalvataggio(testo, { intero: true }).progressi, l = R.leggiSalvataggio(testo), p = l.progressi;
  assert.deepEqual([l.tornato, l.convertito, l.run, p.gilda, p.trasferta, p.ripartenza ?? null], [true, true, null, null, false, null]);
  for (const id of PRIMA) assert.ok(p.completate[id] > 0, id); for (const id of DOPO) assert.deepEqual([p.completate[id], p.scalati[id]], [0, 0], id);
  assert.deepEqual([p.stampede.vinte, p.rapito, p.liberato, p.finali, p.tornati, p.ingaggi], [0, null, null, [], [], []]); assert.ok(p.quest < 3);
  for (const k of ['oro', 'essenza', 'rune', 'materiali']) assert.deepEqual(p[k], era[k], k);
  for (const [id, n] of Object.entries(p.gear)) { assert.ok(n <= era.gear[id] && (!R.dellaGilda(D.gear[id].per) || !n), id); if (n) assert.ok(!D.gear[id].unico || PRIMA.includes(D.gear[id].unico), id); }
  for (const id of ['lui', 'lei', ...p.reclute]) assert.ok(p.livelli[id] <= R.massimoEroi(p) && p.livelli[id] <= era.livelli[id] && era.livelli[id] > 0, id);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino']) assert.equal(p.reclute.includes(id), era.reclute.includes(id), id);
  for (const id of p.nodi) assert.ok(R.nodoAperto(p, id) && era.nodi.includes(id), id); for (const id of era.nodi) if (!D.nodi[id].su && !R.dellaGilda(D.nodi[id].ramo) && R.nodoAperto(p, id)) assert.ok(p.nodi.includes(id), `${id} era suo`);
  assert.deepEqual(rilegge(p).progressi, copia(p)); assert.ok(!('tornato' in rilegge(p)), 'una volta sola');
  assert.ok(R.iniziaRun(copia(p), 1, false, G.arrivo)); assert.deepEqual(R.arrivaARibalta(p), G.arrivi[0].chi); assert.ok(R.iniziaGilda(p, 1, AREE[0], p.gilda));
});
test('chi non era andato oltre non perde niente, nemmeno la run', () => {
  for (const n of [0, 2, PRIMA.length]) {
    const p = vivo(PRIMA.slice(0, n)), s = R.iniziaRun(p, 2, false, PRIMA[Math.min(n, PRIMA.length - 1)]), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
    v.versione = 67; delete v.progressi.trasferta; for (const id of AREE) for (const k of ['completate', 'scalati']) delete v.progressi[k][id];
    const l = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(l.convertito && !l.tornato && l.run, n); assert.deepEqual(l.progressi, copia(p), `${n}`);
  }
});
test('basta una sola cosa di dopo per tornare indietro: la gilda da sola, o un piano del Giardino', () => {
  for (const [nome, cambia] of [['gilda', p => { p.gilda = []; }], ['piano', p => { p.scalati.giardino = 1; }]]) {
    const v = JSON.parse(R.scriviSalvataggio(vivo(PRIMA), {})); cambia(v.progressi); v.versione = 67;
    const l = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(l.tornato, nome); assert.equal(l.progressi.gilda, null, nome);
  }
});
test('le scene che restano viste sono quelle che a quel punto si erano già viste', () => {
  const A = require('../grafica/aspetto.js'), E = require('../editor/logica.js')({ DATI, R }), p = vivo(PRIMA); p.prove = 1;
  for (const id of new Set([...Object.keys(A.borgo.scene), ...Object.keys(A.introduzioni), ...A.borgo.segnate])) if (!/^lettera|^permesso/.test(id)) assert.equal(A.borgo.primaDellaGilda.includes(id), E.vista(p, id), id);
  for (const l of ['en', 'it']) assert.ok(TESTI[l].regioni.stazione.nome);
});
