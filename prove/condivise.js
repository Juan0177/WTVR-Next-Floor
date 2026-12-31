// Prove delle ulti di John e Jane e della scelta prima della run: node --test prove/condivise.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')();
const { primaDeiLivelli } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const { tempesta, schiena } = DATI.ulti, G = DATI.generali;
const ALTRE = ['tempesta', 'schiena', 'adesso', 'bottaERisposta', 'tuttoONiente', 'promessa'];   // quelle da comprare

function progressi(ulti = 'fuocoIncrociato', nodi = []) {
  const p = R.nuoviProgressi();
  Object.assign(p, { nodi: [...nodi], ultiComprate: [...ALTRE] });
  assert.ok(R.scegliUlti(p, ulti));
  return p;
}
const conPrecedenti = nodi => [...new Set(nodi.flatMap(function catena(id) { const prima = R.nodoPrecedente(id); return [...(prima ? catena(prima) : []), id]; }))];
function scontro(ulti, { nodi, buff = [] } = {}) {
  const s = R.nuovaRun(1, progressi(ulti, nodi));
  while (s.nemici.length < 2) s.nemici.push({ ...s.nemici[0], id: 'altro' });
  Object.assign(s, { buff, punti: 3, intesa: 0, energia: DATI.ulti[ulti].energia, fase: 'azione', attore: 'lui' });
  for (const n of s.nemici) Object.assign(n, { tipo: 'scheletro', attacco: 10, mira: 'lei', turni: 0, pv: 5000, pvMax: 5000, attesa: 5000 });
  const [lui, lei] = s.eroi;
  return { s, lui, lei, n: s.nemici[0], altri: s.nemici.slice(1) };
}
const colpisce = (s, n) => { for (const e of s.eroi) e.attesa = 500; n.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };

test('scelta: si parte con Fuoco incrociato, le altre si comprano nella sala d\'armi e il rimborso dei nodi le lascia', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual(R.ultiAperte(p), ['fuocoIncrociato']);
  assert.equal(p.ulti, 'fuocoIncrociato');
  for (const id in p.completate) p.completate[id] = 1;
  p.oro = ALTRE.reduce((t, id) => t + R.prezzoUlti(id), 0);
  for (const ulti of ALTRE) {
    assert.equal(R.scegliUlti(p, ulti), false);
    assert.ok(R.compraUlti(p, ulti), ulti);
    assert.ok(R.scegliUlti(p, ulti));
    assert.equal(p.ulti, ulti);
  }
  assert.equal(R.scegliUlti(p, 'alba'), false, 'quelle dei compagni non si scelgono');
  assert.equal(p.oro, 0);
  assert.deepEqual(R.ultiAperte(p), ['fuocoIncrociato', ...ALTRE]);
  R.rimborsa(p);
  assert.equal(p.ulti, ALTRE.at(-1));
});

test('nella run ce n\'è una sola, e chi riparte dal guardiano ritrova la sua', () => {
  const p = progressi('tempesta'), s = R.iniziaRun(p, 3);
  Object.assign(s, { energia: tempesta.energia, piano: 4, fase: 'buff', offerta: ['piuPunti'] });
  R.scegliBuff(s, 'piuPunti');
  assert.equal(R.bloccoUlti(s, 'tempesta'), null);
  for (const id of ['fuocoIncrociato', 'schiena', 'adesso']) assert.equal(R.bloccoUlti(s, id), 'adesso');
  for (const n of s.nemici) n.pv = 1;
  R.lanciaUlti(s, 'tempesta');
  R.scegliBuff(s, s.offerta[0]);
  R.incassa(p, s);
  R.scegliUlti(p, 'schiena');
  assert.equal(R.iniziaRun(p, 4, true).ulti, 'tempesta');
  assert.equal(R.iniziaRun(p, 4).ulti, 'schiena');
});

