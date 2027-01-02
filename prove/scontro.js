// L'interfaccia dello scontro: i posti, il bersaglio indicato, gli stati su una riga, il foglio di uno solo, e gli agganci per le cose nuove. node --test prove/scontro.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, TESTI, R, Partita } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const D = R.dati, LINGUE = Object.keys(TESTI), avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), mossaDi = id => D.skill[id] || D.ulti[id];
const larga = testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0), niente = () => {};
const { Pannello, Legenda, Stati, postiScontro, ETICHETTE, TASTI_SCONTRO, SEGNI_SCHEDA, POSTI, Totale, Glossario, scostaNomi, alzaTarghe } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'mossaDi', 'segno', 'Controller', 'document', 'aspettoDi', 'Effetti', 'Phaser',
  ['mattoni.js', 'stati.js', 'glossario.js', 'legenda.js'].map(leggi).join('\n') + require('./pannello') + '; return { Pannello, Legenda, Stati, postiScontro, ETICHETTE, TASTI_SCONTRO, SEGNI_SCHEDA, POSTI, Totale, Glossario, scostaNomi, alzaTarghe };')(
  ASPETTO, D, D, R, TESTI, mossaDi, n => (n > 0 ? '+' : '') + n, { modo: null }, { fullscreenEnabled: true }, id => ASPETTO.unita[id], { fai: niente, tocco: f => f() }, { TintModes: { FILL: 1 } });
const MISURE = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [360, 653], [412, 915], [1080, 1080]];
const formato = (l, a) => ASPETTO.formati[a > l ? 'verticale' : 'orizzontale'].disponi(l, a);
const separati = (p, q) => p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[3] <= q[1] || q[1] + q[3] <= p[1];

// La squadra della gilda in cui c'è quel personaggio: i primi sei, o gli ultimi quattro
const conLui = id => { const sei = require('./carica').seiGilda(R.dati); return id === true || sei.includes(id) ? sei : Object.keys(R.dati.gilda.personaggi).filter(x => !sei.includes(x)); };
// Una partita vera a metà di uno scontro, senza stanza. gilda: true o uno dei suoi. L'animazione non c'è: si segna che cosa partirebbe
function scontro({ regione = 'castello', piano = 3, lingua = 'it', l = 640, a = 360, attore = 'lei', gilda = false, squadra = null } = {}) {
  const pr = require('./carica').tutteLeUlti(R, R.nuoviProgressi());
  for (const m of [pr.completate, pr.vinti]) for (const id in m) m[id] = 1;
  pr.reclute = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id));
  const stato = D.regioni[regione].stagioni && !squadra ? (s => (R.entraMeta(s), s))(R.iniziaRun(R.tuttaLaGilda(pr), 7, false, regione)) : squadra ? R.nuovaRun(7, pr, false, regione, 0, null, squadra) : gilda ? R.iniziaGilda(pr, 7, regione, conLui(gilda)) : R.nuovaRun(7, pr, false, regione);
  if (stato.fase === 'percorso') R.scegliStrada(stato, 0);   // Casa: prima la porta, poi il lato
  if (stato.fase === 'lato') R.scegliLato(stato, 0);
  Object.assign(stato, { fase: 'azione', attore: gilda ? stato.eroi[0].id : attore, punti: 5 });
  const p = Object.create(Partita.prototype), fatte = [];
  Object.assign(p, { lingua, progressi: pr, stato, occupato: false, auto: false, scelta: null, anteprima: null, ultiChiesta: null, vista: new Map([...stato.eroi, ...stato.nemici].map(u => [u.id, { ...u }])), nascosti: [], turni: [], energia: 0, punti: 5, favore: 0, intesa: 0,
    previsioni: R.previsioni(stato), inPericolo: new Set(), attore: () => null, incassa: ev => ev, riproduci(ev) { if (ev) fatte.push(ev); }, ciclo: niente, detto: () => '' });
  p.squadra = p.squadraNuova();
  const F = formato(l, a), scritte = [], icone = [], zona = () => ({ input: { enabled: false }, setPosition(x, y) { Object.assign(this, { x, y }); return this; }, setSize(w, h) { Object.assign(this, { width: w, height: h }); return this; } });
  const segnato = { larga, scheda: niente, barra: niente, ritratto: () => ({ setAlpha: niente }), colore: niente, fondo: { fillStyle: niente, fillRect: niente }, sottolinea: niente,
    icona(x, y, t) { icone.push({ x, y, t }); const o = { setAlpha: () => o, setTint: () => o, setTintMode: () => o }; return o; }, testo(x, y, t, c) { if (t) scritte.push({ x, y, l: larga(t), t, c }); } };
  const P = Object.assign(Object.create(Pannello.prototype), segnato, { partita: p, scena: { formato: F }, scritte, icone, targhe: new Map(), parole: [], pulsa: true, zonaAnnulla: zona() });
  P.legenda = Object.assign(Object.create(Legenda.prototype), { pannello: P, pagina: 0, pagine: [] });
  P.etichette = ETICHETTE.map(e => ({ ...e, posto: null, zona: zona() }));
  P.TASTI = TASTI_SCONTRO.map(t => ({ ...t, zona: zona() }));
  P.zonaBuff = zona(); P.zonaPausa = zona();
  p.pannello = { disegna: niente, legenda: P.legenda };
  return { p, P, F, fatte, stato, zona };
}

test('schede, ulti, punti e mosse stanno nello schermo e non si toccano, con qualsiasi squadra', () => {
  for (const [l, a] of MISURE) for (let n = 2; n <= 6; n++) for (const coppia of [[0, 1], []]) {
    const F = formato(l, a), P = postiScontro(F, n, coppia), m = P.skill, caso = `${l}x${a}, in ${n}`;
    const mosse = m.posti.map(([x, y]) => [x, y, m.largo, m.alto]), tutti = [...P.schede, ...mosse, [P.punti[0], P.punti[1], P.intesa - P.punti[0], 11]];
    for (const [x, y, w, h] of tutti) assert.ok(x >= 4 && x + w <= l - 3 && y > F.scena && y + h <= a - 2, `${caso}: ${[x, y, w, h]}`);
    tutti.forEach((q, i) => tutti.slice(i + 1).forEach(k => assert.ok(separati(q, k), `${caso}: ${q} e ${k}`)));
    assert.ok(P.schede[0][2] >= 53 && m.largo >= 93, `${caso}: troppo strette`);
    assert.ok(P.schede[0][1] - 3 >= F.messaggio.y + F.messaggio.righe * 14 - 3, `${caso}: la scheda di chi è di turno copre il messaggio`);
    if (coppia.length) assert.equal(P.insieme[2], P.schede[1][0] + P.schede[1][2] - P.schede[0][0], 'la ulti in due passa sotto a tutti e due');
  }
});

test('nessuna descrizione viene tagliata, in tutte e due le lingue, prima e dopo aver scelto', () => {
  for (const lingua of LINGUE) for (const [l, a] of [[640, 360], [360, 640]]) for (const di of Object.keys(D.personaggi)) {
    const gilda = R.dellaGilda(di) && di, s = scontro({ lingua, l, a, gilda, regione: 'arena' }), { p, P, F, stato } = s;
    if (!stato.eroi.some(e => e.id === di)) continue;
    stato.attore = di;
    for (const id of D.personaggi[di].skill) for (const come of ['scelta', 'anteprima']) {
      p.scelta = p.anteprima = null;
      if (come === 'scelta') { if (R.blocco(stato, id)) continue; p.toccaSkill(id); } else p.anteprima = id;
      P.scritte.length = 0;
      P.disegnaMessaggio();
      const detto = P.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' '), fine = p.testoMossa(id).split('\n').at(-1).split(' ').slice(-2).join(' ');
      assert.ok(detto.includes(p.nomeMossa(id)) || come === 'scelta', `${lingua} ${id}`);
      assert.ok(detto.includes(fine), `${lingua} ${l}x${a} ${id} (${come}): manca la fine, "${detto}"`);
      for (const q of P.scritte) assert.ok(q.x + q.l <= F.messaggio.x + F.messaggio.largo + 1, `${lingua} ${id}: "${q.t}" esce`);
    }
  }
});

test('nemmeno le descrizioni delle ulti vengono tagliate: di John e Jane, di ognuno e di due compagni', () => {
  for (const lingua of LINGUE) for (const [l, a] of [[640, 360], [360, 640]]) for (const id of Object.keys(D.ulti)) {
    const { di, con } = D.ulti[id], { p, P, F, stato } = scontro({ lingua, l, a, regione: 'arena', squadra: D.ulti[id].sola ? [di, 'chierica'] : ['lui', 'lei', ...[di, con].filter(Boolean)] });
    for (const e of stato.eroi) e.attacco *= 100;   // i danni di fine gioco, con tre cifre in più
    p.lettura = id;
    P.disegnaMessaggio();
    const detto = P.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' '), fine = p.testoMossa(id).split('\n').at(-1).split(' ').slice(-2).join(' ');
    assert.ok(detto.includes(fine), `${lingua} ${l}x${a} ${id}: manca la fine, "${detto}"`);
    for (const q of P.scritte) assert.ok(q.x + q.l <= F.messaggio.x + F.messaggio.largo + 1, `${lingua} ${id}: "${q.t}" esce`);
  }
});

