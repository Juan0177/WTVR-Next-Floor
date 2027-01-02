// Dove manda la quest seguita, nel villaggio: il segno sulla meta o sul passaggio che ci porta, il riquadro in alto, la freccia sul bordo. È in grafica/segui-quest.js: node --test prove/segui-quest.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, Valute, Quest, schermata, dentro } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI), ZONE = Object.keys(D.regioni);
const leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8'), PASSO_VALUTE = eval(`(${leggi('valute.js').match(/const PASSO_VALUTE = (\{.*?\});/)[1]})`);

// Un borgo che non si vede, come in becchino.js
const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const nomi = ['ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Quest', 'Valute', 'PASSO_VALUTE', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', 'document', 'schermoIntero'];
const { Borgo, MAPPE, siToccano, Mappina } = new Function(...nomi, ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js', 'carro.js', 'segui-quest.js', 'luoghi.js', 'mappina.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, siToccano, Mappina };')(ASPETTO, DATI, D, R, TESTI, Quest, Valute, PASSO_VALUTE, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto, { fullscreenEnabled: true }, () => {});

const INDIZI = Object.keys(ASPETTO.borgo.indizi), GILDA = Object.keys(DATI.gilda.personaggi), DOPO = ['pista', 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra', ...INDIZI];
const TUTTE_SCENE = [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate].filter(s => !DOPO.includes(s));
function partita(prepara = () => {}, scene = [], lingua = 'it') {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: R.nuoviProgressi(), scene: [...scene], lezioni: [], quest: Quest.nuovo(), stato: null, salva() {}, aperte: [] });
  p.squadra = p.squadraNuova();
  prepara(p.progressi, p);
  p.schermate = { apriQuest: (...x) => p.aperte.push(x), vai: x => p.aperte.push(x), serve: id => p.t('grafica.menu') + id };
  return p;
}
const finite = quante => p => { for (const id of ZONE.slice(0, quante)) { p.completate[id] = 1; for (const c of Quest.capiDi(id)) { p.vinti[c] = 1; p.bestiario.volte[c] = 1; } } };
// Ogni momento della partita: a ogni zona, con ciò che lì può essere successo o no
function* momenti() {
  for (let n = 0; n <= ZONE.length; n++) for (const scene of [[], TUTTE_SCENE]) {
    const base = finite(n), nuova = R.nuoviProgressi(), nome = `${n} zone, ${scene.length} scene`;
    base(nuova);
    yield [nome, () => partita(base, scene)];
    yield [nome + ', a metà zona', () => partita(p => { base(p); p.essenza = 50; const id = ZONE[n]; if (id) { p.vinti[Quest.capiDi(id)[0]] = 1; } }, scene)];
    if (R.ribaltaAperta(nuova)) for (const quest of [0, 1, 2, 3]) for (const gilda of [[], R.primiGilda, GILDA]) yield [`${nome}, gilda di ${gilda.length}, quest ${quest}`, () => partita(p => { base(p); Object.assign(p, { gilda: [...gilda], quest }); }, [...scene, ...(quest ? ['indizio'] : [])])];
    // A Ribalta senza la sede, un'area alla volta
    if (ZONE[n - 1] === DATI.gilda.arrivo) for (let aree = 0; aree <= 3; aree++) for (const viste of [['ribalta'], ['ribalta', 'registroGiu'], ['ribalta', 'registroGiu', 'proposta']]) yield [`${nome}, ${aree} aree sotto Ribalta, ${viste.at(-1)}`, () => partita(p => {
      base(p); R.arrivaARibalta(p);
      for (const id of ZONE.filter(R.rovescia).slice(0, aree)) { p.completate[id] = 1; R.raggiungono(p); }
    }, [...scene.filter(s => !['ribalta', 'registroGiu', 'proposta'].includes(s)), ...viste])];
    if (R.cimiteroAperto(nuova)) for (const vinte of [1, 4]) yield [`${nome}, ${vinte} ombre`, () => partita(p => { base(p); for (const id of R.tombe.slice(0, vinte)) p.ombre[id] = 1; }, scene)];
    if (R.substatAperte(nuova)) for (const rune of [0, 1]) yield [`${nome}, conosciuta Betta, ${rune} rune`, () => partita(p => { base(p); p.rune = rune; }, [...scene, 'minatrice'])];
    if (R.stregaAperta(nuova)) yield [`${nome}, prova vinta`, () => partita(p => { base(p); p.prove = 1; }, [...scene, 'incontro'])];
    if (n === ZONE.length) yield [`${nome}, un finale visto`, () => partita(p => { base(p); p.finali = ['tetto']; }, scene)];
    if (!R.stampedeArrivata(nuova)) continue;
    yield [`${nome}, Stampede persa`, () => partita(p => { base(p); p.stampede.persa = true; }, scene)];
    for (const rapito of [null, 'lei']) for (const passo of ['', ...INDIZI, 'sepolti', 'battuto', 'riposo']) {
      const viste = passo ? DOPO.filter(s => INDIZI.includes(s) ? !INDIZI.includes(passo) || INDIZI.indexOf(s) <= INDIZI.indexOf(passo) : s === 'pista' || (!INDIZI.includes(passo) && DOPO.indexOf(s) <= DOPO.indexOf(passo))) : ['pista'];
      yield [`${nome}, vinta la Stampede, senza ${rapito}, ${passo || 'pista'}`, () => partita(p => { base(p); p.stampede.vinte = 1; Object.assign(p, { rapito, gilda: [...GILDA], quest: 2 }); if (!rapito) p.liberato = 'lui'; }, [...scene, ...viste])];
    }
  }
}
function villaggio(p, nome = 'borgo', dove) {
  const b = Object.assign(Object.create(Borgo.prototype), { partita: p, mondo: [], gente: [], gruppo: [], tasti: [], cose: new Map(), dette: {}, bloccato: 0, attivo: true, dialogo: null, schermo: finto, luci: finto, vita: finto, cameras: finto, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite: (x, y, f) => sprite(f), image: (x, y, f) => sprite(f), rectangle: () => sprite(), graphics: () => sprite() }, inquadra() {} });
  b.arriva(nome, dove || Object.keys(MAPPE[nome].arrivi)[0]);
  return b;
}
// Le mappe in cui si può stare, a piedi dal borgo
function aperte(p) {
  const b = villaggio(p), viste = new Set(['borgo']);
  for (const nome of viste) for (const { passaggio, chiuso } of b.passaggi(nome, b.mappaOra(nome))) if (!chiuso) viste.add(passaggio);
  return [...viste];
}
// Ci si arriva: sopra, se è una porta, o accanto, se è una persona o una cosa. A chi sta dietro a un bancone si parla da lì
const raggiunta = (b, [x, y]) => {
  if (b.portaA(x, y)) return !!b.percorso((X, Y) => X === x && Y === y);
  const chi = b.personaA(x, y), posti = [[x, y], ...b.mappa.azioni.filter(a => chi && a.parla === chi.id).map(a => [a.x, a.y])];
  return !!b.percorso((X, Y) => posti.some(([x, y]) => Math.abs(X - x) + Math.abs(Y - y) === 1));
};

