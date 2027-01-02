// La regola di ogni boss: chi la rispetta ha un premio, chi la ignora paga sempre di più fino a un tetto, e il primo errore da solo non fa cadere. node --test prove/regola-boss.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali, ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio);
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const BOSS = { re: 'cripta', colosso: 'fucina', campionessa: 'arena', regina: 'castello', astronoma: 'osservatorio', impresario: 'teatro', giudice: 'tribunale', giardiniera: 'giardino', custode: 'pozzo', padrona: 'casa' };
const COMPAGNI = ['chierica', 'pietra', 'fuochista', 'gladiatrice', 'assassino'], SEI = ['juan', 'vera', 'marina', 'selva', 'tullio', 'nerina'];
const regola = n => DATI.nemici[n.tipo ?? n].regola, copia = x => JSON.parse(JSON.stringify(x));

// Chi arriva in quella zona la prima volta. finite: con tutte le zone già finite
function progressi(zona, finite = false) {
  const p = R.nuoviProgressi(), dopo = finite ? [] : ZONE.slice(ZONE.indexOf(zona)), capi = dopo.flatMap(r => R.pianiDi(r)).flatMap(x => (x.gruppi || []).flatMap(g => g.nemici));
  for (const id in p.completate) p.completate[id] = dopo.includes(id) ? 0 : 1;
  for (const id in p.vinti) p.vinti[id] = capi.includes(id) ? 0 : 1;
  if (p.completate.tribunale) { Object.assign(p, { oro: 1e6, quest: 3 }); require('./carica').sede(R, p); for (const id of SEI) assert.ok(R.arruola(p, id), id); }
  for (const id of COMPAGNI.slice(0, finite ? 5 : [0, 1, 3, 4, 4, 5, 5, 5, 5, 5][ZONE.indexOf(zona)])) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const id in p.livelli) p.livelli[id] = DATI.regioni[zona].livelloMassimo || 35;
  return p;
}
// Il boss al suo piano, appena entrati, con la squadra al completo
function alBoss(tipo, { finite = false, seme = 1, zona = BOSS[tipo], p = progressi(zona, finite), piano = R.pianiDi(zona).length } = {}) {
  const s = R.iniziaRun(p, seme, false, zona);
  Object.assign(s, { piano: piano - 1, fase: 'riposo', strade: [], buff: [], conto: undefined });
  while (s.fase === 'riposo') R.riposa(s, 'cura');
  if (s.fase === 'schieramento') R.entraMeta(s);
  const n = s.nemici.find(x => x.tipo === tipo);
  assert.ok(n, `${tipo}: ${s.piano} ${s.fase}`);
  return { p, s, n };
}
const ombra = (tipo, volte = 1) => { const s = R.iniziaOmbra(progressi(BOSS[tipo] || 'cripta', true), 1, tipo, null, volte); return { s, n: s.nemici[0] }; };
const intero = s => { for (const e of s.eroi) if (!e.preso && !e.panca) e.pv = e.pvMax; };
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 3; for (const e of s.eroi) e.ultima = ''; };
const usa = (s, chi, skill, b) => { tocca(s, chi); const ev = R.esegui(s, skill, b.id); assert.ok(ev, skill); return ev; };
// Tocca a quel nemico, con quella mossa e la squadra tutta in piedi e senza ripari
function colpo(s, n, azione) {
  const d = DATI.nemici[n.tipo], schema = [d.schema, d.fase2?.schema, ...(d.atti || [])];
  for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500;
  for (const e of s.eroi) Object.assign(e, { guardia: 0, copertura: 0, protetto: 0, provoca: 0, granito: 0, scudo: 0 });
  n.attesa = 0; s.fase = 'avanza'; s.attore = null; s.parata = s.contro = null;
  const salva = schema.map(x => x && [...x]);
  for (const x of schema) x?.fill(azione);
  try { return { previsto: R.previsioni(s)[n.id], ev: R.avanza(s) }; } finally { schema.forEach((x, i) => x?.splice(0, x.length, ...salva[i])); }
}
const danni = (ev, dopo = 'azioneNemico') => ev.slice(Math.max(0, ev.findIndex(e => e.tipo === dopo))).filter(e => e.tipo === 'danno');
const premi = (ev, n) => ev.filter(e => e.tipo === 'premioRegola' && e.id === n.id).length;
const tolto = (ev, n) => ev.filter(e => e.tipo === 'danno' && e.id === n.id && e.premio).reduce((t, e) => t + e.valore, 0);
const finiti = (x, dove = 's') => { if (typeof x === 'number') assert.ok(Number.isFinite(x), dove); else if (x && typeof x === 'object') for (const k in x) finiti(x[k], `${dove}.${k}`); };

const diRibalta = new Set(Object.keys(DATI.regioni).filter(R.rovescia).flatMap(R.nemiciDi));   // lì sotto le regole sono altre, e le provano le ribalta-*.js
// --- Per tutti ---
test('ogni boss ha una regola, i numeri salgono fino a un tetto, e il suo premio c\'è', () => {
  for (const [tipo, d] of Object.entries(DATI.nemici).filter(([id, d]) => d.regola && !diRibalta.has(id))) {
    const { id, premio, pena, errore } = d.regola;
    assert.ok(d.capo && id, tipo);
    if (id === 'debiti') assert.ok(d.regola.calma > 0 && d.regola.calma < 1, tipo); else assert.ok(Object.values(premio).every(x => x > 0), tipo);
    if (pena) assert.ok(pena.parte >= pena.tutti && pena.tutti > 0 && pena.massimo >= 2 && Number.isInteger(pena.massimo), tipo);
    if (errore) assert.ok(errore.da > 0 && errore.passo > 0 && errore.tetto > errore.da, tipo);
  }
  for (const tipo of Object.keys(BOSS)) {
    const { s, n } = alBoss(tipo), punto = R.regolaAttiva(s, n);
    assert.equal(punto?.id, regola(n).id, tipo);
    finiti(punto, tipo);
    assert.ok(punto.tetto > 0 && punto.costa > 0, tipo);
    assert.equal(punto.errori, 0, `${tipo}: si comincia puliti`);
  }
});
test('una regola non azzera mai un colpo: senza scudo qualcosa passa sempre', () => {
  for (const tipo of Object.keys(BOSS)) {
    const { s, n } = alBoss(tipo), peggio = { re: () => { for (let i = 0; i < 2; i++) s.nemici.push({ ...n, id: 'e' + i, tipo: 'scheletro', evocato: true }); }, campionessa: () => { s.favore = -G.favore.massimo; } };
    peggio[tipo]?.();
    n.scudo = 0;
    tocca(s, 'lui');
    const previsto = R.dannoPrevisto(s, 'fendente', n), prima = n.pv;
    assert.ok(previsto > 0, tipo);
    R.esegui(s, 'fendente', n.id);
    assert.ok(prima - n.pv >= previsto, tipo);
  }
});
test('due boss diversi nella stessa stanza: ognuno conta solo gli errori della sua regola', () => {
  for (const [tipo, sbaglia, ignaro] of [['regina', s => usa(s, 'lui', 'affondo', s.nemici[0]), 'colosso'], ['astronoma', s => usa(s, 'lui', 'affondo', s.nemici[0]), 'regina'], ['impresario', s => usa(s, 'lui', 'affondo', s.nemici[0]), 'giudice'], ['campionessa', s => { s.favore = -2; }, 'custode']]) {
    const { s, n } = alBoss(tipo), altro = { ...copia(alBoss(ignaro).n), id: 'altro' };
    s.nemici.push(altro);
    if (tipo === 'impresario') n.posa = 1;
    sbaglia(s);
    assert.ok(!altro.errori, `${ignaro} non c'entra con ${tipo}`);
    assert.ok(R.regolaAttiva(s, n).errori > 0, tipo);
    finiti([s.nemici, s.eroi], tipo);
  }
});
test('contro le ombre affrontate più volte insieme il premio vale una barra di una volta sola', () => {
  for (const volte of [1, 3]) {
    const { s, n } = ombra('astronoma', volte), vita = R.unaVita(n);
    n.scudo = 1;
    const ev = usa(s, 'lui', 'affondo', n);
    assert.equal(premi(ev, n), 1);
    assert.equal(tolto(ev, n), Math.round(vita * regola(n).premio.parte), `${volte}`);
    assert.equal(R.regolaAttiva(s, n).premio.parte, Math.round(regola(n).premio.parte / volte * 1000) / 10);
  }
});