test('con Promessa da bambini le mosse sono sei, su due file, e non si toccano', () => {
  for (const [l, a] of MISURE) for (let n = 2; n <= 6; n++) {
    const F = formato(l, a), tre = postiScontro(F, n, [0, 1]).skill, sei = postiScontro(F, n, [0, 1], 6).skill, caso = `${l}x${a}, in ${n}`;
    const posti = sei.posti.map(([x, y]) => [x, y, sei.largo, sei.alto]), su = tre.posti[0][1];
    assert.equal(posti.length, 6);
    assert.ok(sei.alto >= 26, `${caso}: troppo basse, ${sei.alto}`);
    for (const [x, y, w, h] of posti) assert.ok(x >= 4 && x + w <= l - 3 && y >= su && y + h <= su + tre.alto, `${caso}: ${[x, y, w, h]}`);
    posti.forEach((q, i) => posti.slice(i + 1).forEach(k => assert.ok(separati(q, k), `${caso}: ${q} e ${k}`)));
  }
  for (const lingua of LINGUE) for (const [l, a] of MISURE) {
    const { p, P, stato } = scontro({ lingua, l, a, attore: 'lui' }), lui = stato.eroi.find(e => e.id === 'lui'), lei = stato.eroi.find(e => e.id === 'lei');
    lui.unione = { con: 'lei', turni: 3 };
    p.vista.set('lui', { ...lui }).set('lei', { ...lei });
    P.disegnaSkill();
    const { posti, largo, alto } = P.comandi().skill;
    assert.equal(posti.length, 6);
    for (const [x, y] of posti) {
      const sue = P.scritte.filter(q => q.x >= x && q.x < x + largo && q.y >= y && q.y < y + alto);
      assert.equal(sue.length, 3, `${lingua} ${l}x${a}: nome, costo e danno`);
      for (const q of sue) assert.ok(q.x + q.l <= x + largo - 1 && q.y + 11 <= y + alto, `${lingua} ${l}x${a}: "${q.t}" esce`);
      const [costo, danno] = sue.filter(q => q.y === Math.max(...sue.map(s => s.y))).sort((q, k) => q.x - k.x);
      assert.ok(costo.x + costo.l + 14 <= danno.x, `${lingua} ${l}x${a}: ${costo.t} e ${danno.t} si toccano`);
    }
  }
});

test('la striscia di Promessa dice di chi si aspetta il turno, ed è pronta solo in quello della guida', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const guida of ['lui', 'lei']) {
    const altro = guida === 'lui' ? 'lei' : 'lui', { p, P, stato } = scontro({ lingua, l, a, attore: altro }), pronta = TESTI[lingua].grafica.scontro.pronta, [x, y, w, h] = P.comandi().insieme, caso = `${lingua} ${l}x${a} ${guida}`;
    const legge = () => { P.scritte.length = 0; p.occupato = false; P.disegnaInsieme(p.ulti, x, y, w, h); for (const q of P.scritte) assert.ok(q.x >= x && q.x + q.l <= x + w && q.y >= y, `${caso}: "${q.t}" esce`); return P.scritte.map(q => q.t); };
    p.guida(guida);
    assert.equal(stato.guida, guida);
    Object.assign(stato, { ulti: 'promessa', energia: 150 }); p.energia = 150;
    assert.ok(legge().some(t => t.includes(p.nomeEroe(guida))), `${caso}: ${legge()}`);
    p.toccaUlti();
    assert.ok(p.detto().includes(p.nomeEroe(guida)), 'e chi la tocca lo legge');
    stato.attore = guida;
    assert.ok(legge().includes(pronta), caso);
    stato.eroi.forEach(e => Object.assign(e, { pv: e.pvMax }));
    assert.ok(R.lanciaUlti(stato, 'promessa', null));
    p.allinea();
    assert.equal(p.ulti, 'mantenuta');
    assert.ok(!legge().includes(pronta), `${caso}: non nello stesso turno`);
    stato.eroi.find(e => e.id === guida).unione.turni--;
    assert.ok(legge().includes(pronta), `${caso}: dal turno dopo, senza energia`);
  }
});
test('la mossa scelta di nuovo colpisce chi è indicato, e con il mouse o le frecce si cambia', () => {
  const { p, fatte, stato } = scontro(), vivi = stato.nemici.filter(n => n.pv > 0);
  assert.ok(vivi.length > 1);
  p.vista.get(vivi[1].id).pv = 1;
  p.toccaSkill('freccia');
  assert.equal(p.indicato(), vivi[1].id, 'di partenza, quello a cui manca meno');
  assert.ok(p.detto().includes(p.nome(vivi[1].id)));
  p.indica(vivi[0].id);
  assert.ok(p.detto().includes(p.nome(vivi[0].id)), 'il messaggio segue chi è indicato');
  p.toccaSkill('freccia');
  assert.deepEqual(fatte[0].find(e => e.bersagli)?.bersagli, [vivi[0].id]);
  assert.equal(p.mirato, vivi[0].id, 'al turno dopo si riparte da lui');
});
test('chi è immune non è mai quello indicato di partenza', () => {
  const { p, stato } = scontro(), [a, b] = stato.nemici;
  for (const u of [a, p.vista.get(a.id)]) Object.assign(u, { immune: 'arma', pv: 1 });
  p.toccaSkill('freccia');
  if (R.esitoColpo(stato, 'freccia', a) === 'immune') assert.equal(p.indicato(), b.id);
});
test('annulla lascia perdere la mossa, e chiude prima il foglio', () => {
  const { p, stato } = scontro();
  assert.ok(!p.daAnnullare);
  p.toccaSkill('freccia'); p.dettagli = stato.nemici[0].id;
  p.annulla(); assert.equal(p.dettagli, null); assert.equal(p.scelta, 'freccia');
  p.annulla(); assert.equal(p.scelta, null); assert.ok(!p.daAnnullare);
});

test('sotto a un nemico c\'è una riga sola: ciò che non ci sta diventa un numero, e prima viene ciò che è cambiato', () => {
  const tutto = { guscio: 1, immune: 'fuoco', legame: 32500, marchiato: 2, sbilanciato: 1, fuoco: 3, braci: 4, lastre: 3, scudo: 42368, ferita: 14247, maledetto: 2, posa: 1, traccia: 'fulmine', rogo: 10, rogoTurni: 3, spore: 5, corroso: 2, spaccato: 2 };
  for (const [l, a] of MISURE) for (const addosso of [{}, { marchiato: 1 }, { ferita: 14247, scudo: 42368 }, tutto]) {
    const { P, p, stato } = scontro({ l, a }), u = Object.assign(p.vista.get(stato.nemici[0].id), addosso), massimo = P.largaStati(u), quanti = Stati.nemico(u, p.vista).length;
    const { voci, altri, l: lunga } = P.scegliStati(u, massimo);
    assert.ok(lunga <= massimo || !quanti, `${l}x${a}: ${lunga} su ${massimo}`);
    assert.equal(voci.length + altri, quanti);
    if (addosso === tutto) { assert.ok(altri > 0 && voci.length >= 2, `${l}x${a}: ${voci.length}`); assert.ok(voci.every(v => !Stati.fisso(v.id))); }
  }
});
test('nel foglio di un nemico ci sono la vita, che cosa farà e tutti i suoi stati, divisi in pagine che ci stanno', () => {
  for (const lingua of LINGUE) for (const [l, a] of [[640, 360], [360, 640]]) {
    const { P, p, F, stato } = scontro({ lingua, l, a }), n = stato.nemici[0], u = Object.assign(p.vista.get(n.id), { marchiato: 2, ferita: 14247, scudo: 300, braci: 4, posa: 1 }), A = ASPETTO.legenda;
    Object.assign(P.legenda, { larga });
    const largo = F.legenda.foglio[2] - A.bordo * 2 - A.icona, voci = P.legenda.vociDi(u, largo), testo = voci.map(v => v.righe.join(' ')).join(' ');
    assert.equal(voci.length, 2 + Stati.nemico(u, p.vista).length);
    assert.ok(testo.includes(p.nome(n.id)) && testo.includes(`${u.pv}/${u.pvMax}`) && testo.includes(p.cifra(14247)), testo);
    for (const v of voci) { assert.ok(ASPETTO.icone.nomi.includes(v.icona), v.nome); for (const r of v.righe) assert.ok(larga(r) <= largo, r); }
    for (const g of P.legenda.impagina(voci, F.legenda.foglio[3] - A.bordo * 2)) assert.ok(g.alto <= F.legenda.foglio[3] - A.bordo * 2, 'una voce non sta nella pagina');
  }
});
test('nel foglio di ogni personaggio ci sono la sua ulti e la sua passiva, e ogni voce sta in una pagina', () => {
  for (const lingua of LINGUE) for (const gilda of [false, true]) {
    const { P, p, F, stato } = scontro({ lingua, gilda, regione: 'arena' }), A = ASPETTO.legenda;
    Object.assign(P.legenda, { larga });
    for (const e of stato.eroi) {
      const voci = P.legenda.vociDi(p.vista.get(e.id), F.legenda.foglio[2] - A.bordo * 2 - A.icona);
      assert.ok(voci.length >= 3, e.id);
      for (const v of voci) { assert.ok(ASPETTO.icone.nomi.includes(v.icona), v.nome); assert.ok(v.righe.length <= 6, `${lingua} ${e.id}: ${v.righe.length} righe, "${v.nome}"`); assert.ok(!v.righe.join().includes('{'), v.righe.join()); }
    }
  }
});
test('toccando qualcuno senza una mossa si apre il suo foglio, e un secondo tocco lo chiude', () => {
  const { p, P, stato } = scontro(), [n] = stato.nemici;
  p.toccaNemico(n.id); assert.equal(P.daLeggere().id, n.id);
  p.toccaNemico(n.id); assert.equal(P.daLeggere(), null);
  p.toccaEroe('lui'); assert.equal(P.daLeggere().id, 'lui');
  p.toccaSkill('freccia'); assert.equal(P.daLeggere(), null, 'scegliendo una mossa si chiude');
});

