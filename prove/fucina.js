// Prove delle regioni e della Fucina: node --test prove/fucina.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { tappa } = require('./gear-vecchio');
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
// Nella Fucina, con un solo nemico robusto di questo tipo che agisce per primo
function scontro(tipo = 'automa', buff = [], potenziati = []) {
  const s = R.nuovaRun(1, progressi(), false, 'fucina'), [n] = s.nemici, [lui, lei, chierica] = s.eroi;
  Object.assign(s, { buff, potenziati, punti: 3, nemici: [n] });
  Object.assign(n, { tipo, pv: 5000, pvMax: 5000, attacco: 20, attesa: 1, turni: 0, mira: 'lui' });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0 });
  return { s, n, lui, lei, chierica };
}
const ancora = (s, n) => { n.attesa = 0; n.mira = 'lui'; s.fase = 'avanza'; return R.avanza(s); };
function vinci(s) {
  for (let i = 0; s.fase === 'avanza' || s.fase === 'azione'; i++) {
    assert.ok(i < 2000);
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of s.nemici) if (n.pv > 0) n.pv = 1;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s);
  }
}
function finisci(s) {
  while (s.fase !== 'vittoria') { vinci(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); }
}

test('la Fucina si apre solo finendo la Cripta', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual(R.regioniAperte(p), ['cripta']);
  assert.equal(R.iniziaRun(p, 1, false, 'fucina'), null);
  p.vinti.re = 1;
  assert.equal(R.regioneAperta(p, 'fucina'), false, 'non basta far cadere il Re');
  const s = R.iniziaRun(p, 1);
  finisci(s); R.incassa(p, s); R.incassa(p, s);
  assert.equal(p.completate.cripta, 1);
  assert.deepEqual(R.regioniAperte(p), ['cripta', 'fucina']);
  assert.equal(R.iniziaRun(p, 1, false, 'fucina').regione, 'fucina');
});

test('ciclo della Fucina: ripartenza dal 6 nella regione giusta, pezzi unici suoi, essenza', () => {
  const p = progressi();
  let s = R.iniziaRun(p, 3, false, 'fucina');
  while (s.piano < 6) { vinci(s); R.scegliBuff(s, s.offerta[0]); }
  R.incassa(p, s);
  assert.equal(p.essenza, 50);
  assert.equal(p.ripartenza.regione, 'fucina');
  s = R.iniziaRun(p, 4, true);
  assert.deepEqual([s.regione, s.piano, s.buff.length], ['fucina', 6, 5]);
  for (const atteso of [1, 2, 3, 3]) {
    finisci(s); R.incassa(p, s);
    assert.equal(R.uniciDi('fucina').filter(id => p.gear[id]).length, atteso);
    s = R.iniziaRun(p, atteso, false, 'fucina');
  }
  assert.equal(p.completate.fucina, 4);
  assert.equal(p.gear.veloRe, 0, 'quelli della Cripta li dà solo il Re');
  assert.deepEqual(R.uniciDi('cripta'), ['zannaRe', 'veloRe']);
});

test('calore: cresce dopo ogni azione fino al massimo e aumenta il danno previsto e reale', () => {
  const { s, n, lui } = scontro();
  for (let c = 0; c < 7; c++) {
    const livello = Math.min(c, G.caloreMassimo), danno = Math.round(20 * (1 + livello * G.caloreDanno));
    lui.pv = lui.pvMax; n.mira = 'lui';
    assert.equal(n.calore, livello);
    assert.equal(R.intenzione(s, n).danno, danno);
    ancora(s, n);
    assert.equal(lui.pvMax - lui.pv, danno);
  }
});

test('nella Cripta nessuno si scalda', () => {
  const s = R.nuovaRun(1, progressi());
  for (let i = 0; i < 30 && s.fase !== 'sconfitta'; i++) {
    for (const x of [...s.eroi, ...s.nemici]) x.pv = x.pvMax;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], s.nemici[0].id); else R.avanza(s);
    assert.ok(s.nemici.every(n => n.calore === 0));
  }
});

test('Freccia gelida raffredda; incandescente subisce di più, e il danno mostrato lo sa', () => {
  const { s, n, lei } = scontro();
  n.calore = G.caloreMassimo; tocca(s, 'lei');
  const danno = Math.round(lei.attacco * DATI.skill.frecciaGelida.molt * G.incandescente);
  assert.equal(R.dannoPrevisto(s, 'frecciaGelida', n), danno);
  R.esegui(s, 'frecciaGelida', n.id);
  assert.deepEqual([n.pvMax - n.pv, n.calore], [danno, G.caloreMassimo - DATI.skill.frecciaGelida.raffredda]);
  n.calore = 1; s.punti = 3; tocca(s, 'lei');
  R.esegui(s, 'frecciaGelida', n.id);
  assert.equal(n.calore, 0);
});

