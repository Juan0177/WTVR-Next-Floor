// Prove del Tribunale: node --test prove/tribunale.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
const { primaDeiLivelli, tappa } = require('./gear-vecchio');
const R = creaRegole(DATI), L = DATI.generali.leggi;
DATI.generali.critProbabilita = 0;            // niente caso
const COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'], copia = o => JSON.parse(JSON.stringify(o));

function progressi({ nodi = [], compagni = ['chierica', 'pietra', 'gladiatrice'], finito = false } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  if (!finito) p.completate.tribunale = p.vinti.avvocato = p.vinti.giudice = 0;
  p.reclute = [...compagni];
  for (const id of compagni) p[DATI.personaggi[id].ruolo] = id;
  return Object.assign(p, { nodi });
}
// Uno scontro con questi nemici, tanta vita e queste leggi in vigore
function scontro(leggi = [], { tipi = ['giurato', 'giurato'], buff = [], ...altro } = {}) {
  const s = R.nuovaRun(1, progressi(altro), false, 'tribunale'), base = s.nemici[0];
  s.nemici = tipi.map((tipo, i) => ({ ...copia(base), id: 'n' + (i + 1), tipo, pv: 1e6, pvMax: 1e6, attacco: 100, attesa: 50, turni: 0, mira: 'lui', barra: 1 }));
  Object.assign(s, { buff, punti: 5 });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0, granito: 0, fuoriTurno: 0, pv: 1000, pvMax: 1000, energia: 50 });
  Object.assign(s.leggi, { attive: leggi, prossime: [], ultimi: [], conta: {}, serie: 0, infranta: false });
  return { s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
const agisci = (s, chi, skill, bersaglio = 'n1') => { tocca(s, chi); const ev = R.esegui(s, skill, bersaglio); assert.ok(ev, skill); return ev; };
const lancia = (s, id, bersaglio = 'n1') => { if (!DATI.ulti[id].di) s.ulti = id; s.energia = 100; for (const e of s.eroi) e.energia = e.energiaMassima; tocca(s, 'lui'); const ev = R.lanciaUlti(s, id, bersaglio); assert.ok(ev, id); return ev; };
const nemico = (s, n) => { n.attesa = 0; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const cè = (ev, tipo) => ev.some(e => e.tipo === tipo);
// Porta lo scontro all'inizio del prossimo round
function prossimoRound(s) {
  const prima = R.round(s), eventi = [];
  for (let i = 0; i < 40 && R.round(s) === prima; i++) {
    if (s.fase === 'azione') { eventi.push(...R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id)); continue; }
    if (s.fase === 'parata') { eventi.push(...R.risolviParata(s, 'perfetta')); continue; }
    eventi.push(...R.avanza(s));
  }
  assert.ok(R.round(s) > prima);
  return eventi;
}

test('si apre finendo il Teatro: livelli fino al 25, gear di livello 7, un pezzo unico a testa', () => {
  const p = progressi();
  p.completate.teatro = 0;
  assert.equal(R.iniziaRun(p, 1, false, 'tribunale'), null);
  p.completate.teatro = 1;
  assert.equal(R.iniziaRun(p, 1, false, 'tribunale').eroi.length, 5);
  for (const [id, g] of Object.entries(DATI.gear)) if (g.iniziale) assert.equal(g.livelli[tappa(DATI, id, 7) - 1].dopo, 'teatro', id);
  assert.deepEqual(R.uniciDi('tribunale').map(id => DATI.gear[id].per).sort(), [...COMPAGNI, 'lei', 'lui'].sort());
});

test('ogni legge vieta il suo tipo di mossa, e solo quello', () => {
  const casi = { ozio: ['fendente'], austerita: ['affondo', 'spazzata'], silenzio: ['fuocoIncrociato'], omerta: [] };
  for (const [legge, vietate] of Object.entries(casi)) {
    const { s } = scontro([legge]);
    tocca(s, 'lui');
    for (const id of ['fendente', 'affondo', 'spazzata', 'fuocoIncrociato']) assert.deepEqual(R.infrante(s, id, s.nemici[0]), vietate.includes(id) ? [legge] : [], `${legge}, ${id}`);
  }
  const { s, lui } = scontro(['omerta']);
  tocca(s, 'chierica');
  assert.deepEqual([R.infrante(s, 'cura', lui), R.infrante(s, DATI.personaggi.chierica.skill[0], s.nemici[0])], [['omerta'], []]);
  const { s: t } = scontro(['puntualita']);
  tocca(t, 'lei');
  assert.deepEqual([R.vietata(t, 'frecciaGelida'), R.vietata(t, 'freccia')], [['puntualita'], []]);
});

test('Parità: vietato solo chi è stato appena colpito, e mai con un nemico solo', () => {
  const { s } = scontro(['parita']);
  agisci(s, 'lui', 'fendente', 'n1');
  tocca(s, 'lei');
  assert.deepEqual([R.infrante(s, 'freccia', s.nemici[0]), R.infrante(s, 'freccia', s.nemici[1]), R.vietata(s, 'freccia')], [['parita'], [], []]);
  agisci(s, 'lei', 'freccia', 'n2');
  tocca(s, 'lui');
  assert.deepEqual(R.infrante(s, 'fendente', s.nemici[0]), []);
  s.nemici[0].pv = 0;
  assert.deepEqual(R.infrante(s, 'fendente', s.nemici[1]), []);
});

test('chi infrange una legge perde vita ed energia e prende un reato, come previsto, ma non cade mai', () => {
  const { s, lui } = scontro(['austerita']);
  tocca(s, 'lui');
  assert.deepEqual(R.condannaPrevista(s, [lui]), [{ id: 'lui', danno: 400 }]);
  s.energia = 40;
  const ev = agisci(s, 'lui', 'affondo');
  assert.deepEqual([lui.pv, lui.reati, s.leggi.infranta], [600, 1, true]);
  assert.ok(ev.some(e => e.tipo === 'condanna' && e.chi.join() === 'lui' && e.leggi.join() === 'austerita') && ev.some(e => e.tipo === 'danno' && e.condanna && e.valore === 400));
  lui.pv = 100;
  agisci(s, 'lui', 'affondo');
  assert.deepEqual([lui.pv, lui.reati], [1, 2]);
  s.punti = 6;
  for (let i = 0; i < 3; i++) agisci(s, 'lui', 'affondo');
  assert.equal(lui.reati, L.reati, 'i reati hanno un massimo');
});

test('una ulti di John e Jane la pagano tutti e due, e una mossa che chiude lo scontro nessuno', () => {
  const { s, lui, lei } = scontro(['silenzio']);
  s.nemici[0].marchiato = 2;
  lancia(s, 'fuocoIncrociato');
  assert.deepEqual([lui.reati, lei.reati, lui.pv, lei.pv], [1, 1, 600, 600]);
  const { s: t, lui: solo } = scontro(['austerita'], { tipi: ['giurato'] });
  t.nemici[0].pv = 1;
  agisci(t, 'lui', 'affondo');
  assert.equal(solo.reati, 0);
});

test('mai senza scelta: se tutto è vietato l\'attacco base si può fare', () => {
  const { s, lui } = scontro(['ozio', 'austerita']);
  tocca(s, 'lui');
  assert.deepEqual([R.vietata(s, 'fendente'), R.vietata(s, 'affondo')], [[], ['austerita']]);
  agisci(s, 'lui', 'fendente');
  assert.equal(lui.reati, 0);
});

test('tre round puliti di fila: tutti assolti, e il prossimo attacco vale il doppio una volta sola', () => {
  const { s, n, lui } = scontro(['silenzio']);
  s.leggi.serie = L.serie - 1; s.leggi.prossime = ['silenzio'];
  const ev = prossimoRound(s);
  assert.ok(cè(ev, 'assoluzione') && s.leggi.serie === 0);
  const quanto = () => { const pv = n.pv; agisci(s, 'lui', 'fendente'); return pv - n.pv; };
  for (const e of s.eroi) e.assolto = 1;
  s.leggi.attive = [];
  tocca(s, 'lui');
  const previsto = R.dannoPrevisto(s, 'fendente', n), primo = quanto(), secondo = quanto();
  assert.equal(primo, previsto);
  assert.ok(Math.abs(primo - secondo * (1 + L.assolto)) <= 2);
  assert.equal(lui.assolto, 0);
});

test('un round in cui si infrange una legge azzera i round puliti', () => {
  const { s } = scontro(['austerita']);
  s.leggi.serie = 2; s.leggi.prossime = ['silenzio'];
  agisci(s, 'lui', 'affondo');
  const ev = prossimoRound(s);
  assert.ok(!cè(ev, 'assoluzione'));
  assert.equal(s.leggi.serie, 0);
  assert.ok(ev.some(e => e.tipo === 'legge' && e.attive.join() === 'silenzio'), 'entra in vigore quella annunciata');
});

test('Scrivano: la prossima legge vale subito', () => {
  const { s, n } = scontro(['ozio'], { tipi: ['scrivano', 'giurato'] });
  s.leggi.prossime = ['omerta'];
  n.turni = 1;
  assert.equal(R.previsioni(s).n1.tipo, 'riscrive');
  assert.ok(cè(nemico(s, n), 'legge'));
  assert.deepEqual(s.leggi.attive, ['omerta']);
});

test('accuse e reati: il Testimone ne dà uno, l\'Usciere e il Boia vanno su chi ne ha di più e li fanno pagare', () => {
  const { s, n, lui } = scontro([], { tipi: ['testimone', 'giurato'] });
  nemico(s, n);
  assert.equal(lui.reati, 1);
  const danno = reati => {
    const { s: t, n: b, lei } = scontro([], { tipi: ['boia'] });
    lei.reati = reati; lei.pvMax = 1e5; lei.pv = 9e4;   // a parità di reati va sul più ferito
    Object.assign(b, { turni: 1, inCarica: true, mira: 'lei' });
    const previsto = R.previsioni(t).n1;
    nemico(t, b);
    assert.equal(9e4 - lei.pv, previsto.danno);
    assert.equal(lei.reati, 0, 'pagati');
    return previsto.danno;
  };
  const { molt, perReato } = DATI.azioniNemici.mannaia, [zero, due] = [0, 2].map(danno);
  assert.ok(Math.abs(due / zero - (molt + 2 * perReato) / molt) < 0.02);
});

test('Avvocato: il primo round è libero, poi vieta il tipo di mossa più usato, mai due volte lo stesso', () => {
  const { s } = scontro([], { tipi: ['avvocato'] });
  s.leggi.conta = { ozio: 3, austerita: 1 };
  assert.deepEqual(R.leggiProssime(s), ['ozio']);
  s.leggi.attive = ['ozio'];
  assert.deepEqual(R.leggiProssime(s), ['austerita']);
  const p = progressi(), run = R.nuovaRun(3, p, false, 'tribunale');
  assert.ok(run.leggi.attive.length === 1 && run.leggi.prossime.length === 1, 'negli altri piani si vede già anche la prossima');
});

test('Giudice: una legge in più a ogni barra di vita', () => {
  DATI.nemici.giudice.leggi.forEach((insiemi, i) => { for (const x of insiemi) assert.equal(new Set(x).size, i + 1, x.join()); });
  const { s, n } = scontro([], { tipi: ['giudice'] });
  Object.assign(n, { pv: 1, pvMax: 1e6 });
  const ev = agisci(s, 'lui', 'fendente');
  assert.equal(n.barra, 2);
  assert.equal(ev.find(e => e.tipo === 'annuncioLegge').prossime.length, 2);
});

test('Auto non infrange una legge quando ha una mossa permessa', () => {
  for (const legge of Object.keys(L.elenco)) for (const chi of ['lui', 'lei', 'chierica', 'pietra', 'gladiatrice']) {
    const { s } = scontro([legge]);
    s.leggi.ultimi = ['n1'];
    tocca(s, chi);
    const m = R.sceltaAutomatica(s), b = [...s.nemici, ...s.eroi].find(u => u.id === m.bersaglio) || s.nemici[0];
    assert.deepEqual(R.infrante(s, m.skill, b), [], `${legge}, ${chi}: ${m.skill}`);
  }
});

test('clausole: solo dopo il Tribunale, solo nelle regioni finite e nella torre, e danno oro in più', () => {
  const p = progressi(), q = progressi({ finito: true });
  assert.deepEqual([R.clausoleAperte(p), R.clausoleAperte(q)], [false, true]);
  R.cambiaClausola(p, 'togaNera');
  assert.deepEqual(p.clausole, []);
  const senza = R.nuovaRun(1, q, false, 'cripta');
  for (const id of Object.keys(DATI.clausole.lista)) R.cambiaClausola(q, id);
  assert.equal(q.clausole.length, 3);
  const con = R.nuovaRun(1, q, false, 'cripta');
  assert.equal(R.puntiMassimi(con), R.puntiMassimi(senza) - DATI.clausole.lista.cauzione.punti);
  assert.ok(con.nemici[0].pvMax > senza.nemici[0].pvMax && con.nemici[0].attacco > senza.nemici[0].attacco);
  con.guadagni.oroNemici = 100;
  assert.equal(R.oroClausole(con), 75);
  assert.equal(R.totaleGuadagni(con).oro, 175);
  assert.deepEqual(R.iniziaOndate(q, 1, 'cripta').clausole, []);
  assert.deepEqual(R.iniziaOmbra(q, 1, 're').clausole, []);
  q.completate.arena = 0;
  assert.deepEqual(R.clausoleRun(q, 'arena'), []);
  R.cambiaClausola(q, 'cauzione');
  assert.deepEqual(q.clausole.sort(), ['senzaAppello', 'togaNera']);
});

test('salvataggio: leggi, reati e clausole si rileggono uguali, anche caduto l\'Avvocato, e quello di prima si converte', () => {
  const p = progressi({ finito: true });
  R.cambiaClausola(p, 'togaNera');
  const s = R.iniziaRun(p, 4, false, 'tribunale');
  s.eroi[0].reati = 2; s.eroi[1].assolto = 1;
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual([letto.progressi, letto.run], [p, copia(s)]);
  const o = R.iniziaOndate(p, 1, 'cripta');
  Object.assign(o, { leggi: { ...s.leggi, attive: ['ozio'], prossime: [] } });
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, o)).run, 'le leggi restano fino alla fine dello scontro');
  for (const rovina of [r => { r.leggi.attive = ['boh']; }, r => { r.leggi.serie = 'x'; }, r => { r.clausole = ['boh']; }]) {
    const v = JSON.parse(R.scriviSalvataggio(p, {}, s)); rovina(v.run);
    assert.equal(R.leggiSalvataggio(JSON.stringify(v)).run, null, String(rovina));
  }
  const q = progressi(), v = JSON.parse(R.scriviSalvataggio(q, {}, R.iniziaRun(q, 1, false, 'teatro')));
  primaDeiLivelli(DATI, v).versione = 29;
  delete v.progressi.clausole; delete v.run.clausole; delete v.run.leggi;
  for (const x of [v.progressi, v.run]) { delete x.completate.tribunale; for (const k of ['avvocato', 'giudice']) { delete x.vinti[k]; delete x.ombre[k]; } }
  for (const e of v.run.eroi) { delete e.reati; delete e.assolto; }
  const vecchio = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(vecchio.convertito && vecchio.run);
  assert.deepEqual([vecchio.progressi.completate.tribunale, vecchio.progressi.clausole, vecchio.run.eroi[0].reati], [0, [], 0]);
});

test('testi: ogni legge, clausola, nemico e azione del Tribunale c\'è nelle due lingue', () => {
  const schemi = ['giurato', 'usciere', 'testimone', 'scrivano', 'boia', 'avvocato', 'giudice'];
  for (const T of Object.values(TESTI)) {
    for (const id of Object.keys(L.elenco)) assert.ok(T.leggi[id].nome && T.leggi[id].testo, id);
    for (const id of Object.keys(DATI.clausole.lista)) assert.ok(T.clausole[id].nome && T.clausole[id].testo, id);
    for (const id of schemi) { assert.ok(T.nemici[id].nome); for (const a of [...DATI.nemici[id].schema, ...(DATI.nemici[id].atti || []).flat()]) assert.ok(T.azioniNemici[a], a); }
  }
});
