// La seconda squadra: chi si recluta alla gilda, senza John e Jane, con elementi, tracce, reazioni e Risonanza
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')();
const R = creaRegole(DATI), { reazioni: REA, risonanza: RIS } = DATI.elementi, G = DATI.gilda;
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} contro ${b}`);

function progressi() {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  return p;
}
// Vera e Marina contro tanti scheletri che reggono tutto. Senza critici, così i conti tornano
function scontro(quanti = 3, D = DATI, ids = ['vera', 'marina']) {
  const regole = D === DATI ? R : creaRegole(D), s = regole.iniziaGilda(progressi(), 7, 'cripta', ids), [primo] = s.nemici;
  s.nemici = Array.from({ length: quanti }, (_, i) => Object.assign(primo && copia(primo), { id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 10, mira: ids[0], attesa: 50 }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, pv: 1000, pvMax: 1000, attacco: 100 });
  return { R: regole, s, vera: s.eroi.find(e => e.id === 'vera'), marina: s.eroi.find(e => e.id === 'marina'), n: s.nemici[0], n2: s.nemici[1], n3: s.nemici[2] };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 3; };
function usa(s, chi, skill, b, regole = R) { tocca(s, chi); const ev = regole.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill} non si può usare`); return ev; }
const reazioni = ev => ev.filter(e => e.tipo === 'reazione').map(e => e.reazione);
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id);
const nemicoAgisce = (s, n) => { for (const u of [...s.eroi, ...s.nemici]) u.attesa = 500; n.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const base = { vera: G.personaggi.vera.skill[0], marina: G.personaggi.marina.skill[0] };

test('la squadra della gilda parte senza John e Jane e non più grande del massimo', () => {
  const p = progressi(), s = R.iniziaGilda(p, 1, 'cripta', ['vera', 'marina']);
  assert.deepEqual(s.eroi.map(e => e.id), ['vera', 'marina']);
  assert.equal(R.iniziaGilda(p, 1, 'cripta', ['vera', 'lui']), null, 'i personaggi delle due squadre non si scambiano');
  assert.equal(R.iniziaGilda(p, 1, 'cripta', ['vera', 'vera']), null);
  assert.equal(R.iniziaGilda(p, 1, 'cripta', []), null);
  p.completate.fucina = 0;
  assert.equal(R.iniziaGilda(p, 1, 'fucina', ['vera']), null, 'da soli solo nelle zone già finite');
});

test('chi non si è ancora assunto si prova al livello 1, qualunque sia quello di John e Jane', () => {
  const p = progressi();
  Object.assign(p.livelli, { lui: 12, lei: 9 });
  for (const id of [...DATI.personaggi.lui.skill, ...DATI.personaggi.lei.skill]) p.livelliSkill[id] = 4;
  p.livelliSkill.marchio = 3;
  const s = R.iniziaGilda(p, 1, 'cripta', ['vera', 'marina']);
  for (const e of s.eroi) assert.equal(e.livello, 1);
  for (const e of s.eroi) for (const id of G.personaggi[e.id].skill) assert.equal(s.livelliSkill[id] ?? 1, 1);
});

test('una run intera in automatico in ogni zona finisce, senza numeri rotti', () => {
  for (const regione of Object.keys(DATI.regioni).filter(id => !R.conMete(id) && !R.conBravura(id))) for (const ids of [['vera'], ['vera', 'marina']]) for (let seme = 1; seme <= 4; seme++) {
    const s = R.iniziaGilda(progressi(), seme, regione, ids);
    for (const e of s.eroi) Object.assign(e, { pv: 5e4, pvMax: 5e4, attacco: 4000 });
    let mosse = 0;
    while (R.inCorso(s) && mosse++ < 3000) {
      const u = R.ultiAutomatica(s);
      if (u && ['azione', 'avanza'].includes(s.fase)) assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio));
      else if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), `${m.skill} ${m.bersaglio}`); }
      else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
      else if (s.fase === 'buff') { assert.ok(s.offerta.length, 'c\'è sempre un buff da scegliere'); R.scegliBuff(s, s.offerta[0]); }
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      assert.doesNotMatch(JSON.stringify(s), /:null,"pvMax"|"(pv|attacco|scudo|attesa|energia|rogo)":null/, `${regione} ${seme}`);
      if (s.fase === 'avanza') for (const x of Object.values(R.previsioni(s))) if ('danno' in x) assert.ok(Number.isFinite(x.danno));
    }
    assert.ok(['vittoria', 'sconfitta'].includes(s.fase), `${regione} ${ids} ${seme}: ${s.fase}`);
  }
});

