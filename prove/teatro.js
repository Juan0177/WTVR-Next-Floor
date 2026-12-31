// Prove del Teatro: node --test prove/teatro.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
const { tappa } = require('./gear-vecchio');
const R = creaRegole(DATI), G = DATI.generali, C = G.contrattacco, EC = DATI.effettiCritici;
G.critProbabilita = 0;                        // niente caso
const COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'];

function progressi({ nodi = [], gear = {}, compagni = ['chierica', 'pietra', 'gladiatrice'], effetti = {} } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  p.completate.teatro = 0;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  p.vinti.suggeritore = p.vinti.impresario = 0;
  p.reclute = [...compagni];
  for (const id of compagni) p[DATI.personaggi[id].ruolo] = id;
  Object.assign(p.gear, gear);
  return Object.assign(p, { nodi, effetti });
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Con un solo nemico di questo tipo e molta vita
function scontro(tipo = 'schermidore', { pv = 1e6, buff = [], potenziati = [], ...altro } = {}) {
  const s = R.nuovaRun(1, progressi(altro), false, 'teatro'), [n] = s.nemici, eroe = id => s.eroi.find(e => e.id === id);
  Object.assign(n, { tipo, pv, pvMax: pv, attacco: 20, attesa: 1, turni: 0, mira: 'lui', barra: 1, posa: 0 });
  Object.assign(s, { buff, potenziati, punti: 5, nemici: [n] });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0, granito: 0, fuoriTurno: 0, pv: 1000, pvMax: 1000 });
  return { s, n, ...Object.fromEntries(s.eroi.map(e => [e.id, eroe(e.id)])) };
}
const agisci = (s, chi, skill, bersaglio) => { tocca(s, chi); const ev = R.esegui(s, skill, bersaglio ?? s.nemici[0].id); assert.ok(ev, skill); return ev; };
const nemico = (s, n) => { n.attesa = 0; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const lancia = (s, id, bersaglio) => { if (!DATI.ulti[id].di) s.ulti = id; s.energia = DATI.ulti[s.ulti].energia; for (const e of s.eroi) e.energia = 1000; tocca(s, 'lui'); const ev = R.lanciaUlti(s, id, bersaglio); assert.ok(ev, id); return ev; };
const cè = (ev, tipo) => ev.some(e => e.tipo === tipo);
const critici = (s, chi) => { const e = s.eroi.find(x => x.id === chi); e.critico = 1; return e; };

test('il Teatro si apre finendo l\'Osservatorio, dà pezzi unici suoi, i livelli fino al 20 e il gear di livello 6', () => {
  const p = progressi();
  p.completate.osservatorio = 0;
  assert.equal(R.iniziaRun(p, 1, false, 'teatro'), null);
  p.completate.osservatorio = 1;
  const s = R.iniziaRun(p, 1, false, 'teatro');
  assert.ok(s);
  assert.equal(s.eroi.length, 5);
  assert.deepEqual(R.uniciDi('teatro').map(id => DATI.gear[id].per).sort(), [...COMPAGNI, 'lei', 'lui'].sort());
  assert.equal(R.portaGear('osservatorio'), true);
  assert.equal(DATI.regioni.teatro.livelloMassimo, 20);
  for (const [id, g] of Object.entries(DATI.gear)) if (g.iniziale) assert.equal(g.livelli[tappa(DATI, id, 6) - 1].dopo, 'osservatorio', id);
});

test('cerone: toglie vita a inizio turno, poi uno strato se ne va; non passa il massimo', () => {
  const { s, n, lui, chierica } = scontro('truccatrice');   // mira la Sacerdotessa
  lui.cerone = 3;
  lui.attesa = 0;
  s.fase = 'avanza';
  const energia = s.eroi.map(e => e.energia), ev = R.avanza(s);
  assert.equal(lui.pv, 1000 - Math.round(1000 * G.cerone.parte * 3));
  assert.equal(lui.cerone, 2);
  assert.ok(ev.some(e => e.tipo === 'danno' && e.id === 'lui' && e.cerone));
  assert.deepEqual(s.eroi.map(e => e.energia).slice(1), energia.slice(1));
  lui.attesa = 90;
  for (let i = 0; i < 6; i++) { n.turni = 0; nemico(s, n); }
  assert.equal(chierica.cerone, G.cerone.massimo);
});

test('cerone: può far cadere, e chi cade perde il turno', () => {
  const { s, lui } = scontro('comparsa');
  Object.assign(lui, { cerone: 5, pv: 1, attesa: 0 });
  s.fase = 'avanza';
  const ev = R.avanza(s);
  assert.equal(lui.pv, 0);
  assert.ok(cè(ev, 'morte') && s.fase === 'avanza');
});

test('cerone: lo tolgono Cura, Alba e i critici Struccanti', () => {
  const { s, lui, lei } = scontro('comparsa');
  Object.assign(lui, { cerone: 5, pv: 100 });
  agisci(s, 'chierica', 'cura', 'lui');
  assert.equal(lui.cerone, 5 - G.cerone.cura);
  lei.cerone = 4;
  lancia(s, 'alba');
  assert.deepEqual([lui.cerone, lei.cerone], [0, 0]);
  const { s: s2, lui: a, lei: b } = scontro('comparsa', { effetti: { lui: 'struccante' } });
  critici(s2, 'lui');
  a.cerone = 1; Object.assign(b, { cerone: 3, pv: 500 });
  agisci(s2, 'lui', 'fendente');
  assert.deepEqual([a.cerone, b.cerone], [1, 3 - EC.lista.struccante.strati], 'lo toglie a chi ne ha di più');
  assert.equal(b.pv, 500 + Math.round(1000 * EC.lista.struccante.cura));
});

test('scena madre: più strati ha chi viene colpito, più fa male, e poi se ne vanno', () => {
  const { s, n, lui, lei } = scontro('impresario');
  Object.assign(n, { barra: 3, turni: 2, attacco: 100 });
  lui.cerone = 4;
  const { colpi } = R.previsioni(s)[n.id], di = id => colpi.find(c => c.id === id || c.bersaglio === id)?.danno;
  nemico(s, n);
  const a = DATI.azioniNemici.scenaMadre;
  assert.equal(1000 - lui.pv, Math.round(100 * (a.molt + a.perStrato * 4)));
  assert.equal(1000 - lei.pv, Math.round(100 * a.molt));
  assert.deepEqual([lui.cerone, lei.cerone], [0, 0]);
  if (di('lui') !== undefined) assert.equal(di('lui'), 1000 - lui.pv);
});

test('posa: contrattacca chi le fa danno, una volta sola, con la barra', () => {
  for (const [esito, resta] of [['perfetta', 1000], ['blocco', 1000 - Math.round(20 * 1.5 * C.blocco)], ['fallita', 1000 - 20 * 1.5]]) {
    const { s, n, lui } = scontro();
    nemico(s, n);
    assert.equal(n.posa, 1);
    tocca(s, 'lui');
    assert.deepEqual(R.controPrevisto(s, 'fendente', [n]), [{ id: 'lui', danno: 30 }]);
    const { pv } = n, ev = agisci(s, 'lui', 'fendente');
    assert.ok(cè(ev, 'contro'));
    assert.deepEqual([s.fase, n.posa, s.contro.da, s.contro.chi], ['parata', 0, [n.id], ['lui']]);
    assert.ok(n.pv < pv);
    const colpito = n.pv, dopo = R.risolviParata(s, esito);
    assert.ok(cè(dopo, 'esitoContro'));
    assert.deepEqual([lui.pv, n.pv, s.contro, s.parata, s.fase], [resta, colpito, null, null, 'avanza'], esito + ': niente danno al nemico');
    assert.ok(!cè(agisci(s, 'lui', 'fendente'), 'contro'));
  }
});

test('posa: la barra passata lascia in piedi anche chi ha un punto vita, quella mancata no', () => {
  for (const [esito, vivo] of [['blocco', true], ['fallita', false]]) {
    const { s, n, lui } = scontro('impresario');
    Object.assign(n, { posa: 1, attacco: 900 });
    lui.pv = 1;
    agisci(s, 'lui', 'fendente');
    R.risolviParata(s, esito);
    assert.equal(lui.pv > 0, vivo, esito);
  }
});

test('posa: braci, sangue e colpi fuori turno non la fanno scattare; Marchio e cure nemmeno', () => {
  const { s, n, lei } = scontro('impresario', { compagni: ['chierica', 'pietra', 'fuochista'] });
  Object.assign(n, { posa: 1, braci: 3, ferita: 50, turni: 0 });
  nemico(s, n);
  assert.equal(s.contro, null);
  assert.equal(n.ferita, 0);
  n.posa = 1;
  assert.ok(!cè(agisci(s, 'chierica', 'cura', 'lui'), 'contro'));
  assert.equal(n.posa, 1);
  assert.ok(lei);
});

test('posa: con una ulti di John e Jane si difendono in due, con una barra sola', () => {
  const { s, n, lui, lei } = scontro('impresario');
  n.posa = n.marchiato = 1;
  assert.ok(cè(lancia(s, 'fuocoIncrociato', n.id), 'contro'));
  assert.deepEqual(s.contro.chi, ['lui', 'lei']);
  R.risolviParata(s, 'fallita');
  assert.ok(lui.pv < 1000 && lei.pv < 1000);
  assert.deepEqual([s.fase, s.attore], ['azione', 'lui'], 'il turno di John continua');
});

test('posa: finire una barra di vita la rompe, senza contrattacco, e il danno in più va perso', () => {
  const { s, n } = scontro('impresario', { pv: 1 });
  Object.assign(n, { posa: 1, pvMax: 500 });
  const ev = agisci(s, 'lui', 'fendente');
  assert.ok(cè(ev, 'nuovaBarra') && !cè(ev, 'contro'));
  assert.deepEqual([n.barra, n.pv, n.posa], [2, 500, 0]);
});

test('Impresario: ogni barra ha le sue mosse, e all\'ultima cade', () => {
  const { s, n } = scontro('impresario'), { atti } = DATI.nemici.impresario;
  for (const [i, atto] of atti.entries()) {
    assert.equal(n.barra, i + 1);
    const viste = atto.map(() => { n.posa = 0; for (const e of s.eroi) e.pv = 1000; const ev = nemico(s, n); return ev.find(e => e.tipo === 'azioneNemico').azione; });
    assert.deepEqual(viste, atto);
    Object.assign(n, { pv: 1, posa: 0 });
    agisci(s, 'lui', 'fendente');
  }
  assert.equal(n.pv, 0);
});

test('Impresario: non si può ritardare, il Suggeritore sì', () => {
  for (const [tipo, fermo] of [['impresario', true], ['suggeritore', false]]) {
    const { s, n } = scontro(tipo);
    n.attesa = 30;
    tocca(s, 'lei');
    assert.equal(R.spostamentiPrevisti(s, 'frecciaGelida').length, fermo ? 0 : 1, tipo);
    const ev = agisci(s, 'lei', 'frecciaGelida');
    assert.equal(cè(ev, 'ritardo'), !fermo);
    assert.equal(n.attesa === 30, fermo);
  }
});

test('Impresario: i turni anticipati se li prende lui, con Benedizione e con Ora o mai più', () => {
  const { s, n, lui, lei } = scontro('impresario', { nodi: ['primaTu'] });
  Object.assign(n, { attesa: 80, intervallo: undefined });
  tocca(s, 'chierica');
  assert.deepEqual(R.spostamentiPrevisti(s, 'benedizione').map(x => [x.id, x.verso]), [[n.id, -1]]);
  const ev = agisci(s, 'chierica', 'benedizione', 'lui');
  assert.ok(cè(ev, 'turnoRubato') && !cè(ev, 'anticipo'));
  assert.deepEqual([lui.attesa, lui.benedetto > 0], [90, true], 'la benedizione resta');
  assert.ok(n.attesa < 80);
  n.attesa = 80;
  const ulti = lancia(s, 'adesso');
  assert.ok(cè(ulti, 'turnoRubato') && !cè(ulti, 'anticipo'));
  assert.deepEqual([n.attesa, lui.ancora, lei.attesa], [0, 0, 90]);
  const altro = scontro('suggeritore', { nodi: ['primaTu'] });
  assert.ok(cè(agisci(altro.s, 'chierica', 'benedizione', 'lui'), 'anticipo'));
});

test('Impresario: Auto non gli regala turni', () => {
  const { s } = scontro('impresario', { nodi: ['primaTu'] });
  s.ulti = 'adesso'; s.energia = 100; s.punti = 1; s.fase = 'avanza'; s.attore = null;
  assert.notEqual(R.ultiAutomatica(s)?.ulti, 'adesso');
  s.punti = 6;
  tocca(s, 'chierica');
  assert.notEqual(R.sceltaAutomatica(s).skill, 'benedizione');
});

test('critici: Ferita fa danno al turno del nemico, Eco colpisce un altro nemico', () => {
  const { s, n } = scontro('comparsa', { effetti: { lui: 'ferita' } });
  critici(s, 'lui');
  agisci(s, 'lui', 'fendente');
  const danno = 1e6 - n.pv;
  assert.equal(n.ferita, Math.round(danno * EC.lista.ferita.parte));
  const atteso = n.pv - n.ferita;
  nemico(s, n);
  assert.deepEqual([n.pv, n.ferita], [atteso, 0]);

  const due = scontro('comparsa', { effetti: { lui: 'eco' } }), altro = { ...due.n, id: 'altro', pv: 5e5 };
  due.s.nemici.push(altro);
  critici(due.s, 'lui');
  agisci(due.s, 'lui', 'fendente', due.n.id);
  assert.ok(Math.abs((5e5 - altro.pv) - (1e6 - due.n.pv) * EC.lista.eco.parte) <= 1);
});

test('effetti dei critici: si aprono dopo l\'Osservatorio, dal fabbro restano, nel camerino valgono per la run', () => {
  const p = progressi();
  assert.equal(R.effettoDi(p, 'lui'), EC.base);
  assert.ok(R.scegliEffetto(p, 'lui', 'eco') && !R.scegliEffetto(p, 'lui', 'niente'));
  const s = R.nuovaRun(1, p, false, 'teatro');
  assert.equal(s.eroi[0].effetto, 'eco');
  assert.equal(R.cambiaEffetto(s, 'lui', 'ferita'), false, 'in mezzo a uno scontro no');
  Object.assign(s, { fase: 'buff', piano: 3 });
  assert.ok(R.camerinoAperto(s) && R.cambiaEffetto(s, 'lui', 'ferita'));
  assert.deepEqual([s.eroi[0].effetto, p.effetti.lui], ['ferita', 'eco']);
  s.piano = 4;
  assert.equal(R.camerinoAperto(s), false);
  Object.assign(s, { fase: 'riposo', piano: 9 });
  assert.ok(R.camerinoAperto(s));
  p.completate.osservatorio = 0;
  assert.equal(R.effettoDi(p, 'lui'), '');
  assert.equal(R.scegliEffetto(p, 'lui', 'eco'), false);
});

test('buff della zona: crema fredda, faccia di pietra, applauso, chiamata, dalle quinte', () => {
  const a = scontro('comparsa', { buff: ['cremaFredda'] });
  a.lui.cerone = 2;
  assert.equal(R.dannoCerone(a.s, a.lui), Math.round(1000 * G.cerone.parte * 2 * DATI.buff.cremaFredda.molt));
  const b = scontro('truccatrice', { buff: ['facciaGesso'] });
  Object.assign(b.n, { mira: 'pietra' });
  nemico(b.s, b.n);
  assert.equal(b.pietra.cerone, 0);
  const c = scontro('schermidore', { buff: ['applausoPunto', 'chiamata'] });
  c.n.posa = 1;
  agisci(c.s, 'lei', 'freccia');
  const { punti } = c.s;
  R.risolviParata(c.s, 'perfetta');
  assert.equal(c.s.punti, Math.min(R.puntiMassimi(c.s), punti + DATI.buff.applausoPunto.punti));
  const d = scontro('comparsa', { buff: ['quinta'] });
  d.lei.cerone = 3; d.gladiatrice.fuoriTurno = 1; d.n.mira = 'pietra';
  nemico(d.s, d.n);
  assert.equal(d.lei.cerone, 3 - DATI.buff.quinta.strati);
});

test('nodi della zona: dalla balconata, bordi larghi, cova sotto la cenere, ultimo atto', () => {
  const a = scontro('schermidore', { nodi: ['tiroFurtivo'] });
  a.n.posa = 1;
  assert.ok(!cè(agisci(a.s, 'lei', 'frecciaGelida'), 'contro'));
  assert.equal(a.n.posa, 1);
  const barra = nodi => { const { s, n } = scontro('schermidore', { nodi }); n.posa = 1; agisci(s, 'lui', 'fendente'); return s.parata.bordo; };
  assert.ok(Math.abs(barra(['bordiLarghi']) - barra([]) - DATI.nodi.bordiLarghi.largo) < 1e-9);
  const c = scontro('impresario', { nodi: ['braceCova'], pv: 1 });
  Object.assign(c.n, { braci: 5, pvMax: 1e6 });
  agisci(c.s, 'lui', 'fendente');
  assert.equal(c.n.braci, DATI.nodi.braceCova.braci);
  const danno = (nodi, volta) => { const { s, n } = scontro('impresario', { nodi }); n.barra = volta; tocca(s, 'lui'); return R.dannoPrevisto(s, 'fuocoIncrociato', n); };
  assert.equal(danno(['ultimoAtto'], 2), danno([], 2));
  assert.ok(danno(['ultimoAtto'], 3) > danno([], 3));
});

test('la barra dei contrattacchi è più irregolare e ha il giallo più stretto, ma non è più veloce; quella con cui para Elio non cambia', () => {
  const G = DATI.generali, C = G.contrattacco.barra, tra = (v, [da, a]) => v >= da && v <= a;
  assert.ok(C.onda > G.parata.onda && C.onda < 1, 'da 1 in su il segno tornerebbe indietro'); assert.ok(C.ritmo[0] > G.parata.ritmo[0] && C.ritmo[1] > G.parata.ritmo[1] && C.bordo < G.parata.bordo);
  assert.equal(C.velocita, undefined, 'la velocità è quella di Elio');
  assert.ok(C.auto.perfetta < G.parata.auto.perfetta && C.auto.blocco < G.parata.auto.blocco);
  for (const tipo of ['schermidore', 'suggeritore', 'impresario'])
    for (let i = 0; i < 40; i++) {
      const { s, n } = scontro(tipo);
      s.seme = i * 7919 + 1;
      n.posa = 1;
      agisci(s, 'lui', 'fendente');
      assert.ok(s.contro && tra(s.parata.velocita, G.parata.velocita) && tra(s.parata.ritmo, C.ritmo), tipo);
      assert.deepEqual([s.parata.onda, s.parata.bordo, s.parata.centro], [C.onda, C.bordo, G.parata.centro]);
      const { esito, ms } = R.parataAutomatica(s);
      assert.equal(R.esitoParata(s.parata, ms), esito);
    }
});

test('un colpo solo non toglie all\'Impresario più della sua parte di barra, e l\'anteprima lo dice', () => {
  const parte = DATI.nemici.impresario.tettoColpo, pv = 10000, massimo = pv * parte, toglie = (tipo, fai) => {
    const c = scontro(tipo, { pv }); fai(c); return [pv - c.n.pv, c];
  };
  assert.ok(parte > 0 && parte < 1);
  const forte = c => { c.lui.attacco = c.lei.attacco = 1e6; c.n.marchiato = 1; };
  const ulti = c => { forte(c); tocca(c.s, 'lui'); assert.equal(R.dannoPrevisto(c.s, 'fuocoIncrociato', c.n), massimo); lancia(c.s, 'fuocoIncrociato', c.n.id); };
  const [tolto, { n }] = toglie('impresario', ulti);
  assert.equal(tolto, massimo);
  assert.equal(n.barra, 1);
  assert.equal(toglie('impresario', c => { forte(c); agisci(c.s, 'lui', 'fendente'); })[0], massimo);
  assert.equal(toglie('impresario', c => agisci(c.s, 'lui', 'fendente'))[0] < massimo, true);
  const [, altro] = toglie('suggeritore', c => { forte(c); agisci(c.s, 'lui', 'fendente'); });
  assert.equal(altro.n.barra, 2);            // gli altri non hanno limite: la barra cade tutta
});

test('salvataggio: a metà di un contrattacco si rilegge uguale; quelli di prima si aggiornano', () => {
  const { s, n } = scontro('schermidore'), p = progressi({ effetti: { lei: 'eco' } });
  const run = R.nuovaRun(4, p, false, 'teatro'), schermitore = run.nemici[0];
  Object.assign(schermitore, { posa: 1 });
  tocca(run, 'lui');
  run.punti = 3;
  R.esegui(run, 'fendente', schermitore.id);
  assert.ok(s && n && run.contro);
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run));
  assert.deepEqual(letto.run, run);
  assert.equal(letto.progressi.effetti.lei, 'eco');
  const rotto = JSON.parse(R.scriviSalvataggio(p, {}, run));
  rotto.run.contro.da = ['nessuno'];
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotto)).run, null, 'un contrattacco di chi non c\'è non vale');
});

