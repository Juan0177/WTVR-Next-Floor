// Prove delle regole con John e Jane: node --test prove/regole.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);

const con = (nodi = [], cambia = () => {}) => { const p = R.nuoviProgressi(); p.nodi = nodi; cambia(p); return p; };
// Scontro del piano 1 con nemici robusti, fermo al turno di chi serve
function scontro(p, chi, piano = 1, seme = 1) {
  const s = R.nuovaRun(seme, p);
  while (s.attore !== chi) {
    if (s.fase === 'azione') { const m = s.attore === 'lui' ? 'fendente' : 'freccia'; R.esegui(s, m, R.vivi(s.nemici)[0].id); } else R.avanza(s);
  }
  s.punti = 2;
  for (const n of s.nemici) { n.pv = n.pvMax = 5000; n.marchiato = n.sbilanciato = 0; }
  s.intesa = 0;
  return s;
}
const turno = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
const unNemico = s => s.nemici[0];

test('i costi: l\'attacco base dà 1 punto, la seconda skill di ognuno ne costa 2, tranne Freccia gelida che ne costa 1', () => {
  for (const [D, chi] of [[DATI, 'storia'], [DATI.gilda, 'gilda']]) for (const [id, { skill: [base, , seconda] }] of Object.entries(D.personaggi)) {
    const { costo, guadagno } = D.skill[base];
    assert.deepEqual([costo, guadagno, D.skill[seconda].costo], [0, 1, seconda === 'frecciaGelida' ? 1 : 2], `${chi}, ${id}: ${base} e ${seconda}`);
  }
});

test('Spazzata: più danno per ogni nemico colpito, e la descrizione lo dice', () => {
  const { molt, folla } = DATI.skill.spazzata;
  for (const quanti of [1, 2, 3]) {
    const s = scontro(con(), 'lui'), lui = s.eroi[0], [n] = s.nemici;
    s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...n, id: `n${i + 1}` }));
    turno(s, 'lui');
    const atteso = Math.round(lui.attacco * molt * (1 + folla * quanti)), v = R.valoriSkill(s, 'lui', 'spazzata');
    assert.deepEqual([v.danno, v.percentoFolla, R.dannoPrevisto(s, 'spazzata', s.nemici[0])], [atteso, Math.round(folla * 100), atteso]);
    R.esegui(s, 'spazzata');
    assert.deepEqual(s.nemici.map(x => 5000 - x.pv), Array(quanti).fill(atteso));
  }
});

test('nodo Affondo: restituisce 1 punto solo se uccide', () => {
  for (const [nodi, atteso] of [[[], 1], [['affondoLetale'], 2]]) {
    const s = scontro(con(nodi), 'lui');
    unNemico(s).pv = 1;
    R.esegui(s, 'affondo', unNemico(s).id);
    assert.equal(s.punti, atteso);
  }
  const s = scontro(con(['affondoLetale']), 'lui');
  R.esegui(s, 'affondo', unNemico(s).id);
  assert.equal(s.punti, 1);
});

test('nodo Guardia: ferma 2 colpi, poi si ricarica; le intenzioni lo prevedono', () => {
  for (const [nodi, colpi] of [[[], 1], [['affondoLetale', 'guardiaDoppia'], 2]]) {
    const s = scontro(con(nodi), 'lui'), lui = s.eroi[0], lei = s.eroi[1];
    lui.pv = lui.pvMax = lei.pv = lei.pvMax = 9999;
    s.nemici.length = 1;
    const base = unNemico(s);
    Object.assign(base, { tipo: 'arciere', mira: 'lei' });
    s.nemici.push(...[1, 2].map(i => ({ ...base, id: 'x' + i })));
    s.nemici.forEach((n, i) => { n.attesa = 1 + i; });
    lui.attesa = lei.attesa = 90; lui.guardia = colpi; s.fase = 'avanza'; s.attore = null;
    const previsti = s.nemici.map(n => R.intenzione(s, n).bersaglio);
    const reali = s.nemici.map(() => R.avanza(s).find(e => e.tipo === 'azioneNemico').bersagli[0]);
    assert.deepEqual(previsti, reali);
    assert.equal(reali.filter(b => b === 'lui').length, colpi);
    while (s.attore !== 'lui') { if (s.fase === 'azione') R.esegui(s, 'freccia', base.id); else R.avanza(s); }
    assert.equal(lui.guardia, colpi);
  }
});

