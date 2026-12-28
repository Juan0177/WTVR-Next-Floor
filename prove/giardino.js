// Prove delle regioni e del Giardino Marcio: node --test prove/giardino.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali;
const V2 = '{"versione":2,"lingua":"it","progressi":{"oro":164,"essenza":39,"nodi":["marchioDoppio"],"ripartenza":{"piano":6,"buff":["piuPunti","criticoEnergia","baluardo","frecceFuoco","intesaResta"],"energia":100,"roundPrecedenti":19},"reclute":["chierica"],"healer":"chierica","vinti":{"guardiano":4,"re":1},"gear":{"spada":1,"corazza":0,"arco":0,"mantello":0,"bastone":0,"veste":0,"cannone":0,"zannaRe":1,"veloRe":0},"equip":{"lui":{"arma":"zannaRe","armatura":"corazza"},"lei":{"arma":"arco","armatura":"mantello"},"chierica":{"arma":"bastone","armatura":"veste"}}},"run":{"seme":936389066,"piano":6,"gruppo":0,"buff":["piuPunti","criticoEnergia","baluardo","frecceFuoco","intesaResta"],"potenziati":[],"offerta":[],"ripartenza":{"piano":6,"buff":["piuPunti","criticoEnergia","baluardo","frecceFuoco","intesaResta"],"energia":100,"roundPrecedenti":19},"roundPrecedenti":19,"contatore":14,"nemici":[{"id":"n12","tipo":"scheletro","lato":"nemici","evocato":false,"lettera":"A","pv":114,"pvMax":114,"attacco":16.900000000000002,"velocita":90,"marchiato":0,"sbilanciato":0,"fuoco":0,"inCarica":false,"faseDue":false,"turni":0,"mira":"lei","attesa":27.777777777777786},{"id":"n13","tipo":"negromante","lato":"nemici","evocato":false,"lettera":null,"pv":105,"pvMax":105,"attacco":13,"velocita":80,"marchiato":0,"sbilanciato":0,"fuoco":0,"inCarica":false,"faseDue":false,"turni":0,"mira":"lei","attesa":41.66666666666667},{"id":"n14","tipo":"scheletro","lato":"nemici","evocato":false,"lettera":"B","pv":114,"pvMax":114,"attacco":16.900000000000002,"velocita":90,"marchiato":0,"sbilanciato":0,"fuoco":0,"inCarica":false,"faseDue":false,"turni":0,"mira":"chierica","attesa":27.777777777777786}],"punti":2,"energia":100,"intesa":0,"basePotenziata":false,"tempo":83.33333333333333,"attore":"lei","fase":"azione","nodi":["marchioDoppio"],"vinti":{"guardiano":4,"re":1},"uniciPresi":["zannaRe"],"guadagni":{"oroNemici":42,"oroPiani":34,"oroUnici":0,"essenzaCapi":8,"essenzaBuff":0,"pezzo":null},"incassato":{"oro":76,"essenza":8},"eroi":[{"id":"lui","tipo":"lui","lato":"eroi","pv":120,"pvMax":120,"guardia":1,"copertura":0,"scudo":0,"benedetto":0,"attacco":24,"velocita":100,"energiaBase":6,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"attesa":16.66666666666667,"pvPrima":120},{"id":"lei","tipo":"lei","lato":"eroi","pv":80,"pvMax":80,"guardia":0,"copertura":1,"scudo":0,"benedetto":0,"attacco":16,"velocita":120,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"attesa":0,"pvPrima":80},{"id":"chierica","tipo":"chierica","lato":"eroi","pv":75,"pvMax":75,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"attacco":10,"velocita":105,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"attesa":11.904761904761912,"pvPrima":75}],"secondaVitaUsata":false}}';

function progressi({ nodi = [], gear = {} } = {}) {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  assert.ok(R.accogli(p, 'chierica'));
  p.nodi = nodi;
  Object.assign(p.gear, gear);
  return p;
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Nel Giardino, con un solo nemico robusto di questo tipo che agisce per primo
function scontro(tipo = 'fungo', buff = [], potenziati = []) {
  const s = R.nuovaRun(1, progressi(), false, 'giardino'), [n] = s.nemici, [lui, lei, chierica] = s.eroi;
  Object.assign(s, { buff, potenziati, punti: 3, nemici: [n] });
  Object.assign(n, { tipo, pv: 5000, pvMax: 5000, attacco: 20, attesa: 1, turni: 0, mira: 'lei' });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0 });
  return { s, n, lui, lei, chierica };
}
function vinci(s) {
  for (let i = 0; s.fase === 'avanza' || s.fase === 'azione'; i++) {
    assert.ok(i < 2000);
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of s.nemici) if (n.pv > 0) n.pv = 1;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.vivi(s.nemici)[0].id); else R.avanza(s);
  }
}
function finisci(s) {
  while (s.fase !== 'vittoria') { vinci(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); }
}