// --- L'Impresario: danno restituito e carte coperte -----------------------
const RENDE = DATI.nemici.impresario.rende, CARTE = DATI.nemici.impresario.carte;
const restituiti = ev => ev.filter(e => e.tipo === 'restituito');
// pv della barra tale che un fendente ne tolga la parte chiesta
const barraPer = (parte, chi = 'lui', skill = 'fendente') => { const { s, n, lui } = scontro('impresario'); lui.attacco = 500; tocca(s, chi); return Math.round(R.dannoPrevisto(s, skill, n) / parte); };

test('Impresario: dalla seconda barra una mossa che toglie più della soglia ne restituisce una parte a chi l\'ha usata', () => {
  assert.equal(RENDE.da, 2);
  const forte = barraPer(RENDE.sopra * 1.5), piano = barraPer(RENDE.sopra * 0.8);
  for (const [barra, pv, torna] of [[1, forte, false], [2, forte, true], [3, forte, true], [2, piano, false], [3, piano, false]]) {
    const { s, n, lui, lei } = scontro('impresario', { pv });
    n.barra = barra;
    lui.attacco = 500;
    tocca(s, 'lui');
    const previsto = R.ritornoPrevisto(s, 'fendente', [n]), ev = agisci(s, 'lui', 'fendente'), dice = `barra ${barra}, pv ${pv}`;
    assert.equal(cè(ev, 'restituito'), torna, dice);
    assert.deepEqual(previsto, torna ? [{ id: 'lui', danno: 1000 - lui.pv }] : [], dice);
    assert.equal(1000 - lui.pv, torna ? Math.round((pv - n.pv) * RENDE.parte) : 0, dice);
    assert.equal(lei.pv, 1000);
    if (torna) assert.deepEqual(restituiti(ev)[0], { tipo: 'restituito', id: n.id, chi: ['lui'] });
  }
  const { s, n, lui } = scontro('suggeritore', { pv: forte });   // gli altri non restituiscono niente
  n.barra = 2;
  assert.ok(!cè(agisci(s, 'lui', 'fendente'), 'restituito') && lui.pv === 1000);
});