test('da ogni mappa, in ogni momento, la meta di ogni quest attiva è in una casella a cui si arriva, e seguendo i passaggi ci si trova davanti', () => {
  const viste = new Set(), da = new Set();
  for (const [quando, nuova] of momenti()) {
    const p = nuova(), attive = Quest.tutte(p).filter(q => q.stato === 'attiva');
    for (const nome of aperte(p)) {
      const primo = villaggio(p, nome), scene = [...p.scene];
      for (const q of attive) {
        let b = primo, caso = `${quando}: ${q.id} (${JSON.stringify(q.meta)}) da ${nome}`, passi = 0;
        viste.add(q.id); da.add(nome);
        for (;;) {
          const m = b.versoLa(q.meta), arrivati = b.metaIn(q.meta, b.nome, b.mappa);
          assert.ok(m, `${caso}: in ${b.nome} non si sa dove andare`);
          assert.ok(m.caselle.length && m.caselle.every(([x, y]) => b.dentro(x, y)), caso);
          assert.ok(m.caselle.some(c => raggiunta(b, c)), `${caso}: in ${b.nome} non si arriva a ${m.caselle}`);
          const { x, y } = b.puntaDi(m);
          assert.ok(x > 0 && y > 12 && x < b.mappa.terreno[0].length * 16 && y < b.mappa.terreno.length * 16, `${caso}: il segno è fuori dalla mappa, ${x},${y}`);
          if (arrivati) { assert.deepEqual(m.caselle, arrivati.caselle, caso); assert.ok(!m.passaggio, caso); break; }
          assert.ok(++passi < 6, `${caso}: si gira in tondo`);
          if (m.passaggio) { const [x, y] = m.caselle[0], v = b.portaA(x, y) || b.azioneA(x, y); assert.equal(v.verso, m.passaggio); b = villaggio(p, v.verso, v.arrivo); }
          else { assert.equal(m.persona?.id, 'becchino', `${caso}: solo lui apre il cimitero`); p.scene.push('cimitero'); b = villaggio(p, b.nome); }   // ci si parla, e l'albero si apre
        }
        p.scene.splice(0, Infinity, ...scene);
      }
    }
  }
  assert.deepEqual([...viste].sort(), ['zona.' + ZONE[0], ...ZONE.slice(1).filter(z => z !== 'mezzanino').map(z => 'zona.' + z), ...Object.keys(Quest.VOCI)].sort(), 'si sono provate tutte');
  assert.deepEqual([...da].sort(), Object.keys(MAPPE).sort(), 'da ogni mappa');
});
test('se manca ancora il cimitero, il segno è sul becchino che lo apre; una quest che vuole solo un posto non ha segno quando ci si è', () => {
  const p = partita(finite(4)), b = villaggio(p);
  assert.equal(b.versoLa({ chi: 'strega' }).persona.id, 'becchino');
  p.scene.push('cimitero');
  assert.deepEqual(b.versoLa({ chi: 'strega' }), { passaggio: 'cimitero', chiuso: false, caselle: [[25, 11]] });
  assert.equal(b.versoLa({ luogo: 'cimitero' }).passaggio, 'cimitero');
  assert.equal(villaggio(p, 'cimitero').versoLa({ luogo: 'cimitero' }), null);
  assert.equal(villaggio(p, 'casa').versoLa({ chi: 'strega' }).passaggio, 'borgo');
  assert.equal(b.versoLa({ chi: 'mercante' }).passaggio, 'emporio');
  assert.equal(villaggio(partita()).versoLa({ chi: 'mercante' }).passaggio, 'negozio');
});

