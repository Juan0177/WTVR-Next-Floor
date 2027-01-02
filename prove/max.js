// Più livelli insieme, per gear, personaggi e skill: gli stessi conti di un livello alla volta, e il pulsante Max nelle pagine: node --test prove/max.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni), LINGUE = Object.keys(TESTI);
const copia = x => structuredClone(x), somma = l => l.reduce((t, n) => t + n, 0);

// quante: regioni finite. Chi c'è è al livello "livello", i pezzi unici trovati sono al primo
function progressi(quante, { livello = 1, oro = 0, medaglie = 0, pergamene = 0, gear = () => 0 } = {}) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo || DATI.personaggi[id]?.comprabile);
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); require('./carica').sede(R, p); for (const id of Object.keys(DATI.gilda.personaggi)) assert.ok(R.arruola(p, id)); }
  for (const id of Object.keys(p.gear)) p.gear[id] = Math.max(D.gear[id].unico && p.completate[D.gear[id].unico] ? 1 : 0, Math.min(R.livelloMassimo(p, id), gear(R.livelloMassimo(p, id))));
  for (const id of Object.keys(p.livelli)) p.livelli[id] = livello;
  return Object.assign(p, { oro, materiali: { medaglie, pergamene } });
}
// Le due strade: con le funzioni nuove, e un livello alla volta con quelle di sempre. Alla fine i progressi devono essere identici
function confronta(p, fino, max, prossimo, uno, caso) {
  const prima = JSON.stringify(p), detto = fino(p), a = copia(p), b = copia(p), pagato = [];
  assert.equal(JSON.stringify(p), prima, `${caso}: guardare non spende`);
  let livello = 0;
  for (let l = prossimo(b); uno(b); l = prossimo(b)) { pagato.push(l.prezzo ?? Object.values(l.costo)[0]); livello = l.livello; }
  const quanti = max(a);
  assert.deepEqual(a, b, `${caso}: le due strade danno lo stesso risultato`);
  assert.equal(quanti, pagato.length, caso);
  if (!quanti) return assert.equal(detto, null, caso) ?? 0;
  assert.deepEqual([detto.quanti, Object.values(detto.costo)], [quanti, [somma(pagato)]], caso);
  if (livello) assert.equal(detto.livello, livello, caso);
  assert.equal(uno(copia(a)), false, `${caso}: non se ne può prendere un altro`);
  return quanti;
}