test('le intenzioni in breve: un attacco e basta è il danno con il volto di chi lo prende', () => {
  const { p, P, stato } = scontro(), n = stato.nemici[0], i = { tipo: 'colpo', azione: 'attacco', danno: 163, bersaglio: 'lui', colpi: [{ id: 'lui', danno: 163 }] };
  assert.deepEqual(P.righeBrevi(i, n, false).map(r => [r[0], r[3]]), [['−163', ['lui']]]);
  const altro = P.righeBrevi({ ...i, azione: 'mannaia', perReato: true }, n, false);
  assert.equal(altro[0][0], p.nomeAzione('mannaia')); assert.deepEqual(altro[1][3], ['lui']); assert.equal(altro.length, 3);
  const fila = P.righeBrevi({ ...i, perfora: true, colpi: [{ id: 'lui', danno: 900 }, { id: 'lei', danno: 300 }] }, n, false), ordine = R.fila(stato).map(e => e.id).filter(id => ['lui', 'lei'].includes(id));
  assert.equal(fila.length, 2); assert.deepEqual(fila[1][3], ordine);
  assert.ok(P.righeIntento(i, n, false).flat().join(' ').includes(p.nome('lui')), 'nel foglio resta scritto per esteso');
});
test('un nemico può avere due intenzioni, una spenta o coperta', () => {
  const { p, P, stato } = scontro(), n = stato.nemici[0], [{ i }] = p.intenti(n.id);
  p.intenti = () => [{ i }, { i, spento: true, segno: 'parata' }, { i, coperta: true }];
  const [a, b, c] = P.riquadriIntento(n, false);
  assert.ok(!a.spento && b.spento && b.l === a.l + 16); assert.equal(c.righe[0][0], '?'); assert.ok(!c.cade);
});
test('una targa nuova trova posto da sola e si può toccare; un pulsante che non c\'è non lascia un buco', () => {
  for (const [l, a] of [[640, 360], [360, 640]]) {
    const { P, p, F, zona } = scontro({ l, a });
    P.etichette = [{ id: 'favore', c: () => true, disegna: () => 90, zona: zona() }, { id: 'no', c: () => false, zona: zona() }, { id: 'bivio', c: () => true, disegna: () => 120, parole: ['x'], zona: zona() }];
    P.disegnaEtichette();
    assert.deepEqual(P.inVista().map(e => e.id), ['favore', 'bivio']);
    const [x, y] = P.inVista().map(e => e.posto);
    assert.ok(separati(x, y)); assert.ok(P.etichette[2].zona.input.enabled && !P.etichette[1].zona.input.enabled);
    P.disponiTasti();
    const prima = P.TASTI.map(t => t.x), buff = P.postoBuff()[0], via = P.TASTI[2].l + 4;
    P.TASTI[2].c = () => false;
    P.disponiTasti();
    const dopo = P.TASTI.map(t => t.x);
    assert.equal(dopo[2], null); assert.equal(dopo[3], prima[3]); assert.equal(dopo[1], prima[1] + via); assert.ok(!P.TASTI[2].zona.input.enabled);
    assert.equal(P.postoBuff()[0], buff + (F.cima ? 0 : via)); assert.ok(P.postoBuff()[0] + P.postoBuff()[2] <= dopo[0] || F.cima);
  }
});
test('un segno in più sulla scheda sta accanto al nome, che si accorcia', () => {
  const { P, p } = scontro();
  SEGNI_SCHEDA.push(u => (u.id === 'lui' ? { testo: '110%', icona: 'stella' } : null));
  try {
    P.disegnaEroe(p.vista.get('lui'), 0, 0, 53, 52);
    const riga = P.scritte.filter(q => q.y >= 30).sort((a, b) => a.x - b.x);
    assert.equal(riga.at(-1).t, '110%'); assert.ok(riga.at(-1).x + riga.at(-1).l <= 52);
    if (riga.length > 1) assert.ok(riga[0].x + riga[0].l <= riga[1].x - 14);
  } finally { SEGNI_SCHEDA.pop(); }
});
test('ogni mossa dice su chi va', () => {
  for (const lingua of LINGUE) { const { P } = scontro({ lingua }); for (const id of ['freccia', 'spazzata', 'cura', 'granito']) assert.ok(!P.suChi(id).includes('.'), id); }
});

test('in tre o più gli effetti di un colpo sono icone accanto al danno, e il foglio li scrive tutti', () => {
  const { p, P, stato } = scontro(), n = stato.nemici[0], i = { tipo: 'colpo', azione: 'mannaia', bersaglio: 'lui', danno: 163, scotta: 1, lento: 2, riflesso: 900, colpi: [{ id: 'lui', danno: 163 }] };
  const tanti = quanti => { stato.nemici = Array.from({ length: quanti }, (_, k) => ({ ...n, id: 'n' + k, pv: 10 })); return P.righeBrevi(i, n, false); };
  assert.deepEqual(tanti(3).map(r => r[5]).filter(Boolean), [['lento', 'scotta']]);
  assert.equal(tanti(3).length, 2);
  assert.equal(tanti(1).length, 4, 'da solo si legge per esteso');
  assert.equal(P.righeIntento(i, n, false).length, 5);
});

