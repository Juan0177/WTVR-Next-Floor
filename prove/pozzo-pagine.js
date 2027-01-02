// Il Pozzo come si vede e si tocca: la moneta, i debiti, chi attraversa la fila, chi rallenta e chi brucia. node --test prove/pozzo-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const D = R.dati, G = DATI.gilda, SEI = require('./carica').seiGilda(DATI), M = DATI.regioni.pozzo.moneta, DB = DATI.generali.debuff, lingue = Object.keys(TESTI), MISURE = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]];
const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((k, c) => k + (avanza.get(c.charCodeAt(0)) || 0), 0), segno = n => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : '0');
const { Pannello, ETICHETTE, Stati, postoInFila } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'segno', 'Phaser', leggi('mattoni.js') + leggi('stati.js') + leggi('glossario.js') + leggi('stanza.js') + require('./pannello') + '; return { Pannello, ETICHETTE, Stati, postoInFila };')(ASPETTO, DATI, D, R, TESTI, segno, { Scene: class {} });
const separati = (p, q) => p.x + p.l <= q.x || q.x + q.l <= p.x || p.y + p.a <= q.y || q.y + q.a <= p.y;

function progressi(p) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = id === 'pozzo' ? 0 : 1;
  p.oro = 1e6; p.quest = 3;
  require('./carica').sede(R, p);
  for (const id of SEI) assert.ok(R.arruola(p, id));
  for (const id of ['chierica', 'pietra', 'fuochista', 'assassino']) { p.reclute.push(id); R.scegliRecluta(p, id); }   // sei posti, con Elio
  p.scelte.storia[D.regioni.pozzo.posti] = ['pietra', 'assassino'];   // nel Pozzo sono quattro: Elio viene, chi cura no
  return p;
}
// Le stesse Schermate del gioco, con una run nel Pozzo. disegna: che cosa si vede
function pagina(luogo, lingua = 'it', largo = 640, alto = 360, prepara = () => {}, seme = 3, regione = 'pozzo') {
  const S = schermata(lingua, largo, alto, s => { Object.assign(s.corpo, { schede: [], scritte: [], pulsanti: [], icone: [] }); s[luogo](s.corpo, s.partita); }), p = S.partita, icona = S.corpo.icona;
  S.corpo.icona = function (x, y, nome, ...altro) { this.icone.push({ x, y, l: 13, a: 13, nome }); return icona.call(this, x, y, nome, ...altro); };
  p.stato = R.iniziaRun(progressi(p.progressi), seme, false, regione);
  Object.assign(p, { vista: new Map(), eventi: [], giro: 0, piano() {}, incassa: x => x, allinea() {}, dico(f) { this.detto = f; }, riproduci(ev) { this.eventi.push(ev); }, schermate: S });
  S.chiudi = () => { S.luogo = null; }; S.vai = l => { S.luogo = l; };
  prepara(p.stato);
  for (const u of [...p.stato.eroi, ...p.stato.nemici]) p.vista.set(u.id, { ...u });
  S.rifai();
  return S;
}
const alTurno = s => { while (s.fase === 'avanza') R.avanza(s); if (s.fase === 'parata') { R.risolviParata(s, 'perfetta'); alTurno(s); } };
const inScontro = (altro = () => {}) => s => { R.entraMeta(s); alTurno(s); altro(s); };
const testi = S => S.corpo.scritte.map(q => q.t), tutto = S => testi(S).join(' ').replaceAll('\u00a0', ' ');
const alPiano = (piano, meta = 0, debiti = [0, 0]) => s => {
  const { mete } = D.regioni.pozzo.piani[piano - 1];
  Object.assign(s, { piano, fase: 'schieramento' });
  Object.assign(s.schiera, { meta, gruppi: mete.map((m, i) => mete.slice(0, i).reduce((t, x) => t + x.length, 0) + (m.length - 1)), debiti: { storia: debiti[0], gilda: debiti[1] } });
};
// Niente esce e niente si copre
function ordinata(S, dove) {
  const { corpo } = S;
  for (const q of corpo.scritte) {
    assert.ok(q.x >= corpo.x && q.x + q.l <= corpo.x + corpo.largo, `${dove}: "${q.t}" esce`);
    const r = corpo.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a);
    if (r) assert.ok(dentro(q, r), `${dove}: "${q.t}" esce dal suo riquadro`);
    for (const k of corpo.scritte) if (k !== q) assert.ok(separati(q, k), `${dove}: "${q.t}" e "${k.t}"`);
    for (const k of corpo.icone) assert.ok(separati({ ...q, a: 9 }, k), `${dove}: "${q.t}" e l'icona ${k.nome}`);
  }
}

