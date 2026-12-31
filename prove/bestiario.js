// Il bestiario: chi si incontra e si batte viene contato una volta sola, anche riprendendo una run; la pagina non svela niente e resta nei suoi bordi: node --test prove/bestiario.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, ZONE = Object.keys(DATI.regioni), ANIMALI = D.animali.tipi, copia = x => JSON.parse(JSON.stringify(x));
const { primaDeiLivelli } = require('./gear-vecchio');
const TUTTI = [...ZONE.flatMap(R.nemiciDi), ...ANIMALI];
function progressi(quante) {
  const p = R.nuoviProgressi();
  p.reclute = Object.keys(D.personaggi).filter(id => DATI.personaggi[id]?.arrivo);
  for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id, false);
  ZONE.slice(0, quante).forEach(id => { p.completate[id] = 1; p.scalati[id] = R.pianiDi(id).length; for (const t of R.nemiciDi(id)) if (t in p.vinti) p.vinti[t] = 1; });
  return p;
}
// Combatte da solo contro nemici con un punto vita, fino alla fine dello scontro. passo: che cosa fare dopo ogni azione. Restituisce chi è caduto
function combatte(p, s, passo = () => {}) {
  const caduti = [];
  for (let i = 0; i < 400 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, immune: null });
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    const chi = Object.fromEntries(s.nemici.map(n => [n.id, n]));
    let ev;
    if (s.fase === 'avanza') ev = R.avanza(s);
    else if (s.fase === 'parata') ev = R.risolviParata(s, 'fallita');
    else if (R.coperte(s)) ev = R.giraCarta(s, R.cartaAutomatica(s));
    else { const c = R.sceltaAutomatica(s); ev = R.esegui(s, c.skill, c.bersaglio); }
    for (const e of ev || []) if (e.tipo === 'morte') caduti.push(chi[e.id] || s.nemici.find(n => n.id === e.id));
    R.incassa(p, s);
    passo(s);
  }
  return caduti;
}
const conta = lista => lista.reduce((t, n) => ({ ...t, [n.tipo]: (t[n.tipo] || 0) + (n.volte || 1) }), {}), battuti = p => Object.fromEntries(Object.entries(p.bestiario.volte).filter(([, n]) => n));

test('ogni nemico sta in una zona sola, con un solo boss, e i suoi numeri sono quelli che si trovano al piano', () => {
  assert.equal(new Set(TUTTI).size, TUTTI.length);
  assert.deepEqual([...TUTTI].sort(), Object.keys(D.nemici).filter(t => ![R.BECCHINO, 'preso', 'caporale', 'caposquadra', 'avventizio'].includes(t)).sort());
  for (const z of ZONE) assert.deepEqual(R.nemiciDi(z).filter(t => R.rango(t) === 'boss'), [DATI.regioni[z].capo]);
  const p = progressi(0), s = R.iniziaRun(p, 1);
  for (const n of s.nemici) { const { pv, attacco } = R.misureDi(n.tipo); assert.ok(n.pvMax >= pv[0] && n.pvMax <= pv[1] && Math.round(n.attacco) >= attacco[0] && Math.round(n.attacco) <= attacco[1], n.tipo); }
  for (const t of ANIMALI) assert.equal(R.misureDi(t), null);
});

test('nella torre si segna subito chi si incontra, e chi cade una volta sola anche se la run riparte da un salvataggio a ogni passo', () => {
  const p = progressi(0);
  let s = R.iniziaRun(p, 3);
  R.incassa(p, s);
  assert.deepEqual(new Set(Object.keys(p.bestiario.volte)), new Set(s.nemici.map(n => n.tipo)));
  assert.deepEqual(battuti(p), {});
  const caduti = combatte(p, s, x => {
    if (!R.inCorso(x)) return;
    const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x));
    assert.deepEqual(letto.progressi.bestiario, p.bestiario);
    assert.deepEqual(letto.run.bestiario, x.bestiario);
    R.incassa(letto.progressi, letto.run); R.incassa(letto.progressi, letto.run);
    assert.deepEqual(letto.progressi.bestiario, p.bestiario);
  });
  assert.ok(caduti.length);
  assert.deepEqual(battuti(p), conta(caduti.filter(n => !n.evocato)));
});

test('chi viene evocato si incontra, ma batterlo non conta; chi è preso dal boss non è un nemico', () => {
  const p = progressi(4), s = R.iniziaOmbra(p, 5, 're');
  for (let i = 0; i < 60 && !s.nemici.some(n => n.evocato); i++) {
    for (const u of [...s.eroi, ...s.nemici]) if (u.pv > 0) u.pv = u.pvMax;
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'fallita'); else { const c = R.sceltaAutomatica(s); R.esegui(s, c.skill, c.bersaglio); }
  }
  assert.ok(s.nemici.some(n => n.evocato));
  const caduti = combatte(p, s);
  assert.equal(s.ombre.re, 1);
  assert.ok(caduti.some(n => n.evocato));
  assert.deepEqual(battuti(p), { re: 1 });
  assert.ok(p.bestiario.volte.scheletro === 0);
  for (const b of [p.bestiario, s.bestiario]) assert.ok(!('preso' in b.volte));
});