test('dove non c\'è posto un\'intenzione sta su una riga sola: il nome al posto del volto, e del turno ritardato la freccia', () => {
  const { p, P, stato } = scontro(), n = stato.nemici[0], strette = i => { p.previsioni = { [n.id]: i }; return P.riquadriIntento(n, true, 2)[0]; };
  p.intenti = id => [{ i: p.previsioni[id] }];
  const q = strette({ tipo: 'colpo', azione: 'mannaia', bersaglio: 'lui', danno: 975, ritarda: 2, colpi: [{ id: 'lui', danno: 975, posti: 7 }] });
  assert.deepEqual(q.righe.map(r => r[0]), ['−975 ' + p.nome('lui')]); assert.deepEqual(q.righe[0][2], { verso: 1, posti: 7 }); assert.ok(!q.righe[0][3]); assert.equal(q.h, 18);
  assert.equal(P.riquadriIntento(n, true, 1)[0].righe.length, 2, 'prima si prova con il volto e la riga del ritardo');
});
test('i pulsanti in alto hanno lo stesso spazio ai lati della scritta e tra uno e l\'altro, in ogni lingua e misura', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) {
    const { P, p, F } = scontro({ lingua, l, a }), riquadri = [];
    P.scheda = (x, y, w, h) => riquadri.push([x, y, w, h]);
    P.disponiTasti(); P.disegnaTasti(); P.disegnaPausa();
    assert.equal(P.scritte.length, 4);
    for (const { x, l: w, t } of P.scritte) {
      const [X, , W] = riquadri.find(([X, , W]) => x >= X && x + w <= X + W), sinistra = x - X, destra = X + W - (x + w - 1);
      assert.ok(sinistra >= 8 && Math.abs(sinistra - destra) <= 1, `${lingua} ${l}x${a} "${t}": ${sinistra} e ${destra}`);
    }
    const tutti = [...riquadri, P.postoBuff()], [tx, ty] = F.turni, barra = [tx, ty, P.postoTurno(D.generali.azioniInBarra + 1) - 3, 36];
    for (const q of tutti) { assert.ok(q[0] + q[2] <= l - 4); assert.ok(separati(q, barra), `${lingua} ${l}x${a}: ${q} sulla barra dei turni`); for (const r of tutti) if (q !== r) assert.ok(separati(q, r) && (q[1] !== r[1] || Math.max(q[0] - r[0] - r[2], r[0] - q[0] - q[2]) >= 4)); }
  }
});
test('nei Sotterranei e contro un\'ombra si vede tutto ciò che si vince, dove c\'è spazio, e non tocca niente', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const [caso, ondata, tomba, quante] of [...[1, 6, 12, 18].map(n => ['ondata ' + n, n, null, 3]), ['ombra', 0, 're', 2], ['prova', 0, R.PROVA, 1]]) {
    const { P, p, F, stato } = scontro({ lingua, l, a }), chi = `${lingua} ${l}x${a} ${caso}`;
    Object.assign(stato, { ondata, tomba });
    assert.equal(P.vociBuff().length, quante, chi);
    P.disponiTasti(); P.disegnaPiano(); P.disegnaPausa();
    const [x, y, w, h] = P.postoBuff(), suoi = P.icone.filter(i => i.x >= x && i.x < x + w && i.y >= y && i.y < y + h), [tx, ty] = F.turni;
    assert.ok([1, quante].includes(suoi.length), chi);
    if (l >= 851) assert.equal(suoi.length, quante, `${chi}: c'è spazio per tutte`);
    for (const q of P.scritte.filter(q => q.x >= x && q.y === y + 8)) assert.ok(q.x + q.l <= x + w - 8, `${chi}: "${q.t}" troppo vicina al bordo`);
    assert.ok(suoi[0].x - x >= 8, chi);
    assert.ok(P.postoPausa()[0] + P.postoPausa()[2] + 4 <= x, chi);
    for (const q of [P.postoBuff(), P.postoPausa()]) assert.ok(separati(q, [tx, ty, P.postoTurno(D.generali.azioniInBarra + 1) - 3, 36]), `${chi}: sulla barra dei turni`);
    for (const q of P.scritte.filter(q => q.x >= F.round[0] && q.x < P.postoPausa()[0] && q.y < 30 && P.postoPausa()[1] < 30)) assert.ok(q.x + q.l <= P.postoPausa()[0] - 2, `${chi}: "${q.t}" sotto al Menu`);
  }
});
test('il danno totale non tocca i bordi del suo riquadro, sta sotto ai pulsanti e in fila con loro', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const n of ['7', '43070', '1234567']) {
    const { P, F } = scontro({ lingua, l, a }), T = Object.assign(Object.create(Totale.prototype), { pannello: P, scena: { formato: F }, larga, pulisci() {} }), scritte = [];
    let box;
    T.scheda = (...q) => { box = q; }; T.testo = (x, y, t, c, scala = 1) => scritte.push({ x, y, l: (larga(t) - 1) * scala, a: 11 * scala });
    T.disegna(n);
    assert.equal(box[0] + box[2], l - 4);
    assert.ok(box[1] >= (F.cima || F.tasti + 28 + 7) + 10, 'staccato anche dalle lettere dei tasti');
    for (const s of scritte) { assert.ok(s.x - box[0] >= 10 && s.y - box[1] >= 5 && box[1] + box[3] - s.y - s.a >= 5, `${lingua} ${n}: ${JSON.stringify([box, s])}`); assert.equal(box[0] + box[2] - s.x - s.l, 11); }
  }
});
test('il danno totale: in cima non copre nome e vita di chi è più alto, negli altri scontri non si muove', () => {
  const F = { largo: 640, tasti: 4, inquadra: [0, 0] }, targa = [448, 34, 76, 31], fa = (stato, nomiAdesso, inquadra = [0, 0]) => Object.assign(Object.create(Totale.prototype), { scena: { formato: { ...F, inquadra } }, larga: t => t.length * 6, pannello: { nomiAdesso, partita: { stato, cifra: n => n.toLocaleString('it') } } }).posto(91, 49);
  const solito = fa({}, [targa]);
  assert.deepEqual(fa({ quote: {} }, []), solito);
  assert.deepEqual(fa({ quote: {} }, [[300, 34, 76, 31]]), solito, 'lontano: resta dov\'è');
  assert.deepEqual(fa({ quote: {} }, [targa]), [solito[0], 34 + 31 + 3, 91, 49]);
  assert.deepEqual(fa({ quote: {} }, [targa], [0, -30])[1], 64 + 31 + 3, 'dove la stanza è più in basso');
});
test('il danno totale: in verticale, con la Legenda aperta, sta sotto al suo foglio', () => {
  const F = { largo: 390, cima: 60, inquadra: [0, 0] }, fa = (riquadro, nomiAdesso = [], inBasso = false) => Object.assign(Object.create(Totale.prototype), { scena: { formato: { ...F, legenda: { inBasso } } }, larga: t => t.length * 6, pannello: { nomiAdesso, inVista: () => [], legenda: { riquadro }, partita: { stato: {}, cifra: n => n.toLocaleString('it') } } }).posto(91, 49)[1];
  assert.equal(fa([4, 48, 325, 103]), 154);
  assert.equal(fa([4, 48, 325, 103], [[300, 160, 76, 31]]), 194, 'e sotto alla vita di chi arriva lì');
  assert.equal(fa(null), 71, 'chiusa: dov\'era');
  assert.equal(fa([4, 48, 120, 103]), 71, 'un foglio stretto non ci arriva');
  assert.equal(fa([4, 427, 325, 103], [], true), 71, 'il foglio in basso non c\'entra');
});
test('il danno totale: se copre che cosa faranno i nemici se ne va prima, e quando torna la Legenda le lascia il posto', () => {
  const F = { largo: 390, cima: 60, legenda: { inBasso: false }, inquadra: [0, -20] }, attese = [], legenda = { riquadro: null }, postiIntento = new Map(), T = Object.assign(Object.create(Totale.prototype), {
    scena: { formato: F, time: { delayedCall: (ms, fai) => { const c = { ms, fai, via: false, remove() { c.via = true; } }; attese.push(c); return c; } } }, larga: t => t.length * 6, scheda() {}, testo() {}, pulisci() { this.vuoto = true; },
    pannello: { nomiAdesso: [], inVista: () => [], legenda, postiIntento, partita: { stato: {}, t: k => k, cifra: String } } });
  T.scansa(); assert.equal(attese.length, 0, 'non c\'è niente');
  T.segna(1234); const su = T.dove[1];
  T.scansa(); assert.deepEqual([attese.length, attese[0].ms, T.dove[1]], [1, ASPETTO.totale.resta, su]);
  legenda.riquadro = [4, 48, 325, 103]; T.scansa(); assert.equal(T.dove[1], 154);
  postiIntento.set('a', [T.dove[0] - 30, T.dove[1] - 20 + 10, 60, 30]);
  T.scansa(); T.scansa();
  assert.deepEqual([attese.length, attese[0].via, attese[1].ms], [2, true, ASPETTO.totale.scansa], 'una volta sola');
  attese[1].fai(); assert.equal(T.numero, null);
});
test('le scritte dei colpi: in verticale non finiscono dietro alla Legenda, e due insieme vanno una sotto all\'altra', () => {
  const messi = [], P = riquadro => Object.assign(Object.create(Pannello.prototype), { scena: { formato: { largo: 390, cima: 60, legenda: { inBasso: false }, inquadra: [0, -20] }, time: { now: 100 } }, legenda: { riquadro }, larga: t => t.length * 6, scriviNumero(x, y, t, c, scala) { messi.push([y, scala]); } });
  const b = { x: 250, y: 250, a: { piedi: [20, 100] } }, aperta = P([4, 48, 325, 103]);
  aperta.numero(b, 'Uno', 0, true, -44); aperta.numero(b, 'Due', 0, true);
  assert.deepEqual(messi.map(([y]) => y), [168, 201], 'sotto al foglio, che nella stanza finisce a 131, e una dopo l\'altra');
  messi.length = 0; P(null).numero(b, 'Uno', 0, true, -44);
  assert.deepEqual(messi, [[58, 3]], 'chiusa: dov\'era');
  // La stanza può cominciare prima o dopo lo schermo: contro il bordo una scritta resta intera, da tutti e due i lati
  const bordo = P(null), dove = []; bordo.scena.formato.inquadra = [125, -20]; bordo.scriviNumero = x => dove.push(x);
  for (const x of [130, 300, 512]) bordo.numero({ ...b, x, eroe: true }, 'Scudo', 0, false);
  assert.deepEqual(dove, [125 + 33, 300, 125 + 390 - 33]);
  // In orizzontale, sopra a chi arriva alla testata: sotto alla sua vita, e di lato al danno totale
  const lato = Object.assign(P(null), { nomiAdesso: [[212, 34, 76, 31]], totale: { dove: null, sinistra: () => 280, posto: () => [280, 70, 91, 49] } }); Object.assign(lato.scena.formato, { cima: 0, tasti: 4, inquadra: [0, 0] });
  let X; lato.scriviNumero = (x, y) => { X = [x, y]; };
  lato.numero({ ...b, y: 190 }, 'Uno', 0, true); assert.deepEqual(X, [250, 34 + 31 + 3 + 16 + 21]);
  lato.scena.time.now = 9000; lato.numero({ ...b, y: 190 }, 'Lungo', 0, true); assert.equal(X[0], 280 - 48);
  lato.scena.time.now = 18000; lato.numero({ ...b, y: 190 }, '−3.930.000', 0, true); assert.deepEqual(X, [250, 70 + 49 + 3 + 16 + 21], 'non ci sta di fianco: resta su di lui, sotto al danno totale');
  lato.totale.posto = () => [280, 117, 91, 49]; lato.scena.time.now = 22000; lato.numero({ ...b, y: 190 }, '−3.930.000', 0, true); assert.deepEqual(X, [250, 105], 'la targa è più in basso: ci sta sopra');
  lato.totale.posto = () => [280, 70, 91, 49];
  lato.scena.time.now = 27000;
  lato.numero({ ...b, y: 260 }, 'Uno', 0, true); assert.deepEqual(X, [250, 112], 'chi è più basso non si muove');
});
test('in cima, anche in quattro, nessun nome copre la vita di un altro; negli altri scontri le targhe restano dove sono', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE.filter(([l, a]) => l > a)) for (const tipi of [['stivaliVuoti', 'cappotto', 'stivaliVuoti', 'stivaliVuoti'], ['stivaliVuoti', 'cappotto', 'valigia', 'stivaliVuoti'], ['stivaliVuoti', 'cappotto', 'cappotto', 'stivaliVuoti'], ['cappotto', 'valigia', 'cappotto']]) {
    const { P, F } = scontro({ lingua, l, a }), nomi = Object.fromEntries(tipi.map((t, i) => ['n' + i, TESTI[lingua].nemici[t].nome + (tipi.filter(x => x === t).length > 1 ? ' A' : '')]));
    P.partita = { nome: id => nomi[id] };
    const posti = tipi.map((t, i) => { const [x, y] = F.posti.nemici[tipi.length - 1][i]; return { n: { id: 'n' + i }, u: { tipo: t, barra: 1, scudo: 0 }, alta: ASPETTO.unita[t].piedi[1], attore: { casa: { x, y } } }; });
    const r = posti.map(q => P.ingombro(q)), su = alzaTarghe(r);
    r.forEach(({ nome: [x, y, l] }, i) => r.forEach(({ barra: [bx, by, bl, ba] }, k) => { const alto = y - su[i], cima = by - su[k]; if (i !== k && x < bx + bl && bx < x + l) assert.ok(cima >= alto + 14 || alto >= cima + ba - 1, `${lingua} ${l}x${a} ${tipi}: il nome di ${i} copre la vita di ${k}`); }));
  }
});
test('lo scudo di un nemico ha una barra sua, piena, attaccata sotto alla vita e sopra alla sua testa', () => {
  const { P, p, stato } = scontro({ regione: 'osservatorio' }), n = stato.nemici.find(n => n.scudo), u = p.vista.get(n.id), alta = 40, C = ASPETTO.colori, pezzi = [];
  let colore; const g = { fillStyle: c => { colore = c; }, fillRect: (x, y, l, a) => pezzi.push({ x, y, l, a, colore }) };
  const vita = -alta - 11, spazio = P.barraScudo(g, -36, vita, 72, 1), [bordo] = pezzi, piena = pezzi.find(q => q.colore === C.scudo);
  assert.equal(piena.l, 72, 'intero: tutta piena'); assert.ok(piena.a >= 5 && piena.y >= vita + 2);
  assert.ok(bordo.x <= piena.x - 2 && bordo.x + bordo.l >= piena.x + 74 && bordo.y + bordo.a >= piena.y + piena.a + 2, 'un bordo scuro da due punti');
  assert.ok(vita + spazio <= -alta, 'non copre la testa');
  pezzi.length = 0; P.barraScudo(g, -36, vita, 72, 0.5);
  assert.equal(pezzi.find(q => q.colore === C.scudo).l, 36);
});
test('anche lo scudo di un personaggio ha una barra sua sotto alla vita, lunga quanto la vita che protegge', () => {
  for (const [l, a] of MISURE) for (const gilda of [false, true]) {
    const { P, p, stato } = scontro({ l, a, gilda, regione: 'teatro' }), C = ASPETTO.colori, pezzi = [], vite = [], [x, y, largo, alta] = P.comandi().schede[0], a2 = alta - POSTI.ulti;
    let colore; P.fondo = { fillStyle: c => { colore = c; }, fillRect: (x, y, l, a) => pezzi.push({ x, y, l, a, colore }) };
    P.barra = (g, x, y, l, a) => vite.push({ x, y, l, a });
    const u = p.vista.get(stato.eroi[0].id), disegna = scudo => { pezzi.length = vite.length = P.scritte.length = 0; u.scudo = scudo; P.disegnaEroe(u, x, y, largo, a2); return pezzi.find(q => q.colore === C.scudo); };
    const mezzo = disegna(Math.round(u.pvMax / 2)), [vita] = vite, fuori = pezzi[pezzi.indexOf(mezzo) - 2], nome = P.scritte.at(-1);
    assert.ok(Math.abs(mezzo.l - vita.l / 2) <= 1, 'metà della vita, metà della barra'); assert.ok(fuori.y >= vita.y + vita.a && mezzo.y >= fuori.y + 2);
    assert.ok(fuori.x >= x && fuori.l <= mezzo.l + 4 && nome.y + 1 >= fuori.y + fuori.a - 1, 'il riquadro finisce con lo scudo, sopra al nome');
    assert.ok(Math.abs(disegna(Math.round(u.pvMax / 10)).l - vita.l / 10) <= 1, 'appena ricevuto, uno piccolo si vede piccolo');
    const enorme = disegna(u.pvMax * 3), bordo = pezzi[pezzi.indexOf(enorme) - 2];
    assert.equal(enorme.l, vita.l); assert.ok(bordo.x + bordo.l <= x + largo, 'non esce dalla scheda');
    assert.ok(disegna(1).l >= 3, 'l\'ultimo punto si vede ancora'); assert.equal(disegna(0), undefined);
  }
});
test('la vita massima persa resta nella barra, in grigio: verde, vuoto e grigio fanno la barra intera', () => {
  for (const [l, a] of MISURE) {
    const { P, p, stato } = scontro({ l, a, regione: 'teatro', squadra: ['lui', 'lei', 'prefica', 'pietra'] }), C = ASPETTO.colori, pezzi = [], [x, y, largo, alta] = P.comandi().schede[0];
    let colore; P.fondo = { fillStyle: c => { colore = c; }, fillRect: (x, y, l, a) => pezzi.push({ x, y, l, a, colore }) };
    delete P.barra;   // quella vera, non quella finta delle altre prove
    const u = p.vista.get(stato.eroi[0].id), intera = u.pvMax, pezzo = c => pezzi.find(q => q.colore === c);
    const disegna = (tolta, pv, scudo = 0) => { pezzi.length = 0; Object.assign(u, { vitaTolta: tolta, pvMax: intera - tolta, pv, scudo }); P.disegnaEroe(u, x, y, largo, alta - POSTI.ulti); };
    disegna(0, intera);
    const tutta = pezzo(C.vita);
    assert.equal(pezzo(C.vitaPersa), undefined, 'senza niente di perso non c\'è grigio');
    const un = Math.round(intera * 0.2);
    disegna(un, intera - un, intera * 3);
    const verde = pezzo(C.vita), grigia = pezzo(C.vitaPersa);
    assert.ok(Math.abs(grigia.l - tutta.l * 0.2) <= 1, 'il 20% della barra');
    assert.deepEqual([verde.x, verde.x + verde.l, grigia.x + grigia.l, grigia.y, grigia.a], [tutta.x, grigia.x, tutta.x + tutta.l, tutta.y, tutta.a], 'a vita piena il verde arriva al grigio');
    assert.equal(pezzo(C.scudo).l, verde.l, 'lo scudo non va sotto alla parte persa');
    disegna(un, Math.round((intera - un) / 2));
    assert.ok(Math.abs(pezzo(C.vita).l - verde.l / 2) <= 1);
    disegna(1, intera - 1); assert.ok(pezzo(C.vitaPersa).l >= 1, 'anche il 2% di una cura si vede');
    disegna(intera - 1, 1); assert.ok(pezzi.some(q => [C.vita, C.vitaBassa].includes(q.colore) && q.l >= 1), 'chi è vivo ha sempre un po\' di barra');
  }
});
test('la vita di chi è in piedi si legge sempre, anche con le cifre più larghe, e non esce dalla scheda', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const gilda of [false, true]) {
    const { P, p, stato } = scontro({ lingua, l, a, gilda, regione: 'teatro' }), [x, y, largo, alta] = P.comandi().schede[0], u = p.vista.get(stato.eroi[0].id);
    for (const pv of [7, 970, 2392, 8888, 9999, 22392]) {
      P.scritte.length = 0; Object.assign(u, { pv, pvMax: Math.max(u.pvMax, pv), scudo: 0 });
      P.disegnaEroe(u, x, y, largo, alta - POSTI.ulti);
      const vita = P.scritte.find(s => /^\d/.test(s.t));
      assert.ok(vita, `${lingua} ${l}x${a}, scheda da ${largo}: ${pv} non si legge`);
      assert.ok(vita.x + vita.l - 1 <= x + largo - 1, `${vita.t} esce`);
      if (largo >= 64 && pv < 1e4) assert.equal(vita.t.split('/')[0].replace(/\D/g, ''), String(pv), 'per intero');
    }
  }
});
test('la legenda spiega lo scudo in prima pagina e nel foglio di chi ce l\'ha, e dice da chi viene', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) {
    const { P, p, F, stato } = scontro({ lingua, l, a, regione: 'teatro', squadra: ['lui', 'lei', 'chierica', 'pietra'] }), A = ASPETTO.legenda, largo = F.legenda.foglio[2] - A.bordo * 2 - A.icona, T = TESTI[lingua], nome = T.grafica.legenda.scena.scudo[0];
    P.legenda.larga = larga;
    assert.notEqual(P.legenda.presenti()[0]?.[1], 'scudo', 'senza scudi non se ne parla');
    stato.nodi = ['scudoIniziale']; p.vista.get('lui').scudo = 234;
    assert.deepEqual(P.legenda.presenti()[0], ['scena', 'scudo']);
    const righe = P.legenda.voce(['scena', 'scudo'], largo).righe, testo = righe.join(' ');
    assert.ok(testo.includes(p.nomeEroe('chierica')) && testo.includes(T.nodi.scudoIniziale.nome) && testo.includes(T.grafica.scontro.scudo.grazia), testo);
    assert.doesNotMatch(testo, /undefined|\{/); assert.ok(righe.length <= 3, testo);
    const suo = P.legenda.vociDi(p.vista.get('lui'), largo)[1];
    assert.equal(suo.nome, nome + ' +234:'); assert.equal(suo.icona, 'barraScudo');
    assert.ok(P.legenda.vociDi(p.vista.get('pietra'), largo).every(v => !v.nome.startsWith(nome + ' ')), 'chi non ce l\'ha non lo legge');
    stato.nodi = [];
    assert.ok(!P.legenda.voce(['scena', 'scudo'], largo).righe.join(' ').includes(T.nodi.scudoIniziale.nome));
  }
  const { stato } = scontro({ gilda: true, regione: 'teatro' }), fonti = Stati.fontiScudo(stato);
  assert.ok(fonti.length && fonti.every(([, come]) => !come.includes('grazia')), JSON.stringify(fonti));
});
test('nello scontro ogni numero da diecimila in su ha le migliaia separate, e la vita di un nemico sta sulla sua barra', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) {
    const { P, p, F, stato } = scontro({ lingua, l, a }), n = stato.nemici[0], A = ASPETTO.legenda, tutto = [], grande = 1234567;
    P.legenda.larga = larga;
    for (const u of [n, p.vista.get(n.id)]) Object.assign(u, { pv: grande, pvMax: grande, ferita: 14247, guscio: 0 });
    for (const e of stato.eroi) for (const u of [e, p.vista.get(e.id)]) Object.assign(u, { pv: 12345, pvMax: 23456, scudo: 34567 });
    const colpo = { tipo: 'colpo', azione: 'mannaia', bersaglio: 'lui', danno: 45678, colpi: [{ id: 'lui', danno: 45678 }, { id: 'lei', danno: 56789 }] };
    for (const i of [colpo, { ...colpo, tutti: true }, { ...colpo, perfora: true }, { ...colpo, nascosta: true }, { tipo: 'carica', azione: 'mannaia', bersaglio: 'lui', dannoDopo: 45678 }, { tipo: 'cura', azione: 'mannaia', bersaglio: n.id, cura: 45678 }])
      tutto.push(...P.righeIntento(i, n, false).map(r => r[0]), ...P.righeBrevi(i, n, false).map(r => r[0]));
    p.previsioni = { [n.id]: colpo };
    P.disegnaSquadra();
    tutto.push(...P.scritte.map(q => q.t), ...[n, stato.eroi[0]].flatMap(u => P.legenda.vociDi(p.vista.get(u.id), F.legenda.foglio[2] - A.bordo * 2 - A.icona)).flatMap(v => v.righe));
    assert.ok(tutto.length > 20);
    for (const t of tutto) assert.doesNotMatch(String(t), /\d{5}/, `${lingua} ${l}x${a}: "${t}"`);
    assert.ok(larga(p.cifra(9999999)) <= 72);
  }
});
test('sulla barra un milione è ben più largo di centomila, ed è centrato', () => {
  for (const lingua of LINGUE) {
    const { P } = scontro({ lingua }), misura = vita => { const q = []; P.vitaSuBarra((x, y, t, c) => { if (c === ASPETTO.colori.testo) q.push([x, x + larga(t), t]); }, 0, vita); return { q, da: q[0][0], a: q.at(-1)[1] - 1, t: q.map(x => x[2]).join('') }; };
    const [cento, uno, tanti] = [100000, 1000000, 99999999].map(misura);
    assert.equal(cento.t.replace(/\D/, ''), '100000'); assert.ok(uno.a - uno.da >= cento.a - cento.da + 8);
    for (const m of [cento, uno, tanti]) { assert.ok(Math.abs(m.da + m.a) <= 2 && m.a - m.da <= 74, JSON.stringify(m)); for (let i = 1; i < m.q.length; i++) assert.ok(m.q[i][0] >= m.q[i - 1][1]); }
  }
});