test('nodo Spazzata: sbilancia per 2 colpi', () => {
  for (const [nodi, colpi] of [[[], 1], [['affondoLetale', 'guardiaDoppia', 'spazzataDoppia'], 2]]) {
    const s = scontro(con(nodi), 'lui');
    R.esegui(s, 'spazzata');
    const n = unNemico(s);
    let aumentati = 0;
    for (let i = 0; i < 3; i++) {
      turno(s, 'lei'); s.intesa = 0;
      const prima = n.pv;
      R.esegui(s, 'freccia', n.id);
      if (prima - n.pv === Math.round(16 * 1.5)) aumentati++;
    }
    assert.equal(aumentati, colpi);
  }
});

test('nodo Marchio: dura 2 utilizzi, con Affondo e con la ulti', () => {
  for (const [nodi, usi] of [[[], 1], [['marchioDoppio'], 2]]) {
    for (const ulti of [false, true]) {
      const s = scontro(con(nodi), 'lei'), n = unNemico(s);
      R.esegui(s, 'marchio', n.id);
      assert.equal(n.marchiato, usi);
      if (ulti) { s.energia = 100; assert.ok(R.lanciaUlti(s, 'fuocoIncrociato', n.id)); }
      else { turno(s, 'lui'); s.punti = 1; R.esegui(s, 'affondo', n.id); }
      assert.equal(n.marchiato, usi - 1);
    }
  }
});

test('nodo Freccia: 1 punto in più su uno sbilanciato, uno solo anche se colpisce tutti', () => {
  for (const [nodi, atteso] of [[[], 1], [['marchioDoppio', 'frecciaPunto'], 2]]) {
    for (const tutti of [false, true]) {
      const s = scontro(con(nodi), 'lei');
      s.punti = 0; s.basePotenziata = tutti;
      for (const n of s.nemici) n.sbilanciato = 1;
      R.esegui(s, 'freccia', unNemico(s).id);
      assert.equal(s.punti, atteso);
    }
  }
  const s = scontro(con(['marchioDoppio', 'frecciaPunto']), 'lei');
  s.punti = 0;
  R.esegui(s, 'freccia', unNemico(s).id);
  assert.equal(s.punti, 1);
});

test('nodo Copertura: risponde 2 volte', () => {
  for (const [nodi, colpi] of [[[], 1], [['marchioDoppio', 'frecciaPunto', 'coperturaDoppia'], 2]]) {
    const s = scontro(con(nodi), 'lui'), [lui, lei] = s.eroi;
    lui.pv = lui.pvMax = 9999;
    s.nemici.length = 1;
    const n = unNemico(s);
    n.tipo = 'scheletro';                     // attacca a ogni turno
    s.fase = 'avanza'; s.attore = null; lei.copertura = colpi;
    let risposte = 0;
    for (let i = 0; i < 3; i++) { Object.assign(n, { mira: 'lui', attesa: 1 }); lui.attesa = lei.attesa = 90; risposte += R.avanza(s).filter(e => e.risposta === 'copertura').length; }
    assert.equal(risposte, colpi);
  }
});

