// La Centrale di Ribalta: il circuito del Trasformatore e della Dinamo, la corrente che i nemici si prendono, e come si vedono. node --test prove/ribalta-centrale.js
// Le prove nella pagina vogliono grafica/generati aggiornati e Playwright con Chromium: dove non c'è si saltano
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), http = require('http');
const { progressi, R, DATI } = require('./simula-ribalta'), ZONA = 'centrale', GUARDIANO = DATI.nemici.trasformatore, BOSS = DATI.nemici.dinamo, CARICHI = Object.keys(DATI.nemici).filter(t => DATI.nemici[t].accumula);
const copia = x => JSON.parse(JSON.stringify(x)), pronti = {};

// Una run vera con la gilda, portata a quel piano. I buff presi per strada si tolgono alla fine: qui contano le regole
function arriva(piano) {
  if (!pronti[piano]) {
    const p = progressi(ZONA, 1), s = R.iniziaGilda(p, 11, ZONA, p.gilda);
    for (let i = 0; s.piano < piano && i < 9000; i++) {
      for (const n of s.nemici) if (n.pv > 1) { n.pv = 1; n.barra = DATI.nemici[n.tipo].barre || 1; }
      for (const e of s.eroi) e.pv = e.pvMax;
      if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
      else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else R.scegliBuff(s, s.offerta[0]);
    }
    assert.equal(s.piano, piano);
    s.buff = []; s.potenziati = [];
    pronti[piano] = { p, s };
  }
  return copia(pronti[piano]);
}
const scontro = piano => arriva(piano).s, capo = s => s.nemici.find(n => R.regolaAttiva(s, n)?.id === 'corrente');
// Tutti in piedi e con vita da vendere, e niente tracce: succede solo quello che si vuole
function rimette(s) { for (const u of [...s.eroi, ...s.nemici]) { u.pv = u.pvMax; if (u.lato === 'nemici') Object.assign(u, { traccia: '', pvMax: 1e7, pv: 1e7, scudo: 0 }); } s.risonanza = 0; s.punti = 5; s.fase = 'azione'; }
// Chi, con che mossa e su quale traccia fa quella reazione e solo quella
function come(s, reazione, su) {
  for (const e of s.eroi) for (const traccia of ['fuoco', 'acqua', 'fulmine', 'natura']) for (const skill of DATI.personaggi[e.id].skill) {
    if (!DATI.skill[skill].molt || DATI.skill[skill].soloSe) continue;
    s.attore = e.id; su.traccia = traccia;
    if (R.blocco(s, skill)) continue;
    const r = R.reazioniPreviste(s, skill, R.colpitiCon(s, skill, su));
    if (r.length === 1 && r[0].reazione === reazione) return skill;
  }
  assert.fail(`nessuno fa ${reazione}`);
}
function fa(s, reazione, su = capo(s) || s.nemici[0], { lascia } = {}) {
  if (!lascia) rimette(s);
  const skill = come(s, reazione, su), colpiti = R.colpitiCon(s, skill, su), errori = R.erroriPrevisti(s, skill, colpiti), premi = R.premioPrevisto(s, skill, colpiti), ev = R.esegui(s, skill, su.id);
  assert.ok(ev.some(e => e.tipo === 'reazione' && e.reazione === reazione), reazione);
  return { ev, errori, premi, corrente: ev.filter(e => e.tipo === 'corrente') };
}

