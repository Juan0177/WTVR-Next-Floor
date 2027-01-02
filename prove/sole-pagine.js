// Le ulti di John e Jane da soli, viste da chi gioca: scheda, squadra, Stampede, negozio e scontro. Le regole sono in sole.js: node --test prove/sole-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, TESTI, R, Partita, schermata, dentro } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const D = R.dati, LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 915], [541, 981]], DUE = ['lui', 'lei'], altro = id => DUE.find(x => x !== id), niente = () => {};
const SOLE = Object.fromEntries(DUE.map(id => [id, R.ultiSole(id)])), TUTTE = DUE.flatMap(id => SOLE[id]), chiaro = t => t.replace(/\s+/g, ' ').trim();
const LARGHI = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'WWWWWWWWWW']));
// Tutto finito. vinta: anche la prima Stampede, che apre queste ulti
function tutto(p, vinta = true) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  for (const id of Object.keys(D.gear)) if (id in p.gear) p.gear[id] = D.gear[id].livelli.length;
  Object.assign(p, { oro: 1e7, quest: 3, nodi: Object.keys(D.nodi), ultiComprate: [...R.ultiInVendita], reclute: Object.keys(D.personaggi).filter(id => !DUE.includes(id) && !R.dellaGilda(id)) });
  require('./carica').sede(R, p);
  p.ingaggi = [...R.capitoli];
  for (const id of Object.keys(R.dati.gilda.personaggi)) R.arruola(p, id);
  p.stampede.vinte = vinta ? 1 : 0;
}
// John nella prima squadra e Jane nella seconda
const dividi = p => { const tolti = [...DUE, 'chierica', 'prefica', 'pietra'], resto = R.perStampede(p).filter(id => !tolti.includes(id)); p.stampede.squadre = [['lui', 'chierica', 'pietra', resto[0]], ['lei', 'prefica', ...resto.slice(1, 3)]]; assert.deepEqual(R.squadreProposte(p), p.stampede.squadre); };
function pagina(luogo, { lingua = 'it', formato: [l, a] = [640, 360], vinta = true, nomi, divisi = true, altre = {} } = {}) {
  const S = schermata(lingua, l, a, s => { if (s[s.luogo]) s[s.luogo](s.corpo, s.partita); }, nomi), p = S.partita;
  tutto(p.progressi, vinta);
  if (divisi) dividi(p.progressi);
  p.squadra.scelta = true;
  Object.assign(p, { schermate: S, scoperte: Object.keys(D.regioni), borgo: { arriva: niente } });
  Object.assign(S, { luogo, regioneScelta: 'giardino', quadro: { mostra: () => [] }, daScambiare: null, vai(dove) { S.luogo = dove; S.rifai(); } }, altre);
  S.rifai();
  return S;
}
const letto = S => chiaro([...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ')), legge = (S, t, si = true) => assert.equal(letto(S).includes(chiaro(t)), si, `${si ? 'manca' : 'non ci va'}: "${t}"\n${letto(S)}`);
const premi = (S, t) => { const b = S.cornice.pulsanti.find(b => b.t === t); assert.ok(b && !b.spento, `manca "${t}"`); S.cornice.tocchi.find(q => q.bottone && q.x === b.x && q.y === b.y).azione(); };
const casella = (S, u) => S.corpo.tocchi.find(t => t.elenco?.[1] === u);
// Niente esce, niente si copre, e ogni testo è arrivato intero
function inOrdine(S, caso) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato, copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
  for (const q of [...f.scritte, ...f.schede]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" esce dall'elenco`);
  for (const q of [...c.scritte, ...c.schede, ...c.pulsanti]) assert.ok(q.x >= 0 && q.x + q.l <= largo && q.y + q.a <= alto, `${caso}: "${q.t ?? 'un riquadro'}" esce dallo schermo`);
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}?|grafica\./, caso); for (const k of l.slice(i + 1)) if (q.t && k.t) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
  for (const b of c.pulsanti) for (const q of c.scritte) if (copre(b, q)) assert.ok(dentro(q, b), `${caso}: "${q.t}" finisce sul pulsante`);
}
const numeri = (S, id, u) => { const { partita: p } = S, pr = structuredClone(p.progressi); assert.ok(R.scegliPropria(pr, id, u)); const s = R.runSola(pr, id); return p.descrivi(s, 'ulti', u, R.valoriUlti(s, u)); };