// --- Re, Colosso e Campionessa: la pena sta nei loro colpi ---
// Come si ignora la regola, e come si rispetta
const PENE = {
  re: { ignora: s => { if (!s.nemici.some(x => x.evocato)) s.nemici.push({ ...copia(s.nemici[0]), id: 'e1', tipo: 'scheletro', evocato: true, pv: 1e6, pvMax: 1e6, attesa: 900 }); }, rispetta: s => { s.nemici = s.nemici.filter(x => !x.evocato); } },
  colosso: { ignora: (s, n) => { n.calore = 2; }, rispetta: (s, n) => { n.calore = 0; } },
  campionessa: { quanti: true, ignora: (s, n, quanti = 1) => { s.favore = -Math.min(quanti, G.favore.massimo); }, rispetta: s => { s.favore = 0; } },
};
for (const [guardiano, boss] of [['guardiano', 're'], ['capomastro', 'colosso'], ['beniamino', 'campionessa']]) PENE[guardiano] = PENE[boss];
test('Re, Colosso, Campionessa e i loro guardiani: ogni colpo toglie in più, sempre di più, fino al tetto', () => {
  for (const [tipo, { ignora, rispetta }] of Object.entries(PENE)) for (const [azione, quale] of [['mazzata', 'parte'], ['bordata', 'tutti']]) {
    const boss = { guardiano: 're', capomastro: 'colosso', beniamino: 'campionessa' }[tipo] || tipo, { s, n } = alBoss(boss), { pena } = regola(tipo);
    Object.assign(n, { tipo, mira: 'lui', attacco: 1, pv: n.pvMax }); n.sfida = 0;
    const lui = s.eroi[0], misura = quanti => {
      quanti ? ignora(s, n, quanti) : rispetta(s, n);
      intero(s); n.mira = 'lui'; n.sfida = 1;
      const { previsto, ev } = colpo(s, n, azione), d = danni(ev).find(x => x.id === 'lui');
      assert.equal((previsto.colpi?.find(c => c.id === 'lui') || previsto).danno, d.valore, `${tipo} ${azione} ${quanti}: la previsione è esatta`);
      return d.valore;
    };
    const senza = misura(0), piu = [1, 2, 3, 4, 5, 6].map(misura);
    const attesa = Math.round(lui.pvMax * pena[quale]);
    const scarti = piu.slice(1).map((x, i) => x - piu[i]);
    assert.ok(piu[0] > senza, `${tipo} ${azione}: il primo errore si sente`);
    for (let i = 0; i < scarti.length; i++) if (i + 1 < pena.massimo) assert.ok(scarti[i] >= attesa * 0.75, `${tipo} ${azione}: cresce ${piu}`); else assert.ok(Math.abs(scarti[i]) <= Math.max(2, attesa * 0.01), `${tipo} ${azione}: si ferma ${piu}`);
    assert.equal(misura(0), senza, `${tipo} ${azione}: rispettata, torna come prima`);
  }
});
test('Re, Colosso e Campionessa: il primo errore non fa cadere chi senza sarebbe rimasto in piedi', () => {
  for (const [tipo, { ignora }] of Object.entries(PENE)) for (const [azione, quale] of [['mazzata', 'parte'], ['bordata', 'tutti']]) {
    const { s, n } = alBoss({ guardiano: 're', capomastro: 'colosso', beniamino: 'campionessa' }[tipo] || tipo), [lui] = s.eroi, pena = Math.round(lui.pvMax * regola(tipo).pena[quale]);
    Object.assign(n, { tipo, attacco: 1 });
    const colpito = pv => { ignora(s, n, 1); intero(s); lui.pv = pv; Object.assign(n, { errori: 0, mira: 'lui', sfida: 1 }); return danni(colpo(s, n, azione).ev).find(x => x.id === 'lui').valore; };
    const valore = colpito(lui.pvMax * 10);
    colpito(valore - pena + 1);               // senza la pena gli resterebbe un punto vita
    assert.equal(lui.pv, 1, `${tipo} ${azione}`);
  }
});
test('Re: caduto l\'ultimo aiutante resta scoperto e gli errori si azzerano', () => {
  const { s, n } = alBoss('re');
  PENE.re.ignora(s); n.errori = 2;
  const e = s.nemici.find(x => x.evocato); e.pv = 1;
  const coperto = R.dannoPrevisto((tocca(s, 'lui'), s), 'affondo', n);
  assert.deepEqual(R.premioPrevisto(s, 'fendente', [e]).map(x => [x.id, x.regola]), [[n.id, 'corte']]);
  assert.equal(premi(usa(s, 'lui', 'fendente', e), n), 1);
  assert.deepEqual([n.errori, n.esposto], [0, regola(n).premio.esposto]);
  tocca(s, 'lui');
  assert.ok(R.dannoPrevisto(s, 'affondo', n) > coperto / DATI.nemici.re.riduzioneConEvocati * 0.99);
});
test('Colosso: raffreddarlo quando è caldo toglie una parte della barra, una volta per scaldata', () => {
  const { s, n } = alBoss('colosso');
  Object.assign(n, { calore: 3, errori: 2 });
  tocca(s, 'lei');
  const [p] = R.premioPrevisto(s, 'frecciaGelida', [n]), ev = usa(s, 'lei', 'frecciaGelida', n);
  assert.equal(premi(ev, n), 1);
  assert.equal(tolto(ev, n), Math.round(n.pvMax * regola(n).premio.parte));
  assert.equal(p.danno, tolto(ev, n));
  assert.deepEqual([n.errori, n.esposto > 0], [0, true]);
  assert.equal(premi(usa(s, 'lei', 'frecciaGelida', n), n), 0, 'da freddo non c\'è premio');
});
test('Campionessa: l\'Ovazione le toglie una parte della barra; i colpi passano secondo il pubblico', () => {
  const { s, n } = alBoss('campionessa'), F = G.favore, passa = favore => { s.favore = favore; tocca(s, 'lui'); return R.dannoPrevisto(s, 'affondo', n); };
  const quanto = Array.from({ length: 2 * F.massimo + 1 }, (_, i) => passa(i - F.massimo));
  assert.ok(quanto.every((x, i) => x > 0 && (!i || x >= quanto[i - 1])), quanto.join());
  Object.assign(s, { favore: F.massimo - 1 }); Object.assign(n, { sbilanciato: 1 });
  tocca(s, 'lei');
  const ev = R.esegui(s, 'freccia', n.id);
  assert.equal(premi(ev, n), ev.filter(e => e.tipo === 'ovazione').length);
  assert.equal(premi(ev, n), 1);
  assert.equal(tolto(ev, n), Math.round(n.pvMax * regola(n).premio.parte));
});

// --- Regina e Astronoma: l'errore è il colpo forte ---
test('Regina: ogni colpo forte sul vetro costa di più fino al tetto e non fa cadere; il vetro caduto pulito dà il premio', () => {
  const { s, n } = alBoss('regina'), [lui] = s.eroi, { da, passo, tetto } = regola(n).errore;
  for (let i = 0; i < 6; i++) {
    intero(s); n.pv = n.pvMax; n.lastre = 9;
    const [previsto] = R.rimbalzo((tocca(s, 'lui'), s), 'affondo', [n]), ev = usa(s, 'lui', 'affondo', n), d = ev.find(e => e.tipo === 'danno' && e.id === 'lui');
    assert.equal(d.valore, Math.round(lui.pvMax * Math.min(tetto, da + passo * i)), `errore ${i + 1}`);
    assert.equal(previsto.danno, d.valore);
  }
  lui.pv = 5; usa(s, 'lui', 'affondo', n);
  assert.ok(lui.pv >= 1, 'le schegge lasciano sempre almeno un punto vita');
  for (const sporco of [true, false]) {
    intero(s); Object.assign(n, { pv: n.pvMax, lastre: 1, sporco, errori: 0 }); for (const e of s.eroi) e.pv = 1;
    const vere = DATI.generali.critProbabilita; DATI.generali.critProbabilita = 1;
    const ev = usa(s, 'lei', 'freccia', n); DATI.generali.critProbabilita = vere;
    assert.equal(n.lastre, 0);
    assert.equal(premi(ev, n), +!sporco, `sporco ${sporco}`);
    assert.equal(tolto(ev, n), sporco ? 0 : Math.round(n.pvMax * regola(n).premio.parte));
    for (const e of s.eroi) assert.equal(e.pv, sporco ? 1 : 1 + Math.round(e.pvMax * regola(n).premio.cura), e.id);
  }
});
const alGuardiano = (tipo, zona, altro) => alBoss(tipo, { zona, piano: 5, ...altro }), orologiaio = altro => alGuardiano('orologiaio', 'osservatorio', altro);
for (const [chi, entra] of [['Astronoma', () => alBoss('astronoma')], ['Orologiaio', orologiaio]]) test(`${chi}: la luce che torna costa di più a ogni colpo forte retto, fino al tetto; rotto lo scudo c'è il premio, e ogni volta`, () => {
  const { s, n } = entra(), { da, passo, tetto } = regola(n).errore, pieno = n.scudo;
  for (let i = 0; i < 5; i++) {
    intero(s); n.scudo = pieno; for (const e of s.eroi) e.scudo = 0;
    const previsto = R.riverberoPrevisto((tocca(s, 'lui'), s), 'affondo', [n]), ev = usa(s, 'lui', 'affondo', n);
    for (const e of s.eroi) { const d = ev.find(x => x.tipo === 'danno' && x.id === e.id); assert.equal(d.valore, Math.round(e.pvMax * Math.min(tetto, da + passo * i)), `errore ${i + 1}`); assert.equal(previsto.find(x => x.id === e.id).danno, d.valore); assert.ok(e.pv > 0); }
  }
  n.scudo = pieno; for (const e of s.eroi) e.pv = 3;
  usa(s, 'lui', 'affondo', n);
  assert.ok(s.eroi.every(e => e.pv >= 1), 'la luce lascia sempre almeno un punto vita');
  for (let i = 0; i < 2; i++) { n.scudo = 1; n.pv = n.pvMax; const ev = usa(s, 'lui', 'affondo', n); assert.equal(premi(ev, n), 1); assert.equal(tolto(ev, n), Math.round(n.pvMax * regola(n).premio.parte)); }
});