test('vampata: colpisce tutti col calore accumulato, poi lo azzera; Guardia non la ferma', () => {
  const { s, n, lui, lei, chierica } = scontro('capomastro');
  Object.assign(n, { turni: 2, calore: 4 });
  const { pena } = DATI.nemici.capomastro.regola, danno = e => Math.round(20 * 0.7 * (1 + 4 * G.caloreDanno)) + Math.round(e.pvMax * pena.tutti), i = R.intenzione(s, n);   // così caldo c'è anche la sua pena, al primo errore
  assert.ok(i.tutti && i.sfoga && i.colpi.length === 3);
  R.avanza(s);
  assert.deepEqual([lui, lei, chierica].map(e => e.pvMax - e.pv), [lui, lei, chierica].map(danno));
  assert.deepEqual([n.calore, lui.guardia], [0, 1]);
});

test('mantice: scalda gli altri, e chi agisce dopo lo mostra già; da solo attacca', () => {
  const { s, n } = scontro('mantice'), altro = { ...n, id: 'altro', tipo: 'automa', attesa: 2 };
  s.nemici.push(altro);
  assert.equal(R.previsioni(s).altro.danno, Math.round(20 * (1 + 2 * G.caloreDanno)));
  R.avanza(s);
  assert.deepEqual([altro.calore, n.calore], [2, 0]);
  const solo = scontro('mantice');
  assert.equal(R.intenzione(solo.s, solo.n).azione, 'attacco');
  altro.calore = G.caloreMassimo; n.turni = 0;
  assert.equal(R.intenzione(s, n).azione, 'attacco', 'se sono già tutti al massimo non serve');
});

test('la Scintillante mira alla Sacerdotessa, a caso se non c\'è', () => {
  const lei = s => s.nemici.filter(n => n.tipo === 'scintilla');
  for (let seme = 0; seme < 60; seme++) {
    for (const n of lei(R.nuovaRun(seme, progressi(), false, 'fucina'))) assert.equal(n.mira, 'chierica');
    for (const n of lei(R.nuovaRun(seme, R.nuoviProgressi(), false, 'fucina'))) assert.ok(['lui', 'lei'].includes(n.mira));
  }
});

test('buff della Fucina: ognuno fa quello che dice, anche potenziato', () => {
  for (const potenziato of [false, true]) {
    const con = id => scontro('automa', [id], potenziato ? [id] : []), v = id => ({ ...DATI.buff[id], ...(potenziato && DATI.buff[id].potenziato) });
    let x = con('chocTermico'); x.n.calore = 3; tocca(x.s, 'lei');
    R.esegui(x.s, 'frecciaGelida', x.n.id);
    assert.equal(x.n.pvMax - x.n.pv, Math.round(x.lei.attacco * DATI.skill.frecciaGelida.molt * (1 + DATI.skill.frecciaGelida.raffredda * v('chocTermico').bonus)));
    x = con('fusione'); x.n.calore = 5; tocca(x.s, 'lui');
    R.esegui(x.s, 'fendente', x.n.id);
    assert.equal(x.n.pvMax - x.n.pv, Math.round(x.lui.attacco * v('fusione').subiti));
    x = con('tempra'); x.n.calore = 4; ancora(x.s, x.n);
    assert.equal(x.lui.pvMax - x.lui.pv, Math.round(20 * (1 + 4 * G.caloreDanno * v('tempra').molt)));
    x = con('scorie'); Object.assign(x.n, { pv: 1, calore: 3 }); x.s.nemici.push({ ...x.n, id: 'altro', pv: 5000, calore: 0 }); tocca(x.s, 'lui');
    R.esegui(x.s, 'fendente', x.n.id);
    assert.equal(5000 - x.s.nemici[1].pv, 3 * R.valoriBuff(x.s, 'scorie').danno);
    x = con('vapore'); x.n.calore = 3; x.chierica.pv = 10; tocca(x.s, 'lei');
    R.esegui(x.s, 'frecciaGelida', x.n.id);
    assert.equal(x.chierica.pv, 10 + 2 * R.valoriBuff(x.s, 'vapore').cura);
    x = con('cuoreArdente'); x.n.calore = 4; x.s.energia = 0;
    ancora(x.s, x.n);
    assert.equal(x.s.energia, G.energiaColpoSubito + v('cuoreArdente').energia);
    x.s.energia = 0; ancora(x.s, x.n);
    assert.equal(x.s.energia, G.energiaColpoSubito, 'solo quando ci arriva, non a ogni turno');
  }
});