test('il Giardino si apre solo finendo la Cripta', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual(R.regioniAperte(p), ['cripta']);
  assert.equal(R.iniziaRun(p, 1, false, 'giardino'), null);
  p.vinti.re = 1;
  assert.equal(R.regioneAperta(p, 'giardino'), false, 'non basta far cadere il Re');
  const s = R.iniziaRun(p, 1);
  finisci(s); R.incassa(p, s); R.incassa(p, s);
  assert.equal(p.completate.cripta, 1);
  assert.deepEqual(R.regioniAperte(p), ['cripta', 'giardino']);
  assert.equal(R.iniziaRun(p, 1, false, 'giardino').regione, 'giardino');
});

test('ciclo del Giardino: ripartenza dal 6 nella regione giusta, pezzi unici suoi, essenza', () => {
  const p = progressi();
  let s = R.iniziaRun(p, 3, false, 'giardino');
  while (s.piano < 6) { vinci(s); R.scegliBuff(s, s.offerta[0]); }
  R.incassa(p, s);
  assert.equal(p.essenza, 50);
  assert.equal(p.ripartenza.regione, 'giardino');
  s = R.iniziaRun(p, 4, true);
  assert.deepEqual([s.regione, s.piano, s.buff.length], ['giardino', 6, 5]);
  for (const atteso of [1, 2, 3, 3]) {
    finisci(s); R.incassa(p, s);
    assert.equal(R.uniciDi('giardino').filter(id => p.gear[id]).length, atteso);
    s = R.iniziaRun(p, atteso, false, 'giardino');
  }
  assert.equal(p.completate.giardino, 4);
  assert.equal(p.gear.veloRe, 0, 'quelli della Cripta li dà solo il Re');
  assert.deepEqual(R.uniciDi('cripta'), ['zannaRe', 'veloRe']);
});

test('veleno: ferisce a inizio turno, cala di una dose, ignora lo scudo e non fa cadere', () => {
  const { s, lui, n } = scontro();
  Object.assign(lui, { veleno: 3, scudo: 10, attesa: 0 }); n.attesa = 50;
  R.avanza(s);
  assert.deepEqual([lui.pv, lui.veleno, lui.scudo], [lui.pvMax - 3 * G.velenoDanno, 2, 10]);
  Object.assign(lui, { pv: 2, veleno: 5, attesa: 0 }); s.fase = 'avanza';
  R.avanza(s);
  assert.deepEqual([lui.pv, s.fase], [1, 'azione']);
});

test('spore: colpiscono tutti, Guardia non le ferma, lo scudo che assorbe tutto ferma il veleno', () => {
  const { s, lui, lei, chierica } = scontro();
  chierica.scudo = 12;
  R.avanza(s);
  assert.deepEqual([lui, lei, chierica].map(e => [e.pvMax - e.pv, e.veleno]), [[10, 1], [10, 1], [0, 0]]);
  assert.equal(lui.guardia, 1);
  lei.veleno = G.velenoMassimo;
  s.nemici[0].turni = 0; s.nemici[0].attesa = 0; s.fase = 'avanza';
  R.avanza(s);
  assert.equal(lei.veleno, G.velenoMassimo);
});

test('raccolto: più forte per ogni dose, che poi sparisce; Guardia lo sposta su John', () => {
  for (const guardia of [0, 1]) {
    const { s, lui, lei } = scontro('giardiniere');
    s.nemici[0].turni = 2; lei.veleno = 2; lui.guardia = guardia;
    const danno = Math.round(20 * 0.9 * (guardia ? 1 : 1.8));
    assert.equal(R.intenzione(s, s.nemici[0]).danno, danno);
    R.avanza(s);
    const b = guardia ? lui : lei;
    assert.equal(b.pvMax - b.pv, danno);
    assert.equal(lei.veleno, guardia ? 2 : 0);
  }
});

