// La zona 10, il villaggio vuoto: forza uguale per tutti, critici a contatore, i due lati, le porte, ciò che si dimentica e chi si riporta a casa. node --test prove/casa.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), { mappaDi, caselleChiuse } = require('../grafica/mappe.js');
const D = R.dati, Z = DATI.regioni.casa, ids = Object.keys(DATI.regioni), COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'], lingue = Object.keys(TESTI), MISURE = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]];
const { Partitura } = Object.assign(global, require('../grafica/brani.js'), require('../grafica/sintesi.js')), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');

function progressi(fuori = 'assassino', p = R.nuoviProgressi()) {
  for (const id of ids.slice(0, ids.indexOf('casa'))) p.completate[id] = 1;
  p.reclute = [...COMPAGNI];
  for (const id of COMPAGNI) if (id !== fuori) assert.ok(R.scegliRecluta(p, id), id);
  p.scelte.storia[Z.posti] = ['pietra', 'fuochista'];   // qui si entra in quattro
  return p;
}
const nuova = (seme = 1, fuori, p = progressi(fuori)) => R.iniziaRun(p, seme, false, 'casa');
const sana = s => { for (const e of s.eroi) if (e.pv > 0 && !e.preso) e.pv = e.pvMax; };
// Un passo della run. scelte: che cosa fare a ogni lato, porta, parata e cosa da dimenticare
function passo(s, { lato = () => 0, porta = () => 0, parata = () => 'perfetta', via = s => [R.daDimenticare(s)[0], s.eroi.at(-1).id], forte = false } = {}) {
  if (forte) for (const n of s.nemici) n.pv = Math.min(n.pv, Math.round(n.pvMax * 0.2));
  if (s.fase === 'percorso') { assert.ok(R.scegliStrada(s, porta(s))); return []; }
  if (s.fase === 'lato') return R.scegliLato(s, lato(s));
  if (s.fase === 'dimentica') { assert.ok(R.dimentica(s, ...via(s))); return []; }
  if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[0]); return []; }
  if (s.fase === 'riposo') { R.riposa(s, 'cura'); return []; }
  if (s.fase === 'parata') return R.risolviParata(s, parata(s));
  if (s.fase === 'avanza') return R.avanza(s);
  const m = R.sceltaAutomatica(s);
  return R.esegui(s, m.skill, m.bersaglio);
}
function finoA(s, basta, scelte = {}) {
  const ev = [];
  for (let i = 0; i < 20000 && R.inCorso(s) && !basta(s); i++) { sana(s); ev.push(...(passo(s, scelte) || [])); }
  assert.ok(basta(s), `fermi al piano ${s.piano}, ${s.fase}`);
  return ev;
}
const alPiano = (piano, seme, scelte = {}, fuori) => { const s = nuova(seme, fuori); s.visti = finoA(s, x => x.piano === piano && ['lato', 'riposo'].includes(x.fase), { forte: true, ...scelte }); return s; };

