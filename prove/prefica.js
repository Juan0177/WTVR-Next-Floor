// Prove della Prefica: node --test prove/prefica.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const G = DATI.generali, { fossa, rintocco, veglia } = DATI.skill, { cordoglio } = DATI.passive, { requiem, bloodCurse, ultimoSaluto } = DATI.ulti;
const TUTTI = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo && !DATI.gilda.personaggi[id]);

function progressi({ nodi = [], ulti, tratti = [], completate = Object.keys(DATI.regioni) } = {}) {
  const p = R.nuoviProgressi();
  for (const id of completate) p.completate[id] = p.vinti[id] = 1;
  p.reclute = [...TUTTI]; p.nodi = nodi; p.tratti = tratti;
  if (ulti) p.proprie.prefica = ulti;
  return require('./carica').tutteLeUlti(R, p);
}
// Nemici robusti e fermi, tocca a "chi"
function scontro({ squadra = ['lui', 'lei', 'prefica', 'assassino'], chi = 'prefica', nemici = ['gladiatore', 'gladiatore'], buff = [], ...opzioni } = {}) {
  const s = R.nuovaRun(1, progressi(opzioni), false, 'cripta', 0, null, squadra), base = JSON.stringify(s.nemici[0]);
  Object.assign(s, { buff, potenziati: [], punti: 3, intesa: 0, fase: 'azione', attore: chi });
  s.nodi = opzioni.nodi || [];
  s.nemici = nemici.map((tipo, i) => ({ ...JSON.parse(base), id: 'n' + i, tipo, pv: 500000, pvMax: 500000, attesa: 5000 + i, attacco: 1, sangue: [] }));
  return { s, ...Object.fromEntries(s.eroi.map(x => [x.id, x])), n: s.nemici[0], m: s.nemici[1] };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
const carica = (...eroi) => { for (const e of eroi) e.energia = 999; };
// Fa cadere un eroe con un colpo di un nemico
function cade(s, n, e) {
  for (const x of s.eroi) x.attesa = x.pv > 0 ? 5000 : x.attesa;
  for (const x of s.eroi) x.guardia = 0;
  Object.assign(n, { tipo: 'scheletro', attacco: 1e6, mira: e.id, attesa: 1, turni: 0 });
  Object.assign(s, { fase: 'avanza', attore: null });
  const ev = R.avanza(s);
  Object.assign(n, { tipo: 'gladiatore', attacco: 1, attesa: 5000 });
  assert.equal(e.pv, 0, `${e.id} doveva cadere`);
  return ev;
}
const circa = (a, b, m) => assert.ok(Math.abs(a - b) <= 1, `${m || ''} ${a} invece di ${b}`);

test('arrivo: solo con una Stampede vinta, e chi l\'ha già vinta la riceve subito', () => {
  const p = R.nuoviProgressi();
  for (const id of ['cripta', 'fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'giardino']) { p.completate[id] = 1; p.vinti[DATI.regioni[id].capo] = 1; }
  for (const id of Object.keys(DATI.gear)) if (DATI.gear[id].unico) p.gear[id] = 1;
  p.reclute = TUTTI.filter(id => id !== 'prefica');
  assert.equal(R.reclutaInArrivo(p), null);
  p.stampede.vinte = 1;
  assert.equal(R.reclutaInArrivo(p), 'prefica');
  const letta = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)).progressi;
  assert.equal(R.reclutaInArrivo(letta), 'prefica');
  p.healer = 'chierica';
  assert.ok(R.accogli(p, 'prefica'));
  assert.equal(p.healer, 'chierica', 'non caccia Clara da sola');
  for (const l of Object.keys(TESTI)) assert.equal(TESTI[l].scene.prefica.length, DATI.personaggi.prefica.scena.length);
});

test('nella storia prende il posto di Clara, e viceversa: insieme non ci stanno', () => {
  const p = progressi();
  R.scegliRecluta(p, 'chierica');
  assert.ok(R.scegliRecluta(p, 'prefica'));
  assert.ok(R.squadra(p).includes('prefica') && !R.squadra(p).includes('chierica'));
  assert.ok(R.scegliRecluta(p, 'chierica'));
  assert.ok(!R.squadra(p).includes('prefica'));
  assert.ok(R.rivali(['chierica', 'lui', 'prefica']) && !R.rivali(['chierica', 'lui']));
});

test('con Clara: niente punti abilità, e sei strati di demoralizzazione che non passano', () => {
  const { s, lui, n } = scontro({ squadra: ['lui', 'lei', 'chierica', 'prefica'], chi: 'lui' });
  R.preparaScontro ? null : null;
  for (const e of s.eroi) e.demoralizzato = G.rivali.strati;
  const senza = scontro({ squadra: ['lui', 'lei', 'prefica'], chi: 'lui' });
  const base = DATI.personaggi.lui.skill[0];
  circa(R.dannoPrevisto(s, base, n), R.dannoPrevisto(senza.s, base, senza.n) * (1 - G.morale.danno) ** 6);
  const { punti } = s;
  assert.ok(DATI.skill[base].guadagno > 0);
  R.esegui(s, base, n.id);
  assert.equal(s.punti, punti);
  assert.equal(lui.demoralizzato, 6);
});

test('con Clara nella Stampede: gli strati ci sono dall\'inizio, e le squadre proposte non le mettono insieme', () => {
  const p = progressi();
  p.gilda = require('./carica').seiGilda(DATI);
  for (const l of R.squadreProposte(p)) assert.ok(!R.rivali(l), l.join());
  const una = ['lui', 'lei', 'chierica', 'prefica'], due = R.perStampede(p).filter(id => !una.includes(id)).slice(0, DATI.stampede.quanti);
  const s = R.iniziaStampede(p, 1, [una, due]);
  R.entraOndata(s); R.scegliBuff(s, s.offerta[0]);
  assert.ok(s.eroi.every(e => e.demoralizzato === 6), s.eroi.map(e => e.demoralizzato).join());
});

test('Fossa comune raduna come il Raduno di Juan: un colpo su uno li prende tutti, fino al suo turno', () => {
  const { s, prefica, lui, n, m } = scontro();
  assert.ok(R.esegui(s, 'fossa', n.id));
  assert.ok(n.radunato && m.radunato);
  assert.equal(n.maledetto, fossa.maledice);
  assert.ok(s.eroi.filter(e => e.pv > 0).every(e => e.benedetto > 0), 'la maledizione benedice la squadra');
  tocca(s, 'lui');
  const prima = [n.pv, m.pv];
  R.esegui(s, DATI.personaggi.lui.skill[0], n.id);
  assert.ok(n.pv < prima[0] && m.pv < prima[1]);
  for (const e of s.eroi) e.attesa = 900;
  prefica.attesa = 1; Object.assign(s, { fase: 'avanza', attore: null });
  R.avanza(s);
  assert.equal(n.radunato + m.radunato, 0);
  s.punti = 3;
  assert.ok(R.blocco(s, 'fossa'), 'non due volte di fila');
});

test('ogni sua cura: −2% di vita massima, +2% di attacco e di difesa, e si somma', () => {
  const { s, lui, n } = scontro(), { pallore } = cordoglio, base = DATI.personaggi.lui.skill[0], max = lui.pvMax;
  const danno = R.dannoPrevisto({ ...s, attore: 'lui' }, base, n);
  lui.pv = Math.round(max * 0.2);
  R.esegui(s, 'rintocco', n.id);
  assert.equal(lui.pallore, 1);
  circa(lui.pvMax, max * (1 - pallore));
  lui.pv = Math.round(max * 0.2); lui.benedetto = 0; tocca(s, 'prefica');
  R.esegui(s, 'veglia');
  assert.equal(lui.pallore, 2);
  circa(R.dannoPrevisto({ ...s, attore: 'lui' }, base, n), danno * (1 + 2 * pallore));
  circa(lui.pvMax + lui.vitaTolta, max);
});

test('qualsiasi sua cura fa crescere la parte grigia, anche a chi è già a vita piena', () => {
  const casi = {
    veglia: ({ s }) => R.esegui(s, 'veglia'),
    rintocco: ({ s, n }) => R.esegui(s, 'rintocco', n.id),
    requiem: ({ s, prefica }) => { carica(prefica); return R.lanciaUlti(s, 'requiem'); },
    ultimoSaluto: ({ s, prefica, assassino }) => { carica(prefica); assassino.energia = 9999; return R.lanciaUlti(s, 'ultimoSaluto'); },
  };
  for (const [id, fa] of Object.entries(casi)) for (const parte of [1, 0.5]) {
    const c = scontro({ ulti: 'requiem' }), { s } = c, chi = id === 'rintocco' ? 1 : s.eroi.length;
    for (const e of s.eroi) e.pv = Math.round(e.pvMax * parte);
    assert.ok(fa(c), id);
    const pallidi = s.eroi.filter(e => e.pallore === 1);
    assert.equal(pallidi.length, chi, `${id}, vita ${parte}`);
    for (const e of pallidi) assert.ok(e.vitaTolta > 0 && e.pv > 0 && e.pv <= e.pvMax, `${id}, ${e.id}`);
  }
  const { s } = scontro({ nodi: ['varietaPrefica'] }), prima = s.eroi.reduce((t, e) => t + e.pallore, 0);
  s.eroi.find(e => e.id === 'prefica').ultima = 'rintocco';
  R.esegui(s, 'fossa', s.nemici[0].id);
  assert.equal(s.eroi.reduce((t, e) => t + e.pallore, 0), prima + 1, 'anche la cura di Strofa nuova');
});

test('Requiem rialza ogni volta, da non morto: −20% di vita massima a volta, e niente benedizioni', () => {
  const { s, prefica, lui, n } = scontro({ ulti: 'requiem' });
  let max = lui.pvMax;
  for (const volta of [1, 2, 3]) {
    cade(s, n, lui);
    carica(prefica);
    assert.ok(R.lanciaUlti(s, 'requiem'), 'volta ' + volta);
    assert.ok(lui.pv > 0);
    assert.equal(lui.nonMorto, volta);
    max = Math.round(max * (1 - requiem.nonMorto));
    circa(lui.pvMax, max, 'vita massima, volta ' + volta);
    circa(lui.pv, max * requiem.rialza);
    assert.equal(lui.benedetto, 0, 'non accetta benedizioni');
    assert.ok(s.eroi.filter(e => e !== lui).every(e => e.benedetto > 0));
  }
});

test('la demoralizzazione dura il 15% in più per ogni non morto in piedi, senza un limite', () => {
  for (const quanti of [0, 1, 2, 3]) {
    const { s, n, assassino, ...e } = scontro();
    const altri = [e.lui, e.lei, e.prefica].slice(0, quanti);
    for (const x of altri) x.nonMorto = 1;
    cade(s, n, assassino);
    const atteso = G.morale.turni * (1 + G.morale.nonMorto * quanti);
    assert.ok(Math.abs(e.lei.sconforto - atteso) < 0.011, `${quanti}: ${e.lei.sconforto} invece di ${atteso}`);
  }
  const { s, lui, n } = scontro({ chi: 'lui' }), base = DATI.personaggi.lui.skill[0], pieno = R.dannoPrevisto(s, base, n);
  lui.sconforto = 0.45;
  circa(R.dannoPrevisto(s, base, n), pieno * (1 - G.morale.danno * 0.45), 'l\'ultimo pezzo di turno');
});

test('Blood Curse: per 3 suoi turni ogni colpo lascia il 40% di danno puro, in 4 turni, e i colpi si sommano', () => {
  const { s, prefica, lui, n } = scontro({ ulti: 'bloodCurse', nemici: ['bruto', 'gladiatore'] }), { turni, parte, dura } = bloodCurse.sangue;
  n.tipo = 'gladiatore';
  assert.deepEqual([turni, parte, dura], [3, 0.4, 4]);
  carica(prefica);
  const pv = s.eroi.map(e => e.pv);
  assert.ok(R.lanciaUlti(s, 'bloodCurse'));
  assert.deepEqual(s.eroi.map(e => e.pv), pv, 'non cura');
  assert.equal(prefica.maleficio, 3);
  const base = DATI.personaggi.lui.skill[0];
  let vita = n.pv, fatto;
  tocca(s, 'lui'); R.esegui(s, base, n.id);
  fatto = vita - n.pv;
  assert.equal(n.sangue.length, dura);
  circa(n.sangue[0], fatto * parte / dura);
  tocca(s, 'lui'); R.esegui(s, base, n.id);
  circa(n.sangue[0], 2 * fatto * parte / dura, 'due colpi');
  const passa = () => { for (const e of s.eroi) e.attesa = 5000; n.attesa = 1; Object.assign(s, { fase: 'avanza', attore: null }); return R.avanza(s).filter(x => x.tipo === 'danno' && x.sangue).reduce((q, x) => q + x.valore + x.assorbito, 0); };
  prefica.maleficio = 0;                      // anche un contrattacco lascerebbe la sua maledizione: qui si contano solo i due colpi
  const tolti = [1, 2, 3, 4, 5].map(passa);
  for (const x of tolti.slice(0, 4)) circa(x, 2 * fatto * parte / dura, tolti.join());
  assert.equal(tolti[4], 0, 'dopo 4 turni finisce');
  prefica.maleficio = 3;
  for (const resta of [2, 1, 0]) { for (const e of s.eroi) e.attesa = 5000; n.attesa = 5000; prefica.attesa = 1; Object.assign(s, { fase: 'avanza', attore: null }); R.avanza(s); assert.equal(prefica.maleficio, resta); }
  tocca(s, 'lui'); R.esegui(s, base, n.id);
  assert.equal(n.sangue.length, 0, 'finiti i 3 turni non ne lascia più');
});

test('Blood Curse: i nemici oscuri sono immuni, sacri e neutri la prendono per intero, e la difesa non conta', () => {
  const lascia = tipo => {
    const { s, prefica, n } = scontro({ ulti: 'bloodCurse', nemici: [tipo] });
    carica(prefica); R.lanciaUlti(s, 'bloodCurse');
    tocca(s, 'lui'); R.esegui(s, DATI.personaggi.lui.skill[0], n.id);
    return n.sangue[0] || 0;
  };
  assert.equal(R.indole({ tipo: 'spettro' }), 'oscuro');
  assert.equal(R.indole({ tipo: 'giurato' }), 'sacro');
  assert.equal(lascia('spettro'), 0);
  assert.ok(lascia('giurato') > 0);
  assert.equal(lascia('giurato'), lascia('gladiatore'));
});

test('Blood Curse finisce se lei cade, e non rialza nessuno', () => {
  const { s, prefica, lui, n } = scontro({ ulti: 'bloodCurse' });
  cade(s, n, lui);
  carica(prefica); assert.ok(R.lanciaUlti(s, 'bloodCurse'));
  assert.equal(lui.pv, 0);
  cade(s, n, prefica);
  tocca(s, 'lei'); R.esegui(s, DATI.personaggi.lei.skill[0], n.id);
  assert.equal(n.sangue.length, 0);
});

test('ha una sola ulti in due, ed è con Elio', () => {
  const sue = Object.keys(DATI.ulti).filter(id => DATI.ulti[id].con && [DATI.ulti[id].di, DATI.ulti[id].con].includes('prefica'));
  assert.deepEqual(sue, ['ultimoSaluto']);
  const { s, prefica, assassino, lui, n, m } = scontro();
  carica(prefica, assassino); assassino.energia = 9999;
  lui.pv = Math.round(lui.pvMax * 0.3);
  const prima = [n.pv, m.pv, lui.pvMax];
  assert.equal(R.bloccoUlti(s, 'ultimoSaluto'), null);
  assert.ok(R.lanciaUlti(s, 'ultimoSaluto'));
  assert.ok(n.pv < prima[0] && m.pv < prima[1] && n.maledetto > 0);
  assert.ok(lui.pallore === 1 && lui.pvMax < prima[2], 'anche questa è una sua cura');
  assert.equal(ultimoSaluto.con, 'assassino');
});

test('le sue mosse curano, benedicono e non danno mai scudo', () => {
  for (const id of ['requiem', 'bloodCurse', 'ultimoSaluto', ...DATI.personaggi.prefica.skill]) { const k = DATI.ulti[id] || DATI.skill[id]; assert.ok(!k.scudoParte && !k.granitoTutti && !k.scuda && !k.scudo, id); }
  const { s, n } = scontro();
  for (const e of s.eroi) { e.pv = Math.round(e.pvMax / 2); }
  R.esegui(s, 'veglia');
  assert.ok(s.eroi.every(e => e.scudo === 0));
  assert.ok(rintocco.cura > 0 && veglia.curaTutti > 0 && n.pv > 0);
});

// Vince subito lo scontro in corso
function vinci(s, n) {
  s.nemici = [n]; n.pv = 1; tocca(s, 'lei');
  R.esegui(s, DATI.personaggi.lei.skill[0], n.id);
  assert.ok(!['avanza', 'azione', 'parata'].includes(s.fase), s.fase);
}

test('a fine scontro la vita massima tolta resta, con il suo pallore: passano non morto e demoralizzazione', () => {
  const { s, prefica, lui, lei, n } = scontro({ ulti: 'requiem' }), max = lui.pvMax, maxLei = lei.pvMax;
  lei.pv = Math.round(maxLei / 2);
  cade(s, n, lui); carica(prefica); R.lanciaUlti(s, 'requiem');
  const tolta = lui.vitaTolta;
  assert.ok(tolta > 0 && lei.vitaTolta > 0 && lei.pallore === 1);
  const toltaLei = lei.vitaTolta;
  vinci(s, n);
  assert.deepEqual([lui.vitaTolta, lui.pvMax, lui.nonMorto, lui.demoralizzato], [tolta, max - tolta, 0, 0]);
  assert.deepEqual([lei.vitaTolta, lei.pvMax, lei.pallore], [toltaLei, maxLei - toltaLei, 1]);
});

test('la cura tra uno scontro e l\'altro non riempie la parte grigia, nemmeno al riposo, e la run dopo comincia intera', () => {
  const { s, lui, n } = scontro({ ulti: 'requiem' }), max = lui.pvMax, tolta = Math.round(max * 0.3);
  Object.assign(lui, { vitaTolta: tolta, pvMax: max - tolta, pv: max - tolta - 1 });
  vinci(s, n);
  assert.deepEqual([lui.pv, lui.pvMax, lui.vitaTolta], [max - tolta, max - tolta, tolta]);
  R.scegliBuff(s, s.offerta[0]);
  assert.deepEqual([lui.pv, lui.pvMax, lui.vitaTolta], [max - tolta, max - tolta, tolta], 'nello scontro dopo');
  s.fase = 'riposo'; lui.pv -= 1;
  assert.ok(R.riposa(s, 'cura'));
  assert.deepEqual([lui.pv, lui.pvMax, lui.vitaTolta], [max - tolta, max - tolta, tolta], 'dopo il riposo');
  assert.equal(R.nuovaRun(1, progressi(), false, 'cripta', 0, null, ['lui', 'lei', 'prefica']).eroi[0].vitaTolta, 0);
});

test('chi sale di livello tiene la stessa parte di vita massima tolta', () => {
  const p = progressi(); p.livelli.lui = 1;
  const s = R.nuovaRun(1, p, false, 'arena', 0, null, ['lui', 'lei', 'prefica']), lui = s.eroi[0], max = lui.pvMax, tolta = Math.round(max * 0.2);
  Object.assign(lui, { vitaTolta: tolta, pvMax: max - tolta, pv: max - tolta, esperienza: 1e9 });
  while (s.fase === 'avanza') R.avanza(s);
  s.nemici = s.nemici.slice(0, 1); Object.assign(s.nemici[0], { pv: 1, scudo: 0 }); tocca(s, 'lei'); s.trono = null;
  R.esegui(s, DATI.personaggi.lei.skill[0], s.nemici[0].id);
  assert.ok(s.saliti.some(x => x.id === 'lui'), JSON.stringify(s.saliti));
  assert.ok(lui.pvMax + lui.vitaTolta > max);
  circa(lui.vitaTolta, (lui.pvMax + lui.vitaTolta) * 0.2);
  assert.ok(lui.pv <= lui.pvMax);
});

test('una run salvata tra due scontri si riprende con la parte grigia', () => {
  const p = R.nuoviProgressi(), s = R.iniziaRun(p, 7), lui = s.eroi[0], max = lui.pvMax;
  Object.assign(lui, { vitaTolta: 20, pvMax: max - 20, pv: max - 20, pallore: 3 });
  while (s.fase === 'avanza') R.avanza(s);
  vinci(s, s.nemici[0]);
  assert.equal(s.fase, 'buff');
  const run = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run;
  assert.deepEqual([run.eroi[0].pvMax, run.eroi[0].vitaTolta, run.eroi[0].pallore], [max - 20, 20, 3]);
});

test('una run salvata prima di lei si legge ancora', () => {
  const p = R.nuoviProgressi(), s = R.nuovaRun(1, p), testo = JSON.parse(R.scriviSalvataggio(p, {}, s));
  const vecchia = JSON.stringify(testo).replaceAll(`"versione":${DATI.versioneSalvataggio}`, '"versione":43').replace(/"(nonMorto|pallore|vitaTolta|demoralizzato|maleficio)":0,/g, '').replaceAll('"sangue":[],', '');
  const letta = R.leggiSalvataggio(vecchia);
  assert.ok(letta?.run, JSON.stringify(letta).slice(0, 200));
  assert.ok(letta.run.eroi.every(e => e.nonMorto === 0 && e.vitaTolta === 0 && e.maleficio === 0));
});

test('l\'Auto gioca con lei fino in fondo senza mosse rifiutate, con tutte e due le ulti', () => {
  for (const ulti of ['requiem', 'bloodCurse']) for (let seme = 1; seme <= 6; seme++) {
    const s = R.nuovaRun(seme, progressi({ ulti }), false, 'giardino', 0, null, ['lui', 'lei', 'prefica', 'pietra', 'gladiatrice', 'assassino']);
    for (let i = 0; i < 3000 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
      if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
      const u = R.ultiAutomatica(s);
      if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      const m = R.sceltaAutomatica(s);
      assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill);
      for (const e of s.eroi) assert.ok(Number.isFinite(e.pv) && e.pv <= e.pvMax && e.pvMax > 0);
      for (const n of s.nemici) assert.ok(Number.isFinite(n.pv));
    }
  }
});