test('radici ritardano; la vespa mira alla Sacerdotessa, a caso se non c\'è', () => {
  const { s, lui } = scontro('rovo');
  s.nemici[0].mira = 'lui';
  R.avanza(s);
  assert.equal(lui.attesa, 90 - 1 + DATI.azioniNemici.radici.ritarda);
  const vespe = s => s.nemici.filter(n => n.tipo === 'vespa');
  for (let seme = 0; seme < 60; seme++) {
    for (const n of vespe(R.nuovaRun(seme, progressi(), false, 'giardino'))) assert.equal(n.mira, 'chierica');
    for (const n of vespe(R.nuovaRun(seme, R.nuoviProgressi(), false, 'giardino'))) assert.ok(['lui', 'lei'].includes(n.mira));
  }
});

test('Cura toglie il veleno; Al mittente lo rimanda al nemico con più vita', () => {
  for (const [buff, potenziati, danno] of [[[], [], 0], [['rimbalzo'], [], 12], [['rimbalzo'], ['rimbalzo'], 20]]) {
    const { s, n, lei } = scontro('fungo', buff, potenziati);
    lei.veleno = 3; tocca(s, 'chierica');
    R.esegui(s, 'cura', 'lei');
    assert.equal(lei.veleno, 0);
    assert.equal(n.pvMax - n.pv, 3 * danno);
  }
  const { s, n, lei } = scontro('fungo', ['rimbalzo']);
  lei.veleno = 3; n.pv = 5; tocca(s, 'chierica');
  R.esegui(s, 'cura', 'lei');
  assert.equal(s.fase, 'buff', 'se uccide l\'ultimo nemico lo scontro è vinto');
});

test('buff del Giardino: Sangue amaro, Pelle dura, Febbre, Potatura, Linfa nera, anche potenziati', () => {
  for (const potenziato of [false, true]) {
    const con = id => scontro('fungo', [id], potenziato ? [id] : []), v = id => ({ ...DATI.buff[id], ...(potenziato && DATI.buff[id].potenziato) });
    const turno = (x, dosi) => { Object.assign(x.lui, { veleno: dosi, attesa: 0, pv: 50 }); R.avanza(x.s); return x.lui.pv - 50; };
    let x = con('sangueAmaro'); x.lui.veleno = 1; tocca(x.s, 'lui');
    R.esegui(x.s, 'fendente', x.n.id);
    assert.equal(x.n.pvMax - x.n.pv, Math.round(20 * (1 + v('sangueAmaro').bonus)));
    assert.equal(turno(con('scorza'), 2), -Math.round(2 * G.velenoDanno * v('scorza').molt));
    x = con('febbre'); x.s.energia = 0; turno(x, 2);
    assert.equal(x.s.energia, v('febbre').energia);
    assert.equal(turno(con('linfaNera'), 2), 2 * v('linfaNera').cura);
    x = con('potatura'); x.lei.veleno = 4; x.n.pv = 1; x.s.nemici.push({ ...x.n, id: 'altro', pv: 5000 }); tocca(x.s, 'lui');
    R.esegui(x.s, 'fendente', x.n.id);
    assert.equal(x.lei.veleno, 4 - v('potatura').dosi);
  }
});

test('offerte: i buff del Giardino escono solo lì e più spesso degli altri; Pelle dura non esce con Linfa nera', () => {
  const conta = (regione, buff = []) => {
    const usciti = {};
    for (let seme = 0; seme < 600; seme++) {
      const s = R.nuovaRun(seme, progressi(), false, regione);
      s.buff = [...buff]; vinci(s);
      for (const id of s.offerta) usciti[id] = (usciti[id] || 0) + 1;
      assert.equal(new Set(s.offerta).size, 3);
    }
    return usciti;
  };
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].regione && !DATI.buff[id].raro), giardino = conta('giardino');
  assert.ok(suoi.every(id => !conta('cripta')[id]));
  assert.ok(suoi.every(id => giardino[id] > giardino.piuCritico * 1.3), JSON.stringify(giardino));
  assert.equal(conta('giardino', ['linfaNera']).scorza, undefined);
});

