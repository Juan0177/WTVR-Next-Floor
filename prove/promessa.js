// Prove di Promessa da bambini: uno dei due va in panchina, l'altro prende metà delle sue statistiche, le sue mosse e i colpi. node --test prove/promessa.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false });
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, K = DATI.ulti.promessa, copia = x => JSON.parse(JSON.stringify(x));

function scontro(chi = ['chierica'], { quanti = 2, regole = R } = {}) {
  const p = regole.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: Object.keys(DATI.personaggi).filter(id => R.ultiDi(id)), nodi: ['aprePromessa'], ulti: 'promessa' });
  const s = regole.nuovaRun(7, p, false, 'cripta', 0, null, ['lui', 'lei', ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 1, mira: 'lei', turni: 0, attesa: 3000 }));
  for (const e of s.eroi) Object.assign(e, { eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200 });
  Object.assign(s, { punti: 5, intesa: 0, energia: K.energia, fase: 'azione', attore: 'lui' });
  return { p, s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const lancia = (s, resta) => { const ev = R.lanciaUlti(s, 'promessa', resta); assert.ok(ev, R.bloccoUlti(s, 'promessa')); return ev; };
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 5000; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const usa = (s, u, skill, b) => { agisce(s, u); s.punti = 5; const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill}: ${R.blocco(s, skill)}`); return ev; };

test('chi resta lo sceglie il giocatore, e si prende metà delle statistiche dell\'altro', () => {
  for (const [resta, esce] of [['lui', 'lei'], ['lei', 'lui']]) {
    const c = scontro(), { s } = c, e = c[resta], altro = c[esce], prima = copia(e);
    Object.assign(altro, { pv: 600, critico: 0.4, critDanno: 0.6 });
    assert.equal(R.suUno(s, 'promessa'), true);
    assert.deepEqual(R.bersagliValidi(s, 'promessa').map(x => x.id).sort(), ['lei', 'lui']);
    lancia(s, resta);
    assert.deepEqual([e.pvMax, e.pv, e.attacco], [1500, 1300, 150]);
    assert.equal(e.velocita, prima.velocita + Math.round(altro.velocita * K.somma));
    assert.ok(Math.abs(e.critico - prima.critico - 0.2) < 1e-9);
    assert.ok(Math.abs(e.critDanno - prima.critDanno - (0.6 + DATI.generali.critMoltiplicatore - 1) / 2) < 1e-9);
    assert.equal(e.attira, K.attira);
    assert.deepEqual([altro.panca, altro.pv, altro.pvPanca], [1, 0, 600]);
    assert.equal(s.energia, 0);
  }
});
test('chi resta ha sei mosse, anche se era il turno di chi esce', () => {
  const { s, lei, lui, n } = scontro();
  lancia(s, 'lei');
  assert.equal(s.attore, 'lei', 'il turno passa a chi resta');
  assert.deepEqual(R.mosseEroe(lei), [...D.personaggi.lei.skill, ...D.personaggi.lui.skill]);
  assert.equal(R.mosseEroe(lei).length, 6);
  for (const id of R.mosseEroe(lei)) assert.ok(['turno'].every(m => R.blocco(s, id) !== m), id);
  assert.ok(R.esegui(s, 'spazzata', null));
  assert.ok(s.nemici.every(x => x.sbilanciato), 'Jane usa Spazzata');
  const ev = usa(s, lei, 'freccia', n);
  assert.ok(ev.some(x => x.tipo === 'combo'), 'le combo si fanno da soli');
  assert.equal(lui.pv, 0);
});
test('John usa le mosse di Jane con i suoi vantaggi: marca, colpisce, e su chi è sbilanciato la freccia fa di più', () => {
  const { s, lui, n } = scontro();
  lancia(s, 'lui');
  usa(s, lui, 'marchio', n);
  assert.ok(n.marchiato);
  assert.ok(usa(s, lui, 'affondo', n).some(x => x.tipo === 'combo'));
  assert.ok(lui.unione, 'due turni: la promessa vale ancora');
  s.attore = 'lui';
  Object.assign(n, { sbilanciato: 0, marchiato: 0 });
  const senza = R.dannoPrevisto(s, 'freccia', n), suo = R.dannoPrevisto(s, 'fendente', n);
  n.sbilanciato = 1;
  assert.ok(Math.abs(R.dannoPrevisto(s, 'freccia', n) - senza * DATI.generali.moltSbilanciato) <= 1);
  assert.equal(R.dannoPrevisto(s, 'fendente', n), suo, 'per le sue mosse non cambia');
});
test('dopo tre turni di chi resta torna tutto com\'era, con la vita che aveva', () => {
  const { s, lui, lei, chierica, n } = scontro(), prima = copia(lui);
  lei.pv = 300;
  lancia(s, 'lui');
  R.esegui(s, 'fendente', n.id);              // il turno in cui la lancia è il primo
  usa(s, chierica, 'luce', n);                // i turni degli altri non contano
  usa(s, lui, 'fendente', n);
  assert.equal(lui.unione.turni, 1);
  const ev = usa(s, lui, 'fendente', n);
  assert.ok(ev.some(x => x.tipo === 'rientra' && x.id === 'lei'));
  assert.deepEqual([lei.pv, lei.panca, lei.pvPanca, lui.unione, lui.attira], [300, 0, 0, null, 0]);
  for (const k of ['pvMax', 'attacco', 'velocita', 'critico', 'critDanno', 'energiaBase', 'colpiForti', 'piuPropri']) assert.equal(lui[k], prima[k], k);
  assert.deepEqual(R.mosseEroe(lui), D.personaggi.lui.skill);
  s.energia = K.energia;
  assert.equal(R.bloccoUlti(s, 'promessa'), null, 'si può promettere di nuovo');
});
test('attira cinque colpi a bersaglio singolo, e lo si vede prima', () => {
  const { s, lui, n } = scontro(['chierica', 'pietra']);
  lancia(s, 'lui');
  s.nemici.length = 1;
  for (let i = K.attira; i > 0; i--) {
    n.mira = 'chierica'; Object.assign(s, { fase: 'avanza', attore: null });
    for (const x of s.eroi) x.attesa = 5000;
    n.attesa = 1;
    assert.equal(R.previsioni(s)[n.id].bersaglio, 'lui', 'colpo ' + i);
    assert.equal(R.avanza(s).find(x => x.tipo === 'azioneNemico').bersagli[0], 'lui');
    assert.equal(lui.attira, i - 1);
  }
  n.mira = 'chierica'; s.fase = 'avanza'; s.attore = null; n.attesa = 1;
  assert.equal(R.previsioni(s)[n.id].bersaglio, 'chierica', 'finiti i colpi non attira più');
});
test('se Rocco provoca, i colpi vanno a lui e quelli attirati non si consumano', () => {
  const { s, lui, pietra, n } = scontro(['pietra']);
  lancia(s, 'lui');
  pietra.provoca = 1;
  assert.equal(agisce(s, n).find(x => x.tipo === 'azioneNemico').bersagli[0], 'pietra');
  assert.equal(lui.attira, K.attira);
});
test('se chi resta cade, l\'altro entra al suo posto', () => {
  const { s, lui, lei, n } = scontro([]), attacco = lui.attacco;
  lancia(s, 'lui');
  Object.assign(lui, { pv: 1 }); n.attacco = 1e5;
  const ev = agisce(s, n), tipi = ev.map(x => x.tipo);
  assert.ok(tipi.indexOf('morte') < tipi.indexOf('rientra'));
  assert.deepEqual([lui.pv, lui.attacco, lui.unione, lei.pv, lei.panca], [0, attacco, null, 1000, 0]);
  assert.notEqual(s.fase, 'sconfitta');
  assert.equal(R.bloccoUlti(s, 'promessa'), 'aTerra', 'con uno solo dei due non si promette');
});
test('chi è in panchina non si cura, non si rialza e non conta come caduto', () => {
  const { s, lui, lei, chierica } = scontro();
  lancia(s, 'lui');
  assert.ok(!R.bersagliValidi(s, 'cura').includes(lei));
  assert.ok(!R.bersagliValidi(s, 'alba').includes(lei));
  assert.ok(!R.barraTurni(s).some(x => x.id === 'lei'));
  s.energia = K.energia;
  assert.equal(R.bloccoUlti(s, 'promessa'), 'attivo');
  assert.ok(s.eroi.every(e => !e.sconforto), 'nessun calo di morale');
  assert.ok(chierica.pv > 0 && lui.pv > 0);
});
test('vinto lo scontro si torna in due', () => {
  const { s, lui, lei, n } = scontro([], { quanti: 1 });
  lei.pv = 400;
  lancia(s, 'lui');
  n.pv = 1;
  const ev = R.esegui(s, 'fendente', n.id);
  assert.ok(ev.some(x => x.tipo === 'rientra'));
  assert.deepEqual([lui.unione, lei.panca, lui.pvMax], [null, 0, 1000]);
  assert.ok(lei.pv >= 400);
});
test('si salva e si riprende a metà della promessa; una rovinata no', () => {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: ['chierica'], essenza: 1e6 });
  R.sbloccaRamo(p, 'coppia');
  p.ulti = 'promessa';
  const s = R.iniziaRun(p, 7);
  for (const n of s.nemici) n.pv = n.pvMax = 1e5;   // la zona è già finita: qui sarebbero deboli quanto la squadra, e la ulti li batterebbe tutti
  while (s.fase !== 'azione') R.avanza(s);
  s.energia = K.energia;
  lancia(s, 'lei');
  const leggi = x => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run;
  assert.deepEqual(leggi(s), copia(s));
  for (const rovina of [x => { x.eroi[1].unione.con = 'chierica'; }, x => { x.eroi[1].unione.turni = 9; }, x => { delete x.eroi[1].unione.prima.attacco; }, x => { x.eroi[1].unione = null; }, x => { x.eroi[0].pvPanca = 0; }]) {
    const x = copia(s); rovina(x); assert.equal(leggi(x), null);
  }
});
test('Auto la usa e arriva in fondo a uno scontro senza mosse non valide', () => {
  const vero = creaRegole(VERI);
  let lanci = 0, unite = 0;
  for (let seme = 1; seme <= 30; seme++) {
    const p = vero.nuoviProgressi();
    for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
    Object.assign(p, { reclute: ['chierica', 'pietra'], nodi: ['aprePromessa'], ulti: 'promessa' });
    const s = vero.iniziaRun(p, seme);
    s.energia = K.energia;
    for (const n of s.nemici) n.pv = n.pvMax *= 4;
    for (let i = 0; i < 400 && ['avanza', 'azione'].includes(s.fase); i++) {
      const u = vero.ultiAutomatica(s);
      if (u) { assert.ok(vero.lanciaUlti(s, u.ulti, u.bersaglio)); lanci += u.ulti === 'promessa'; continue; }
      if (s.fase === 'avanza') { assert.ok(vero.avanza(s)); continue; }
      const m = vero.sceltaAutomatica(s), e = vero.unita(s, s.attore);
      if (e.unione && !D.personaggi[e.id].skill.includes(m.skill)) unite++;
      assert.ok(vero.esegui(s, m.skill, m.bersaglio), `${e.id} ${m.skill}: ${vero.blocco(s, m.skill)}`);
    }
  }
  assert.ok(lanci > 10 && unite > 10, `${lanci} ${unite}`);
});
test('il testo dice i numeri veri, nelle due lingue', () => {
  const { s } = scontro(), v = R.valoriUlti(s, 'promessa');
  assert.deepEqual(v, { turni: K.resta, percento: K.somma * 100, colpi: K.attira });
  for (const T of Object.values(TESTI)) for (const k of Object.keys(v)) assert.ok(T.ulti.promessa.testo.includes(`{${k}}`), k);
});
