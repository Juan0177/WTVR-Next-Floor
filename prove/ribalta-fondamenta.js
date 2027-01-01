// Le Fondamenta: chi regge il soffitto, la Cariatide, e ciò che se ne vede. node --test prove/ribalta-fondamenta.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata } = require('./schermata'), premio = require('./premio'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const D = R.dati, LINGUE = Object.keys(TESTI), ZONA = 'fondamenta', CAPI = ['puntellatore', 'cariatide'], GILDA = ['vera', 'marina', 'selva', 'tullio', 'nerina'], niente = () => {};
const M = lingua => TESTI[lingua].grafica, regola = tipo => DATI.nemici[tipo].regola, cento = x => Math.round(x * 100), PULITO = /[{}—–]|undefined|null|NaN|grafica\./;

// Con tutta la gilda cresciuta, davanti al guardiano o al boss. Si salgono i piani con i nemici a un soffio
const pronti = {};
function davanti(tipo, seme = 7) {
  const chiave = tipo + seme;
  if (!pronti[chiave]) {
    const p = R.nuoviProgressi(), piano = DATI.regioni[ZONA].piani.findIndex(x => x.gruppi?.[0].nemici.includes(tipo)) + 1;
    for (const id of Object.keys(DATI.regioni)) { if (id === ZONA) break; p.completate[id] = 1; }
    R.arrivaARibalta(p); R.raggiungono(p);
    require('./carica').gildaCresciuta(R, p, GILDA);
    const s = R.iniziaGilda(p, seme, ZONA, GILDA);
    for (let giri = 0; s.piano < piano || !['avanza', 'azione'].includes(s.fase); giri++) {
      assert.ok(giri < 3000 && s.fase !== 'sconfitta', 'non si arriva');
      if (s.piano < piano) for (const n of s.nemici) if (n.pv > 1) { n.pv = 1; n.barra = DATI.nemici[n.tipo].barre || 1; }
      for (const e of s.eroi) e.pv = e.pvMax;
      if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
      else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else premio(R, s, s.offerta[0]);
    }
    pronti[chiave] = JSON.stringify([p, s]);
  }
  const [progressi, s] = JSON.parse(pronti[chiave]), capo = s.nemici.find(n => n.tipo === tipo);
  s.buff = Array.isArray(s.buff) ? [] : s.buff;
  for (const e of s.eroi) Object.assign(e, { pv: e.pvMax, scudo: 0 });
  Object.assign(capo, { pv: capo.pvMax, attesa: 5000, regge: 0, errori: 0, traccia: null, fuoco: 0 });
  for (const n of s.nemici) if (n !== capo) Object.assign(n, { attesa: 6000, traccia: null, fuoco: 0 });
  return { s, capo, altro: s.nemici.find(n => n !== capo && n.pv > 0), progressi };
}
const tocca = (s, id) => Object.assign(s, { fase: 'azione', attore: id, punti: 5 });
const regge = capo => Object.assign(capo, { regge: 1, sporco: false, turni: 1 });   // turni: la prima mossa, sorregge, l'ha già fatta
const base = id => DATI.personaggi[id]?.skill[0] ?? D.personaggi[id].skill[0];
const di = (ev, tipo) => ev.filter(e => e.tipo === tipo);
const sassiSu = ev => { const i = ev.findIndex(e => e.tipo === 'sassi'); return ev.slice(i + 1).filter(e => e.tipo === 'danno' && e.schegge); };
// Tocca a lui: gli altri aspettano
function turnoDi(s, n) { for (const u of [...s.eroi, ...s.nemici]) if (u !== n) u.attesa = Math.max(u.attesa, 3000); n.attesa = 0; s.fase = 'avanza'; s.attore = null; const ev = R.avanza(s); return ev; }