// --- 1. Il circuito ---
test('ogni barra chiede le sue: due per il Trasformatore, tre tre e quattro per la Dinamo', () => {
  assert.deepEqual([GUARDIANO.barre, GUARDIANO.regola.serie, BOSS.barre, BOSS.regola.serie], [2, [2], 3, [3, 3, 4]]);
  for (const [piano, servono] of [[5, [2, 2]], [10, [3, 3, 4]]]) servono.forEach((quante, i) => {
    const s = scontro(piano), n = capo(s), diverse = ['vapore', 'rogo', 'conduzione', 'corrosione'];
    n.barra = i + 1;
    assert.equal(R.regolaAttiva(s, n).serve, quante, `${n.tipo}, barra ${i + 1}`);
    for (let k = 0; k < quante; k++) {
      const { premi, corrente, errori } = fa(s, diverse[k]), ultima = k === quante - 1;
      assert.deepEqual(errori, []);
      assert.equal(corrente.length, 1); assert.equal(corrente[0].piena, ultima);
      assert.equal(premi.length, +ultima, 'e lo si sa prima');
      assert.deepEqual(n.serie, ultima ? [] : diverse.slice(0, k + 1));
    }
  });
});
test('ripetere riparte da quella, e pesa di più ogni volta fino al tetto', () => {
  for (const piano of [5, 10]) {
    const s = scontro(piano), n = capo(s), { pena } = DATI.nemici[n.tipo].regola;
    fa(s, 'vapore');
    for (let k = 1; k <= pena.massimo + 2; k++) {
      const { errori, corrente, premi } = fa(s, 'vapore'), conta = Math.min(k, pena.massimo);
      assert.deepEqual(errori.map(e => [e.id, e.regola, e.costa]), [[n.id, 'corrente', Math.round(pena.parte * conta * 1000) / 10]], `errore ${k}`);
      assert.ok(corrente[0].uguale && !corrente[0].piena && !premi.length);
      assert.deepEqual([n.serie, n.errori], [['vapore'], conta]);
    }
  }
});
test('rifare una qualsiasi di quelle accese, non solo l\'ultima, va in corto: si riparte da quella', () => {
  for (const rifatta of ['vapore', 'rogo', 'conduzione']) {
    const s = scontro(10), n = capo(s), { parte } = BOSS.regola.pena;
    n.barra = 3;
    for (const r of ['vapore', 'rogo', 'conduzione']) fa(s, r);
    const { errori, corrente } = fa(s, rifatta);
    assert.deepEqual([errori.map(e => e.costa), corrente[0].uguale, n.serie, n.errori], [[Math.round(parte * 1000) / 10], true, [rifatta], 1], rifatta);
  }
});
test('chiuso il circuito si riparte da zero: quelle di prima si possono rifare, anche l\'ultima', () => {
  const s = scontro(10), n = capo(s);
  for (const r of ['vapore', 'rogo', 'conduzione']) fa(s, r);
  assert.deepEqual(n.serie, []);
  const { errori } = fa(s, 'conduzione');
  assert.deepEqual([errori, n.serie, n.errori || 0], [[], ['conduzione'], 0]);
});
test('due reazioni uguali nella stessa mossa contano una volta sola', () => {
  // Banco di nebbia, di Marina e Vera: l'acqua fa Vapore su chi ha la traccia di fuoco, e il fuoco la rifà su chi l'acqua ha appena bagnato
  const s = scontro(10), n = capo(s);
  rimette(s); s.ultiComprate = ['bancoDiNebbia'];
  s.nemici.forEach(x => { x.traccia = x === n ? 'fuoco' : ''; });
  for (const e of s.eroi) e.energia = 999;
  const previste = R.reazioniPreviste(s, 'bancoDiNebbia', s.nemici).map(r => r.reazione);
  assert.deepEqual(previste, ['vapore', 'vapore']);
  assert.deepEqual(R.erroriPrevisti(s, 'bancoDiNebbia', s.nemici), []);
  const ev = R.lanciaUlti(s, 'bancoDiNebbia', n.id);
  assert.ok(ev, `parte: ${R.bloccoUlti(s, 'bancoDiNebbia')}`);
  assert.equal(ev.filter(e => e.tipo === 'reazione' && e.reazione === 'vapore').length, 2);
  assert.equal(ev.filter(e => e.tipo === 'corrente' && e.reazione === 'vapore').length, 1);
  assert.equal(n.errori || 0, 0);   // le altre reazioni sono di Tullio, che risponde da solo
});
test('chiuderlo toglie la sua parte di vita, lo lascia scoperto e cancella un errore solo', () => {
  for (const piano of [5, 10]) {
    const s = scontro(piano), n = capo(s), { premio, serie } = DATI.nemici[n.tipo].regola, diverse = ['vapore', 'rogo', 'conduzione'];
    n.errori = 2;
    for (const r of diverse.slice(0, serie[0] - 1)) fa(s, r);
    assert.equal(n.errori, 2);
    const { ev } = fa(s, diverse[serie[0] - 1]), colpo = ev.find(e => e.premio);
    assert.ok(ev.some(e => e.tipo === 'premioRegola' && e.id === n.id));
    assert.ok(colpo, 'il colpo del premio si riconosce');
    assert.ok(Math.abs(colpo.valore - R.unaVita(n) * premio.parte) <= 1, `${colpo.valore}`);
    assert.deepEqual([n.errori, n.serie, n.esposto], [1, [], premio.esposto]);
  }
});
test('più errori ci sono, più fanno male i suoi colpi', () => {
  const colpisce = errori => {
    const s = scontro(10), n = capo(s);
    rimette(s); s.fase = 'avanza'; s.attore = null; s.seme = 5; n.errori = errori;
    for (const u of [...s.eroi, ...s.nemici]) u.attesa = u === n ? 0 : 500;
    n.turni = 0;
    return R.avanza(s).filter(e => e.tipo === 'danno' && s.eroi.some(x => x.id === e.id)).reduce((t, e) => t + e.valore + e.assorbito, 0);
  };
  const danni = [0, 1, 2, 3].map(colpisce);
  assert.ok(danni[0] > 0);
  for (let i = 1; i < 4; i++) assert.ok(danni[i] > danni[i - 1], danni.join());
});
test('con una barra nuova il circuito riparte vuoto, e chi era carico si scarica', () => {
  const s = scontro(10), n = capo(s);
  fa(s, 'vapore'); fa(s, 'rogo');
  rimette(s);
  const skill = come(s, 'vapore', n);
  n.traccia = ''; n.pv = 1; n.barra = 1;
  const ev = R.esegui(s, skill, n.id);
  assert.ok(ev.some(e => e.tipo === 'nuovaBarra'), ev.map(e => e.tipo).join());
  assert.deepEqual([n.barra, n.serie], [2, []]);
  const t = scontro(1), c = t.nemici[0];
  rimette(t); Object.assign(c, { tipo: 'turbina', barra: 1, carico: 3 });
  const colpo = come(t, 'vapore', c); c.traccia = ''; c.pv = 1;
  assert.ok(R.esegui(t, colpo, c.id).some(e => e.tipo === 'nuovaBarra'));
  assert.equal(c.carico, 0);
});

