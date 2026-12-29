// Il negozio: armi e armature in caselle uguali, i dettagli solo del pezzo scelto, tutto dentro al suo riquadro: node --test prove/negozio.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni);
// quante: regioni finite; livello(massimo): a che livello è ogni pezzo che si può avere; trovati: se i boss battuti hanno già lasciato i loro
function progressi(quante, livello, oro, trovati = true) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo);
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9 }); R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  for (const [id, g] of Object.entries(D.gear)) if (id in p.gear && (!g.unico || (trovati && p.completate[g.unico]))) p.gear[id] = Math.max(g.unico ? 1 : 0, livello(R.livelloMassimo(p, id)));
  p.oro = oro;
  return p;
}
function apri(lingua, largo, alto, pr, ramo, pezzo) {
  const S = schermata(lingua, largo, alto, S => S.negozio(S.corpo, S.partita));
  Object.assign(S.partita.progressi, pr);
  Object.assign(S, { luogo: 'negozio', ramo, pezzo });
  S.rifai();
  return S;
}
// I pezzi dei boss non ancora trovati, delle zone in cui si può già entrare
const ignoti = (pr, ramo) => R.regioniAperte(pr).flatMap(R.uniciDi).filter(id => D.gear[id].per === ramo && !pr.gear[id]);
const nome = (S, id) => S.partita.t('gear.' + id), CASI = [['inizio', 1, () => 0, 30], ['a metà', 5, m => m - 1, 200], ['alla fine, senza oro', REGIONI.length, m => Math.max(0, m - 1), 0], ['tutto preso', REGIONI.length, m => m, 1e6], ['nessun pezzo unico', REGIONI.length, m => m, 1e6, false]];