test('nodi di coppia: energia extra e ulti più forte, solo con Intesa al massimo', () => {
  const energia = (nodi, intesa) => {
    const s = scontro(con(nodi), 'lui'), n = unNemico(s);
    n.marchiato = 1; s.energia = 0; s.intesa = intesa;
    R.esegui(s, 'affondo', n.id);
    return s.energia;
  };
  assert.equal(energia([], 5), 20);
  assert.equal(energia(['intesaEnergia'], 4), 20);
  assert.equal(energia(['intesaEnergia'], 5), 20 + DATI.nodi.intesaEnergia.energia);
  const ulti = (nodi, intesa) => {
    const s = scontro(con(nodi), 'lui'), n = unNemico(s);
    n.marchiato = 1; s.energia = 100; s.intesa = intesa;
    const mostrato = R.valoriUlti(s, 'fuocoIncrociato').danno;
    R.lanciaUlti(s, 'fuocoIncrociato', n.id);
    assert.equal(5000 - n.pv, mostrato);
    return mostrato;
  };
  const due = ['intesaEnergia', 'ultiIntesa'];
  assert.equal(ulti(due, 4), ulti([], 4));
  assert.ok(Math.abs(ulti(due, 5) - ulti([], 5) * 1.5) <= 1);
});

test('gear: ogni pezzo e ogni livello cambia i numeri, e le descrizioni li mostrano', () => {
  for (const [id, g] of Object.entries(DATI.gear)) {
    if (DATI.personaggi[g.per].ruolo !== 'protagonista') continue;   // in prove/chierica.js e prove/pietra.js
    const base = DATI.personaggi[g.per];
    g.livelli.forEach((l, i) => {
      const p = con([], p => { p.gear[id] = i + 1; assert.ok(R.equipaggia(p, id)); p.substat = null; });   // solo il pezzo: le substat sono in prove/substat.js
      const s = R.nuovaRun(1, p), e = s.eroi.find(e => e.id === g.per);
      assert.equal(e.pvMax, Math.round((base.vita + (l.vita || 0)) * (l.moltVita || 1)));
      assert.equal(e.attacco, Math.round((base.attacco + (l.attacco || 0)) * (l.moltAttacco || 1)));
      assert.equal(s.intesa, l.intesaIniziale || 0);
      if (!s.intesa) assert.equal(R.valoriSkill(s, g.per, DATI.personaggi[g.per].skill[0]).danno, e.attacco);
      const t = scontro(p, g.per); t.energia = 0;
      R.esegui(t, DATI.personaggi[g.per].skill[0], unNemico(t).id);
      assert.equal(t.energia, 10 + (l.energiaBase || 0));
    });
  }
});

test('negozio: prezzi, livelli in ordine, unici non in vendita', () => {
  const p = con([], p => { p.oro = 60; });
  assert.ok(R.compra(p, 'spada'));
  assert.equal(p.oro, 0);
  assert.equal(R.compra(p, 'spada'), false);
  p.oro = 9999;
  for (const livello of [2, 3]) { assert.ok(R.compra(p, 'spada')); assert.equal(p.gear.spada, livello); }
  assert.equal(R.compra(p, 'spada'), false, 'prima della Cripta ci si ferma al 3');
  assert.equal(R.compra(p, 'zannaRe'), false);
  assert.equal(R.equipaggia(p, 'zannaRe'), false);
});

test('villaggio: cresce ogni due regioni finite', () => {
  const regioni = Object.keys(DATI.regioni), p = con([], p => { p.completate[regioni[0]] = 5; });
  assert.equal(R.livelloVillaggio(R.nuoviProgressi()), 1);
  assert.equal(R.livelloVillaggio(p), 1, 'rifare la stessa regione non basta');
  p.completate[regioni[1]] = 1;
  assert.equal(R.livelloVillaggio(p), 2);
});