// --- 2. La corrente dei nemici ---
test('una reazione ripetuta carica tutti quelli che la prendono, fino a tre; una diversa no', () => {
  assert.deepEqual([...CARICHI].sort(), ['cavoScoperto', 'condensatore', 'lampadina', 'operaio', 'turbina']);
  const s = scontro(1), n = s.nemici[0], massimo = R.dati.elementi.carico;
  s.nemici.forEach((x, i) => { x.tipo = ['operaio', 'manutentore', 'lampadina'][i % 3]; x.carico = 0; });
  const attesi = k => s.nemici.map(x => (DATI.nemici[x.tipo].accumula ? k : 0)), ora = () => s.nemici.map(x => x.carico || 0);
  s.ultimaReazione = '';
  fa(s, 'vapore', n); assert.deepEqual(ora(), attesi(0));
  fa(s, 'rogo', n); assert.deepEqual(ora(), attesi(0));
  for (let k = 1; k <= massimo + 1; k++) { const { ev } = fa(s, 'rogo', n); assert.deepEqual(ora(), attesi(Math.min(k, massimo))); assert.equal(ev.filter(e => e.tipo === 'accumulato').length, k > massimo ? 0 : attesi(1).filter(Boolean).length); }
  fa(s, 'vapore', n); assert.deepEqual(ora(), attesi(massimo), 'cambiare non scarica: ferma e basta');
});
test('chi è carico fa più male una volta sola, tanto quanto dicono i dati, e poi si scarica', () => {
  for (const tipo of CARICHI) {
    const colpisce = carico => {
      const s = scontro(1), n = s.nemici[0], d = DATI.nemici[tipo];
      rimette(s); s.nemici = [n]; s.fase = 'avanza'; s.attore = null;
      Object.assign(n, { tipo, carico, attesa: 0, inCarica: false, turni: d.schema.findIndex(a => DATI.azioniNemici[a].molt) });
      for (const e of s.eroi) { e.attesa = 500; e.pvMax = e.pv = 1e7; e.scudo = 0; }
      const ev = R.avanza(s);
      return { n, ev, danno: ev.filter(e => e.tipo === 'danno' && s.eroi.some(x => x.id === e.id)).reduce((t, e) => t + e.valore, 0) };
    };
    const base = colpisce(0), pieno = colpisce(3), atteso = 1 + 3 * DATI.nemici[tipo].accumula;
    assert.ok(base.danno > 0, tipo);
    assert.ok(Math.abs(pieno.danno / base.danno - atteso) < 0.03, `${tipo}: ${pieno.danno / base.danno} invece di ${atteso}`);
    assert.ok(pieno.ev.some(e => e.tipo === 'scaricato' && e.id === pieno.n.id), tipo);
    assert.ok(!base.ev.some(e => e.tipo === 'scaricato'), tipo);
    assert.equal(pieno.n.carico, 0, tipo);
  }
});
test('la pena ha un tetto, il primo errore non fa cadere nessuno, e il circuito chiuso dà sempre un pezzo di vita', () => {
  for (const tipo of ['trasformatore', 'dinamo']) { const { pena, premio } = DATI.nemici[tipo].regola; assert.ok(pena.massimo > 0 && pena.parte < 1 && pena.tutti <= pena.parte && premio.parte > 0, tipo); }
  for (const turni of [0, 1, 2]) {
    const s = scontro(10), n = capo(s);
    rimette(s); s.fase = 'avanza'; s.attore = null; n.errori = 1; n.turni = turni;
    for (const u of [...s.eroi, ...s.nemici]) u.attesa = u === n ? 0 : 500;
    R.avanza(s);
    assert.ok(s.eroi.every(e => e.pv > 0), `azione ${turni}`);
  }
});
test('la Dinamo combatte con una lampadina accanto, e ne riaccende una sola quando non c\'è più', () => {
  assert.deepEqual(scontro(10).nemici.map(x => x.tipo), ['dinamo', 'lampadina']);
  for (const [barra, turni] of [[1, 1], [2, 0], [3, 0]]) for (const viva of [false, true]) {
    const s = scontro(10), n = capo(s);
    rimette(s); s.fase = 'avanza'; s.attore = null;
    if (!viva) s.nemici.find(x => x.tipo === 'lampadina').pv = 0;
    Object.assign(n, { barra, turni });
    for (const u of [...s.eroi, ...s.nemici]) u.attesa = u === n ? 0 : 500;
    const nate = R.avanza(s).filter(e => e.tipo === 'evocato');
    assert.deepEqual(nate.map(e => e.unita.tipo), viva ? [] : ['lampadina'], `barra ${barra}, ${viva ? 'c\'è già' : 'non c\'è'}`);
    assert.equal(R.vivi(s.nemici).filter(x => x.tipo === 'lampadina').length, 1);
  }
});