test('chi mira a John o a Jane sceglie qualcuno che c\'è', () => {
  const D = copia(DATI);
  D.nemici.scheletro.mira = 'lei';
  const regole = creaRegole(D), s = regole.iniziaGilda(progressi(), 3, 'cripta', ['vera', 'marina']);
  for (const n of s.nemici) assert.ok(s.eroi.some(e => e.id === n.mira));
});

test('le ulti di John e Jane non si possono lanciare', () => {
  const { s } = scontro();
  s.energia = 100;
  for (const id of Object.keys(DATI.ulti)) assert.ok(R.bloccoUlti(s, id), id);
});

test('i progressi della prima squadra restano com\'erano, e il salvataggio si rilegge', () => {
  const p = progressi();
  p.ripartenza = { regione: 'cripta', piano: 6, ulti: 'fuocoIncrociato', compagni: [], proprie: {}, buff: [], energia: 0, energie: {}, roundPrecedenti: 3 };
  const prima = copia(p), s = R.iniziaGilda(p, 2, 'cripta', ['vera', 'marina']);
  for (const e of s.eroi) Object.assign(e, { pv: 1e5, pvMax: 1e5, attacco: 1e5 });
  while (R.inCorso(s)) {
    if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    R.incassa(p, s);
  }
  assert.equal(s.fase, 'vittoria');
  assert.deepEqual(p.ripartenza, prima.ripartenza, 'la ripartenza di John e Jane non si tocca');
  assert.deepEqual(p.livelli, prima.livelli);
  assert.deepEqual(p.esperienza, prima.esperienza);
  assert.ok(p.oro > prima.oro);
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi, p);
});

test('chi gioca non vede ancora niente: le run di John e Jane e i progressi hanno la forma di prima', () => {
  const testo = JSON.stringify([{ ...R.nuoviProgressi(), gilda: undefined, salvate: undefined, scelte: undefined }, R.iniziaRun(R.nuoviProgressi(), 1)]).replace('"corazzaVera":0', '');   // la vera di un pozzo, non la Vera della gilda
  assert.equal(R.nuoviProgressi().gilda, null);
  assert.deepEqual(R.nuoviProgressi().salvate.gilda, []);   // l'elenco delle sue squadre salvate c'è, ma è vuoto
  assert.deepEqual(R.nuoviProgressi().scelte, { storia: {}, gilda: {} });   // e così chi si sceglie dove i posti sono contati
  assert.doesNotMatch(testo, /vera|marina|gilda|traccia|rogo|corroso|risonanza/i);
  for (const id of Object.keys(G.personaggi)) assert.ok(!(id in DATI.personaggi));
});

test('un colpo lascia la traccia del suo elemento; lo stesso elemento non reagisce', () => {
  const { s, n } = scontro();
  assert.deepEqual(reazioni(usa(s, 'vera', base.vera, n)), []);
  assert.equal(n.traccia, 'fuoco');
  assert.deepEqual(reazioni(usa(s, 'vera', base.vera, n)), []);
  assert.equal(n.traccia, 'fuoco');
});

test('un elemento diverso consuma la traccia e fa la reazione, in qualunque ordine', () => {
  for (const [primo, secondo] of [['vera', 'marina'], ['marina', 'vera']]) {
    const { s, n } = scontro();
    usa(s, primo, base[primo], n);
    assert.deepEqual(reazioni(usa(s, secondo, base[secondo], n)), ['vapore']);
    assert.equal(n.traccia, '');
  }
});

test('ogni coppia di elementi diversi ha una reazione sola', () => {
  const elementi = [...new Set(Object.values(REA).flatMap(k => k.tra))];
  assert.equal(elementi.length, 4);
  for (const a of elementi) for (const b of elementi) assert.equal(Object.values(REA).filter(k => k.tra.includes(a) && k.tra.includes(b)).length, a === b ? 3 : 1);
});

// La reazione di Vera con quella traccia su n: danno, e l'anteprima che aveva promesso
function reagisce(traccia, preparate) {
  const x = scontro(3), { s, n, vera } = x;
  n.traccia = traccia;
  preparate?.(x);
  tocca(s, 'vera');
  const [prevista] = R.reazioniPreviste(s, base.vera, [n]), ev = R.esegui(s, base.vera, n.id);
  return { ...x, prevista, ev, vera };
}
const miccia = 1 + G.passive.miccia.danno;