// --- Solo la bravura ---
test('chi non ha comprato niente entra forte come chi ha comprato tutto', () => {
  const povero = progressi(), ricco = progressi();
  for (const id in ricco.gear) ricco.gear[id] = R.livelloMassimo(ricco, id);
  ricco.nodi = Object.keys(DATI.nodi); Object.assign(ricco, { oro: 1e7, essenza: 1e6 });
  for (const id of COMPAGNI.slice(0, 4)) assert.deepEqual(['arma', 'armatura'].map(k => R.corredoDi(povero, 'casa', id)[k] !== undefined), [true, true], id);
  const forza = p => nuova(3, null, p).eroi.map(({ id, attacco, pvMax, livello }) => ({ id, attacco, pvMax, livello }));
  ricco.corredo = Object.fromEntries(R.squadra(povero).map(id => [id, { ...R.corredoDi(povero, 'casa', id) }])); povero.corredo = structuredClone(ricco.corredo);
  assert.deepEqual(forza(povero), forza(ricco));
  assert.ok(povero.nodi.length === 0 && Object.values(povero.gear).every(n => n <= 1), 'fuori resta tutto com\'era');
});
test('si può portare qualunque arma, anche mai comprata, e la scelta si salva', () => {
  const p = progressi(), prima = nuova(1, null, p).eroi[0].attacco;
  for (const eroe of R.squadra(p)) for (const slot of ['arma', 'armatura']) assert.ok(R.perCorredo('casa', eroe, slot).length > (slot === 'arma' ? 1 : 0), eroe);
  assert.ok(R.scegliCorredo(p, 'casa', 'cannone') || R.perCorredo('casa', 'lui', 'arma').some(id => R.scegliCorredo(p, 'casa', id)));
  const scelta = R.corredoDi(p, 'casa', 'lui').arma, letto = R.leggiSalvataggio(R.scriviSalvataggio(p));
  assert.equal(R.corredoDi(letto.progressi || letto, 'casa', 'lui').arma, scelta);
  assert.ok(prima > 0);
});
test('il critico si sa prima: ogni colpo aggiunge la sua probabilità, e a 100 è sicuro', () => {
  let sicuri = 0, normali = 0;
  for (const seme of [1, 2, 3]) {
    const s = nuova(seme);
    for (let i = 0; i < 900 && R.inCorso(s) && s.piano < 5; i++) {
      sana(s);
      if (s.fase !== 'azione') { passo(s); continue; }
      const m = R.sceltaAutomatica(s), eroe = s.eroi.find(e => e.id === s.attore), n = R.unita(s, m.bersaglio), colpisce = n?.lato === 'nemici' && DATI.skill[m.skill].molt, sicuro = R.saraCritico(s, eroe, n);
      const primo = R.esegui(s, m.skill, m.bersaglio).find(e => e.tipo === 'danno' && e.id === m.bersaglio);
      if (!colpisce || !primo) continue;
      assert.equal(!!primo.critico, sicuro, `${m.skill}, conto ${R.contoCritico(s, eroe)}`);
      sicuro ? sicuri++ : normali++;
    }
  }
  assert.ok(sicuri > 40 && normali > 5, `${sicuri} ${normali}`);
});
test('la gilda non entra, e nei Sotterranei e nel cimitero questa zona non c\'è', () => {
  const p = progressi();
  assert.equal(R.iniziaGilda(p, 1, 'casa', require('./carica').seiGilda(DATI)), null);
  p.completate.casa = 1; for (const id in p.vinti) p.vinti[id] = 1;
  assert.notEqual(R.regioneOndate(p), 'casa');
  assert.ok(!R.tombe.includes('padrona') && !R.tombe.includes('postino'));
});

