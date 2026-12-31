// Le scene delle ulti e delle mosse: node --test prove/coreografie.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI: STORIA, TESTI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const { RUMORI } = require('../grafica/effetti.js');
// Anche la gilda, che nei DATI sta per conto suo
const DATI = { ...STORIA, ...Object.fromEntries(['personaggi', 'skill', 'ulti'].map(k => [k, { ...STORIA[k], ...STORIA.gilda[k] }])) };

const suoni = [], Phaser = { TintModes: { FILL: 1, MULTIPLY: 0 } };
const { Regia, ULTI, MOSSE, MODI, tinteDi } = new Function('ASPETTO', 'DATI', 'D', 'PIANI', 'Effetti', 'Phaser', leggi('regia.js') + leggi('coreografie.js') + leggi('mosse.js') + leggi('coreografie-gilda.js') + leggi('coreografie-alternative.js') + leggi('coreografie-insieme.js') + leggi('coreografie-sole.js') + leggi('coreografie-storia-nuovi.js') + leggi('coreografie-gilda-nuovi.js') + '; return { Regia, ULTI, MOSSE, MODI, tinteDi };')(
  ASPETTO, DATI, DATI, { ombre: 5, unita: 10, sopraLuci: 600, scritte: 700 }, { fai: s => suoni.push(s) }, Phaser);

// Una stanza finta: il tempo lo fa scorrere la prova, e chi disegna controlla che ogni numero sia un numero
function stanza({ fermi = false, nemici = 3, formato = ASPETTO.formati.orizzontale.disponi(640, 360) } = {}) {
  const attese = [], numeri = (...n) => { for (const v of n.flat()) assert.ok(Number.isFinite(typeof v === 'object' ? v.x + v.y : v), 'coordinate vere'); };
  const colore = c => assert.ok(Number.isInteger(c) && c >= 0 && c <= 0xffffff, `colore pieno: ${c}`);
  const penna = { clear() {}, setDepth() { return penna; }, fillStyle(c, a) { colore(c); assert.equal(a, undefined, 'niente trasparenze'); }, fillRect: numeri, fillTriangle: numeri, fillEllipse: numeri, fillPoints: p => numeri(p) };
  const oggetto = () => { const o = { active: true, x: 0, y: 0, texture: {}, frame: {}, destroy() { o.active = false; }, setPosition(x, y) { numeri(x, y); Object.assign(o, { x, y }); return o; } }; for (const k of ['setRotation', 'setScale', 'play', 'setAlpha', 'setTint', 'setTintMode', 'setFlipX', 'setOrigin', 'setDepth', 'clearTint', 'setFrame', 'stop']) o[k] = () => o; return o; };
  const S = { formato, rapidita: 1, fermi: { matches: fermi }, scosse: 0, attori: new Map(), braci: [], grani: [], vicino: oggetto(), altroLato: oggetto(), fiamma: oggetto(), luci: { velo: oggetto(), lampo() {}, accendi: () => ({}), spegni() {} }, petali() {}, pannello: { legenda: { disegna() {} } },
    add: { graphics: () => penna, sprite: oggetto }, anims: { pauseAll() {}, resumeAll() {} }, tweens: { pauseAll() {}, resumeAll() {} }, scossa() { S.scosse++; }, scoppia() { S.scosse++; }, effetto: () => Promise.resolve(),
    pausa: ms => new Promise(r => attese.push({ ms, r })),
    muovi: (o, v, ms) => new Promise(r => attese.push({ ms, r: () => { for (const [k, w] of Object.entries(v)) if (typeof w === 'number') o[k] = w; v.onUpdate?.(); r(); } })) };
  S.regia = new Regia(S);
  const entra = (id, [x, y], eroe) => {
    const sprite = Object.assign(oggetto(), { x, y }), a = { id, eroe, sprite, ombra: oggetto(), a: { ...ASPETTO.unita[id] }, casa: { x, y }, quota: 0, vivo: true, get x() { return sprite.x; }, get y() { return sprite.y; }, get verso() { return eroe ? 1 : -1; },
      get petto() { return { x: sprite.x, y: sprite.y - 20 }; }, anima() {}, volta() {}, tingi() {}, svanisci() {}, colpito() {}, vai: (X, Y, ms) => S.muovi(sprite, { x: X, y: Y }, ms), attacca: () => S.pausa(250) };
    S.attori.set(id + S.attori.size, a);
    return a;
  };
  const eroi = Object.fromEntries(Object.keys(DATI.personaggi).map((id, i) => [id, entra(id, [Object.values(formato.posti.eroi)[i % 5][0], Object.values(formato.posti.eroi)[i % 5][1]], true)]));
  const contro = formato.posti.nemici[nemici - 1].map(p => entra('scheletro', p, false));
  // Fa scorrere il tempo finché la scena finisce; restituisce quanto è durata
  const gioca = async (promessa, massimo = 6000) => {
    let finita = false, errore = null, t = 0;
    promessa.then(() => { finita = true; }, e => { errore = e; });
    for (; !finita && !errore && t < massimo; t += 16) {
      S.regia.scorri(16);
      for (const a of [...attese]) if ((a.ms -= 16) <= 0) { attese.splice(attese.indexOf(a), 1); a.r(); }
      for (let i = 0; i < 6; i++) await null;
    }
    if (errore) throw errore;
    assert.ok(finita, 'la scena finisce');
    return t;
  };
  return { S, eroi, contro, gioca };
}
// In campo sono in sei al massimo: qui otto, per stare larghi. Non tutti quelli che esistono, che continuano ad aumentare
const bersagliDi = (id, eroi, contro) => ({ nemico: contro.slice(0, 1), tutti: contro, party: [...new Set([DATI.ulti[id].di, DATI.ulti[id].con, ...Object.keys(eroi)])].filter(x => eroi[x]).slice(0, 8).map(x => eroi[x]), coppia: [eroi.lui, eroi.lei], guida: [eroi.lui], se: [eroi[DATI.ulti[id].di]] })[DATI.ulti[id].bersaglio];
const tavola = (id, { S, eroi, contro }, numeri = id => DATI.ulti[id]) => { const { di, con } = DATI.ulti[id], tutti = di ? [di, con].filter(Boolean).map(x => eroi[x]) : [eroi.lui, eroi.lei], bersagli = bersagliDi(id, eroi, contro); return { G: S.regia, S, chi: tutti[0], tutti, b: bersagli[0], bersagli, m: { luce: 'calda', ...ASPETTO.mosse[id] }, k: numeri(id) }; };

