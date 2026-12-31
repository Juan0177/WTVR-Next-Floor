// Prove delle ulti di un solo personaggio, quelle della Sacerdotessa e del Guardiano di pietra: node --test prove/ulti.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli, stessiProgressi } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const { alba, frana, fuocoIncrociato } = DATI.ulti, G = DATI.generali, PROPRIA = G.energiaPropria;

function progressi({ quattro = true, nodi = [] } = {}) {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  assert.ok(R.accogli(p, 'chierica'));
  if (quattro) { p.vinti.colosso = p.gear.piastra = p.completate.fucina = 1; assert.ok(R.accogli(p, 'pietra')); }
  p.nodi = nodi;
  return p;
}
function scontro(opzioni) {
  const s = R.nuovaRun(1, progressi(opzioni));
  Object.assign(s, { punti: 3, intesa: 0, fase: 'azione', attore: 'lui' });
  for (const n of s.nemici) Object.assign(n, { pv: 5000, pvMax: 5000, attesa: 5000 });
  const [lui, lei, chierica, pietra] = s.eroi;
  return { s, lui, lei, chierica, pietra, n: s.nemici[0] };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };

test('John e Jane dividono la ulti, ogni compagno ha la sua', () => {
  for (const [id, { ruolo }] of Object.entries(DATI.personaggi)) assert.equal(!!R.ultiDi(id), ruolo !== 'protagonista', id);
  for (const [id, u] of Object.entries(DATI.ulti)) if (u.di && !u.con) assert.ok((u.sola ? R.ultiSole : R.ultiPer)(u.di).includes(id) && DATI.personaggi[u.di], id);
  for (const T of Object.values(TESTI)) for (const id of Object.keys(DATI.ulti)) assert.ok(T.ulti[id].nome && T.ulti[id].testo);
});

test('energia: ognuno carica solo la sua, con attacco base, skill e colpi subiti', () => {
  const { s, lui, lei, chierica, pietra, n } = scontro();
  tocca(s, 'chierica'); R.esegui(s, 'luce', n.id);
  assert.deepEqual([chierica.energia, pietra.energia, s.energia], [PROPRIA.base, 0, 0]);
  tocca(s, 'pietra'); R.esegui(s, 'granito', 'pietra');
  assert.deepEqual([chierica.energia, pietra.energia, s.energia], [PROPRIA.base, PROPRIA.skill, 0]);
  tocca(s, 'lui'); R.esegui(s, 'fendente', n.id);
  assert.deepEqual([lui.energia, lei.energia, chierica.energia, pietra.energia], [0, 0, PROPRIA.base, PROPRIA.skill]);
  assert.ok(s.energia > 0);
  const condivisa = s.energia;
  Object.assign(n, { tipo: 'scheletro', attacco: 5, mira: 'pietra', attesa: 1, turni: 0 });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null; R.avanza(s);
  assert.deepEqual([pietra.energia, s.energia], [PROPRIA.skill + PROPRIA.colpo, condivisa]);
  chierica.energia = alba.energia - 1;
  tocca(s, 'chierica'); R.esegui(s, 'luce', n.id);
  assert.equal(chierica.energia, alba.energia, 'non supera il massimo');
});

test('si lanciano solo con la propria energia, in piedi, anche nel turno di altri e senza perdere il turno', () => {
  const { s, lui, chierica } = scontro();
  s.energia = 100;
  assert.equal(R.bloccoUlti(s, 'alba'), 'energia');
  assert.equal(R.lanciaUlti(s, 'alba'), null);
  chierica.energia = alba.energia; lui.pv = 0; s.attore = 'lei';
  assert.equal(R.bloccoUlti(s, 'alba'), null, 'non le serve la coppia');
  const attese = s.eroi.map(e => e.attesa);
  const [ev] = R.lanciaUlti(s, 'alba');
  assert.deepEqual([ev.tipo, ev.ulti, ev.id], ['ulti', 'alba', 'chierica']);
  assert.deepEqual([s.fase, s.attore, chierica.energia, s.energia], ['azione', 'lei', 0, 100]);
  assert.deepEqual(s.eroi.slice(1).map(e => e.attesa), attese.slice(1));
  assert.ok(lui.pv > 0);
  chierica.energia = alba.energia; chierica.pv = 0;
  assert.equal(R.bloccoUlti(s, 'alba'), 'aTerra');
  s.fase = 'buff';
  assert.equal(R.bloccoUlti(s, 'frana'), 'adesso');
  assert.equal(R.bloccoUlti(scontro({ quattro: false }).s, 'frana'), 'aTerra', 'senza di lui non c\'è');
});