test('Tempesta d\'acciaio: colpisce tutti senza marchio, marchia chi resta e consuma l\'Intesa', () => {
  const { s, lui, lei, n, altri } = scontro('tempesta', { nodi: ['marchioDoppio'] });
  s.intesa = 2;
  n.pv = 1;
  const atteso = R.dannoPrevisto(s, 'tempesta', altri[0]);
  assert.equal(atteso, Math.round((lui.attacco + lei.attacco) * tempesta.molt * (1 + 2 * G.intesaUlti)));
  R.lanciaUlti(s, 'tempesta');
  for (const x of altri) assert.deepEqual([5000 - x.pv, x.marchiato], [atteso, DATI.nodi.marchioDoppio.usi]);
  assert.deepEqual([n.pv, n.marchiato, s.intesa, s.energia, s.attore], [0, 0, 0, 0, 'lui']);
});

test('Schiena contro schiena: i colpi previsti sono quelli veri, e rispondono in due', () => {
  const { s, lui, lei, n } = scontro('schiena');
  lui.guardia = 0;
  const pieno = R.intenzione(s, n).danno, { danno: mostrato, colpi, percento } = R.valoriUlti(s, 'schiena');
  assert.deepEqual([colpi, percento], [schiena.difesa, Math.round((1 - schiena.parte) * 100)]);
  R.lanciaUlti(s, 'schiena');
  assert.equal(R.bloccoUlti(Object.assign(s, { energia: schiena.energia }), 'schiena'), 'attivo');
  for (let i = 1; i <= schiena.difesa; i++) {
    lui.guardia = 0;
    assert.equal(R.intenzione(s, n).danno, Math.round(pieno * schiena.parte));
    const prima = lei.pv, vita = n.pv, ev = colpisce(s, n);
    assert.equal(prima - lei.pv, Math.round(pieno * schiena.parte));
    assert.equal(vita - n.pv, mostrato);
    assert.deepEqual(ev.filter(e => e.tipo === 'risposta').map(e => [e.id, e.risposta]), [['lui', 'schiena'], ['lei', 'schiena']]);
    assert.deepEqual([lui.schiena, lei.schiena], [schiena.difesa - i, schiena.difesa - i]);
  }
  lui.guardia = 0;
  assert.equal(R.intenzione(s, n).danno, pieno);
  assert.equal(R.bloccoUlti(Object.assign(s, { energia: schiena.energia }), 'schiena'), null);
});

test('Schiena contro schiena: protegge anche i compagni, e un colpo contro tutti conta come un attacco solo', () => {
  const p = progressi('schiena');
  p.vinti.re = true; p.reclute = ['chierica']; p.healer = 'chierica';
  const s = R.nuovaRun(1, p), n = s.nemici[0], lei = s.eroi[1], clara = s.eroi.find(e => e.id === 'chierica');
  s.nemici = [n];
  Object.assign(s, { buff: [], energia: schiena.energia, fase: 'azione', attore: 'lui', intesa: 0 });
  Object.assign(n, { tipo: 'scheletro', attacco: 10, mira: 'chierica', turni: 0, pv: 5000, pvMax: 5000, attesa: 50 });
  const pieno = R.intenzione(s, n).danno;
  R.lanciaUlti(s, 'schiena');
  const vita = clara.pv, ev = colpisce(s, n);
  assert.equal(vita - clara.pv, Math.round(pieno * schiena.parte));
  assert.equal(ev.filter(e => e.risposta === 'schiena').length, 2);
  assert.ok(s.eroi.every(e => e.schiena === schiena.difesa - 1));

  Object.assign(n, { tipo: 'specchiera', turni: 1 });
  const prima = s.eroi.map(e => e.pv), previsto = R.intenzione(s, n), altri = colpisce(s, n);
  assert.equal(previsto.colpi.length, 3);
  assert.deepEqual(s.eroi.map((e, i) => prima[i] - e.pv), s.eroi.map(e => previsto.colpi.find(c => c.id === e.id).danno));
  assert.equal(altri.filter(e => e.risposta === 'schiena').length, 2);
  assert.equal(lei.schiena, schiena.difesa - 2);
});