test('offerte: i buff della Fucina escono solo lì e più spesso degli altri', () => {
  const conta = regione => {
    const usciti = {};
    for (let seme = 0; seme < 600; seme++) {
      const s = R.nuovaRun(seme, progressi(), false, regione);
      vinci(s);
      for (const id of s.offerta) usciti[id] = (usciti[id] || 0) + 1;
      assert.equal(new Set(s.offerta).size, 3);
    }
    return usciti;
  };
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].regione === 'fucina' && !DATI.buff[id].raro), fucina = conta('fucina'), cripta = conta('cripta');
  assert.ok(suoi.length === 5 && suoi.every(id => !cripta[id]));
  assert.ok(suoi.every(id => fucina[id] > fucina.piuCritico * 1.3), JSON.stringify(fucina));
});

// Prima di ogni azione nemica, l'intenzione mostrata deve essere quello che succede a ogni bersaglio
test('intenzioni esatte in run intere nella Fucina', () => {
  let colpi = 0, aTutti = 0, cadute = 0, caldi = 0, scudi = 0;
  for (let seme = 0; seme < 420; seme++) {
    const p = progressi({ nodi: seme % 2 ? Object.keys(DATI.nodi) : [], gear: Object.fromEntries(['spada', 'corazza', 'arco', 'mantello', 'bastone', 'veste'].map(id => [id, tappa(DATI, id, 3)])) });
    for (const id of Object.keys(p.livelli)) p.livelli[id] = 3;
    const s = R.nuovaRun(seme, p, false, 'fucina');
    if (seme % 4 === 0) s.buff.push('fusione', 'incendio', 'piuCritico');
    if (seme % 5 === 0) s.buff.push('secondaVita');
    for (let i = 0; s.fase !== 'sconfitta' && s.fase !== 'vittoria'; i++) {
      assert.ok(i < 5000);
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[seme % s.offerta.length]); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'azione') { const m = seme % 3 ? R.sceltaAutomatica(s) : { skill: DATI.personaggi[s.attore].skill[0], bersaglio: R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id }; R.esegui(s, m.skill, m.bersaglio); continue; }
      const previste = R.previsioni(s), ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
      if (k < 0 || !ev[k].bersagli.length) continue;
      const p = previste[ev[k].id], dopo = ev.slice(k);
      assert.deepEqual(p.colpi.map(c => c.id), ev[k].bersagli);
      assert.equal(p.azione, ev[k].azione);
      caldi += R.unita(s, ev[k].id).calore > 1;
      for (const c of p.colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id), cade = dopo.some(e => e.tipo === 'morte' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito, c.cade], [danno.valore, danno.assorbito, cade]);
        colpi++; aTutti += p.tutti; cadute += cade; scudi += !!c.assorbito;
      }
    }
  }
  assert.ok(colpi > 3000 && aTutti > 1000 && cadute > 50 && caldi > 1000 && scudi > 100, [colpi, aTutti, cadute, caldi, scudi].join());
});

test('salvataggio della versione 2: progressi, ripartenza e run in corso diventano della Cripta', () => {
  const vecchio = JSON.parse(V2), letto = R.leggiSalvataggio(V2);
  assert.equal(vecchio.versione, 2);
  assert.ok(letto.convertito && letto.run);
  assert.deepEqual([letto.progressi.oro, letto.progressi.essenza, letto.progressi.healer], [vecchio.progressi.oro, vecchio.progressi.essenza + R.valoreNodi(vecchio.progressi), 'chierica']);
  assert.deepEqual(letto.progressi.completate, { ...R.nuoviProgressi().completate, cripta: 1 });
  assert.equal(letto.progressi.ripartenza.regione, 'cripta');
  assert.deepEqual([letto.run.regione, letto.run.piano, letto.run.buff], ['cripta', 6, vecchio.run.buff]);
  const s = letto.run, m = R.sceltaAutomatica(s);
  assert.ok(R.esegui(s, m.skill, m.bersaglio), 'la run riprende');
  assert.ok(R.regioneAperta(letto.progressi, 'fucina'));
  const mai = JSON.parse(V2); mai.progressi.gear.zannaRe = 0; mai.progressi.equip.lui.arma = 'spada'; mai.run = null;
  assert.equal(R.regioneAperta(R.leggiSalvataggio(JSON.stringify(mai)).progressi, 'fucina'), false);
});

test('salvataggio nella Fucina: si riprende identico; una regione chiusa o sconosciuta si scarta', () => {
  const p = progressi(), s = R.iniziaRun(p, 9, false, 'fucina');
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
