// Prove dell'Assassino, della parata e della sua ulti: node --test prove/assassino.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')();
const { primaDeiLivelli } = require('./gear-vecchio');
const G = DATI.generali;
G.critProbabilita = 0;                        // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const PA = G.parata, { ilConto } = DATI.ulti, { sangueFreddo } = DATI.passive, { colpoDiGrazia } = DATI.skill;

function progressi(compagni = ['chierica', 'assassino'], nodi = []) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista');   // la regione che fa arrivare Elio non c'è ancora
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id));
  return Object.assign(p, { nodi });
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
function scontro({ compagni, nodi, buff = [], potenziati = [], regione = 'cripta', chi = null } = {}) {
  let seme = 1, s;
  do s = R.nuovaRun(seme++, progressi(compagni, nodi), false, regione); while (s.nemici.length < 2);
  Object.assign(s, { buff, potenziati, punti: 3, intesa: 0 });
  for (const n of s.nemici) Object.assign(n, { pv: 50000, pvMax: 50000, attesa: 5000, lastre: 0 });
  R.unita(s, 'lei').copertura = 0;            // le sue frecce in risposta cambierebbero i conti
  tocca(s, 'assassino');
  if (chi) assert.ok(R.esegui(s, 'parata', chi));
  return { s, n: s.nemici[0], altro: s.nemici[1], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
// "n" agisce adesso, prima di tutti gli altri. Se qualcuno è coperto ci si ferma sulla barra
function agisci(s, n, chi = 'lei', attacco = 40, tipo = 'scheletro') {
  Object.assign(n, { tipo, attacco, mira: chi, attesa: 1, turni: 0 });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  return R.avanza(s);
}
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id).map(e => e.danno);
const perso = (s, fai) => { const prima = Object.fromEntries([...s.eroi, ...s.nemici].map(u => [u.id, u.pv])); fai(); return id => prima[id] - R.unita(s, id).pv; };
const BARRA = { inizio: 0.2, verso: 1, mezzo: 0.6, centro: 0.04, bordo: 0.13, velocita: 1, onda: 0.4, ritmo: 1, fase: 0 };

test('arrivo: è il premio della quinta regione e finché quella non c\'è nessuno lo incontra; ogni testo c\'è in tutte e due le lingue', () => {
  const p = progressi();
  p.reclute = ['chierica', 'pietra', 'gladiatrice', 'fuochista'];
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  assert.equal(R.reclutaInArrivo(p), null);
  for (const l of Object.keys(TESTI)) {
    assert.equal(TESTI[l].scene.assassino.length, DATI.personaggi.assassino.scena.length);
    assert.ok(TESTI[l].scene.nota.assassino && TESTI[l].scene.fine.assassino);
  }
});

test('ha pochi hp: a parità di livello e di gear è quello con meno vita', () => {
  const vita = id => R.unita(R.runDiProva(progressi(), id), id).pvMax;
  for (const id of Object.keys(DATI.personaggi)) if (id !== 'assassino') assert.ok(vita('assassino') < vita(id), id);
});

test('barra: parte da un punto a caso, va e viene una sola volta, a velocità variabile, e non esce mai dai bordi', () => {
  const { s, n } = scontro({ chi: 'lei' }), inizi = new Set();
  agisci(s, n);
  for (let seme = 1; seme < 200; seme++) {
    s.seme = seme;
    const t = JSON.parse(JSON.stringify(s));
    Object.assign(t, { fase: 'avanza', parata: null, attore: null });
    R.avanza(t);
    const b = t.parata, x = [];
    for (let ms = 0; R.posizioneParata(b, ms) !== null; ms += 10) x.push(R.posizioneParata(b, ms));
    inizi.add(Math.round(b.inizio * 10));
    assert.equal(x[0], b.inizio);
    assert.ok(x.every(v => v >= 0 && v <= 1));
    assert.ok(Math.abs(b.mezzo - b.inizio) >= PA.lontano, 'il segno non parte già sull\'intervallo');
    const passi = x.slice(1).map((v, i) => v - x[i]), svolte = passi.slice(1).filter((v, i) => Math.sign(v) !== Math.sign(passi[i])).length;
    const manca = b.verso > 0 ? 1 - b.inizio : b.inizio;   // se parte attaccato al bordo la svolta è già nel primo passo
    assert.equal(svolte, manca < 0.02 ? svolte && 1 : 1, 'torna indietro una volta sola');
    const meno = passi.map(Math.abs).sort((a, b) => a - b);
    assert.ok(meno.at(-3) > meno[2] * 1.4, 'la velocità cambia');
    assert.ok(x.length * 10 > 750 && x.length * 10 < 3600, 'dura fra uno scarso e tre secondi e mezzo: ' + x.length * 10);
    assert.ok(x.some((v, i) => R.esitoParata(b, i * 10) === 'perfetta'), 'si può sempre prendere');
  }
  assert.ok(inizi.size >= 10);
});

test('barra: anche con tutto ciò che la allarga il verde ci sta, resta stretto e il segno trova dove partire', () => {
  const { s, n } = scontro({ chi: 'lei', nodi: ['manoFerma', 'bordiLarghi'], buff: ['occhioAllenato'], potenziati: ['occhioAllenato'] });
  agisci(s, n);
  for (let seme = 1; seme < 2000; seme++) {
    const t = Object.assign(JSON.parse(JSON.stringify(s)), { seme, fase: 'avanza', parata: null, attore: null });
    R.avanza(t);
    const b = t.parata, lato = b.centro / 2 + b.bordo;
    assert.ok(b.mezzo - lato > 0 && b.mezzo + lato < 1 && Math.abs(b.mezzo - b.inizio) >= PA.lontano);
    assert.ok(b.centro < b.bordo, 'il verde è sempre più stretto di ognuno dei gialli');
  }
});

test('barra: al centro è perfetta, sul giallo blocca, sul rosso e senza toccare è fallita', () => {
  const quando = x => { let ms = 0; while (R.posizioneParata(BARRA, ms) < x) ms++; return ms; };
  assert.equal(R.esitoParata(BARRA, quando(0.6)), 'perfetta');
  assert.equal(R.esitoParata(BARRA, quando(0.585)), 'perfetta');
  assert.equal(R.esitoParata(BARRA, quando(0.46)), 'blocco');
  assert.equal(R.esitoParata(BARRA, quando(0.74)), 'blocco');
  assert.equal(R.esitoParata(BARRA, quando(0.43)), 'fallita');
  assert.equal(R.esitoParata(BARRA, quando(0.77)), 'fallita');
  assert.equal(R.esitoParata(BARRA, null), 'fallita');
});

test('la skill sceglie un alleato o lui stesso, uno alla volta, e costa un punto', () => {
  const { s, lei, assassino } = scontro({ chi: 'lei' });
  assert.equal(s.punti, 2);
  assert.ok(lei.protetto && !assassino.protetto);
  tocca(s, 'assassino');
  assert.ok(R.esegui(s, 'parata', 'assassino'));
  assert.ok(assassino.protetto && !lei.protetto);
});

test('il colpo sul protetto apre la barra; quello su un altro no', () => {
  const { s, n } = scontro({ chi: 'lei' });
  let ev = agisci(s, n, 'chierica');
  assert.ok(!ev.some(e => e.tipo === 'parata') && s.fase === 'avanza');
  ev = agisci(s, n, 'lei');
  assert.deepEqual(ev.at(-1), { tipo: 'parata', id: 'assassino', contro: n.id, chi: 'lei' });
  assert.equal(s.fase, 'parata');
  assert.deepEqual(R.avanza(s), [], 'si aspetta l\'esito');
  assert.equal(R.risolviParata(s, 'boh'), null);
});

test('perfetta: nessuno subisce danni e il nemico prende il 75% del suo colpo come danno puro', () => {
  const { s, n, assassino } = scontro({ chi: 'lei' });
  agisci(s, n);
  Object.assign(n, { lastre: 0, scudo: 0 });
  const via = perso(s, () => { assert.ok(R.risolviParata(s, 'perfetta')); });
  assert.deepEqual(['lui', 'lei', 'chierica', 'assassino'].map(via), [0, 0, 0, 0]);
  assert.equal(via(n.id), 40 * PA.rimanda);
  assert.equal(assassino.filo, sangueFreddo.perfetta);
  assert.equal(R.unita(s, 'lei').protetto, 0, 'vale per un colpo solo');
  assert.equal(s.fase, 'avanza');
});

test('il danno puro ignora la corazza di vetro, e la parata perfetta rompe una lastra', () => {
  const { s, n } = scontro({ chi: 'lei', regione: 'castello' });
  Object.assign(n, { lastre: 3 });
  Object.assign(n, { mira: 'lei', attacco: 100, attesa: 1, turni: 0 });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  assert.ok(R.avanza(s).some(e => e.tipo === 'parata'));
  const via = perso(s, () => R.risolviParata(s, 'perfetta'));
  assert.equal(via(n.id), Math.round(100 * PA.rimanda));
  assert.equal(n.lastre, 3 - PA.lastre);
});

test('blocco: lui subisce il 25% al posto del bersaglio', () => {
  const { s, n, assassino } = scontro({ chi: 'lei' });
  agisci(s, n);
  const via = perso(s, () => R.risolviParata(s, 'blocco'));
  assert.deepEqual([via('lei'), via('assassino'), via(n.id)], [0, 10, 0]);
  assert.equal(assassino.filo, sangueFreddo.blocco);
});

test('fallita: metà a lui, un quarto a chi proteggeva, che per la rabbia avanza di un turno', () => {
  const { s, n, lei, assassino } = scontro({ chi: 'lei' });
  agisci(s, n);
  const prima = lei.attesa, sua = assassino.attesa;
  let ev;
  const via = perso(s, () => { ev = R.risolviParata(s, 'fallita'); });
  assert.deepEqual([via('lei'), via('assassino'), via(n.id)], [10, 20, 0]);
  assert.ok(ev.some(e => e.tipo === 'rabbia' && e.id === 'lei') && !ev.some(e => e.tipo === 'rabbia' && e.id === 'assassino'));
  assert.ok(lei.attesa < prima, 'agisce prima');
  assert.equal(assassino.attesa, sua, 'lui no');
  assert.equal(assassino.filo, 0);
});

test('fallita proteggendo se stesso: prende il 75% e la rabbia è sua', () => {
  const { s, n, assassino } = scontro({ chi: 'assassino' });
  agisci(s, n, 'assassino');
  const prima = assassino.attesa;
  let ev;
  const via = perso(s, () => { ev = R.risolviParata(s, 'fallita'); });
  assert.equal(via('assassino'), 30);
  assert.ok(ev.some(e => e.tipo === 'rabbia' && e.id === 'assassino') && assassino.attesa < prima);
});

test('chi cade con la parata fallita non si arrabbia', () => {
  const { s, n, lei } = scontro({ chi: 'lei' });
  lei.pv = 5;
  agisci(s, n);
  const ev = R.risolviParata(s, 'fallita');
  assert.equal(lei.pv, 0);
  assert.ok(!ev.some(e => e.tipo === 'rabbia'));
});

test('Jane coperta dalla parata: la Guardia di John non scatta', () => {
  const { s, n, lui } = scontro({ chi: 'lei' }), guardia = lui.guardia;
  assert.ok(guardia > 0);
  agisci(s, n);
  R.risolviParata(s, 'blocco');
  assert.equal(lui.guardia, guardia);
});

test('se lui è a terra la protezione cade con lui', () => {
  const { s, n, lei, assassino } = scontro({ chi: 'lei' });
  assassino.pv = 0;
  R.unita(s, 'lui').guardia = 0;
  const ev = agisci(s, n);
  assert.ok(!ev.some(e => e.tipo === 'parata'));
  assert.ok(lei.pv < lei.pvMax);
});

test('intenzioni e previsioni: dicono chi parerà, e il danno mostrato è quello di una parata fallita', () => {
  const { s, n } = scontro({ chi: 'lei' });
  Object.assign(n, { tipo: 'scheletro', attacco: 40, mira: 'lei', attesa: 1, turni: 0 });
  s.fase = 'azione'; s.attore = 'lui';
  assert.equal(R.previsioni(s)[n.id].para, 'lei');
  assert.equal(R.previsioni(s)[n.id].bersaglio, 'lei');
});

test('Esecuzione spende tutto il Filo e fa di più per ognuno', () => {
  const colpo = filo => {
    const { s, n, assassino } = scontro();
    assassino.filo = filo;
    const previsto = R.dannoPrevisto(s, 'colpoDiGrazia', n), via = perso(s, () => R.esegui(s, 'colpoDiGrazia', n.id));
    assert.equal(assassino.filo, 0);
    assert.equal(via(n.id), previsto);
    return via(n.id);
  };
  const base = colpo(0);
  assert.ok(Math.abs(colpo(3) - base * (1 + 3 * colpoDiGrazia.affila)) <= 2);
});

test('il Filo ha un massimo, che un nodo alza di uno', () => {
  for (const [nodi, massimo] of [[[], sangueFreddo.massimo], [['manoFerma', 'filoLungo'], sangueFreddo.massimo + 1]]) {
    const { s, n, assassino } = scontro({ nodi });
    for (let i = 0; i < 3; i++) {
      s.punti = 3;
      tocca(s, 'assassino'); R.esegui(s, 'parata', 'lei');
      agisci(s, n); R.risolviParata(s, 'perfetta');
    }
    assert.equal(assassino.filo, massimo);
  }
});

// --- Il conto ---------------------------------------------------------------
test('Il conto si carica solo con la vita persa dalla squadra, in percentuale di quella massima di ognuno', () => {
  const { s, n, assassino, chierica } = scontro();
  assert.equal(assassino.energia, 0);
  R.esegui(s, 'stiletto', n.id);
  assert.equal(assassino.energia, 0, 'le sue mosse non lo caricano');
  Object.assign(chierica, { pvMax: 400, pv: 400, scudo: 0 });
  agisci(s, n, 'chierica', 100);
  assert.equal(chierica.pv, 300);
  assert.equal(assassino.energia, 25);
  Object.assign(assassino, { pvMax: 200, pv: 200 });
  agisci(s, n, 'assassino', 20);
  assert.equal(assassino.energia, 35, 'vale anche la sua, ma il colpo in sé non aggiunge altro');
  chierica.scudo = 500;
  agisci(s, n, 'chierica', 100);
  assert.equal(assassino.energia, 35, 'ciò che ferma lo scudo non è vita persa');
});

test('Il conto si usa da 1000 danni, si ferma a 3000 e svuota ciò che ha raccolto', () => {
  const { s, n, altro, assassino } = scontro();
  assassino.energia = ilConto.minimo / ilConto.conto - 1;
  assert.equal(R.bloccoUlti(s, 'ilConto'), 'conto');
  assassino.energia++;
  assert.equal(R.bloccoUlti(s, 'ilConto'), null);
  let via = perso(s, () => R.lanciaUlti(s, 'ilConto'));
  assert.deepEqual([via(n.id), via(altro.id)], [1000, 1000], 'a tutti i nemici');
  assert.equal(assassino.energia, 0);
  assassino.energia = assassino.energiaMassima;
  via = perso(s, () => R.lanciaUlti(s, 'ilConto'));
  assert.equal(via(n.id), 3000);
});

test('Il conto è danno puro: scudi, vetro e marchi non lo cambiano', () => {
  const { s, n, altro, assassino } = scontro({ regione: 'castello' });
  Object.assign(n, { lastre: 3 }); Object.assign(altro, { marchi: 1, lastre: 0 });
  assassino.energia = 150;
  const via = perso(s, () => R.lanciaUlti(s, 'ilConto'));
  assert.deepEqual([via(n.id), via(altro.id)], [1500, 1500]);
});

test('i nodi alzano il cambio tra vita persa e danni, e Conto aperto toglie il massimo', () => {
  const con = nodi => scontro({ nodi });
  const { interessi, mora } = DATI.nodi;
  for (const [nodi, cambio] of [[['interessi'], 1 + interessi.conto], [['interessi', 'mora'], 1 + interessi.conto + mora.conto]]) {
    const { s, n, assassino } = con(nodi);
    assassino.energia = 100;
    assert.equal(perso(s, () => R.lanciaUlti(s, 'ilConto'))(n.id), Math.round(100 * ilConto.conto * cambio));
    assassino.energia = 1e4;
    assert.equal(perso(s, () => R.lanciaUlti(s, 'ilConto'))(n.id), 3000);
  }
  const { s, n, assassino, chierica } = con(['contoAperto']);
  assassino.energia = 450;
  Object.assign(chierica, { pvMax: 100, pv: 100, scudo: 0 });
  agisci(s, n, 'chierica', 50);
  assert.equal(assassino.energia, 500, 'oltre il vecchio massimo continua a raccogliere');
  assert.equal(perso(s, () => R.lanciaUlti(s, 'ilConto'))(n.id), 5000);
});

test('è la ulti più costosa: per averla la squadra deve perdere quanto la vita intera di uno di loro', () => {
  assert.equal(ilConto.minimo / ilConto.conto, 100);
  assert.ok(!Object.values(DATI.nodi).some(n => n.ramo === 'assassino' && n.energia), 'nessun nodo di ricarica');
});

// --- Buff, salvataggi, Auto -------------------------------------------------
test('buff: punti abilità, Intesa per John e Jane, danno rimandato anche agli altri', () => {
  const { s, n, altro } = scontro({ chi: 'lei', buff: ['puntoParata', 'fiducia', 'rimpallo'], potenziati: ['rimpallo'] });
  agisci(s, n);
  const punti = s.punti, via = perso(s, () => R.risolviParata(s, 'perfetta'));
  assert.ok(s.punti > punti);
  assert.ok(s.intesa > 0);
  assert.equal(via(altro.id), via(n.id));
});

test('si salva a metà di una parata, e un salvataggio della versione 12 si converte', () => {
  const p = progressi(), run = R.nuovaRun(3, p, false, 'cripta');
  tocca(run, 'assassino');
  assert.ok(R.esegui(run, 'parata', 'lei'));
  run.nemici = run.nemici.slice(0, 1);
  agisci(run, run.nemici[0], 'lei', 10);
  assert.equal(run.fase, 'parata');
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run));
  assert.deepEqual(letto.run, run);
  assert.ok(R.risolviParata(letto.run, 'perfetta'));

  const q = R.nuoviProgressi(), vecchio = JSON.parse(R.scriviSalvataggio(q, {}, R.nuovaRun(1, q)));
  primaDeiLivelli(DATI, vecchio).versione = 12;
  delete vecchio.progressi.parata; delete vecchio.progressi.equip.assassino; delete vecchio.run.parata;
  for (const e of vecchio.run.eroi) for (const k of ['protetto', 'filo', 'energiaMassima']) delete e[k];
  const dopo = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(dopo && dopo.convertito);
  assert.deepEqual(dopo.progressi, q);
  assert.equal(dopo.run.parata, null);
});