// --- Il Bivio ---
test('il lato lasciato indietro cresce del 25% a round, fino al doppio, e torna normale dopo che lo si è scelto', () => {
  const s = nuova(4), visti = [];
  finoA(s, x => x.fase === 'lato');
  for (let i = 0; i < 6; i++) { for (const n of s.nemici) n.pv = n.pvMax; R.scegliLato(s, i === 5 ? 1 : 0); visti.push([...s.bivio.peso]); finoA(s, x => { for (const n of x.nemici) n.pv = n.pvMax; return x.fase === 'lato'; }); }
  assert.deepEqual(visti, [[0, 1], [0, 2], [0, 3], [0, 4], [0, 4], [1, 0]]);
  assert.equal(R.piuLato(s, 1) - 1, R.cresce(s)); assert.equal(R.piuLato(nuova(4), DATI.generali.bivio.massimo), 2);
  assert.equal(R.scegliLato(s, 2), null);
});
test('ogni nemico ha due mosse diverse, e fa quella del lato scelto', () => {
  let provate = 0;
  for (let seme = 1; seme <= 12; seme++) {
    const s = nuova(seme), lato = seme % 2;
    finoA(s, x => x.fase === 'lato');
    const attese = Object.fromEntries(s.nemici.map(n => { assert.notEqual(n.lati[0], n.lati[1], n.tipo); return [n.id, n.lati[lato]]; }));
    for (const n of s.nemici) n.pv = n.pvMax;
    const ev = [...R.scegliLato(s, lato)];
    ev.push(...finoA(s, x => { for (const n of x.nemici) n.pv = n.pvMax; return x.fase === 'lato'; }));
    for (const e of ev) if (e.tipo === 'azioneNemico' && attese[e.id]) { assert.equal(e.azione, attese[e.id]); delete attese[e.id]; provate++; }
  }
  assert.ok(provate > 15, provate);
});
test('quello che si legge prima di scegliere è quello che si vede sopra ai nemici dopo la scelta', () => {
  let danni = 0;
  for (let seme = 1; seme <= 15; seme++) for (const lato of [0, 1]) {
    const s = nuova(seme);
    finoA(s, x => x.piano === 1 + seme % 4 && x.fase === 'lato', { forte: true });
    const copia = JSON.stringify(s), prima = R.previsioniLato(s, lato);
    assert.equal(JSON.stringify(s), copia, 'guardare non cambia niente');
    assert.deepEqual(Object.keys(prima).sort(), R.vivi(s.nemici).map(n => n.id).sort());
    R.scegliLato(s, lato);
    const dopo = R.previsioni(s);
    for (const id in prima) if (prima[id].colpi && dopo[id]?.colpi) { assert.equal(prima[id].azione, dopo[id].azione); assert.deepEqual(prima[id].colpi.map(c => [c.id, c.danno]), dopo[id].colpi.map(c => [c.id, c.danno]), prima[id].azione); danni++; }
  }
  assert.ok(danni > 20, danni);
});
test('il gear che arriva dopo la vittoria non conta dentro: Casa resta uguale per tutti', () => {
  const p = progressi(), q = progressi();
  q.completate.casa = 1;
  for (const id in q.gear) q.gear[id] = DATI.gear[id].livelli.length;
  assert.ok(Object.values(DATI.gear).every(g => g.livelli.at(-1).dopo === 'casa'));
  const forza = x => R.iniziaRun(x, 1, false, 'casa').eroi.map(e => [e.id, e.attacco, e.pvMax]);
  assert.deepEqual(forza(q), forza(p));
});
test('i colpi forti si fermano a mano anche senza Elio', () => {
  let perfette = 0, fallite = 0;
  for (let seme = 1; seme <= 25; seme++) for (const esito of ['perfetta', 'fallita']) {
    const s = nuova(seme);
    try { finoA(s, x => x.fase === 'parata', { lato: () => seme % 2 }); } catch { continue; }
    assert.ok(s.parata.mano); assert.equal(R.posizioneParata(s.parata, 0) !== null, true);
    const prima = s.eroi.map(e => e.pv + (e.scudo || 0)), ev = R.risolviParata(s, esito), mio = ev.find(e => e.tipo === 'esitoMano');
    assert.equal(mio.esito, esito);
    const persi = mio.chi.reduce((t, id) => { const k = s.eroi.findIndex(e => e.id === id); return t + prima[k] - s.eroi[k].pv - (s.eroi[k].scudo || 0); }, 0);
    esito === 'perfetta' ? (assert.equal(persi, 0), perfette++) : (assert.ok(persi > 0), fallite++);
  }
  assert.ok(perfette > 5 && fallite > 5, `${perfette} ${fallite}`);
});

// --- Le porte ---
test('dietro ogni porta c\'è proprio quello che c\'era scritto', () => {
  for (const seme of [1, 2, 3]) for (const quale of [0, 1]) {
    const s = nuova(seme);
    finoA(s, x => x.piano === 5 && x.fase === 'lato', { forte: true, porta: s => {
      const strade = R.stradeAperte(s);
      assert.equal(strade.length, 2);
      const { fila, buff } = strade[quale], prossimo = s.piano + 1;
      (s.promesse ??= []).push([prossimo, fila, buff]);
      return quale;
    }, lato: s => { const p = s.promesse?.at(-1); if (p && p[0] === s.piano && !p.visto) { p.visto = true; assert.deepEqual(s.nemici.map(n => n.tipo), p[1]); } return 0; } });
    assert.equal(s.promesse.length, 4);
    for (const [, , buff] of s.promesse.slice(0, 4)) assert.ok(s.buff.includes(buff) || s.buff.some(b => b.id === buff), buff);
  }
});

