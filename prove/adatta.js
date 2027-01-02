// Le zone già finite seguono la squadra che entra: node --test prove/adatta.js. Le percentuali si misurano con prove/simula-adatta.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio),   // Ribalta è solo della gilda: la provano le ribalta-*.js
      SEI = require('./carica').seiGilda(DATI), copia = x => JSON.parse(JSON.stringify(x));
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
// Chi ha finito le prime "finite" zone, con tutto il gear normale a "gear" livelli dal massimo
function progressi(finite, { meno = 0, livello = 1, compagni = ['chierica'] } = {}) {
  const p = R.nuoviProgressi();
  ZONE.forEach((id, i) => { p.completate[id] = +(i < finite); });
  for (const id of Object.keys(p.vinti)) p.vinti[id] = p.completate[R.postoCapo(id).regione];
  for (const id of Object.keys(p.gear)) if (DATI.gear[id].iniziale) p.gear[id] = Math.max(0, R.livelloMassimo(p, id) - meno);
  for (const id of Object.keys(p.livelli)) p.livelli[id] = livello;
  p.reclute = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'];
  for (const id of compagni) R.scegliRecluta(p, id);
  if (finite > 6) { p.quest = 3; p.oro = 1e6; require('./carica').sede(R, p); for (const id of SEI) R.arruola(p, id); }
  return p;
}
const vita = s => s.nemici.reduce((t, n) => t + n.pvMax, 0), attacco = s => s.nemici.reduce((t, n) => t + n.attacco, 0);

test('la prima volta i nemici hanno i numeri della zona, dalla seconda seguono la squadra', () => {
  for (const [i, zona] of ZONE.entries()) if (DATI.adatta.zone[zona] && !R.conMete(zona)) {
    const prima = R.nuovaRun(3, progressi(i), false, zona), dopo = R.nuovaRun(3, progressi(i + 1), false, zona);
    assert.equal(prima.adatta, null, zona);
    assert.ok(dopo.adatta.vita > 0 && dopo.adatta.danno > 0, zona);
    prima.nemici.forEach((n, k) => {
      assert.ok(Math.abs(dopo.nemici[k].pvMax - n.pvMax * dopo.adatta.vita) <= 1 + dopo.adatta.vita, zona);
      assert.ok(Math.abs(dopo.nemici[k].attacco / n.attacco - dopo.adatta.danno) < 1e-6, zona);
    });
  }
});

test('gear migliore, livelli più alti e più compagni: nemici più forti', () => {
  const run = o => R.nuovaRun(3, progressi(4, o), false, 'cripta'), base = run({ meno: 1 });
  for (const o of [{}, { meno: 1, livello: 10 }, { meno: 1, compagni: ['chierica', 'pietra'] }]) assert.ok(vita(run(o)) > vita(base), JSON.stringify(o));
  assert.ok(attacco(run({})) > attacco(base) && attacco(run({ meno: 1, livello: 10 })) > attacco(base));
});

test('una zona che non è nell\'elenco tiene i suoi numeri', () => {
  const { cripta } = DATI.adatta.zone;
  delete DATI.adatta.zone.cripta;
  try { assert.equal(R.nuovaRun(3, progressi(4), false, 'cripta').adatta, null); } finally { DATI.adatta.zone = { cripta, ...DATI.adatta.zone }; }
});