for (const [largo, alto] of [[640, 360], [851, 424], [1276, 636], [360, 640], [412, 747], [541, 981]]) for (const lingua of Object.keys(TESTI)) for (const [caso, ...come] of CASI) test(`${largo}x${alto} ${lingua}, ${caso}`, () => {
  const pr = progressi(...come), { alta } = ASPETTO.negozio.casella;
  for (const ramo of TUTTI.filter(id => R.disponibile(pr, id))) for (const pezzo of [...R.inNegozio(pr, ramo), ...ignoti(pr, ramo)]) {
    const S = apri(lingua, largo, alto, structuredClone(pr), ramo, pezzo), { corpo: f, cornice: c, taglio } = S, chi = `${ramo} ${pezzo}`;
    const caselle = f.tocchi.filter(t => t.a === alta);
    assert.equal(caselle.length, R.inNegozio(pr, ramo).length + ignoti(pr, ramo).length, chi);
    assert.equal(new Set(caselle.map(t => t.l)).size, 1, 'larghe uguali');
    const spazio = largo > alto ? largo - ASPETTO.negozio.lato(largo) : largo;
    for (const q of f.scritte) {
      assert.ok(q.x >= 0 && q.x + q.l <= spazio - 4, `${chi}: "${q.t}" esce dall'elenco`);
      const sua = caselle.find(t => q.x >= t.x && q.x < t.x + t.l && q.y >= t.y && q.y < t.y + t.a);
      if (sua) { assert.ok(dentro(q, sua), `${chi}: "${q.t}" esce dalla casella`); assert.ok(!f.scritte.some(o => o !== q && o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${chi}: "${q.t}" è coperta`); }
    }
    // Il riquadro del pezzo scelto: niente esce e niente si copre
    const q = largo > alto ? { x: spazio, y: 41 + S.altoTab(), l: largo - spazio, a: alto - 41 - S.altoTab() } : { x: 0, y: alto - ASPETTO.negozio.sotto, l: largo, a: ASPETTO.negozio.sotto };
    const scritte = c.scritte.filter(t => t.x >= q.x && t.y >= q.y), tasti = c.pulsanti.filter(b => b.y >= q.y && b.x >= q.x);
    for (const t of scritte) {
      assert.ok(dentro(t, q), `${chi}: "${t.t}" esce dal riquadro`);
      for (const o of [...scritte.filter(o => o !== t), ...tasti.filter(b => !dentro(t, b))]) assert.ok(!(o.x < t.x + t.l && t.x < o.x + o.l && o.y < t.y + t.a && t.y < o.y + o.a), `${chi}: "${t.t}" sopra a "${o.t}"`);
    }
    for (const b of tasti) assert.ok(dentro(b, q) && [S.v('manca', { prezzo: R.prossimoLivello(pr, pezzo)?.prezzo, manca: R.prossimoLivello(pr, pezzo)?.prezzo - pr.oro }), S.v('compra', R.prossimoLivello(pr, pezzo) || {}), S.b('indossa')].includes(b.t), `${chi}: pulsante "${b.t}"`);
    for (const b of tasti) assert.ok(c.larga(b.t) + (b.t === S.b('indossa') ? 0 : 18) <= b.l - 6, `${chi}: "${b.t}" non ci sta nel pulsante`);
    const tutte = [...scritte, ...f.scritte].map(t => t.t).join(' ');
    assert.ok(!/undefined|\{|\+-|\+−|NaN/.test(tutte), `${chi}: ${tutte}`);
  }
});

test('toccare una casella la sceglie senza comprare; il pulsante compra e un altro indossa', () => {
  const S = apri('it', 1276, 636, progressi(4, m => m - 1, 1e5), 'lui', 'spada'), pr = S.partita.progressi, prima = pr.oro, premi = t => S.cornice.tocchi.find(q => q.tasto === t);
  const casella = id => S.corpo.tocchi.filter(t => t.a === ASPETTO.negozio.casella.alta)[['arma', 'armatura'].flatMap(s => R.inNegozio(pr, 'lui').filter(g => D.gear[g].slot === s)).indexOf(id)];
  assert.ok(!premi('indossa'), 'la spada è già addosso');
  casella('zannaRe').azione();
  assert.equal(S.pezzo, 'zannaRe');
  assert.equal(pr.oro, prima);
  const { prezzo } = R.prossimoLivello(pr, 'zannaRe'), livello = pr.gear.zannaRe;
  premi('sblocca').azione();
  assert.deepEqual([pr.gear.zannaRe, pr.oro, S.pezzo, pr.equip.lui.arma], [livello + 1, prima - prezzo, 'zannaRe', 'spada']);
  premi('indossa').azione();
  assert.equal(pr.equip.lui.arma, 'zannaRe');
  assert.ok(!premi('indossa'));
});
test('il confronto dice i numeri veri, e ciò che si perde', () => {
  const S = apri('it', 1276, 636, progressi(4, m => m - 1, 1e5), 'lui', 'spada'), pr = S.partita.progressi;
  R.equipaggia(pr, 'zannaRe');
  const { numeri, persi } = S.confrontoPezzo('spada'), dopo = structuredClone(pr);
  dopo.gear.spada++; R.equipaggia(dopo, 'spada');
  const attacco = numeri.find(n => n.nome === 'attacco');
  assert.deepEqual([attacco.prima, attacco.dopo], [pr, dopo].map(x => String(R.statistiche(x, 'lui').attacco)));
  assert.equal(persi.length, 1);
  assert.ok(persi[0].startsWith('−') && persi[0].includes('energia'), persi[0]);
});
test('ciò che si ha dall\'inizio non è mai "nuovo", nemmeno a livello 0', () => {
  for (const [pezzo, attesa] of [['spada', 'Livello 0 → 1'], ['cannone', 'Nuovo']]) assert.ok(apri('it', 640, 360, progressi(0, () => 0, 100), 'lui', pezzo).cornice.scritte.some(t => t.t === attesa), pezzo);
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
  pr.nodi = Object.keys(DATI.nodi);
  for (const g of PER_ULTI) pr.gear[g] = Math.max(1, R.livelloMassimo(pr, g) - 1);
  for (const ramo of TUTTI) for (const suo of PER_ULTI.filter(g => D.gear[g].per === ramo)) for (const portata of portabili(pr, ramo)) {
    const { slot } = D.gear[suo], q = structuredClone(pr);
    assert.ok(R.equipaggia(q, suo) && (R.ultiDi(ramo) ? R.scegliPropria(q, ramo, portata) : R.scegliUlti(q, portata)));
    for (const pezzo of R.inNegozio(q, ramo).filter(g => D.gear[g].slot === slot && (D.gear[g].iniziale || PER_ULTI.includes(g)))) {
      const S = apri(lingua, largo, alto, q, ramo, pezzo), { cornice: c, partita: p } = S, caso = `${ramo}: ${suo} addosso, ${pezzo} scelto, ${portata}`;
      Object.assign(p.squadra.nomi, nomi); S.rifai();
      const r = largo > alto ? { x: largo - ASPETTO.negozio.lato(largo), y: 41 + S.altoTab(), l: ASPETTO.negozio.lato(largo), a: alto - 41 - S.altoTab() } : { x: 0, y: alto - ASPETTO.negozio.sotto, l: largo, a: ASPETTO.negozio.sotto };
      const scritte = c.scritte.filter(t => t.x >= r.x && t.y >= r.y), tasti = c.pulsanti.filter(b => b.y >= r.y && b.x >= r.x), testo = unaRiga(c);
      for (const t of scritte) {
        assert.ok(dentro(t, r), `${caso}: "${t.t}" esce dal riquadro`);
        for (const o of [...scritte.filter(o => o !== t), ...tasti.filter(b => !dentro(t, b))]) assert.ok(!(o.x < t.x + t.l && t.x < o.x + o.l && o.y < t.y + t.a && t.y < o.y + o.a), `${caso}: "${t.t}" sopra a "${o.t}"`);
      }
      assert.ok(!/undefined|\{|NaN|gearUlti/.test(testo), testo);
      const { ulti, inDue } = D.gear[pezzo], T = TESTI[lingua].gearUlti;
      if (inDue) assert.ok(testo.includes(T.perInDue), caso);
      if (ulti) assert.ok([p.nomeMossa(ulti), TESTI[lingua].ulti[ulti].breve].some(n => n && testo.includes(p.t('gearUlti.per', { ulti: n }))), `${caso}: ${testo}`);
      assert.equal(testo.includes(S.ultiNonPortata(pezzo) || '\0'), !R.serveAdesso(q, pezzo), caso);
      if (S.effettoUlti(pezzo)) assert.ok(testo.includes(S.effettoUlti(pezzo, { corto: true }).slice(1)), caso);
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
    const S = apri('it', 1276, 636, pr, 'pietra', 'pugni'), viste = [], vera = S.corpo.icona;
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