test('con Promessa da bambini: la vita massima persa durante la promessa resta persa, anche a fine scontro', () => {
  const c = scontro({ squadra: ['lui', 'lei', 'prefica'] }), { s, lui, lei, prefica } = c, piena = [lui.pvMax, lei.pvMax];
  Object.assign(s, { ulti: 'promessa', guida: 'lui', energia: 999, attore: 'lui' });
  assert.ok(R.lanciaUlti(s, 'promessa', null), R.bloccoUlti(s, 'promessa'));
  assert.equal(lei.panca, 1);
  lui.pv = 10; lui.scudo = 0; carica(prefica); tocca(s, 'prefica');
  assert.ok(R.lanciaUlti(s, 'requiem', null));
  assert.equal(lei.pv, 0, 'chi è in panchina non è caduto, e Requiem non lo rialza');
  assert.equal(lei.nonMorto, 0);
  assert.ok(lui.vitaTolta > 0);
  let quota;
  for (const n of s.nemici) Object.assign(n, { attesa: 90000 });
  for (let i = 0; i < 60 && lui.unione; i++) { quota = lui.pvMax / (lui.pvMax + lui.vitaTolta); s.fase = 'avanza'; s.attore = null; R.avanza(s); if (s.fase === 'azione') { s.punti = 5; const id = DATI.personaggi[s.attore].skill[0]; R.esegui(s, id, R.bersagliValidi(s, id)[0].id); } }
  assert.equal(lui.unione, null);
  circa(lui.pvMax, Math.round(piena[0] * quota));
  assert.equal(lui.pvMax + lui.vitaTolta, piena[0]);
  assert.ok(lei.pv > 0);
  const { vitaTolta } = lui;   // da qui in poi una sua cura può toglierne ancora
  for (const n of s.nemici) Object.assign(n, { pv: 1, attesa: 90000 });
  for (let i = 0; i < 20 && s.nemici.some(n => n.pv > 0); i++) { s.fase = 'avanza'; s.attore = null; R.avanza(s); if (s.fase === 'azione') { const id = DATI.personaggi[s.attore].skill[0]; R.esegui(s, id, s.nemici.find(n => n.pv > 0).id); } }
  assert.ok(lui.vitaTolta >= vitaTolta);
  assert.deepEqual([lui.pvMax + lui.vitaTolta, lei.pvMax + lei.vitaTolta], piena);
});