// --- Le regole ---
test('chi regge: toccarlo fa cadere i sassi una volta sola, su tutti, quanto era previsto', () => {
  for (const tipo of CAPI) for (const chi of GILDA) {
    const { s, capo } = davanti(tipo); regge(capo); tocca(s, chi);
    const prima = s.eroi.map(e => e.pv), previsti = R.erroriPrevisti(s, base(chi), [capo]), ev = R.esegui(s, base(chi), capo.id);
    assert.deepEqual(previsti, [{ id: capo.id, regola: 'regge', costa: cento(regola(tipo).errore.da) }]);
    assert.equal(di(ev, 'sassi').length, 1, `${tipo} ${chi}`);
    assert.deepEqual(di(ev, 'sassi')[0].bersagli, s.eroi.map(e => e.id));
    const caduti = sassiSu(ev);
    assert.deepEqual(caduti.map(e => e.valore + (e.assorbito || 0)), s.eroi.map(e => Math.round(e.pvMax * regola(tipo).errore.da)), `${tipo} ${chi}`);
    assert.ok(s.eroi.every((e, i) => e.pv < prima[i] || e.scudo > 0 || e.pv === e.pvMax), 'li prendono tutti');
    assert.equal(capo.errori, 1); assert.ok(capo.regge && capo.sporco, 'continua a reggere, e il premio non c\'è più');
  }
});
test('i sassi da soli non fanno cadere nessuno a terra', () => {
  for (const tipo of CAPI) {
    const { s, capo } = davanti(tipo); regge(capo); capo.errori = 9; tocca(s, 'tullio');
    for (const e of s.eroi) Object.assign(e, { pv: 2, scudo: 0 });
    R.esegui(s, base('tullio'), capo.id);
    assert.ok(s.eroi.every(e => e.pv >= 1), tipo);
    assert.notEqual(s.fase, 'sconfitta');
  }
});
test('ogni errore costa di più, fino al tetto', () => {
  for (const tipo of ['puntello', ...CAPI]) {
    const { da, passo, tetto } = regola(tipo).errore, { s, capo } = davanti(tipo === 'puntello' ? 'puntellatore' : tipo), costi = [];
    if (tipo === 'puntello') Object.assign(capo, { tipo, barra: 1 });
    for (let i = 0; i < 6; i++) {
      regge(capo); capo.pv = capo.pvMax; tocca(s, 'vera'); for (const e of s.eroi) Object.assign(e, { pv: e.pvMax, scudo: 0 });
      const [{ costa }] = R.erroriPrevisti(s, base('vera'), [capo]), e = s.eroi[0], caduto = sassiSu(R.esegui(s, base('vera'), capo.id)).find(x => x.id === e.id);
      assert.equal(caduto.valore + (caduto.assorbito || 0), Math.round(e.pvMax * costa / 100));
      costi.push(costa);
    }
    assert.deepEqual(costi, Array.from({ length: 6 }, (_, i) => cento(Math.min(tetto, da + passo * i))), tipo);
    assert.ok(costi[0] < 100 / 3, 'il primo errore non uccide');
  }
});
test('mentre regge passa solo metà del colpo, e mai niente', () => {
  for (const tipo of CAPI) {
    const { s, capo } = davanti(tipo); tocca(s, 'tullio');
    const intero = R.dannoPrevisto(s, base('tullio'), capo); regge(capo);
    const meta = R.dannoPrevisto(s, base('tullio'), capo);
    assert.ok(meta > 0 && Math.abs(meta / intero - regola(tipo).sotto) < 0.02, `${tipo}: ${meta} di ${intero}`);
    assert.equal(R.regolaAttiva(s, capo).passa, cento(regola(tipo).sotto));
  }
});
test('lasciarla stare: posa il soffitto, perde un pezzo di barra, resta esposta e gli errori si azzerano', () => {
  for (const tipo of CAPI) {
    const { s, capo } = davanti(tipo); regge(capo); capo.errori = 2;
    const pv = capo.pv, ev = turnoDi(s, capo);
    assert.deepEqual(di(ev, 'posaSoffitto').map(e => e.pulita), [true]);
    assert.equal(di(ev, 'premioRegola').filter(e => e.regola === 'regge').length, 1);
    assert.equal(pv - capo.pv, Math.round(capo.pvMax * regola(tipo).premio.parte), tipo);
    assert.ok(capo.esposto > 0 && !capo.regge); assert.equal(capo.errori, 0);
  }
});
test('toccata: posa lo stesso, ma senza premio, e gli errori restano', () => {
  for (const tipo of CAPI) {
    const { s, capo } = davanti(tipo); regge(capo); tocca(s, 'vera'); R.esegui(s, base('vera'), capo.id); Object.assign(capo, { fuoco: 0, traccia: null });
    const ev = turnoDi(s, capo);
    assert.deepEqual(di(ev, 'posaSoffitto').map(e => e.pulita), [false]);
    assert.equal(di(ev, 'premioRegola').length, 0); assert.equal(capo.errori, 1); assert.ok(!capo.esposto);
  }
});
test('i danni nel tempo e le reazioni partite da un colpo su un altro non contano', () => {
  let schizzi = 0;
  for (const tipo of CAPI) {
    for (const traccia of ['fuoco', 'acqua', 'fulmine', 'natura']) for (const chi of GILDA) {
      const { s, capo, altro } = davanti(tipo), pv = regge(capo).pv; altro.traccia = traccia; altro.pv = altro.pvMax = 1e6; tocca(s, chi);
      const ev = R.esegui(s, base(chi), altro.id);
      assert.equal(di(ev, 'sassi').length, 0, `${chi} su ${traccia}`); assert.ok(!capo.sporco);
      if (capo.pv < pv) schizzi++;
    }
    const b = davanti(tipo); regge(b.capo); Object.assign(b.capo, { fuoco: 3, danniFuoco: 50 });
    const dopo = turnoDi(b.s, b.capo);
    assert.ok(b.capo.fuoco < 3, 'brucia');
    assert.equal(di(dopo, 'sassi').length, 0); assert.deepEqual(di(dopo, 'posaSoffitto').map(e => e.pulita), [true]);
  }
  assert.ok(schizzi > 0, 'almeno una reazione le arriva addosso davvero');
});
test('la catena che salta su di lei invece la tocca, e si sa prima', () => {
  for (const tipo of CAPI) {
    const { s, capo, altro } = davanti(tipo); regge(capo).traccia = 'acqua'; tocca(s, 'tullio');
    assert.equal(R.erroriPrevisti(s, 'catena', R.colpitiCon(s, 'catena', altro)).filter(x => x.regola === 'regge').length, 1);
    assert.equal(di(R.esegui(s, 'catena', altro.id), 'sassi').length, 1);
  }
});
test('le mosse che colpiscono tutti la toccano', () => {
  const { s, capo } = davanti('cariatide'); regge(capo);
  const quale = GILDA.flatMap(id => D.personaggi[id].skill.map(k => [id, k])).find(([, k]) => D.skill[k].molt && R.colpisceTutti(s, k));
  if (!quale) return;
  tocca(s, quale[0]);
  assert.equal(R.erroriPrevisti(s, quale[1], R.vivi(s.nemici)).filter(x => x.regola === 'regge').length, 1);
  assert.equal(di(R.esegui(s, quale[1], R.bersagliValidi(s, quale[1])[0].id), 'sassi').length, 1);
});
test('quando resta sola arriva una maceria, e caduta lei le macerie si sgretolano', () => {
  for (const tipo of CAPI) {
    const { s, capo, altro } = davanti(tipo); regge(capo);
    for (const n of s.nemici) if (n !== capo) n.pv = n === altro ? 1 : 0;
    tocca(s, 'tullio');
    const ev = R.esegui(s, base('tullio'), altro.id), nuovi = di(ev, 'evocato');
    assert.deepEqual(nuovi.map(e => [e.unita.tipo, e.assunto]), [[regola(tipo).aiuto, true]], tipo);
    assert.equal(di(ev, 'sassi').length, 0);
    Object.assign(capo, { barra: DATI.nemici[tipo].barre, pv: 1, regge: 0 }); tocca(s, 'vera');
    const fine = R.esegui(s, base('vera'), capo.id);
    assert.ok(di(fine, 'morte').some(e => e.licenziato)); assert.ok(s.nemici.every(n => n.pv <= 0)); assert.ok(!R.vivi(s.nemici).length);
  }
});
test('con una barra che finisce smette di reggere, senza sassi', () => {
  for (const tipo of CAPI) {
    const { s, capo } = davanti(tipo); regge(capo); capo.pv = 1; tocca(s, 'tullio');
    assert.deepEqual(R.erroriPrevisti(s, base('tullio'), [capo]), []);
    const ev = R.esegui(s, base('tullio'), capo.id);
    assert.equal(di(ev, 'sassi').length, 0); assert.equal(capo.barra, 2); assert.ok(!capo.regge && !capo.errori);
  }
});
test('il puntello da solo non regge: resterebbe l\'unico da colpire', () => {
  const { s, capo, altro } = davanti('puntellatore');
  Object.assign(capo, { tipo: 'puntello', barra: 1, turni: 0, regge: 0 }); s.nemici = [capo, altro];
  assert.equal(R.previsioni(s)[capo.id].tipo, 'regge');
  altro.pv = 0;
  assert.equal(R.previsioni(s)[capo.id].tipo, 'colpo');
  assert.ok(!regola('puntello').aiuto);
});