// --- La pagina del desiderio ---
const DESIDERI = Object.keys(M.desideri), carte = S => S.corpo.tocchi.filter(t => !t.bottone && !t.parola);
test('la pagina del desiderio dice che cosa darebbe ognuno, in numeri veri, e chi paga', () => {
  const S = pagina('desiderio', 'it', 640, 360, inScontro(s => { s.punti = 1; s.energia = 10; for (const e of s.eroi) e.pv = Math.round(e.pvMax / 2); })), p = S.partita, dopo = quale => { const s = JSON.parse(JSON.stringify(p.stato)); assert.ok(R.desidera(s, quale)); return s; };
  assert.equal(carte(S).length, 3);
  assert.ok(tutto(S).includes(`1 → ${dopo('punti').punti}`));
  assert.ok(tutto(S).includes(`10 → ${dopo('energia').energia}`));
  for (const e of dopo('cura').eroi) assert.ok(tutto(S).includes(`${p.stato.eroi.find(x => x.id === e.id).pv} → ${e.pv}`), e.id);
  assert.ok(tutto(S).includes(p.t('sede.squadra')), 'chi paga');
  assert.ok(tutto(S).includes(Math.round(M.danno * 100) + '%'), 'quanto costa');
});
test('toccando un desiderio la moneta si spende e si torna allo scontro', () => {
  const S = pagina('desiderio', 'it', 640, 360, inScontro(s => { s.punti = 1; })), p = S.partita;
  S.luogo = 'desiderio';
  carte(S)[DESIDERI.indexOf('punti')].azione();
  assert.equal(S.luogo, null); assert.equal(p.eventi.length, 1);
  assert.ok(p.eventi[0].some(e => e.tipo === 'desiderio' && e.quale === 'punti'));
  assert.equal(p.stato.schiera.debiti.gilda, 1);
});
test('quando un desiderio è bloccato si legge perché, e non si può toccare', () => {
  const casi = [['gia', s => { s.punti = 0; R.desidera(s, 'punti'); }, DESIDERI], ['debito', s => { s.schiera.debiti.gilda = M.massimo; }, DESIDERI], ['inutile', s => { for (const e of s.eroi) e.pv = e.pvMax; }, ['cura']]];
  for (const lingua of lingue) for (const [motivo, prepara, quali] of casi) {
    const S = pagina('desiderio', lingua, 640, 360, inScontro(prepara)), p = S.partita, inizio = p.t('desideri.' + motivo).split(' ').slice(0, 3).join(' ');
    assert.ok(tutto(S).includes(inizio), `${lingua} ${motivo}`);
    for (const k of quali) assert.ok(carte(S)[DESIDERI.indexOf(k)].ferma, k);
  }
});
test('contro l\'ultima barra non c\'è più nessuno che paghi: si legge prima di chiedere', () => {
  const S = pagina('desiderio', 'it', 640, 360, s => { alPiano(10, 3)(s); inScontro(x => { x.punti = 0; })(s); }), p = S.partita;
  assert.equal(R.chiPaga(p.stato), null);
  assert.ok(tutto(S).includes(p.t('grafica.pozzo.testoSubito', { percento: 10 }).split(' ').slice(0, 4).join(' ')));
});
for (const [largo, alto] of MISURE) for (const lingua of lingue) test(`desiderio ${largo}x${alto} ${lingua}: ci sta tutto, senza scorrere`, () => {
  for (const debiti of [[0, 0], [M.massimo, M.massimo]]) for (const seconda of [false, true]) {
    const S = pagina('desiderio', lingua, largo, alto, s => { if (seconda) s.schiera.prima = 'gilda'; inScontro(x => { x.punti = 0; Object.assign(x.schiera, { debiti: { storia: debiti[0], gilda: debiti[1] }, pagati: 3 }); for (const e of x.eroi) Object.assign(e, { pv: Math.round(e.pvMax / 2), lento: 2 }); })(s); });
    ordinata(S, `${debiti} ${seconda}`);
    assert.equal(S.massimo, 0, 'si scorre');
  }
});