test('ogni ulti ha una scena sua, e chi la lancia ha i suoi colori nella presentazione', () => {
  for (const id of Object.keys(DATI.ulti)) assert.ok(ULTI[id], id);
  for (const id of Object.keys(DATI.personaggi)) assert.equal(ASPETTO.regia.presenta.tinte[id]?.length, 3, id);
});
test('una skill su tutta la squadra ha una scena sua: il modo "aiuto" ne illumina uno solo', () => {
  for (const [id, k] of Object.entries(DATI.skill)) if (k.bersaglio === 'party') assert.ok(MOSSE[id], id);
});
test('ogni personaggio colpisce con i suoi colori', () => {
  for (const id of Object.keys(DATI.personaggi)) assert.ok(ASPETTO.regia.colori[ASPETTO.unita[id].scia], id);
});
test('ogni scena è di una mossa o di una ulti che esiste', () => {
  for (const id of Object.keys(ULTI)) assert.ok(id === 'comune' || DATI.ulti[id], id);
  const nemiche = Object.keys(DATI.azioniNemici), risposte = [...Object.keys(ASPETTO.mosse), ...Object.keys(TESTI.it.risposte)];
  for (const id of Object.keys(MOSSE)) assert.ok(DATI.skill[id] || nemiche.includes(id) || risposte.includes(id), id);
});
for (const formato of ['orizzontale', 'verticale']) for (const nemici of [1, 4]) for (const id of Object.keys(DATI.ulti))
  test(`${id}: la scena finisce, in ${formato} contro ${nemici}`, async () => {
    const s = stanza({ nemici, formato: ASPETTO.formati[formato].disponi(...ASPETTO.formati[formato].minimo) }), t = tavola(id, s), { fondale, scena } = ULTI[id] || ULTI.comune;
    suoni.length = 0;
    s.S.regia.apri(fondale(t.G, t));
    const durata = await s.gioca(scena(t));
    assert.ok(durata < 2200, `dura ${durata} ms`);
    for (const suono of suoni) assert.ok(RUMORI[suono], suono);
    assert.ok(t.tutti.every(a => a.x > t.G.vista.x && a.x < t.G.vista.destra), 'nessuno finisce fuori dallo schermo');
  });