test('la quest della Vena porta fuori dal borgo, giù nella miniera, prima da Betta, poi al filone, poi di nuovo da Betta', () => {
  const p = partita(finite(ZONE.indexOf(DATI.substat.dopo) + 1)), meta = () => Quest.tutte(p).find(q => q.id === 'vena').meta;
  assert.equal(villaggio(p).versoLa(meta()).passaggio, 'miniera');
  assert.equal(villaggio(p, 'miniera').versoLa(meta()).passaggio, 'vena');
  const dentro = () => villaggio(p, 'vena').versoLa(meta());
  assert.equal(dentro().persona.id, 'minatrice');
  p.scene.push('minatrice');
  assert.deepEqual(dentro().caselle, MAPPE.vena.azioni.filter(a => a.apri === 'vena').map(a => [a.x, a.y]));
  p.progressi.rune = 1;
  assert.equal(dentro().persona.id, 'minatrice');
});

// --- Ciò che si vede -----------------------------------------------------------
const MISURE = [[640, 360], [851, 424], [1440, 760], [360, 640], [390, 844], [412, 747], [1080, 1080]];
function visto(p, l, a, tocca, come = {}, nome = 'borgo') {
  const b = villaggio(p, nome), S = schermata(p.lingua, l, a, () => {});
  Object.assign(b, { formato: ASPETTO.formati[a > l ? 'verticale' : 'orizzontale'].disponi(l, a), dito: { matches: tocca }, comandi: S.cornice, ...come });
  S.partita.progressi = p.progressi;
  b.disegnaComandi();
  return b;
}
const RICCO = p => { Object.assign(p, { rune: 5555, oro: 999999, essenza: 88888, materiali: { medaglie: 77777, pergamene: 66666 } }); for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 7; };
const TAPPE = [() => partita(), l => partita(p => { finite(1)(p); p.essenza = 1; RICCO(p); }, [], l), l => partita(p => { finite(5)(p); RICCO(p); }, [], l), l => partita(p => { finite(8)(p); RICCO(p); p.gilda = R.primiGilda; p.quest = 1; }, ['indizio'], l), l => partita(p => { finite(8)(p); RICCO(p); p.gilda = R.primiGilda; p.quest = 2; }, ['indizio'], l),
  l => partita(p => { finite(ZONE.length)(p); RICCO(p); p.stampede.vinte = 1; p.gilda = [...GILDA]; p.liberato = 'lui'; p.finali = ['tetto']; }, ['pista'], l)];