// --- 3. Nella pagina ---
const radice = path.join(__dirname, '..');
let playwright = null;
try { playwright = require('playwright'); } catch { /* si saltano */ }
test('nella pagina: le lampade, l\'avviso prima del corto, il circuito chiuso e la carica', { skip: !playwright && 'manca Playwright', timeout: 180000 }, async () => {
  const server = http.createServer((domanda, risposta) => {
    const dove = path.join(radice, domanda.url.split('?')[0]);
    if (!fs.existsSync(dove)) { risposta.writeHead(404); return risposta.end(); }
    risposta.writeHead(200, { 'content-type': dove.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    risposta.end(fs.readFileSync(dove));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await playwright.chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), guai = [];
    p.setDefaultTimeout(60000);
    p.on('pageerror', e => guai.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/grafica/index.html`);
    await p.waitForFunction(() => window.gioco && !document.getElementById('carica') && Disegni.pronti);
    const vai = piano => p.evaluate(({ p, s }) => {
      window.P = gioco.scene.getScene('schermate').partita;
      Object.assign(P, { lingua: 'it', progressi: p, stato: s, scoperte: Object.keys(D.regioni), consigliVisti: VOCI_CONSIGLI.map(v => v.id) });
      P.scene = [...new Set([...Prova.scene(), 'centrale', 'ingressoTrasformatore', 'ingressoDinamo'])]; P.squadra.scelta = true;
      P.borgo.esci?.(); P.piano();
    }, arriva(piano)), tocca = () => p.waitForFunction(() => P.stato.fase === 'azione' && !P.occupato);
    // Mette il circuito in un certo punto e cerca la mossa che fa quella cosa
    const cerca = cosa => p.evaluate(cosa => {
      const n = P.stato.nemici.find(n => n.serie), tutte = ['vapore', 'detonazione', 'rogo', 'conduzione', 'fioritura', 'corrosione'];
      for (const e of P.stato.eroi) for (const traccia of ['fuoco', 'acqua', 'fulmine', 'natura']) for (const id of D.personaggi[e.id].skill) {
        P.stato.attore = e.id; n.traccia = traccia;
        if (!D.skill[id].molt || R.blocco(P.stato, id)) continue;
        const r = R.reazioniPreviste(P.stato, id, P.colpiti(id).length ? P.colpiti(id) : [n])[0]?.reazione;
        if (!r) continue;
        n.serie = cosa === 'corto' ? [r] : tutte.filter(x => x !== r).slice(0, R.regolaAttiva(P.stato, n).serve - 1);
        P.scelta = null; P.allinea(); P.toccaSkill(id); P.mirato = n.id; P.pannello.disegna();
        if (P.prevedeCorrente(id)?.come === cosa) return { id, su: n.id, avviso: P.avvisoCorrente(P.prevedeCorrente(id), id) };
      }
      return null;
    }, cosa);
    await vai(10); await tocca();
    assert.ok(await p.evaluate(() => P.diCircuito() && ETICHETTE.find(e => e.id === 'corrente').c(P)), 'la targa c\'è');
    const corto = await cerca('corto');
    assert.ok(corto, 'si trova una mossa che ripete'); assert.match(corto.avviso, /corto/i);
    await p.evaluate(x => P.usa(x.id, x.su), corto);
    await p.waitForFunction(() => P.stato.nemici.find(n => n.serie)?.errori === 1); await tocca();
    const chiude = await cerca('chiude');
    assert.ok(chiude, 'si trova una mossa che chiude'); assert.match(chiude.avviso, /circuito|chiude/i);
    await p.evaluate(x => { const n = P.stato.nemici.find(n => n.serie); n.pv = n.pvMax; P.usa(x.id, x.su); }, chiude);
    await p.waitForFunction(() => P.circuitoPieno); await tocca();
    assert.equal(await p.evaluate(() => P.circuitoPieno), false, 'passato il buio le lampade sono di nuovo da accendere');
    // Un nemico carico lo mostra tra i suoi stati, con quanto farà in più
    await vai(1); await tocca();
    assert.deepEqual(await p.evaluate(() => { const n = P.stato.nemici.find(n => D.nemici[n.tipo].accumula); n.carico = 2; P.allinea(); const u = P.vista.get(n.id); return [Stati.nemico(u, P.vista).find(([id]) => id === 'accumulo')?.[1], `+${Math.round(D.nemici[n.tipo].accumula * 200)}%`]; }).then(([a, b]) => a === b || a), true);
    assert.deepEqual(guai, []);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
});
