// Prove del Teatro: node --test prove/teatro.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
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
const lancia = (s, id, bersaglio) => { if (!DATI.ulti[id].di) s.ulti = id; s.energia = 1000; for (const e of s.eroi) e.energia = 1000; tocca(s, 'lui'); const ev = R.lanciaUlti(s, id, bersaglio); assert.ok(ev, id); return ev; };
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
  for (const [id, g] of Object.entries(DATI.gear)) if (g.iniziale) assert.equal(g.livelli[5].dopo, 'osservatorio', id);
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

test('la barra dei contrattacchi è più veloce e ha il giallo più stretto; quella con cui para Elio non cambia', () => {
  const G = DATI.generali, C = G.contrattacco.barra, tra = (v, [da, a]) => v >= da && v <= a;
  assert.ok(C.velocita[0] >= G.parata.velocita[1] && C.velocita[1] > C.velocita[0] && C.bordo < G.parata.bordo);
  assert.ok(C.auto.perfetta < G.parata.auto.perfetta && C.auto.blocco < G.parata.auto.blocco);
  for (const tipo of ['schermidore', 'suggeritore', 'impresario'])
    for (let i = 0; i < 40; i++) {
      const { s, n } = scontro(tipo);
      s.seme = i * 7919 + 1;
      n.posa = 1;
      agisci(s, 'lui', 'fendente');
      assert.ok(s.contro && tra(s.parata.velocita, C.velocita), tipo);
      assert.deepEqual([s.parata.bordo, s.parata.centro], [C.bordo, G.parata.centro]);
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

test('partite intere: nessun conto fuori posto, e il contrattacco scatta spesso', () => {
  let contro = 0;
  for (let i = 0; i < 50; i++) {
    const p = progressi({ compagni: COMPAGNI.filter((_, k) => k !== i % 5 && k !== (i + 2) % 5), effetti: { lui: 'eco', lei: 'struccante' }, gear: Object.fromEntries(Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale).map(id => [id, 6])) });
    for (const id of Object.keys(p.livelli)) p.livelli[id] = 20;
    const s = R.iniziaRun(p, i + 1, false, 'teatro');
    for (let k = 0; k < 6000 && !['sconfitta', 'vittoria'].includes(s.fase); k++) {
      if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      else if (s.fase === 'parata') { contro += !!s.contro; R.risolviParata(s, R.parataAutomatica(s).esito); }
      else {
        const u = R.ultiAutomatica(s);
        if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
        if (s.fase === 'avanza') R.avanza(s);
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
  assert.equal(tipi.size, 7);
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