// --- Il tasto durante lo scontro ---
function pannello(S) {
  const p = S.partita, F = p.stanza.formato, schede = [], pezzi = [], rett = [], niente = () => {}, zona = () => ({ input: { enabled: true }, setPosition(x, y) { Object.assign(this, { x, y }); return this; }, setSize(l, a) { Object.assign(this, { l, a }); return this; } });
  const P = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato: F }, schede, segnati: pezzi, rett, pulsa: true, fondo: { fillStyle(c) { this.c = c; }, fillRect(x, y, l, a) { rett.push({ x, y, l, a, c: this.c }); } }, larga,
    scheda: (x, y, l, a) => schede.push({ x, y, l, a }), testo(x, y, t) { if (t) pezzi.push({ x, y, l: larga(t), a: 11, t }); }, icona(x, y, t) { pezzi.push({ x, y, l: 13, a: 13, t }); return { setAlpha: niente }; } });
  p.pozzo = p.vistaPozzo();
  P.etichette = ETICHETTE.map(e => ({ ...e, posto: null, zona: zona() }));
  P.disegnaEtichette();
  P.moneta = P.etichette.find(e => e.id === 'moneta');
  return P;
}
for (const [largo, alto] of MISURE) for (const lingua of lingue) test(`tasto della moneta ${largo}x${alto} ${lingua}: si leggono moneta, chi paga e i debiti di tutti, e non copre niente`, () => {
  for (const debiti of [[0, 0], [1, M.massimo]]) for (const pagati of [0, M.massimo]) {
    const S = pagina('desiderio', lingua, largo, alto, inScontro(s => { s.punti = 0; Object.assign(s.schiera, { debiti: { storia: debiti[0], gilda: debiti[1] }, pagati }); })), P = pannello(S), p = S.partita, F = p.stanza.formato, t = P.segnati.map(q => q.t);
    assert.ok(P.moneta.zona.input.enabled); assert.ok(t.includes('moneta'));
    assert.ok(t.some(x => x.includes(p.t('grafica.pozzo.tasto'))));
    for (const k of ['storia', 'gilda']) assert.ok(t.includes(p.t('grafica.pozzo.' + k)), k);
    assert.equal(P.rett.filter(q => q.c === ASPETTO.colori.oro).length, debiti[0] + debiti[1], 'una tacca accesa per debito');
    if (pagati) assert.ok(t.includes(`+${pagati * M.danno * 100}%`));
    const [barra] = P.schede, legenda = { x: F.legenda.tasto[0], y: F.legenda.tasto[1], l: ASPETTO.legenda.tasto, a: ASPETTO.legenda.tasto };
    assert.ok(barra.x + barra.l <= largo - 3, String(barra.x + barra.l)); assert.ok(separati(barra, legenda));
    if (F.legenda.foglio[1] < F.scena) assert.ok(barra.y + barra.a <= F.legenda.foglio[1], 'copre la legenda');
    for (const q of P.segnati) assert.ok(P.schede.some(r => dentro(q, r)), `"${q.t}" esce`);
    for (const q of P.segnati) for (const k of P.segnati) if (k !== q) assert.ok(separati(q, k), `"${q.t}" e "${k.t}"`);
    assert.ok(P.moneta.zona.a >= 28);
  }
});
test('fuori dal Pozzo il tasto non c\'è', () => {
  const S = pagina('buffPresi', 'it', 640, 360, inScontro(), 3, 'giardino'), P = pannello(S);
  assert.equal(P.moneta.zona.input.enabled, false); assert.equal(P.schede.length, 0);
});
test('il tasto apre la pagina al proprio turno; durante una mossa la apre appena tocca a voi, in Auto spiega', () => {
  const S = pagina('desiderio', 'it', 640, 360, inScontro()), p = S.partita;
  p.pannello = { disegna() {} };
  p.pozzo = p.vistaPozzo(); S.luogo = null;
  p.apriMoneta(); assert.equal(S.luogo, 'desiderio');
  S.luogo = null; p.occupato = true;
  p.apriMoneta(); assert.equal(S.luogo, null); assert.ok(p.monetaChiesta);
  p.apriMoneta(); assert.ok(!p.monetaChiesta, 'un secondo tocco ci ripensa');
  p.auto = true; p.apriMoneta(); assert.equal(S.luogo, null); assert.ok(!p.monetaChiesta); assert.equal(p.detto(), p.t('grafica.pozzo.auto'));
});
test('in Auto, prima di una mossa, si chiede il desiderio che le regole consigliano', async () => {
  const S = pagina('desiderio', 'it', 640, 360, inScontro(s => { for (const e of s.eroi) e.pv = Math.round(e.pvMax * 0.3); })), p = S.partita;
  assert.equal(R.desiderioAutomatico(p.stato), 'cura');
  Object.assign(p, { auto: true, occupato: false }); p.stanza.pausa = async () => {};
  await p.ciclo();
  assert.ok(p.eventi[0].some(e => e.tipo === 'desiderio' && e.quale === 'cura'));
  p.occupato = false;
  await p.ciclo();
  assert.ok(!p.eventi[1].some(e => e.tipo === 'desiderio'), 'poi si gioca');
});
test('ogni evento del Pozzo si vede', () => { for (const k of ['desiderio', 'debito', 'debuff']) assert.equal(typeof Partita.prototype['ev_' + k], 'function', k); });
test('la moneta ha un tasto anche sulla tastiera e sul controller, e la pagina si sceglie con i numeri', () => {
  const { predefiniti, tastiera } = ASPETTO.controller;
  assert.ok('desiderio' in predefiniti); assert.ok(Object.values(tastiera.azioni).includes('desiderio'));
  const { DURANTE_LA_RUN } = new Function('ASPETTO', 'Phaser', leggi('controller.js') + '; return { DURANTE_LA_RUN };')(ASPETTO, { Scene: class {} });
  assert.ok(DURANTE_LA_RUN.includes('desiderio'));
});

