// I Sotterranei: node --test prove/ondate.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), R = creaRegole(DATI), O = DATI.ondate, ids = Object.keys(DATI.regioni).filter(id => !R.soloStoria(id));
const { primaDeiLivelli } = require('./gear-vecchio');
const guardiani = ids.map(id => DATI.regioni[id].piani.find(p => p.raro)).flatMap(p => (p.gruppi || p.mete.flat()).map(g => g.nemici[0])), tuttiBattuti = p => { for (const g of guardiani) p.vinti[g] = 1; };

const progressi = (regione = 'fucina', cambia = () => {}) => {
  const p = R.nuoviProgressi();
  p.vinti[O.dopo] = 1;
  for (const id of ids.slice(0, ids.indexOf(regione))) p.completate[id] = 1;
  cambia(p);
  return p;
};
// L'attacco base di chi è di turno su un bersaglio valido. A carte coperte si gira finché non ce n'è una buona, e si usa quella
function base(s) {
  while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));
  const skill = s.carte?.mazzo?.scelta ?? DATI.personaggi[s.attore].skill[0];
  assert.ok(R.esegui(s, skill, R.bersagliValidi(s, skill)[0].id), skill);
}
// Vince l'ondata in corso: un colpo per nemico
function vinci(s) {
  for (let i = 0; i < 500 && !['bivio', 'sconfitta'].includes(s.fase); i++) {
    for (const e of s.eroi) e.pv = e.pvMax = Math.max(e.pvMax, 1e9);   // chi colpisce tutta la fila non deve farli cadere insieme
    for (const n of s.nemici) { n.pv = Math.min(n.pv, 1); n.lastre = n.scudo = 0; }
    if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'parata') R.risolviParata(s, 'fallita');
    else base(s);
  }
  assert.equal(s.fase, 'bivio');
}
function perdi(s) {
  for (const e of s.eroi) { e.pv = 1; e.scudo = 0; }
  for (let i = 0; i < 500 && s.fase !== 'sconfitta'; i++) {
    for (const n of s.nemici) n.pv = n.pvMax = 1e6;
    if (s.fase === 'avanza') R.avanza(s); else base(s);
  }
  assert.equal(s.fase, 'sconfitta');
}

test('aprono dopo il guardiano, con i nemici dell\'ultima regione finita', () => {
  assert.equal(R.regioneOndate(R.nuoviProgressi()), null);
  assert.equal(R.iniziaOndate(R.nuoviProgressi(), 1), null);
  assert.equal(R.regioneOndate(progressi('cripta')), 'cripta', 'finché non se n\'è finita nessuna restano quelli della Cripta');
  ids.slice(1).forEach((id, i) => {
    const p = progressi(id, tuttiBattuti);
    assert.equal(R.regioneOndate(p), ids[i], `a metà di ${id}, anche con il suo guardiano battuto`);
    assert.equal(R.iniziaOndate(p, 1).regione, ids[i]);
    p.completate[id] = 1;
    assert.equal(R.regioneOndate(p), id);
  });
  const tutte = progressi('cripta', p => { for (const id in DATI.regioni) p.completate[id] = 1; });
  assert.equal(R.regioneOndate(tutte), ids.at(-1), 'le zone di sola storia non contano');
  assert.equal(R.iniziaOndate(progressi('fucina'), 1, 'arena'), null);
});

for (const id of ids) test(`${id}: la prima ondata è il piano 1, poi i nemici crescono sempre`, () => {
  const s = R.iniziaOndate(progressi(id, tuttiBattuti), 7, id), gruppi = DATI.regioni[id].piani[0].gruppi || DATI.regioni[id].piani[0].mete.flat(), g = gruppi[s.gruppo], forza = DATI.regioni[id].forza?.vita ?? 1;
  assert.equal(s.piano, 1);
  assert.deepEqual(s.nemici.map(n => n.tipo), g.nemici);
  s.nemici.forEach(n => assert.equal(n.pvMax, Math.round(DATI.nemici[n.tipo].vita * (g.vita * forza))));
  for (let ondata = 2; ondata <= 12; ondata++) {
    vinci(s);
    assert.ok(R.rilancia(s));
    const piano = R.pianoAttuale(s), qui = piano.gruppi[s.gruppo], [n] = s.nemici.filter(x => qui.nemici.includes(x.tipo));
    assert.equal(s.ondata, ondata);
    assert.ok(!piano.raro && !piano.riposo && s.piano < DATI.regioni[id].piani.length, 'niente guardiani, boss o riposi');
    assert.equal(n.pvMax, Math.round(DATI.nemici[n.tipo].vita * (qui.vita * forza * O.vita ** (ondata - 1))));
    assert.ok(Math.abs(n.attacco - DATI.nemici[n.tipo].attacco * qui.danno * (DATI.regioni[id].forza?.danno ?? 1) * O.danno ** (ondata - 1)) < 1e-6);
    assert.deepEqual([s.buff, s.offerta], [[], []]);
  }
});