test('Impresario: proprio alla soglia non torna niente', () => {
  const { s, n, lui } = scontro('impresario');
  tocca(s, 'lui');
  const danno = R.dannoPrevisto(s, 'fendente', n), pv = danno / RENDE.sopra;
  Object.assign(n, { pv, pvMax: pv, barra: 2 });
  assert.ok(!cè(agisci(s, 'lui', 'fendente'), 'restituito') && lui.pv === 1000);
});

test('Impresario: quello che torna da Fuoco incrociato è diviso tra John e Jane', () => {
  const pv = 10000, { s, n, lui, lei, chierica } = scontro('impresario', { pv });
  Object.assign(n, { barra: 2, marchiato: 1 });
  lui.attacco = lei.attacco = 1e6;
  tocca(s, 'lui');
  const previsto = R.ritornoPrevisto(s, 'fuocoIncrociato', [n]), ev = lancia(s, 'fuocoIncrociato', n.id), tolto = pv - n.pv, meta = Math.round(tolto * RENDE.parte / 2);
  assert.equal(tolto, pv * DATI.nemici.impresario.tettoColpo);
  assert.deepEqual([lui.pv, lei.pv, chierica.pv], [1000 - meta, 1000 - meta, 1000]);
  assert.deepEqual(restituiti(ev)[0].chi, ['lui', 'lei']);
  assert.deepEqual(previsto, [{ id: 'lui', danno: meta }, { id: 'lei', danno: meta }]);
});

