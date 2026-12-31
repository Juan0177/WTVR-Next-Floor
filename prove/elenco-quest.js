// L'elenco delle quest: si ricava dai progressi, non svela niente prima del tempo e dice sempre che cosa fare adesso: node --test prove/elenco-quest.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, Partita, Quest } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI), ZONE = Object.keys(D.regioni);

function partita(prepara = () => {}, { scene = [], lezioni = [], lingua = 'it' } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: R.nuoviProgressi(), scene: [...scene], lezioni, quest: Quest.nuovo(), stato: null, salvati: 0, salva() { this.salvati++; } });
  p.squadra = p.squadraNuova();
  prepara(p.progressi, p);
  return p;
}
// Finite le prime zone, fino a quella compresa
const finite = fino => p => { for (const id of ZONE.slice(0, ZONE.indexOf(fino) + 1)) { p.completate[id] = 1; for (const c of Quest.capiDi(id)) { p.vinti[c] = 1; p.bestiario.volte[c] = 1; } } };
const una = (p, id) => Quest.tutte(p).find(q => q.id === id), chiavi = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chiavi(v).map(x => k + '.' + x) : [k])).sort();
const adesso = q => q.passi[q.adesso]?.testo;
const TUTTE_SCENE = [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate];
// Tappe di una partita intera, dalla prima all'ultima
const TAPPE = [partita(), ...ZONE.filter(z => z !== 'mezzanino').map(z => partita(finite(z))), partita(p => { finite('giardino')(p); p.stampede.vinte = 1; p.rapito = 'lei'; p.gilda = []; }), partita(p => { finite('mezzanino')(p); p.stampede.vinte = 1; p.liberato = 'lui'; p.gilda = Object.keys(DATI.gilda.personaggi); p.quest = 3; }, { scene: TUTTE_SCENE }),
  partita(p => { finite('cima')(p); p.finali = ['tetto']; p.stampede.persa = true; }, { scene: ['pista'] })];