// --- La scheda -----------------------------------------------------------------
test('scheda: finché la prima Stampede non è vinta non se ne sa niente', () => {
  for (const lingua of LINGUE) for (const id of DUE) {
    const S = pagina('eroi', { lingua, vinta: false, altre: { ramo: id, parte: 'ulti' } }), T = TESTI[lingua];
    assert.ok(!S.elencoUlti.some(u => D.ulti[u].sola));
    for (const t of [T.grafica.scheda.soleSezione[id], ...TUTTE.map(u => T.ulti[u].nome)]) legge(S, t, false);
    legge(S, T.grafica.scheda.ultiSezione);
  }
});
test('scheda: tre a testa in una sezione loro, con i numeri di quando è solo, in ogni misura e con i nomi più larghi', () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const nomi of [undefined, LARGHI]) for (const id of DUE) {
    const S = pagina('eroi', { lingua, formato, nomi, altre: { ramo: id, parte: 'ulti' } }), { partita: p } = S;
    for (const t of [S.s('soleSezione.' + id), S.s('conAltroSezione', { altro: p.nomeEroe(altro(id)) })]) legge(S, t);
    assert.deepEqual(S.elencoUlti.filter(u => D.ulti[u].sola), SOLE[id]);
    for (const u of SOLE[id]) {
      const caso = `${lingua} ${formato.join('x')} ${u}`;
      S.ultiVista = u; S.rifai(); inOrdine(S, caso);
      assert.ok(S.corpo.scritte.some(q => q.t === p.nomeMossa(u)), `${caso}: il nome è tagliato`);
      legge(S, numeri(S, id, u)); legge(S, S.s('sola', { altro: p.nomeEroe(altro(id)), energia: D.ulti[u].energia }));
    }
  }
});
test('scheda: si sceglie a parte, senza cambiare quella insieme, e viceversa', () => {
  const S = pagina('eroi', { altre: { ramo: 'lui', parte: 'ulti' } }), { partita: p } = S, pr = p.progressi, insieme = pr.ulti;
  S.ultiVista = SOLE.lui[1]; S.rifai();
  assert.equal(R.solaDi(pr, 'lui'), SOLE.lui[0]);
  premi(S, S.s('scegliQuesta'));
  assert.deepEqual([R.solaDi(pr, 'lui'), pr.ulti, p.salvati, S.prendiUlti], [SOLE.lui[1], insieme, 1, null]);
  S.ultiVista = 'tempesta'; S.rifai(); premi(S, S.s('scegliQuesta'));
  assert.deepEqual([R.solaDi(pr, 'lui'), R.solaDi(pr, 'lei'), pr.ulti], [SOLE.lui[1], SOLE.lei[0], 'tempesta']);
  assert.equal(S.corpo.scritte.filter(q => q.t === S.s('ultiSua')).length, 2, 'una scelta per ognuna delle due sezioni');
});
test('gear: chi rinforza una di queste lo dice, e da spento dice perché', () => {
  for (const lingua of LINGUE) {
    const S = pagina('eroi', { lingua, altre: { ramo: 'lui', parte: 'ulti' } }), { partita: p } = S, pr = p.progressi, nomi = { chi: p.nomeEroe('lui'), altro: p.nomeEroe('lei') };
    for (const g of Object.keys(D.gear).filter(g => D.ulti[D.gear[g].ulti]?.sola)) {
      const { per, ulti } = D.gear[g], suoi = { chi: p.nomeEroe(per), altro: p.nomeEroe(altro(per)) };
      assert.ok(R.scegliPropria(pr, per, ulti)); assert.equal(S.ultiNonPortata(g), S.s('gearSola', suoi));
      const altra = SOLE[per].find(u => u !== ulti); R.scegliPropria(pr, per, altra); assert.equal(S.ultiNonPortata(g), S.s('gearAltraSola', { ...suoi, ulti: p.nomeMossa(altra) }));
      Object.assign(S, { ramo: per, ultiVista: ulti }); S.rifai(); legge(S, S.s('rinforzata', { pezzi: p.t('gear.' + g) }));
    }
    assert.ok(R.equipaggia(pr, 'lamaPostoVuoto')); R.scegliPropria(pr, 'lui', 'fiancoVuoto');
    Object.assign(S, { ramo: 'lui', parte: 'gear', slotAperto: 'arma' }); S.rifai(); legge(S, S.s('gearSola', nomi)); inOrdine(S, lingua);
  }
});