test('gear: Max dà lo stesso risultato di un livello alla volta, sconto dei superati compreso', () => {
  let tanti = 0, scontati = 0;
  for (const quante of [0, 1, 2, 4, 7, REGIONI.length]) for (const oro of [0, 59, 60, 300, 2000, 9999, 40000]) for (const gear of [() => 0, m => Math.floor(m / 2), m => m - 1, m => m]) {
    const p = progressi(quante, { oro, gear });
    for (const id of Object.keys(p.gear)) {
      const caso = `${id}, ${quante} regioni, ${oro} oro, livello ${p.gear[id]}`, fino = R.finoGear(p, id), quanti = confronta(p, q => R.finoGear(q, id), q => R.compraMax(q, id), q => R.prossimoLivello(q, id), q => R.compra(q, id), caso);
      if (!quanti) continue;
      assert.deepEqual([fino.livello, Object.keys(fino.costo)], [p.gear[id] + quanti, ['oro']], caso);
      if (quanti > 1) tanti++;
      if (R.prossimoLivello(p, id).sconto && fino.livello === R.livelloMassimo(p, id) && quanti > 1) scontati++;   // passa da un prezzo scontato a uno intero
    }
  }
  assert.ok(tanti > 500 && scontati > 100, `${tanti} ${scontati}`);
});
test('gear: i pezzi unici non trovati e chi non c\'è ancora restano fuori', () => {
  const p = progressi(1, { oro: 1e6 }), q = progressi(0, { oro: 1e6 });
  p.gear.zannaRe = 0;
  assert.deepEqual([R.finoGear(p, 'zannaRe'), R.compraMax(p, 'zannaRe')], [null, 0]);
  q.reclute = [];
  const suo = Object.keys(q.gear).find(id => D.gear[id].per === 'pietra' && R.livelloMassimo(q, id));
  assert.deepEqual([R.finoGear(q, suo), R.compraMax(q, suo), q.oro], [null, 0, 1e6]);
});
test('personaggi: Max si ferma dove finiscono le medaglie o al livello massimo delle regioni aperte', () => {
  for (const quante of [0, 1, 2, 4, 7, REGIONI.length]) for (const medaglie of [0, 3, 4, 10, 100, 1234, 99999]) for (const livello of [1, 4, 9]) {
    const p = progressi(quante, { livello, medaglie });
    for (const id of TUTTI) confronta(p, q => R.finoEroe(q, id), q => R.alzaEroeMax(q, id), q => R.prossimoLivelloEroe(q, id), q => R.alzaEroe(q, id), `${id}, ${quante} regioni, ${medaglie} medaglie, livello ${livello}`);
  }
  const p = progressi(1, { medaglie: 99999 }), massimo = R.massimoEroi(p);
  assert.equal(R.finoEroe(p, 'lui').livello, massimo);
  assert.equal(R.alzaEroeMax(p, 'lui'), massimo - 1);
  assert.equal(R.prossimoLivelloEroe(p, 'lui').blocco, REGIONI[1], 'oltre c\'è una regione da finire');
});
test('skill: Max si ferma al livello che permette il personaggio, o dove finiscono le pergamene', () => {
  for (const livello of [1, 3, 4, 8, 15, 30]) for (const pergamene of [0, 4, 13, 14, 27, 28, 500, 99999]) {
    const p = progressi(REGIONI.length, { livello, pergamene });
    for (const eroe of TUTTI) for (const id of D.personaggi[eroe].skill) confronta(p, q => R.finoSkill(q, eroe, id), q => R.alzaSkillMax(q, eroe, id), q => R.prossimoLivelloSkill(q, eroe, id), q => R.alzaSkill(q, eroe, id), `${eroe} ${id}, livello ${livello}, ${pergamene} pergamene`);
  }
  const p = progressi(REGIONI.length, { livello: 8, pergamene: 99999 });
  assert.equal(R.finoSkill(p, 'lui', 'affondo').livello, R.massimoSkill(8));
  R.alzaSkillMax(p, 'lui', 'affondo');
  assert.equal(R.prossimoLivelloSkill(p, 'lui', 'affondo').blocco, 'livello');
  assert.deepEqual([R.finoSkill(p, 'lui', 'freccia'), R.finoSkill(progressi(0), 'pietra', 'pugno')], [null, null], 'non è sua, o non c\'è ancora');
});

// --- Le pagine ---
const FORMATI = [[640, 360], [851, 424], [1276, 636], [360, 640], [412, 747], [540, 960]];
function apri(luogo, lingua, largo, alto, pr, altro = {}) {
  const S = schermata(lingua, largo, alto, S => S[luogo](S.corpo, S.partita));
  Object.assign(S.partita.progressi, copia(pr));
  S.partita.squadra.scelta = true;
  Object.assign(S, { luogo }, altro);
  S.rifai();
  return S;
}
const scritte = S => [...S.cornice.scritte, ...S.corpo.scritte].map(q => q.t), tasto = (S, t = 'massimo') => [...S.cornice.tocchi, ...S.corpo.tocchi].find(q => q.tasto === t);
const maxDi = (S, fino) => S.partita.t('grafica.livelli.max', { livello: fino.livello });
const siCoprono = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.a && b.y < a.y + a.a;
// Un pulsante che alza dei livelli: le sue scritte stanno dentro, con 8 punti di margine, e nessun'altra ci finisce sopra
function inPulsante(f, t, attese, caso) {
  const sue = f.scritte.filter(q => siCoprono(q, t));
  assert.deepEqual(sue.map(q => q.t), attese, caso);
  for (const q of sue) assert.ok(q.x >= t.x + 8 && q.x + q.l <= t.x + t.l - 7 && q.y > t.y && q.y + q.a < t.y + t.a, `${caso}: "${q.t}" esce dal pulsante`);
}