// Chi riscuote dove si paga il debito: i guardiani al piano 5, la Custode al 10, nessuno negli altri
test('la pagina del desiderio dice quanto pesa il debito dove si pagherà, e che cosa toglie chi lo riscuote', () => {
  const casi = [[3, 1, null], [4, 0, null], [4, 1, 'verricello'], [5, 0, 'riflesso'], [5, 1, null], [8, 1, 'custode'], [10, 0, 'custode'], [10, 3, 'custode']];
  for (const [largo, alto] of MISURE) for (const lingua of lingue) for (const [piano, meta, chi] of casi) {
    const S = pagina('desiderio', lingua, largo, alto, s => { alPiano(piano, meta, [2, 2])(s); inScontro(x => { x.punti = 0; for (const e of x.eroi) if (e.pv > 0) e.pv = Math.round(e.pvMax / 2); })(s); }), p = S.partita, dove = `piano ${piano} meta ${meta} ${lingua} ${largo}x${alto}`;
    const k = chi && DATI.nemici[chi].regola, cento = x => Math.round(x * 100), detto = tutto(S);
    assert.doesNotMatch(detto, /[{}]|undefined|NaN/, dove);
    assert.ok(detto.includes(`+${cento(k ? k.danno : M.danno)}%`), `${dove}: ${detto}`);
    for (const tipo of ['verricello', 'riflesso', 'custode']) assert.equal(detto.includes(p.t(`nemici.${tipo}.nome`)), tipo === chi, `${dove}: ${tipo}`);
    if (k) for (const x of [k.interessi, k.calma]) assert.ok(detto.includes(cento(x) + '%'), `${dove}: ${detto}`);
    ordinata(S, dove);
  }
});