// --- Dimenticare ---
test('tre cose da dimenticare dopo i piani 3, 5 e 8, mai due volte la stessa, e al boss tornano tutte', () => {
  const cose = ['compagno', 'ulti', 'buff', 'riposo'];
  for (const tenuta of cose) {
    const fila = cose.filter(c => c !== tenuta), dove = [], s = alPiano(10, 7, { via: s => { dove.push(s.piano); assert.ok(!s.dimenticati.some(x => x.cosa === fila[s.dimenticati.length])); return [fila[s.dimenticati.length], 'fuochista']; } });
    assert.deepEqual(dove, Z.dimentica);
    assert.deepEqual(s.dimenticati.map(x => x.cosa), fila);
    assert.equal(s.eroi.some(e => e.id === 'fuochista'), tenuta === 'compagno');
    if (tenuta !== 'ulti') assert.equal(R.ultiAutomatica({ ...s, energia: 1e3 }), null);
    const ev = finoA(s, x => x.nemici.some(n => n.barra === 2), { forte: true }), ricordi = ev.find(e => e.tipo === 'ricordi');
    assert.deepEqual([...ricordi.cose].sort(), [...fila].sort(), tenuta);
    assert.equal(ev.some(e => e.tipo === 'ritrovato'), tenuta !== 'compagno');
  }
});
test('dopo il guardiano si riparte dal piano 6, e ciò che si è dimenticato resta dimenticato', () => {
  const p = progressi(), s = R.iniziaRun(p, 9, false, 'casa');
  finoA(s, x => x.piano === 6 && x.fase === 'lato', { forte: true, via: s => [['ulti', 'compagno'][s.dimenticati.length], 'fuochista'] });
  R.incassa(p, s);
  assert.equal(p.ripartenza.regione, 'casa');
  const di = R.iniziaRun(p, 10, true, 'casa');
  assert.deepEqual(di.dimenticati.map(x => x.cosa), ['ulti', 'compagno']);
  assert.ok(!di.eroi.some(e => e.id === 'fuochista'));
});
test('la Padrona ripete nell\'ultima barra, nello stesso ordine, i lati scartati nella prima', () => {
  const s = alPiano(10, 3);
  let giri = 0;
  const lei = x => x.nemici.find(n => n.tipo === 'padrona'), scelti = [];
  const ev = finoA(s, x => { const n = lei(x); n.pv = (n.barra === 1 && giri < 5) || n.barra === 3 ? n.pvMax : Math.min(n.pv, 1000); return n.barra === 3; }, { lato: x => [0, 1, 1, 0, 1][giri++ % 5] });
  const storia = lei(s).storia.map(x => x.lato);
  for (const e of [...s.visti.slice(s.visti.findLastIndex(e => e.tipo === 'bivio')), ...ev]) if (e.tipo === 'lato') scelti.push(e.lato);   // anche i lati che lei pretende
  assert.ok(storia.length >= 4, storia.length);
  assert.deepEqual(storia, scelti.slice(0, storia.length).map(l => 1 - l), 'si segna gli scartati');
  let ripetuti = 0;
  for (let i = 0; i < 3000 && lei(s).giro <= storia.length + 2; i++) {
    lei(s).pv = lei(s).pvMax = 1e9; for (const e of s.eroi) if (e.pv > 0) e.pvMax = 1e7; sana(s);   // qui conta l'ordine dei lati, non chi vince
    for (const e of passo(s) || []) if (e.tipo === 'bivio' && e.imposto !== null) { assert.equal(e.imposto, storia[(lei(s).giro - 1) % storia.length], `giro ${lei(s).giro}`); ripetuti++; }
  }
  assert.ok(ripetuti > storia.length, ripetuti);
});
test('una run intera si salva e si riprende in ogni momento, e finisce', () => {
  const p = progressi();   // in Casa si arriva da liberati: in cinque, con il turno in due
  R.lasciaRecluta(p, 'fuochista'); p.liberato = 'lei';
  const s = R.iniziaRun(p, 5, false, 'casa'), fasi = new Set();
  assert.equal(s.eroi.length, 5);
  for (let i = 0; i < 20000 && R.inCorso(s); i++) {
    sana(s);
    if (!fasi.has(s.fase + s.piano)) { fasi.add(s.fase + s.piano); R.incassa(p, s); const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)); assert.deepEqual(letto?.run, structuredClone(JSON.parse(JSON.stringify(s))), s.fase + ' ' + s.piano); }
    passo(s, { forte: true, lato: () => i % 2 });
  }
  assert.equal(s.fase, 'vittoria');
  R.incassa(p, s);
  assert.equal(p.completate.casa, 1);
});