// --- La squadra -----------------------------------------------------------------
test('squadra: chi è senza l\'altro ha una riga con le sue tre, e insieme resta tutto com\'era', () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const nomi of [undefined, LARGHI]) {
    const S = pagina('squadraStampede', { lingua, formato, nomi, altre: { parte: 'ulti' } }), { partita: p } = S, viste = () => S.corpo.tocchi.filter(t => t.elenco).map(t => t.elenco[1]).filter(u => !D.ulti[u].di || D.ulti[u].sola);
    assert.deepEqual(viste(), TUTTE, 'non c\'è quella insieme');
    legge(S, S.sq('divisiSole'));
    for (const u of TUTTE) { S.ultiVista = u; S.rifai(); inOrdine(S, `${lingua} ${formato.join('x')} ${u}`); legge(S, numeri(S, D.ulti[u].di, u)); }
    casella(S, SOLE.lei[2]).azione(); premi(S, S.s('scegliQuesta'));
    assert.deepEqual([R.solaDi(p.progressi, 'lei'), R.solaDi(p.progressi, 'lui')], [SOLE.lei[2], SOLE.lui[0]]);
    p.progressi.stampede.squadre = null; S.rifai();
    assert.deepEqual(viste(), S.ultiAScelta('lui', p.progressi).aperte.filter(u => !D.ulti[u].di), 'nella stessa squadra solo quelle insieme'); legge(S, S.sq('divisiSole'), false);
  }
});
test('squadra: prima di vincere la Stampede chi è diviso non ha una riga, e il motivo è quello di sempre', () => {
  for (const luogo of ['squadraStampede', 'stampede']) {
    const S = pagina(luogo, { vinta: false, altre: { parte: 'ulti' } });
    legge(S, S.st('divisi')); legge(S, S.sq('divisiSole'), false);
    for (const u of TUTTE) legge(S, S.partita.nomeMossa(u), false);
    const poi = pagina(luogo, { altre: { parte: 'ulti' } }); legge(poi, poi.sq('divisiSole'));
  }
});
test('nella squadra della storia, con tutti e due, non compaiono', () => {
  const S = pagina('squadraTorre', { divisi: false, altre: { parte: 'ulti' } });
  assert.ok(!S.corpo.tocchi.some(t => D.ulti[t.elenco?.[1]]?.sola));
});

// --- Lo scontro -----------------------------------------------------------------
const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((n, l) => n + (avanza.get(l.charCodeAt(0)) || 0), 0);
const { Pannello, Legenda, Stati, Glossario, Qte, VOCI_CONSIGLI } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'mossaDi', 'Controller', 'document', 'aspettoDi', 'Effetti', 'Phaser', 'Partita', 'Guida',
  ['mattoni.js', 'stati.js', 'glossario.js', 'qte.js', 'legenda.js'].map(leggi).join('\n') + require('./pannello') + leggi('consigli.js') + '; return { Pannello, Legenda, Stati, Glossario, Qte, VOCI_CONSIGLI };')(
  ASPETTO, D, D, R, TESTI, id => D.skill[id] || D.ulti[id], { modo: null }, { fullscreenEnabled: true }, id => ASPETTO.unita[id], { fai: niente, tocco: f => f() }, { TintModes: { FILL: 1 } }, class {}, class {});