test('la Risonanza si vede solo con la gilda, sta nello schermo, dice quante ne mancano e si spiega', () => {
  assert.equal(R.risonanzaDi(scontro().stato), null);
  const { massimo, molt } = D.elementi.risonanza, voce = ETICHETTE.find(e => e.id === 'risonanza');
  assert.ok(!voce.c(scontro().p));
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (let livello = 0; livello <= massimo; livello++) {
    const { p, P, F } = scontro({ lingua, l, a, gilda: true, regione: 'fucina' }), caso = `${lingua} ${l}x${a}, ${livello}`;
    assert.ok(voce.c(p), caso);
    p.risonanza = livello;
    const [x, y] = F.favore, larghezza = voce.disegna(P, x, y, F.largo - 4 - x), detto = P.scritte.map(q => q.t).join(' ');
    for (const q of P.scritte) assert.ok(q.x + q.l <= x + larghezza - 4, `${caso}: "${q.t}" esce dalla targa`);
    assert.ok(x + larghezza <= F.largo - 4 && P.scritte[0].t === TESTI[lingua].grafica.scontro.risonanza.nome, `${caso}: troppo larga, o senza il nome`);
    assert.ok(detto.includes(`x${molt}`) && (livello === massimo || detto.endsWith(String(massimo - livello))), `${caso}: "${detto}"`);
    assert.ok(TESTI[lingua].grafica.glossario[voce.parole[0]]);
  }
});

