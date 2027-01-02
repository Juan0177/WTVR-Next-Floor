// In ogni pagina e in ogni posto del borgo si vedono solo le valute che lì servono, e ci stanno: node --test prove/valute.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Valute, schermata, dentro } = require('./schermata'), { MAPPE } = require('../grafica/mappe.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const REGIONI = Object.keys(DATI.regioni), FORMATI = [[640, 360], [851, 424], [360, 640], [412, 747]], TUTTE = ['oro', 'essenza', 'medaglie', 'pergamene', 'lacrime', 'rune'];

// quante: regioni finite. Numeri lunghi, così si vede se ci stanno
function ricco(p, quante) {
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  p.reclute = Object.keys(R.dati.personaggi).filter(id => DATI.personaggi[id]?.arrivo && p.completate[DATI.personaggi[id].arrivo] > 0);
  Object.assign(p, { rune: 5555, oro: 999999, essenza: 88888, materiali: { medaglie: 77777, pergamene: 66666 } });
  for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 7;
  return p;
}
const nomi = q => Object.keys(q);

test('ogni pagina dice quali valute mostra', () => {
  const pagine = new Set();
  for (const f of ['schermate.js', 'scheda.js', 'squadra.js', 'salvate.js', 'negozio.js', 'bottega.js', 'bestiario.js', 'pagina-quest.js', 'pagina-mappa.js', 'ingaggi.js', 'gilda.js', 'casa.js', 'cima.js', 'finale.js', 'schieramento.js', 'resoconto.js', 'fine.js', 'stampede.js', 'substat.js', 'ribalta.js']) {
    let luogo = null;
    for (const riga of leggi(f).split('\n')) {
      luogo = riga.match(/^  (\w+)\(.*\) \{/)?.[1] || luogo;
      if (/this\.(pagina|paginaTab|paginaParti|paginaSquadra)\(/.test(riga) && !['paginaTab', 'paginaParti', 'paginaSquadra', 'conferma', 'cantiere'].includes(luogo)) pagine.add(luogo);   // il cantiere è la pagina della gilda, prima che ci sia
      if (/this\.conferma\(f/.test(riga)) pagine.add(luogo);
    }
  }
  assert.ok(pagine.size >= 18, [...pagine].join());
  for (const luogo of pagine) assert.ok(luogo in Valute.PAGINE, `"${luogo}" manca in PAGINE di valute.js`);
  for (const luogo of Object.keys(Valute.PAGINE)) assert.ok(pagine.has(luogo), `"${luogo}" non è più una pagina`);
});

test('ogni posto del borgo dice quali valute mostra, e all\'aperto si vedono tutte', () => {
  for (const nome of Object.keys(MAPPE)) assert.ok(nome === 'borgo' || nome in Valute.LUOGHI, nome);
  assert.deepEqual(nomi(Valute.posto('borgo', ricco(R.nuoviProgressi(), 5))), TUTTE);
});

test('ogni valuta ha icona, colore e nome nelle due lingue', () => {
  for (const k of TUTTE) {
    assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.valute[k].icona), k);
    for (const l of Object.keys(TESTI)) assert.ok(TESTI[l].grafica.valute[k].includes('{numero}'), k);
  }
});

test('chi comincia non vede valute che non conosce ancora', () => assert.deepEqual(nomi(Valute.tutte(R.nuoviProgressi())), ['oro', 'essenza']));

test('le pagine mostrano quelle giuste', () => {
  const p = ricco(R.nuoviProgressi(), 5), di = (luogo, altro) => Valute.pagina({ luogo, ...altro }, p);
  assert.deepEqual(nomi(di('negozio')), ['oro']);
  assert.deepEqual(nomi(di('albero')), ['essenza']);
  for (const luogo of ['vena', 'nani']) assert.deepEqual(nomi(di(luogo)), ['rune']);
  for (const [parte, valuta] of [['ulti', 'oro'], ['albero', 'essenza'], ['gear', 'oro']]) assert.deepEqual(nomi(di('bottega', { parte })), [valuta]);
  assert.deepEqual(nomi(di('bottega', { parte: 'una sezione nuova' })), TUTTE);
  assert.deepEqual(nomi(di('eroi')), ['medaglie', 'pergamene']);
  assert.deepEqual(nomi(di('menu')), []);
  assert.deepEqual(nomi(di('una pagina nuova')), TUTTE);
  p.lacrime[R.fonte('lui')] = 3;
  assert.deepEqual(di('strega', { ramo: 'lui' }), { lacrime: 3 });
  assert.deepEqual(nomi(di('tomba', { tombaScelta: R.fonte('lui') })), ['essenza', 'lacrime']);
  assert.deepEqual(nomi(di('tomba', { tombaScelta: R.PROVA })), []);
});

test('davanti alla torre medaglie e pergamene solo se lì se ne trovano ancora', () => {
  const p = ricco(R.nuoviProgressi(), 2), di = regioneScelta => nomi(Valute.pagina({ luogo: 'torre', regioneScelta }, p));
  assert.deepEqual(di('cripta'), ['oro', 'essenza']);
  assert.deepEqual(di('fucina'), ['oro', 'essenza', 'medaglie', 'pergamene']);
  p.scalati.fucina = R.pianiDi('fucina').length;
  assert.deepEqual(di('fucina'), ['oro', 'essenza']);
  assert.deepEqual(di('ondate'), ['oro', 'medaglie', 'pergamene']);
});

// In cima alla pagina: dentro lo schermo, a 8 punti dal bordo, e niente sopra al titolo o ai pulsanti
for (const [largo, alto] of FORMATI) for (const lingua of Object.keys(TESTI)) test(`ci stanno in cima alle pagine ${largo}x${alto} ${lingua}`, () => {
  for (const [luogo, altri] of [['negozio', [{}]], ['fabbro', [{}]], ['eroi', [{}]], ['albero', [{}]], ['bottega', ['ulti', 'albero', 'gear'].map(parte => ({ parte }))], ['strega', [{}]], ['gilda', [{}]], ['torre', [...REGIONI, 'ondate'].map(regioneScelta => ({ regioneScelta }))], ['tomba', R.tombe.map(tombaScelta => ({ tombaScelta }))], ['clausole', [{}]], ['vena', [{}]], ['nani', [{}]]])
    for (const altro of altri) for (const quante of [5, REGIONI.length]) {
      const S = schermata(lingua, largo, alto, S => S[luogo](S.corpo, S.partita));
      S.quadro = { mostra: () => [] };
      ricco(S.partita.progressi, quante);
      S.partita.squadra.scelta = true;
      S.partita.scoperte = [];
      Object.defineProperty(S.partita, 'sotterranei', { value: 'fucina', configurable: true });
      Object.assign(S, { luogo, ...altro });
      S.rifai();
      const c = S.cornice, su = c.scritte.filter(t => t.y < 30), titolo = su.find(t => t.x === 54), numeri = su.filter(t => t !== titolo), chi = `${luogo} ${Object.values(altro)}`, voci = nomi(Valute.pagina(S, S.partita.progressi));
      assert.equal(numeri.length, voci.length, chi);
      for (const n of numeri) {
        assert.ok(!titolo || n.x - 16 >= titolo.x + titolo.l + 8, `${chi}: "${titolo?.t}" tocca "${n.t}"`);
        assert.ok(n.x + n.l <= largo - 8, `${chi}: "${n.t}" troppo vicino al bordo`);
        for (const b of c.pulsanti.filter(b => b.y < 30)) assert.ok(n.x - 16 >= b.x + b.l + 4 || n.x + n.l < b.x, `${chi}: "${n.t}" tocca un pulsante`);
      }
    }
});

// Nel borgo vanno a capo invece di finire sotto ai pulsanti
for (const spazio of [150, 220, 480]) test(`nel borgo stanno in ${spazio}`, () => {
  const S = schermata('it', 360, 640, () => {}), righe = S.cornice.righeValute(Valute.tutte(ricco(S.partita.progressi, 5)), spazio);
  assert.equal(righe.flatMap(r => r.voci).length, TUTTE.length);
  for (const r of righe) assert.ok(r.largo <= spazio);
});