for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) test(`negozio ${largo}x${alto} ${lingua}: Max dice livello e costo prima, e ci sta tutto`, () => {
  let visti = 0;
  for (const [oro, gear] of [[1e6, () => 0], [1e6, m => m - 2], [1e6, m => m - 3], [3000, () => 1], [100, () => 0]]) {
    const pr = progressi(REGIONI.length, { oro, gear });
    for (const ramo of TUTTI) for (const pezzo of R.inNegozio(pr, ramo)) {
      const S = apri('negozio', lingua, largo, alto, pr, { ramo, pezzo }), c = S.cornice, fino = R.finoGear(pr, pezzo), t = tasto(S), caso = `${pezzo}, ${oro} oro`;
      assert.equal(!!t, fino?.quanti > 1, caso);
      assert.equal(!!S.prendiMax, !!t, caso);
      if (!t) continue;
      visti++;
      inPulsante(c, t, [maxDi(S, fino), S.partita.cifra(fino.costo.oro)], caso);
      const uno = c.pulsanti.find(b => b.t === S.v('compra', R.prossimoLivello(pr, pezzo)));
      assert.ok(uno && c.larga(uno.t) + 16 <= uno.l, `${caso}: il pulsante di sempre c'è, intero`);
      for (const b of c.pulsanti) if (b.t) { const q = c.scritte.find(q => q.t === b.t && dentro(q, b)); assert.ok(q || b.t.length < 2, `${caso}: "${b.t}" è tagliato`); }
    }
  }
  assert.ok(visti > 50, String(visti));
});
test('negozio: ciò che si indossa sale fino in fondo con una scelta sola, e il pezzo resta scelto', () => {
  const pr = progressi(REGIONI.length, { oro: 1e6 }), S = apri('negozio', 'it', 1276, 636, pr, { ramo: 'lui', pezzo: 'spada' }), q = S.partita.progressi, fino = R.finoGear(q, 'spada');
  tasto(S).azione();
  assert.deepEqual([q.gear.spada, q.oro, S.pezzo, S.partita.salvati], [R.livelloMassimo(q, 'spada'), 1e6 - fino.costo.oro, 'spada', 1]);
  assert.ok(!tasto(S) && !S.prendiMax);
  S.compraPezzo('spada', true);
  assert.equal(S.partita.salvati, 1, 'non c\'è più niente da prendere');
});
test('negozio: ciò che all\'ultimo livello non migliora chiede conferma, e la domanda per uno non vale per l\'altro', () => {
  const pr = progressi(REGIONI.length, { oro: 1e6 });
  pr.gear.spada = R.livelloMassimo(pr, 'spada');
  for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) {
    const S = apri('negozio', lingua, largo, alto, pr, { ramo: 'lui', pezzo: 'cannone' }), q = S.partita.progressi, c = S.cornice, fino = R.finoGear(q, 'cannone'), { esito } = S.confrontoPezzo('cannone', fino.livello), fermo = () => assert.deepEqual([q.gear.cannone, q.oro], [0, 1e6]);
    const domanda = S.b(esito + 'Max', { livello: fino.livello, prezzo: fino.costo.oro }), una = S.b(S.confrontoPezzo('cannone').esito, R.prossimoLivello(q, 'cannone')), ce = t => c.pulsanti.some(b => b.t === t && c.scritte.some(q => q.t === t));
    assert.notEqual(esito, 'meglio');
    tasto(S).azione(); fermo();
    assert.ok(ce(domanda), domanda);
    const b = c.pulsanti.find(b => b.t === domanda);
    assert.ok(c.larga(domanda) + 18 + 16 <= b.l, `${largo} ${lingua}: "${domanda}" sta stretta, ${c.larga(domanda) + 34} su ${b.l}`);
    assert.ok(scritte(S).includes(S.b('sale', { livello: 0, nuovo: fino.livello })), 'i numeri sono quelli del livello di arrivo');
    assert.ok(!tasto(S, 'sblocca'), 'resta una domanda sola');
    S.compraPezzo('cannone'); fermo(); assert.ok(ce(una) && !ce(domanda), 'per un livello solo si chiede di nuovo');
    S.compraPezzo('cannone', true); fermo(); assert.ok(ce(domanda));
    S.pezzo = 'spada'; S.rifai(); S.pezzo = 'cannone'; S.rifai();
    tasto(S).azione(); fermo(); assert.ok(ce(domanda), 'cambiando pezzo si ricomincia');
    tasto(S).azione();
    assert.deepEqual([q.gear.cannone, q.oro], [fino.livello, 1e6 - fino.costo.oro]);
  }
});
test('negozio: conta com\'è il pezzo all\'ultimo livello che si prende', () => {
  let subito = 0;
  const pr = progressi(REGIONI.length, { oro: 1e6 }), veri = copia(pr);
  for (const suoi of Object.values(veri.equip)) for (const id of Object.values(suoi)) veri.gear[id] = Math.floor(R.livelloMassimo(veri, id) / 2);   // addosso a metà strada, il resto da comprare
  for (const p of [pr, veri]) for (const ramo of TUTTI) for (const pezzo of R.inNegozio(p, ramo).filter(id => R.finoGear(p, id)?.quanti > 1 && !Object.values(p.equip[ramo]).includes(id))) {
    const S = apri('negozio', 'it', 640, 360, p, { ramo, pezzo }), q = S.partita.progressi, fino = R.finoGear(q, pezzo), meglio = S.confrontoPezzo(pezzo, fino.livello).esito === 'meglio';
    if (meglio && S.confrontoPezzo(pezzo).esito !== 'meglio') subito++;
    tasto(S).azione();
    assert.equal(q.gear[pezzo], meglio ? fino.livello : p.gear[pezzo], pezzo);
  }
  assert.ok(subito > 0, 'c\'è un pezzo che peggiora con un livello e migliora con tutti');
});