const MISURE = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [360, 653], [412, 915], [1080, 1080]];
// Uno scontro vero con uno solo dei due, senza stanza: si segna che cosa partirebbe e che cosa si legge
function scontro(ulti, { lingua = 'it', l = 640, a = 360, compagni = ['chierica', 'pietra'], vinta = true, nomi = {} } = {}) {
  const pr = R.nuoviProgressi(), di = D.ulti[ulti].di, fatte = [], scritte = [];
  tutto(pr, vinta); R.scegliPropria(pr, di, ulti); pr.ulti = 'promessa';
  const stato = R.nuovaRun(7, pr, false, 'arena', 0, null, [di, ...compagni]);
  Object.assign(stato, { fase: 'azione', attore: 'chierica', punti: 3 });
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: pr, stato, occupato: false, auto: false, scelta: null, anteprima: null, ultiChiesta: null, turni: [], nascosti: [], energia: 0, punti: 3, favore: 0, intesa: 0, previsioni: R.previsioni(stato), inPericolo: new Set(),
    vista: new Map([...stato.eroi, ...stato.nemici].map(u => [u.id, { ...u }])), attore: () => null, incassa: ev => ev, riproduci(ev) { if (ev) fatte.push(...ev); }, ciclo: niente, detto: () => '' });
  p.squadra = p.squadraNuova(); Object.assign(p.squadra.nomi, nomi);
  const o = new Proxy({}, { get: (_, k, io) => () => io }), P = Object.assign(Object.create(Pannello.prototype), { larga, scheda: niente, barra: niente, ritratto: () => o, icona: () => o, colore: niente, fondo: o, sottolinea: niente, testo(x, y, t) { if (t) scritte.push({ x, y, l: larga(t), t }); },
    partita: p, scena: { formato: ASPETTO.formati[a > l ? 'verticale' : 'orizzontale'].disponi(l, a) }, scritte, targhe: new Map(), parole: [], pulsa: true });
  P.legenda = Object.assign(Object.create(Legenda.prototype), { pannello: P, pagina: 0, pagine: [], larga });
  p.pannello = { disegna: niente };
  const io = stato.eroi.find(e => e.id === di), carica = () => { io.energia = io.energiaMassima; p.vista.set(di, { ...io }); };
  return { p, P, stato, io, di, fatte, carica };
}
test('scontro: la sua ulti sta nella sua scheda, senza la striscia insieme, in ogni misura e squadra', () => {
  for (const lingua of LINGUE) for (const [l, a] of MISURE) for (const compagni of [['chierica'], ['chierica', 'pietra', 'fuochista', 'assassino', 'gladiatrice']]) for (const u of TUTTE) {
    const { p, P, carica } = scontro(u, { lingua, l, a, compagni }), C = P.comandi(), caso = `${lingua} ${l}x${a} ${u} in ${compagni.length + 1}`;
    assert.equal(C.insieme, null); assert.equal(P.insieme(), false);
    assert.equal(P.listaUlti()[0].id, u); assert.deepEqual(P.listaUlti()[0].posto, C.striscia(0)); assert.ok(!P.listaUlti().some(v => v.id === p.ulti));
    for (const pronta of [false, true]) {
      if (pronta) carica();
      P.scritte.length = 0; P.disegnaSquadra();
      const [x, y, w, h] = C.striscia(0), sue = P.scritte.filter(q => q.x >= x && q.x < x + w && q.y >= y && q.y < y + h);
      assert.ok(sue.some(q => q.t === (pronta ? p.t('grafica.scontro.pronta') : '0%')), `${caso}: ${sue.map(q => q.t)}`);
      for (const q of sue) assert.ok(q.x + q.l <= x + w, `${caso}: "${q.t}" esce`);
    }
  }
});
test('scontro: si tocca come quella di un compagno, e parte', () => {
  for (const u of TUTTE) {
    const { p, stato, io, fatte, carica } = scontro(u);
    p.toccaPropria(u); assert.equal(p.scelta, null, 'scarica non si sceglie'); assert.ok(p.detto().includes(p.motivo('energia', u)));
    carica(); p.toccaPropria(u); assert.equal(p.scelta, u); assert.equal(Qte.attesa(p), u);
    if (p.conMira(u)) p.toccaNemico(stato.nemici[0].id); else p.toccaPropria(u);
    assert.ok(fatte.some(e => e.tipo === 'ulti' && e.ulti === u && e.id === io.id), u); assert.ok(io.energia < io.energiaMassima, 'e la sua energia si spende');
    assert.deepEqual(Object.assign(Object.create(Qte.prototype), { mossa: u }).chi(), [io.id], 'nel richiamo c\'è solo il suo volto');
  }
});
test('scontro: il foglio di chi è solo dice la sua ulti, e le ferite non caricano Promessa', () => {
  for (const u of TUTTE) {
    const { p, P, io, di } = scontro(u); io.pv = 1; p.vista.set(di, { ...io });
    const voci = P.legenda.vociDi(p.vista.get(di), 300).map(v => v.nome);
    assert.ok(voci.includes(p.nomeMossa(u) + ':'), `${voci}`); assert.ok(!voci.includes(p.nomeMossa('promessa') + ':'));
    assert.equal(p.spinta, 0);
  }
});
test('scontro: Guardia e Copertura si vedono solo con tutti e due', () => {
  for (const [u, passiva] of [['fiancoVuoto', 'guardia'], ['frecciaPerDue', 'copertura']]) for (const insieme of [false, true]) {
    const { p, di } = scontro(u, { compagni: insieme ? [altro(D.ulti[u].di)] : ['chierica'] }), e = p.vista.get(di); e[passiva] = 2;
    assert.equal(Stati.eroe(e, false, p.vista, 0).some(([id]) => id === passiva), insieme);
  }
});
test('scontro: prima della Stampede chi è solo non ha nessuna ulti', () => {
  const { p, P, di } = scontro('fiancoVuoto', { vinta: false });
  assert.ok(!P.listaUlti().some(v => v.di === di || v.id === p.ulti)); assert.equal(P.comandi().insieme, null);
});
test('glossario: "energia" e "ulti" parlano della sua, e nessuno sa di queste ulti prima del tempo', () => {
  for (const lingua of LINGUE) for (const u of TUTTE) {
    const { p, stato, di } = scontro(u, { lingua }), insieme = p.nomeMossa(p.ulti), { serve, base } = R.valoriEnergia(stato, u);
    for (const chi of [di, 'coppia', u]) for (const voce of ['energia', 'ulti']) {
      const { testo } = Glossario.spiega(`${voce}@${chi}`, p);
      assert.ok([p.nomeMossa(u), p.nomeEroe(di), String(serve), String(base)].every(x => testo.includes(x)), `${lingua} ${voce}@${chi}: ${testo}`); assert.ok(!testo.includes(insieme) && !testo.includes(p.nomeEroe(altro(di))), testo);
    }
    // Fuori dallo scontro: la sua nella scheda, quella insieme per tutto il resto
    p.stato = null;
    assert.ok(Glossario.spiega('energia@' + u, p).testo.includes(p.nomeMossa(u))); assert.ok(Glossario.spiega('energia@' + di, p).testo.includes(insieme));
    const { testo } = Glossario.spiega('ulti.' + u, p); assert.doesNotMatch(testo, /undefined|NaN|\{/);
    for (const voce of ['energia', 'ulti']) { const T = TESTI[lingua].grafica.glossario[voce].conSole; assert.ok(Glossario.spiega(voce, p).testo.endsWith(T)); p.progressi.stampede.vinte = 0; assert.ok(!Glossario.spiega(voce, p).testo.includes(T)); p.progressi.stampede.vinte = 1; }
    assert.ok(!Glossario.voci(lingua, true).some(([, id]) => id === 'ulti.' + u), 'i loro nomi non si sottolineano nei testi degli altri');
  }
});
test('legenda: lo scudo dice da chi viene, anche con il gear che lo aggiunge', () => {
  const fonti = (u, g) => { const { p, stato, di } = scontro(u); if (g) stato.eroi.find(e => e.id === di).perUlti = [g]; return Object.fromEntries(Stati.fontiScudo(stato))[di]; };
  assert.deepEqual(fonti('chiResta'), ['chiResta']); assert.deepEqual(fonti('chiResta', 'corazzaSuperstite'), ['chiResta']);
  assert.equal(fonti('fiatoSospeso'), undefined); assert.deepEqual(fonti('fiatoSospeso', 'mantelloApnea'), ['fiatoSospeso']);
  assert.equal(fonti('unaDopoLaltra', 'mantelloApnea'), undefined, 'un pezzo per un\'altra ulti non conta');
});
test('consigli: la prima volta da soli si dice che cosa c\'è al posto della ulti insieme', () => {
  for (const lingua of LINGUE) for (const u of TUTTE) {
    const { p, di } = scontro(u, { lingua }), v = VOCI_CONSIGLI.find(v => v.id === 'ultiSola'), e = v.c(p), testo = p.t('grafica.consigli.voci.ultiSola.testo', v.valori(e, p));
    assert.equal(e.id, di); assert.deepEqual(v.mostra(e, p), ['ulti:' + u, 'scheda:' + di]);
    for (const x of [p.nomeEroe(di), p.nomeEroe(altro(di)), p.nomeMossa(u)]) assert.ok(testo.includes(x), testo);
  }
});
test('le armi di Casa mostrano i pezzi delle ulti in solitaria solo quando quelle ulti ci sono', () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const eroe of DUE) for (const vinta of [false, true]) {
    const S = pagina('corredo', { lingua, formato, vinta, divisi: false, altre: { regioneScelta: 'casa', eroeCorredo: eroe } }), pezzi = Object.keys(D.gear).filter(g => D.gear[g].per === eroe && SOLE[eroe].includes(D.gear[g].ulti));
    assert.equal(pezzi.length, 3); assert.doesNotMatch(letto(S), /undefined|NaN|\{|\}/);
    for (const g of pezzi) legge(S, TESTI[lingua].gear[g], vinta);
    for (const q of S.corpo.scritte) assert.ok(q.x >= S.corpo.x && q.x + q.l <= S.corpo.x + S.corpo.largo, q.t);
  }
});
test('tra uno scontro e l\'altro ciò che si leggeva sotto al mouse si dimentica: la squadra dopo può non avere chi lo fa', () => {
  const nulla = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : nulla), apply: () => nulla }), p = { giro: 0, lettura: 'chiResta', anteprima: 'chiResta', scelta: 'chiResta', pannello: nulla, stanza: nulla };
  Partita.prototype.ferma.call(p);
  assert.deepEqual([p.lettura, p.anteprima, p.scelta], [null, null, null]);
});