test('Impresario: il danno restituito non fa mai cadere, passa prima dallo scudo, e se cade non torna', () => {
  for (const [pv, scudo] of [[1, 0], [3, 0], [1, 5], [2, 1000]]) {
    const { s, n, lui } = scontro('impresario', { pv: 1e6 });
    n.barra = 2;
    Object.assign(lui, { pv, scudo, attacco: 1e6 });
    tocca(s, 'lui');
    const previsto = R.ritornoPrevisto(s, 'fendente', [n]), ev = agisci(s, 'lui', 'fendente');
    assert.ok(lui.pv >= 1 && !cè(ev, 'morte'), `${pv} e ${scudo}`);
    assert.equal(previsto[0]?.danno ?? 0, pv + scudo - lui.pv - lui.scudo);
  }
  const { s, n, lui } = scontro('impresario', { pv: barraPer(RENDE.sopra * 1.5) });
  lui.attacco = 500;
  Object.assign(n, { barra: 3, pv: 1 });
  const ev = agisci(s, 'lui', 'fendente');
  assert.equal(n.pv, 0);
  assert.ok(!cè(ev, 'restituito') && lui.pv === 1000);
});

// Un colpo porta l'Impresario alla terza barra, e poi è il turno di "chi"
const alleCarte = altro => { const c = scontro('impresario', altro); Object.assign(c.n, { barra: CARTE.da - 1, pv: 1 }); return { ...c, ev: agisci(c.s, 'lui', 'fendente') }; };
const turnoDi = (s, chi) => { for (const e of s.eroi) e.attesa = e.id === chi ? 0 : 90; for (const n of s.nemici) n.attesa = 50; s.fase = 'avanza'; s.attore = null; const ev = R.avanza(s); assert.ok(s.fase === 'azione' && s.attore === chi, chi); return ev; };
const doveSta = (s, skill) => s.carte.mazzo.ordine.indexOf(skill);