test('Alba: rialza chi è caduto, che aspetta un turno intero, e la ulti di John e Jane si riapre', () => {
  const { s, lui, lei, chierica, pietra, n } = scontro();
  Object.assign(s, { energia: 100, attore: 'chierica' });
  n.marchiato = 1;
  for (const e of [lui, pietra]) Object.assign(e, { pv: 0, attesa: 0 });
  chierica.energia = alba.energia;
  assert.equal(R.bloccoUlti(s, 'fuocoIncrociato'), 'aTerra');
  assert.deepEqual(R.previstoAlleati(s, 'alba').map(x => x.id), s.eroi.map(e => e.id));
  assert.equal(R.previstoAlleati(s, 'alba').find(x => x.id === 'lui').cura, Math.round(lui.pvMax * alba.rialza));
  const ev = R.lanciaUlti(s, 'alba');
  for (const e of [lui, pietra]) {
    assert.deepEqual([e.pv, e.scudo], [Math.round(e.pvMax * alba.rialza), 0]);
    assert.equal(e.attesa, R.intervallo ? R.intervallo(e) : DATI.generali.durataRound * 100 / e.velocita);
  }
  assert.deepEqual(ev.filter(e => e.tipo === 'rialzato').map(e => e.id), ['lui', 'pietra']);
  assert.ok(ev.findLast(e => e.tipo === 'rialzato').turni.some(x => x.id === 'lui'));
  assert.deepEqual([lui.benedetto, lei.benedetto], [1, 1]);
  assert.equal(R.bloccoUlti(s, 'fuocoIncrociato'), null);
});

test('Alba rialza ognuno una volta sola per scontro, ma continua a curare chi è in piedi', () => {
  const { s, lui, lei, chierica, pietra } = scontro(), alba_ = () => { chierica.energia = alba.energia; s.energia = 0; return R.lanciaUlti(s, 'alba'); };
  Object.assign(s, { attore: 'chierica' });
  lui.pv = 0; alba_();
  assert.deepEqual(s.eroi.map(e => e.rialzato), [1, 0, 0, 0]);
  lui.pv = pietra.pv = 0; lei.pv = 1;
  assert.deepEqual(R.previstoAlleati(s, 'alba').map(x => x.id), ['lei', 'chierica', 'pietra']);
  alba_();
  assert.equal(lui.pv, 0, 'la seconda volta resta a terra');
  assert.equal(pietra.pv, Math.round(pietra.pvMax * alba.rialza));
  assert.equal(lei.pv, 1 + Math.round(lei.pvMax * alba.curaParte));
  for (const e of [lei, chierica, pietra]) e.pv = e.pvMax;
  chierica.energia = alba.energia;
  assert.equal(R.ultiAutomatica(s), null, 'Auto non la spreca per chi non si rialza');
  R.scegliBuff(Object.assign(s, { fase: 'buff', offerta: ['piuPunti'] }), 'piuPunti');
  assert.ok(s.eroi.every(e => !e.rialzato), 'nello scontro dopo si può di nuovo');
});

test('Auto lancia Alba appena qualcuno è a terra', () => {
  const { s, lui, chierica } = scontro();
  chierica.energia = alba.energia; s.energia = 0;
  assert.equal(R.ultiAutomatica(s), null);
  lui.pv = 0;
  assert.equal(R.ultiAutomatica(s).ulti, 'alba');
});

test('salvataggio della versione 25: chi è a metà run può ancora caricare Alba', () => {
  const p = progressi({ quattro: false });
  const s = R.iniziaRun(p, 5, false, 'cripta'), vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  primaDeiLivelli(DATI, vecchio).versione = 25;
  const suo = q => q.eroi.find(e => e.id === 'chierica');
  Object.assign(suo(vecchio.run), { energia: 70, energiaMassima: 100 });
  for (const e of vecchio.run.eroi) delete e.rialzato;
  const { run } = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.deepEqual([suo(run).energia, suo(run).energiaMassima, suo(run).rialzato], [70, alba.energia, 0]);
});

test('Alba: cura tutti di una parte della vita massima, il resto diventa scudo, e benedice John e Jane', () => {
  const { s, lui, lei, chierica, pietra, n } = scontro();
  pietra.pv = 10; chierica.energia = alba.energia;
  const prevista = R.previstoAlleati(s, 'alba').find(x => x.id === 'pietra');
  R.lanciaUlti(s, 'alba');
  assert.equal(prevista.cura, pietra.pv - 10);
  assert.equal(pietra.pv, 10 + Math.round(pietra.pvMax * alba.curaParte));
  assert.ok(lui.scudo > 0);
  assert.deepEqual([lui, lei, chierica, pietra].map(e => e.benedetto), [1, 1, 0, 0]);
  n.marchiato = 1; s.energia = 100;
  R.lanciaUlti(s, 'fuocoIncrociato', n.id);
  assert.equal(5000 - n.pv, Math.round((lui.attacco + lei.attacco) * fuocoIncrociato.molt * (1 + 2 * DATI.skill.benedizione.benedice)));
});