test('una Promessa a metà con la vita tolta dalla Prefica si salva e si riprende', () => {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) { p.completate[id] = 1; for (const x of ['guardiano', 'capo']) if (DATI.regioni[id][x] in p.vinti) p.vinti[DATI.regioni[id][x]] = 1; }
  for (const id of Object.keys(DATI.gear)) if (DATI.gear[id].unico) p.gear[id] = 1;
  p.stampede.vinte = 1;
  Object.assign(p, { reclute: ['prefica'], essenza: 1e6 });
  R.sbloccaRamo(p, 'coppia');
  R.scegliRecluta(p, 'prefica', false);
  p.ultiComprate = ['promessa'];
  assert.ok(R.scegliUlti(p, 'promessa'));
  const s = R.iniziaRun(p, 7);
  for (const n of s.nemici) n.pv = n.pvMax = 1e5;
  while (s.fase !== 'azione') R.avanza(s);
  const lui = s.eroi.find(e => e.id === s.guida), prefica = s.eroi.find(e => e.id === 'prefica');
  Object.assign(s, { energia: DATI.ulti.promessa.energia, attore: lui.id });
  assert.ok(R.lanciaUlti(s, 'promessa', null), R.bloccoUlti(s, 'promessa'));
  lui.pv = 10; prefica.energia = prefica.energiaMassima; tocca(s, 'prefica');
  assert.ok(R.lanciaUlti(s, 'requiem', null), R.bloccoUlti(s, 'requiem'));
  assert.ok(lui.unione && lui.vitaTolta > 0);
  const testo = R.scriviSalvataggio(p, {}, s), { run } = R.leggiSalvataggio(testo);
  assert.deepEqual(run?.eroi, JSON.parse(testo).run.eroi);
  const vecchio = JSON.parse(testo);   // come lo scriveva la versione 46
  vecchio.versione = 46;
  delete vecchio.progressi.ultiComprate; delete vecchio.run.ultiComprate; vecchio.progressi.nodi.push('aprePromessa');
  for (const e of vecchio.run.eroi) { if (e.unione) { e.pvMax += e.vitaTolta; delete e.unione.prima.vitaTolta; } for (const k of ['nonMorto', 'pallore', 'vitaTolta', 'demoralizzato', 'maleficio']) delete e[k]; }
  assert.equal(R.leggiSalvataggio(JSON.stringify(vecchio)).run?.eroi.find(e => e.unione).unione.prima.vitaTolta, 0);
});