// Il gear dà altri colpi, lame o Tuoni: la scena ne mostra di più, e non dura troppo
const PIU = Object.values({ ...STORIA.gear, ...STORIA.gilda.gear }).filter(g => ['colpi', 'attira', 'raffica', 'tuoni', 'vigila'].some(k => g.piu?.[k]));
for (const { ulti, piu } of PIU) test(`${ulti}: con il suo gear la scena finisce in tempo e segue i numeri veri`, async () => {
  const [voce] = Object.keys(piu).filter(k => ['colpi', 'attira', 'raffica', 'tuoni', 'vigila'].includes(k)), letti = [];
  for (const inPiu of [0, piu[voce]]) for (const nemici of [1, 4]) {
    const s = stanza({ nemici }), k = { ...DATI.ulti[ulti], [voce]: DATI.ulti[ulti][voce] + inPiu }, t = tavola(ulti, s, () => new Proxy(k, { get: (o, v) => { letti.push(v); return o[v]; } }));
    s.S.regia.apri(ULTI[ulti].fondale(t.G, t));
    const durata = await s.gioca(ULTI[ulti].scena(t));
    assert.ok(durata < 2200, `dura ${durata} ms`);
  }
  assert.ok(letti.includes(voce));
});
test('le scene non leggono i numeri da DATI: con il gear sarebbero sbagliati', () => {
  for (const f of ['coreografie', 'coreografie-gilda', 'coreografie-alternative', 'coreografie-insieme', 'coreografie-sole', 'coreografie-storia-nuovi', 'coreografie-gilda-nuovi', 'mosse', 'partita']) for (const [, voce] of leggi(f + '.js').matchAll(/D\.ulti(?:\.\w+|\[[^\]]+\])\.(\w+)/g)) assert.ok(['di', 'con', 'bersaglio', 'torna'].includes(voce), `${f}: ${voce}`);
});
// Le mosse: ogni skill, ogni modo di attaccare e ogni voce di ASPETTO.mosse, da tutte e due le parti
const mossa = (id, s, chi, bersagli) => { const m = { luce: 'calda', ...ASPETTO.mosse[id] }, modo = m.modo || chi.a.modo; return (MOSSE[id] || MODI[modo === 'mischia' && bersagli.length > 1 ? 'spazzata' : modo])({ G: s.S.regia, S: s.S, chi, b: bersagli[0], bersagli, m, tinte: tinteDi(chi, m) }); };
for (const formato of ['orizzontale', 'verticale']) test(`le skill finiscono in fretta e nessuno esce dallo schermo, in ${formato}`, async () => {
  for (const [id, k] of Object.entries(DATI.skill)) for (const nemici of [1, 4]) {
    const s = stanza({ nemici, formato: ASPETTO.formati[formato].disponi(...ASPETTO.formati[formato].minimo) }), di = Object.keys(DATI.personaggi).find(p => DATI.personaggi[p].skill.includes(id)), chi = s.eroi[di];
    if (!chi) continue;                       // chi non è ancora nel gioco
    const bersagli = k.soloSe ? [chi] : { nemico: s.contro.slice(-1), tutti: s.contro, alleato: [s.eroi.lei], party: Object.values(s.eroi).slice(0, 5) }[k.bersaglio];
    suoni.length = 0;
    const durata = await s.gioca(mossa(id, s, chi, bersagli));
    assert.ok(durata < 1000, `${id} dura ${durata} ms`);
    assert.ok(chi.x > s.S.regia.vista.x && chi.x < s.S.regia.vista.destra, id);
    for (const suono of suoni) assert.ok(RUMORI[suono], suono);
  }
});
test('gli attacchi dei nemici: ogni modo esiste e la scena finisce', async () => {
  for (const u of Object.values(ASPETTO.unita)) if (u.modo) assert.ok(MODI[u.modo], u.modo);
  for (const [id, m] of Object.entries(ASPETTO.mosse)) if (m.modo) assert.ok(MODI[m.modo], `${id}: ${m.modo}`);
  for (const [id, k] of Object.entries(DATI.azioniNemici)) if (k.tipo === 'colpo') for (const tipo of ['scheletro', 'arciere', 'bruto']) {
    const s = stanza(), chi = s.contro[0];
    chi.a = ASPETTO.unita[tipo];
    const durata = await s.gioca(mossa(id, s, chi, k.tutti ? Object.values(s.eroi).slice(0, 5) : [s.eroi.lui]));
    assert.ok(durata < 1300, `${id} dura ${durata} ms`);
  }
});
// I colpi che attraversano: contro quanti ne restano in fila, parati oppure no, e chi li tira resta sullo schermo
for (const formato of ['orizzontale', 'verticale']) test(`i colpi che attraversano passano per tutta la fila, nell'ordine, in ${formato}`, async () => {
  const perforanti = Object.keys(DATI.azioniNemici).filter(id => DATI.azioniNemici[id].perfora);
  assert.ok(perforanti.length);
  for (const id of perforanti) for (const quanti of [1, 2, 5]) for (const ferma of [false, true]) {
    const di = Object.keys(DATI.nemici).filter(n => [DATI.nemici[n].schema, ...(DATI.nemici[n].atti || [])].flat().includes(id));
    assert.equal(ASPETTO.mosse[id].modo, 'infila', id);
    for (const tipo of di) {
      const s = stanza({ formato: ASPETTO.formati[formato].disponi(...ASPETTO.formati[formato].minimo) }), chi = s.contro[0], fila = Object.values(s.eroi).slice(0, quanti), colpiti = [];
      chi.a = ASPETTO.unita[tipo];
      for (const b of fila) Object.defineProperty(b, 'scarto', { set() { colpiti.push(b); } });
      suoni.length = 0;
      const durata = await s.gioca(MODI.infila({ G: s.S.regia, S: s.S, chi, b: fila[0], bersagli: fila, m: { ...ASPETTO.mosse[id], ferma }, tinte: tinteDi(chi, ASPETTO.mosse[id]) }));
      assert.ok(durata < 1300, `${id} dura ${durata} ms`);
      assert.deepEqual(colpiti.map(b => b.id), (ferma ? fila.slice(0, -1) : fila).map(b => b.id), `${id}: chi para lo ferma, gli altri li passa tutti`);
      assert.ok(chi.x > s.S.regia.vista.x && chi.x < s.S.regia.vista.destra, id);
      for (const suono of suoni) assert.ok(RUMORI[suono], suono);
    }
  }
});
test('chi cambia faccia con le barre di vita ha un secondo disegno grande come il primo', () => {
  const inScena = new Function('ASPETTO', 'aspettoDi', leggi('mattoni.js').split('\n').find(r => r.startsWith('const inScena')) + '\n; return inScena;')(ASPETTO, tipo => ASPETTO.unita[tipo]);
  assert.deepEqual([1, 2, 3, 4].map(barra => inScena({ tipo: 'custode', barra })), ['custode', 'custodePietra', 'custode', 'custodePietra']);
  assert.equal(inScena({ tipo: 'verricello', barra: 2 }), 'verricello');
  assert.deepEqual([inScena({ tipo: 'giardiniera', barra: 1 }), inScena({ tipo: 'giardiniera', barra: 1, faseDue: true })], ['giardiniera', 'giardinieraInverno']);
  for (const u of Object.values(ASPETTO.unita)) if (u.pietra) for (const k of ['largo', 'alto', 'piedi', 'fianco']) assert.deepEqual(ASPETTO.unita[u.pietra][k], u[k], k);
});
test('una ulti senza una scena sua usa quella comune, con ogni luce', async () => {
  for (const luce of [...Object.keys(ASPETTO.regia.venti), 'altra']) for (const scossa of [0, 6]) {
    const s = stanza(), t = { ...tavola('frana', s), m: { luce, scossa } };
    s.S.regia.apri(ULTI.comune.fondale(t.G, t));
    await s.gioca(ULTI.comune.scena(t));
  }
});
test('chi esce a metà non si porta dietro niente', async () => {
  for (const id of Object.keys(DATI.ulti)) {
    const s = stanza(), t = tavola(id, s), G = s.S.regia;
    let finita = false;
    G.apri((ULTI[id] || ULTI.comune).fondale(G, t));
    (ULTI[id] || ULTI.comune).scena(t).then(() => { finita = true; });
    await s.gioca(s.S.pausa(400));
    G.togli();
    await s.gioca(s.S.pausa(4000));
    assert.ok(!finita && !G.pezzi.size && !G.copie.size && !G.cinema && !G.sfondo, id);
  }
});
test('con meno movimento niente lampi e niente sagome', async () => {
  const s = stanza({ fermi: true }), G = s.S.regia;
  G.negativo(0xffffff, 0);
  G.sagoma(s.eroi.lui, [0xffffff]);
  assert.equal(G.pezzi.size + G.copie.size, 0);
});