test('Vapore: un colpo molto forte su un nemico solo', () => {
  const { s, n, n2, ev, prevista } = reagisce('acqua');
  assert.deepEqual(danni(ev, n2.id), []);
  const colpo = danni(ev, n.id).find(e => e.reazione === 'vapore');
  vicino(colpo.valore, 100 * REA.vapore.molt * miccia);
  assert.deepEqual(prevista.colpi, [{ id: n.id, danno: colpo.valore }]);
  assert.equal(s.risonanza, 1);
});

test('Detonazione: colpisce tutti i nemici', () => {
  const { s, ev, prevista } = reagisce('fulmine');
  for (const n of s.nemici) vicino(danni(ev, n.id).find(e => e.reazione === 'detonazione').valore, 100 * REA.detonazione.molt * miccia);
  assert.deepEqual(prevista.colpi.map(c => c.id), s.nemici.map(n => n.id));
});

test('Rogo: danni all\'inizio dei turni del nemico, poi si spegne', () => {
  const { s, n, prevista } = reagisce('natura'), ogni = Math.round(100 * REA.rogo.molt * miccia);
  vicino(prevista.rogo, ogni);
  for (let i = 0; i < REA.rogo.turni; i++) vicino(danni(nemicoAgisce(s, n), n.id)[0].valore, ogni, `turno ${i + 1}`);
  assert.deepEqual(danni(nemicoAgisce(s, n), n.id), []);
  assert.equal(n.rogo, 0);
});

test('chi cade per il Rogo non colpisce, e la previsione lo sa', () => {
  const { s, n, vera } = reagisce('natura');
  n.pv = 5; vera.pv = 5;
  assert.equal(R.previsioni(s)[n.id].cade, false);
  nemicoAgisce(s, n);
  assert.equal(n.pv, 0);
  assert.equal(vera.pv, 5);
});

// Senza Tullio e Selva per ora le reazioni di acqua, fulmine e natura si provano dando un altro elemento
function conElemento(elemento, traccia) {
  const D = copia(DATI);
  D.gilda.personaggi.vera.elemento = elemento;
  D.gilda.passive.miccia.danno = 0;
  const x = scontro(3, D);
  x.n.traccia = traccia;
  return x;
}

test('Conduzione: salta su ogni nemico che ha una traccia', () => {
  const { R, s, n, n2, n3 } = conElemento('fulmine', 'acqua');
  n3.traccia = 'natura';
  const ev = usa(s, 'vera', base.vera, n, R);
  assert.deepEqual(reazioni(ev), ['conduzione']);
  for (const x of [n, n3]) vicino(danni(ev, x.id).find(e => e.reazione).valore, 100 * REA.conduzione.molt);
  assert.deepEqual(danni(ev, n2.id), []);
  assert.equal(n3.traccia, 'natura', 'chi viene raggiunto tiene la sua');
});

test('Fioritura: cura tutta la squadra in piedi', () => {
  const { R, s, n, vera, marina } = conElemento('natura', 'acqua');
  vera.pv = 100; marina.pv = 0;
  tocca(s, 'vera');
  assert.deepEqual(R.reazioniPreviste(s, base.vera, [n])[0].cura, [{ id: 'vera', cura: 1000 * REA.fioritura.cura }]);
  R.esegui(s, base.vera, n.id);
  assert.deepEqual([vera.pv, marina.pv], [100 + 1000 * REA.fioritura.cura, 0]);
});

test('Corrosione: il nemico subisce più danni per i suoi prossimi turni', () => {
  const { R, s, n } = conElemento('fulmine', 'natura');
  tocca(s, 'vera');
  const prima = R.dannoPrevisto(s, base.vera, n);
  R.esegui(s, base.vera, n.id);
  tocca(s, 'vera');
  vicino(R.dannoPrevisto(s, base.vera, n), prima * (1 + REA.corrosione.difesa));
  assert.equal(n.corroso, REA.corrosione.turni);
  for (let i = 0; i < REA.corrosione.turni; i++) { for (const u of [...s.eroi, ...s.nemici]) u.attesa = 500; n.attesa = 1; s.fase = 'avanza'; s.attore = null; R.avanza(s); }
  tocca(s, 'vera');
  assert.equal(R.dannoPrevisto(s, base.vera, n), prima);
});