// --- Chi si riporta a casa ---
test('una persona a vittoria, e la scelta resta nel salvataggio', () => {
  const p = progressi();
  assert.deepEqual(R.daRiportare(p), []);
  assert.ok(!R.riporta(p, 'tamburo'));
  p.completate.casa = 1;
  assert.equal(R.daRiportare(p).length, 3);
  assert.ok(R.riporta(p, 'tamburo'));
  assert.deepEqual(R.daRiportare(p), [], 'per la seconda serve un\'altra vittoria');
  p.completate.casa = 2;
  assert.ok(!R.daRiportare(p).includes('tamburo') && !R.riporta(p, 'tamburo') && R.riporta(p, 'fratello'));
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p));
  assert.deepEqual((letto.progressi || letto).tornati, ['tamburo', 'fratello']);
});
test('al villaggio chi torna si vede, si raggiunge e ha da dire, e chi lo aspettava se ne accorge', () => {
  const chi = { fratello: ['borgo', 'fratello'], tamburo: ['borgo', 'tamburina'], stivali: ['gilda', 'scalzo'] };
  assert.deepEqual(Object.keys(chi).sort(), [...R.riportabili].sort());
  for (const [torna, [nome, id]] of Object.entries(chi)) {
    assert.ok(!mappaDi(nome, 5, 2).gente.some(g => g.id === id));
    const m = mappaDi(nome, 5, 2, [torna]), g = m.gente.find(g => g.id === id), chiuse = caselleChiuse(m), arrivo = Object.values(m.arrivi)[0], viste = new Set([arrivo.slice(0, 2).join()]), coda = [arrivo];
    assert.ok(g, id); assert.ok(ASPETTO.borgo.passi[id], id);
    for (const [x, y] of coda) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + dx, y + dy].join(); if (!viste.has(k) && !chiuse.has(k) && x + dx >= 0 && y + dy >= 0 && x + dx < 40 && y + dy < 40) { viste.add(k); coda.push([x + dx, y + dy]); } }
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => viste.has([g.x + dx, g.y + dy].join())), `${id} non si raggiunge`);
    for (const lingua of lingue) { const { gente } = TESTI[lingua].grafica; assert.ok(gente[id].frasi[0].length > 1); assert.ok(Object.values(gente).some(x => x.dopo?.[torna]?.length > 1), torna); }
  }
  assert.ok(!mappaDi('borgo', 5, 2, ['tamburo']).oggetti.some(o => o.tipo === 'sgabello'), 'lo sgabello non è più vuoto');
});