test('carte coperte: cominciano con la terza barra, e chi segue gli scambi sa dove sono finite', () => {
  const prima = scontro('impresario');
  Object.assign(prima.n, { barra: 1, pv: 1 });
  assert.ok(!cè(agisci(prima.s, 'lui', 'fendente'), 'carte') && !('carte' in prima.s));
  const { s, n, ev } = alleCarte();
  assert.equal(n.barra, CARTE.da);
  const { nascosti } = s.carte;
  assert.deepEqual([nascosti.length, new Set(nascosti).size, nascosti.every(id => R.vivi(s.eroi).some(e => e.id === id))], [CARTE.nascosti, CARTE.nascosti, true]);
  assert.deepEqual(s.eroi.filter(e => R.vitaNascosta(s, e.id)).length, CARTE.nascosti);
  assert.deepEqual(ev.find(e => e.tipo === 'carte'), { tipo: 'carte', id: n.id, turni: CARTE.turni, nascosti });
  assert.deepEqual(s.carte, { turni: CARTE.turni, scambi: CARTE.scambi, nascosti, mazzo: null }, 'il turno che le ha fatte girare non conta');
  assert.equal(R.coperte(s), false);
  for (const [i, chi] of ['lei', 'chierica', 'lui'].entries()) {
    assert.equal(s.carte.turni, CARTE.turni - i);
    assert.ok(cè(turnoDi(s, chi), 'mescola') && R.coperte(s));
    const { prima, scambi, ordine } = s.carte.mazzo, mie = [...prima];
    assert.deepEqual(prima, DATI.personaggi[chi].skill);
    assert.equal(scambi.length, CARTE.scambi);
    for (const [a, b] of scambi) { assert.notEqual(a, b); [mie[a], mie[b]] = [mie[b], mie[a]]; }
    assert.deepEqual(mie, ordine);
    s.punti = 5;
    const base = prima.find(id => !R.blocco({ ...s, carte: null }, id) && DATI.skill[id].bersaglio !== 'alleato');
    assert.ok(R.giraCarta(s, doveSta(s, base))[0].buona);
    const fatto = R.esegui(s, base, n.id);
    assert.ok(fatto);
    assert.equal(cè(fatto, 'carteFinite'), i === CARTE.turni - 1);
  }
  assert.ok(!('carte' in s));
  turnoDi(s, 'lei');
  assert.ok(!R.coperte(s) && !('carte' in s), 'dopo si gioca come sempre');
});