test('Risonanza: sale con reazioni diverse, si azzera ripetendo, e piena raddoppia la prossima', () => {
  const { s, n, marina } = scontro(1), fai = traccia => { n.traccia = traccia; return usa(s, 'vera', base.vera, n); };
  const valori = ['acqua', 'fulmine', 'natura', 'acqua'].map(t => { fai(t); return s.risonanza; });
  assert.deepEqual(valori, [1, 2, 3, RIS.massimo]);
  n.traccia = 'fulmine'; tocca(s, 'vera');
  assert.ok(R.reazioniPreviste(s, base.vera, [n])[0].doppia);
  const ev = fai('fulmine');
  assert.ok(ev.find(e => e.tipo === 'reazione').doppia);
  vicino(danni(ev, n.id).find(e => e.reazione).valore, 100 * REA.detonazione.molt * miccia * RIS.molt);
  assert.equal(s.risonanza, 0);
  fai('acqua'); fai('natura');
  assert.equal(s.risonanza, 2);
  fai('natura');
  assert.equal(s.risonanza, 0);
  assert.ok(marina);
});

test('una mossa su tutti fa ogni reazione una volta sola, e ripeterla su più nemici non toglie Risonanza', () => {
  const { s, n, n2, n3 } = scontro(3), [, , area] = G.personaggi.vera.skill;
  n.traccia = n2.traccia = 'acqua'; n3.traccia = 'fulmine';
  const ev = usa(s, 'vera', area);
  assert.deepEqual(reazioni(ev).sort(), ['detonazione', 'vapore']);
  assert.deepEqual(ev.filter(e => e.reazione === 'vapore' && e.tipo === 'danno').map(e => e.id), [n.id, n2.id]);
  assert.equal(s.risonanza, 2);
});

test('l\'anteprima non cambia niente', () => {
  const { s, n } = scontro();
  n.traccia = 'acqua'; tocca(s, 'vera');
  const prima = JSON.stringify(s);
  R.reazioniPreviste(s, base.vera, [n]);
  assert.equal(JSON.stringify(s), prima);
});

test('la reazione arriva anche se il colpo ha già fatto cadere il nemico', () => {
  const { s, n, n2 } = scontro(2);
  Object.assign(n, { pv: 1, traccia: 'fulmine' });
  const ev = usa(s, 'vera', base.vera, n);
  assert.equal(n.pv, 0);
  assert.ok(danni(ev, n2.id).some(e => e.reazione === 'detonazione'));
});

test('debole e resistente: cambia il colpo, e la reazione conta la media dei due elementi', () => {
  const D = copia(DATI);
  D.nemici.scheletro.resiste = { fuoco: -0.5, acqua: 0.3 };
  const { R, s, n } = scontro(1, D);
  tocca(s, 'vera');
  vicino(R.dannoPrevisto(s, base.vera, n), 100 * G.skill[base.vera].molt * 1.5);
  n.traccia = 'acqua';
  vicino(R.reazioniPreviste(s, base.vera, [n])[0].colpi[0].danno, 100 * REA.vapore.molt * miccia * 1.1);
  vicino(danni(R.esegui(s, base.vera, n.id), n.id)[0].valore, 100 * G.skill[base.vera].molt * 1.5);
});

test('a inizio scontro e a ogni barra di vita nuova tracce ed effetti spariscono', () => {
  const D = copia(DATI);
  D.nemici.scheletro.barre = 2;
  const { R, s, n } = scontro(2, D);
  Object.assign(n, { pv: 1, traccia: 'acqua', rogo: 5, rogoTurni: 2, corroso: 2 });
  usa(s, 'vera', base.vera, n, R);
  assert.deepEqual([n.barra, n.traccia, n.rogo, n.corroso], [2, '', 0, 0]);
});

test('Vera, Innesco: la traccia di fuoco resta anche dopo una reazione', () => {
  const { s, n } = scontro(), [, innesco] = G.personaggi.vera.skill;
  n.traccia = 'acqua';
  assert.deepEqual(reazioni(usa(s, 'vera', innesco, n)), ['vapore']);
  assert.equal(n.traccia, 'fuoco');
  assert.deepEqual(reazioni(usa(s, 'marina', base.marina, n)), ['vapore']);
});

test('Vera, Miccia corta: solo le sue reazioni fanno più danni', () => {
  const { s, n } = scontro();
  n.traccia = 'fuoco';
  vicino(danni(usa(s, 'marina', base.marina, n), n.id).find(e => e.reazione).valore, 100 * REA.vapore.molt);
});