for (const [l, a] of MISURE) for (const lingua of LINGUE) test(`il riquadro sta al suo posto, ${l}x${a} ${lingua}`, () => {
  for (const nuova of TAPPE) for (const { id } of Quest.tutte(Object.assign(nuova(lingua), { lingua })).filter(q => q.stato === 'attiva')) for (const tocca of [true, false]) for (const [come, nome] of [[{}], [{ cartello: {} }], [{ cartello: {} }, 'casa'], [{ lapide: 'suggeritore' }, 'cimitero']]) {
    const p = Object.assign(nuova(lingua), { lingua });
    p.quest.segue = id;
    const b = visto(p, l, a, tocca, come, nome), c = b.comandi, caso = `${id} ${nome || 'borgo'} ${tocca ? 'dito' : 'tasti'} ${Object.keys(come)}`, { seguita } = b.obiettivo, [vx, vy, vl, va] = b.misure.vista;
    assert.equal(seguita.id, id);
    const suo = c.tocchi.find(t => !t.bottone), riquadro = c.schede.find(q => q.x === suo.x && q.y === suo.y && q.l === suo.l), fuori = c.schede.filter(q => q !== riquadro);
    assert.ok(dentro(suo, { x: vx, y: vy, l: vl, a: va }), `${caso}: esce dalla vista`);
    for (const q of fuori) if (q.y < vy + va) assert.ok(!siToccano(suo, q), `${caso}: tocca ${JSON.stringify(q)}`);
    for (const [i, q] of fuori.entries()) for (const r of fuori.slice(i + 1)) if (q.y < 120 && r.y < 120) assert.ok(!siToccano(q, r), `${caso}: ${JSON.stringify(q)} tocca ${JSON.stringify(r)}`);
    for (const q of c.pulsanti) assert.ok(q.x >= 0 && q.x + q.l <= l, caso);
    const scritte = c.scritte.filter(q => dentro(q, suo)), detto = scritte.map(q => q.t).join(' ').replace(/\s+/g, ' ');
    for (const q of c.scritte) assert.ok(dentro(q, suo) || !siToccano(q, suo), `${caso}: "${q.t}" esce`);
    const passo = seguita.passi[seguita.adesso], righe = new Set(scritte.map(q => q.y)).size;
    assert.ok(righe >= 2 && righe <= 3, `${caso}: ${righe} righe`);
    assert.ok(detto.startsWith(seguita.nome) || detto.includes('…'), `${caso}: ${detto}`);
    assert.ok(detto.includes(passo.testo) || detto.includes('…'), `${caso}: ${detto}`);
    if (passo.conta) assert.ok(detto.endsWith(passo.conta.join('/')), `${caso}: ${detto}`);
    assert.doesNotMatch(detto, /undefined|NaN|\{|grafica\./, caso);
    suo.azione(); assert.deepEqual(p.aperte, [[false, id]], 'toccandolo si apre la sua pagina');
    // La freccia: per una meta da ogni parte, e mai sopra ai comandi
    const { raggio: r } = ASPETTO.quest.segui, mx = vx + vl / 2, my = vy + va / 2;
    for (let g = 0; g < 360; g += 15) {
      const f = b.postoFreccia({ x: mx + Math.cos(g * Math.PI / 180) * 3000, y: my + Math.sin(g * Math.PI / 180) * 3000 }), sua = f && { x: f.x - r, y: f.y - r, l: r * 2, a: r * 2 };
      assert.ok(f, `${caso}: nessun posto a ${g} gradi`);
      assert.ok(dentro(sua, { x: vx, y: vy, l: vl, a: va }), `${caso}: a ${g} gradi esce`);
      for (const q of c.schede) assert.ok(!siToccano(sua, q), `${caso}: a ${g} gradi la freccia tocca ${JSON.stringify(q)}`);
    }
    assert.ok(b.siVede(mx, my, 2)); assert.ok(!b.siVede(suo.x + suo.l / 2, suo.y + suo.a + 10, 2), 'il segno non sta sotto al riquadro'); assert.ok(!b.siVede(vx - 20, my, 2));
  }
});
test('durante un dialogo o una scena il riquadro non c\'è; se non si segue niente al suo posto resta l\'icona, che apre l\'elenco', () => {
  const senza = b => !b.comandi.tocchi.some(t => !t.bottone);
  for (const [l, a] of MISURE) {
    assert.ok(!senza(visto(partita(), l, a, true)));
    assert.ok(senza(visto(partita(), l, a, true, { dialogo: {} }))); assert.ok(senza(visto(partita(), l, a, true, { bloccato: 1 })));
    const p = partita(); p.quest.segue = false;
    const b = visto(p, l, a, true);
    assert.ok(senza(b)); assert.equal(b.obiettivo.meta, null);
    const icona = b.comandi.tocchi.find(t => t.tasto === 'quest'), lato = ASPETTO.quest.segui.icona;
    assert.deepEqual([icona.x, icona.l, icona.a], [4, lato, lato]);
    for (const q of b.comandi.schede) assert.ok((q.x === icona.x && q.y === icona.y) || !siToccano(q, icona));
    icona.azione(); assert.deepEqual(p.aperte, [[false, null]]);
    for (const come of [{ dialogo: {} }, { bloccato: 1 }]) assert.ok(!visto(p, l, a, true, come).comandi.tocchi.some(t => t.tasto === 'quest'));
  }
});
test('il quadretto c\'è finché c\'è una quest nuova, e durante una scena non si apre niente', () => {
  for (const [l, a] of MISURE) {
    const p = partita(), b = visto(p, l, a, false), apre = b => b.comandi.tocchi.find(t => t.tasto === 'quest').azione();
    assert.ok(b.obiettivo.nuove);
    apre(b); assert.deepEqual(p.aperte.pop(), [false, b.obiettivo.seguita.id]);
    b.bloccato = 1; apre(b); b.bloccato = 0; b.dialogo = {}; apre(b); assert.deepEqual(p.aperte, []);
    Quest.leggiTutte(p);
    assert.ok(!visto(p, l, a, false).obiettivo.nuove);
  }
});
test('la quest si rilegge quando può essere cambiata, non a ogni disegno', () => {
  const p = partita(), b = visto(p, 640, 360, false), prima = b.obiettivo;
  b.disegnaComandi(); assert.equal(b.obiettivo, prima);
  b.arriva('casa', 'porta'); b.disegnaComandi(); assert.notEqual(b.obiettivo, prima); assert.equal(b.obiettivo.meta.passaggio, 'borgo');
  const dopo = b.obiettivo;
  return b.scena(async () => { finite(1)(p.progressi); }).then(() => { assert.notEqual(b.obiettivo, dopo); assert.equal(b.obiettivo.seguita.id, 'zona.' + ZONE[1]); });
});
test('il segno non copre il fumetto di chi si ha davanti, e non si ridisegna se non si è mosso niente', () => {
  const p = partita(); p.quest.segue = 'negozio';
  const b = villaggio(p, 'negozio'), fatti = [], g = nome => ({ clear() { fatti.push(nome); } });
  Object.assign(b, { formato: ASPETTO.formati.orizzontale.disponi(640, 360), dito: { matches: false }, comandi: schermata('it', 640, 360, () => {}).cornice, faro: g('faro'), freccia: g('freccia'), disegni: [], cameras: { main: { x: 0, y: 0, zoom: 2, worldView: { x: -80, y: -34 } } } });
  b.esclama = (g, ...x) => { if (g === b.faro) b.disegni.push(x); }; b.disegnaFreccia = () => assert.fail('si vede già');
  b.disegnaComandi(); b.segnaMeta(0);
  const [m] = b.gente; assert.deepEqual(b.disegni, [[m.px, m.py - 25]]);
  fatti.length = 0; b.segnaMeta(10); assert.deepEqual(fatti, []);
  b.indicato = { x: m.px, y: m.py - 38 }; b.segnaMeta(20); assert.deepEqual(fatti, ['faro', 'freccia']); assert.equal(b.disegni.length, 1, 'tolto e non ridisegnato');
});

// --- In alto a destra: menu e mappa in piccolo (mappina.js) ----------------------
test('nell\'angolo c\'è la mappa, prima il menu con il solo ingranaggio; lingua e schermo intero non ci sono', () => {
  for (const [l, a] of MISURE) {
    const p = partita(), b = visto(p, l, a, false), alto = b.comandi.tocchi.filter(t => t.x > l / 2 && t.y < 40).sort((q, r) => r.x - q.x), [mappa, menu] = alto;
    assert.deepEqual(alto.map(t => t.tasto), ['mappa', 'menu']);
    assert.equal(mappa.x + mappa.l, l - 4); assert.equal(mappa.y, 4); assert.equal(menu.x + menu.l + 4, mappa.x);
    assert.ok(!b.comandi.scritte.some(q => ['Menu', 'IT', 'EN'].includes(q.t)));
    mappa.azione(); menu.azione(); assert.deepEqual(p.aperte.splice(0), ['mappa', 'menu']);
    b.bloccato = 1; mappa.azione(); menu.azione(); assert.deepEqual(p.aperte, []);
  }
});
test('la mappa in piccolo resta nel riquadro, con chi gioca e la meta, da ogni mappa e da ogni casella; e ogni lettera del terreno all\'aperto ha un colore', () => {
  const rett = [], g = { colore: null, clear() { rett.length = 0; return g; }, fillStyle(c) { assert.equal(typeof c, 'number'); g.colore = c; return g; }, fillRect(x, y, l, a) { rett.push({ x, y, l, a, colore: g.colore }); return g; } };
  for (const nuova of [TAPPE[0], TAPPE[2], TAPPE[5]]) for (const nome of aperte(nuova())) for (const [l, a] of [[360, 640], [1440, 760]]) {
    const b = visto(nuova(), l, a, false, { mappina: g }, nome), q = b.postoMappina(), { testo, oro } = ASPETTO.colori;
    for (const [x, y] of [[0, 0], [b.capo.x, b.capo.y], [b.mappa.terreno[0].length - 1, b.mappa.terreno.length - 1]]) {
      Object.assign(b.capo, { x, y }); b.vistaMappina = null; b.segnaMappina();
      assert.ok(rett.length > 10, nome);
      for (const r of rett) assert.ok(r.l > 0 && r.a > 0 && Number.isInteger(r.x) && Number.isInteger(r.y) && dentro(r, { x: q.x + 2, y: q.y + 2, l: q.l - 4, a: q.a - 4 }), `${nome} ${l}: ${JSON.stringify(r)}`);
      assert.equal(rett.at(-1).colore, testo); assert.equal(rett.filter(r => r.colore === oro).length, 1, `${nome}: la meta`);
      const prima = rett.length; b.segnaMappina(); assert.equal(rett.length, prima, 'non si ridisegna da ferma');
    }
  }
});