test('un\'ombra affrontata più volte insieme conta tutte le volte; nei Sotterranei contano tutti', () => {
  const p = progressi(4), s = R.iniziaOmbra(p, 5, 'guardiano', null, 3);
  assert.equal(s.volte, 3);
  combatte(p, s);
  assert.equal(p.bestiario.volte.guardiano, p.ombre.guardiano);
  assert.equal(p.ombre.guardiano, 3);
  const q = progressi(3), o = R.iniziaOndate(q, 4), caduti = combatte(q, o);
  assert.ok(caduti.length);
  assert.deepEqual(battuti(q), conta(caduti.filter(n => !n.evocato)));
});

test('un boss diviso tra due squadre conta quando cade nell\'ultima metà', () => {
  const p = progressi(ZONE.length);
  p.quest = 3; p.oro = 1e9;
  p.ingaggi = [...R.capitoli]; R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id);
  const s = R.iniziaRun(p, 2, false, 'giardino'), piani = R.pianiDi('giardino'), ultimo = piani.at(-1);
  assert.ok(ultimo.gruppi.every(g => g.nemici.includes('giardiniera')));
  s.piano = piani.length;
  s.schiera.gruppi = ultimo.mete.map((_, i) => ultimo.mete.slice(0, i).flat().length);
  s.schiera.meta = 0; s.fase = 'schieramento';
  assert.ok(R.entraMeta(s));
  combatte(p, s);
  assert.equal(s.schiera.meta, 1);
  assert.equal(p.bestiario.volte.giardiniera, 0);
  if (s.fase === 'schieramento') R.entraMeta(s);
  combatte(p, s);
  assert.equal(p.bestiario.volte.giardiniera, 1);
});

test('nella Stampede ogni boss e ogni guardiano conta una volta, e le due squadre segnano nello stesso bestiario', () => {
  const p = R.tuttaLaGilda(progressi(ZONE.length)), s = R.iniziaStampede(p, 4, R.squadreProposte(p));
  assert.ok(s);
  for (let i = 0; i < 40 && R.inCorso(s); i++) {
    if (s.fase === 'schieramento') assert.ok(R.entraOndata(s)); else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else combatte(p, s);
    R.incassa(p, s);
  }
  assert.equal(p.stampede.vinte, 1);
  assert.deepEqual(battuti(p), Object.fromEntries(R.capiStampede.map(t => [t, 1])));
});

test('lezioni, saggio e sfida non segnano niente', () => {
  const p = progressi(ZONE.length);
  p.quest = 3; p.oro = 1e9;
  R.costruisciGilda(p); R.arruola(p, 'vera');
  for (const s of [R.iniziaLezione(p, Object.keys(DATI.scuola.lezioni)[0]), R.iniziaSaggio(p, 3, 'vera')]) { assert.ok(s); combatte(p, s); R.incassa(p, s); }
  const q = progressi(ZONE.length), sfida = R.iniziaSfida(q, 3);
  if (sfida) { combatte(q, sfida); assert.deepEqual(q.bestiario.volte, {}); }
  assert.deepEqual(p.bestiario, { volte: {}, almeno: [] });
});