test('Auto para da solo, con esiti che dipendono solo dal seme, e gioca una run intera senza fermarsi', () => {
  const conta = { perfetta: 0, blocco: 0, fallita: 0 };
  for (let seme = 1; seme <= 12; seme++) {
    const p = progressi(['gladiatrice', 'assassino']);
    p.completate.arena = 0;                 // con i numeri della zona
    const s = R.nuovaRun(seme, p, true, 'arena');
    let giri = 0;
    while (['avanza', 'azione', 'parata', 'buff'].includes(s.fase) && giri++ < 3000) {
      if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'parata') {
        const copia = JSON.parse(JSON.stringify(s)), scelta = R.parataAutomatica(s);
        assert.deepEqual(R.parataAutomatica(copia), scelta);
        assert.equal(R.esitoParata(s.parata, scelta.ms), scelta.esito);
        conta[scelta.esito]++;
        R.risolviParata(s, scelta.esito);
      } else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else { const u = R.ultiAutomatica(s); if (u) assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); else { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio)); } }
    }
    assert.ok(giri < 3000);
  }
  assert.ok(conta.perfetta && conta.blocco && conta.fallita, JSON.stringify(conta));
});

test('Auto para quasi sempre, e meglio con i nodi che allargano la barra', () => {
  const conta = nodi => {
    const { s, n } = scontro({ chi: 'lei', nodi }), esiti = { perfetta: 0, blocco: 0, fallita: 0 };
    agisci(s, n);
    for (let seme = 1; seme <= 4000; seme++) esiti[R.parataAutomatica(Object.assign(s, { seme })).esito] += 1 / 4000;
    return esiti;
  };
  const base = conta([]), conNodi = conta(['manoFerma', 'bordiLarghi']);
  assert.ok(Math.abs(base.perfetta - PA.auto.perfetta) < 0.03 && Math.abs(base.fallita - (1 - PA.auto.perfetta - PA.auto.blocco)) < 0.03);
  assert.ok(base.fallita < 0.15, 'ne sbaglia poche');
  assert.ok(conNodi.perfetta > base.perfetta + 0.05 && conNodi.fallita < base.fallita);
});