for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) test(`personaggi ${largo}x${alto} ${lingua}: Max del livello e di ogni skill`, () => {
  for (const [livello, medaglie, pergamene] of [[1, 99999, 99999], [8, 60, 300], [20, 99999, 99999], [8, 18, 4], [1, 9, 0]]) {
    const pr = progressi(REGIONI.length, { livello, medaglie, pergamene });
    for (const ramo of TUTTI) for (const parte of ['gear', 'abilita']) {
      const S = apri('eroi', lingua, largo, alto, pr, { ramo, parte }), { corpo: f, cornice: c, partita: p } = S, caso = `${ramo} ${parte}, livello ${livello}, ${medaglie} medaglie`, fino = R.finoEroe(pr, ramo), chi = largo > alto ? c : f, t = tasto(S);
      const visibile = largo > alto || parte === 'gear';
      assert.equal(!!t, visibile && fino?.quanti > 1, caso);
      if (t) {
        inPulsante(chi, t, [maxDi(S, fino), p.cifra(fino.costo.medaglie)], caso);
        if (chi === c) for (const q of [...c.scritte, ...c.pulsanti]) assert.ok(q.y + q.a <= alto, `${caso}: "${q.t}" esce sotto`);
        const uno = chi.tocchi.find(q => q.y === t.y && q !== t && !q.parola), costo = R.prossimoLivelloEroe(pr, ramo).costo.medaglie, sue = chi.scritte.filter(q => dentro(q, uno)).map(q => q.t);
        assert.ok(sue.join() === S.scriveLivello(ramo, R.prossimoLivelloEroe(pr, ramo)) || sue.join() === [S.l('alza'), p.cifra(costo)].join(), `${caso}: ${sue}`);
        inPulsante(chi, uno, sue, caso);
      }
      if (parte !== 'abilita') continue;
      for (const k of D.personaggi[ramo].skill) {
        const suo = R.finoSkill(pr, ramo, k), i = f.scritte.findIndex(q => q.t === p.t(`skill.${k}.nome`)), titolo = f.scritte[i], scheda = f.schede.find(q => q.a > 40 && dentro(titolo, q));
        const piede = f.tocchi.find(q => q.a === ASPETTO.livelli.piede && dentro(q, scheda));
        assert.equal(!!piede, suo?.quanti > 1, `${caso} ${k}`);
        if (!piede) continue;
        inPulsante(f, piede, [maxDi(S, suo), p.cifra(suo.costo.pergamene)], `${caso} ${k}`);
        const carta = f.tocchi.find(q => q.x === scheda.x && q.y === scheda.y);
        assert.ok(carta && !siCoprono(carta, piede), 'la carta e il suo pulsante sono due cose diverse');
        const alza = f.scritte.find(q => q.t === S.scriveLivello(ramo, R.prossimoLivelloSkill(pr, ramo, k)) && dentro(q, scheda));
        assert.ok(alza && dentro(alza, carta) && alza.y + 13 <= piede.y - 7, 'e il nome del tasto non copre niente');
      }
    }
  }
});
test('personaggi: il pulsante della carta alza la skill fino in fondo, la carta di un livello solo', () => {
  const S = apri('eroi', 'it', 1276, 636, progressi(REGIONI.length, { livello: 8, medaglie: 60, pergamene: 300 }), { ramo: 'lui', parte: 'abilita' }), f = S.corpo, q = S.partita.progressi, [prima, seconda] = D.personaggi.lui.skill;
  const piedi = () => f.tocchi.filter(t => t.a === ASPETTO.livelli.piede), fino = R.finoSkill(q, 'lui', seconda);
  piedi()[1].azione();
  assert.deepEqual([q.livelliSkill[seconda], q.materiali.pergamene, q.livelliSkill[prima] || 1, S.partita.salvati], [fino.livello, 300 - fino.costo.pergamene, 1, 1]);
  f.tocchi.find(t => t.a > 60).azione();
  assert.equal(q.livelliSkill[prima], 2);
  const eroe = R.finoEroe(q, 'lui');
  tasto(S).azione();
  assert.deepEqual([q.livelli.lui, q.materiali.medaglie], [eroe.livello, 60 - eroe.costo.medaglie]);
});
test('gilda: chi si guarda prima di assumerlo non ha livelli da comprare', () => {
  const S = apri('gilda', 'it', 640, 360, progressi(REGIONI.length, { livello: 8, medaglie: 9999, pergamene: 9999 }), { ramo: 'vera', parte: 'abilita' });
  assert.ok(!tasto(S) && !S.prendiMax && !S.corpo.tocchi.some(t => t.a === ASPETTO.livelli.piede));
});