// Un salvataggio com'era prima del bestiario
function vecchio(p, run = null) {
  const v = JSON.parse(R.scriviSalvataggio(p, {}, run));
  primaDeiLivelli(DATI, v).versione = 49;
  delete v.progressi.bestiario;
  if (v.run) delete v.run.bestiario;
  return JSON.stringify(v);
}
test('chi giocava già trova i piani superati, con il numero solo dove si sa', () => {
  const p = progressi(1);
  Object.assign(p.vinti, { guardiano: 4, re: 3 }); p.ombre.re = 2; p.scalati.fucina = 2;
  const { progressi: q } = R.leggiSalvataggio(vecchio(p)), { volte, almeno } = q.bestiario;
  assert.equal(volte.re, 5); assert.equal(volte.guardiano, 4);
  assert.ok(!almeno.includes('re') && almeno.includes('scheletro') && volte.scheletro === 1);
  const visti = new Set(R.pianiDi('fucina').slice(0, 2).flatMap(x => x.gruppi.flatMap(g => g.nemici)));
  for (const t of R.nemiciDi('fucina')) assert.equal(t in volte, visti.has(t), t);
  for (const t of [...ANIMALI, 'colosso', 'gladiatore']) assert.equal(R.conosciuto(q, t), null);
  assert.deepEqual(R.conosciuto(q, 'scheletro'), { battuto: true, volte: 1, almeno: true });
  const nuovo = R.leggiSalvataggio(vecchio(R.nuoviProgressi()));
  assert.deepEqual(nuovo.progressi.bestiario, { volte: {}, almeno: [] });
});
test('una run a metà di un vecchio salvataggio si riprende, e chi è in campo risulta incontrato', () => {
  const p = progressi(0), s = R.iniziaRun(p, 6);
  R.incassa(p, s);
  const letto = R.leggiSalvataggio(vecchio(p, s));
  assert.ok(letto.run);
  assert.deepEqual(new Set(Object.keys(letto.run.bestiario.volte)), new Set(s.nemici.map(n => n.tipo)));
});
test('una voce rovinata si butta e il resto si legge', () => {
  const p = progressi(1), v = JSON.parse(R.scriviSalvataggio(p));
  for (const [b, volte, almeno] of [[undefined, {}, []], [null, {}, []], ['x', {}, []], [{ volte: 3 }, {}, []], [{ volte: { re: -1, bruto: 1.5, drago: 2, preso: 1, arciere: 4, spettro: 0 }, almeno: ['re', 'spettro', 'arciere', 'arciere', 7, {}] }, { arciere: 4, spettro: 0 }, ['arciere']]]) {
    v.progressi.bestiario = b;
    assert.deepEqual(R.leggiSalvataggio(JSON.stringify(v))?.progressi.bestiario, { volte, almeno });
  }
});

// --- La pagina ---
const legende = {};                           // i numeri della legenda sono lenti: qui si calcolano una volta per lingua
function apri(lingua, largo, alto, p, zona, tipo) {
  const S = schermata(lingua, largo, alto, S => S.bestiario(S.corpo, S.partita));
  Object.assign(S.partita.progressi, p);
  Object.assign(S, { luogo: 'bestiario', base: 'villaggio', zonaBestie: zona, bestiaVista: tipo, valoriLegenda: legende[lingua] });
  S.rifai();
  legende[lingua] = S.valoriLegenda;
  return S;
}
const tutto = S => [...S.cornice.scritte, ...S.corpo.scritte].map(t => t.t).join('\n');
function pieno(quante = ZONE.length, volte = 1234) { const p = progressi(quante); p.gilda = quante > 7 ? Object.keys(DATI.gilda.personaggi) : null; p.bestiario = { volte: Object.fromEntries(R.zoneBestiario(p).flatMap(z => z.nemici).map(t => [t, volte])), almeno: ['scheletro', 'giardiniera'] }; return p; }