test('i testi ci sono tutti in ogni lingua, e ogni quest ha la sua icona', () => {
  for (const l of LINGUE) assert.deepEqual(chiavi(TESTI[l].grafica.elencoQuest), chiavi(TESTI.en.grafica.elencoQuest), l);
  for (const id of ['zona', ...Object.keys(Quest.VOCI)]) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.quest.icone[id]), id);
  for (const lingua of LINGUE) for (const p of TAPPE) {
    p.lingua = lingua;
    for (const q of Quest.tutte(p)) {
      const scritto = [q.nome, q.testo, q.premio, q.attesa, q.dove, ...q.passi.flatMap(x => [x.testo, x.chiuso])].join('\n');
      assert.doesNotMatch(scritto, /undefined|\{|elencoQuest|NaN/, `${lingua} ${q.id}: ${scritto}`);
    }
    p.lingua = 'it';
  }
});
test('gli id sono unici, e chi è attiva ha un passo da fare e un posto dove andare', () => {
  for (const p of TAPPE) {
    const tutte = Quest.tutte(p);
    assert.equal(new Set(tutte.map(q => q.id)).size, tutte.length);
    for (const q of tutte) {
      assert.equal(q.stato === 'attiva', q.adesso >= 0, q.id);
      assert.equal(!!q.meta, q.stato === 'attiva', q.id);
      assert.equal(q.stato === 'finita', q.passi.every(x => x.fatto) && !q.altri, q.id);
      if (q.stato === 'ferma') assert.ok(q.attesa, q.id);
    }
  }
});
test('all\'inizio c\'è solo la Cripta, il negozio e il piano terra, e si segue la Cripta', () => {
  const p = partita();
  assert.deepEqual(Quest.tutte(p).map(q => q.id), ['zona.cripta', 'lezioni', 'negozio']);
  assert.equal(Quest.seguita(p).id, 'zona.cripta');
  assert.doesNotMatch(una(p, 'zona.cripta').passi.map(x => x.testo).join(), /Guardiano della Cripta|Re della Cripta/, 'i nomi si sanno dopo averli incontrati');
});
test('una zona va avanti battendo guardiano e boss, poi tocca a quella dopo', () => {
  const p = partita(q => { q.vinti.guardiano = 1; q.bestiario.volte.guardiano = 1; });
  assert.deepEqual(una(p, 'zona.cripta').passi.map(x => x.fatto), [true, false]);
  assert.match(una(p, 'zona.cripta').passi[0].testo, /Guardiano della Cripta/);
  finite('cripta')(p.progressi);
  assert.equal(una(p, 'zona.cripta').stato, 'finita');
  assert.equal(Quest.seguita(p).id, 'zona.fucina');
});
test('i posti che ha chiesto Juan ci sono tutti da quando aprono, non prima', () => {
  const da = { albero: null, negozio: null, sala: 'cripta', vena: DATI.substat.dopo, cimitero: 'fucina', fabbro: 'arena', strega: 'castello', gilda: 'tribunale' };
  for (const [id, zona] of Object.entries(da)) {
    if (!zona) continue;
    const prima = ZONE[ZONE.indexOf(zona) - 1];
    assert.ok(!una(partita(prima ? finite(prima) : undefined), id), id + ' prima');
    assert.equal(una(partita(finite(zona)), id)?.stato, 'attiva', id);
  }
  assert.equal(una(partita(q => { q.essenza = 1; }), 'albero').stato, 'attiva');
});
test('comprando gli upgrade i passi si riempiono', () => {
  const p = partita(q => { finite('arena')(q); q.oro = 1e7; q.essenza = 1e7; q.reclute = Object.keys(D.personaggi).filter(id => ['chierica', 'pietra'].includes(id)); }), { progressi: q } = p;
  assert.equal(adesso(una(p, 'fabbro')), TESTI.it.grafica.elencoQuest.voci.fabbro.passi.prima);
  R.tempra(q, 'lui');
  assert.deepEqual(una(p, 'fabbro').passi[1].conta, [1, 12]);
  for (const id of ['lui', 'lei', 'chierica', 'pietra']) { for (let i = 0; i < 3; i++) R.tempra(q, id); R.sovratempra(q, id); }
  R.votiva(q);
  assert.equal(una(p, 'fabbro').stato, 'finita');
  for (const ramo of R.rami(q)) R.sbloccaRamo(q, ramo);
  const albero = una(p, 'albero');
  assert.equal(albero.passi[1].conta[0], albero.passi[1].conta[1]);
  assert.equal(albero.stato, 'ferma');
  assert.match(albero.passi[2].chiuso, /Castello/);
  for (const id of ['lui', 'lei', 'chierica', 'pietra']) for (const pezzo of Object.values(q.equip[id])) while (R.compra(q, pezzo));
  assert.equal(una(p, 'negozio').stato, 'ferma');
  assert.equal(una(p, 'sala').passi[1].fatto, false);
  p.scene.push('ottavia');
  for (const u of R.ultiInVendita) R.compraUlti(q, u);
  const sala = una(p, 'sala');
  assert.deepEqual(sala.passi.slice(0, 3).map(x => x.fatto), [true, true, true]);
  assert.match(sala.passi.at(-1).chiuso, /Castello/);
});
test('negozio: comprare un pezzo, poi alzare ciò che si indossa fin dove si può; i refine non contano', () => {
  const p = partita(q => { q.oro = 1e6; }), { progressi: q } = p, passi = () => una(p, 'negozio').passi.map(x => x.fatto);
  assert.deepEqual(passi().slice(0, 2), [false, false]);
  R.compra(q, 'spada'); R.compraRefine(q, 'spada'); assert.deepEqual([passi()[0], una(p, 'negozio').passi[1].conta[0]], [true, 0]);
  R.compraMax(q, 'spada'); assert.equal(una(p, 'negozio').passi[1].conta[0], 1);
  R.azzeraGear(q, 'spada'); assert.deepEqual([passi()[0], una(p, 'negozio').passi[1].conta[0]], [true, 0]);
});
test('usare una runa: gli upgrade di un pezzo che sale non sono un tiro; un tiro andato bene, male o in sospeso sì', () => {
  const p = partita(q => { finite('fucina')(q); q.oro = 1e6; q.rune = 9; }), { progressi: q } = p, testo = TESTI.it.grafica.elencoQuest.voci.vena.passi.usa, fatto = () => una(p, 'vena').passi.find(x => x.testo === testo).fatto;
  assert.equal(fatto(), false);
  R.compraMax(q, 'spada'); assert.ok(R.upgradePresi(R.substatDi(q, 'spada')) > 0 && q.substat.spada);
  assert.equal(fatto(), false, 'sono saliti da soli');
  R.compra(q, 'corazza');
  const stat = R.vociSubstat().find(k => !R.bloccoTiro(q, 'corazza', 0, k)), visti = new Set();
  for (let k = 0; k < 60; k++) {
    Object.assign(q, { rune: 9, tiro: null }); delete q.substat.corazza; assert.equal(fatto(), false);
    const esito = R.tiraSubstat(q, 'corazza', 0, stat, k * 7919); visti.add(esito.voluta); assert.equal(fatto(), true, esito.voluta ? 'uscita' : 'da decidere');
    if (!esito.voluta) { R.chiudiTiro(q, k % 2 === 0); assert.equal(fatto(), true, 'lasciata o tenuta, si è tirato'); }
  }
  assert.equal(visti.size, 2);
});
test('la Vena: si conosce Betta, si vince, si usa una runa; chi ci era già andato la trova al punto giusto', () => {
  const fino = finite(DATI.substat.dopo), nuova = (prepara = () => {}, scene = []) => una(partita(q => { fino(q); prepara(q); }, { scene }), 'vena');
  const usata = q => { q.oro = 1e6; q.rune = 1; R.compra(q, 'spada'); const stat = R.vociSubstat().find(k => !R.bloccoTiro(q, 'spada', 0, k)); if (!R.tiraSubstat(q, 'spada', 0, stat, 1).voluta) R.chiudiTiro(q, false); };
  const passi = q => q.passi.map(x => x.fatto), B = ['minatrice'];
  assert.deepEqual([passi(nuova()), nuova().meta], [[false, false, false], { chi: 'minatrice', luogo: 'minatrice' }]);
  assert.deepEqual([passi(nuova(undefined, B)), nuova(undefined, B).meta], [[true, false, false], { apri: 'vena', luogo: 'vena' }]);
  const vinta = q => { q.rune = DATI.vena.rune; };
  assert.deepEqual([passi(nuova(vinta, B)), nuova(vinta, B).meta], [[true, true, false], { chi: 'minatrice', luogo: 'minatrice' }]);
  assert.deepEqual([passi(nuova(usata, B)), nuova(usata, B).stato], [[true, true, true], 'finita'], 'finite le rune resta finita');
  assert.deepEqual([passi(nuova(usata)), nuova(usata).meta.chi], [[false, true, true], 'minatrice'], 'chi ha già usato rune deve solo conoscerla');
  assert.match(nuova().premio, new RegExp(DATI.vena.rune));
});
test('il capitano resta un segreto: né come trovarlo né come si chiama, finché non lo dicono loro', () => {
  const altri = R.primiGilda, testi = p => { const q = una(p, 'mancante'); return [q.nome, q.testo, ...q.passi.map(x => x.testo)].join('\n'); };
  const p = partita(q => { finite('tribunale')(q); q.gilda = []; q.quest = 1; });
  assert.doesNotMatch(testi(p), /Juan|Campionessa|Colosso|scommessa dello/);
  assert.equal(una(p, 'mancante').altri, true);
  p.progressi.gilda = [...altri];
  assert.equal(una(p, 'mancante').meta.chi, 'capogilda');
  p.scene.push('indizio');
  assert.match(adesso(una(p, 'mancante')), /Colosso/);
  p.progressi.quest = 2;
  assert.equal(una(p, 'mancante').meta.chi, 'passante');
  p.progressi.rapito = 'lei';
  assert.equal(una(p, 'mancante').stato, 'ferma');
  p.progressi.rapito = null;
  p.progressi.quest = 3;
  assert.doesNotMatch(testi(p), /Juan/);
  p.scene.push('moneta');
  assert.match(testi(p), /Juan/);
  p.progressi.gilda.push(DATI.gilda.quest.chi);
  assert.equal(una(p, 'mancante').stato, 'finita');
});
test('il becchino: prima gli indizi, uno alla volta, poi lo scavo, poi la sua ombra', () => {
  const p = partita(q => { finite('giardino')(q); q.stampede.vinte = 1; }, { scene: ['pista'] }), indizi = Object.keys(ASPETTO.borgo.indizi);
  assert.equal(una(p, 'becchino').passi.length, 1);
  assert.equal(una(p, 'becchino').altri, true);
  for (const id of indizi) { assert.equal(una(p, 'becchino').meta.indizio, id); p.scene.push(id); }
  assert.equal(una(p, 'becchino').meta.indizio, 'lapidi');
  p.scene.push('sepolti');
  assert.equal(una(p, 'becchino').meta.chi, 'becchino');
  p.scene.push('battuto', 'riposo');
  assert.equal(una(p, 'becchino').stato, 'finita');
});
test('per le zone a due squadre prima serve la gilda', () => {
  const p = partita(q => { finite('tribunale')(q); });
  assert.deepEqual(una(p, 'zona.giardino').meta, { apri: 'gilda', luogo: 'cantiere' });
  p.progressi.gilda = [];
  assert.deepEqual(una(p, 'zona.giardino').passi[1].conta, [0, R.postiGilda(p, 'giardino')]);
  p.progressi.gilda = Object.keys(DATI.gilda.personaggi);
  assert.equal(una(p, 'zona.giardino').meta.torre, true);
});
test('il rapimento si segue finché chi manca non torna', () => {
  const p = partita(q => { finite('giardino')(q); q.stampede.vinte = 1; q.rapito = 'lei'; q.gilda = Object.keys(DATI.gilda.personaggi); });
  assert.equal(Quest.seguita(p).id, 'rapito');
  assert.match(una(p, 'rapito').nome, /Jane/);
  assert.ok(una(p, 'rapito').altri);
  assert.ok(!Quest.tutte(p).some(q => q.id === 'zona.mezzanino'));
});
test('si segue quella scelta; finita, si torna alla storia; si può anche non seguirne nessuna', () => {
  const p = partita();
  Quest.segui(p, 'negozio');
  assert.equal(Quest.seguita(p).id, 'negozio');
  Quest.segui(p, 'zona.cripta');
  finite('cripta')(p.progressi);
  assert.equal(Quest.seguita(p).id, 'zona.fucina');
  Quest.segui(p, false);
  assert.equal(Quest.seguita(p), null);
  assert.equal(p.salvati, 3);
});
test('il segno di novità: arrivate o andate avanti da quando si è aperto l\'elenco', () => {
  const p = partita();
  assert.deepEqual(Quest.nuove(p), ['zona.cripta', 'lezioni', 'negozio']);
  Quest.leggiTutte(p);
  assert.deepEqual(Quest.nuove(p), []);
  p.progressi.vinti.guardiano = 1;
  assert.deepEqual(Quest.nuove(p), ['zona.cripta']);
});
test('si salva quale si segue, e un salvataggio di prima o rovinato non dà errori', () => {
  const p = partita();
  Object.assign(p, { scoperte: [], riserve: [], consigliVisti: [] });
  Quest.segui(p, 'negozio'); Quest.leggiTutte(p);
  const letto = R.leggiSalvataggio(p.testoSalvataggio());
  assert.deepEqual(Quest.letto(letto.altro.quest), p.quest);
  for (const x of [undefined, null, 3, 'x', [], { segue: 4, lette: 'a' }, { lette: { a: -1, b: 'x' } }]) assert.deepEqual(Quest.letto(x), Quest.nuovo());
});