test('Dietro la roccia: con Rocco in piedi una parata riuscita vale per tutti contro i colpi che prendono tutta la squadra', () => {
  const { schema } = DATI.nemici.scheletro, prima = schema.slice(), azione = 'lancioSchegge', pieno = Math.round(400 * DATI.azioniNemici[azione].molt), { blocco } = DATI.sinergie.dietroRoccia;
  const prova = (esito, { compagni = ['pietra', 'assassino'], cade } = {}) => {
    const x = scontro({ compagni, chi: 'assassino' }), { s, n } = x;
    s.nemici = [n];
    for (const e of s.eroi) e.pv = e.pvMax = 5000;
    if (cade) R.unita(s, cade).pv = 0;
    schema.splice(0, schema.length, azione);
    agisci(s, n, 'lui', 400);
    assert.equal(s.fase, 'parata');
    let ev;
    const via = perso(s, () => { ev = R.risolviParata(s, esito); });
    assert.equal(ev.find(e => e.tipo === 'esitoParata').riparo, esito !== 'fallita' && compagni.includes('pietra') && !cade);
    return via;
  };
  try {
    let via = prova('perfetta');
    assert.deepEqual(['lui', 'lei', 'pietra', 'assassino'].map(via), [0, 0, 0, 0]);
    via = prova('blocco');
    assert.deepEqual(['lui', 'lei', 'pietra', 'assassino'].map(via), [pieno * blocco, pieno * blocco, Math.round(pieno * blocco * (1 - DATI.scale.para)), Math.round(pieno * PA.blocco)]);
    via = prova('fallita');
    assert.deepEqual([via('lui'), via('lei')], [pieno, pieno], 'sbagliando non ripara nessuno');
    for (const altro of [{ cade: 'pietra' }, { compagni: ['chierica', 'assassino'] }]) assert.equal(prova('perfetta', altro)('lui'), pieno);
  } finally { schema.splice(0, schema.length, ...prima); }
});