for (const [largo, alto] of [[640, 360], [851, 424], [960, 540], [360, 640], [412, 747], [541, 981]]) for (const lingua of Object.keys(TESTI)) test(`${largo}x${alto} ${lingua}: niente esce dalle caselle né dal riquadro`, () => {
  const verticale = alto > largo, mai = progressi(ZONE.length);
  for (const [come, p] of [['battuti', pieno()], ['visti', pieno(ZONE.length, 0)], ['mai visti', mai]]) for (const z of R.zoneBestiario(p)) for (const tipo of z.nemici) {
    const zona = z.regione ?? 'ovunque', S = apri(lingua, largo, alto, copia(p), zona, tipo), { cornice: c, corpo: f } = S, chi = `${come} ${zona} ${tipo}`, caselle = c.tocchi.filter(t => t.elenco);
    assert.equal(caselle.length, z.nemici.length);
    assert.equal(S.bestiaVista, tipo);
    const fondo = Math.max(...caselle.map(t => t.y + t.a)), spazio = verticale ? largo : largo - ASPETTO.bestiario.lato(largo);
    assert.ok(fondo <= (verticale ? alto - 220 : alto), `${chi}: le caselle arrivano a ${fondo}`);
    for (const t of caselle) {
      assert.ok(t.x >= 0 && t.x + t.l <= spazio - 4, chi);
      const sue = c.scritte.filter(q => q.x >= t.x && q.x < t.x + t.l && q.y >= t.y && q.y < t.y + t.a);
      for (const q of sue) { assert.ok(q.x >= t.x + 3 && q.x + q.l <= t.x + t.l - 3 && dentro(q, t), `${chi}: "${q.t}" esce dalla casella`); assert.ok(!sue.some(o => o !== q && o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${chi}: "${q.t}" coperta`); }
    }
    const dietro = f.scritte, l = (verticale ? largo : ASPETTO.bestiario.lato(largo)) - 8;
    for (const [i, q] of dietro.entries()) {
      assert.ok(q.x >= 8 && q.x + q.l <= l, `${chi}: "${q.t}" esce dal riquadro`);
      assert.ok(q.y + q.a <= f.y + 4, chi);
      for (const o of dietro.slice(i + 1)) assert.ok(!(o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${chi}: "${q.t}" sopra a "${o.t}"`);
    }
    assert.ok(!/undefined|\{|NaN|null|\[object/.test(tutto(S)), `${chi}: ${tutto(S)}`);
    assert.ok(![...c.scritte, ...f.scritte].some(q => /\d{5,}/.test(q.t)), `${chi}: migliaia attaccate`);
  }
});

test('chi colpisce per una parte della vita la dice al posto dell\'attacco, nelle due lingue', () => {
  const { misureDi } = R;
  for (const lingua of Object.keys(TESTI)) for (const [parte, scritto] of [[[0.4, 0.4], '40'], [[0.36, 0.42], '36-42']]) for (const [largo, alto] of [[640, 360], [360, 640]]) {
    R.misureDi = tipo => ({ ...misureDi(tipo), parteVita: parte });
    try {
      const S = schermata(lingua, largo, alto, S => S.numeriBestia(S.corpo, 'cappotto', 'cima')), f = S.corpo;
      S.rifai();
      const nuove = f.scritte, riga = nuove.find(q => q.t === TESTI[lingua].grafica.bestiario.parteVita.replace('{percento}', scritto));
      assert.ok(riga, `${lingua}: ${nuove.map(q => q.t)}`);
      assert.ok(riga.x >= f.x && riga.x + riga.l <= f.x + f.largo + 1);
      assert.ok(nuove.every(q => q === riga || q.y !== riga.y || q.x + q.l <= riga.x), 'non tocca il suo nome');
    } finally { R.misureDi = misureDi; }
  }
});
test('chi non si è mai incontrato non ha nome, e le zone chiuse non si nominano', () => {
  for (const lingua of Object.keys(TESTI)) {
    const T = TESTI[lingua], p = progressi(1);
    p.bestiario.volte = { scheletro: 2, arciere: 0 };
    for (const [zona, tipo] of [['cripta', 're'], ['cripta', 'arciere'], ['fucina', 'colosso'], ['ovunque', 'gazza']]) {
      const S = apri(lingua, 640, 360, copia(p), zona, tipo), scritto = tutto(S);
      for (const t of TUTTI.filter(t => !(t in p.bestiario.volte))) assert.ok(!scritto.includes(T.nemici[t].nome), `${lingua}: ${T.nemici[t].nome}`);
      for (const z of ZONE.slice(2)) assert.ok(!scritto.includes(T.regioni[z].breve) && !scritto.includes(T.regioni[z].nome), z);
      assert.ok(S.cornice.scritte.some(q => q.t.endsWith(`2/${R.nemiciDi('cripta').length + R.nemiciDi('fucina').length + ANIMALI.length}`)));
      const mosse = scritto.includes(T.grafica.bestiario.mosse);
      assert.ok(!mosse, `${tipo}: si leggono già le mosse`);
    }
    const S = apri(lingua, 640, 360, copia(p), 'cripta', 'scheletro');
    assert.ok(tutto(S).includes(T.grafica.bestiario.mosse) && tutto(S).includes(R.misureDi('scheletro').pv.join(' - ')));
    S.cornice.tocchi.find(t => t.elenco?.[1] === 'arciere').azione();
    assert.equal(S.bestiaVista, 'arciere');
  }
});
test('di ogni nemico battuto si leggono tutte le mosse, comprese quelle delle altre fasi e dei due lati', () => {
  const p = pieno();
  for (const lingua of Object.keys(TESTI)) for (const z of R.zoneBestiario(p)) for (const tipo of z.nemici) {
    const S = apri(lingua, 960, 540, copia(p), z.regione ?? 'ovunque', tipo), scritto = S.corpo.scritte.map(q => q.t).join(' '), { schema, atti = [], fase2, lati = [] } = D.nemici[tipo];
    for (const a of [schema, atti, fase2?.schema || [], lati].flat(4)) { const primo = TESTI[lingua].azioniNemici[a].split('{')[0].trim(); assert.ok(scritto.includes(primo), `${lingua} ${tipo}: manca ${a} (${primo})`); }
  }
});
test('senza la gilda non si parla di acqua, fulmine e natura', () => {
  const p = pieno(), T = TESTI.it.grafica.legenda.nemici;
  assert.ok(tutto(apri('it', 960, 540, copia(p), 'giardino', 'rovo')).includes(T.temeFulmine[0]));
  assert.ok(!tutto(apri('it', 960, 540, { ...copia(p), gilda: null }, 'giardino', 'rovo')).includes(T.temeFulmine[0]));
});
