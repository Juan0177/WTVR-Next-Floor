// Prove di Promessa da bambini: John e Jane restano in campo, la guida prende metà delle statistiche dell'altro, le sue mosse e i colpi; dal suo turno dopo è pronta Promessa mantenuta. node --test prove/promessa.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false });
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, K = DATI.ulti.promessa, copia = x => JSON.parse(JSON.stringify(x));

function scontro(chi = ['chierica'], { quanti = 2, regole = R } = {}) {
  const p = regole.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: Object.keys(DATI.personaggi).filter(id => R.ultiDi(id)), nodi: ['aprePromessa'], ulti: 'promessa' });
  const s = regole.nuovaRun(7, p, false, 'cripta', 0, null, ['lui', 'lei', ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 1, mira: 'lei', turni: 0, attesa: 3000 }));
  for (const e of s.eroi) Object.assign(e, { eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200 });
  Object.assign(s, { punti: 5, intesa: 0, energia: K.energia, fase: 'azione', attore: 'lui' });
  return { p, s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const lancia = (s, chi) => { Object.assign(s, { guida: chi, attore: chi, fase: 'azione' }); const ev = R.lanciaUlti(s, 'promessa', null); assert.ok(ev, R.bloccoUlti(s, 'promessa')); return ev; };
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 5000; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const usa = (s, u, skill, b) => { agisce(s, u); s.punti = 5; const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill}: ${R.blocco(s, skill)}`); return ev; };

test('va al protagonista scelto da chi gioca: si prende metà delle statistiche dell\'altro, che resta in campo com\'era', () => {
  for (const [chi, l] of [['lui', 'lei'], ['lei', 'lui']]) {
    const c = scontro(), { s } = c, e = c[chi], altro = c[l], prima = copia(e);
    Object.assign(altro, { pv: 600, critico: 0.4, critDanno: 0.6 });
    const com = copia(altro);
    lancia(s, chi);
    assert.equal(R.suUno(s, 'promessa'), false, 'non chiede un bersaglio');
    assert.deepEqual(R.bersagliValidi(s, 'promessa').map(x => x.id), [chi]);
    assert.deepEqual([e.pvMax, e.pv, e.attacco], [1500, 1300, 150]);
    assert.equal(e.velocita, prima.velocita + Math.round(altro.velocita * K.somma));
    assert.ok(Math.abs(e.critico - prima.critico - 0.2) < 1e-9);
    assert.ok(Math.abs(e.critDanno - prima.critDanno - (0.6 + DATI.generali.critMoltiplicatore - 1) / 2) < 1e-9);
    assert.equal(e.attira, K.attira);
    assert.deepEqual(altro, com, 'l\'altro non cambia');
    assert.ok(R.barraTurni(s).some(x => x.id === l), 'e ha ancora i suoi turni');
    assert.equal(s.energia, 0);
  }
});
test('chi la riceve ha sei mosse già nel turno del lancio, l\'altro le sue tre', () => {
  const { s, lei, lui, n } = scontro();
  lancia(s, 'lei');
  assert.equal(s.attore, 'lei', 'il turno resta suo');
  assert.deepEqual(R.mosseEroe(lei), [...D.personaggi.lei.skill, ...D.personaggi.lui.skill]);
  assert.deepEqual(R.mosseEroe(lui), D.personaggi.lui.skill);
  s.punti = 5;
  for (const id of R.mosseEroe(lei)) assert.notEqual(R.blocco(s, id), 'turno', id);
  assert.ok(R.esegui(s, 'spazzata', null));
  assert.ok(s.nemici.every(x => x.sbilanciato), 'Jane usa Spazzata');
  assert.ok(usa(s, lei, 'freccia', n).some(x => x.tipo === 'combo'), 'le combo si fanno da soli');
});
test('John usa le mosse di Jane con i suoi vantaggi: marca, colpisce, e su chi è sbilanciato la freccia fa di più', () => {
  const { s, lui, n } = scontro();
  lancia(s, 'lui');
  usa(s, lui, 'marchio', n);
  assert.ok(n.marchiato);
  assert.ok(usa(s, lui, 'affondo', n).some(x => x.tipo === 'combo'));
  assert.ok(lui.unione, 'due turni: la promessa vale ancora');
  s.attore = 'lui';
  Object.assign(n, { sbilanciato: 0, marchiato: 0 });
  const senza = R.dannoPrevisto(s, 'freccia', n), suo = R.dannoPrevisto(s, 'fendente', n);
  n.sbilanciato = 1;
  assert.ok(Math.abs(R.dannoPrevisto(s, 'freccia', n) - senza * DATI.generali.moltSbilanciato) <= 1);
  assert.equal(R.dannoPrevisto(s, 'fendente', n), suo, 'per le sue mosse non cambia');
});
test('dopo tre dei suoi turni torna tutto com\'era', () => {
  const { s, lui, lei, chierica, n } = scontro(), prima = copia(lui);
  lei.pv = 300;
  lancia(s, 'lui');
  R.esegui(s, 'fendente', n.id);              // il turno in cui la lancia è il primo
  usa(s, chierica, 'luce', n);                // i turni degli altri non contano
  usa(s, lei, 'freccia', n);
  usa(s, lui, 'fendente', n);
  assert.equal(lui.unione.turni, 1);
  const ev = usa(s, lui, 'fendente', n);
  assert.ok(ev.some(x => x.tipo === 'divisi' && x.id === 'lui'));
  assert.deepEqual([lui.unione, lui.attira], [null, 0]);
  for (const k of ['pvMax', 'attacco', 'velocita', 'critico', 'critDanno', 'energiaBase', 'colpiForti', 'piuPropri']) assert.equal(lui[k], prima[k], k);
  assert.deepEqual(R.mosseEroe(lui), D.personaggi.lui.skill);
});
test('si lancia solo nel turno della guida', () => {
  const { s, lei, lui, chierica } = scontro();
  assert.equal(s.guida, 'lui');
  for (const u of [lei, chierica]) { s.attore = u.id; assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno', u.id); assert.equal(R.lanciaUlti(s, 'promessa', null), null); }
  Object.assign(s, { fase: 'avanza', attore: null });
  assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno', 'nemmeno tra un turno e l\'altro');
  Object.assign(s, { fase: 'azione', attore: 'lui' });
  assert.equal(R.bloccoUlti(s, 'promessa'), null);
  R.scegliGuida(s, 'lei');
  assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno');
  s.attore = 'lei';
  assert.equal(R.bloccoUlti(s, 'promessa'), null);
  R.scegliGuida(s, 'chierica');
  assert.equal(s.guida, 'lei', 'solo uno dei due protagonisti');
  lancia(s, 'lei');
  R.scegliGuida(s, 'lui');
  assert.equal(s.guida, 'lei', 'a metà della promessa non cambia');
  s.energia = 0;
  assert.equal(lui.unione, null);
});
test('la nuke arriva al suo posto e si usa dal turno dopo della guida, senza energia: un colpo solo, poi torna Promessa', () => {
  const { s, lui, lei, n } = scontro(), tutto = n.pv;
  const ev = lancia(s, 'lui');
  assert.ok(ev.some(x => x.tipo === 'cambiaUlti' && x.ulti === 'mantenuta'));
  assert.equal(s.ulti, 'mantenuta');
  assert.deepEqual([R.bloccoUlti(s, 'promessa'), R.bloccoUlti(s, 'mantenuta')], ['adesso', 'prossimo'], 'non nel turno in cui si promette');
  R.esegui(s, 'spazzata', null);
  agisce(s, lei);
  assert.equal(R.bloccoUlti(s, 'mantenuta'), 'suoTurno', 'non nel turno dell\'altro');
  s.energia = 0;
  agisce(s, lui);
  assert.equal(R.bloccoUlti(s, 'mantenuta'), null, 'pronta anche con zero energia');
  s.energia = 37;
  n.pv = tutto;
  const atteso = R.dannoPrevisto(s, 'mantenuta', n), colpo = R.lanciaUlti(s, 'mantenuta', n.id), danni = colpo.filter(x => x.tipo === 'danno');
  assert.equal(danni.length, 1);
  assert.ok(danni[0].critico, 'con +100% è sempre critico');
  assert.ok(danni[0].valore >= atteso && n.pv === tutto - danni[0].valore);
  assert.deepEqual([s.ulti, s.energia, s.attore], ['promessa', 37, 'lui'], 'l\'energia era già per la prossima, e il turno resta suo');
  s.energia = K.energia;
  assert.equal(R.bloccoUlti(s, 'promessa'), 'attivo', 'finché dura la prima non se ne fa un\'altra');
});
test('con la nuke pronta l\'energia si carica per la prossima Promessa', () => {
  const { s, n } = scontro();
  lancia(s, 'lui');
  R.esegui(s, 'fendente', n.id);
  assert.ok(s.energia > 0);
  Object.assign(s, { energia: K.energia - 1, fase: 'azione', attore: 'lui' });
  R.esegui(s, 'fendente', n.id);
  assert.equal(s.energia, K.energia);
});
test('Promessa mantenuta vale il doppio solo a Intesa piena e su chi è marchiato', () => {
  const { s, n } = scontro(), { pieno, molt } = DATI.ulti.mantenuta, massima = R.intesaMassima(s), quanto = (marchiato, intesa) => { n.marchiato = marchiato; s.intesa = intesa; return R.dannoPrevisto(s, 'mantenuta', n); };
  Object.assign(s, { ulti: 'mantenuta' });
  const base = quanto(0, 0), carica = quanto(0, massima);
  assert.equal(base, 200 * molt);
  assert.equal(quanto(1, 0), base, 'il Marchio da solo non basta');
  assert.ok(Math.abs(quanto(1, massima) - carica * pieno) <= 1);
  s.intesa = 0;
  assert.equal(R.valoriUlti(s, 'mantenuta').pieno, R.valoriUlti(s, 'mantenuta').danno * pieno);
});
test('John e Jane caricano più in fretta quanta più vita manca a loro due, e solo con questa ulti', () => {
  const carica = (ulti, pv, pvAltri = 1000) => { const { s, lui, lei, chierica, n } = scontro(); lui.pv = lei.pv = pv; chierica.pv = pvAltri; Object.assign(s, { ulti, energia: 0 }); assert.ok(R.esegui(s, 'fendente', n.id)); return s.energia; };
  const sani = carica('promessa', 1000);
  assert.equal(carica('promessa', 500), Math.round(sani * 1.5));
  assert.equal(carica('promessa', 1000, 100), sani, 'la vita di Clara non conta');
  assert.equal(carica('fuocoIncrociato', 500), carica('fuocoIncrociato', 1000));
  const { s, lui, lei } = scontro();
  lui.pv = 0; lei.pv = 1000;
  assert.equal(R.ricaricaCoppia(s), 0.5, 'chi è a terra conta per intero');
});
test('Promessa mantenuta resta anche al piano dopo; ripartendo dal guardiano si torna a Promessa', () => {
  const { s, p, n } = scontro([], { quanti: 1 });
  lancia(s, 'lui');
  n.pv = 1;
  R.esegui(s, 'fendente', n.id);
  assert.equal(s.ulti, 'mantenuta');
  assert.ok(!R.ultiAperte(p).includes('mantenuta'), 'non si sceglie prima della run');
  assert.ok(R.ultiAperte(p).includes('promessa'));
  Object.assign(p, { reclute: ['chierica'], healer: 'chierica' });
  const g = R.iniziaRun(p, 7);
  while (g.fase !== 'azione') R.avanza(g);
  g.nemici.length = 1;
  Object.assign(g, { piano: 5, ulti: 'mantenuta', energia: 60, attore: 'lui' });
  g.nemici[0].pv = 1;
  assert.ok(R.esegui(g, 'fendente', g.nemici[0].id));
  assert.equal(g.ripartenza.ulti, 'promessa');
  assert.ok(g.ripartenza.energia >= 60);
});
test('è il colpo più forte del gioco: più di ogni altra ulti nel suo caso migliore, con il gear migliore', () => {
  const vero = creaRegole(VERI), V = vero.dati, p = vero.tuttaLaGilda(vero.nuoviProgressi()), colpi = {};
  for (const id of Object.keys(V.regioni)) p.completate[id] = 1;
  for (const id of Object.keys(V.gear)) p.gear[id] = V.gear[id].livelli.length;
  Object.assign(p, { reclute: Object.keys(V.personaggi).filter(id => vero.ultiDi(id)), nodi: Object.keys(V.nodi) });
  for (const id of Object.keys(p.livelli)) { p.livelli[id] = 25; for (const k of V.personaggi[id].skill) p.livelliSkill[k] = vero.massimoSkill(25); }
  for (const id of Object.keys(V.ulti)) {
    const k = V.ulti[id], suoi = [k.di, k.con].filter(Boolean);
    if (!k.molt) continue;
    for (let seme = 1; seme <= 12; seme++) {
      const s = vero.nuovaRun(seme, { ...p, ulti: k.di ? 'fuocoIncrociato' : k.torna || id, proprie: k.di && !k.con ? { [k.di]: id } : {} }, false, 'tribunale', 0, null, ['lui', 'lei', ...(suoi.length ? suoi : ['chierica'])]), n = s.nemici[0];
      s.nemici = [n];
      const pvMax = 1e12, ferito = k.esegue ? k.esegue.sotto * 0.9 : 1;
      Object.assign(n, { tipo: 'scheletro', pv: pvMax * ferito, pvMax, scudo: 0, lastre: 0, braci: 20, spore: 20, marchiato: 3, sbilanciato: 1 });
      Object.assign(s, { fase: 'azione', attore: 'lui', punti: Math.max(7, vero.puntiMassimi(s)), intesa: vero.intesaMassima(s) });
      if (!k.di) Object.assign(s, { ulti: id, energia: k.energia, guida: 'lui' });
      for (const e of s.eroi) e.energia = Math.min(300, e.energiaMassima);
      const ev = vero.lanciaUlti(s, id, n.id);
      assert.ok(ev, `${id}: ${vero.bloccoUlti(s, id)}`);
      colpi[id] = Math.max(colpi[id] || 0, ...ev.filter(x => x.tipo === 'danno' && x.id === n.id).map(x => x.valore));
    }
  }
  const { mantenuta, ...altre } = colpi, [seconda, danno] = Object.entries(altre).sort((a, b) => b[1] - a[1])[0];
  assert.ok(Object.keys(altre).length > 25);
  assert.ok(mantenuta > danno * 1.3, `${mantenuta} contro ${danno} di ${seconda}`);
  assert.ok(mantenuta / V.ulti.mantenuta.pieno < danno, 'senza Intesa piena e Marchio non lo è');
});
test('attira cinque colpi a bersaglio singolo, e lo si vede prima', () => {
  const { s, lui, n } = scontro(['chierica', 'pietra']);
  lancia(s, 'lui');
  s.nemici.length = 1;
  for (let i = K.attira; i > 0; i--) {
    n.mira = 'chierica'; Object.assign(s, { fase: 'avanza', attore: null });
    for (const x of s.eroi) x.attesa = 5000;
    n.attesa = 1;
    assert.equal(R.previsioni(s)[n.id].bersaglio, 'lui', 'colpo ' + i);
    assert.equal(R.avanza(s).find(x => x.tipo === 'azioneNemico').bersagli[0], 'lui');
    assert.equal(lui.attira, i - 1);
  }
  n.mira = 'chierica'; s.fase = 'avanza'; s.attore = null; n.attesa = 1;
  assert.equal(R.previsioni(s)[n.id].bersaglio, 'chierica', 'finiti i colpi non attira più');
});
test('se Rocco provoca, i colpi vanno a lui e quelli attirati non si consumano', () => {
  const { s, lui, pietra, n } = scontro(['pietra']);
  lancia(s, 'lui');
  pietra.provoca = 1;
  assert.equal(agisce(s, n).find(x => x.tipo === 'azioneNemico').bersagli[0], 'pietra');
  assert.equal(lui.attira, K.attira);
});
test('se chi l\'ha ricevuta cade perde tutto, e l\'altro continua', () => {
  const { s, lui, lei, n } = scontro([]), { attacco, pvMax } = lui;
  lancia(s, 'lui');
  Object.assign(lui, { pv: 1 }); n.attacco = 1e5;
  agisce(s, n);
  assert.deepEqual([lui.pv, lui.attacco, lui.pvMax, lui.unione, lei.pv], [0, attacco, pvMax, null, 1000]);
  assert.notEqual(s.fase, 'sconfitta');
  assert.equal(R.bloccoUlti(s, 'mantenuta'), 'aTerra', 'con uno solo dei due niente ulti insieme');
});
test('se cade l\'altro, chi l\'ha ricevuta tiene tutto fino alla fine dei turni', () => {
  const { s, lui, lei, n } = scontro();
  lancia(s, 'lui');
  lei.pv = 1; lui.attira = lui.guardia = 0; n.mira = 'lei'; n.attacco = 1e5;
  agisce(s, n);
  assert.equal(lei.pv, 0);
  assert.equal(R.mosseEroe(lui).length, 6);
  assert.ok(usa(s, lui, 'marchio', n));
});
test('vinto lo scontro torna com\'era', () => {
  const { s, lui, n } = scontro([], { quanti: 1 });
  lancia(s, 'lui');
  n.pv = 1;
  const ev = R.esegui(s, 'fendente', n.id);
  assert.ok(ev.some(x => x.tipo === 'divisi'));
  assert.deepEqual([lui.unione, lui.pvMax, lui.attacco], [null, 1000, 100]);
});
test('si salva e si riprende a metà della promessa; una rovinata no', () => {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: ['chierica'], essenza: 1e6 });
  R.sbloccaRamo(p, 'coppia');
  p.ulti = 'promessa';
  const s = R.iniziaRun(p, 7);
  for (const n of s.nemici) n.pv = n.pvMax = 1e5;   // la zona è già finita: qui sarebbero deboli quanto la squadra, e la ulti li batterebbe tutti
  while (s.fase !== 'azione') R.avanza(s);
  s.energia = K.energia;
  lancia(s, 'lei');
  const leggi = x => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run;
  assert.deepEqual(leggi(s), copia(s));
  for (const rovina of [x => { x.eroi[1].unione.con = 'chierica'; }, x => { x.eroi[1].unione.turni = 9; }, x => { delete x.eroi[1].unione.prima.attacco; }, x => { delete x.eroi[1].unione; }, x => { x.ulti = 'alba'; }, x => { x.guida = 'chierica'; }, x => { x.guida = 'lui'; }]) {
    const x = copia(s); rovina(x); assert.equal(leggi(x), null);
  }
  R.scegliGuida(p, 'lei');
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)).progressi.guida, 'lei');
  assert.equal(R.iniziaRun(p, 7).guida, 'lei', 'ogni run la prende da lì');
  // Dalla versione 41, dove l'altro andava in panchina: torna in campo con la vita che aveva
  const testo = JSON.parse(R.scriviSalvataggio(p, {}, s)), [altro] = testo.run.eroi, pv = altro.pv;
  testo.versione = 41;
  delete testo.run.guida; delete testo.progressi.guida;
  for (const e of testo.run.eroi) Object.assign(e, { panca: 0, pvPanca: 0 });
  Object.assign(altro, { panca: 1, pvPanca: pv, pv: 0 });
  const { run, convertito } = R.leggiSalvataggio(JSON.stringify(testo));
  assert.ok(convertito && run);
  assert.equal(run.guida, 'lei', 'è chi ha già la promessa');
  assert.deepEqual([run.eroi[0].pv, 'panca' in run.eroi[0], run.eroi[1].unione.turni], [pv, false, s.eroi[1].unione.turni]);
});
test('Auto la usa e arriva in fondo a uno scontro senza mosse non valide', () => {
  const vero = creaRegole(VERI);
  let lanci = 0, unite = 0, nuke = 0;
  for (let seme = 1; seme <= 30; seme++) {
    const p = vero.nuoviProgressi();
    for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
    Object.assign(p, { reclute: ['chierica', 'pietra'], nodi: ['aprePromessa'], ulti: 'promessa' });
    const s = vero.iniziaRun(p, seme);
    Object.assign(s, { energia: K.energia, punti: vero.puntiMassimi(s) });
    for (const n of s.nemici) n.pv = n.pvMax *= 4;
    for (let i = 0; i < 400 && ['avanza', 'azione'].includes(s.fase); i++) {
      const u = vero.ultiAutomatica(s);
      if (u) { assert.ok(vero.lanciaUlti(s, u.ulti, u.bersaglio)); lanci += u.ulti === 'promessa'; nuke += u.ulti === 'mantenuta'; continue; }
      if (s.fase === 'avanza') { assert.ok(vero.avanza(s)); continue; }
      const m = vero.sceltaAutomatica(s), e = vero.unita(s, s.attore);
      if (e.unione && !D.personaggi[e.id].skill.includes(m.skill)) unite++;
      assert.ok(vero.esegui(s, m.skill, m.bersaglio), `${e.id} ${m.skill}: ${vero.blocco(s, m.skill)}`);
    }
  }
  assert.ok(lanci > 10 && unite > 10 && nuke > 1, `${lanci} ${unite} ${nuke}`);
});
test('il testo dice i numeri veri, nelle due lingue', () => {
  const { s } = scontro(), v = R.valoriUlti(s, 'promessa');
  assert.deepEqual(v, { turni: K.unisce, percento: K.somma * 100, colpi: K.attira, compagno: 'lui' });
  for (const T of Object.values(TESTI)) for (const k of Object.keys(v)) assert.ok(T.ulti.promessa.testo.includes(`{${k}}`), k);
});