test('chi si assume alla sede: prima i primi, dopo il Giardino anche i nuovi delle due squadre, man mano che si trovano', () => {
  const p = partita(q => { finite('tribunale')(q); q.gilda = [...R.primiGilda]; }), nuovi = Object.keys(DATI.personaggi).filter(R.comprabile), q = () => una(p, 'gilda');
  assert.equal(q().stato, 'ferma');
  assert.ok(q().passi[2].chiuso);
  finite('giardino')(p.progressi);
  assert.ok(!Quest.daAssumere(p).some(id => nuovi.includes(id)), 'non sono ancora arrivati');
  assert.equal(q().stato, 'ferma'); assert.equal(q().attesa, TESTI.it.grafica.elencoQuest.attese.carro);
  p.progressi.ingaggi = ['galera'];
  assert.deepEqual([q().stato, q().passi[1].conta], ['attiva', [R.primiGilda.length, R.primiGilda.length + 2]]);
  p.progressi.ingaggi = [...R.capitoli];
  const tutti = Quest.daAssumere(p);
  assert.ok(nuovi.length && nuovi.every(id => tutti.includes(id)) && !tutti.includes(DATI.gilda.quest.chi));
  assert.deepEqual([q().stato, q().passi[1].conta], ['attiva', [R.primiGilda.length, tutti.length]]);
  p.progressi.reclute.push(...nuovi); p.progressi.gilda = tutti.filter(id => R.dellaGilda(id));
  assert.equal(q().stato, 'finita');
});
test('gli otto si riprendono dal carro: un passo per capitolo, e il Caporale si legge solo dopo che è venuto', () => {
  const p = partita(q => { finite('giardino')(q); q.gilda = [...R.primiGilda]; }), q = () => una(p, 'ingaggi'), [ultimo, ...primi] = [...R.capitoli].reverse();
  assert.ok(!una(partita(finite('tribunale')), 'ingaggi'));
  assert.deepEqual(q().meta, { apri: 'ingaggi', luogo: 'carro' });
  assert.deepEqual([q().stato, q().passi.filter(x => x.testo).length >= primi.length], ['attiva', true]);
  assert.ok(!JSON.stringify(q()).includes(TESTI.it.ingaggi.capitoli[ultimo].nome), 'il finale non si svela');
  p.progressi.ingaggi = ['banco']; assert.equal(q().passi.filter(x => x.fatto).length, 1, 'in qualunque ordine');
  p.progressi.ingaggi = primi; p.scene.push('caporale'); assert.equal(q().stato, 'attiva'); assert.equal(q().passi.at(-1).fatto, false);
  p.progressi.ingaggi = [...R.capitoli]; assert.equal(q().stato, 'finita');
});