// --- Schieramento ---
test('i debiti di ogni metà si leggono prima di entrare', () => {
  for (const lingua of lingue) {
    const S = pagina('schieramento', lingua, 640, 360, alPiano(3, 0, [2, 0])), p = S.partita;
    assert.ok(tutto(S).includes(p.t('grafica.pozzo.nemici', { percento: 20 })));
    assert.ok(!tutto(S).includes(p.t('grafica.pozzo.nemici', { percento: 0 })));
  }
});
test('la Custode: quattro barre in ordine, con le squadre alternate', () => {
  for (const [largo, alto] of MISURE) {
    const S = pagina('schieramento', 'it', largo, alto, alPiano(10)), p = S.partita, mete = R.mete(p.stato);
    assert.equal(S.corpo.schede.filter(r => r.a > 80).length, 4);
    for (let i = 1; i < 5; i++) assert.ok(testi(S).some(t => t.includes(p.t('grafica.pozzo.barra', { numero: i }))), String(i));
    for (const k of ['storia', 'gilda']) assert.equal(testi(S).filter(t => t === p.t('grafica.pozzo.' + k)).length, 2, k);
    for (const m of mete) assert.ok(testi(S).includes(p.breve(m.nemici[0].pv)));
  }
});
test('su ogni nemico ci sono i segni di chi attraversa, rallenta e brucia, con la spiegazione da toccare', () => {
  for (const lingua of lingue) for (const piano of [1, 3, 5, 10]) {
    const S = pagina('schieramento', lingua, 640, 360, alPiano(piano)), p = S.partita, nemici = R.mete(p.stato).flatMap(m => m.nemici);
    for (const k of ['perfora', 'lento', 'scotta']) {
      const quanti = nemici.filter(n => n[k]).length;
      assert.equal(S.corpo.icone.filter(i => i.nome === k).length, quanti && quanti + 1, `${k}: uno per nemico e uno nella spiegazione`);
      if (quanti) assert.ok(S.corpo.tocchi.some(t => t.parola === k), k);
    }
  }
});
for (const [largo, alto] of MISURE) for (const lingua of lingue) test(`schieramento del Pozzo ${largo}x${alto} ${lingua}: niente esce e niente si copre, e il boss non fa scorrere`, () => {
  D.regioni.pozzo.piani.forEach(({ mete }, i) => {
    if (!mete) return;
    for (let meta = 0; meta < mete.length; meta++) for (let g = 0; g < mete[0].length; g++) {
      const S = pagina('schieramento', lingua, largo, alto, s => { alPiano(i + 1, meta, [M.massimo, M.massimo])(s); if (mete.length === 2) s.schiera.gruppi = [g, mete[0].length + Math.min(g, mete[1].length - 1)]; });
      ordinata(S, `piano ${i + 1}, ${meta}`);
      if (largo === 640 || largo === 360) assert.equal(S.massimo, 0, `piano ${i + 1}, ${meta}: si scorre di ${S.massimo}`);
    }
  });
});