test('Orologiaio: la regola dell\'Astronoma in piccolo, scudo compreso, e sul trono non ce l\'ha', () => {
  const { s, n } = orologiaio(), k = regola('orologiaio'), boss = regola('astronoma'), D = DATI.nemici;
  assert.equal(k.id, boss.id);
  assert.ok(k.errore.da < boss.errore.da && k.errore.passo < boss.errore.passo && k.errore.tetto < boss.errore.tetto && k.premio.parte < boss.premio.parte && D.orologiaio.cupola < D.astronoma.cupola);
  const punto = R.regolaAttiva(s, n);
  assert.deepEqual([punto.id, punto.errori, punto.costa, punto.costaMassima, punto.premio.parte, punto.scudo, punto.massimo], ['luce', 0, k.errore.da * 100, k.errore.tetto * 100, k.premio.parte * 100, n.scudo, R.scudoMassimo(s, n)]);
  assert.equal(n.pvMax, Math.round(D.orologiaio.vita * D.orologiaio.conScudo * (DATI.regioni.osservatorio.forza.vita * (R.pianiDi('osservatorio')[4].torre?.vita ?? 1))), 'lo scudo se lo paga con un po\' di vita');
  assert.deepEqual(R.misureDi('orologiaio').pv, [n.pvMax, n.pvMax], 'e il bestiario dice la stessa vita');
  for (const [dove, x] of [['torre', alBoss('astronoma')], ['zona finita', alBoss('astronoma', { finite: true })], ['ombra', ombra('astronoma')], ['tre ombre', ombra('astronoma', 3)]]) {
    const intera = Math.round(D.orologiaio.vita * R.gruppo(x.s, 'orologiaio').vita);
    Object.assign(x.n, { scudo: 0, pv: 1 }); usa(x.s, 'lui', 'fendente', x.n);
    const [g] = x.s.nemici;
    assert.deepEqual([g.tipo, g.scudo, R.scudoMassimo(x.s, g), R.regolaAttiva(x.s, g)], ['orologiaio', 0, 0, null], dove);
    assert.equal(g.pvMax, Math.round(intera * D.astronoma.trono.vita) * (x.s.volte || 1), `${dove}: la vita è quella di sempre`);
    for (let turno = 0; turno < 4; turno++) { g.turni = turno; assert.notEqual(R.intenzione(x.s, g).tipo, 'salda', `${dove}: non rialza niente`); }
    const prima = x.s.eroi.map(e => e.pv), ev = usa(x.s, 'lui', 'affondo', g);
    assert.ok(!ev.some(e => ['riverbero', 'premioRegola'].includes(e.tipo)) && !g.errori, dove);
    assert.deepEqual(x.s.eroi.map(e => e.pv), prima, dove);
  }
});
test('Orologiaio: con lo scudo su non lo rialza e non si cura; rotto quando ha poca vita si cura prima del premio, e l\'anteprima lo dice', () => {
  const { s, n } = orologiaio(), { sotto, a } = G.rinascita, premio = Math.round(n.pvMax * regola(n).premio.parte);
  n.scudo = 0;
  const { previsto, ev: rialza } = colpo(s, n, 'rialzaSe');
  assert.deepEqual([previsto.tipo, previsto.cupola, n.scudo], ['salda', true, R.scudoMassimo(s, n)]);
  assert.ok(rialza.some(e => e.tipo === 'scudoRialzato'));
  assert.equal(colpo(s, n, 'rialzaSe').previsto.tipo, 'colpo', 'con lo scudo su attacca');
  n.pv = Math.round(n.pvMax * sotto) + 1; intero(s);
  assert.ok(!usa(s, 'lui', 'affondo', n).some(e => e.tipo === 'rinasce'), 'il colpo che regge non lo fa curare');
  // pv: quanta vita gli lascia il colpo che rompe lo scudo
  const rompi = resta => {
    Object.assign(n, { scudo: 1, errori: 0, pv: n.pvMax, esposto: 0, marchiato: 0 }); tocca(s, 'lui');
    n.pv = R.dannoPrevisto(s, 'fendente', n) - 1 + resta;
    const [detto] = R.premioPrevisto(s, 'fendente', [n]), ev = usa(s, 'lui', 'fendente', n);
    assert.equal(premi(ev, n), 1); assert.equal(tolto(ev, n), detto.danno, `resta ${resta}`);
    return { detto, curato: ev.some(e => e.tipo === 'rinasce') };
  };
  const poca = rompi(Math.round(premio / 2));
  assert.deepEqual([poca.curato, poca.detto.cura, poca.detto.cade, n.pv], [true, true, false, Math.round(n.pvMax * a) - premio]);
  const tanta = rompi(Math.round(n.pvMax * 0.5));
  assert.deepEqual([tanta.curato, tanta.detto.cura, tanta.detto.cade, n.pv], [false, undefined, false, Math.round(n.pvMax * 0.5) - premio]);
  // Una mossa che toglie scudo e vita insieme lo finisce: la cura non lo salva
  n.scudo = 1; tocca(s, 'lui'); n.pv = R.dannoPrevisto(s, 'fendente', n) - 1;
  assert.equal(R.esitoColpo(s, 'fendente', n), 'rompe');
  usa(s, 'lui', 'fendente', n);
  assert.equal(n.pv, 0);
});
test('Orologiaio: scudo e cura insieme non allungano lo scontro oltre la Furia, neanche con chi si cura sempre e tira solo attacchi base', () => {
  for (let seme = 1; seme <= 4; seme++) {
    const { s } = orologiaio({ seme });
    for (let i = 0; i < 3000 && s.piano === 5 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      if (s.fase === 'parata') { R.risolviParata(s, 'perfetta'); continue; }
      const io = s.eroi.find(e => e.id === s.attore), cura = io.id === 'chierica' && !R.blocco(s, 'cura');
      R.esegui(s, cura ? 'cura' : DATI.personaggi[io.id].skill[0], cura ? [...s.eroi].filter(e => e.pv > 0).sort((x, y) => x.pv / x.pvMax - y.pv / y.pvMax)[0].id : s.nemici[0].id);
    }
    assert.ok(!['avanza', 'azione', 'parata'].includes(s.fase), `seme ${seme}: finisce`);
    if (s.fase === 'sconfitta') assert.ok(R.round(s) <= G.furia.fine + 5, `seme ${seme}: ${R.round(s)} round`);
  }
});

// --- Impresario ---
test('Impresario: in posa risponde al primo colpo e a ogni colpo forte, sempre più duro fino al tetto; finita pulita c\'è il premio', () => {
  const { s, n } = alBoss('impresario'), { errore: { da, passo, tetto }, lieve, trucca, premio } = regola(n), forza = () => n.risposta;
  Object.assign(n, { barra: 1, posa: 1 }); for (const e of s.eroi) e.cerone = 0;
  const risponde = () => { assert.ok(s.contro); const [chi] = s.contro.chi, ev = R.risolviParata(s, 'fallita'); return ev.find(e => e.tipo === 'danno' && e.id === chi).valore; };
  const contro = skill => R.controPrevisto((tocca(s, 'lui'), s), skill, [n]).find(x => x.id === 'lui')?.danno;
  let atteso = contro('fendente');
  usa(s, 'lui', 'fendente', n);
  assert.equal(forza(), lieve); assert.equal(risponde(), atteso);
  assert.equal(contro('fendente'), undefined);
  usa(s, 'lui', 'fendente', n);
  assert.ok(!s.contro, 'dal secondo i colpi base sono sicuri');
  for (let i = 0; i < 7; i++) {
    intero(s); n.pv = n.pvMax; n.attesa = 900; atteso = contro('affondo');
    usa(s, 'lui', 'affondo', n);
    assert.ok(Math.abs(forza() - Math.min(tetto, da + passo * i)) < 1e-9, `errore ${i + 1}: ${forza()}`);
    if (!i) assert.ok(s.eroi.filter(e => e.pv > 0).every(e => e.cerone === trucca), 'il cerone va a tutti');
    assert.equal(risponde(), atteso, `errore ${i + 1}: la previsione è esatta`);
  }
  intero(s); colpo(s, n, 'mazzata');
  assert.deepEqual([n.posa, !!n.sporco], [0, false], 'la posa dura fino al suo turno');
  Object.assign(n, { posa: 1, pv: n.pvMax, risposto: true }); intero(s);
  const { ev, previsto } = colpo(s, n, 'mazzata');
  assert.ok(previsto.premio);
  assert.equal(tolto(ev, n), Math.round(n.pvMax * premio.parte));
});