// --- Come si vede ---
function pagina(luogo, lingua, largo, alto, prepara = () => {}, s = nuova(2)) {
  const S = schermata(lingua, largo, alto, S => S[luogo](S.corpo, S.partita)), p = S.partita;
  progressi('assassino', p.progressi);
  Object.assign(p, { stato: s, vista: new Map([...s.eroi, ...s.nemici].map(u => [u.id, { ...u }])), eventi: [], detto: () => '', piano() {}, incassa: x => x, dico(f) { this.detto = f; }, riproduci(ev) { this.eventi.push(ev); }, schermate: S });
  Object.assign(S, { regioneScelta: 'casa', chiudi() { S.luogo = null; }, vai(l) { S.luogo = l; } });
  prepara(p, s);
  S.rifai();
  return S;
}
const tutto = S => [...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ');
test('le pagine nuove stanno dentro allo schermo, in ogni lingua e misura', () => {
  const lato = () => { const s = nuova(2); finoA(s, x => x.piano === 3 && x.fase === 'lato', { forte: true }); return s; }, boss = () => { const s = alPiano(10, 3); s.nemici[0].storia = Array.from({ length: 14 }, (_, i) => ({ giro: i, lato: i % 2 })); return s; };
  const casi = [['percorso', () => nuova(2)], ['lato', lato], ['lato', () => alPiano(5, 3)], ['lato', boss], ['dimentica', () => { const s = nuova(2); finoA(s, x => x.fase === 'dimentica', { forte: true }); return s; }], ['dimenticaChi', lato], ['corredo', lato], ['riporta', lato, p => { p.progressi.completate.casa = 1; }]];
  for (const [luogo, stato, prepara] of casi) { const s = stato(); for (const lingua of lingue) for (const [largo, alto] of MISURE) {
    const S = pagina(luogo, lingua, largo, alto, prepara, s), dove = `${luogo}, ${lingua} ${largo}x${alto}`;
    assert.doesNotMatch(tutto(S), /undefined|NaN|\{|\}|grafica\./, dove);
    assert.ok(S.corpo.scritte.length > 3, dove);
    for (const q of S.corpo.scritte) {
      assert.ok(q.x >= S.corpo.x && q.x + q.l <= S.corpo.x + S.corpo.largo, `${dove}: "${q.t}" esce`);
      const r = S.corpo.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a);
      if (r) assert.ok(dentro(q, r), `${dove}: "${q.t}" esce dal suo riquadro`);
    }
  } }
});
test('in questa zona Auto non si accende', () => {
  const S = pagina('percorso', 'it', 640, 360), p = S.partita;
  p.auto = false; p.salvaScelte = () => {}; p.cambiaAuto();
  assert.equal(p.auto, false); assert.equal(p.detto(), p.t('grafica.casa.senzaAuto'));
});
test('un piano che comincia senza pagine in mezzo rifà la stanza', async () => {
  const s = alPiano(5, 3), S = pagina('lato', 'it', 640, 360, () => {}, s), p = S.partita;
  let rifatta = 0;
  Object.assign(p, { occupato: false, giro: 0, inScena: 4, piano() { rifatta++; } }); p.stanza.pausa = async () => {};
  await p.ciclo();
  assert.equal(rifatta, 1);
});
test('a ogni cosa dimenticata il villaggio vuoto perde uno strumento e una parte delle luci, e la Padrona li ha tutti', () => {
  const quanti = (id, v) => { const { note, colpi } = Partitura.leggi(id, v); return new Set([...note.map(n => n.suono), ...colpi.map(c => c.tipo)]).size; };
  assert.deepEqual([undefined, 1, 2, 3].map(v => quanti('vuoto', v)), [5, 4, 3, 2]);
  assert.ok(quanti('bossVuoto') > 5);
  const luce = n => parseInt(ASPETTO.ambienti['casa' + n].buio.slice(1, 3), 16);
  assert.ok(luce('') > luce(1) && luce(1) > luce(2) && luce(2) > luce(3));
  for (const strato of ASPETTO.sfondo.slice(0, 2)) for (const n of ['', 1, 2, 3]) assert.ok(strato.fogli['casa' + n], n);
});
test('John e Jane si dicono che la tavola era per due, e la pagina dice che era per uno', () => {
  for (const lingua of lingue) {
    const { grafica } = TESTI[lingua];
    assert.equal(grafica.scene.padrona.length, ASPETTO.borgo.scene.padrona.length);
    assert.match(grafica.scene.padrona.join(' '), lingua === 'it' ? /[Pp]er due/ : /[Ff]or two/); assert.match(grafica.casa.riporta.casa, lingua === 'it' ? /per uno/ : /for one/);
  }
  assert.match(leggi('borgo.js'), /completate\.casa > 0 \? 'padrona'/);
});