test('la ulti di Vera colpisce tutti e reagisce con le tracce che trova', () => {
  const { s, vera, n, n2 } = scontro(3), id = R.ultiDi('vera');
  n2.traccia = 'acqua'; vera.energia = DATI.gilda.ulti[id].energia; tocca(s, 'marina');
  const ev = R.lanciaUlti(s, id);
  assert.deepEqual(reazioni(ev), ['vapore']);
  assert.equal(n.traccia, 'fuoco');
  assert.equal(vera.energia, 0);
  assert.equal(s.attore, 'marina', 'il turno resta a chi ce l\'ha');
});

test('chi ha il morale a terra fa anche reazioni più deboli', () => {
  const { s, vera, n } = scontro(1);
  n.traccia = 'acqua'; vera.sconforto = 2; tocca(s, 'vera');
  const debole = R.reazioniPreviste(s, base.vera, [n])[0].colpi[0].danno, colpo = R.dannoPrevisto(s, base.vera, n);
  vera.sconforto = 0;
  assert.ok(colpo < R.dannoPrevisto(s, base.vera, n));
  vicino(debole / R.reazioniPreviste(s, base.vera, [n])[0].colpi[0].danno * 100, colpo / R.dannoPrevisto(s, base.vera, n) * 100);
});

test('Marina, Marea protettiva: scudo a tutti in piedi, senza sommarsi', () => {
  const { s, vera, marina } = scontro(), [, marea] = G.personaggi.marina.skill, quanto = 1000 * G.skill[marea].scuda;
  usa(s, 'marina', marea);
  assert.deepEqual([vera.scudo, marina.scudo], [quanto, quanto]);
  usa(s, 'marina', marea);
  assert.equal(vera.scudo, quanto);
  assert.equal(R.valoriSkill(s, 'marina', marea).scudo, quanto);
});

test('Marina, Richiamo: attira i colpi singoli e ne prende di meno; chi la colpisce si prende una traccia', () => {
  const { s, vera, marina, n } = scontro(1), [, , richiamo] = G.personaggi.marina.skill;
  usa(s, 'marina', richiamo, marina);
  const previsto = R.previsioni(s)[n.id];
  assert.equal(previsto.bersaglio, 'marina');
  nemicoAgisce(s, n);
  assert.equal(vera.pv, 1000);
  assert.equal(marina.pv, 1000 - previsto.danno);
  vicino(previsto.danno, n.attacco * DATI.azioniNemici[DATI.nemici.scheletro.schema[0]].molt * (1 - G.skill[richiamo].riduce));
  assert.equal(n.traccia, 'acqua');
});

test('Marina non consuma le tracce degli altri quando la colpiscono', () => {
  const { s, n } = scontro(1);
  Object.assign(n, { mira: 'marina', traccia: 'fuoco' });
  assert.deepEqual(reazioni(nemicoAgisce(s, n)), []);
  assert.equal(n.traccia, 'fuoco');
});

test('la ulti di Marina colpisce tutti e fa scudo a tutti', () => {
  const { s, vera, marina, n, n3 } = scontro(3), id = R.ultiDi('marina');
  marina.energia = DATI.gilda.ulti[id].energia; tocca(s, 'vera');
  R.lanciaUlti(s, id);
  assert.ok(vera.scudo > 0 && marina.scudo > 0);
  assert.deepEqual([n.traccia, n3.traccia], ['acqua', 'acqua']);
});

test('contro uno scudo la reazione conta insieme al colpo, anche nell\'anteprima', () => {
  const D = copia(DATI);
  D.nemici.scheletro.cupola = 200;
  const { R, s, n } = scontro(1, D), g = s.nemici[0];
  tocca(s, 'vera');
  g.scudo = 200;                              // il colpo da solo fa 100, con il Vapore passa
  assert.notEqual(R.esitoColpo(s, base.vera, g), 'rompe');
  g.traccia = 'acqua';
  assert.equal(R.esitoColpo(s, base.vera, g), 'rompe');
  R.esegui(s, base.vera, n.id);
  assert.equal(n.scudo, 0);
});