test('carte coperte: si usa solo quella girata; se costa troppo resta scoperta e se ne gira un\'altra', () => {
  const { s, n } = alleCarte();
  turnoDi(s, 'lui');
  const { skill } = DATI.personaggi.lui, cara = skill.find(id => DATI.skill[id].costo > 0);
  s.punti = 0;
  for (const id of skill) { assert.equal(R.esegui(s, id, n.id), null, id); assert.ok(R.blocco(s, id), id); }
  assert.equal(R.blocco(s, 'fendente'), 'coperta');
  assert.equal(R.giraCarta(s, -1), null);
  assert.equal(R.giraCarta(s, skill.length), null);
  const posto = doveSta(s, cara);
  assert.deepEqual(R.giraCarta(s, posto), [{ tipo: 'carta', posto, skill: cara, buona: false }]);
  assert.ok(R.coperte(s));
  assert.equal(R.giraCarta(s, posto), null, 'quella è già scoperta');
  assert.equal(R.esegui(s, cara, n.id), null);
  const buona = doveSta(s, 'fendente');
  assert.deepEqual(R.giraCarta(s, buona), [{ tipo: 'carta', posto: buona, skill: 'fendente', buona: true }]);
  assert.equal(R.coperte(s), false);
  assert.deepEqual(s.carte.mazzo.aperte, [posto, buona]);
  assert.equal(R.giraCarta(s, [0, 1, 2, 3].find(i => ![posto, buona].includes(i))), null, 'una sola carta buona');
  s.punti = 5;
  for (const id of skill) if (id !== 'fendente') assert.equal(R.esegui(s, id, n.id), null, id);
  assert.ok(R.esegui(s, 'fendente', n.id));
});

test('carte coperte: l\'ulti si può usare lo stesso, e il turno perso per un contrattacco conta', () => {
  const { s, n, lui } = alleCarte();
  turnoDi(s, 'lui');
  const mazzo = structuredClone(s.carte.mazzo);
  n.marchiato = 1;
  lancia(s, 'fuocoIncrociato', n.id);
  assert.ok(R.coperte(s));
  assert.deepEqual(s.carte.mazzo, mazzo);
  assert.equal(s.carte.turni, CARTE.turni);
  Object.assign(n, { posa: 1, marchiato: 1, attacco: 1e6 });
  lancia(s, 'fuocoIncrociato', n.id);
  assert.ok(s.fase === 'parata' && s.contro);
  Object.assign(lui, { pv: 1, scudo: 0 });
  R.risolviParata(s, 'fallita');
  assert.equal(lui.pv, 0);
  assert.deepEqual([s.fase, s.carte.turni, s.carte.mazzo], ['avanza', CARTE.turni - 1, null]);
});

test('carte coperte: spariscono quando lo scontro finisce, vinto o perso', () => {
  const { s, n } = alleCarte();
  turnoDi(s, 'lui');
  R.giraCarta(s, doveSta(s, 'fendente'));
  n.pv = 1;
  assert.ok(cè(R.esegui(s, 'fendente', n.id), 'scontroVinto') && !('carte' in s));
  const c = alleCarte();
  for (const e of c.s.eroi) Object.assign(e, { pv: e.id === 'lui' ? 1 : 0, scudo: 0, cerone: e.id === 'lui' ? 3 : 0, attesa: 0 });
  c.s.fase = 'avanza';
  R.avanza(c.s);
  assert.ok(c.s.fase === 'sconfitta' && !('carte' in c.s));
});

