// Il negozio, e il gear per le ulti nella sala d'armi, che ha la stessa pagina: armi e armature in caselle uguali, i dettagli solo del pezzo scelto, tutto dentro al suo riquadro: node --test prove/negozio.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni);
const REFINE = D.crescitaGear.refine.prezzi.length;
// quante: regioni finite; livello(massimo): a che livello è ogni pezzo che si può avere; trovati: se i boss battuti hanno già lasciato i loro; refine: quanti ne ha ogni pezzo che c'è
function progressi(quante, livello, oro, trovati = true, refine = 0) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo || DATI.personaggi[id]?.comprabile);
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); p.stampede.vinte = 1; R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  // Il gear per le ulti in solitaria non si può avere prima che si aprano
  for (const [id, g] of Object.entries(D.gear)) if (id in p.gear && (R.soleAperte(p) || !D.ulti[g.ulti]?.sola) && (!g.unico || (trovati && p.completate[g.unico]))) p.gear[id] = Math.max(g.unico ? 1 : 0, livello(R.livelloMassimo(p, id)));
  if (refine) for (const id of Object.keys(p.gear)) if (p.gear[id]) p.refine[id] = refine;
  p.oro = oro;
  return p;
}
// luogo: 'negozio', o 'bottega' per la sezione del gear della sala d'armi
function apri(lingua, largo, alto, pr, ramo, pezzo, luogo = 'negozio') {
  const S = schermata(lingua, largo, alto, S => S[S.luogo === 'bottega' ? 'bottega' : 'negozio'](S.corpo, S.partita));
  Object.assign(S.partita.progressi, pr);
  Object.assign(S, { luogo, parte: luogo === 'bottega' ? 'gear' : null, ramo, pezzo });
  S.rifai();
  return S;
}
// I pezzi dei boss non ancora trovati, delle zone in cui si può già entrare
const ignoti = (pr, ramo) => R.regioniAperte(pr).flatMap(R.uniciDi).filter(id => D.gear[id].per === ramo && !pr.gear[id]);
const nome = (S, id) => S.partita.t('gear.' + id), CASI = [['inizio', 1, () => 0, 30], ['a metà', 5, m => m - 1, 200, true, 2], ['alla fine, senza oro', REGIONI.length, m => Math.max(0, m - 1), 0, true, REFINE - 1], ['tutto preso', REGIONI.length, m => m, 1e6, true, REFINE], ['nessun pezzo unico', REGIONI.length, m => m, 1e6, false], ['niente comprato', REGIONI.length, () => 0, 1e6]];