test('ogni reazione dice il suo nome, e la Risonanza che si vede è quella di quel momento', () => {
  for (const lingua of LINGUE) for (const reazione of Object.keys(D.elementi.reazioni)) for (const doppia of [false, true]) {
    const { p, stato } = scontro({ lingua, gilda: true, regione: 'fucina' }), saltati = [], nome = TESTI[lingua].gilda.reazioni[reazione].nome;
    Object.assign(p, { stanza: { pausa: niente }, attore: id => id, dico(f) { this.detto = f; }, pannello: { numero: (a, t) => saltati.push([a, t]) } });
    p.ev_reazione({ reazione, id: stato.eroi[0].id, bersagli: reazione === 'fioritura' ? [] : [stato.nemici[0].id], doppia, risonanza: doppia ? 0 : 2 });
    assert.equal(p.risonanza, doppia ? 0 : 2);
    assert.ok(p.detto().includes(nome) && !/[{}]|undefined/.test(p.detto()), p.detto());
    assert.equal(p.detto().includes('x' + D.elementi.risonanza.molt), doppia);
    assert.deepEqual(saltati, [[reazione === 'fioritura' ? stato.eroi[0].id : stato.nemici[0].id, doppia ? `${nome} x${D.elementi.risonanza.molt}` : nome]]);
  }
});
// --- Energia e ulti si spiegano per il personaggio di cui si legge ---
const TUTTI = Object.keys(D.personaggi), diChi = (id, u) => (D.ulti[u].di ? id : 'coppia');
test('toccando "energia" si legge la ulti giusta: il suo nome, quanta ne serve e i suoi numeri, per ogni personaggio', () => {
  for (const lingua of LINGUE) for (const id of TUTTI) for (const inScontro of [true, false]) {
    const gilda = R.dellaGilda(id) && id, { p, stato } = scontro({ lingua, gilda, regione: 'arena', ...(!gilda && !['lui', 'lei'].includes(id) && { squadra: ['lui', 'lei', id] }) });
    if (!inScontro) p.stato = null;
    const u = R.ultiScelta(stato.eroi.find(e => e.id === id)) || stato.ulti, caso = `${lingua} ${id}`;
    for (const voce of ['energia', 'ulti']) {
      const { testo } = Glossario.spiega(`${voce}@${id}`, p), v = R.valoriEnergia(stato, u);
      assert.doesNotMatch(testo, /undefined|NaN|\{\w+\}|null/, `${caso}: ${testo}`);
      assert.ok(testo.includes(p.nomeMossa(u)) && testo.includes(String(v.serve)), `${caso}: ${testo}`);
      assert.ok(testo.includes(p.nomeEroe(id)), `${caso}: ${testo}`);
      if (diChi(id, u) !== 'coppia') assert.ok(!testo.includes(p.nomeEroe('lui')) && !testo.includes(TESTI[lingua].ulti[stato.ulti].nome), `${caso} parla di John e Jane: ${testo}`);
      for (const n of [v.skill, v.colpo, v.mira, v.tanta, v.massimo].filter(Boolean)) assert.ok(testo.includes(String(n)), `${caso}: manca ${n}`);
    }
  }
});
test('i numeri spiegati sono quelli che le mosse danno davvero', () => {
  let provate = 0;
  for (const id of ['lui', 'lei', 'pietra', 'chierica', 'juan', 'vera']) {
    const gilda = R.dellaGilda(id) && id, { stato } = scontro({ gilda, regione: 'arena', ...(!gilda && !['lui', 'lei'].includes(id) && { squadra: ['lui', 'lei', id] }) });
    for (const mossa of D.personaggi[id].skill) {
      const s = structuredClone(stato), k = D.skill[mossa], coppia = ['lui', 'lei'].includes(id);
      Object.assign(s, { attore: id, energia: 0, punti: 5, buff: [], nodi: s.nodi.filter(n => !D.nodi[n].energia) });
      for (const n of s.nemici) Object.assign(n, { marchiato: 0, sbilanciato: 0, pv: 1e6, pvMax: 1e6 });
      const e = s.eroi.find(x => x.id === id), v = R.valoriEnergia(s, coppia ? s.ulti : R.ultiScelta(e));
      e.energia = 0; e.votiva = 0;
      if (R.blocco(s, mossa)) continue;
      const su = R.bersagliValidi(s, mossa)[0], ev = R.esegui(s, mossa, su?.id);
      assert.ok(ev, mossa);
      const prima = v.come === 'mira' ? (k.carica ? v.tanta : v.mira) : k.guadagno ? (coppia ? v.base[id] : v.base) : v.skill;
      assert.equal(coppia ? s.energia : s.eroi.find(x => x.id === id).energia, prima, `${id} ${mossa}`);
      provate++;
    }
  }
  assert.ok(provate >= 15, `solo ${provate} mosse provate`);
});
test('nello scontro ogni messaggio parla di chi si sta leggendo: la ulti toccata, anche fuori dal suo turno, o chi è di turno', () => {
  const { p, P, stato } = scontro({ lingua: 'en', regione: 'arena', squadra: ['lui', 'lei', 'pietra', 'assassino'] }), ids = [];
  P.sottolinea = (x, y, parole) => ids.push(...parole.map(w => w.id));
  for (const id of ['pietra', 'assassino']) {
    const u = R.ultiScelta(stato.eroi.find(e => e.id === id));
    stato.eroi.find(e => e.id === id).energia = 0;
    ids.length = 0; p.scelta = p.anteprima = p.lettura = null;
    p.toccaPropria(u);
    P.disegnaMessaggio();
    assert.ok(ids.includes(`energia@${u}`), `${u}: ${ids}`);
  }
});
// La freccia sulla barra dei turni della Catena di fulmini: solo chi è indicato perde turno, non chi prende il salto
const conTre = come => { const x = scontro({ gilda: true, regione: 'arena', ...come }), { p, stato } = x, [primo] = stato.nemici; stato.nemici = [0, 1, 2].map(i => ({ ...structuredClone(primo), id: 't' + i, pv: 1e6 + i, pvMax: 2e6, scudo: 0, lastre: 0, traccia: 'natura', attesa: 20 + i })); p.vista = new Map([...stato.eroi, ...stato.nemici].map(u => [u.id, { ...u }])); p.previsioni = R.previsioni(stato); return x; };
test('Catena di fulmini: la freccia del ritardo è solo sul bersaglio, con Raduno su tutti', () => {
  const { p, stato } = conTre(), frecce = () => [...p.spostamenti().keys()];
  stato.attore = 'tullio';
  p.anteprima = 'catena';
  assert.deepEqual(frecce(), ['t0'], 'anche solo passandoci sopra: su chi sarà indicato');
  p.anteprima = null; p.toccaSkill('catena');
  assert.deepEqual(frecce(), [p.indicato()]);
  p.indica('t2');
  assert.deepEqual(frecce(), ['t2'], 'segue chi si indica');
  for (const n of stato.nemici) n.radunato = 1;
  assert.deepEqual(frecce(), ['t0', 't1', 't2']);
});
test('Catena di fulmini: i ritardi in mezzo ai colpi si vedono uno dopo l\'altro senza fermare la scena', async () => {
  for (const raduno of [0, 1]) {
    const { p, stato } = conTre(), scene = [], io = new Proxy(function () {}, { get: (o, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : io), apply: () => io });
    stato.attore = 'tullio';
    for (const n of stato.nemici) n.radunato = raduno;
    p.turni = R.barraTurni(stato);
    const eventi = R.esegui(stato, 'catena', 't1');
    assert.equal(eventi.filter(e => e.tipo === 'ritardo').length, raduno ? 3 : 1);
    Object.assign(p, { stanza: new Proxy({}, { get: (o, k) => (k === 'mossa' ? async (id, chi, bersagli) => { scene.push([id, bersagli.length]); } : k === 'pausa' || k === 'rientrano' ? async () => {} : io) }), attore: () => io,
      pannello: { disegna: niente, numero: niente, totale: { segna: niente }, preparaTurni: (prima, ev) => { assert.ok(prima.length && ev.turni.length); scene.push(['ritardo', ev.id]); }, scorriTurni: async () => {} } });
    await p.mostra(eventi);
    assert.equal(scene.filter(([id]) => id === 'catena').length, 1, 'una scena sola, prima dei ritardi'); assert.equal(scene[0][0], 'catena');
    assert.deepEqual(scene.filter(([id]) => id === 'ritardo').map(x => x[1]), raduno ? ['t0', 't1', 't2'] : ['t1']);
    for (const n of stato.nemici) assert.equal(p.vista.get(n.id).pv, n.pv, 'a scena finita la vista è quella vera');
  }
});
// Le ulti di due compagni: la targa con i due volti c'è quando la mossa si può lanciare, qualunque parte di energia chieda
test('la targa delle ulti in due compare appena basta l\'energia, e le barre dicono sempre quanto manca alla propria', () => {
  for (const id of R.ultiInDue) for (const quota of [0.5, undefined]) {
    const prima = D.ulti[id].quota, { di, con } = D.ulti[id];
    D.ulti[id].quota = quota;
    try {
      for (const lingua of LINGUE) for (const [l, a] of [[640, 360], [360, 640]]) {
        const { p, P, stato, fatte } = scontro({ lingua, l, a, regione: 'arena', squadra: R.dellaGilda(di) ? null : ['lui', 'lei', di, con], gilda: R.dellaGilda(di) && di }), due = [di, con].map(x => R.unita(stato, x)), caso = `${lingua} ${l}x${a} ${id} ${quota}`;
        const vedi = () => { for (const e of stato.eroi) p.vista.get(e.id).energia = e.energia; return P.coppiePronte().map(c => c.id); };
        for (const e of stato.eroi) e.energia = 0;
        const { serveUno, serveDue } = R.valoriUlti(stato, id), serve = [serveUno, serveDue];
        due.forEach((e, i) => { e.energia = serve[i]; });
        assert.ok(vedi().includes(id), caso); assert.equal(R.bloccoUlti(stato, id), null);
        due.forEach((e, i) => {                // la barra di ognuno è quella della sua ulti: a metà resta a metà, e non si dice pronta
          const sua = R.ultiScelta(e), pronta = !R.bloccoUlti(stato, sua), fatta = [];
          P.strisciaUlti = (x, ...r) => fatta.push(r.at(-1)); P.disegnaPropria(e.id, sua, 0, 0, 100, 16); delete P.strisciaUlti;
          assert.equal(fatta[0].piena, pronta, `${caso}: ${sua}`);
          if (quota) assert.ok(!pronta && fatta[0].parte < 0.75, `${caso}: ${sua} ${fatta[0].parte}`);
        });
        p.toccaPropria(id);
        assert.equal(p.scelta, id, 'il primo tocco la sceglie, e fa entrare il richiamo');
        const { testo } = { testo: p.detto() };
        for (const [i, e] of due.entries()) assert.ok(testo.includes(`${p.nomeEroe(e.id)} ${serve[i]}`), `${caso}: ${testo}`);
        P.scritte.length = 0; P.disegnaMessaggio();
        const scritto = P.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' ');
        assert.ok(scritto.includes(p.testoMossa(id).split(' ').slice(-2).join(' ')), `${caso}: manca la fine, "${scritto}"`);
        p.toccaPropria(id);
        assert.equal(fatte.length, 1, 'il secondo la lancia'); assert.ok(!vedi().includes(id), `${caso}: spesa l'energia se ne va`);
        due.forEach((e, i) => { e.energia = serve[i] - (i ? 0 : 1); });
        assert.ok(!vedi().includes(id), `${caso}: a uno dei due manca poco`);
      }
    } finally { if (prima === undefined) delete D.ulti[id].quota; else D.ulti[id].quota = prima; }
  }
});
test('le spiegazioni di spore, ulti in coppia e di ognuna di loro ci stanno, con l\'energia che serve a testa', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const voce of ['spore', 'inDue', ...R.ultiInDue.map(u => 'ulti.' + u)]) {
    const u = voce.split('.')[1], { p, P, F } = scontro({ lingua, l, a, regione: 'arena', gilda: !u || (R.dellaGilda(D.ulti[u].di) && D.ulti[u].di), squadra: u && !R.dellaGilda(D.ulti[u].di) ? ['lui', 'lei', D.ulti[u].di, D.ulti[u].con] : null }), { testo } = Glossario.spiega(voce, p), largo = Math.min(F.largo - 32, testo.length > 420 && F.largo > F.alto ? 430 : 330), alto = P.aCapo(testo, largo - 28).length * 15 + 56;
    assert.ok(alto <= F.scena - 4, `${lingua} ${l}x${a} ${voce}: ${alto} su ${F.scena}`);
    assert.doesNotMatch(testo, /[{}]|undefined|NaN/, voce);
    if (u) { const v = R.valoriUlti(p.stato, u); assert.ok(testo.endsWith(`${p.nomeEroe(D.ulti[u].di)} ${v.serveUno}, ${p.nomeEroe(D.ulti[u].con)} ${v.serveDue}.`), testo); }
  }
});
test('la spiegazione di energia e ulti ci sta sullo schermo più piccolo', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const u of Object.keys(D.ulti).filter(u => D.ulti[u].energia !== 0)) {
    const gilda = D.ulti[u].di && R.dellaGilda(D.ulti[u].di) && D.ulti[u].di, { p, P, F } = scontro({ lingua, l, a, gilda, regione: 'arena' });
    for (const voce of ['energia', 'ulti']) {
      const { testo } = Glossario.spiega(`${voce}@${u}`, p), largo = Math.min(F.largo - 32, testo.length > 420 && F.largo > F.alto ? 430 : 330), alto = P.aCapo(testo, largo - 28).length * 15 + 56;
      assert.ok(alto <= F.scena - 4, `${lingua} ${l}x${a} ${voce} ${u}: ${alto} su ${F.scena}`);
    }
  }
});