test('gear: ogni tappa è migliore della precedente, anche nel prezzo, e nessun livello è peggiore di quello prima', () => {
  for (const [id, g] of Object.entries(DATI.gear)) if (g.iniziale) {
    // il primo livello, e poi la fine di ogni tappa con quello che costa tutta
    const tappe = g.tappe.map(({ fino }, t) => { const { dopo, tappa, ascesa, ...suoi } = g.livelli[fino - 1]; return { ...suoi, prezzo: g.livelli.filter(l => l.tappa === t).reduce((n, l) => n + l.prezzo, 0) }; });
    tappe.slice(1).forEach((x, i) => { for (const [k, v] of Object.entries(tappe[i])) assert.ok(x[k] > v, `${id} ${k}, tappa ${i + 2}`); });
    g.livelli.slice(1).forEach((l, i) => { for (const [k, v] of Object.entries(R.effettiGear(id, i + 1))) assert.ok(l[k] >= v, `${id} ${k}, livello ${i + 2}`); });
  }
});

// Compra un nodo e prima quelli che chiede
const sale = (p, id) => { if (!id || p.nodi.includes(id)) return; sale(p, R.nodoPrecedente(id)); assert.ok(R.sblocca(p, id), id); };
test('skill tree: ordine nel ramo e rimborso completo', () => {
  const p = con([], p => { p.essenza = 17000; });
  assert.equal(R.sblocca(p, 'guardiaDoppia'), false);
  assert.equal(R.sblocca(p, 'curaPunto'), false, 'il ramo della Sacerdotessa si apre con lei');
  p.vinti.re = p.gear.zannaRe = 1;
  assert.ok(R.accogli(p, 'chierica'));
  assert.equal(R.sblocca(p, 'pugnoPesante'), false, 'e quello del Guardiano di pietra con lui');
  p.vinti.colosso = p.gear.piastra = 1;
  assert.ok(R.accogli(p, 'pietra'));
  assert.ok(R.accogli(p, 'fuochista'));
  assert.equal(R.sblocca(p, 'unoDueSbilancia'), false, 'e quello della Gladiatrice con lei');
  p.vinti.campionessa = p.gear.lamaCampionessa = 1;
  assert.ok(R.accogli(p, 'gladiatrice'));
  assert.equal(R.sblocca(p, 'manoFerma'), false, 'e quello dell\'Assassino con lui');
  p.vinti.astronoma = p.gear.lamaMeridiana = 1;
  assert.ok(R.accogli(p, 'assassino'));
  p.vinti.giardiniera = 1; p.stampede.vinte = 1;
  for (const id of Object.keys(DATI.gear)) if (DATI.gear[id].unico === 'giardino') p.gear[id] = 1;
  assert.equal(R.sblocca(p, 'vegliaPunto'), false, 'e quello della Prefica con lei');
  assert.ok(R.accogli(p, 'prefica'));
  for (const id of Object.keys(DATI.nodi)) if (DATI.nodi[id].regione) assert.equal(R.sblocca(p, id), false, 'i nodi di una regione si aprono finendola');
  for (const r of Object.keys(p.completate)) p.completate[r] = 1;
  Object.assign(p, { gilda: [], oro: 1e6, ingaggi: [...R.capitoli] });
  for (const id of Object.keys(DATI.personaggi)) if (DATI.personaggi[id].comprabile) assert.ok(R.arruola(p, id));
  p.gilda = null;                             // le ulti della gilda hanno nodi loro, fuori da qui
  for (const r of R.rami(p)) for (const id of R.ramo(r)) sale(p, id);
  const conUlti = Object.keys(DATI.nodi).filter(id => DATI.nodi[id].su);
  assert.ok(conUlti.length && conUlti.every(id => !R.sblocca(p, id)), 'quelli di una ulti condivisa si aprono comprandola');
  require('./carica').tutteLeUlti(R, p);
  for (const r of R.ramiUlti(p)) for (const id of R.ramo(r)) sale(p, id);
  assert.equal(p.nodi.length, Object.keys(DATI.nodi).length);
  assert.equal(R.sblocca(p, 'affondoLetale'), false);
  R.rimborsa(p);
  assert.equal(p.essenza, 17000);
  assert.deepEqual(p.nodi, []);
});