// --- Giudice ---
test('Giudice: la toga ferma i colpi grossi finché la squadra non è assolta, e in un round toglie vita una condanna sola', () => {
  const { s, n } = alBoss('giudice'), k = regola(n);
  assert.equal(R.parteColpo(n), k.toga);
  s.leggi.attive = []; s.eroi[0].attacco = 1e7;
  usa(s, 'lui', 'affondo', n);
  assert.equal(n.pvMax - n.pv, Math.round(n.pvMax * k.toga));
  Object.assign(s.leggi, { attive: ['austerita'], condannati: 0, appelli: 0 }); s.eroi[0].attacco = 10; intero(s);
  const [lui, lei] = s.eroi;
  tocca(s, 'lui'); R.esegui(s, 'affondo', n.id);
  assert.equal(lui.pvMax - lui.pv, Math.round(lui.pvMax * DATI.generali.leggi.condanna.vita)); assert.equal(lui.reati, 1);
  tocca(s, 'lei'); R.esegui(s, 'frecciaGelida', n.id);
  assert.equal(lei.pv, lei.pvMax, 'la seconda nel round non toglie vita'); assert.equal(lei.reati, 1, 'ma il reato resta');
});
test('Giudice: ogni reato fa più male, fino a tre; assolti c\'è il premio, la toga cade e i reati spariscono', () => {
  const { s, n } = alBoss('giudice'), k = regola(n), a = DATI.azioniNemici.sentenza, L = DATI.generali.leggi, [lui] = s.eroi;
  const presi = [0, 1, 2, 3].map(reati => { intero(s); for (const e of s.eroi) { e.pv = 10 * e.pvMax; e.reati = reati; } const { ev, previsto } = colpo(s, n, 'sentenza'), d = danni(ev).find(x => x.id === 'lui').valore; assert.equal(previsto.colpi.find(c => c.id === 'lui').danno, d); return d; });
  presi.forEach((x, i) => assert.ok(Math.abs(x - presi[0] - Math.round(lui.pvMax * a.parteReato) * i) <= i, `${i} reati: ${presi}`));
  assert.ok(presi[1] + L.condanna.vita * lui.pvMax < lui.pvMax, 'condanna e Sentenza insieme, da vita piena, non fanno cadere');
  intero(s); for (const e of s.eroi) e.reati = 2;
  const prima = n.pv;
  let ev = [];
  for (let i = 0; i < 400 && !ev.some(e => e.tipo === 'assoluzione'); i++) {
    intero(s); s.leggi.infranta = false; for (const e of s.eroi) { e.attesa = Math.max(e.attesa, 5); e.reati = Math.max(1, e.reati); } n.attesa = Math.max(n.attesa, 300);
    if (s.fase === 'azione') { const m = s.eroi.find(e => e.id === s.attore); s.leggi.attive = []; s.leggi.attive.push('silenzio'); ev = R.esegui(s, DATI.personaggi[m.id].skill[0], n.id) || []; } else ev = R.avanza(s);
  }
  assert.equal(premi(ev, n), 1);
  assert.equal(tolto(ev, n), Math.min(prima, Math.round(n.pvMax * k.premio.parte)));
  assert.equal(R.parteColpo(n), 0, 'la toga è giù');
  assert.ok(s.eroi.every(e => e.reati === 0 || e.pv <= 0));
});

// --- Avvocato: la regola del Giudice in piccolo, senza la toga ---
// Il guardiano di quella zona, appena entrati, con la squadra al completo
function davantiA(tipo, zona, opzioni) {
  const s = R.iniziaRun(progressi(zona), opzioni?.seme || 1, false, zona);
  Object.assign(s, { piano: 4, fase: 'riposo', strade: [], buff: [], conto: undefined });
  while (s.fase === 'riposo') R.riposa(s, 'cura');
  const n = s.nemici.find(x => x.tipo === tipo);
  assert.ok(n, `${tipo}: ${s.piano} ${s.fase}`);
  return { s, n };
}
// Si va avanti senza infrangere niente fino a quell'evento, con la squadra sempre in piedi
function finoA(s, n, tipo, ognuno = () => {}) {
  for (let i = 0; i < 400; i++) {
    intero(s); ognuno(); s.leggi.infranta = false; n.pv = Math.max(n.pv, 2);
    const ev = s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, 'perfetta') : (s.leggi.attive = ['silenzio'], R.esegui(s, DATI.personaggi[s.attore].skill[0], n.id));
    if (ev.some(e => e.tipo === tipo)) return ev;
  }
  assert.fail(tipo);
}
test('Avvocato: in un round toglie vita una condanna sola, più leggera di quella del Giudice; senza di lui valgono sempre tutte', () => {
  const { s, n } = davantiA('avvocato', 'tribunale'), k = regola(n), boss = regola('giudice'), L = DATI.generali.leggi, [lui, lei] = s.eroi;
  assert.ok(k.condanna < L.condanna.vita && k.uguali < boss.uguali && k.premio.parte < boss.premio.parte && !k.toga);
  assert.equal(R.regolaAttiva(s, n).costa, k.condanna * 100);
  const vieta = () => { Object.assign(s.leggi, { attive: ['austerita'], condannati: 0, appelli: 0 }); intero(s); for (const e of s.eroi) { e.attacco = 10; e.reati = 0; } };
  vieta(); tocca(s, 'lui');
  assert.deepEqual(R.condannaPrevista(s, [lui]), [{ id: 'lui', danno: Math.round(lui.pvMax * k.condanna) }]);
  R.esegui(s, 'affondo', n.id);
  assert.equal(lui.pvMax - lui.pv, Math.round(lui.pvMax * k.condanna)); assert.equal(lui.reati, 1);
  tocca(s, 'lei'); R.esegui(s, 'frecciaGelida', n.id);
  assert.deepEqual([lei.pv, lei.reati], [lei.pvMax, 1], 'la seconda nel round dà solo il reato');
  assert.equal(R.regolaAttiva(s, n).errori, 1);
  lui.pv = 5; s.leggi.condannati = 0; tocca(s, 'lui'); R.esegui(s, 'affondo', n.id);
  assert.equal(lui.pv, 1, 'una condanna non fa cadere');
  Object.assign(n, { tipo: 'giurato' });      // i nemici normali del Tribunale restano come prima
  vieta();
  for (const [e, skill] of [[lui, 'affondo'], [lei, 'frecciaGelida']]) { tocca(s, e.id); R.esegui(s, skill, n.id); assert.equal(e.pvMax - e.pv, Math.round(e.pvMax * L.condanna.vita), e.id); }
});
test('Avvocato: nella torre un colpo si misura sulla vita di chi lo prende, dove i nemici seguono già la squadra sul suo attacco', () => {
  const k = regola('avvocato'), a = { tipo: 'colpo', molt: 1 }, d = DATI.nemici.avvocato, { s, n } = davantiA('avvocato', 'tribunale');
  const uno = (s, n, e) => { const nudo = { ...s, buff: [], nodi: [], tratti: [], eroi: s.eroi.map(x => ({ ...x, unione: null })) }; return R.dannoNemico(nudo, n, a, { ...e, reati: 0, cerone: 0 }, false, 0); };
  for (const e of s.eroi) assert.equal(uno(s, { ...n, attacco: 1 }, e), Math.round(e.pvMax * k.uguali), e.id);
  for (const dove of [{ adatta: { vita: 1, danno: 1 } }, { ondata: 35 }]) for (const e of s.eroi) assert.equal(uno({ ...s, ...dove }, n, e), Math.round(n.attacco * k.pieno / d.attacco), JSON.stringify(dove));
  const o = ombra('avvocato');
  assert.equal(R.regolaAttiva(o.s, o.n).id, 'leggi');
  for (const e of o.s.eroi) assert.equal(uno(o.s, o.n, e), Math.round(o.n.attacco), 'nel cimitero vale la sua misura');
});
test('Avvocato: con l\'Arringa ogni reato fa più male, fino a tre, e il primo da solo non fa cadere', () => {
  const { s, n } = davantiA('avvocato', 'tribunale'), k = regola(n), a = DATI.azioniNemici.arringa, sentenza = DATI.azioniNemici.sentenza;
  assert.ok(a.parteReato < sentenza.parteReato);
  const misura = (reati, vita = 10) => { for (const e of s.eroi) { e.pv = vita * e.pvMax; e.reati = reati; } const { ev, previsto } = colpo(s, n, 'arringa'); return Object.fromEntries(danni(ev).filter(d => previsto.colpi.some(c => c.id === d.id)).map(d => { assert.equal(previsto.colpi.find(c => c.id === d.id).danno, d.valore, d.id); return [d.id, d.valore]; })); };
  const presi = [0, 1, 2, 3].map(q => misura(q));
  for (const e of s.eroi) presi.forEach((x, i) => assert.ok(Math.abs(x[e.id] - presi[0][e.id] - Math.round(e.pvMax * a.parteReato) * (1 - e.para - e.difesaPiu) * i) <= i, `${e.id}, ${i} reati`));   // chi ha difesa ne ferma la sua parte, anche dei reati
  for (const e of s.eroi) assert.ok(presi[1][e.id] + k.condanna * e.pvMax < e.pvMax, `${e.id}: condanna e Arringa insieme, da vita piena, non fanno cadere`);
  misura(3); assert.ok(s.eroi.every(e => e.reati === 0), 'chi l\'ha presa ha pagato');
});
test('Avvocato: assolti perde una parte della barra e i reati spariscono, senza finire la barra; e la toga non c\'è mai', () => {
  const { s, n } = davantiA('avvocato', 'tribunale'), k = regola(n);
  for (let volta = 0; volta < 2; volta++) {
    const ev = finoA(s, n, 'assoluzione', () => { n.pv = n.pvMax; for (const e of s.eroi) e.reati = 2; });
    assert.equal(premi(ev, n), 1); assert.equal(tolto(ev, n), Math.round(n.pvMax * k.premio.parte));
    assert.ok(s.eroi.every(e => e.reati === 0 || ev.some(x => x.tipo === 'azioneNemico')));
    const punto = R.regolaAttiva(s, n);
    assert.deepEqual([R.parteColpo(n), punto.colpo, punto.assolti, punto.puliti], [0, 0, false, 0]);
  }
  // Resta con poca vita quando arriva il round che vi assolve
  for (const x of [...s.eroi, n]) x.attesa = 500;
  for (const e of s.eroi) Object.assign(e, { guardia: 0, copertura: 0, granito: 0, provoca: 0, fuoriTurno: 0, attacco: 0 });
  Object.assign(s.leggi, { attive: ['ozio'], infranta: false, serie: R.serieAssolta(s) - 1 }); Object.assign(n, { pv: 5, attesa: DATI.generali.durataRound }); s.fase = 'avanza'; s.attore = null; s.parata = s.contro = null;
  const { barra } = n, ev = R.avanza(s);
  assert.deepEqual([premi(ev, n), tolto(ev, n), n.pv, n.barra], [1, 4, 1, barra], 'il premio da solo non finisce la barra');
});
test('Avvocato: se il round che comincia prima del suo turno vi assolve, l\'Arringa è prevista senza reati', () => {
  for (const infranta of [false, true]) {
    const { s, n } = davantiA('avvocato', 'tribunale'), G = DATI.generali;
    for (const x of [...s.eroi, n]) x.attesa = 500;
    for (const e of s.eroi) Object.assign(e, { reati: 2, pv: 10 * e.pvMax, copertura: 0, guardia: 0, granito: 0, scudo: 0 });
    Object.assign(s.leggi, { attive: ['ozio'], serie: R.serieAssolta(s) - 1, infranta });
    Object.assign(n, { attesa: 2 * G.durataRound, turni: DATI.nemici.avvocato.atti[0].indexOf('arringa') }); s.fase = 'avanza'; s.attore = null; s.parata = s.contro = null;
    const previsto = R.previsioni(s)[n.id], ev = R.avanza(s);
    assert.equal(previsto.azione, 'arringa');
    assert.equal(ev.some(e => e.tipo === 'assoluzione'), !infranta);
    for (const c of previsto.colpi) assert.equal(danni(ev).find(d => d.id === c.id).valore, c.danno, `infranta ${infranta}: ${c.id}`);
  }
});
test('Avvocato: una run lasciata prima della sua regola si riapre com\'era, senza conversioni, e in ogni momento', () => {
  const p = progressi('tribunale'), { s, n } = davantiA('avvocato', 'tribunale'), attacco = n.attacco;
  let letti = 0;
  for (let i = 0; i < 90 && R.inCorso(s) && s.piano === 5; i++) {
    intero(s);
    const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.ok(letto?.run && !letto.convertito, `${s.fase} ${i}`); letti++;
    assert.deepEqual(letto.run.nemici, copia(s.nemici));
    assert.equal(letto.run.nemici[0].attacco, attacco);
    assert.ok(s.nemici.every(x => !('scoperto' in x) && !x.errori), 'sul nemico la regola non lascia niente di nuovo');
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    finiti([s.nemici, s.eroi], 'avvocato');
  }
  assert.ok(letti > 5);
});