// La stessa run al piano del capo, con le carte appena mescolate
function runAlleCarte(p) {
  const run = R.nuovaRun(4, p, false, 'teatro');
  run.piano = 9;
  run.fase = 'riposo';
  R.riposa(run, 'cura');
  for (let k = 0; k < 20 && run.fase !== 'avanza'; k++) if (run.fase === 'buff') R.scegliBuff(run, run.offerta[0]); else if (run.fase === 'percorso') R.scegliStrada(run, 0); else break;
  const n = run.nemici.find(x => x.tipo === 'impresario');
  assert.ok(n, `${run.piano} ${run.fase}`);
  Object.assign(n, { barra: CARTE.da - 1, pv: 1 });
  run.punti = 3;
  agisci(run, 'lui', 'fendente', n.id);
  turnoDi(run, 'lui');
  return run;
}

test('carte coperte: a metà si salvano e si rileggono uguali; quelle inventate non valgono', () => {
  const p = progressi(), run = runAlleCarte(p), uguale = quando => assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run)).run, run, quando);
  uguale('coperte');
  run.punti = 0;
  R.giraCarta(run, run.carte.mazzo.ordine.findIndex(id => DATI.skill[id].costo > 0));
  uguale('con una troppo cara scoperta');
  const testo = R.scriviSalvataggio(p, {}, run);
  for (const [nome, rovina] of Object.entries({
    'vita nascosta a chi non c\'è': c => { c.nascosti = ['drago']; }, 'la stessa due volte': c => { c.nascosti = ['lui', 'lui']; },
    'senza turni': c => { c.turni = 0; }, 'turni a metà': c => { c.turni = 1.5; }, 'troppi scambi': c => { c.scambi = 1e9; },
    'una mossa di un altro': c => { c.mazzo.ordine[0] = 'cura'; }, 'due uguali': c => { c.mazzo.ordine[0] = c.mazzo.ordine[1]; }, 'una in meno': c => { c.mazzo.ordine.pop(); },
    'un posto che non c\'è': c => { c.mazzo.aperte = [9]; }, 'uno scambio fuori': c => { c.mazzo.scambi[0] = [0, 9]; }, 'scelta senza girarla': c => { c.mazzo.scelta = 'fendente'; }, 'mazzo rotto': c => { c.mazzo = 3; },
  })) {
    const x = JSON.parse(testo);
    rovina(x.run.carte);
    assert.equal(R.leggiSalvataggio(JSON.stringify(x)).run, null, nome);
  }
  for (const carte of [null, 3, 'x', []]) { const x = JSON.parse(testo); x.run.carte = carte; assert.equal(R.leggiSalvataggio(JSON.stringify(x)).run, null, JSON.stringify(carte)); }
  { const x = JSON.parse(testo); delete x.run.carte.nascosti; const letta = R.leggiSalvataggio(JSON.stringify(x)).run; assert.ok(letta && !letta.eroi.some(e => R.vitaNascosta(letta, e.id)), 'salvata quando spariva a tutti'); }
  R.giraCarta(run, doveSta(run, 'fendente'));
  uguale('con la carta scelta');
  R.esegui(run, 'fendente', run.nemici[0].id);
  uguale('tra un turno e l\'altro');
});

test('carte coperte: Auto le gira e finisce sempre, anche con semi strani', () => {
  let viste = 0;
  for (const seme of [0, -1, 1, 2 ** 31 - 1, -(2 ** 31), 2 ** 32, 1.5, ...Array.from({ length: 60 }, (_, i) => i * 7919 + 3)]) {
    const { s, n } = scontro('impresario', { pv: 3000 });
    s.seme = seme | 0;
    Object.assign(n, { barra: 2, pv: 200, attacco: 100 });
    s.fase = 'avanza';
    let k = 0, giri = 0;
    for (; k < 3000 && ['avanza', 'azione', 'parata'].includes(s.fase); k++) {
      if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
      const u = R.ultiAutomatica(s);
      if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
      if (s.fase === 'avanza') { R.avanza(s); giri = 0; continue; }
      if (R.coperte(s)) { viste++; assert.ok(++giri <= 4 && R.giraCarta(s, R.cartaAutomatica(s, k % 2)), `seme ${seme}`); continue; }
      const m = R.sceltaAutomatica(s);
      assert.ok(R.esegui(s, m.skill, m.bersaglio), `seme ${seme}: ${m.skill}`);
      if (s.carte) assert.ok(s.carte.turni >= 1 && s.carte.turni <= CARTE.turni);
    }
    assert.ok(k < 3000, `seme ${seme}`);
    if (['buff', 'sconfitta', 'vittoria'].includes(s.fase)) assert.ok(!('carte' in s));
  }
  assert.ok(viste > 100, String(viste));
});