// La regola dei boss: ognuno, e in piccolo il suo guardiano, la mostra in una targa e la spiega. Un boss messo al posto del primo nemico di una run vera, con tanti errori quanti si vuole
const CON_REGOLA = Object.keys(D.nemici).filter(tipo => D.nemici[tipo].regola).map(tipo => { if ([R.BECCHINO, 'caporale', 'caposquadra'].includes(tipo)) return ['cripta', tipo, 10];   // non ha un piano suo
  const regione = Object.keys(D.regioni).find(z => D.regioni[z].capo === tipo) || Object.keys(D.regioni).find(z => JSON.stringify(R.pianiDi(z)).includes(`"${tipo}"`)), piani = R.pianiDi(regione); return [regione, tipo, 1 + piani.findIndex((x, i) => (D.regioni[regione].capo === tipo ? i === piani.length - 1 : JSON.stringify(x).includes(`"${tipo}"`)))]; });
function colBoss([regione, tipo, piano], altro, segni = {}) {
  const x = scontro({ regione, ...altro }), { stato: s, p } = x, n = s.nemici[0];
  s.piano = piano;
  if (s.schiera) s.schiera.meta = Math.max(0, R.pianoAttuale(s).mete?.findIndex(m => m[0].nemici.includes(tipo)) ?? 0);   // dove ci sono due metà, quella in cui sta lui
  Object.assign(n, { tipo, barra: 1, pv: 9000, pvMax: 9000, scudo: 0, lastre: 0, calore: 0, ...segni });
  if (D.nemici[tipo].regola?.id === 'aperture') s.apertura = { bersaglio: n.id, come: 'forte', da: n.id, fatta: false, turno: false, altri: false, fino: 100, serie: 0, errori: segni.errori ?? 0, lasciate: segni.errori ?? 0, grazia: false, giro: 1 };   // come allo scontro con lei: al primo piano non c'è
  if (D.nemici[tipo].regola?.id === 'coincidenza') s.tabellone = { reazione: 'conduzione', dopo: 'detonazione', fatta: false, turni: 1, fino: 100 };
  if (D.nemici[tipo].regola?.id === 'cottimo') s.cottimo = { quota: 2, fatti: 1, turni: 0, fino: 100, giro: 1 };
  p.vista = new Map([...s.eroi, ...s.nemici].map(u => [u.id, { ...u, regola: u.lato === 'nemici' ? R.regolaAttiva(s, u) : null }]));
  p.pozzo = regione === 'pozzo' ? { debiti: { storia: 1, gilda: 0 }, paga: 'gilda', pagati: 0 } : null;
  p.favore = s.favore || 0;
  p.previsioni = {};                        // quelle di chi c'era prima di lui
  return { ...x, n: p.vista.get(n.id) };
}
const CON_TARGA = ['corte', 'calore', 'vetro', 'luce', 'posa', 'presi', 'lati', 'registro', 'quote', 'aperture', 'coincidenza', 'regge'];
test('ogni boss dice la sua regola: targa, legenda, foglio e spiegazione, in tutte le lingue e misure', () => {
  assert.equal(CON_REGOLA.length, 36, String(CON_REGOLA.map(c => c.join(' '))));
  assert.deepEqual([...new Set(CON_REGOLA.map(([, t]) => D.nemici[t].regola.id))].sort(), Object.keys(TESTI.it.grafica.regole).filter(k => TESTI.it.grafica.regole[k].breve).sort());
  const voce = ETICHETTE.find(e => e.id === 'regola'), lunghe = new Set();
  for (const caso of CON_REGOLA) for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const errori of [0, 2]) {
    const { p, P, F, n } = colBoss(caso, { lingua, l, a }, { errori, radici: errori, calore: errori * 2, lastre: 3, scritti: ['lui'] }), dove = `${caso} ${lingua} ${l}x${a}`;
    assert.ok(n.regola, dove);
    assert.equal(voce.c(p), CON_TARGA.includes(n.regola.id), dove);
    if (voce.c(p)) {
      const [x, y] = F.favore, larghezza = voce.disegna(P, x, y, F.largo - 4 - x), T = TESTI[lingua].grafica.regole[n.regola.id];
      assert.ok(x + larghezza <= F.largo - 4 && P.scritte[0].t === T.nome && P.scritte.length === 2, `${dove}: ${P.scritte.map(q => q.t)}`);
      for (const q of P.scritte) { assert.ok(q.x + q.l <= x + larghezza - 4, dove); assert.doesNotMatch(q.t, /[{}]|undefined|NaN/, dove); }
    }
    const { nome, testo } = Glossario.spiega('regola', p), largo = Math.min(F.largo - 32, testo.length > 420 && F.largo > F.alto ? 430 : 330), alto = P.aCapo(testo, largo - 28).length * 15 + 56;
    assert.doesNotMatch(nome + testo, /[{}]|undefined|NaN/, `${dove}: ${testo}`);
    assert.ok(alto <= F.scena - 4, `${dove}: alta ${alto} su ${F.scena}`);
    if (n.regola.id === 'leggi') {           // la toga ce l'ha solo il Giudice: dell'Avvocato non se ne parla mai, e i numeri sono i suoi
      const { toga, condanna = D.generali.leggi.condanna.vita, premio } = D.nemici[n.tipo].regola, tutto = [nome, testo, Glossario.regola(n, p, 'breve'), Glossario.regola(n, p, 'premio', { chi: '' })].join(' ');
      assert.equal(/toga|robe/i.test(tutto), !!toga, `${dove}: ${tutto}`);
      assert.equal(Stati.nemico(n, p.vista).some(([id]) => id === 'toga' || id === 'togaGiu'), !!toga, dove);
      for (const x of [condanna, premio.parte]) assert.ok(testo.includes(Math.round(x * 100) + '%'), `${dove}: ${testo}`);
      for (const [a, x] of Object.entries(D.azioniNemici).filter(([, x]) => x.parteReato)) assert.equal(testo.includes(TESTI[lingua].azioniNemici[a]) && testo.includes(Math.round(x.parteReato * 100) + '%'), JSON.stringify(D.nemici[n.tipo].atti).includes(`"${a}"`), `${dove}: ${a}`);
    }
    Object.assign(P.legenda, { larga });
    const breve = P.legenda.voce(['nemici', 'regola'], F.legenda.foglio[2] - 26);
    if (breve.righe.length > 1) lunghe.add(`${lingua} ${n.regola.id}: ${breve.righe.join(' | ')}`);
    P.daLeggere = () => n;
    const foglio = P.legenda.vociDi(n, F.legenda.foglio[2] - 26);
    assert.equal(foglio.filter(v => v.icona === 'regola').length, 1, dove);
    for (const v of foglio) assert.doesNotMatch(v.righe.join(' '), /[{}]|undefined|NaN/, dove);
  }
  assert.deepEqual([...lunghe], [], 'nella legenda ogni regola sta in una riga');
});
test('l\'Orologiaio al posto dell\'Astronoma non mostra né la regola né lo scudo, da guardiano tutti e due', () => {
  const voce = ETICHETTE.find(e => e.id === 'regola');
  for (const lingua of LINGUE) for (const evocato of [false, true]) {
    const { p, P, F, n } = colBoss(['osservatorio', 'orologiaio', evocato ? 10 : 5], { lingua }, { evocato, scudo: evocato ? 0 : 1000 });
    Object.assign(P.legenda, { larga }); P.daLeggere = () => n;
    const icone = P.legenda.vociDi(n, F.legenda.foglio[2] - 26).map(v => v.icona);
    assert.equal(!!voce.c(p), !evocato);
    assert.deepEqual(['regola', 'cupola', 'rinasce'].map(x => icone.includes(ASPETTO.stati.nemici[x]?.icona ?? x)), [!evocato, !evocato, true], `${lingua} ${evocato}: ${icone}`);
  }
});
test('la moneta contro la Custode e i suoi guardiani: senza debiti colpiscono più piano, con i debiti si legge quanto costano', () => {
  const voce = ETICHETTE.find(e => e.id === 'moneta');
  for (const [tipo, piano] of [['custode', 10], ['verricello', 5], ['riflesso', 5]]) for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const pagati of [0, 1, 4]) {
    const x = colBoss(['pozzo', tipo, piano], { lingua, l, a }), { p, P, F, stato } = x, [X, y] = F.favore, k = D.nemici[tipo].regola, cento = v => Math.round(v * 100) + '%';
    stato.schiera.pagati = pagati;
    for (const u of p.vista.values()) if (u.regola) u.regola = R.regolaAttiva(stato, u);
    p.pozzo.pagati = pagati;
    const larghezza = voce.disegna(P, X, y, F.largo - 4 - X), detto = P.scritte.map(q => q.t).join(' ');
    assert.ok(detto.includes(pagati ? '+' + cento(pagati * k.danno) : '−' + cento(k.calma)), detto);
    if (pagati && l >= 640) assert.ok(detto.includes('−' + cento(pagati * k.interessi)), detto);
    assert.ok(X + larghezza <= F.largo - 4, `${lingua} ${l}x${a}: ${larghezza}, "${detto}"`);
  }
});
test('davanti alla Campionessa e alla Custode la targa che c\'era già dice anche la regola', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const favore of [-3, 0, 2]) {
    const { p, P, F, stato } = colBoss(['arena', 'campionessa', 10], { lingua, l, a }), [x, y] = F.favore;
    stato.favore = p.favore = favore;
    for (const u of p.vista.values()) if (u.regola) u.regola = R.regolaAttiva(stato, u);
    const larghezza = P.disegnaFavore(x, y, F.largo - 4 - x), detto = P.scritte.map(q => q.t).join(' '), passa = Math.round(D.nemici.campionessa.regola.passa[favore + 3] * 100);
    assert.ok((favore < 0 && l < 640 || detto.includes(passa + '%')) && (favore >= 0 || detto.includes(-favore * 30 + '%')), detto);
    assert.ok(x + larghezza <= F.largo - 4, `${lingua} ${l}x${a}: ${larghezza}, "${detto}"`);
  }
});
// --- In verticale gli stati dei nemici e quelli della squadra non si coprono mai ---
const IN_PIEDI = MISURE.filter(([l, a]) => a > l), tocca = (r, q) => !separati(r, q);
// Tutti in scena dove li vuole il formato, con addosso tutto ciò che si può avere
function inScena({ l, a, eroi, nemici, tipi }) {
  const { P, p, F } = scontro({ l, a, regione: 'arena' }), unita = id => ASPETTO.unita[id];
  p.stato = { ...p.stato, eroi: eroi.map(([id]) => ({ id, tipo: id, lato: 'eroi', pv: 1, pvMax: 1 })), nemici: nemici.map((_, i) => ({ ...p.stato.nemici[0], id: 'n' + i, tipo: tipi[i % tipi.length], pv: 1, pvMax: 1, marchiato: 2, sbilanciato: 2, fuoco: 3, braci: 5, ferita: 4 })) };
  p.vista = new Map([...p.stato.eroi, ...p.stato.nemici].map(u => [u.id, { ...u }]));
  P.scena.attori = new Map([...eroi, ...nemici.map((q, i) => ['n' + i, q])].map(([id, [x, y]]) => [id, { casa: { x, y }, a: unita(p.vista.get(id).tipo) }]));
  P.postiStati = new Map(); P.statiNemico = niente;
  const posti = p.stato.nemici.map(n => { const attore = P.scena.attori.get(n.id), alta = attore.a.piedi[1]; return { n, u: p.vista.get(n.id), attore, targa: [attore.casa.x - 50, attore.casa.y - alta - 40, 100, 31] }; });
  const nomi = posti.map(q => q.targa);   // una striscia sopra al nome allarga la targa: qui serve solo il nome
  P.disponiStati(posti);
  return { P, F, nomi };
}
test('in verticale gli stati dei nemici stanno sempre lontani dalla squadra e dagli altri nemici, in ogni disposizione', () => {
  const guai = [];
  for (const [l, a] of IN_PIEDI) {
    const { posti: Q } = formato(l, a), squadre = [...[2, 3, 4, 5].map(n => Object.entries(Q.eroi).slice(0, n)), ['vera', 'marina', 'selva', 'tullio', 'nerina', 'juan'].map((id, i) => [id, Q.sei[i]])].map(s => s.map(([id, q]) => [id === 'quinto' ? 'assassino' : id, q]));
    const gruppi = { ...Object.fromEntries(Q.nemici.map((g, i) => ['nemici' + (i + 1), g])), capo: [Q.capo], coppia: Q.coppia, evocati: [Q.capo, ...Q.evocati], branco: [Q.capo, ...Q.branco], traCapi: [...Q.coppia, ...Q.traCapi], stampede: Q.stampede, stampedeTre: Q.stampedeTre };
    for (const eroi of squadre) for (const [nome, g] of Object.entries(gruppi)) {
      const { P, nomi } = inScena({ l, a, eroi, nemici: g, tipi: ['evocati', 'branco'].includes(nome) ? ['re', ...Array(6).fill('scheletro')] : ['scheletro'] }), squadra = P.postiEroi(), strisce = [...P.postiStati.values()], [da, fino] = P.bordi(), caso = `${l}x${a} ${nome}, in ${eroi.length}`;
      assert.equal(strisce.length, g.length, caso);
      strisce.forEach((r, i) => {
        if (r[0] < da || r[0] + r[2] > fino) guai.push(`${caso}: ${r} esce`);
        if (squadra.some(e => tocca(r, e))) guai.push(`${caso}: ${i} sopra alla squadra`);
        if (strisce.some((q, k) => k !== i && tocca(r, q))) guai.push(`${caso}: ${i} sopra a un'altra`);
        if (nomi.some(q => tocca(r, q))) guai.push(`${caso}: ${i} su un nome`);
      });
    }
  }
  assert.deepEqual(guai, []);
});