test('Schiena contro schiena: un colpo in carica si legge dimezzato solo se nessun altro può consumarla prima', () => {
  const { s, n, altri: [m] } = scontro('schiena');
  s.nemici = [n, m];
  Object.assign(n, { tipo: 'bruto', turni: 0, attesa: 10 });
  m.attesa = 5000;
  const dopo = () => R.previsioni(s)[n.id].dannoDopo, pieno = dopo();
  R.lanciaUlti(s, 'schiena');
  assert.equal(dopo(), Math.round(pieno * schiena.parte));
  for (const e of s.eroi) e.schiena = 1;
  assert.equal(dopo(), Math.round(pieno * schiena.parte));
  m.attesa = 20;
  assert.equal(dopo(), pieno);
});

test('Schiena contro schiena: finché dura, l\'energia di John e Jane non sale', () => {
  const { s, lui, n } = scontro('schiena');
  R.lanciaUlti(s, 'schiena');
  assert.equal(s.energia, 0);
  R.esegui(s, 'fendente', n.id);
  assert.equal(s.energia, 0);
  for (let i = 0; i < schiena.difesa; i++) colpisce(s, n);
  Object.assign(s, { fase: 'azione', attore: 'lui', energia: 0 });
  assert.equal(lui.schiena, 0);
  R.esegui(s, 'fendente', n.id);
  assert.ok(s.energia > 0);
});

test('Schiena contro schiena: previsioni esatte anche con due nemici e l\'ultimo attacco coperto', () => {
  const { s, lui, lei, n, altri: [m] } = scontro('schiena');
  s.nemici = [n, m];
  R.lanciaUlti(s, 'schiena');
  for (const e of s.eroi) e.schiena = 1;     // il primo colpo è dimezzato e se lo prende John, il secondo arriva a Jane intero
  lui.guardia = 1;
  n.attesa = 1; m.attesa = 2;
  const previste = R.previsioni(s), vite = [lui.pv, lei.pv];
  assert.ok(previste[n.id].danno < previste[m.id].danno);
  for (const e of s.eroi) e.attesa = 500;
  s.fase = 'avanza'; s.attore = null;
  R.avanza(s); R.avanza(s);
  assert.deepEqual([vite[0] - lui.pv, vite[1] - lei.pv], [previste[n.id].danno, previste[m.id].danno]);
  assert.deepEqual([lui.schiena, lei.schiena], [0, 0]);
});

test('Ora o mai più: tocca subito a tutti e due, anche a chi sta già agendo, e l\'Intesa resta', () => {
  const { s, lui, lei, n } = scontro('adesso');
  s.intesa = 3; lei.attesa = 90; n.attesa = 5;
  const dopoDi = R.spostamentiPrevisti(s, 'adesso').map(x => [x.id, x.verso]);
  assert.deepEqual(dopoDi, [['lui', -1], ['lei', -1]]);
  const anticipi = R.lanciaUlti(s, 'adesso').filter(e => e.tipo === 'anticipo');
  assert.deepEqual(anticipi.map(e => e.id), ['lui', 'lei']);
  assert.deepEqual(anticipi[1].turni.slice(0, 3).map(({ id, tra }) => ({ id, tra })), ['lui', 'lui', 'lei'].map(id => ({ id, tra: 0 })));
  assert.deepEqual([s.attore, lui.ancora, lei.attesa, s.intesa, s.punti], ['lui', 1, 0, 3, 3]);
  assert.equal(R.bloccoUlti(Object.assign(s, { energia: 100 }), 'adesso'), 'attivo');
  const previsto = R.prossimeAzioni(s, 3), visto = [];
  R.esegui(s, 'fendente', n.id);
  assert.equal(lui.ancora, 0);
  for (let i = 0; i < 3; i++) {
    R.avanza(s);
    visto.push(s.attore ?? n.id);
    if (s.attore) R.esegui(s, DATI.personaggi[s.attore].skill[0], n.id);
  }
  assert.deepEqual(visto, previsto);
  assert.deepEqual(visto, ['lui', 'lei', n.id]);
});