test('partite intere: nessun conto fuori posto, e il contrattacco scatta spesso', () => {
  // Quanti contrattacchi si vedono dipende da quanto si va avanti: si contano senza il rinforzo della torre. Le ultime partite sono con quello vero, e lì contano solo i conti
  const { DATI: lisci } = require('./carica')({ torre: false }); lisci.generali.critProbabilita = 0;
  const vere = R, lisce = creaRegole(lisci);
  let contro = 0;
  for (let i = 0; i < 120; i++) {             // nei gruppi con i ruoli gli Schermidori sono meno: servono più partite per vedere altrettanti contrattacchi
    const R = i < 90 ? lisce : vere, p = progressi({ compagni: COMPAGNI.filter((_, k) => k !== i % 5 && k !== (i + 2) % 5), effetti: { lui: 'eco', lei: 'struccante' }, gear: Object.fromEntries(Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale).map(id => [id, tappa(DATI, id, 6)])) });
    for (const id of Object.keys(p.livelli)) p.livelli[id] = 20;
    const s = R.iniziaRun(p, i + 1, false, 'teatro');
    for (let k = 0; k < 6000 && !['sconfitta', 'vittoria'].includes(s.fase); k++) {
      if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      else if (s.fase === 'parata') { contro += R === lisce && !!s.contro; R.risolviParata(s, R.parataAutomatica(s).esito); }
      else {
        const u = R.ultiAutomatica(s);
        if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
        if (s.fase === 'avanza') R.avanza(s);
        else if (R.coperte(s)) assert.ok(R.giraCarta(s, R.cartaAutomatica(s)));
        else { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio)); }
      }
      if (k % 40 === 0) JSON.stringify(R.previsioni(s));
      for (const u of [...s.eroi, ...s.nemici]) assert.ok(u.pv >= 0 && u.pv <= u.pvMax && Number.isInteger(u.pv), u.id);
      for (const e of s.eroi) assert.ok(e.cerone >= 0 && e.cerone <= G.cerone.massimo);
    }
    assert.ok(['sconfitta', 'vittoria'].includes(s.fase));
  }
  assert.ok(contro > 40, String(contro));
});

test('nemici, azioni, buff, nodi, effetti, pezzi unici e regione hanno i testi in tutte e due le lingue', () => {
  const tipi = new Set(DATI.regioni.teatro.piani.flatMap(x => (x.gruppi || []).flatMap(g => g.nemici)));
  assert.equal(tipi.size, 10);
  for (const lingua of ['en', 'it']) {
    const T = TESTI[lingua];
    for (const id of tipi) {
      assert.ok(T.nemici[id].nome && T.nemici[id].breve, id);
      for (const a of [...DATI.nemici[id].schema, ...(DATI.nemici[id].atti || []).flat()]) assert.ok(T.azioniNemici[a], a);
    }
    for (const gruppo of ['buff', 'nodi']) for (const id of Object.keys(DATI[gruppo]).filter(id => DATI[gruppo][id].regione === 'teatro')) assert.ok(T[gruppo][id].testo, id);
    for (const id of Object.keys(EC.lista)) assert.ok(T.effettiCritici[id].testo, id);
    for (const id of R.uniciDi('teatro')) assert.ok(T.gear[id], id);
    assert.ok(T.regioni.teatro.testo && T.stati.cerone && T.stati.posa && T.stati.ferita && T.stati.dirige && T.effettiGear.moltConto);
  }
});

// --- Le carte coperte nella versione grafica ---
const { Partita } = require('./schermata');
const p0 = () => ({ squadra: Partita.prototype.squadraNuova.call({ progressi: R.nuoviProgressi() }) });
function alTavolo() {
  const { s } = alleCarte(), detto = [];
  turnoDi(s, 'lui'); s.punti = 0;
  const p = Object.assign(Object.create(Partita.prototype), { stato: s, lingua: 'it', squadra: p0().squadra, vistoMazzo: s.carte.mazzo, anteprima: null, pannello: { disegna() {} },
    incassa: ev => ev, dico(f) { detto.push(f()); }, nome: id => id, nomeMossa: id => id, toccaSkill(id) { this.scelta = id; } });
  Object.defineProperty(p, 'mioTurno', { value: true });
  return { s, p, detto };
}
test('carte coperte nella grafica: si tocca il posto e non la mossa, e passarci sopra non dice che carta è', () => {
  const cara = DATI.personaggi.lui.skill.find(id => DATI.skill[id].costo > 0), { s, p, detto } = alTavolo();
  const posto = doveSta(s, cara), giusto = doveSta(s, 'fendente');
  p.guardaSkill(cara); assert.equal(p.anteprima, null);
  assert.deepEqual(DATI.personaggi.lui.skill.map((_, i) => p.copertaIn(i)), DATI.personaggi.lui.skill.map(() => true));
  p.toccaPosto(posto, cara);
  assert.deepEqual([p.scelta, p.copertaIn(posto), p.copertaIn(giusto)], [undefined, false, true]);
  assert.match(detto.at(-1), new RegExp(cara));
  p.toccaPosto(posto, cara); assert.equal(p.scelta, undefined, 'già scoperta: non succede niente');
  p.toccaPosto(giusto, 'fendente');
  assert.equal(p.scelta, 'fendente');
  p.guardaSkill('fendente'); assert.equal(p.anteprima, 'fendente');
  p.vistoMazzo = null; assert.equal(p.copertaIn(posto), false, 'prima che si girino si vedono');
});
test('carte coperte: la vita nascosta tocca a due a caso, non sempre agli stessi', () => {
  const coppie = new Set();
  for (let seme = 0; seme < 60; seme++) { const c = scontro('impresario'); c.s.seme = seme * 7919 + 1; Object.assign(c.n, { barra: CARTE.da - 1, pv: 1 }); agisci(c.s, 'lui', 'fendente'); coppie.add([...c.s.carte.nascosti].sort().join()); }
  assert.ok(coppie.size > 1);
});