test('due nomi lunghi e vicini si scostano, e nessuno esce dallo schermo', () => {
  // Come a Casa: Kind Neighbor, Generous Innkeeper e Lamplighter, su un telefono stretto
  const nomi = [{ x: 190, y: 153, l: 96 }, { x: 272, y: 159, l: 136 }, { x: 407, y: 149, l: 84 }], messi = q => scostaNomi(q, 149, 491).map((s, i) => [q[i].x + s, q[i].y, q[i].l, 14]);
  const r = messi(nomi);
  r.forEach((a, i) => { assert.ok(a[0] >= 149 && a[0] + a[2] <= 491, `${a}`); r.forEach((b, k) => assert.ok(i === k || separati(a, b), `${a} e ${b}`)); });
  assert.deepEqual(scostaNomi([{ x: 160, y: 200, l: 80 }, { x: 200, y: 230, l: 80 }], 149, 491), [0, 0]);   // a righe diverse restano dove sono
});
test('un\'intenzione che ne coprirebbe un\'altra cerca posto in un altro ordine', () => {
  const { P } = scontro({ l: 360, a: 653 }), q = (id, x, y, l, h, nome) => ({ n: { id }, attore: { casa: { x, y }, a: { fianco: 15 } }, targa: nome, l, h });
  // Le misure della schermata di Casa, con la targa dei lati in alto
  const tre = [q('b', 340, 256, 134, 39, [266, 159, 139, 31]), q('a', 238, 238, 128, 39, [167, 153, 109, 31]), q('c', 446, 234, 204, 31, [407, 149, 84, 31])], disegnate = [];
  Object.assign(P, { inVista: () => [{}], inBreve: () => null, misureIntento: () => ({}), intento: (x, posto) => disegnate.push(posto), postiIntento: new Map() });
  P.partita.intenti = () => [1];
  const presi = tre.map(x => x.targa), soli = tre.reduce((l, x) => { const r = P.postoIntento(x, l); l.push(r.posto); l.copre ||= r.copre; return l; }, [...presi]);
  assert.ok(soli.copre, 'nel primo ordine una copre l\'altra');
  P.disponiIntenti(tre, [...presi]);
  assert.equal(disegnate.length, 3);
  disegnate.forEach((a, i) => disegnate.forEach((b, k) => assert.ok(i === k || separati(a, b), `${a} e ${b}`)));
});