test('skill tree: una tab per chi è nel party e una per le combinate; sbloccabile dice prima ciò che sblocca farà', () => {
  const p = con([], p => { p.essenza = 2000; });
  assert.deepEqual(R.rami(p), ['lui', 'lei', 'coppia']);
  p.reclute.push('chierica');
  assert.deepEqual(R.rami(p), ['lui', 'lei', 'chierica', 'coppia']);
  for (const essenza of [0, 14, 1000]) for (const id of Object.keys(DATI.nodi)) {
    p.essenza = essenza;
    const q = JSON.parse(JSON.stringify(p));
    assert.equal(R.sbloccabile(p, id), R.sblocca(q, id), id + ' con ' + essenza);
  }
  for (const l of Object.values(TESTI)) for (const n of Object.values(DATI.nodi)) assert.ok(l.rami[n.ramo]);
});

// Porta la run al piano dato e lascia ai nemici 1 punto vita, poi vince
function vinci(s) {
  while (s.fase === 'avanza' || s.fase === 'azione') {
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of R.vivi(s.nemici)) n.pv = 1;
    if (s.fase === 'azione') R.esegui(s, s.attore === 'lui' ? 'fendente' : 'freccia', R.vivi(s.nemici)[0].id); else R.avanza(s);
  }
}
function finoA(s, piano) {
  while (s.piano < piano) { vinci(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); }
}

test('ciclo: guardiano, partenza dal 6 e dal piano 1, Re, unici ed essenza', () => {
  const p = con();
  let s = R.iniziaRun(p, 5);
  finoA(s, 5); vinci(s); R.incassa(p, s);
  assert.equal(p.essenza, 40);
  assert.ok(p.ripartenza.offerta, 'chiudendo prima del buff raro la scelta resta');
  s = R.iniziaRun(p, 6, true);
  assert.equal(s.fase, 'buff');
  R.scegliBuff(s, s.offerta[0]); R.incassa(p, s);
  assert.equal(p.ripartenza.offerta, undefined);
  assert.equal(p.ripartenza.buff.length, 5);
  assert.equal(p.essenza, 40, 'incassare due volte non raddoppia');
  s = R.iniziaRun(p, 7, true);
  assert.equal(s.piano, 6);
  assert.equal(s.buff.length, 5);
  finoA(s, 10);
  const presi = s.buff.length;
  vinci(s); R.incassa(p, s);
  assert.equal(s.fase, 'vittoria');
  assert.equal(p.essenza, 40 + 60 + (presi - 1) * 2 + 6);
  assert.equal(p.ripartenza, null);
  assert.equal(R.uniciPresi(p).length, 1);
  for (const atteso of [2, 2]) {
    const essenza = p.essenza, oro = p.oro;
    s = R.iniziaRun(p, atteso);
    assert.equal(s.piano, 1);
    finoA(s, 10); const n = s.buff.length; vinci(s); R.incassa(p, s);
    assert.equal(p.essenza - essenza, 8 + 12 + (n - 1) * 2 + 6);
    assert.equal(R.uniciPresi(p).length, atteso);
    assert.ok(p.oro > oro);
  }
  assert.equal(s.guadagni.oroUnici, 60);
  s = R.iniziaRun(p, 1); finoA(s, 5); vinci(s); R.incassa(p, s);
  assert.ok(p.ripartenza);
  R.iniziaRun(p, 1);
  assert.equal(p.ripartenza, null);
});

test('oro: gli evocati non ne danno', () => {
  const s = R.iniziaRun(con(), 5);
  finoA(s, 5);
  const prima = s.guadagni.oroNemici;
  let evocati = 0;
  while (evocati < 2) {
    for (const e of s.eroi) e.pv = e.pvMax;
    s.nemici[0].pv = s.nemici[0].pvMax;
    const e = R.vivi(s.nemici).find(n => n.evocato);
    if (e) e.pv = 1;
    if (s.fase === 'azione') { R.esegui(s, s.attore === 'lui' ? 'fendente' : 'freccia', (e || s.nemici[0]).id); if (e) evocati++; } else R.avanza(s);
  }
  assert.equal(s.guadagni.oroNemici, prima);
});