test('uscendo si incassa il bottino, raddoppiato a ogni ondata e triplicato da quelle con un miniboss, e niente essenza', () => {
  const p = progressi('fucina'), s = R.iniziaOndate(p, 3, 'fucina'), M = DATI.regioni.fucina.bottino;
  assert.equal(R.esciOndate(s), null);
  for (const volte of [1, 2, 4, 8, 24, 48]) {
    if (volte > 1) R.rilancia(s);
    vinci(s);
    R.incassa(p, s);
    assert.deepEqual([p.oro, p.essenza, p.materiali], [0, 0, { medaglie: 0, pergamene: 0 }], 'finché non si esce è solo in palio');
    assert.deepEqual(R.bottino(s), { oro: M.oro * volte, medaglie: M.medaglie * volte, pergamene: M.pergamene * volte });
  }
  assert.ok(R.esciOndate(s));
  R.incassa(p, s); R.incassa(p, s);
  assert.deepEqual([s.fase, p.oro, p.essenza, p.materiali], ['uscita', M.oro * 48, 0, { medaglie: M.medaglie * 48, pergamene: M.pergamene * 48 }]);
  assert.equal(R.inCorso(s), false);
  assert.equal(R.rilancia(s), false);
});

test('chi cade perde tutto il bottino, e nient\'altro', () => {
  const ripartenza = { regione: 'cripta', piano: 6, ulti: 'fuocoIncrociato', compagni: [], buff: ['marchioDoppio'].filter(b => DATI.buff[b]), energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  const p = progressi('fucina', q => { q.oro = 50; q.materiali.medaglie = 3; q.ripartenza = ripartenza; }), prima = JSON.parse(JSON.stringify(p)), s = R.iniziaOndate(p, 3, 'fucina');
  vinci(s);
  R.rilancia(s);
  perdi(s);
  R.incassa(p, s);
  assert.deepEqual(p, { ...prima, bestiario: p.bestiario });                 // anche la ripartenza dal guardiano resta
  assert.equal(R.bottino(s).oro, DATI.regioni.fucina.bottino.oro);   // quello perso, da mostrare
});

test('i Sotterranei danno medaglie e pergamene ogni volta, ma nella Cripta solo dopo averla finita', () => {
  const C = DATI.regioni.cripta.bottino, terza = { regione: 'cripta', ondata: 3, fase: 'bivio' };
  for (const completate of [undefined, { cripta: 0 }]) assert.deepEqual(R.bottino({ ...terza, completate }), { oro: C.oro * 4, medaglie: 0, pergamene: 0 });
  assert.deepEqual(R.bottino({ ...terza, completate: { cripta: 1 } }), { oro: C.oro * 4, medaglie: C.medaglie * 4, pergamene: C.pergamene * 4 });
  for (const id of ids) for (const [k, n] of Object.entries(DATI.regioni[id].bottino)) assert.ok(Number.isInteger(n) && n > 0, `${id}: ${k}`);
  const p = progressi('fucina'), { medaglie } = DATI.regioni.fucina.bottino;
  for (let volta = 1; volta <= 3; volta++) {
    const s = R.iniziaOndate(p, volta, 'fucina');
    vinci(s); R.esciOndate(s); R.incassa(p, s);
    assert.equal(p.materiali.medaglie, medaglie * volta);
  }
  assert.equal(p.scalati.fucina, 0, 'i piani della torre restano da superare');
});

test('la run si salva e si riprende, anche al bivio; una ritoccata no', () => {
  const p = progressi('fucina'), s = R.iniziaOndate(p, 3, 'fucina'), rilegge = x => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run;
  assert.deepEqual(rilegge(s), JSON.parse(JSON.stringify(s)));
  vinci(s);
  assert.deepEqual(rilegge(s), JSON.parse(JSON.stringify(s)));
  for (const cambio of [{ ondata: 0 }, { ondata: 1.5 }, { ondata: 6 }, { ondata: -1 }, { fase: 'buff' }, { fase: 'uscita' }]) assert.equal(rilegge({ ...s, ...cambio }), null, JSON.stringify(cambio));
  const torre = R.nuovaRun(1, p, false, 'fucina');
  assert.equal(rilegge({ ...torre, fase: 'bivio' }), null);
});

test('una run della versione 14 si riprende nella torre', () => {
  const p = progressi('fucina'), s = JSON.parse(JSON.stringify(R.nuovaRun(4, p, false, 'fucina')));
  delete s.ondata; delete s.guadagni.oroOndate;
  const { run, convertito } = R.leggiSalvataggio(JSON.stringify({ ...primaDeiLivelli(DATI, { progressi: JSON.parse(JSON.stringify(p)), run: s }), versione: 14 }));
  assert.ok(convertito);
  assert.deepEqual([run.ondata, run.guadagni.oroOndate], [0, 0]);
});

test('testi: le stesse voci nelle due lingue, e nessun valore mancante', () => {
  const forme = l => Object.fromEntries(Object.entries(TESTI[l].ondate).map(([k, t]) => [k, [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()]));
  assert.deepEqual(forme('it'), forme('en'));
  for (const l of Object.keys(TESTI)) assert.doesNotMatch(traduci(l, 'ondate.piuForti', R.aumentoOndata()), /undefined|NaN|[{}]/);
});

test('il messaggio dice quanto crescono i nemici rispetto all\'ondata appena vinta, uguale a ogni ondata', () => {
  assert.deepEqual(R.aumentoOndata(), { vita: Math.round((O.vita - 1) * 100), danno: Math.round((O.danno - 1) * 100) });
  const s = R.iniziaOndate(progressi('fucina'), 5), base = () => R.pianoAttuale(s).gruppi[s.gruppo], n = () => s.nemici.find(x => base().nemici.includes(x.tipo)), forza = () => n().attacco / DATI.nemici[n().tipo].attacco / base().danno;
  for (let ondata = 1; ondata <= 5; ondata++) {
    const prima = forza();
    vinci(s);
    R.rilancia(s);
    assert.equal(Math.round((forza() / prima - 1) * 100), R.aumentoOndata().danno);
  }
});

test('i piani sono rinforzati nella torre, non nei Sotterranei', () => {
  for (const regione of ids) for (const [i, { torre, gruppi }] of R.pianiDi(regione).entries()) {
    if (!torre || !gruppi) continue;
    assert.ok(torre.vita > 0 && torre.danno > 0);   // sotto 1 il piano è alleggerito
    const p = progressi(regione), g0 = gruppi[0], forza = DATI.regioni[regione].forza || { vita: 1, danno: 1 }, qui = R.gruppo({ ...R.nuovaRun(4, p, false, 'cripta'), adatta: null, regione, piano: i + 1, gruppo: 0 });
    for (const k of ['vita', 'danno']) assert.ok(Math.abs(qui[k] / (g0[k] * forza[k] * torre[k]) - 1) < 1e-9, `${regione} ${i + 1}: ${k}`);   // ogni piano, anche quelli di guardiano e boss
    if (DATI.regioni[regione].piani[i].mete) continue;   // con due squadre chi c'è dentro lo provano guscio.js, scudi.js e posti.js
    if (i > 4) p.ripartenza = { regione, piano: i + 1, ulti: 'fuocoIncrociato', compagni: [], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
    const s = R.nuovaRun(4, p, i > 4, regione), g = gruppi[s.gruppo];
    if ((i > 0 && i < 5) || s.fase === 'percorso') continue;   // si comincia solo dal primo piano o da dopo il guardiano, e nell'Osservatorio lì c'è prima la scelta della strada
    assert.equal(s.piano, i + 1);
    for (const n of s.nemici) {
      const pv = DATI.nemici[n.tipo].vita * g.vita * forza.vita * torre.vita;
      assert.ok(Math.abs(n.pvMax - pv) <= 1, `${regione} ${i + 1} ${n.tipo}: ${n.pvMax} ${pv}`);
      assert.ok(Math.abs(n.attacco - DATI.nemici[n.tipo].attacco * g.danno * forza.danno * torre.danno) < 1e-6);
    }
  }
  for (const regione of ['cripta', 'fucina', 'arena', 'castello']) assert.ok(DATI.regioni[regione].piani[5].torre, `${regione}: il piano 6 è rinforzato`);
  const senza = require('./carica')(), dentro = (r, regione, seme) => r.iniziaOndate(progressi(regione), seme, regione)?.nemici.map(n => [n.tipo, n.pvMax, n.attacco]);
  for (const r of Object.values(senza.DATI.regioni)) for (const x of r.piani) delete x.torre;
  const S = creaRegole(senza.DATI), provate = ids.filter(regione => dentro(R, regione, 0));
  assert.ok(provate.length > 1, String(provate));
  for (const regione of provate) for (let seme = 0; seme < 12; seme++) assert.deepEqual(dentro(R, regione, seme), dentro(S, regione, seme), `${regione}: nei Sotterranei il rinforzo non c'è`);
});

test('ogni 5 ondate un guardiano tra i nemici, in ordine dalla prima regione e poi da capo', () => {
  assert.deepEqual([1, 4, 6, 9, 11].map(R.minibossOndata), [null, null, null, null, null]);
  for (let volta = 1; volta <= guardiani.length * 2; volta++) assert.equal(R.minibossOndata(volta * O.miniboss.ogni), guardiani[(volta - 1) % guardiani.length]);
  const p = progressi('teatro', tuttiBattuti), prima = JSON.stringify(p), s = R.iniziaOndate(p, 9);
  for (let ondata = 1; ondata < O.miniboss.ogni * (guardiani.length + 1); ondata++) {
    vinci(s);
    assert.equal(R.inFondo(s), false);
    assert.ok(R.rilancia(s));
    const capo = R.minibossOndata(s.ondata), { nemici } = R.pianoAttuale(s).gruppi[s.gruppo];
    assert.deepEqual(s.nemici.filter(n => DATI.nemici[n.tipo].capo).map(n => n.tipo), capo ? [capo] : []);
    assert.equal(s.nemici.length, capo ? Math.min(nemici.length, O.miniboss.compagni) + 1 : nemici.length);
  }
  R.esciOndate(s); R.incassa(p, s);
  assert.deepEqual([p.essenza, p.vinti, p.ripartenza], (({ essenza, vinti, ripartenza }) => [essenza, vinti, ripartenza])(JSON.parse(prima)), 'batterlo qui non vale come nella torre');
});

test('il miniboss ha la forza dell\'ondata, non della sua regione', () => {
  for (const regione of ids) {
    const s = R.iniziaOndate(progressi(regione, tuttiBattuti), 4, regione);
    for (let i = 1; i < O.miniboss.ogni * guardiani.length; i++) {
      vinci(s); R.rilancia(s);
      const capo = s.nemici.find(n => DATI.nemici[n.tipo].capo);
      if (!capo) continue;
      const altri = s.nemici.filter(n => n !== capo), tutta = n => (n.pvMax + n.scudo) * (DATI.nemici[n.tipo].barre || 1);
      for (const n of altri) {
        assert.ok(tutta(capo) > tutta(n) && tutta(capo) < tutta(n) * 9, `${regione}, ondata ${s.ondata}: vita di ${capo.tipo} contro ${n.tipo}`);
        assert.ok(capo.attacco > n.attacco * 0.6 && capo.attacco < n.attacco * 3, `${regione}, ondata ${s.ondata}: attacco di ${capo.tipo} contro ${n.tipo}`);
      }
    }
  }
});

test('se il prossimo miniboss non è caduto nella torre si può solo uscire, con tutto il bottino', () => {
  const p = progressi('arena'), s = R.iniziaOndate(p, 3, 'arena'), ultima = O.miniboss.ogni * 2 - 1;   // battuto solo il primo guardiano
  for (let i = 1; i < ultima; i++) { vinci(s); assert.equal(R.inFondo(s), false); assert.ok(R.rilancia(s)); }
  vinci(s);
  assert.equal(R.inFondo(s), true);
  assert.equal(R.rilancia(s), false);
  assert.deepEqual([s.fase, s.ondata], ['bivio', ultima]);
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run);
  R.esciOndate(s); R.incassa(p, s);
  assert.equal(p.oro, DATI.regioni.arena.bottino.oro * 3 * 2 ** (ultima - 2));
});

test('ogni miniboss si combatte in ogni regione, e la run si riprende a metà', () => {
  for (const regione of ids) {
    const p = progressi(regione, q => { tuttiBattuti(q); q.reclute.push('chierica'); q.healer = 'chierica'; }), s = R.iniziaOndate(p, 6, regione);
    for (let i = 1; i < O.miniboss.ogni * guardiani.length; i++) {
      vinci(s); R.rilancia(s);
      if (!R.minibossOndata(s.ondata)) continue;
      for (const e of s.eroi) e.pv = e.pvMax = 1e9;
      for (const n of s.nemici) n.pv = n.pvMax = 1e9;
      for (let turno = 0; turno < 60; turno++) {
        for (const e of s.eroi) if (!e.preso) e.pv = e.pvMax;   // chi infrange una legge perde parte della vita massima
        if (s.fase === 'parata') R.risolviParata(s, 'fallita');
        else if (s.fase === 'avanza') R.avanza(s);
        else { R.previsioni?.(s); base(s); }
        assert.ok(R.vivi(s.nemici).filter(n => !n.chi).length <= 1 + O.miniboss.compagni, 'chi evoca aspetta che ci sia posto');
        assert.equal(s.favore === 0 || !!DATI.regioni[regione].pubblico, true, 'il favore c\'è solo dove c\'è il pubblico');
      }
      assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, `${regione}, ondata ${s.ondata}`);
    }
  }
});

test('il messaggio tra le ondate ha un nome per ogni moltiplicatore, in ogni lingua', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 9, 10, 15].map(R.rilancioOndata), [2, 2, 2, 3, 2, 2, 3, 3]);
  for (const [lingua, { ondate }] of Object.entries(TESTI)) for (const ondata of [2, 5]) assert.ok(ondate['rilancia' + R.rilancioOndata(ondata)], `${lingua}, ondata ${ondata}`);
});