// --- Tastiera e controller veri ---
function vero(S) {
  const io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8') + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S; S.disegnaCursore = () => {};
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  S.rifai();
  return Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
}
test('X dalla tastiera e il suo tasto sul controller premono Max, nel negozio e nella scheda; altrove niente', () => {
  for (const premi of ['x', 'X', 'pad']) {
    const pr = progressi(REGIONI.length, { livello: 8, oro: 1e6, medaglie: 9999 }), fai = io => (premi === 'pad' ? io.premi('legenda') : io.daTastiera({ key: premi, target: {} }));
    pr.gear.spada = R.livelloMassimo(pr, 'spada');
    const S = apri('negozio', 'it', 1276, 636, pr, { ramo: 'lui', pezzo: 'corazza' }), io = vero(S), q = S.partita.progressi;
    fai(io); assert.equal(q.gear.corazza, R.livelloMassimo(q, 'corazza'));
    const oro = q.oro; fai(io); assert.equal(q.oro, oro);
    S.pezzo = 'cannone'; S.rifai(); fai(io); assert.equal(q.oro, oro, 'chiede conferma'); fai(io); assert.equal(q.gear.cannone, R.livelloMassimo(q, 'cannone'));
    const E = apri('eroi', 'it', 640, 360, pr, { ramo: 'lei', parte: 'ulti' }), ie = vero(E);
    fai(ie); assert.equal(E.partita.progressi.livelli.lei, R.massimoEroi(pr));
    assert.equal(E.prendiMax, null);
  }
});
test('controller: il cursore passa dalla carta al suo Max, e nel negozio segue la domanda invece di finire su Indossa', () => {
  const E = apri('eroi', 'it', 360, 640, progressi(REGIONI.length, { livello: 8, pergamene: 9999 }), { ramo: 'lui', parte: 'abilita' }), ie = vero(E), v = () => ie.scelta().t;
  E.massimo = 1e4; ie.attivo = true; ie.vaiSu(ie.voci().find(v => v.foglio === 'corpo'));
  const carta = v(); ie.muovi('giu');
  assert.equal(v().a, ASPETTO.livelli.piede); assert.ok(v().y > carta.y + carta.a - 1);
  ie.muovi('su'); assert.deepEqual([v().x, v().y], [carta.x, carta.y]);
  const pr = progressi(REGIONI.length, { oro: 1e6, gear: m => 1 });
  pr.gear.spada = R.livelloMassimo(pr, 'spada');
  for (const [largo, alto] of FORMATI) {
    const S = apri('negozio', 'it', largo, alto, pr, { ramo: 'lui', pezzo: 'cannone' }), io = vero(S), q = S.partita.progressi;
    // Nelle prove il cursore delle pagine è un oggetto finto: gli si dà lo stesso posto di quello vero
    const finto = require('./schermata').Controller;
    io.attivo = true; io.vaiSu(io.voci().find(v => v.t.tasto === 'massimo')); finto.fuoco = io.fuoco;
    S.compraPezzo('cannone', true);
    assert.equal(q.gear.cannone, 1); assert.equal(io.scelta().t.tasto, 'massimo', `${largo}x${alto}`);
    finto.fuoco = null;
  }
});