// Prima di ogni azione nemica, l'intenzione mostrata deve essere quello che succede a ogni bersaglio
test('intenzioni esatte in run intere nel Giardino', () => {
  let colpi = 0, aTutti = 0, cadute = 0, dosi = 0, scudi = 0;
  for (let seme = 0; seme < 200; seme++) {
    const s = R.nuovaRun(seme, progressi({ nodi: seme % 2 ? Object.keys(DATI.nodi) : [] }), false, 'giardino');
    if (seme % 4 === 0) s.buff.push('linfaNera');
    if (seme % 5 === 0) s.buff.push('secondaVita');
    for (let i = 0; s.fase !== 'sconfitta' && s.fase !== 'vittoria'; i++) {
      assert.ok(i < 5000);
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[seme % s.offerta.length]); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'azione') { const m = seme % 3 ? R.sceltaAutomatica(s) : { skill: DATI.personaggi[s.attore].skill[0], bersaglio: R.vivi(s.nemici)[0].id }; R.esegui(s, m.skill, m.bersaglio); continue; }
      const prima = Object.fromEntries(s.eroi.map(e => [e.id, e.veleno])), previste = R.previsioni(s), ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
      if (k < 0 || !ev[k].bersagli.length) continue;
      const p = previste[ev[k].id], dopo = ev.slice(k);
      assert.deepEqual(p.colpi.map(c => c.id), ev[k].bersagli);
      for (const c of p.colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id), cade = dopo.some(e => e.tipo === 'morte' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito, c.cade], [danno.valore, danno.assorbito, cade]);
        colpi++; aTutti += p.tutti; cadute += cade; scudi += !!c.assorbito;
        if (R.unita(s, c.id).veleno > prima[c.id]) { dosi++; assert.ok(p.veleno > 0); }
      }
    }
  }
  assert.ok(colpi > 3000 && aTutti > 1000 && cadute > 50 && dosi > 1000 && scudi > 100, [colpi, aTutti, cadute, dosi, scudi].join());
});

test('salvataggio della versione 2: progressi, ripartenza e run in corso diventano della Cripta', () => {
  const vecchio = JSON.parse(V2), letto = R.leggiSalvataggio(V2);
  assert.equal(vecchio.versione, 2);
  assert.ok(letto.convertito && letto.run);
  assert.deepEqual([letto.progressi.oro, letto.progressi.essenza, letto.progressi.healer], [vecchio.progressi.oro, vecchio.progressi.essenza, 'chierica']);
  assert.deepEqual(letto.progressi.completate, { cripta: 1, giardino: 0 });
  assert.equal(letto.progressi.ripartenza.regione, 'cripta');
  assert.deepEqual([letto.run.regione, letto.run.piano, letto.run.buff], ['cripta', 6, vecchio.run.buff]);
  const s = letto.run, m = R.sceltaAutomatica(s);
  assert.ok(R.esegui(s, m.skill, m.bersaglio), 'la run riprende');
  assert.ok(R.regioneAperta(letto.progressi, 'giardino'));
  const mai = JSON.parse(V2); mai.progressi.gear.zannaRe = 0; mai.progressi.equip.lui.arma = 'spada'; mai.run = null;
  assert.equal(R.regioneAperta(R.leggiSalvataggio(JSON.stringify(mai)).progressi, 'giardino'), false);
});

test('salvataggio nel Giardino: si riprende identico; una regione chiusa o sconosciuta si scarta', () => {
  const p = progressi(), s = R.iniziaRun(p, 9, false, 'giardino');
  for (let i = 0; i < 12; i++) { if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else R.avanza(s); }
  const testo = R.scriviSalvataggio(p, {}, s);
  assert.deepEqual(R.leggiSalvataggio(testo).run, JSON.parse(JSON.stringify(s)));
  const rovina = f => { const o = JSON.parse(testo); f(o); return R.leggiSalvataggio(JSON.stringify(o)).run; };
  assert.equal(rovina(o => { o.run.regione = 'boh'; }), null);
  assert.equal(rovina(o => { o.progressi.completate.cripta = 0; }), null);
});

test('dati e testi: ogni regione, nemico, azione, buff e pezzo ha i suoi', () => {
  for (const T of Object.values(TESTI)) {
    for (const id of Object.keys(DATI.regioni)) assert.ok(T.regioni[id]);
    for (const [dove, da] of [['nemici', DATI.nemici], ['azioniNemici', DATI.azioniNemici], ['buff', DATI.buff], ['gear', DATI.gear]])
      assert.deepEqual(Object.keys(T[dove]).sort(), Object.keys(da).sort());
  }
  for (const r of Object.values(DATI.regioni)) {
    assert.equal(r.oroPiani.length, r.piani.length);
    for (const g of r.piani.flatMap(x => x.gruppi || [])) for (const n of g.nemici) {
      assert.ok(n in DATI.guadagni.oroNemici);
      for (const a of [...DATI.nemici[n].schema, ...(DATI.nemici[n].fase2?.schema || [])]) assert.ok(DATI.azioniNemici[a], a);
    }
  }
});