for (const [largo, alto] of [[640, 360], [851, 424], [1276, 636], [360, 640], [412, 747], [541, 981]]) for (const lingua of Object.keys(TESTI)) for (const [caso, ...come] of CASI) test(`${largo}x${alto} ${lingua}, ${caso}`, () => {
  const pr = progressi(...come), { alta } = ASPETTO.negozio.casella;
  const elenchi = { negozio: ramo => [...R.inNegozio(pr, ramo), ...ignoti(pr, ramo)], bottega: ramo => R.inBottega(pr, ramo) };
  for (const luogo of ['negozio', 'bottega']) for (const ramo of TUTTI.filter(id => R.disponibile(pr, id))) for (const pezzo of elenchi[luogo](ramo)) {
    const S = apri(lingua, largo, alto, structuredClone(pr), ramo, pezzo, luogo), { corpo: f, cornice: c, taglio } = S, chi = `${luogo} ${ramo} ${pezzo}`;
    assert.deepEqual([S.ramo, S.pezzo], [ramo, pezzo]);
    const caselle = f.tocchi.filter(t => t.a === alta);
    assert.equal(caselle.length, elenchi[luogo](ramo).length, chi);
    assert.equal(new Set(caselle.map(t => t.l)).size, 1, 'larghe uguali');
    const spazio = largo > alto ? largo - ASPETTO.negozio.lato(largo) : largo;
    for (const q of f.scritte) {
      assert.ok(q.x >= 0 && q.x + q.l <= spazio - 4, `${chi}: "${q.t}" esce dall'elenco`);
      const sua = caselle.find(t => q.x >= t.x && q.x < t.x + t.l && q.y >= t.y && q.y < t.y + t.a);
      if (sua) { assert.ok(dentro(q, sua), `${chi}: "${q.t}" esce dalla casella`); assert.ok(!f.scritte.some(o => o !== q && o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${chi}: "${q.t}" è coperta`); }
    }
    // Il riquadro del pezzo scelto: niente esce e niente si copre
    const cima = luogo === 'bottega' ? 37 + ASPETTO.sala.stacco + ASPETTO.sala.alta : 41 + S.altoTab(), q = largo > alto ? { x: spazio, y: cima, l: largo - spazio, a: alto - cima } : { x: 0, y: alto - ASPETTO.negozio.sotto, l: largo, a: ASPETTO.negozio.sotto };
    const scritte = c.scritte.filter(t => t.x >= q.x && t.y >= q.y), tasti = c.pulsanti.filter(b => b.y >= q.y && b.x >= q.x);
    for (const t of scritte) {
      assert.ok(dentro(t, q), `${chi}: "${t.t}" esce dal riquadro`);
      for (const o of [...scritte.filter(o => o !== t), ...tasti.filter(b => !dentro(t, b))]) assert.ok(!(o.x < t.x + t.l && t.x < o.x + o.l && o.y < t.y + t.a && t.y < o.y + o.a), `${chi}: "${t.t}" sopra a "${o.t}"`);
    }
    const vende = S.inVendita(pezzo), prezzo = vende && S.partita.cifra(vende.prezzo), manca = vende && S.partita.cifra(vende.prezzo - pr.oro);
    assert.deepEqual(vende, pr.gear[pezzo] ? R.prossimoRefine(pr, pezzo) : R.prossimoLivello(pr, pezzo), chi);
    for (const b of tasti) assert.ok(dentro(b, q) && [...(vende ? [S.v('manca', { prezzo, manca }), S.b('manca', { manca }), S.v('compra', { prezzo }), S.b('compraRefine', { refine: vende.refine, prezzo })] : []), S.b('alza'), S.b('indossa')].includes(b.t), `${chi}: pulsante "${b.t}"`);
    assert.equal(tasti.some(b => b.t === S.b('alza')), pr.gear[pezzo] > 0, `${chi}: si va ad alzarlo solo se c'è`);
    for (const b of tasti) assert.ok(c.larga(b.t) + (b.spento || [S.b('alza'), S.b('indossa')].includes(b.t) ? 0 : 18) <= b.l - 6, `${chi}: "${b.t}" non ci sta nel pulsante`);
    const tutte = [...scritte, ...f.scritte].map(t => t.t).join(' ');
    assert.ok(!/undefined|\{|\+-|\+−|NaN/.test(tutte), `${chi}: ${tutte}`);
  }
});

test('toccare una casella la sceglie senza comprare; il pulsante compra il pezzo, poi i suoi refine, e un altro indossa', () => {
  const S = apri('it', 1276, 636, progressi(4, () => 0, 1e5, false), 'lui', 'spada'), pr = S.partita.progressi, prima = pr.oro, premi = t => S.cornice.tocchi.find(q => q.tasto === t);
  const casella = id => S.corpo.tocchi.filter(t => t.a === ASPETTO.negozio.casella.alta)[['arma', 'armatura'].flatMap(s => R.inNegozio(pr, 'lui').filter(g => D.gear[g].slot === s)).indexOf(id)];
  assert.ok(!premi('indossa'), 'la spada è già addosso');
  casella('cannone').azione();
  assert.equal(S.pezzo, 'cannone');
  assert.equal(pr.oro, prima);
  assert.ok(!premi('indossa'), 'non ce l\'ha ancora');
  const { prezzo } = R.prossimoLivello(pr, 'cannone');
  compra(S, 'cannone'); if (!pr.gear.cannone) tasto(S).azione();
  assert.deepEqual([pr.gear.cannone, pr.oro, S.pezzo, pr.equip.lui.arma], [1, prima - prezzo, 'cannone', 'spada']);
  premi('sblocca').azione(); assert.equal(R.refineDi(pr, 'cannone'), 0, 'un doppio tocco non prende anche il refine');
  S.quietaTiro = 0; premi('indossa').azione();
  assert.equal(pr.equip.lui.arma, 'cannone');
  assert.ok(!premi('indossa'));
  premi('sblocca').azione();
  assert.deepEqual([pr.gear.cannone, R.refineDi(pr, 'cannone'), pr.oro], [1, 1, prima - prezzo - D.crescitaGear.refine.prezzi[0]], 'il livello non cambia');
});
// --- Che cosa si trova scelto, e che cosa chiede conferma ---
const GILDA = progressi(REGIONI.length, m => m, 1e6), CHI = TUTTI.filter(id => R.disponibile(GILDA, id)), FORMATI = [[640, 360], [1276, 636], [360, 640], [412, 747]];
const semplici = (ramo, slot) => Object.keys(D.gear).filter(g => { const { per, ulti, inDue, livelli } = D.gear[g]; return per === ramo && D.gear[g].slot === slot && !ulti && !inDue && !D.gear[g].dopoGilda && !livelli[0].moltAttacco; });
// Tutto finito, il pezzo più forte addosso, al massimo e con tutti i refine; gli altri mai comprati, e quelli dei boss al primo livello. oro: quanto ne resta
function fineGioco(ramo, oro = 1e6) {
  const p = progressi(REGIONI.length, () => 0, oro);
  for (const slot of ['arma', 'armatura']) { const id = semplici(ramo, slot).at(-1); p.gear[id] = R.livelloMassimo(p, id); p.refine[id] = REFINE; assert.ok(R.equipaggia(p, id)); }
  return p;
}
function entra(pr, ramo, lingua = 'it', largo = 1276, alto = 636) { const S = apri(lingua, largo, alto, structuredClone(pr), ramo); S.vai('negozio'); return S; }
const tasto = (S, t = 'sblocca') => S.cornice.tocchi.find(q => q.tasto === t), casellaDi = (S, id) => { const prima = S.pezzo; S.pezzo = id; S.rifai(); const i = S.corpo.tocchi.findIndex(t => t.primo); S.pezzo = prima; S.rifai(); return S.corpo.tocchi[i]; };
const compra = (S, id) => { S.quietaTiro = 0; S.pezzo = id; S.rifai(); tasto(S).azione(); S.quietaTiro = 0; }, armato = (S, id) => ['peggiore', 'incerto', 'nonAddosso'].some(k => S.cornice.pulsanti.some(b => b.t === S.b(k, { prezzo: S.partita.cifra(S.inVendita(id)?.prezzo || 0) })));

test('comprato tutto si apre su ciò che si indossa, senza quadretti, e un tocco non spende niente', () => {
  assert.equal(CHI.length, TUTTI.length);
  const pr = progressi(REGIONI.length, m => m, 1e6, true, REFINE);
  for (const ramo of CHI) {
    const S = entra(pr, ramo);
    assert.equal(S.pezzo, pr.equip[ramo].arma, ramo);
    assert.ok(!R.inNegozio(pr, ramo).some(id => S.conviene(id) || S.inVendita(id)));
    assert.ok(!tasto(S)); S.compraPezzo(S.pezzo); S.compraPezzo(S.pezzo);
    assert.equal(S.partita.progressi.oro, pr.oro, ramo);
  }
});
test('si apre prima su ciò che si indossa e manca, poi su un pezzo nuovo che migliora, poi su un refine, mai su altro', () => {
  for (const ramo of CHI) {
    const { arma, armatura } = R.nuoviProgressi().equip[ramo] || GILDA.equip[ramo], pr = progressi(REGIONI.length, m => m, 1e6, true, REFINE), con = fai => { const q = structuredClone(pr); fai(q); return entra(q, ramo).pezzo; };
    R.equipaggia(pr, arma); R.equipaggia(pr, armatura);
    assert.equal(con(q => { q.gear[arma] = q.gear[armatura] = 0; }), arma);
    assert.equal(con(q => { q.gear[armatura] = 0; }), armatura, 'anche l\'armatura');
    assert.equal(con(q => { q.gear[armatura] = 0; q.oro = 0; }), arma, 'senza oro resta l\'arma');
    assert.equal(con(q => { q.refine[armatura]--; }), armatura, 'un refine alla portata');
    assert.equal(con(q => { q.refine[armatura]--; q.oro = R.prossimoRefine(q, armatura).prezzo; }), arma, 'se costa tutto l\'oro non si segnala');
  }
  // A ogni punto del gioco, con ogni pezzo addosso
  for (const quante of [0, 1, 3, 5, 7, REGIONI.length]) for (const livello of [() => 0, m => Math.floor(m / 2), m => m - 1, m => m]) for (const oro of [0, 200, 1e6]) {
    const pr = progressi(quante, livello, oro);
    for (const ramo of TUTTI.filter(id => R.disponibile(pr, id))) for (const suo of Object.keys(D.gear).filter(g => D.gear[g].per === ramo && R.possiede(pr, g))) for (const soli of [false, true]) {   // soli: ha comprato solo ciò che indossa
      const q = structuredClone(pr); R.equipaggia(q, suo);
      if (soli) for (const g of Object.keys(q.gear)) if (!D.gear[g].unico && !Object.values(q.equip[ramo]).includes(g)) q.gear[g] = 0;
      const S = entra(q, ramo), id = S.pezzo;
      assert.ok(R.inNegozio(q, ramo).includes(id), `${ramo} ${id}`);
      if (!Object.values(q.equip[ramo]).includes(id)) { assert.equal(S.confrontoPezzo(id).esito, 'meglio', `${ramo} con ${suo}: ${id}`); assert.ok(!q.gear[id] && R.prossimoLivello(q, id).prezzo <= oro); }
    }
  }
  // Un pezzo nuovo che migliora e basta è quello fatto per la ulti che si porta
  const q = progressi(REGIONI.length, () => 0, 1e6); q.ultiComprate = [...R.ultiInVendita]; q.gear.spada = 10; assert.ok(R.scegliUlti(q, 'fuocoIncrociato'));
  assert.equal(apri('it', 640, 360, q, 'lui', null, 'bottega').pezzo, 'lamaCrocevia');
});
test('il quadretto: ogni pezzo da comprare, ma i refine solo di ciò che si indossa e quando costano poco', () => {
  const S = entra(progressi(REGIONI.length, m => m, 1e6), 'lui'), q = S.partita.progressi, suo = q.equip.lui.arma, [costo] = D.crescitaGear.refine.prezzi, soglia = costo / ASPETTO.negozio.facile;
  q.oro = soglia; assert.ok(S.conviene(suo)); assert.ok(!S.conviene('cannone') && S.comprabile('cannone'), 'non lo indossa');
  q.oro = soglia - 1; assert.ok(!S.conviene(suo) && S.comprabile(suo));
  q.gear.cannone = 0; q.oro = R.prossimoLivello(q, 'cannone').prezzo; assert.ok(S.conviene('cannone')); q.oro--; assert.ok(!S.conviene('cannone'));
});
test('meglio è solo ciò che alza qualcosa e non toglie niente. Un pezzo nuovo si guarda al livello di quello addosso', () => {
  const p = fineGioco('lui'), prova = (id, prima = () => {}) => { const q = structuredClone(p); prima(q); return entra(q, 'lui').confrontoPezzo(id); }, esito = (...x) => prova(...x).esito;
  assert.equal(esito('spada'), 'peggiore');
  assert.equal(prova('spada').livello, p.gear[p.equip.lui.arma]);
  assert.equal(prova('zannaRe').livello, 1, 'ciò che si ha già si guarda com\'è');
  assert.equal(esito('cannone'), 'incerto', 'il doppio dell\'attacco, meno vita');
  const base = q => { q.ultiComprate = [...R.ultiInVendita]; q.equip.lui.arma = 'spada'; q.gear.spada = 10; };
  assert.equal(esito('lamaCrocevia', q => { base(q); assert.ok(R.scegliUlti(q, 'schiena')); }), 'incerto', 'stessi numeri, e la sua ulti non è quella che si porta');
  assert.equal(esito('lamaCrocevia', q => { base(q); assert.ok(R.scegliUlti(q, 'fuocoIncrociato')); }), 'meglio', 'stessi numeri, e la ulti è più forte');
  assert.equal(esito('spada', q => { base(q); q.gear.lamaCrocevia = 10; q.gear.spada = 9; R.equipaggia(q, 'lamaCrocevia'); }), 'peggiore', 'gli stessi numeri, e si perde la ulti');
});
test('un pezzo che non migliora, e il refine di uno che non si indossa, vogliono due tocchi, ogni volta; cambiando pezzo, tab o pagina si ricomincia', () => {
  const visti = [0, 0];
  for (const ramo of CHI) {
    const pr = fineGioco(ramo), S = entra(pr, ramo), q = S.partita.progressi, suo = q.equip[ramo].arma, passo = ramo === CHI[0] ? 1 : -1, altri = R.inNegozio(q, ramo).filter(id => !Object.values(q.equip[ramo]).includes(id) && S.chiede(id));
    for (const id of altri) {
      const stato = () => [q.oro, q.gear[id], R.refineDi(q, id)], prima = stato(), nuovo = !q.gear[id], { prezzo } = S.inVendita(id), fermo = come => assert.deepEqual(stato(), prima, `${ramo} ${id}: ${come}`);
      visti[+nuovo]++;
      compra(S, id); fermo('un tocco'); assert.ok(armato(S, id), 'il pulsante lo dice');
      casellaDi(S, suo).azione(); assert.equal(S.pezzo, suo); casellaDi(S, id).azione(); assert.ok(!armato(S, id));
      tasto(S).azione(); fermo('dopo un altro pezzo');
      S.cambiaTab(passo); assert.notEqual(S.ramo, ramo); S.cambiaTab(-passo); assert.equal(S.ramo, ramo);
      compra(S, id); fermo('dopo un\'altra tab');
      S.vai('villaggio'); S.vai('negozio');
      compra(S, id); fermo('dopo essere usciti');
      S.rifai(); tasto(S).azione();           // ridisegnare la pagina non annulla
      const dopo = [prima[0] - prezzo, prima[1] + nuovo, prima[2] + !nuovo];
      assert.deepEqual([...stato(), armato(S, id)], [...dopo, false], `${ramo} ${id}`);
      S.quietaTiro = 0; tasto(S).azione(); assert.deepEqual(stato(), dopo, 'il refine dopo chiede di nuovo'); assert.ok(armato(S, id));
      Object.assign(q, { oro: prima[0] }); q.gear[id] = prima[1]; delete q.refine[id]; S.vai('negozio');
    }
  }
  assert.ok(visti.every(n => n > 20), String(visti));
});
test('comprare ciò che si indossa o ciò che migliora, e i refine di ciò che si indossa, è un tocco solo', () => {
  for (const ramo of CHI) {
    const pr = progressi(REGIONI.length, () => 0, 1e6), S = entra(pr, ramo), q = S.partita.progressi;
    for (const id of Object.values(q.equip[ramo])) {
      if (!q.gear[id]) { compra(S, id); assert.equal(q.gear[id], 1, `${ramo} ${id}`); }
      for (let n = 0; n < REFINE; n++) { compra(S, id); assert.deepEqual([q.gear[id], R.refineDi(q, id)], [1, n + 1], `${ramo} ${id}`); }
      assert.ok(!tasto(S), 'finiti i refine non vende più niente');
    }
    const nuovo = R.inNegozio(q, ramo).find(id => !q.gear[id] && S.confrontoPezzo(id).esito === 'meglio');
    if (nuovo) { compra(S, nuovo); assert.equal(q.gear[nuovo], 1); }
  }
});
test('indossandolo mentre si aspetta la conferma, la domanda sparisce e il refine si prende subito', () => {
  const p = fineGioco('lui'), S = entra(p, 'lui'), q = S.partita.progressi;
  compra(S, 'zannaRe'); assert.ok(armato(S, 'zannaRe'));
  S.indossaPezzo('zannaRe'); assert.ok(!armato(S, 'zannaRe')); assert.equal(q.oro, p.oro);
  tasto(S).azione(); assert.equal(R.refineDi(q, 'zannaRe'), 1);
});
test('senza oro il pulsante non chiede niente', () => {
  const S = entra(fineGioco('lui', 0), 'lui'); S.pezzo = 'spada'; S.rifai(); S.compraPezzo('spada');
  assert.ok(!armato(S, 'spada'));
});
test('dalla tastiera e con il controller vale lo stesso', () => {
  const vero = S => {
    const sorgente = fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
    Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S; S.disegnaCursore = () => {};
    S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
    return Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
  };
  for (const premi of [' ', 'Enter', 'pad']) for (const ramo of ['lui', 'vera']) {
    const S = entra(fineGioco(ramo), ramo), io = vero(S), q = S.partita.progressi, id = D.gear.cannone.per === ramo ? 'cannone' : 'acciarino', altro = q.equip[ramo].arma;
    const conferma = premi === 'pad' ? () => io.premi('conferma') : () => io.daTastiera({ key: premi, target: {} }), scegli = id => {
      S.quietaTiro = 0;
      if (premi !== 'pad') { S.pezzo = id; return S.rifai(); }
      io.attivo = true; const t = casellaDi(S, id); io.vaiSu(io.voci().find(v => v.t === t)); assert.equal(S.pezzo, id); if (!io.scelta().visibile) S.vaiA(t.y);
    };
    S.massimo = 1e4;
    scegli(id); const oro = q.oro, livello = q.gear[id], { prezzo } = S.inVendita(id);
    conferma(); assert.equal(q.oro, oro, premi); assert.ok(armato(S, id));
    scegli(altro); scegli(id); conferma(); assert.equal(q.oro, oro, 'cambiando pezzo si ricomincia');
    conferma(); assert.deepEqual([q.oro, q.gear[id]], [oro - prezzo, livello + 1], `${premi} ${ramo}`);
  }
});
for (const [largo, alto] of FORMATI) for (const lingua of Object.keys(TESTI)) test(`${largo}x${alto} ${lingua}: la domanda ci sta nel pulsante`, () => {
  const viste = new Set();
  for (const ramo of CHI) for (const refine of [0, REFINE - 1]) {
    const pr = fineGioco(ramo);
    for (const id of R.inNegozio(pr, ramo)) if (!Object.values(pr.equip[ramo]).includes(id) && refine) { pr.gear[id] = 1; pr.refine[id] = refine; }   // il refine più caro
    for (const id of R.inNegozio(pr, ramo)) {
      const S = entra(pr, ramo, lingua, largo, alto), voce = pr.gear[id] ? 'nonAddosso' : S.confrontoPezzo(id).esito;
      if (!S.inVendita(id) || !S.chiede(id)) continue;
      const testo = S.b(voce, { prezzo: S.partita.cifra(S.inVendita(id).prezzo) });
      compra(S, id);
      const b = S.cornice.pulsanti.find(b => b.t === testo);
      assert.ok(b, `${id}: ${testo}`); assert.ok(S.cornice.larga(testo) + 18 <= b.l - 6, testo);
      assert.ok([...testo].every(l => S.cornice.larga(l) > 0), 'ogni lettera c\'è nel carattere');
      viste.add(voce);
    }
  }
  assert.deepEqual([...viste].sort(), ['incerto', 'nonAddosso', 'peggiore']);
});
test('il confronto dice i numeri veri, e ciò che si perde', () => {
  const S = apri('it', 1276, 636, progressi(4, m => m - 1, 1e5), 'lui', 'spada'), pr = S.partita.progressi;
  R.equipaggia(pr, 'zannaRe');
  const { numeri, persi } = S.confrontoPezzo('cannone'), dopo = structuredClone(pr);
  R.equipaggia(dopo, 'cannone');
  const attacco = numeri.find(n => n.nome === 'attacco');
  assert.deepEqual([attacco.prima, attacco.dopo], [pr, dopo].map(x => S.partita.cifra(R.statistiche(x, 'lui').attacco)));
  assert.equal(persi.length, 1);
  assert.ok(persi[0].startsWith('−') && persi[0].includes('energia'), persi[0]);
});
test('chi scala su vita o difesa: il confronto dice la resa in percento e la difesa, e il refine alza quelle', () => {
  const SCALE = TUTTI.filter(id => D.personaggi[id].scala); assert.equal(SCALE.length, 9);
  for (const lingua of Object.keys(TESTI)) for (const ramo of SCALE) {
    const { scala } = D.personaggi[ramo], sigla = scala === 'vita' ? 'HP→ATK' : 'DEF→ATK', [arma, armatura] = ['arma', 'armatura'].map(slot => semplici(ramo, slot)[0]), pr = progressi(REGIONI.length, m => m, 1e6), S = apri(lingua, 1276, 636, pr, ramo, arma), q = S.partita.progressi;
    // La stessa arma di un livello più bassa, e l'armatura
    R.equipaggia(q, arma); R.equipaggia(q, armatura);
    const righe = (id, livello) => Object.fromEntries(S.confrontoPezzo(id, livello).numeri.map(n => [n.nome, n])), con = (id, livello) => R.statistiche({ ...q, gear: { ...q.gear, [id]: livello } }, ramo), n = q.gear[arma];
    const { resa, attacco } = righe(arma, 1); assert.equal(resa.scritto, sigla); assert.deepEqual([resa.prima, resa.dopo], [n, 1].map(k => S.scriveResa(con(arma, k).resa * 100))); assert.ok(resa.prima.endsWith('%') && !resa.sale && !attacco.sale);
    const { difesa, vita, resa: ferma } = righe(armatura, 1); assert.ok(vita && !ferma, 'l\'armatura non cambia la resa'); assert.equal(!!difesa, scala === 'difesa');
    if (difesa) assert.deepEqual([difesa.prima, difesa.dopo], [n, 1].map(k => S.partita.cifra(con(armatura, k).difesa)));
    for (const [id, sigle] of [[arma, [sigla]], [armatura, scala === 'difesa' ? ['HP', 'DEF'] : ['HP']]]) {
      S.pezzo = id; S.rifai(); const scritte = S.cornice.scritte.map(t => t.t), [ora, poi] = [0, 1].map(k => R.effettiGear(id, q.gear[id], k));
      S.mainDi(id).forEach((k, i) => { assert.ok(scritte.includes(sigle[i]), `${id}: manca ${sigle[i]}`); assert.ok(scritte.includes(`${S.scriveMain(k, ora[k])} → `) && scritte.includes(S.scriveMain(k, poi[k])), `${id} ${k}`); });
      assert.equal(sigle.length, S.mainDi(id).length);
    }
  }
});
test('il prossimo refine: quanto cresce la stat principale, che cosa diventa la passiva, e quanti ne ha', () => {
  for (const lingua of Object.keys(TESTI)) for (const [pezzo, livello] of [['spada', 1], ['spada', 25], ['zannaRe', 25], ['cannone', 26]]) for (const refine of [0, 3, REFINE - 1]) {
    const pr = progressi(REGIONI.length, m => m, 1e6), S = apri(lingua, 640, 360, pr, 'lui', pezzo), q = S.partita.progressi;
    q.gear[pezzo] = livello; q.refine[pezzo] = refine; R.equipaggia(q, pezzo); S.rifai();
    const testo = unaRiga(S.cornice), [ora, poi] = [refine, refine + 1].map(k => R.effettiGear(pezzo, livello, k)), scritto = t => assert.ok(testo.includes(t), `${pezzo} ${livello} ${refine}: manca "${t}" in ${testo}`);
    scritto(S.b('refine', { refine, massimo: REFINE }).toLowerCase()); scritto(S.livelloPezzo(livello)); scritto(S.b('compraRefine', { refine: refine + 1, prezzo: S.partita.cifra(D.crescitaGear.refine.prezzi[refine]) }));
    if (ora.attacco < poi.attacco) scritto(`${S.partita.cifra(ora.attacco)} → ${S.partita.cifra(poi.attacco)}`); else scritto(`+${refine}% → +${refine + 1}%`);
    if (pezzo === 'spada') scritto(S.b('senzaPassiva', { stat: 'ATK' })); else for (const [k, v] of Object.entries(poi)) if (k !== 'attacco') scritto(S.effettoGear(k, v));
  }
});
test('i livelli si alzano nella pagina del pezzo: ci si va da qui, anche con la L, e si torna qui', () => {
  for (const [luogo, ramo, pezzo] of [['negozio', 'lui', 'spada'], ['bottega', 'pietra', 'pugniValanga']]) for (const via of ['tasto', 'L']) {
    const S = apri('it', 1276, 636, progressi(REGIONI.length, m => m - 3, 1e6), ramo, pezzo, luogo), q = S.partita.progressi, prima = q.gear[pezzo];
    if (via === 'L') S.tastoPezzo({ key: 'l' }); else S.cornice.tocchi.find(t => t.tasto?.[1] === 'L').azione();
    assert.deepEqual([S.luogo, S.pezzoAperto.id, q.gear[pezzo]], ['paginaPezzo', pezzo, prima]);
    S.dalPezzo(); assert.deepEqual([S.luogo, S.pezzo, S.ramo, S.parte], [luogo, pezzo, ramo, luogo === 'bottega' ? 'gear' : null]);
  }
});
test('ciò che si ha dall\'inizio non è mai "nuovo": è da comprare', () => {
  for (const [pezzo, attesa] of [['spada', 'Da comprare'], ['cannone', 'Nuovo']]) assert.ok(apri('it', 640, 360, progressi(0, () => 0, 100), 'lui', pezzo).cornice.scritte.some(t => t.t === attesa), pezzo);
});
test('senza oro non si compra, e non si indossa ciò che non si ha', () => {
  const S = apri('en', 640, 360, progressi(REGIONI.length, () => 0, 0), 'lui', 'spadone'), pr = S.partita.progressi, prima = JSON.stringify(pr);
  assert.ok(S.cornice.tocchi.find(t => t.tasto === 'sblocca').ferma);
  S.compraPezzo('spadone'); S.indossaPezzo('spadone');
  assert.equal(JSON.stringify(pr), prima);
});
test('un pezzo non trovato è una sagoma con ???: si legge solo chi può lasciarlo, e non si compra né si indossa', () => {
  const pr = progressi(3, m => m, 1e6), [id] = ignoti(pr, 'lui'), S = apri('it', 1276, 636, pr, 'lui', id), prima = JSON.stringify(S.partita.progressi), scritte = [...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t);
  assert.equal(D.gear[id].unico, REGIONI[3], 'la zona appena aperta');
  assert.ok(!scritte.join(' ').includes(nome(S, id)), 'il nome resta nascosto');
  assert.equal(scritte.filter(t => t === '???').length, 1 + ignoti(pr, 'lui').length);
  assert.ok(scritte.join(' ').includes(S.partita.t(`regioni.${REGIONI[3]}.capo`)));
  assert.ok(!S.cornice.tocchi.some(t => ['sblocca', 'indossa'].includes(t.tasto)));
  S.compraPezzo(id); S.indossaPezzo(id);
  assert.equal(JSON.stringify(S.partita.progressi), prima);
  S.partita.progressi.gear[id] = 1; S.rifai();
  assert.ok([...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t).join(' ').includes(nome(S, id)), 'trovato, si legge');
});
test('le zone ancora chiuse non mostrano i loro pezzi', () => {
  const pr = progressi(0, () => 0, 0);
  for (const id of apri('it', 640, 360, pr, 'lui').daTrovare('lui')) assert.equal(D.gear[id].unico, REGIONI[0]);
});
test('su e giù passano da un pezzo all\'altro, armature comprese, e il pezzo scelto resta in vista', () => {
  const S = apri('it', 640, 360, progressi(REGIONI.length, m => m, 0, false), 'lui', 'spada'), visti = new Set([S.pezzo]);
  S.taglio.height = 287;
  for (let i = 0; i < 30; i++) {
    S.tastoNegozio({ key: 'ArrowDown' });
    visti.add(S.pezzo);
    const t = S.corpo.tocchi.find(t => t.primo);
    assert.ok(t.y >= S.scorre && t.y + t.a <= S.scorre + 287, S.pezzo);
  }
  assert.deepEqual([...visti].sort(), [...R.inNegozio(S.partita.progressi, 'lui'), ...ignoti(S.partita.progressi, 'lui')].sort());
  for (let i = 0; i < 30; i++) S.tastoNegozio({ key: 'ArrowUp' });
  assert.equal(S.pezzo, 'spada');
});

// --- Il gear per le ulti ---
// Le sue ulti. John e Jane ne hanno sette: bastano quella dal nome più lungo e quella di Promessa, che vale anche per il pezzo della seconda
const portabili = (pr, id) => R.ultiDi(id) ? R.ultiAperteDi(pr, id) : ['schiena', 'promessa'];
const PER_ULTI = Object.keys(D.gear).filter(g => R.effettiUlti(g)), unaRiga = f => f.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' ');
for (const [largo, alto] of [[640, 360], [1276, 636], [360, 640], [390, 844]]) for (const lingua of Object.keys(TESTI)) test(`gear per le ulti ${largo}x${alto} ${lingua}: si legge a quale serve, se adesso è spento e che cosa si perde, e ci sta sempre`, () => {
  const pr = progressi(REGIONI.length, m => m - 1, 1e6), nomi = Object.fromEntries(TUTTI.map((id, i) => [id, i % 2 ? '@@@@@@@@@@' : '']));   // nomi larghi e nomi veri
  pr.nodi = Object.keys(DATI.nodi); pr.ultiComprate = [...R.ultiInVendita];
  for (const g of PER_ULTI) pr.gear[g] = Math.max(1, R.livelloMassimo(pr, g) - 1);
  for (const ramo of TUTTI) for (const suo of PER_ULTI.filter(g => D.gear[g].per === ramo)) for (const portata of portabili(pr, ramo)) {
    const { slot } = D.gear[suo], q = structuredClone(pr);
    assert.ok(R.equipaggia(q, suo) && (R.ultiDi(ramo) ? R.scegliPropria(q, ramo, portata) : R.scegliUlti(q, portata)));
    for (const [luogo, pezzo] of [...R.inNegozio(q, ramo).map(g => ['negozio', g]), ...R.inBottega(q, ramo).map(g => ['bottega', g])].filter(([, g]) => D.gear[g].slot === slot && (D.gear[g].iniziale || PER_ULTI.includes(g)))) {
      const S = apri(lingua, largo, alto, q, ramo, pezzo, luogo), da = luogo === 'bottega' ? 37 + ASPETTO.sala.stacco + ASPETTO.sala.alta : 41 + S.altoTab(), { cornice: c, partita: p } = S, caso = `${ramo}: ${suo} addosso, ${pezzo} scelto, ${portata}`;
      Object.assign(p.squadra.nomi, nomi); S.rifai();
      const r = largo > alto ? { x: largo - ASPETTO.negozio.lato(largo), y: da, l: ASPETTO.negozio.lato(largo), a: alto - da } : { x: 0, y: alto - ASPETTO.negozio.sotto, l: largo, a: ASPETTO.negozio.sotto };
      const scritte = c.scritte.filter(t => t.x >= r.x && t.y >= r.y), tasti = c.pulsanti.filter(b => b.y >= r.y && b.x >= r.x), testo = unaRiga(c), refine = R.refineDi(q, pezzo) + (pezzo === suo);   // di ciò che si indossa si legge com'è al prossimo refine
      for (const t of scritte) {
        assert.ok(dentro(t, r), `${caso}: "${t.t}" esce dal riquadro`);
        for (const o of [...scritte.filter(o => o !== t), ...tasti.filter(b => !dentro(t, b))]) assert.ok(!(o.x < t.x + t.l && t.x < o.x + o.l && o.y < t.y + t.a && t.y < o.y + o.a), `${caso}: "${t.t}" sopra a "${o.t}"`);
      }
      assert.ok(!/undefined|\{|NaN|gearUlti/.test(testo), testo);
      const { ulti, inDue } = D.gear[pezzo], T = TESTI[lingua].gearUlti;
      if (inDue) assert.ok(testo.includes(T.perInDue), caso);
      if (ulti) assert.ok([p.nomeMossa(ulti), TESTI[lingua].ulti[ulti].breve].some(n => n && testo.includes(p.t('gearUlti.per', { ulti: n }))), `${caso}: ${testo}`);
      assert.equal(testo.includes(S.ultiNonPortata(pezzo) || '\0'), !R.serveAdesso(q, pezzo), caso);
      if (S.effettoUlti(pezzo)) assert.ok(testo.includes(S.effettoUlti(pezzo, { corto: true, refine }).slice(1)), caso);
      if (S.effettoUlti(suo)) assert.equal([S.effettoUlti(suo, { perso: true, corto: true }), p.t('gearUlti.persoCorto', { ulti: D.gear[suo].ulti && S.nomeUltiCorto(D.gear[suo].ulti) })].some(t => testo.includes(t.slice(1))), pezzo !== suo, `${caso}: ciò che si perde`);
    }
  }
});
test('gear per le ulti: ogni effetto si legge in tutte e due le lingue, e un pezzo qualsiasi non ne ha', () => {
  for (const lingua of Object.keys(TESTI)) {
    const S = apri(lingua, 640, 360, progressi(4, m => m, 0), 'lui', 'spada');
    for (const g of Object.keys(D.gear)) for (const perso of [false, true]) {
      const testo = S.effettoUlti(g, { perso }), x = R.effettiUlti(g);
      assert.equal(!!testo, !!(x?.inDue || x?.voci.length), g);
      assert.ok(!/undefined|\{|gearUlti|NaN/.test(testo), testo);
      if (testo && x.ulti) assert.ok(testo.includes(S.partita.nomeMossa(x.ulti)));
      if (testo) assert.ok(S.effetti(g, 1).endsWith(S.effettoUlti(g)), g);
    }
  }
});
test('gear per le ulti: nella casella c\'è l\'icona della sua, spenta se chi lo porta ne ha un\'altra', () => {
  const pr = progressi(REGIONI.length, m => m, 0), icone = quale => {
    R.scegliPropria(pr, 'pietra', quale);
    const S = apri('it', 1276, 636, pr, 'pietra', null, 'bottega'), viste = [], vera = S.corpo.icona;
    S.corpo.icona = function (x, y, nome, scala) { const o = vera.call(this, x, y, nome, scala); if (!scala) viste.push(nome); return o; };
    S.rifai();
    return viste;
  };
  for (const quale of ['frana', 'scossa']) { const viste = icone(quale); for (const k of [ASPETTO.mosse.frana.icona, ASPETTO.mosse.scossa.icona, ASPETTO.negozio.inDue]) assert.ok(viste.includes(k), k); }
});
test('un effetto che moltiplica dice da quanto a quanto, non la differenza', () => {
  const S = apri('it', 1276, 636, progressi(REGIONI.length, m => m, 0), 'assassino', 'mantoStrozzino'), pr = S.partita.progressi;
  const prima = R.statistiche(pr, 'assassino').moltConto, dopo = prima * 1.25;
  assert.deepEqual(S.confrontoGear('assassino', 'mantoStrozzino').filter(r => r.testo.includes('Il conto')).map(r => [r.testo.includes(`Il conto x${prima} → x${dopo}`), r.colore]), [[true, ASPETTO.colori.bene]]);
  assert.ok(R.equipaggia(pr, 'mantoStrozzino'));
  assert.ok(S.confrontoPezzo('mantoNotte').persi.includes(`Il conto x${dopo} → x${prima}`));
});