test('salvataggio: andata e ritorno, testi rovinati respinti', () => {
  const p = con(['affondoLetale'], p => { p.oro = 12; p.gear.spada = 2; p.gear.zannaRe = 1; R.equipaggia(p, 'zannaRe'); });
  let s = R.iniziaRun(p, 5); finoA(s, 6); R.incassa(p, s);
  const testo = R.scriviSalvataggio(p, { lingua: 'it' });
  assert.deepEqual(R.leggiSalvataggio(testo), { progressi: p, altro: { lingua: 'it' }, run: null });
  const rovina = f => { const o = JSON.parse(testo); f(o); return JSON.stringify(o); };
  for (const t of ['', '{', 'null', '[]', rovina(o => { o.versione = 99; }), rovina(o => { o.progressi.oro = -5; }), rovina(o => { o.progressi.oro = 'x'; }),
    rovina(o => { o.progressi.nodi = ['boh']; }), rovina(o => { o.progressi.nodi = ['guardiaDoppia']; }), rovina(o => { o.progressi.gear.spada = DATI.gear.spada.livelli.length + 1; }),
    rovina(o => { o.progressi.ripartenza.buff = ['boh']; }), rovina(o => { o.progressi.ripartenza.piano = 10; }), rovina(o => { delete o.progressi.equip; })])
    assert.equal(R.leggiSalvataggio(t), null, t.slice(0, 60));
  const finto = R.leggiSalvataggio(rovina(o => { o.progressi.equip.lei.arma = 'zannaRe'; o.progressi.equip.lui.arma = 'cannone'; })).progressi;
  assert.deepEqual([finto.equip.lui.arma, finto.equip.lei.arma], ['spada', 'arco']);
});

test('run in corso: si riprende identica in ogni fase, quella rovinata si scarta senza perdere i progressi', () => {
  const p = con(['affondoLetale']), fasi = new Set();
  let s = R.iniziaRun(p, 5);
  const controlla = () => {
    const testo = R.scriviSalvataggio(p, {}, s), letto = R.leggiSalvataggio(testo);
    assert.deepEqual(letto.run, JSON.parse(JSON.stringify(s)));
    assert.deepEqual(letto.progressi, p);
    fasi.add(s.fase);
    s = letto.run;                            // da qui si continua con quella riletta
  };
  while (s.fase !== 'vittoria') {
    controlla();
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of R.vivi(s.nemici)) n.pv = Math.min(n.pv, 20);
    if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else if (s.fase === 'avanza') R.avanza(s);
    else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    R.incassa(p, s);
  }
  assert.deepEqual([...fasi].sort(), ['avanza', 'azione', 'buff', 'riposo']);
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, null, 'una run finita non si riprende');

  s = R.iniziaRun(p, 5);
  const testo = R.scriviSalvataggio(p, {}, s);
  for (const f of [r => { r.fase = 'boh'; }, r => { r.piano = 99; }, r => { r.gruppo = 9999; }, r => { r.buff = ['boh']; }, r => { delete r.intesa; }, r => { r.eroi.pop(); },
    r => { r.eroi[0].pv = null; }, r => { r.nemici[0].tipo = 'boh'; }, r => { r.nemici[0].mira = 'boh'; }, r => { r.nemici = []; }, r => { r.fase = 'azione'; }, r => { r.fase = 'riposo'; }]) {
    const o = JSON.parse(testo); f(o.run);
    const letto = R.leggiSalvataggio(JSON.stringify(o));
    assert.equal(letto.run, null, String(f));
    assert.deepEqual(letto.progressi, p);
  }
});