// --- Le parole e i disegni ---
const forma = v => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])])) : typeof v), frasi = v => (typeof v === 'string' ? [v] : Object.values(v).flatMap(frasi));
test('le stesse voci in inglese e in italiano, senza trattini lunghi', () => {
  for (const quale of [t => t.fondamenta, t => t.regole.regge, t => t.glossario.regge, t => t.legenda.nemici.regge, t => t.introduzioni.fondamenta, t => t.consigli.voci.regge]) {
    const senza = v => (v.parole ? { ...v, parole: '' } : v);   // quante parole si riconoscono cambia con la lingua
    assert.deepEqual(forma(senza(quale(M('it')))), forma(senza(quale(M('en')))));
    for (const l of LINGUE) for (const f of frasi(quale(M(l)))) { assert.ok(f.trim()); assert.doesNotMatch(f, /[—–]/); }
  }
});
test('tutti i nemici hanno un foglio, chi regge ha la sua posa, e dal colore dei sassi non si passa a mezze tinte', () => {
  const tipi = new Set(DATI.regioni[ZONA].piani.flatMap(p => (p.gruppi || []).flatMap(g => g.nemici)).concat('maceria'));
  for (const id of tipi) {
    const a = ASPETTO.unita[id];
    assert.ok(a && fs.existsSync(path.join(__dirname, '../grafica', a.foglio)), id); assert.match(a.foglio, /ribalta/);
    assert.equal(!!a.animazioni.regge, DATI.nemici[id].regola?.id === 'regge', `${id}: la posa di chi regge`);
  }
  for (const s of ASPETTO.sfondo) for (const f of [ZONA, ZONA + 'Fondo']) assert.ok(fs.existsSync(path.join(__dirname, '../grafica', s.fogli[f])));
  assert.doesNotMatch(leggi('fondamenta.js'), /setAlpha|Gradient|fillStyle\([^)]*, 0?\.\d/);
});
test('gli ingressi: una frase per voce, la regola la dice il capo e sta nel riquadro', () => {
  const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((k, c) => k + (avanza.get(c.charCodeAt(0)) || 0), 0);
  const { Mattoni } = new Function('Phaser', 'ASPETTO', leggi('mattoni.js') + '; return { Mattoni };')({}, ASPETTO), fuori = [];
  for (const l of LINGUE) for (const tipo of CAPI) {
    const { voci, sagoma } = ASPETTO.ingressiFondamenta[tipo], detto = M(l).fondamenta.ingressi[tipo];
    assert.equal(detto.length, voci.length); assert.ok(ASPETTO.unita[tipo].animazioni[sagoma.mossa] && sagoma.prima < voci.length);
    const suo = detto.filter((_, i) => voci[i] === 'capo').join(' ');
    assert.match(suo, l === 'it' ? /tocca/ : /[Tt]ouch/); assert.match(suo, l === 'it' ? /viene giù|cade/ : /comes? down/);
    detto.forEach((f, i) => { for (const [largo, righe] of [[640, 3], [360, 4]]) if (Mattoni.prototype.aCapo.call({ larga }, f.replace(/\{lui\}/g, 'Bartolomeo'), Math.min(largo - 12, 520) - 28 - (voci[i] in { capo: 1, targa: 1 } ? 0 : 62)).length > righe) fuori.push(`${l} ${tipo} ${i} a ${largo}`); });
  }
  assert.deepEqual(fuori, []);
});