test('il boss e il guardiano hanno un numero loro: vale solo al loro piano, e la gilda ha il proprio', () => {
  const p = progressi(9);
  for (const [zona, numeri] of Object.entries(DATI.adatta.zone)) if (!R.conMete(zona) && !R.rovescia(zona)) for (const gilda of [false, true]) {
    const { boss = 0, saleBoss = 0, guardiano = 0 } = gilda ? numeri.gilda : numeri, s = gilda ? R.iniziaSeconda(copia(p), 3, zona) : R.nuovaRun(3, p, false, zona), { vita, danno } = s.adatta;
    const visto = piano => { const { gruppi: [g], torre } = DATI.regioni[zona].piani[piano - 1], forza = DATI.regioni[zona].forza || { vita: 1, danno: 1 }, qui = R.gruppo({ ...s, piano, gruppo: 0 }); return [qui.vita / (g.vita * forza.vita * (torre?.vita ?? 1) * vita), qui.danno / (g.danno * forza.danno * (torre?.danno ?? 1) * danno)]; };
    const atteso = Math.exp(boss) * vita ** saleBoss;
    for (const piano of [1, 4, 6]) if (DATI.regioni[zona].piani[piano - 1].gruppi) for (const x of visto(piano)) assert.ok(Math.abs(x - 1) < 1e-9, `${zona} ${piano}`);
    for (const x of visto(5)) assert.ok(Math.abs(x / Math.exp(guardiano) - 1) < 1e-9, zona);
    for (const x of visto(10)) assert.ok(Math.abs(x / atteso - 1) < 1e-9, `${zona} ${x} ${atteso}`);
  }
  // Con due squadre si legge già il numero di chi ci andrà, anche se adesso tocca all'altra
  const { giardino } = DATI.adatta.zone, prima = giardino.gilda;
  giardino.gilda = { ...prima, boss: giardino.boss + 1 };
  try {
    const s = R.iniziaRun(copia(p), 3, false, 'giardino'), pv = {};
    Object.assign(s, { piano: 10 }); s.schiera.gruppi = [0, 0];
    for (const m of R.mete(s)) pv[m.squadra] = m.nemici[0].pv;
    const sue = { storia: s, gilda: s.schiera.altra };
    assert.ok(!s.gilda);
    assert.ok(Math.abs(pv.gilda / pv.storia / (sue.gilda.adatta.vita / sue.storia.adatta.vita) - Math.E) < 2 / pv.gilda);   // la vita è un numero intero: con così poca, l'arrotondamento pesa
  } finally { giardino.gilda = prima; }
});

test('Sotterranei, cimitero, sfida e prova di un personaggio non cambiano', () => {
  const p = progressi(9);
  for (const s of [R.iniziaOndate(p, 3), R.iniziaOmbra(p, 3, 're'), R.iniziaSaggio(p, 3, 'vera')]) assert.equal(s.adatta, null);
  const saggio = R.iniziaSaggio(p, 3, 'vera'), { vita: v } = saggio.nemici[0], tipo = DATI.nemici[saggio.nemici[0].tipo];
  assert.ok(saggio.nemici[0].pvMax < tipo.vita * 6, String(v));
});

test('la squadra della gilda ha la sua misura, e nelle zone a due squadre ognuna la propria', () => {
  const p = progressi(9), s = R.iniziaSeconda(copia(p), 3, 'teatro');
  assert.ok(s.adatta.vita > 0);
  const due = R.iniziaRun(copia(p), 3, false, 'giardino'), sue = { storia: due.adatta, gilda: due.schiera.altra.adatta };
  assert.notDeepEqual(sue.storia, sue.gilda);
  for (const scambia of [false, true]) {      // quello che si vede prima di entrare è quello che poi c'è
    const t = copia(due);
    if (scambia) R.scambiaMete(t);
    const [vista] = R.mete(t);
    assert.ok(R.entraMeta(t));
    assert.deepEqual(t.adatta, sue[vista.squadra]);
    assert.deepEqual(t.nemici.map(n => [n.tipo, n.pvMax, Math.round(n.attacco)]), vista.nemici.map(n => [n.tipo, n.pv, n.attacco]));
  }
});

test('uno scontro finisce sempre, anche in due della gilda contro chi rinasce', () => {
  for (let seme = 1; seme <= 3; seme++) {
    const s = R.iniziaSeconda(progressi(9), seme, 'osservatorio', ['marina', 'selva']);
    for (let i = 0; R.inCorso(s) && i < 20000; i++) {
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
      if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
      else if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
      else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else R.riposa(s, 'cura');
      assert.ok(R.round(s) <= DATI.generali.furia.fine + 1, `round ${R.round(s)} al piano ${s.piano}`);
    }
    assert.ok(!R.inCorso(s));
  }
});

test('danni e cure fissi dei buff: la prima volta seguono i livelli, poi i nemici', () => {
  const con = p => R.nuovaRun(3, p, false, 'fucina'), prima = con(progressi(1)), dopo = con(progressi(8, { livello: 20 }));
  const buff = Object.keys(R.dati.buff).find(id => DATI.buff[id]?.danno), danno = DATI.buff[buff].danno, { fissi, livelloMassimo } = DATI.regioni.fucina;
  assert.equal(R.valoriDi(prima, buff).danno, danno * fissi);
  const crescita = R.valoriDi(con(progressi(1, { livello: livelloMassimo })), buff).danno / (danno * fissi);
  assert.ok(Math.abs(R.valoriDi(dopo, buff).danno / (danno * fissi * crescita * dopo.adatta.vita) - 1) < 0.05);
});