test('i buff di questa squadra non escono per John e Jane, e quelli legati a loro non escono qui', () => {
  const visti = new Set(), p = progressi();
  for (let seme = 0; seme < 60; seme++) for (const s of [R.iniziaGilda(p, seme, 'teatro', ['vera', 'marina']), R.iniziaRun(copia(p), seme, false, 'teatro')]) {
    for (const n of s.nemici) n.pv = 1;
    for (const e of s.eroi) Object.assign(e, { pv: 1e6, pvMax: 1e6, attacco: 1e6 });
    while (['avanza', 'azione', 'parata'].includes(s.fase)) {
      if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
      else { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    }
    assert.equal(s.fase, 'buff');
    for (const id of s.offerta) if (s.gilda) { visti.add(id); assert.ok(id in G.buff || G.buffTorre.includes(id), id); } else assert.ok(id in DATI.buff, id);
  }
  assert.ok([...visti].some(id => id in G.buff));
  for (const id of G.buffTorre) assert.ok(DATI.buff[id] && !DATI.buff[id].per, id);
});

test('buff: Catalizzatore, Linfa, Filo scoperto, Crescendo e Cassa armonica', () => {
  const con = (buff, risonanza = 0) => { const x = scontro(1); Object.assign(x.s, { buff: [buff], risonanza }); x.n.traccia = 'acqua'; x.vera.pv = 500; return { ...x, ev: usa(x.s, 'vera', base.vera, x.n) }; };
  const vapore = x => danni(x.ev, x.n.id).find(e => e.reazione).valore, pieno = 100 * REA.vapore.molt;
  vicino(vapore(con('catalizzatore')), pieno * (miccia + G.buff.catalizzatore.bonus));
  vicino(vapore(con('cassaArmonica', RIS.massimo)), pieno * miccia * G.buff.cassaArmonica.molt);
  assert.ok(con('linfa').vera.pv > 500);
  assert.equal(con('conduttore').vera.energia, DATI.generali.energiaPropria.base + G.buff.conduttore.energia);
  const crescendo = con('crescendo', RIS.massimo - 1);
  assert.equal(crescendo.s.risonanza, RIS.massimo);
  assert.equal(crescendo.s.punti, Math.min(R.puntiMassimi(crescendo.s), 3 + G.skill[base.vera].guadagno + G.buff.crescendo.punti));
});

test('buff: Aria carica e Accordo iniziale valgono da ogni inizio scontro', () => {
  const s = R.iniziaGilda(progressi(), 5, 'cripta', ['vera']);
  s.buff = ['ariaCarica', 'accordo']; s.offerta = ['piuPunti']; s.fase = 'buff';
  R.scegliBuff(s, 'piuPunti');
  assert.equal(s.risonanza, G.buff.accordo.livelli);
  assert.ok(s.nemici.every(n => n.traccia));
});

test('testi in inglese e in italiano, senza numeri mancanti', () => {
  const sei = require('./carica').seiGilda(DATI), con = id => (sei.includes(id) ? prima : poi), prima = scontro(3, DATI, sei).s, poi = scontro(3, DATI, Object.keys(G.personaggi).filter(id => !sei.includes(id))).s, s = prima;
  for (const lingua of Object.keys(TESTI)) {
    const T = TESTI[lingua].gilda, controlla = (chiave, valori) => assert.doesNotMatch(traduci(lingua, `gilda.${chiave}`, valori), /undefined|NaN|\{\w+\}/, `${lingua}: ${chiave}`);
    for (const dove of ['personaggi', 'skill', 'passive', 'ulti', 'gear']) assert.deepEqual(Object.keys(T[dove]).sort(), Object.keys(G[dove]).sort(), `${lingua} ${dove}`);
    assert.deepEqual(Object.keys(T.reazioni).sort(), Object.keys(REA).sort());
    for (const [id, d] of Object.entries(G.personaggi)) {
      for (const k of d.skill) controlla(`skill.${k}.testo`, R.valoriSkill(con(id), id, k));
      controlla(`passive.${d.passiva}.testo`, R.valoriPassiva(con(id), id, d.passiva));
      controlla(`ulti.${R.ultiDi(id)}.testo`, R.valoriUlti(con(id), R.ultiDi(id)));
    }
    for (const id of Object.keys(REA)) controlla(`reazioni.${id}.testo`, R.valoriReazione(id));
    controlla('risonanza.testo', RIS);
    assert.deepEqual(Object.keys(T.buff).sort(), Object.keys(G.buff).sort());
    for (const id of Object.keys(G.buff)) for (const potenziato of [false, true]) controlla(`buff.${id}.testo`, R.valoriBuff(s, id, potenziato));
  }
});