test('buff e nodi: quelli che non servono alla ulti scelta non vengono offerti, gli altri funzionano', () => {
  const offerti = ulti => {
    const visti = new Set();
    for (let seme = 0; seme < 400; seme++) for (const piano of [1, 5]) {
      const s = R.nuovaRun(seme, progressi(ulti));
      Object.assign(s, { energia: 100, piano, fase: 'azione' });
      s.nemici = [s.nemici[0]]; s.nemici[0].pv = 1; s.punti = 5; s.attore = 'lui';
      R.esegui(s, 'fendente', s.nemici[0].id);
      for (const id of s.offerta) visti.add(id);
    }
    return id => visti.has(id);
  };
  const f = offerti('fuocoIncrociato'), t = offerti('tempesta'), c = offerti('schiena');
  assert.deepEqual(['ultiTotale', 'ultiEco', 'intesaResta', 'curaCombinata'].map(f), [true, true, true, true]);
  assert.deepEqual(['ultiTotale', 'ultiEco', 'intesaResta', 'curaCombinata'].map(t), [false, true, true, true]);
  assert.deepEqual(['ultiTotale', 'ultiEco', 'intesaResta', 'curaCombinata'].map(c), [false, false, false, true]);
  const { s, lui, n } = scontro('tempesta', { buff: ['ultiEco', 'intesaResta', 'curaCombinata'] });
  s.intesa = 5; n.pv = 1; lui.pv = 10;
  R.lanciaUlti(s, 'tempesta');
  assert.deepEqual([s.energia, s.intesa, lui.pv], [DATI.buff.ultiEco.energia, DATI.buff.intesaResta.livelli, 10 + DATI.buff.curaCombinata.cura]);
});

test('salvataggio: tiene scelta, run e ripartenza, e rifiuta una ulti non sbloccata', () => {
  for (const ulti of ['fuocoIncrociato', 'tempesta', 'schiena', 'adesso']) {
    const p = progressi(ulti);
    p.nodi = conPrecedenti(p.nodi);
    const s = R.iniziaRun(p, 3), letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.deepEqual([letto.progressi, letto.run], [p, s]);
  }
  const p = R.nuoviProgressi();
  p.ulti = 'tempesta';
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p)), null);
});

test('salvataggio della versione 8: tutti avevano Fuoco incrociato', () => {
  const p = R.nuoviProgressi(), s = R.iniziaRun(p, 3), vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  primaDeiLivelli(DATI, vecchio).versione = 8;
  delete vecchio.progressi.ulti; delete vecchio.run.ulti;
  require('./carica').primaDelleDifese(vecchio.run, DATI);
  for (const e of vecchio.run.eroi) { delete e.schiena; delete e.ancora; }
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto.convertito);
  assert.deepEqual([letto.progressi, letto.run], [p, s]);
});

test('Auto usa tutte le ulti di John e Jane', () => {
  for (const ulti of ['fuocoIncrociato', 'tempesta', 'schiena', 'adesso']) {
    let lanci = 0;
    for (let seme = 0; seme < 30; seme++) {
      const s = R.nuovaRun(seme, progressi(ulti));
      for (let i = 0; i < 400 && ['avanza', 'azione'].includes(s.fase); i++) {
        const u = R.ultiAutomatica(s), m = !u && s.fase === 'azione' && R.sceltaAutomatica(s);
        if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); lanci++; } else if (m) R.esegui(s, m.skill, m.bersaglio); else R.avanza(s);
        if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      }
    }
    assert.ok(lanci > 10, `${ulti}: ${lanci}`);
  }
});