test('chi riparte dal guardiano trova nemici sulla squadra di adesso', () => {
  const p = progressi(4), q = progressi(4, { livello: 10 }), ripartenza = { regione: 'cripta', piano: 6, ulti: p.ulti, compagni: ['chierica'], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  assert.ok(R.iniziaRun({ ...q, ripartenza }, 3, true).adatta.vita > R.iniziaRun({ ...p, ripartenza }, 3, true).adatta.vita);
});

test('si salva e si riprende; una misura rovinata no; una run della versione 43 finisce con i nemici di prima', () => {
  for (const [p, zona] of [[progressi(4), 'cripta'], [progressi(9), 'pozzo']]) {
    const s = R.iniziaRun(p, 5, false, zona);
    if (s.schiera) R.entraMeta(s);
    for (let i = 0; i < 3 && s.fase === 'avanza'; i++) R.avanza(s);
    const testo = R.scriviSalvataggio(p, {}, s), rifatto = f => { const v = JSON.parse(testo); f(v); return R.leggiSalvataggio(JSON.stringify(v)); };
    assert.deepEqual(R.leggiSalvataggio(testo).run, copia(s), zona);
    assert.equal(rifatto(v => { v.run.adatta.vita = -1; }).run, null);
    const vecchio = rifatto(v => { v.versione = 43; for (const x of [v.run, ...(v.run.schiera ? [v.run.schiera.altra] : [])]) delete x.adatta; });
    assert.ok(vecchio.run, zona);
    assert.equal(vecchio.run.adatta, null);
    assert.equal(vecchio.run.nemici[0].pvMax, s.nemici[0].pvMax);
  }
});

test('i testi ci sono in tutte le lingue', () => {
  for (const t of Object.values(TESTI)) for (const k of ['adatta', 'adattaBreve', 'adattaPrima']) assert.ok(t.villaggio[k]);
});

test('i numeri di quando si va in cinque e in quattro valgono solo da quando è tornato chi era stato rapito', () => {
  const senza = copia(DATI), uno = { vita: 1, danno: 1 };
  senza.adatta.ritrovati = { storia: {}, gilda: {} }; senza.ondate.ritrovati = uno;
  for (const x of [senza.cimitero, senza.stampede, senza.strega.prova, senza.cimitero.becchino, senza.cimitero.ombre.beniamino, senza.cimitero.ombre.giardiniera]) { delete x.inUno; delete x.inQuattro; }
  const S = creaRegole(senza), quattro = ['juan', 'vera', 'selva', 'marina'];
  const scontri = {
    zona: (R, p) => R.iniziaRun(p, 3, false, 'cripta'), zonaGilda: (R, p) => R.iniziaSeconda(p, 3, 'cripta', quattro), sotterranei: (R, p) => R.iniziaOndate(p, 3, 'pozzo'), sotterraneiGilda: (R, p) => R.iniziaOndate(p, 3, 'pozzo', quattro),
    ombra: (R, p) => R.iniziaOmbra(p, 3, 're'), ombraGilda: (R, p) => R.iniziaOmbra(p, 3, 'beniamino', quattro), strega: (R, p) => R.iniziaOmbra(p, 3, R.PROVA), becchino: (R, p) => R.iniziaOmbra(p, 3, R.BECCHINO),
    stampede: (R, p) => { const s = R.iniziaStampede(p, 3, R.squadreProposte(p)); R.entraOndata(s); R.scegliBuff(s, s.offerta[0]); return s; },
  };
  for (const libero of [false, true]) for (const [dove, entra] of Object.entries(scontri)) {
    const p = progressi(libero ? 10 : 9); p.stampede.vinte = 1;
    if (libero) p.liberato = 'lei';
    const [con, prima] = [R, S].map(X => { const s = entra(X, copia(p)); return [vita(s), attacco(s)]; });
    (libero ? assert.notDeepEqual : assert.deepEqual)(con, prima, `${dove}, ${libero ? 'dopo' : 'prima'}`);
  }
});