// --- Giardiniera ---
function conPreso(tipo = 'giardiniera') {
  const { p, s, n } = alBoss(tipo);
  n.scudo = 0;
  colpo(s, n, 'prende');
  const u = s.nemici.find(x => x.chi);
  assert.equal(u.da, n.id);
  return { p, s, n, u };
}
test('Giardiniera: chi è preso mette radici, sempre di più fino al tetto, e non fanno cadere', () => {
  const { s, n, u } = conPreso(), { linfa, massimo } = regola(n);
  for (let i = 1; i <= massimo + 2; i++) {
    intero(s); const vivi = s.eroi.filter(e => e.pv > 0);
    const { previsto, ev } = colpo(s, u, 'mazzata'), radici = ev.filter(e => e.tipo === 'danno' && e.radici);
    assert.equal(n.radici, Math.min(massimo, i));
    for (const e of vivi.filter(e => e.pv > 0)) assert.ok(radici.some(d => d.id === e.id), e.id);
    for (const c of previsto.radici.colpi) assert.equal(radici.find(d => d.id === c.id).valore, c.danno, `radice ${i}`);
    for (const d of radici.filter(d => s.eroi.find(e => e.id === d.id).pv > 1)) assert.equal(d.valore, Math.round(s.eroi.find(e => e.id === d.id).pvMax * linfa * Math.min(massimo, i)));
    assert.equal(s.fase === 'sconfitta', false);
  }
  for (const e of s.eroi) if (e.pv > 0) e.pv = 2;
  const { ev } = colpo(s, u, 'gelata');
  for (const d of ev.filter(e => e.tipo === 'danno' && e.radici)) assert.ok(s.eroi.find(e => e.id === d.id).pv >= 1, d.id);
});
test('Giardiniera: ripreso in fretta c\'è il premio e cade il suo scudo, due volte al massimo; tardi non c\'è', () => {
  const libera = (s, u) => { u.pv = 1; u.scudo = 0; const chi = s.eroi.find(e => e.pv > 0 && ['lui', 'lei'].includes(e.id)); return usa(s, chi.id, DATI.personaggi[chi.id].skill[0], u); };
  const { s, n, u } = conPreso(), { premio, volte } = regola(n);
  n.scudo = 1000; n.radici = 2;
  const ev = libera(s, u);
  assert.equal(premi(ev, n), 1); assert.deepEqual([n.scudo, n.radici, n.strappi], [0, 0, 1]);
  assert.equal(tolto(ev, n), Math.round(n.pvMax * premio.parte));
  n.strappi = volte; intero(s); n.pv = n.pvMax;
  colpo(s, n, 'prende');
  assert.equal(premi(libera(s, s.nemici.find(x => x.chi && x.pv > 0)), n), 0, 'finiti i premi');
  const tardi = conPreso();
  tardi.u.turni = regola(n).entro + 1; tardi.n.radici = 1;
  assert.equal(premi(libera(tardi.s, tardi.u), tardi.n), 0);
  assert.equal(tardi.n.radici, 0, 'le radici si staccano lo stesso');
});

// --- Custode ---
test('Custode: senza debiti colpisce più piano, ogni debito la fa colpire più forte e toglie vita a ogni suo turno, senza far cadere', () => {
  const { s, n } = alBoss('custode'), k = regola(n), base = n.attacco / (1 - k.calma);
  assert.equal(s.schiera.pagati, 0);
  Object.assign(s.schiera, { meta: s.schiera.gruppi.length - 1 });
  for (let q = 1; q <= DATI.regioni.pozzo.moneta.massimo; q++) {
    Object.assign(s, { fase: 'azione', attore: 'lui', punti: 0 }); s.schiera.lancio = -1;
    assert.ok(R.desidera(s, 'punti'), R.bloccoDesiderio(s, 'punti'));
    assert.equal(s.schiera.pagati, q);
    assert.ok(Math.abs(n.attacco / base - (1 + k.danno * q)) < 1e-9, `${q} debiti`);
    intero(s); for (const e of s.eroi) e.pv = 20 * e.pvMax;
    const { previsto, ev } = colpo(s, n, 'evocaMonete'), conto = ev.filter(e => e.tipo === 'danno' && e.conto);
    for (const e of s.eroi) assert.equal(conto.find(d => d.id === e.id).valore, Math.round(e.pvMax * k.interessi * q));
    assert.deepEqual(previsto.interessi.colpi.map(c => c.danno), previsto.interessi.colpi.map(c => conto.find(d => d.id === c.id).valore));
    s.nemici = [n];
  }
  s.schiera.lancio = -1;
  assert.equal(R.bloccoDesiderio(s, 'punti'), 'debito', 'è il tetto');
  for (const e of s.eroi) e.pv = 2;
  colpo(s, n, 'evocaMonete');
  assert.ok(s.eroi.every(e => e.pv >= 1));
});
test('Custode: i conti valgono solo al suo piano, e nel cimitero non ce ne sono', () => {
  const { s, n } = ombra('custode');
  assert.equal(R.regolaAttiva(s, n), null);
  const run = R.iniziaRun(progressi('pozzo'), 1, false, 'pozzo');
  R.entraMeta(run);
  assert.equal(R.conDebiti(run, 0), 1);
  assert.equal(R.conDebiti(run, 1), 1 + DATI.regioni.pozzo.moneta.danno);
});