test('Frana: colpisce e sbilancia tutti, attira i colpi, e Jane ci fa combo', () => {
  const { s, lui, lei, pietra, n } = scontro();
  pietra.energia = frana.energia;
  const prevista = R.dannoPrevisto(s, 'frana', n), ev = R.lanciaUlti(s, 'frana');
  assert.equal(prevista, 5000 - n.pv);
  assert.deepEqual(ev[0].bersagli, s.nemici.map(x => x.id));
  for (const x of s.nemici) assert.deepEqual([5000 - x.pv, x.sbilanciato], [Math.round(pietra.attacco * frana.molt), 1]);
  assert.deepEqual([pietra.provoca, pietra.granito], [1, 0]);
  Object.assign(n, { tipo: 'scheletro', mira: 'lei', turni: 0 });
  lui.guardia = 0;
  assert.equal(R.intenzione(s, n).bersaglio, 'lei', 'questo nemico agisce dopo il suo turno');
  n.attesa = 1;
  assert.equal(R.intenzione(s, n).bersaglio, 'pietra');
  tocca(s, 'lei'); R.esegui(s, 'freccia', n.id);
  assert.equal(s.intesa, 1);
  assert.ok(lei.pv > 0);
});

test('Frana che uccide tutti chiude lo scontro', () => {
  const { s, pietra } = scontro();
  for (const n of s.nemici) n.pv = 1;
  pietra.energia = frana.energia;
  R.lanciaUlti(s, 'frana');
  assert.deepEqual([s.fase, s.attore], ['buff', null]);
});

test('l\'energia resta tra i piani, nella ripartenza e nei salvataggi', () => {
  const p = progressi(), s = R.iniziaRun(p, 3);
  s.piano = 4; s.fase = 'buff'; s.offerta = ['incendio'];
  s.eroi[2].energia = 45; s.eroi[3].energia = 80;
  assert.ok(R.scegliBuff(s, 'incendio'));
  for (const n of s.nemici) n.pv = 1;
  s.eroi[3].energia = frana.energia; s.eroi[2].energia = 45;
  R.lanciaUlti(s, 'frana');
  assert.deepEqual(s.ripartenza.energie, { chierica: 45, pietra: 0 });
  R.scegliBuff(s, s.offerta[0]);
  R.incassa(p, s);
  assert.deepEqual(R.iniziaRun(p, 9, true).eroi.map(e => e.energia), [0, 0, 45, 0]);
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual([letto.progressi, letto.run], [p, s]);
  const rotto = JSON.parse(R.scriviSalvataggio(p, {}, null));
  rotto.progressi.ripartenza.energie.chierica = 1000;
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotto)), null);
});

test('salvataggio della versione 6: energie a zero, non si perde nulla', () => {
  const p = progressi();
  for (const id of Object.keys(p.completate)) if (p.completate[id]) { p.scalati[id] = 10; for (let k = 1; k <= 10; k++) p.materiali.pergamene += R.materialiPiano(id, k).pergamene; }   // la 22 li dà a chi li ha già superati
  const s = R.iniziaRun(p, 3), vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  primaDeiLivelli(DATI, vecchio).versione = 6;
  for (const e of vecchio.run.eroi) delete e.energia;
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto.convertito);
  stessiProgressi(DATI, letto.progressi, { ...p, bestiario: letto.progressi.bestiario });
  assert.deepEqual(letto.run, { ...s, bestiario: letto.run.bestiario });   // il bestiario lo controlla bestiario.js
});

test('Auto: Rocco salva chi rischia, Clara cura il party ferito, nessuno spreca', () => {
  const { s, lui, lei, chierica, pietra, n } = scontro();
  s.nemici = [n];
  chierica.energia = alba.energia; pietra.energia = frana.energia;
  Object.assign(n, { tipo: 'scheletro', attacco: 5, mira: 'lui', attesa: 1 });
  assert.equal(R.ultiAutomatica(s), null);
  for (const e of s.eroi) e.pv = Math.round(e.pvMax * 0.5);
  assert.equal(R.ultiAutomatica(s).ulti, 'alba');
  for (const e of s.eroi) e.pv = e.pvMax;
  n.attacco = lei.pvMax + 5; n.mira = 'lei'; lui.guardia = 0; lui.attesa = pietra.attesa = 90;
  assert.deepEqual(R.ultiAutomatica(s), { ulti: 'frana', bersaglio: null });
});