// --- Colpi che attraversano ---
function contro(tipo, azione, altro = () => {}, lingua = 'it') {
  return pagina('desiderio', lingua, 640, 360, s => {
    R.entraMeta(s); alTurno(s);
    const n = s.nemici[0], d = DATI.nemici[tipo];
    s.nemici = [Object.assign(n, { tipo, turni: d.schema.indexOf(azione), attesa: 5, mira: 'lei' })];
    for (const e of s.eroi) Object.assign(e, { attesa: 50, scudo: 0, guardia: 0, provoca: 0, protetto: 0, pv: e.pvMax });
    s.eroi.find(e => e.id === 'lei').pv = 100;                       // chi mira al più ferito sceglie lei
    altro(s);
  });
}
const righe = (S, stretti = false) => { const p = S.partita, [n] = p.stato.nemici; p.previsioni = R.previsioni(p.stato); return Object.create(Pannello.prototype, { partita: { value: p } }).righeIntento(p.previsioni[n.id], n, stretti).map(r => r[0]); };
test('sull\'intenzione di chi attraversa si legge ognuno, con il suo danno', () => {
  for (const lingua of lingue) for (const stretti of [false, true]) {
    const S = contro('anguilla', 'morsoCieco', () => {}, lingua), p = S.partita, r = righe(S, stretti).join(' '), { colpi } = p.previsioni[p.stato.nemici[0].id];
    assert.ok(colpi.length > 2);
    for (const c of colpi) { assert.ok(r.includes(`−${c.danno}`), String(c.danno)); assert.ok(r.includes(p.nome(c.id)), c.id); }
    assert.ok(r.includes(p.t('grafica.pozzo.attraversa')));
  }
});
test('se Elio lo para si legge anche chi salva', () => {
  const S = contro('anguilla', 'morsoCieco', s => { s.eroi.find(e => e.id === 'lei').protetto = 1; }), p = S.partita, r = righe(S).join(' '), f = R.fila(p.stato).map(e => e.id);
  assert.ok(f.slice(f.indexOf('lei')).length > 1);
  assert.ok(r.includes(p.t('grafica.pozzo.salva', { numero: f.length - f.indexOf('lei') })), r);
});
test('scegliendo la Parata si vede quanti ne salverebbe su ognuno', () => {
  const S = contro('anguilla', 'morsoCieco', s => { s.attore = 'assassino'; s.fase = 'azione'; s.punti = 5; }), p = S.partita;
  p.previsioni = R.previsioni(p.stato); Object.assign(p, { scelta: 'parata', occupato: false, auto: false });
  const f = R.fila(p.stato).map(e => e.id), a = p.aiuti();
  assert.equal(a.get('lei').testo, p.t('grafica.pozzo.salva', { numero: f.length - f.indexOf('lei') }));
  assert.equal(a.get(f[0]).testo, '', 'chi sta davanti non è sulla linea del colpo');
});
test('sopra a ognuno sulla linea del colpo c\'è il danno che prende', () => {
  const S = contro('anguilla', 'morsoCieco'), p = S.partita;
  p.previsioni = R.previsioni(p.stato);
  for (const c of p.previsioni[p.stato.nemici[0].id].colpi) assert.equal(p.trafitto(c.id), c.danno, c.id);
  assert.equal(p.trafitto(R.fila(p.stato)[0].id), 0);
  assert.deepEqual(Stati.eroe({ trafitto: 120 }, false, new Map()), [['trafitto', 120]]);
});
test('chi rallenta e chi brucia lo dicono sull\'intenzione, con i turni', () => {
  for (const [tipo, azione, k] of [['corda', 'stretta', 'lento'], ['monetine', 'monetaRovente', 'scotta']]) {
    const S = contro(tipo, azione);
    assert.ok(righe(S).includes(S.partita.t('grafica.pozzo.' + k, { turni: DATI.azioniNemici[azione][k] })), k);
  }
});
test('in sei, e nel Pozzo, si sta in fila come nelle regole, da davanti a dietro, senza toccarsi', () => {
  for (const [v, l, a] of [['orizzontale', 640, 360], ['verticale', 360, 640]]) {
    const { posti: { sei }, inquadra: [da] } = ASPETTO.formati[v].disponi(l, a);
    assert.ok(Array.isArray(sei)); assert.equal(sei.length, 6);
    sei.slice(1).forEach((q, i) => assert.ok(sei[i][0] - q[0] >= ASPETTO.strisciaStati, `${v} ${i}`));
    assert.ok(sei[5][0] - da >= 26 && sei[0][0] - da < l);
  }
  for (const quanti of [4, 3]) for (const meta of [0, 1]) {
    const S = pagina('desiderio', 'it', 640, 360, s => { if (meta) s.schiera.prima = 'gilda'; inScontro()(s); s.eroi.length = quanti; }), { stato } = S.partita, F = S.partita.stanza.formato, xs = R.fila(stato).map(e => postoInFila(F.posti, e.id, stato)[0]);
    xs.slice(1).forEach((x, i) => assert.ok(x < xs[i], `${quanti} ${xs}`));
  }
});

// --- Rallentati e bruciati ---
test('gli stati dicono i turni, anche quando ne resta uno solo', () => {
  assert.deepEqual(Stati.eroe({ lento: 1, scotta: 2 }, false, new Map()), [['lento', 1], ['scotta', 2]]);
  for (const k of ['lento', 'scotta', 'trafitto']) assert.ok(ASPETTO.stati.eroi[k].conta, k);
});
test('attaccando con la bruciatura si legge prima quanto costa', () => {
  const S = pagina('desiderio', 'it', 640, 360, inScontro(s => { s.attore = 'lei'; s.fase = 'azione'; Object.assign(s.eroi.find(e => e.id === 'lei'), { scotta: 2, attacco: 4000 }); for (const n of s.nemici) n.pv = n.pvMax = 1e6; })), p = S.partita;
  Object.assign(p, { scelta: 'freccia', occupato: false, auto: false });
  const [{ danno }] = R.ritornoPrevisto(p.stato, 'freccia', R.bersagliValidi(p.stato, 'freccia'));
  assert.equal(p.aiuti().get('lei').testo, p.t('grafica.pozzo.brucia', { danno }));
});
test('ogni parola nuova del Pozzo si può spiegare, con i numeri dei DATI', () => {
  for (const lingua of lingue) for (const k of ['desiderio', 'debito', 'perfora', 'lento', 'scotta']) {
    const v = TESTI[lingua].grafica.glossario[k];
    assert.ok(v?.nome && v.testo && v.parole.length, `${lingua} ${k}`);
  }
  assert.ok(DB.lento > 0);
});