// --- Lo scontro, senza schermo ---
// Le aggiunte di fondamenta.js sulla Partita vera
new Function('Attore', 'Partita', 'ASPETTO', 'D', 'R', 'mossaDi', 'Effetti', 'caso', 'tra', 'EVENTI', leggi('fondamenta.js'))(class { anima() {} }, Partita, ASPETTO, D, R, id => D.skill[id] || D.ulti[id], { fai: niente }, a => a, (a, b, k) => a + (b - a) * k, {});
function scena(tipo, chi, { lingua = 'it', l = 640, a = 360, errori = 0 } = {}) {
  const { s, capo, altro, progressi } = davanti(tipo), S = schermata(lingua, l, a, niente), p = S.partita;
  regge(capo).errori = errori; tocca(s, chi);
  Object.assign(p, { progressi, stato: s, occupato: false, scelta: null, anteprima: null, vista: new Map([...s.eroi, ...s.nemici].map(u => [u.id, { ...u }])), attore: () => null });
  return { S, p, s, capo, altro };
}
test('prima di toccarla si vede quanto costa, su ognuno e nel messaggio; sugli altri no', () => {
  for (const lingua of LINGUE) for (const [l, a] of [[640, 360], [412, 915], [360, 640]]) for (const tipo of CAPI) for (const errori of [0, 5]) {
    const { S, p, s, capo, altro } = scena(tipo, 'tullio', { lingua, l, a, errori }), k = base('tullio'), dove = `${lingua} ${l} ${tipo}`;
    Object.assign(p, { scelta: k, mirato: capo.id });
    p.indicato = () => capo.id;
    const costa = cento(Math.min(regola(tipo).errore.tetto, regola(tipo).errore.da + regola(tipo).errore.passo * errori)), x = p.sassiPrevisti(k);
    assert.equal(x.costa, costa, dove);
    for (const e of s.eroi) { assert.equal(x.danni.get(e.id), Math.min(Math.round(e.pvMax * costa / 100), e.pv - 1)); assert.ok(p.aiuti().get(e.id).male); assert.match(p.aiuti().get(e.id).testo, lingua === 'it' ? /sassi/ : /rocks/); }
    const detto = p.invito(k)(), M2 = p.stanza.formato.messaggio;
    assert.ok(detto.includes(costa + '%'), detto); assert.doesNotMatch(detto, PULITO);
    assert.ok(S.corpo.aCapo(detto, M2.largo).length <= M2.righe, `${dove}: ${detto}`);
    p.indicato = () => altro.id;
    assert.equal(p.sassiPrevisti(k), null, 'un altro si può colpire'); assert.ok(!p.invito(k)().includes(lingua === 'it' ? 'sassi' : 'rocks'));
    capo.traccia = 'acqua'; p.scelta = 'catena';   // la catena salta su chi ha una traccia: si sa anche scegliendo un altro
    const salta = p.invito('catena')();
    assert.ok(p.sassiPrevisti('catena') && salta.startsWith(p.tFondamenta('avvisoTutti', { chi: p.nome(capo.id), costa }))); assert.ok(S.corpo.aCapo(salta, M2.largo).length <= M2.righe, `${dove}: ${salta}`);
  }
});
test('le macerie parlano solo dove c\'è chi regge', () => {
  const { p } = scena('cariatide', 'vera'); let detto = null;
  Object.assign(p, { dico(f) { detto = f(); } }); p.stanza.scossa = niente;
  assert.equal(p.arrivaMaceria(), true); assert.equal(detto, M('it').fondamenta.maceria); assert.equal(p.cadeMaceria(), true);
  p.vista = new Map(); assert.equal(p.arrivaMaceria(), false); assert.equal(p.cadeMaceria(), false);
});
test('il guardiano e il boss si presentano una volta sola, prima del loro piano', async () => {
  for (const tipo of CAPI) {
    const { p, s } = scena(tipo, 'vera'), fatto = []; p.scene = [];
    Object.assign(p, { async scenaIn(...x) { fatto.push(x); return true; }, piano() { fatto.push('piano'); } });
    assert.equal(p.daPresentareSotto(), tipo);
    await p.presentaSotto(tipo);
    assert.equal(fatto[0][0], ZONA); assert.equal(fatto[0][2].chiave, 'grafica.fondamenta.ingressi.' + tipo); assert.equal(fatto[1], 'piano');
    assert.ok(ASPETTO.borgo.segnate.includes(p.scene[0]), 'il salvataggio la ricorda'); assert.equal(p.daPresentareSotto(), null);
    p.scene = []; s.tomba = tipo; assert.equal(p.daPresentareSotto(), null, 'la sua ombra non si presenta');
  }
});