// --- Verricello e Riflesso: la regola della Custode, in piccolo ---
const POZZO = DATI.regioni.pozzo, MONETA = POZZO.moneta, METE = ['verricello', 'riflesso'];
// Una run nel Pozzo a quel piano, prima di entrare. debiti: [storia, gilda], lasciati prima. Nella prima metà va la storia
function alPozzo(piano, debiti = [0, 0], p = progressi('pozzo')) {
  const s = R.iniziaRun(p, 1, false, 'pozzo'), { mete } = POZZO.piani[piano - 1];
  Object.assign(s, { piano, conto: undefined }); s.buff = []; s.schiera.altra.buff = [];
  Object.assign(s.schiera, { meta: 0, gruppi: mete.map((m, i) => mete.slice(0, i).reduce((x, g) => x + g.length, 0)), debiti: { storia: debiti[0], gilda: debiti[1] } });
  return { p, s };
}
const chiede = s => { Object.assign(s, { fase: 'azione', attore: s.eroi[0].id, punti: 0 }); s.schiera.lancio = -1; const ev = R.desidera(s, 'punti'); assert.ok(ev, R.bloccoDesiderio(s, 'punti')); return ev.find(e => e.tipo === 'desiderio').paga; };
const superata = s => { for (let i = 0; i < 900 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) { intero(s); for (const n of s.nemici) Object.assign(n, { attacco: 1, scudo: 0, pv: Math.min(n.pv, 1) }); if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } } };
const vicini = (a, b, dove) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${dove}: ${a} ${b}`);
test('Verricello e Riflesso hanno la regola della Custode con numeri più piccoli, e lo stesso peso per debito nelle due metà', () => {
  const boss = regola('custode');
  for (const tipo of METE) { const k = regola(tipo); assert.equal(k.id, boss.id); for (const x of ['danno', 'interessi', 'calma']) assert.ok(k[x] > 0 && k[x] < boss[x], `${tipo} ${x}`); }
  assert.equal(regola('verricello').danno, regola('riflesso').danno);
  assert.ok(regola('riflesso').danno > MONETA.danno, 'un debito pesa più che contro i nemici normali');
});
test('Verricello e Riflesso: senza debiti colpiscono più piano, con i debiti più forte, e a ogni loro turno tolgono vita senza far cadere', () => {
  for (const [meta, tipo] of METE.entries()) for (let q = 0; q <= MONETA.massimo; q++) {
    const { s } = alPozzo(5, meta ? [0, q] : [q, 0]), k = regola(tipo);
    if (meta) { R.entraMeta(s); superata(s); }
    const scheda = R.mete(s)[meta].nemici[0].attacco;
    R.entraMeta(s);
    const [n] = s.nemici, forza = q ? 1 + k.danno * q : 1 - k.calma, punto = R.regolaAttiva(s, n);
    assert.equal(n.tipo, tipo);
    vicini(n.attacco, DATI.nemici[tipo].attacco * (R.pianiDi('pozzo')[4].torre?.danno ?? 1) * forza, `${tipo} ${q}`);
    assert.equal(scheda, Math.round(n.attacco), 'si vede prima di entrare');
    assert.deepEqual([punto.id, punto.errori, punto.tetto, punto.dopo], ['debiti', q, MONETA.massimo, true]);
    assert.ok(Math.abs(punto.danno - 100 * (forza - 1)) < 0.06 && Math.abs(punto.interessi - 100 * k.interessi * q) < 0.06);
    for (const e of s.eroi) e.pv = 1e9;   // nessuno cade per il colpo, per quanto forte sia: qui si guarda il conto
    const { previsto, ev } = colpo(s, n, 'mazzata'), conto = ev.filter(e => e.tipo === 'danno' && e.conto);
    assert.equal(conto.length, q ? s.eroi.length : 0, `${tipo} ${q}`);
    for (const d of conto) assert.equal(d.valore, Math.round(s.eroi.find(e => e.id === d.id).pvMax * k.interessi * q));
    if (q) assert.deepEqual(previsto.interessi.colpi.map(c => c.danno), previsto.interessi.colpi.map(c => conto.find(d => d.id === c.id).valore));
    n.attacco = 0; for (const e of s.eroi) Object.assign(e, { pv: 1, scudo: 0 });
    colpo(s, n, 'mazzata');
    assert.ok(s.eroi.every(e => e.pv >= 1), 'il conto non fa cadere nessuno');
  }
});
test('Verricello e Riflesso, chi paga: la prima metà lascia i debiti alla seconda, la seconda al piano 6, dove valgono i conti di sempre', () => {
  const { s } = alPozzo(5, [2, 0]);
  R.entraMeta(s);
  assert.equal(s.schiera.pagati, 2, 'i debiti lasciati al piano 4');
  const [verricello] = s.nemici, { attacco } = verricello;
  assert.equal(chiede(s), 'gilda');
  assert.equal(verricello.attacco, attacco, 'chi chiede non paga');
  assert.equal(R.pattiPoi(s).chi, 'riflesso');
  superata(s); R.entraMeta(s);
  assert.equal(s.schiera.pagati, 1);
  assert.equal(R.regolaAttiva(s, s.nemici[0]).errori, 1);
  assert.equal(chiede(s), 'storia');
  assert.deepEqual([R.pattiPoi(s).chi, R.pattiPoi(s).danno], [undefined, MONETA.danno]);
  superata(s);
  while (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  assert.equal(s.piano, 6);
  s.buff = []; s.schiera.altra.buff = [];
  const meta = R.mete(s).find(m => m.debiti);
  assert.deepEqual([meta.squadra, meta.debiti], ['storia', 1]);
  assert.equal(R.conDebiti(s, 1), 1 + MONETA.danno); assert.equal(R.conDebiti(s, 0), 1);
});
test('nel Pozzo i piani normali hanno i conti di sempre, e un desiderio dice quanto peserà dove si paga', () => {
  for (const piano of [1, 2, 3, 4, 6, 7, 8]) for (const q of [0, 2]) {
    const { s } = alPozzo(piano, [q, 0]);
    R.entraMeta(s);
    for (const n of s.nemici) { assert.equal(R.regolaAttiva(s, n), null); vicini(n.attacco, DATI.nemici[n.tipo].attacco * R.gruppo(s, n.tipo).danno * (1 + MONETA.danno * q), `${piano} ${n.tipo}`); }
    assert.ok(!Object.values(R.previsioni(s)).some(i => i.interessi));
    superata(s); assert.ok(R.entraMeta(s));
    assert.equal(R.pattiPoi(s).chi, { 4: 'verricello', 8: 'custode' }[piano], `piano ${piano}`);
  }
});
test('Auto contro i guardiani del Pozzo chiede la cura solo quando la squadra è messa peggio che ai piani normali', () => {
  const quando = piano => { const { s } = alPozzo(piano); R.entraMeta(s); Object.assign(s, { fase: 'azione', attore: 'lui' }); return parte => { for (const e of s.eroi) e.pv = Math.round(e.pvMax * parte); return R.desiderioAutomatico(s); }; };
  const { auto } = regola('verricello'), normale = quando(4), guardiano = quando(5);
  assert.ok(auto < MONETA.auto && auto === regola('riflesso').auto);
  assert.deepEqual([normale(MONETA.auto - 0.05), guardiano(MONETA.auto - 0.05), guardiano(auto - 0.05)], ['cura', null, 'cura']);
});
test('Verricello e Riflesso richiamati dalla Custode non riscuotono: contano solo i conti di lei', () => {
  const k = regola('custode');
  for (const [meta, azione, tipo] of [[2, 'richiamaRiflesso', 'riflesso'], [3, 'richiamaVerricello', 'verricello']]) for (const q of [0, 2]) {
    const { s } = alPozzo(10);
    s.schiera.meta = meta; s.schiera.debiti[meta % 2 ? 'gilda' : 'storia'] = q;
    R.entraMeta(s);
    const custode = s.nemici.find(n => n.tipo === 'custode');
    colpo(s, custode, azione);
    const n = s.nemici.find(x => x.tipo === tipo);
    assert.ok(n?.evocato, azione);
    assert.equal(R.regolaAttiva(s, n), null); assert.equal(R.regolaAttiva(s, custode).errori, q);
    vicini(n.attacco, DATI.nemici[tipo].attacco * R.gruppo(s, tipo).danno * DATI.azioniNemici[azione].danno * (q ? 1 + k.danno * q : 1 - k.calma), `${azione} ${q}`);
    const { previsto, ev } = colpo(s, n, 'mazzata');
    assert.ok(!previsto.interessi && !ev.some(e => e.conto));
  }
});
test('fuori dal Pozzo Verricello e Riflesso non hanno monete né regola: cimitero, Stampede e Sotterranei', () => {
  const senza = (s, dove) => { for (const n of s.nemici) if (METE.includes(n.tipo)) { assert.equal(R.regolaAttiva(s, n), null, dove); intero(s); assert.ok(!colpo(s, n, 'mazzata').ev.some(e => e.conto), dove); } };
  for (const tipo of METE) for (const volte of [1, 3]) { const { s, n } = (() => { const x = R.iniziaOmbra(progressi('pozzo', true), 1, tipo, null, volte); return { s: x, n: x.nemici[0] }; })(); assert.equal(n.tipo, tipo); senza(s, `ombra di ${tipo} x${volte}`); }
  const p = progressi('pozzo', true), visti = new Set();
  for (let seme = 1; seme <= 4; seme++) {
    const s = R.iniziaOndate(p, seme, 'pozzo');
    s.nemici[0].tipo = METE[seme % 2]; senza(s, 'Sotterranei'); visti.add(s.nemici[0].tipo);
  }
  const altri = require('./simula-stampede').progressi(R, 'casa'), s = R.iniziaStampede(altri, 1, [['lui', 'lei', 'chierica', 'vera'], ['pietra', 'fuochista', 'selva', 'juan']]);
  R.entraOndata(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  for (const tipo of METE) { s.nemici[0].tipo = tipo; senza(s, 'Stampede'); }
  assert.equal(visti.size, 2);
});

// --- Padrona ---
const prossimoBivio = (s, n) => { let ev = []; for (let i = 0; i < 400 && !ev.some(e => e.tipo === 'bivio'); i++) { intero(s); n.pv = Math.max(n.pv, 1000); ev = s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, 'perfetta') : (tocca(s, s.attore), R.esegui(s, DATI.personaggi[s.attore].skill[0], n.id)); } return ev; };
test('Padrona: il lato lasciato indietro due volte lo pretende lei, e la prima volta non fa cadere nessuno', () => {
  const { s, n } = alBoss('padrona'), { pretende } = regola(n);
  if (s.fase !== 'lato') prossimoBivio(s, n);
  for (let i = 0; i < pretende; i++) { assert.equal(s.fase, 'lato', `scelta ${i + 1}`); R.scegliLato(s, 0); assert.equal(R.regolaAttiva(s, n).errori, i + 1); if (i < pretende - 1) prossimoBivio(s, n); }
  assert.ok(R.regolaAttiva(s, n).grazia);
  const ev = prossimoBivio(s, n), bivio = ev.find(e => e.tipo === 'bivio');
  assert.equal(bivio.imposto, 1);
  assert.ok(s.bivio.grazia); assert.equal(s.fase, 'avanza');
  for (const e of s.eroi) if (e.pv > 0) e.pv = 1;
  const vivi = s.eroi.filter(e => e.pv > 0).length, { previsto } = colpo(s, n, 'saluto');
  assert.ok([previsto, ...(previsto.colpi || [])].every(c => !c.cade));
  assert.equal(s.eroi.filter(e => e.pv > 0).length, vivi);
});
test('Padrona: i lati presi uno per volta le tolgono sempre di più, fino al tetto, senza finire la barra', () => {
  const { s, n } = alBoss('padrona'), { parte } = regola(n).premio, { massimo } = regola(n), dati = [];
  if (s.fase !== 'lato') prossimoBivio(s, n);
  for (let i = 0; i < massimo + 3; i++) {
    assert.equal(s.fase, 'lato'); n.pv = n.pvMax; n.barra = 2;
    const promesso = R.regolaAttiva(s, n).premio.parte, ev = R.scegliLato(s, i % 2);
    dati.push(tolto(ev, n));
    assert.ok(Math.abs(dati[i] - Math.round(n.pvMax * promesso / 100)) <= n.pvMax * 0.0006, `scelta ${i + 1}: promesso ${promesso}`);
    n.giro = 1; prossimoBivio(s, n);
  }
  assert.deepEqual(dati, dati.map((_, i) => Math.round(n.pvMax * parte * Math.min(massimo - 1, Math.max(0, i - 1)))));
  n.pv = 10; R.scegliLato(s, 1 - s.bivio.peso.indexOf(0));
  assert.ok(n.pv >= 1);
});

// --- Le run lasciate a metà ---
test('una run lasciata contro ognuno dei dieci boss si riapre uguale in ogni momento', () => {
  for (const tipo of Object.keys(BOSS)) {
    const { p, s } = alBoss(tipo), piano = s.piano;
    let letti = 0;
    for (let i = 0; i < 90 && R.inCorso(s) && s.piano === piano; i++) {
      intero(s);
      const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
      assert.ok(letto?.run, `${tipo}: ${s.fase} ${i}`);
      assert.deepEqual(letto.run.nemici, copia(s.nemici)); letti++;
      if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'lato') R.scegliLato(s, +(i % 5 > 2)); else if (s.fase === 'parata') R.risolviParata(s, ['fallita', 'blocco', 'perfetta'][i % 3]);
      else if (s.fase === 'schieramento') R.entraMeta(s); else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
      finiti([s.nemici, s.eroi], tipo);
    }
    assert.ok(letti > 5, tipo);
  }
});
test('una run della versione 50 contro ognuno dei dieci boss si riapre, passa ai numeri nuovi e va avanti', () => {
  const NUOVI = ['errori', 'sporco', 'crolla', 'risposto', 'risposta', 'scoperto', 'radici', 'strappi', 'da'], PRIMA = { colosso: 99, campionessa: 352 }, VETRI = { regina: 5 };
  for (const finite of [false, true]) for (const tipo of Object.keys(BOSS)) {
    const { p, s, n } = alBoss(tipo, { finite }), d = DATI.nemici[tipo], attacco = n.attacco, vecchio = copia(s);
    for (const x of vecchio.nemici) {
      for (const k of NUOVI) delete x[k];
      if (PRIMA[tipo]) x.attacco *= PRIMA[tipo] / d.attacco;
      if (VETRI[tipo]) x.lastre = VETRI[tipo];
      if (tipo === 'custode') x.attacco /= 1 - d.regola.calma;
      if (tipo === 'padrona') x.storia = [{ giro: 1, lato: 0 }];
    }
    const testo = JSON.parse(R.scriviSalvataggio(p, {}, vecchio)); testo.versione = 50;
    const letto = R.leggiSalvataggio(JSON.stringify(testo)), run = letto?.run, m = run?.nemici.find(x => x.tipo === tipo);
    assert.ok(run, `${tipo}, zona ${finite ? 'già finita' : 'nuova'}`);
    assert.ok(letto.convertito);
    assert.ok(Math.abs(m.attacco - attacco) < 1e-6 * attacco, `${tipo}: ${m.attacco} ${attacco}`);
    assert.deepEqual([m.pv, m.lastre], [n.pv, n.lastre], tipo);
    if (tipo === 'padrona') assert.equal(m.storia[0].peso, 0);
    assert.equal(R.regolaAttiva(run, m).id, d.regola.id);
    for (let i = 0; i < 40 && ['avanza', 'azione'].includes(run.fase); i++) { intero(run); if (run.fase === 'avanza') R.avanza(run); else { const x = R.sceltaAutomatica(run); assert.ok(R.esegui(run, x.skill, x.bersaglio)); } finiti([run.nemici, run.eroi], tipo); }
  }
  // Le ombre l'attacco ce l'hanno già giusto: la loro misura segue la vita della squadra
  const p = progressi('fucina', true), s = R.iniziaOmbra(p, 1, 'colosso'), testo = JSON.parse(R.scriviSalvataggio(p, {}, s)); testo.versione = 50;
  assert.equal(R.leggiSalvataggio(JSON.stringify(testo)).run.nemici[0].attacco, s.nemici[0].attacco);
});
test('una run lasciata contro l\'Orologiaio, anche di quando non aveva lo scudo, si riapre in ogni momento e va avanti', () => {
  for (const finite of [false, true]) for (const vecchia of [false, true]) {
    const { p, s, n } = orologiaio({ finite });
    if (vecchia) { const intera = Math.round(n.pvMax / DATI.nemici.orologiaio.conScudo); Object.assign(n, { scudo: 0, pv: intera, pvMax: intera }); for (const k of ['errori', 'crolla']) delete n[k]; }
    n.attacco = Math.min(n.attacco, 100);   // la squadra resta in piedi, comunque sia tarata la torre
    let suTutto = false;
    for (let i = 0; i < 60 && R.inCorso(s) && s.piano === 5; i++) {
      intero(s); n.pv = n.pvMax;
      const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
      assert.deepEqual(letto?.run?.nemici, copia(s.nemici), `${s.fase} ${i}`);
      if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
      finiti([s.nemici, s.eroi, R.regolaAttiva(s, n)], 'orologiaio'); suTutto ||= n.scudo === R.scudoMassimo(s, n);
    }
    assert.ok(suTutto, 'lo scudo prima o poi c\'è');
  }
});
// Gioca da solo, con la squadra sempre in piedi, e a ogni passo guarda che i conti tornino
const CON_ERRORI = ['corte', 'calore', 'vetro', 'luce', 'posa', 'registro'];
function controlla(s, passi, visti, dove) {
  for (let i = 0; i < passi && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    intero(s);
    if (i % 25 === 24) for (const n of s.nemici) if (n.pv > 0) n.pv = Math.max(1, Math.round(n.pv / 20));   // si vedono anche le barre dopo
    if (s.fase === 'avanza') finiti(R.previsioni(s), dove);
    for (const n of s.nemici) finiti(R.regolaAttiva(s, n) || {}, `${dove} ${n.tipo}`);
    const prima = Object.fromEntries(s.nemici.map(n => [n.id, { tipo: n.tipo, vita: R.unaVita(n) }])), mossa = s.fase === 'azione' && !R.coperte(s) && (R.ultiAutomatica(s) || R.sceltaAutomatica(s));
    const ev = s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, ['fallita', 'blocco', 'perfetta'][i % 3]) : !mossa ? R.giraCarta(s, R.cartaAutomatica(s)) : mossa.ulti ? R.lanciaUlti(s, mossa.ulti, mossa.bersaglio) : R.esegui(s, mossa.skill, mossa.bersaglio);
    assert.ok(ev, `${dove}: ${s.fase}`);
    finiti([s.nemici, s.eroi], dove);
    for (const n of s.nemici) assert.ok(!n.errori || CON_ERRORI.includes(regola(n)?.id), `${dove}: gli errori non sono di ${n.tipo}`);
    for (const e of ev) if (e.tipo === 'premioRegola') { assert.equal(regola(prima[e.id]).id, e.regola); visti[e.regola] = (visti[e.regola] || 0) + 1; }
    for (const e of ev) if (e.tipo === 'danno' && e.premio) { const { tipo, vita } = prima[e.id], { id, premio, massimo } = regola(tipo); assert.ok(e.valore <= Math.round(vita * premio.parte * (id === 'lati' ? massimo - 1 : 1)), `${dove}: il premio di ${tipo}`); }
  }
}
test('nella Stampede, con due boss insieme, i conti tornano e ognuno ha i suoi errori', () => {
  const visti = {}, p = require('./simula-stampede').progressi(R, 'casa'), squadre = [['lui', 'lei', 'chierica', 'vera'], ['pietra', 'fuochista', 'selva', 'juan']], incontrati = new Set();
  for (let seme = 1; seme <= 6; seme++) {
    const s = R.iniziaStampede(p, seme, squadre);
    for (let i = 0; i < 12 && s.fase === 'schieramento'; i++) {
      R.entraOndata(s);
      if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      s.nemici.forEach(n => incontrati.add(n.tipo));
      controlla(s, 80, visti, `Stampede ${s.nemici.map(n => n.tipo).join('+')}`);
      for (let k = 0; k < 400 && ['avanza', 'azione', 'parata'].includes(s.fase); k++) { intero(s); for (const n of s.nemici) if (n.pv > 0) { n.pv = 1; n.scudo = 0; } s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, 'perfetta') : R.coperte(s) ? R.giraCarta(s, R.cartaAutomatica(s)) : (m => R.esegui(s, m.skill, m.bersaglio))(R.sceltaAutomatica(s)); }
    }
  }
  assert.ok(R.capiStampede.every(b => incontrati.has(b)), [...incontrati].join());
  assert.ok(Object.keys(visti).length >= 4, JSON.stringify(visti));
});
test('nel cimitero, anche affrontate tre volte insieme, le ombre dei boss tengono la loro regola', () => {
  const visti = {};
  for (const tipo of [...Object.keys(BOSS).filter(b => BOSS[b] !== 'casa'), 'avvocato']) for (const volte of [1, 3]) {
    const { s, n } = ombra(tipo, volte);
    if (tipo !== 'custode') assert.equal(R.regolaAttiva(s, n).id, regola(n).id);
    controlla(s, 160, visti, `${tipo} x${volte}`);
  }
  assert.ok(Object.keys(visti).length >= 5, JSON.stringify(visti));
});
test('una run della versione 51 contro gli ultimi guardiani passa ai conti nuovi: l\'attacco nel Pozzo, la vita dell\'Orologiaio', () => {
  const riapre = (p, s) => { const testo = JSON.parse(R.scriviSalvataggio(p, {}, s)); testo.versione = 51; const letto = R.leggiSalvataggio(JSON.stringify(testo)); assert.ok(letto?.run && letto.convertito); return letto.run; };
  for (const [piano, debiti, molt] of [[3, 2, 1], [5, 0, 1 - regola('verricello').calma], [5, 3, (1 + 3 * regola('verricello').danno) / (1 + 3 * MONETA.danno)]]) {
    const { p, s } = alPozzo(piano, [debiti, 0]); R.entraMeta(s);
    const { attacco, pv } = s.nemici[0];
    assert.equal(s.schiera.pagati, debiti);
    const [n] = riapre(p, s).nemici;
    assert.ok(Math.abs(n.attacco / attacco - molt) < 1e-9, `piano ${piano}, ${debiti} debiti: ${n.attacco / attacco}`);
    assert.equal(n.pv, pv);
  }
  const { p, s, n } = orologiaio(), k = DATI.nemici.orologiaio.conScudo;
  Object.assign(n, { pv: n.pvMax / 2 | 0 });
  const [m] = riapre(p, s).nemici;
  assert.deepEqual([m.pv, m.pvMax], [Math.round(n.pv * k), Math.round(n.pvMax * k)]);
  // Un'ombra non ha né moneta né strade, e si riapre lo stesso
  const q = progressi('fucina', true), o = R.iniziaOmbra(q, 1, 'colosso');
  assert.equal(riapre(q, o).nemici[0].attacco, o.nemici[0].attacco);
});

// --- Il becchino: il registro ---
const conBecchino = (seme = 1) => { const p = progressi('casa', true); p.stampede.vinte = 1; const s = R.iniziaOmbra(p, seme, R.BECCHINO); return { p, s, n: s.nemici[0] }; };
test('becchino: si affronta vinta la prima Stampede, una volta per volta e senza gilda', () => {
  const p = progressi('casa', true);
  assert.equal(R.iniziaOmbra(p, 1, R.BECCHINO), null);
  p.stampede.vinte = 1;
  assert.equal(R.iniziaOmbra(p, 1, R.BECCHINO, SEI), null);
  assert.equal(R.iniziaOmbra(p, 1, R.BECCHINO, null, 2), null);
  const s = R.iniziaOmbra(p, 1, R.BECCHINO);
  assert.deepEqual(s.nemici.map(n => n.tipo), ['becchino']);
  assert.ok(!R.tombe.includes(R.BECCHINO));
  assert.equal(R.premioOmbra(p, R.BECCHINO), DATI.cimitero.lascito);
});
test('becchino: scrive un nome nella prima barra e due nella seconda, prima chi ha usato l\'attacco base', () => {
  for (let seme = 1; seme <= 30; seme++) {
    const { s, n } = conBecchino(seme);
    for (const e of s.eroi) e.ultima = DATI.personaggi[e.id].skill[1];
    s.eroi[2].ultima = DATI.personaggi[s.eroi[2].id].skill[0];
    const { previsto, ev } = colpo(s, n, 'scrive');
    assert.deepEqual([previsto.tipo, previsto.quanti], ['scrive', 1]);
    assert.deepEqual(n.scritti, [s.eroi[2].id]);
    assert.deepEqual(ev.find(e => e.tipo === 'scritto').chi, n.scritti);
    colpo(s, n, 'scriveDue');
    assert.equal(new Set(n.scritti).size, 3);
  }
  assert.ok(DATI.nemici.becchino.atti[0].includes('scrive') && DATI.nemici.becchino.atti[1].includes('scriveDue'));
});
test('becchino: una mossa che costa punti, o la ulti, cancella il nome e lui paga; l\'attacco base è un errore che resta', () => {
  const { premio, pena } = regola('becchino');
  let { s, n } = conBecchino();
  n.scritti = ['lui', 'lei'];
  let ev = usa(s, 'lui', 'spazzata', n);
  assert.deepEqual([n.scritti, premi(ev, n), tolto(ev, n), n.errori || 0], [['lei'], 1, Math.round(n.pvMax * premio.parte), 0]);
  ev = usa(s, 'lei', DATI.personaggi.lei.skill[0], n);
  assert.deepEqual([n.scritti, premi(ev, n), n.errori], [[], 0, 1]);
  assert.equal(ev.find(e => e.tipo === 'cancellato').giusto, false);
  n.scritti = ['chierica'];
  s.eroi[0].pv = 1; tocca(s, 'chierica'); ev = R.esegui(s, 'cura', 'lui');          // vale anche se non colpisce nessuno
  assert.deepEqual([n.scritti, premi(ev, n), n.errori], [[], 1, 1]);
  n.scritti = ['lui', 'lei']; s.energia = 1000; s.fase = 'azione'; s.attore = 'pietra';
  n.marchiato = 1; ev = R.lanciaUlti(s, s.ulti, n.id);
  assert.deepEqual([n.scritti, premi(ev, n)], [[], 2]);
  for (let i = 0; i < 5; i++) { n.scritti = ['lei']; usa(s, 'lei', DATI.personaggi.lei.skill[0], n); }
  assert.equal(n.errori, pena.massimo);
  // chi non è scritto fa quello che vuole
  ({ s, n } = conBecchino()); n.scritti = ['lei'];
  ev = usa(s, 'lui', DATI.personaggi.lui.skill[0], n);
  assert.deepEqual([n.scritti, n.errori || 0], [['lei'], 0]);
});
test('becchino: ogni errore pesa sui suoi colpi, e il primo da solo non fa cadere nessuno', () => {
  const { pena } = regola('becchino'), quanto = errori => { const { s, n } = conBecchino(); n.errori = errori; n.attacco = 1; intero(s); return { s, ...colpo(s, n, 'palata') }; };
  const [a, b, c] = [0, 1, 2].map(quanto);
  for (const e of b.s.eroi) { const danno = x => x.previsto.colpi.filter(q => q.id === e.id).reduce((t, q) => t + q.danno + q.assorbito, 0); assert.ok(danno(b) > danno(a) && danno(c) > danno(b), e.id); }
  for (const azione of ['palata', 'badilata']) { const { s, n } = conBecchino(); n.errori = 1; n.attacco = 1; for (const e of s.eroi) { e.pv = Math.round(e.pvMax * 0.2); e.granito = 0; } colpo(s, n, azione); assert.ok(s.eroi.every(e => e.pv > 0), azione); }
  assert.ok(pena.tutti * pena.massimo >= 1);
});
test('becchino: finita una barra il registro è vuoto, le fosse no; e uno scontro a metà si salva e si riprende', () => {
  const { p, s, n } = conBecchino();
  Object.assign(n, { scritti: ['lei', 'pietra'], errori: 2, pv: 1 });
  usa(s, 'lui', DATI.personaggi.lui.skill[0], n);
  assert.deepEqual([n.barra, n.scritti, n.errori], [2, [], 2]);
  colpo(s, n, 'scriveDue');
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual(letto.run.nemici, copia(s.nemici));
  n.scritti = ['nessuno'];
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, null);
});
test('becchino: l\'Auto fa sentire chi è scritto e finisce lo scontro; il premio si prende con la vittoria', () => {
  let giusti = 0, sbagliati = 0, vinte = 0;
  for (let seme = 1; seme <= 12; seme++) {
    const { p, s } = conBecchino(seme), prima = p.essenza;
    for (let i = 0; i < 4000 && R.inCorso(s); i++) {
      const u = s.fase === 'azione' && R.ultiAutomatica(s), m = s.fase === 'azione' && !u && R.sceltaAutomatica(s);
      const ev = s.fase === 'avanza' ? R.avanza(s) : s.fase === 'parata' ? R.risolviParata(s, 'blocco') : u ? R.lanciaUlti(s, u.ulti, u.bersaglio) : R.esegui(s, m.skill, m.bersaglio);
      finiti([s.nemici, s.eroi, ...s.nemici.map(n => R.regolaAttiva(s, n) || {})], 'becchino');
      for (const e of ev) if (e.tipo === 'cancellato') e.giusto ? giusti++ : sbagliati++;
    }
    R.incassa(p, s);
    assert.equal(p.essenza - prima, s.fase === 'uscita' ? DATI.cimitero.lascito : 0);
    vinte += s.fase === 'uscita';
  }
  assert.ok(vinte > 0 && giusti > sbagliati * 3, `${vinte} vinte, ${giusti} giusti, ${sbagliati} sbagliati`);
});
