// Prove del Fuochista e delle braci, i danni nel tempo: node --test prove/fuochista.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), { tolto } = require('./carica');
const { primaDeiLivelli, stessiProgressi } = require('./gear-vecchio');
const G = DATI.generali;
G.critProbabilita = 0;                        // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const { palata, spargiBraci, fiammata } = DATI.skill, { divampa } = DATI.ulti, { soffiaFuoco } = DATI.passive, BRACE = G.braci.molt;

function progressi(compagni = ['chierica', 'fuochista'], nodi = []) {
  const p = R.nuoviProgressi();
  for (const id of ['cripta', 'fucina', 'arena']) p.completate[id] = 1;   // in quattro: il quinto posto si apre finito il Castello
  for (const [boss, pezzo, chi] of [['re', 'zannaRe', 'chierica'], ['colosso', 'piastra', 'pietra'], ['colosso', 'piastra', 'fuochista'], ['campionessa', 'lamaCampionessa', 'gladiatrice']]) {
    p.vinti[boss] = p.gear[pezzo] = 1;
    assert.ok(R.accogli(p, chi));
  }
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id));
  return Object.assign(p, { nodi });
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
function scontro({ compagni, nodi, buff = [], potenziati = [], regione = 'cripta' } = {}) {
  let seme = 1, s;
  do s = R.nuovaRun(seme++, progressi(compagni, nodi), false, regione); while (s.nemici.length < 2 || s.nemici.some(n => DATI.nemici[n.tipo].difesa));   // i conti sono senza difese
  Object.assign(s, { buff, potenziati, punti: 3, intesa: 0, adatta: null });   // danni e cure fissi della Cripta, non della zona più alta finita
  for (const n of s.nemici) Object.assign(n, { pv: 50000, pvMax: 50000, attesa: 5000, lastre: 0 });
  R.unita(s, 'lei').copertura = 0;            // le sue frecce in risposta cambierebbero i conti
  tocca(s, 'fuochista');
  return { s, n: s.nemici[0], altro: s.nemici[1], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
// "n" agisce adesso, prima di tutti gli altri. Restituisce ciò che era previsto e gli eventi
function agisci(s, n, attacco = 20, chi = 'lui', tipo = 'scheletro') {
  Object.assign(n, { tipo, attacco, mira: chi, attesa: 1, turni: 0 });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  const prevista = R.intenzione(s, n);
  return { prevista, eventi: R.avanza(s) };
}
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id);

test('arrivo: con la prima vittoria sul Colosso, dopo Rocco; con due compagni nel party resta al villaggio', () => {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  R.accogli(p, 'chierica');
  p.vinti.colosso = 1;
  assert.equal(R.reclutaInArrivo(p), null, 'il Colosso è caduto, ma lo scontro non è stato vinto');
  p.gear.piastra = p.completate.fucina = 1;
  assert.equal(R.reclutaInArrivo(p), 'pietra');
  R.accogli(p, 'pietra');
  assert.equal(R.reclutaInArrivo(p), 'fuochista');
  assert.ok(R.accogli(p, 'fuochista'));
  assert.equal(R.reclutaInArrivo(p), null);
  assert.deepEqual(R.squadra(p), ['lui', 'lei', 'chierica', 'pietra']);
  R.lasciaRecluta(p, 'chierica');
  assert.ok(R.scegliRecluta(p, 'fuochista'), 'si può portare già nell\'Arena');
  for (const l of Object.keys(TESTI)) {
    assert.equal(TESTI[l].scene.fuochista.length, DATI.personaggi.fuochista.scena.length);
    assert.ok(TESTI[l].scene.nota.fuochista && TESTI[l].scene.fine.fuochista);
  }
});

test('Palata accende una brace, che brucia a inizio turno e poi si spegne', () => {
  const { s, n, fuochista: f } = scontro();
  const ev = R.esegui(s, 'palata', n.id);
  assert.equal(danni(ev, n.id)[0].valore, Math.round(f.attacco * palata.molt));
  assert.equal(n.braci, palata.braci);
  const pv = n.pv;
  agisci(s, n);
  assert.deepEqual([pv - n.pv, n.braci], [Math.round(f.attacco * BRACE), 0]);
  f.pv = 0; n.braci = 3;
  const prima = n.pv;
  agisci(s, n);
  assert.deepEqual([prima - n.pv, n.braci], [Math.round(3 * f.attacco * BRACE), 2], 'bruciano anche se lui è a terra');
});

test('braci e fuoco dei buff bruciano insieme, e la probabilità di critico rafforza solo le braci', () => {
  const { s, n, fuochista: f } = scontro();
  Object.assign(f, { critico: 0.6, critDanno: 0.5 });
  Object.assign(n, { braci: 2, fuoco: 2 });
  const { eventi } = agisci(s, n), [colpo] = danni(eventi, n.id);
  assert.equal(colpo.valore, Math.round(R.fuocoDanno(s) + 2 * f.attacco * BRACE * (1 + 0.6 * (G.critMoltiplicatore + 0.5 - 1))));
  assert.ok(!colpo.critico);
  assert.deepEqual([n.braci, n.fuoco], [1, 1]);
});

test('Spargi braci: su tutti, senza colpire; il vetro non rimanda schegge, mentre Fiammata sì', () => {
  const { s, n, altro, fuochista: f } = scontro();
  n.lastre = 2;
  const pv = f.pv, ev = R.esegui(s, 'spargiBraci');
  assert.deepEqual([danni(ev, n.id).length, n.braci, altro.braci, n.lastre, f.pv], [0, spargiBraci.braci, spargiBraci.braci, 2, pv]);
  tocca(s, 'fuochista'); R.esegui(s, 'fiammata', n.id);
  assert.equal(pv - f.pv, Math.round(f.pvMax * G.corazza.rimbalzo));
});

test('Fiammata: le braci bruciano subito e non si spengono; il danno annunciato è esatto', () => {
  const { s, n, fuochista: f } = scontro();
  n.braci = 4;
  const previsto = R.dannoPrevisto(s, 'fiammata', n), pv = n.pv;
  R.esegui(s, 'fiammata', n.id);
  assert.equal(previsto, Math.round(f.attacco * (fiammata.molt + 4 * BRACE * fiammata.soffia)));
  assert.deepEqual([pv - n.pv, n.braci], [previsto, 4]);
});

test('Divampa: le braci nuove bruciano insieme alle altre, senza passare il massimo', () => {
  const { s, n, altro, fuochista: f } = scontro();
  n.braci = 5; f.energia = DATI.ulti.divampa.energia;
  const [a, b] = [n, altro].map(x => R.dannoPrevisto(s, 'divampa', x)), pv = [n.pv, altro.pv];
  assert.ok(R.lanciaUlti(s, 'divampa'));
  assert.deepEqual([pv[0] - n.pv, pv[1] - altro.pv], [a, b]);
  assert.equal(a, Math.round(f.attacco * (divampa.molt + G.braci.massimo * BRACE)));
  assert.deepEqual([n.braci, altro.braci, f.energia], [G.braci.massimo, divampa.braci, 0]);
});

test('chi ha braci addosso colpisce più piano, come previsto: una si è già spenta', () => {
  const { s, n, lui } = scontro();
  lui.guardia = 0; n.braci = 4;
  const pv = lui.pv, { prevista } = agisci(s, n, 40);
  assert.equal(prevista.danno, Math.round(40 * (1 - 3 * G.braci.fiacca)));
  assert.equal(pv - lui.pv, prevista.danno);
});

test('le braci indeboliscono di più i colpi contro tutti e quelli forti; con il tank in piedi i forti restano interi', () => {
  const { braci } = G, { schema } = DATI.nemici.scheletro, prima = schema.slice();
  const prova = (azione, meno, compagni, cade) => {
    const { s, n, lui, pietra } = scontro({ compagni });
    s.nemici = [n]; lui.guardia = 0; lui.pv = lui.pvMax = 5000; n.braci = 3;
    if (cade) pietra.pv = 0;
    schema.splice(0, schema.length, azione);
    const { prevista } = agisci(s, n, 40);
    assert.equal(prevista.colpi.find(c => c.id === 'lui').danno, Math.round(40 * DATI.azioniNemici[azione].molt * (1 - 2 * meno)));
    assert.equal(5000 - lui.pv, prevista.colpi.find(c => c.id === 'lui').danno);
  };
  const conRocco = ['pietra', 'fuochista'];
  try {
    for (const compagni of [undefined, conRocco]) { prova('attacco', braci.fiacca, compagni); prova('lancioSchegge', compagni ? DATI.sinergie.pietraRovente.fiaccaTutti : braci.fiaccaTutti, compagni); }
    prova('duello', braci.fiaccaForti);
    prova('duello', 0, conRocco);
    prova('duello', braci.fiaccaForti, conRocco, true);
    prova('lancioSchegge', braci.fiaccaTutti, conRocco, true);
  } finally { schema.splice(0, schema.length, ...prima); }
});

test('Pietra rovente: chi colpisce Rocco si prende una brace, anche con un colpo contro tutti; serve che siano in piedi tutti e due', () => {
  const { schema } = DATI.nemici.scheletro, prima = schema.slice(), { braci } = DATI.sinergie.pietraRovente;
  const prova = (azione, chi, attese, { compagni = ['pietra', 'fuochista'], cade } = {}) => {
    const { s, n } = scontro({ compagni });
    s.nemici = [n]; n.braci = 0;
    for (const e of s.eroi) e.pv = e.pvMax = 5000;
    if (cade) R.unita(s, cade).pv = 0;
    schema.splice(0, schema.length, azione);
    agisci(s, n, 40, chi);
    assert.equal(n.braci, attese, `${azione} su ${chi}, a terra: ${cade}`);
  };
  try {
    prova('attacco', 'pietra', braci);
    prova('lancioSchegge', 'lui', braci);
    prova('attacco', 'lui', 0);
    prova('attacco', 'pietra', 0, { cade: 'fuochista' });
    prova('lancioSchegge', 'lui', 0, { cade: 'pietra' });
    prova('lancioSchegge', 'lui', 0, { compagni: ['chierica', 'fuochista'] });
    prova('attacco', 'pietra', 0, { compagni: ['pietra', 'gladiatrice'] });
  } finally { schema.splice(0, schema.length, ...prima); }
});

test('il vetro dimezza le braci, che non ne rompono; con Vetro rovente passano intere', () => {
  for (const buff of [[], ['vetroRovente']]) {
    const { s, n, fuochista: f } = scontro({ regione: 'castello', buff });
    Object.assign(n, { braci: 4, lastre: 2 });
    const pv = n.pv;
    agisci(s, n);
    assert.deepEqual([pv - n.pv, n.lastre], [Math.round(4 * f.attacco * BRACE * (buff.length ? 1 : G.corazza.subiti)), 2]);
  }
});

test('Vetro rovente: con Fiammata e Divampa il vetro ferma solo il colpo, non le braci; le schegge tornano lo stesso', () => {
  for (const id of ['fiammata', 'divampa']) for (const buff of [[], ['vetroRovente']]) {
    const { s, n, fuochista: f } = scontro({ regione: 'castello', buff }), k = DATI.skill[id] || DATI.ulti[id];
    Object.assign(n, { tipo: 'scheletro', braci: 3, lastre: 2 });
    f.energia = DATI.ulti.divampa.energia;
    const previsto = R.dannoPrevisto(s, id, n), { pv } = n, braci = (3 + (k.braci || 0)) * BRACE * k.soffia, meta = G.corazza.subiti;
    const ev = DATI.ulti[id] ? R.lanciaUlti(s, id) : R.esegui(s, id, n.id);
    assert.equal(pv - n.pv, Math.round(f.attacco * (buff.length ? k.molt * meta + braci : (k.molt + braci) * meta)), `${id} ${buff}`);
    assert.equal(pv - n.pv, previsto, 'come nell\'anteprima');
    assert.equal(n.lastre, 2);
    assert.ok(ev.some(e => e.tipo === 'danno' && e.schegge));
  }
});

test('Soffia sul fuoco: una combo di John e Jane aggiunge una brace, se lui è in piedi', () => {
  const { s, n, fuochista: f } = scontro();
  n.marchiato = 1; tocca(s, 'lui'); R.esegui(s, 'affondo', n.id);
  assert.equal(n.braci, soffiaFuoco.braci);
  f.pv = 0; n.marchiato = 1; s.punti = 3; tocca(s, 'lui'); R.esegui(s, 'affondo', n.id);
  assert.equal(n.braci, soffiaFuoco.braci);
});

test('buff: passaparola, carbone buono, buon tiraggio; esplosione e cenere valgono anche con le braci', () => {
  const a = scontro({ buff: ['propagazione', 'esplosione', 'cenere'] });
  Object.assign(a.n, { pv: 1, braci: 3 }); a.altro.braci = 1; a.lui.pv = 50;
  const pv = a.altro.pv; tocca(a.s, 'lui'); R.esegui(a.s, 'fendente', a.n.id);
  assert.equal(a.altro.braci, 4);
  assert.equal(pv - a.altro.pv, DATI.buff.esplosione.danno);
  assert.equal(a.lui.pv, 50 + DATI.buff.cenere.cura);
  const b = scontro({ buff: ['carboneBuono', 'tiraggio'] });
  b.n.braci = 2;
  assert.equal(R.dannoBraci(b.s, 2), 2 * b.fuochista.attacco * BRACE * (1 + DATI.buff.carboneBuono.bonus));
  R.esegui(b.s, 'fiammata', b.n.id);
  assert.equal(b.s.energia, DATI.buff.tiraggio.energia);
});

test('i suoi buff escono solo se è nel party, e con lui bastano le braci per esplosione e cenere', () => {
  const suoi = [...Object.keys(DATI.buff).filter(id => DATI.buff[id].per === 'fuochista' && [undefined, 'castello'].includes(DATI.buff[id].regione)), 'esplosione', 'cenere'].sort(), visti = compagni => {
    const fuori = new Set();
    for (let i = 0; i < 400; i++) {
      const s = R.nuovaRun(i, progressi(compagni), false, 'castello');
      s.nemici = s.nemici.slice(0, 1); s.nemici[0].pv = 1; s.nemici[0].lastre = 0;
      tocca(s, 'lui'); R.esegui(s, 'fendente', s.nemici[0].id);
      s.offerta.forEach(id => fuori.add(id));
    }
    return suoi.filter(id => fuori.has(id));
  };
  assert.deepEqual(visti(['chierica', 'pietra']), []);
  assert.deepEqual(visti(['pietra', 'fuochista']), suoi);
});

test('nodi: mira al marchio, letto di braci, a pala piena, mai lo stesso fuoco, dalle crepe', () => {
  const nodi = ['palataMarchio', 'lettoBraci', 'spargiTante', 'varietaFuochista', 'crepaCalda'];
  const { s, n, altro } = scontro({ nodi, regione: 'castello' });
  n.marchiato = 1; R.esegui(s, 'palata', n.id);
  assert.equal(n.braci, palata.braci + DATI.nodi.palataMarchio.piu, 'la prima mossa non è ancora diversa da un\'altra');
  tocca(s, 'fuochista'); R.esegui(s, 'spargiBraci');
  assert.deepEqual([n.braci, altro.braci], [2 + 3 + DATI.nodi.varietaFuochista.piu, 3]);
  s.punti = 3; tocca(s, 'fuochista'); R.esegui(s, 'spargiBraci');
  assert.equal(n.braci, G.braci.massimo + DATI.nodi.lettoBraci.massimo);
  G.critProbabilita = 1;
  altro.lastre = 1; const prima = altro.braci; tocca(s, 'lui'); R.esegui(s, 'fendente', altro.id);
  G.critProbabilita = 0;
  assert.deepEqual([altro.lastre, altro.braci], [0, prima + DATI.nodi.crepaCalda.piu]);
});

test('i nodi del Fuochista non fanno niente se lui resta al villaggio', () => {
  const { s, n } = scontro({ compagni: ['chierica', 'pietra'], nodi: Object.keys(DATI.nodi), regione: 'castello' });
  G.critProbabilita = 1;
  n.lastre = 1; tocca(s, 'lui'); R.esegui(s, 'fendente', n.id);
  G.critProbabilita = 0;
  assert.deepEqual([n.lastre, n.braci], [0, 0]);
});

test('testi: numeri veri in tutte e due le lingue, con e senza nodi', () => {
  for (const nodi of [[], Object.keys(DATI.nodi)]) {
    const { s } = scontro({ nodi }), { skill, passiva } = DATI.personaggi.fuochista;
    for (const l of Object.keys(TESTI)) {
      for (const [g, k, v] of [...skill.map(k => ['skill', k, R.valoriSkill(s, 'fuochista', k)]), ['passive', passiva, R.valoriPassiva(s, 'fuochista', passiva)], ['ulti', 'divampa', R.valoriUlti(s, 'divampa')]])
        assert.doesNotMatch(traduci(l, `${g}.${k}.${R.qualeTesto(s, k)}`, v), /undefined|NaN|[{}]/, k);
      for (const k of Object.keys(DATI.nodi).filter(k => DATI.nodi[k].ramo === 'fuochista')) assert.doesNotMatch(traduci(l, `nodi.${k}.testo`, R.valoriNodo(k)), /undefined|NaN/, k);
      for (const k of Object.keys(DATI.buff).filter(k => DATI.buff[k].per === 'fuochista')) assert.doesNotMatch(traduci(l, `buff.${k}.testo`, R.valoriBuff(s, k)), /undefined|NaN/, k);
    }
  }
});

test('salvataggio della versione 11: squadra e run restano quelle, lui arriva subito a chi ha già vinto', () => {
  const p = progressi(['chierica', 'gladiatrice']);
  p.reclute = ['chierica', 'pietra', 'gladiatrice'];
  for (const id of Object.keys(p.completate)) if (p.completate[id]) { p.scalati[id] = 10; for (let k = 1; k <= 10; k++) p.materiali.pergamene += R.materialiPiano(id, k).pergamene; }   // la 22 li dà a chi li ha già superati
  const s = R.iniziaRun(p, 3, false, 'castello'), v = JSON.parse(R.scriviSalvataggio(p, { lingua: 'it' }, s));
  primaDeiLivelli(DATI, v).versione = 11;
  delete v.progressi.dot; delete v.progressi.equip.fuochista; delete v.progressi.tempra.fuochista;
  for (const id of ['pala', 'grembiule', 'palaCristallo']) delete v.progressi.gear[id];
  for (const n of v.run.nemici) delete n.braci;
  require('./carica').primaDelleDifese(v.run, DATI);
  const letto = R.leggiSalvataggio(JSON.stringify(v)), ultiComprate = require('./carica').ultiDiPrima(R, p);
  assert.ok(letto.convertito);
  stessiProgressi(DATI, letto.progressi, { ...p, bestiario: letto.progressi.bestiario, ultiComprate });
  assert.deepEqual(letto.run, { ...s, bestiario: letto.run.bestiario, ultiComprate });   // il bestiario lo controlla bestiario.js
  assert.equal(R.reclutaInArrivo(letto.progressi), 'fuochista');
  assert.ok(R.accogli(letto.progressi, 'fuochista'));
  assert.deepEqual(R.squadra(letto.progressi), ['lui', 'lei', 'chierica', 'gladiatrice']);
});

test('con ogni coppia: l\'Auto non sbaglia mosse e ogni colpo nemico toglie quanto annunciato', () => {
  let colpi = 0, ardenti = 0;
  for (const altro of ['chierica', 'pietra', 'gladiatrice']) for (const regione of ['fucina', 'arena', 'castello']) for (let seme = 0; seme < 14; seme++) {
    const s = R.nuovaRun(seme, progressi([altro, 'fuochista'], seme % 2 ? Object.keys(DATI.nodi) : []), false, regione);
    for (let i = 0; i < 1500 && !['sconfitta', 'vittoria'].includes(s.fase); i++) {
      if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta[0])); for (const e of s.eroi) e.pv = e.pvMax; continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
      if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill); continue; }
      const previste = R.previsioni(s), braci = Object.fromEntries(s.nemici.map(n => [n.id, n.braci])), ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      if (!azione?.bersagli.length) continue;
      const dopo = ev.slice(ev.indexOf(azione));
      for (const c of previste[azione.id].colpi) {
        assert.deepEqual([c.danno, c.assorbito], tolto(dopo, c.id, previste[azione.id]));
        colpi++; ardenti += braci[azione.id] > 1;
      }
    }
  }
  assert.ok(colpi > 1000 && ardenti > 300, [colpi, ardenti].join());
});

test('nel villaggio c\'è un posto libero per ogni compagno che resta a casa', () => {
  const { MAPPE, mappaDi, caselleChiuse } = require('../grafica/mappe.js'), { riserve } = MAPPE.borgo;
  assert.equal(riserve.length, Object.values(DATI.personaggi).filter(d => d.ruolo !== 'protagonista').length);
  for (let livello = 1; livello <= MAPPE.borgo.livelli; livello++) {
    const chiuse = caselleChiuse(mappaDi('borgo', livello));
    for (const [x, y] of riserve) assert.ok(!chiuse.has(`${x},${y}`), `${x},${y} al livello ${livello}`);
  }
});