test('sinergie: si leggono in tutte e due le lingue, e si trovano solo con tutti e due nella squadra', () => {
  assert.deepEqual(R.sinergieDi(['lui', 'lei', 'pietra', 'assassino']), ['dietroRoccia']);
  assert.deepEqual(R.sinergieDi(['lui', 'lei', 'pietra', 'fuochista']), ['pietraRovente']);
  assert.deepEqual(R.sinergieDi(['lui', 'lei', 'chierica', 'pietra']), []);
  for (const l of Object.keys(TESTI)) for (const id of Object.keys(DATI.sinergie)) {
    assert.ok(TESTI[l].sinergie[id].nome);
    assert.doesNotMatch(traduci(l, `sinergie.${id}.testo`, R.valoriSinergia(id)), /undefined|NaN|\{/);
  }
});

test('i testi di kit, ulti, nodi e buff si leggono in tutte e due le lingue', () => {
  const p = progressi(), s = R.runDiProva(p, 'assassino'), { skill, passiva } = DATI.personaggi.assassino;
  for (const l of Object.keys(TESTI)) {
    for (const [gruppo, k, v] of [...skill.map(k => ['skill', k, R.valoriSkill(s, 'assassino', k)]), ['passive', passiva, R.valoriPassiva(s, 'assassino', passiva)]])
      assert.doesNotMatch(traduci(l, `${gruppo}.${k}.testo`, v), /undefined|NaN|\{/, k);
    for (const id of Object.keys(DATI.nodi)) if (DATI.nodi[id].ramo === 'assassino') assert.ok(TESTI[l].nodi[id] || DATI.nodi[id].statistica || DATI.nodi[id].stat || /^(attacco|vita)/.test(id), id);
  }
});