test('testi: le due lingue hanno le stesse chiavi e gli stessi segnaposto', () => {
  const chiavi = (o, su = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? chiavi(v, su + k + '.') : [`${su + k} ${[...new Set(v.match(/\{\w+\}/g))].filter(x => !['{lui}', '{lei}', '{chierica}'].includes(x)).sort()}`]);
  assert.deepEqual(chiavi(TESTI.en).sort(), chiavi(TESTI.it).sort());
});

test('Freccia gelida: il numero del nemico sulla barra dei turni sale di quanto dice il ritardo', () => {
  const s = scontro(con(), 'lei'), n = unNemico(s), prima = R.barraTurni(s);
  assert.deepEqual(prima[0], { id: 'lei', tra: 0, round: 1 });
  assert.deepEqual(prima.slice(1).map(t => t.id), R.prossimeAzioni(s));
  const { turni } = R.esegui(s, 'frecciaGelida', n.id).find(e => e.tipo === 'ritardo');
  const quando = barra => barra.find(t => t.id === n.id).tra;
  assert.equal(Math.round(quando(turni) - quando(prima)), DATI.skill.frecciaGelida.ritardo);
  assert.equal(turni.length, prima.length);
});

test('la barra dei turni dice in quale round cade ogni turno, ed è quello che poi arriva', () => {
  const G = DATI.generali, visti = new Set();
  for (let seme = 1; seme <= 30; seme++) {
    const s = scontro(con(), 'lei', 1, seme);
    for (let mosse = 0; mosse < 12 && ['azione', 'avanza'].includes(s.fase); mosse++) {
      const barra = R.barraTurni(s), ora = R.round(s);
      for (const t of barra) assert.equal(t.round, Math.max(1, Math.ceil((s.tempo + t.tra) / G.durataRound - 1e-6)));
      assert.ok(barra.every((t, i) => !i || t.round >= barra[i - 1].round), 'i round vanno in ordine');
      if (s.fase === 'azione') { assert.equal(barra[0].round, ora); R.esegui(s, s.attore === 'lui' ? 'fendente' : 'freccia', unNemico(s).id); continue; }
      R.avanza(s);
      if (['azione', 'avanza'].includes(s.fase)) { assert.equal(R.round(s), barra[0].round); visti.add(barra[0].round); }
    }
  }
  assert.ok(visti.has(1) && visti.has(2), [...visti].join());
});

// Di quanti posti si sposta davvero la prossima azione di id, dalla barra di prima a quella che viaggia con l'evento
const spostato = (prima, dopo, id) => { const dove = b => b.slice(1).findIndex(t => t.id === id); return dove(dopo) < 0 || dove(prima) < 0 ? null : Math.abs(dove(dopo) - dove(prima)); };

test('la freccia delle anteprime dice di quanti posti si sposta il nemico, e tace se cade', () => {
  const visti = new Set();
  for (const nodi of [[], ['geloProfondo']]) for (let seme = 1; seme <= 30; seme++) for (const attesa of [5, 30, 60, 90]) for (const tenacia of [0, DATI.generali.tenacia.massimo]) {
    const s = scontro(con(nodi), 'lei', 1, seme), n = unNemico(s);
    Object.assign(n, { attesa, tenacia });
    const previsti = R.spostamentiPrevisti(s, 'frecciaGelida'), prima = R.barraTurni(s), { posti, verso } = previsti.find(x => x.id === n.id);
    const vero = spostato(prima, R.esegui(s, 'frecciaGelida', n.id).find(e => e.tipo === 'ritardo').turni, n.id);
    assert.equal(verso, 1);
    if (vero !== null) { assert.equal(posti, vero); visti.add(posti); }
  }
  assert.ok(visti.has(0) && visti.has(1) && visti.has(2), [...visti].join());
  const s = scontro(con(), 'lei');
  unNemico(s).pv = 1;
  assert.ok(!R.spostamentiPrevisti(s, 'frecciaGelida').some(x => x.id === unNemico(s).id));
  assert.deepEqual(R.spostamentiPrevisti(s, 'freccia'), []);
});
