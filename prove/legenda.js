// Le icone degli stati e la loro legenda: ogni stato ha icona e spiegazione, e tutto sta nel suo riquadro: node --test prove/legenda.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const ASPETTO = require('../grafica/aspetto.js'), R = creaRegole(DATI), avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), memoria = new Map();
const localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) };
const { Stati, Legenda, Glossario, Pannello } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'PIANI', 'Effetti', 'localStorage', 'Qte',
  ['mattoni.js', 'glossario.js', 'stati.js', 'legenda.js'].map(leggi).join('\n') + require('./pannello') + '; return { Stati, Legenda, Glossario, Pannello };')(ASPETTO, DATI, R.dati, R, TESTI, {}, { tocco: f => f() }, localStorage, { attesa: p => p.ulti || null });
const NOMI = { lui: 'Bartolomeo', lei: 'Maddalenaa', chierica: 'Maddalenaa', gladiatrice: 'Maddalenaa', assassino: 'Bartolomeo' }, eroi = Object.keys(DATI.personaggi), nemici = Object.keys(DATI.nemici);
const progressi = R.nuoviProgressi(), stato = R.iniziaRun(progressi, 1, false);
const tutti = [...Object.entries(ASPETTO.stati).flatMap(([gruppo, voci]) => Object.keys(voci).map(id => [gruppo, id])), ...Object.keys(ASPETTO.leggi).map(id => ['scena', id])];

function legenda(lingua, largo, alto, vista = [], nomi = NOMI) {
  const pezzi = [], schede = [], niente = () => {}, zona = () => ({ input: { enabled: true }, x: 0, y: 0, setPosition(x, y) { Object.assign(this, { x, y }); return this; }, setSize(l, a) { Object.assign(this, { l, a }); return this; } });
  const F = ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto);
  const partita = { lingua, progressi, stato, vista: new Map(vista.map((u, i) => [i, u])), nomeEroe: id => nomi[id], t: (k, v) => traduci(lingua, k, { ...nomi, ...v }) };
  const L = Object.assign(Object.create(Legenda.prototype), { scena: { formato: F }, pagina: 0, voluta: true, tasto: zona(), foglio: zona(), F, pezziSegnati: pezzi, schede, fondo: { setVisible: niente, fillStyle: niente, fillRect: niente }, pezzi: { setVisible: niente },
    pulisci() { pezzi.length = schede.length = 0; }, scheda(x, y, l, a) { schede.push({ x, y, l, a }); }, larga: t => [...t].reduce((k, c) => k + (avanza.get(c.charCodeAt(0)) || 0), 0),
    testo(x, y, t) { if (t) pezzi.push({ x, y, l: this.larga(t), a: 11, t }); }, icona(x, y, t) { pezzi.push({ x, y, l: 13, a: 13, t }); } });
  L.pannello = { partita, sfidato: () => vista.some(u => u.sfida), disegna: () => L.disegna(), cimaEroi: () => Infinity };   // cimaEroi: nessuno in scena, il foglio ha tutto il suo spazio
  return L;
}
const carico = { guscio: true, legame: 3, marchiato: 2, sbilanciato: 1, fuoco: 2, braci: 6, calore: 1, lastre: 2, scudo: 12000, esposto: 1, posa: 1, ferita: 900, maledetto: 2, tenacia: 2, inCarica: true, faseDue: true, barra: 1, sfida: 1 };
const feriti = new Map([[1, { lato: 'eroi', pv: 1, pvMax: 2 }]]);
const eroePieno = Object.fromEntries(Object.keys(ASPETTO.stati.eroi).map(id => [id, 2]));

test('ogni stato ha un\'icona che esiste e una spiegazione in tutte le lingue, con i suoi numeri', () => {
  for (const [gruppo, id] of tutti) {
    assert.ok(ASPETTO.icone.nomi.includes(Legenda.icona([gruppo, id])), id);
    for (const lingua of Object.keys(TESTI)) { const L = legenda(lingua, 640, 360), { righe } = L.voce([gruppo, id], 260); assert.doesNotMatch(righe.join(' '), /undefined|NaN|\{|\}/, `${lingua}: ${id}`); }
  }
  for (const lingua of Object.keys(TESTI)) for (const gruppo of ['nemici', 'eroi', 'scena']) assert.deepEqual(Object.keys(TESTI[lingua].grafica.legenda[gruppo]), Object.keys(ASPETTO.stati[gruppo]));
});
test('la stessa icona non vuol dire due cose diverse', () => {
  const usate = new Map();
  for (const [gruppo, id] of tutti) { const icona = Legenda.icona([gruppo, id]), prima = usate.get(icona); assert.ok(!prima || icona === 'scudo', `${icona}: ${prima} e ${id}`); usate.set(icona, id); }
});
test('ogni nemico e ogni eroe trovano le loro icone', () => {
  for (const tipo of nemici) for (const [id, numero] of Stati.nemico({ tipo, ...carico }, new Map([[1, { evocato: true, pv: 1 }]]))) { assert.ok(ASPETTO.stati.nemici[id], id); assert.equal(typeof numero, 'string'); }
  for (const [id, n] of Stati.eroe(eroePieno, true, feriti)) { assert.ok(ASPETTO.stati.eroi[id], id); assert.ok(n > 0); }
  assert.deepEqual(Stati.nemico({ tipo: 'scheletro' }, new Map()), []);
  assert.deepEqual(Stati.eroe({}, false, feriti), []);
  assert.deepEqual(['lui', 'lei', 'chierica'].map(id => Stati.eroe({ id, pv: 1 }, false, feriti, 40)), [[['spinta', 40]], [['spinta', 40]], []], 'le ferite caricano Promessa solo per John e Jane');
});
for (const [largo, alto] of [[640, 360], [851, 424], [1440, 760], [360, 640], [360, 653], [412, 915]]) for (const lingua of Object.keys(TESTI)) test(`legenda ${largo}x${alto} ${lingua}: niente esce, e nessuno stato si perde tra le pagine`, () => {
  const L = legenda(lingua, largo, alto, [...nemici.map(tipo => ({ tipo, lato: 'nemici', pv: 1, ...carico })), ...eroi.map(tipo => ({ tipo, lato: 'eroi', pv: 1, ...eroePieno }))]), viste = [];
  L.disegna();
  const [px, py, massimo, alta] = L.F.legenda.foglio;
  for (let i = 0; i < 40; i++) {
    const [bottone, foglio, giro] = L.schede;
    assert.ok(foglio.x >= px && foglio.x + foglio.l <= px + massimo && foglio.y >= py && foglio.y + foglio.a <= py + alta, JSON.stringify(foglio));
    assert.ok(giro.x + giro.l <= largo && giro.a === foglio.a && L.foglio.x + L.foglio.l >= giro.x + giro.l, 'la colonna che cambia pagina si vede e si tocca');
    for (const q of L.pezziSegnati) assert.ok([bottone, foglio, giro].some(r => q.x >= r.x && q.x + q.l <= r.x + r.l && q.y >= r.y && q.y + q.a <= r.y + r.a), `"${q.t}" esce`);
    assert.ok(L.pezziSegnati.some(q => q.t === `${i + 1}/${L.pagine.length}`));
    viste.push(...L.pagine[L.mostrata].voci.map(v => v.icona));
    L.gira();
    if (!L.mostrata) break;
  }
  assert.equal(L.aperta, true, 'dopo l\'ultima pagina torna la prima');
  assert.deepEqual(viste, L.presenti().map(Legenda.icona));
});
test('il tasto apre, passa le pagine e chiude; il pulsante apre e chiude soltanto', () => {
  const L = legenda('it', 640, 360, [{ tipo: nemici[0], lato: 'nemici', pv: 1, ...carico }]);
  L.disegna();
  for (let i = 1; i < L.pagine.length; i++) { L.avanti(); assert.equal(L.mostrata, i); }
  L.avanti(); assert.equal(L.aperta, false);
  L.avanti(); assert.equal(L.aperta, true); assert.equal(L.mostrata, 0);
  L.cambia(); assert.equal(L.aperta, false);
});
test('la pagina scelta non si perde quando per un momento il foglio si toglie o ha meno voci', () => {
  const L = legenda('it', 640, 360, [{ tipo: nemici[0], lato: 'nemici', pv: 1, ...carico }]), u = L.pannello.partita.vista.get(0), prima = { ...u };
  L.disegna(); L.gira(); assert.equal(L.mostrata, 1);
  L.pannello.partita.ulti = 'fuocoIncrociato'; L.disegna(); L.pannello.partita.ulti = null; L.disegna(); assert.equal(L.mostrata, 1);
  for (const k of Object.keys(carico)) delete u[k];
  L.disegna(); assert.equal(L.mostrata, 0);
  Object.assign(u, prima); L.disegna(); assert.equal(L.mostrata, 1);
});
test('leggi, pubblico, carte coperte e scudo hanno la loro voce finché si vedono', () => {
  const L = legenda('it', 640, 360, [{ tipo: 'lui', lato: 'eroi', pv: 1, scudo: 5 }]), { partita } = L.pannello;
  Object.assign(partita, { leggi: { attive: ['ozio'], prossime: ['parita', 'ozio'] }, nascosti: ['lui'], stato: R.iniziaRun({ ...progressi, completate: { ...progressi.completate, cripta: 1, fucina: 1 } }, 1, false, 'arena') });
  assert.deepEqual(L.presenti().map(([, id]) => id), ['scudo', 'ozio', 'parita', 'carte', 'pubblico']);
  assert.deepEqual(legenda('it', 640, 360, [{ tipo: 'lui', lato: 'eroi', pv: 1, scudo: 0 }]).presenti(), []);
});
// Ciò che le regole scrivono su chi combatte e non è uno stato da spiegare: chi è, i suoi numeri, il turno, a chi mira. Tutto il resto deve avere un'icona
const NON_STATI = new Set(['id', 'tipo', 'lato', 'livello', 'esperienza', 'effetto', 'energia', 'energiaMassima', 'pv', 'pvMax', 'ulti', 'pvPrima', 'basi', 'perUlti', 'ultima', 'attacco', 'velocita', 'energiaBase', 'intesaIniziale', 'curaLuce', 'curaPiu', 'scudoMassimo', 'riflesso', 'colpiForti', 'moltConto', 'inRosso', 'critico', 'critDanno', 'eccesso', 'attesa',
  'evocato', 'lettera', 'turni', 'mira', 'azione', 'aperto', 'resa', 'para', 'piuCure', 'rogoTurni', 'tipoCura', 'schema', 'scala', 'cupola', 'tolto', 'rinato', 'chiamati', 'giro', 'lati', 'coperto', 'storia', 'scartate', 'ricordi', 'vitaTolta',
  'sporco', 'crolla', 'risposto', 'risposta', 'strappi', 'da', 'seguito', 'rianimato']);   // vitaTolta: quanta vita massima manca fino a fine run a chi è stato non morto o è pallido. seguito, rianimato: chi colpisce dietro ai compagni e chi rimette in piedi l'hanno già fatto
const ALTRO_NOME = { scudo: { eroi: 'scudo', nemici: 'cupola' }, inCarica: 'carico', faseDue: 'fase2', lastre: 'vetro', tenacia: 'tenace', sfida: 'sfidato', traccia: 'tracciaFuoco', immune: 'immuneFisico', errori: 'regola', scoperto: 'togaGiu', serie: 'regola' };
test('ogni stato che le regole mettono addosso a qualcuno è nella legenda', () => {
  const senza = new Set(), A = creaRegole(DATI), regioni = Object.keys(DATI.regioni), noti = new Set(tutti.map(([, id]) => id));
  for (const regione of regioni) for (const gilda of [false, true]) for (const seme of [1, 2, 3]) {
    const p = A.nuoviProgressi();
    for (const id of regioni) p.completate[id] = 1;
    p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
    p.nodi = [...Object.keys(DATI.nodi), ...Object.keys(DATI.gilda.nodi)];
    for (const id of p.reclute.slice(seme, seme + 3)) A.scegliRecluta(p, id);
    const s = gilda ? A.iniziaGilda(p, seme, regione, require('./carica').seiGilda(DATI)) : A.iniziaRun(p, seme, false, regione);
    if (!s) continue;                         // nella Casa la gilda non entra
    for (let n = 0; A.inCorso(s) && n < 400; n++) {
      for (const u of [...s.eroi, ...s.nemici]) for (const [k, v] of Object.entries(u)) if (v && !NON_STATI.has(k)) { const nome = ALTRO_NOME[k]?.[u.lato] || ALTRO_NOME[k] || k; if (!noti.has(nome)) senza.add(k); }
      const u = ['avanza', 'azione'].includes(s.fase) && A.ultiAutomatica(s);
      if (u) A.lanciaUlti(s, u.ulti, u.bersaglio);
      else if (s.fase === 'avanza') A.avanza(s);
      else if (s.fase === 'azione') { const m = A.sceltaAutomatica(s); A.esegui(s, m.skill, m.bersaglio); }
      else if (s.fase === 'parata') A.risolviParata(s, A.parataAutomatica(s).esito);
      else if (s.fase === 'percorso') A.scegliStrada(s, 0);
      else if (s.fase === 'riposo') A.riposa(s, 'cura');
      else if (s.fase === 'lato') A.scegliLato(s, n % 2);
      else if (s.fase === 'dimentica') A.dimentica(s, A.daDimenticare(s).at(-1), s.eroi.at(-1).id);
      else A.scegliBuff(s, s.offerta[0]);
    }
  }
  assert.deepEqual([...senza], []);
});
test('oscuri e sacri si vedono solo se in squadra c\'è chi porta Blood Curse', () => {
  const prefica = ulti => new Map([[1, { id: 'prefica', tipo: 'prefica', lato: 'eroi', pv: 1, ulti }]]), indole = (tipo, ulti) => Stati.nemico({ tipo }, prefica(ulti)).map(([id]) => id).filter(id => ['oscuro', 'sacro'].includes(id));
  const visti = new Set();
  for (const tipo of nemici) {
    assert.deepEqual(indole(tipo, 'requiem'), []);
    assert.deepEqual(indole(tipo, 'bloodCurse'), DATI.nemici[tipo].indole ? [DATI.nemici[tipo].indole] : [], tipo);
    visti.add(DATI.nemici[tipo].indole);
  }
  assert.ok(visti.has('oscuro') && visti.has('sacro') && visti.has(undefined));
});
test('il sangue maledetto dice quanto toglie al prossimo turno, e radunato vale anche nella storia', () => {
  const stati = u => new Map(Stati.nemico({ tipo: 'scheletro', ...u }, new Map([[1, { tipo: 'lui', lato: 'eroi', pv: 1 }]])));
  assert.equal(stati({ sangue: [31, 12, 5, 5] }).get('sangue'), '31');
  assert.ok(!stati({ sangue: [] }).has('sangue'));
  assert.ok(stati({ radunato: 2 }).has('radunato') && !stati({ radunato: 0 }).has('radunato'));
});
test('un morale che finisce con un pezzo di turno si legge con un decimale solo, scritto come nella sua lingua', () => {
  const n = x => Object.fromEntries(Stati.eroe({ id: 'lui', pv: 1, sconforto: x }, false, feriti)).sconforto;
  assert.deepEqual([3, 3.45, 2.45, 0.45, 0.02, 0].map(n), [3, 3.5, 2.5, 0.5, 0.1, undefined]);
  for (const [lingua, scritto] of [['it', '3,5'], ['en', '3.5']]) {
    const L = legenda(lingua, 640, 360, [], {}), u = { id: 'lui', tipo: 'lui', lato: 'eroi', pv: 9, pvMax: 9, sconforto: 3.45 }, p = L.pannello.partita;
    Object.assign(p, { vista: new Map([['lui', u]]), nome: () => 'John', vitaNascosta: () => false, nomeMossa: () => '', descrivi: () => '', testoMossa: () => '', spinta: 0, cifra: x => traduci(lingua, 'numero', { n: Math.round(x * 100) / 100 }) });
    Object.assign(L.pannello, { ultiDi: () => null, insieme: () => false, inArrivo: () => 0 });
    assert.ok(L.vociDi(u, 260).some(v => v.nome.endsWith(` ${scritto}:`)), lingua);
  }
});
test('aperta e chiusa si ricordano, e senza stati resta solo il pulsante', () => {
  memoria.clear();
  assert.equal(Legenda.leggi(), undefined);
  const L = legenda('it', 640, 360);
  L.disegna();
  assert.equal(L.schede.length, 1); assert.equal(L.foglio.input.enabled, false);
  L.cambia(); assert.equal(Legenda.leggi(), false);
  L.cambia(); assert.equal(Legenda.leggi(), true);
  L.voluta = undefined;
  assert.equal(L.aperta, true);
  L.scena.formato = ASPETTO.formati.verticale.disponi(360, 640);
  assert.equal(L.aperta, false, 'in verticale stretto parte chiusa: coprirebbe il party');
});
test('con il richiamo di una ulti il foglio si toglie, poi torna, e il tasto non la chiude', () => {
  const L = legenda('en', 640, 360, [{ tipo: 'scheletro', lato: 'nemici', pv: 1, marchiato: 1 }]);
  L.disegna(); assert.equal(L.foglio.input.enabled, true);
  L.pannello.partita.ulti = 'fuocoIncrociato';
  L.avanti(); L.disegna(); assert.equal(L.foglio.input.enabled, false); assert.equal(L.aperta, true);
  L.pannello.partita.ulti = null;
  L.disegna(); assert.equal(L.foglio.input.enabled, true);
});
test('le spiegazioni sono corte: con i nomi di partenza poche vanno a capo, e mai oltre due righe', () => {
  for (const lingua of Object.keys(TESTI)) {
    const L = legenda(lingua, 640, 360, [], {}), righe = s => L.voce(s, L.F.legenda.foglio[2] - ASPETTO.legenda.bordo * 2 - ASPETTO.legenda.icona).righe;   // 640x360 è anche 1920x1080, a schermo intero
    for (const s of tutti) assert.ok(righe(s).length < 3, `${lingua}: ${s[1]}`);
    const lunghe = tutti.filter(s => righe(s).length > 1).map(([, id]) => id);
    assert.ok(lunghe.length <= 7, `${lingua}: ${lunghe}`);
  }
});
test('lo stesso disegno su un nemico e su un personaggio ha due voci', () => {
  const L = legenda('it', 640, 360, [{ tipo: 'guardiano', lato: 'nemici', pv: 1 }, { tipo: 'scheletro', lato: 'nemici', pv: 1, evocato: true }, { tipo: 'lui', lato: 'eroi', pv: 1, guardia: 1 }]);
  assert.deepEqual(L.presenti(), [['nemici', 'difesa'], ['nemici', 'scorta'], ['eroi', 'guardia']]);
});

test('icone: nel foglio ce n\'è una per ogni nome, nello stesso ordine', () => {
  const png = fs.readFileSync(path.join(__dirname, '../grafica', ASPETTO.icone.foglio));
  assert.equal(png.readUInt32BE(16), ASPETTO.icone.nomi.length * ASPETTO.icone.largo, 'una in più o in meno sposta tutte quelle dopo');
});

// Ciò che sta sopra ai personaggi: gli stati, in una o più strisce, e che cosa sta per succedere a ognuno. Le scritte vere di targhe.js, in punti dello schermo
const AVVISI = { niente: {}, cade: { inPericolo: true }, aiuto: { aiuto: true }, male: { aiuto: true, male: true }, spostato: { mosso: true }, tutto: { aiuto: true, mosso: true } };
function sopra(L, squadra, quantiStati, targhe) {
  const { F } = L, P = L.pannello, { partita: p } = P, chi = Object.keys(ASPETTO.stati.eroi).filter(id => !['sfidato', 'unione', 'votiva', 'spinta'].includes(id)).slice(0, quantiStati);
  const attori = new Map(squadra.map(([id, [x, y]]) => [id, { casa: { x, y }, a: ASPETTO.unita[id] }])), nemico = { id: 'n', tipo: 'scheletro', lato: 'nemici', pv: 1, marchiato: 1, fuoco: 2, braci: 3 };
  Object.assign(p, { vista: new Map([nemico, ...squadra.map(([id]) => ({ id, tipo: id, lato: 'eroi', pv: 1, scudo: 5, ...Object.fromEntries(chi.map(k => [k, 1])) }))].map(u => [u.id, u])), stato: { ...stato, eroi: squadra.map(([id]) => ({ id, tipo: id, perUlti: [] })) }, spinta: 0, cifra: String, nomeMossa: id => id });
  L.pannello = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato: F, attori, add: { image: () => ({ setOrigin() { return this; } }) } }, larga: L.larga, sfidato: () => false, angoli() {}, freccia() {}, daLeggere: () => null, inVista: () => Array(targhe).fill({}), disegna: () => L.disegna() });
  return ({ inPericolo, aiuto, male, mosso }) => {
    const testo = p.t('ui.curaScudo', { cura: 1248, scudo: 128 }), ids = squadra.map(([id]) => id), pezzi = [];
    Object.assign(p, { inPericolo: new Set(inPericolo ? ids : []), aiuti: () => new Map(aiuto ? ids.map(id => [id, { mirabile: !male, male, testo }]) : []), spostamenti: () => new Map(mosso ? ids.map(id => [id, { verso: -1, posti: 2 }]) : []) });
    for (const [id, { casa, a }] of attori) {
      L.pannello.scheda = (x, y, l, alta) => pezzi.push({ id, x: casa.x + x - F.inquadra[0], y: casa.y + y - F.inquadra[1], l, a: alta });
      L.pannello.targaEroe(p.vista.get(id), { g: {}, pezzi: { add() {} } }, () => {}, a.piedi[1], casa.x);
    }
    return pezzi;
  };
}
const squadre = F => [...[2, 3, 4, 5].map(n => Object.entries(F.posti.eroi).filter(([id]) => n > 4 || id !== 'quinto').slice(0, n).map(([id, posto]) => [id === 'quinto' ? 'assassino' : id, posto])), ...[ids => ids.slice(0, DATI.gilda.massimo), ids => ids.slice(-DATI.gilda.massimo)].map(sei => sei(Object.keys(DATI.gilda.personaggi)).map((id, i) => [id, F.posti.sei[i]]))];
for (const [largo, alto] of [[640, 360], [667, 375], [780, 360], [851, 424], [1440, 760]]) for (const lingua of Object.keys(TESTI)) test(`${largo}x${alto} ${lingua}: il foglio non copre ciò che sta sopra ai personaggi, e non cambia misura con la mossa sotto al mouse`, t => {
  const L = legenda(lingua, largo, alto), sguardo = 6;   // di quanto la stanza si sposta di lato
  const { valori } = Glossario, numeri = valori.call(Glossario, L.pannello.partita);
  Glossario.valori = () => numeri;            // qui sono sempre gli stessi, e rifarli a ogni voce prenderebbe minuti
  t.after(() => { Glossario.valori = valori; });
  for (const squadra of squadre(L.F)) for (const targhe of [0, 1, 2]) for (const stati of [0, 1, 3, 4, 6, 8]) {
    const disegna = sopra(L, squadra, stati, targhe), caso = `in ${squadra.length}, ${targhe} targhe, ${stati} stati`, misure = new Set();
    for (const [nome, avviso] of Object.entries(AVVISI)) {
      const pezzi = disegna(avviso), viste = [];
      L.pagina = 0; L.disegna();
      for (let i = 0; L.riquadro && i < L.pagine.length; i++, L.gira()) {
        const [x, y, l, a] = L.riquadro;
        for (const q of pezzi) assert.ok(x + l + sguardo <= q.x || q.x + q.l + sguardo <= x || y + a <= q.y || q.y + q.a <= y, `${caso}, ${nome}: il foglio finisce a ${y + a} e copre ${q.id}, che comincia a ${q.y}`);
        viste.push(...L.pagine[L.mostrata].voci.flatMap(v => v.righe));
      }
      if (L.riquadro) assert.deepEqual(viste, L.presenti().flatMap(s => L.voce(s, L.F.legenda.foglio[2] - ASPETTO.legenda.bordo * 2 - ASPETTO.legenda.icona).righe), `${caso}: nessuna riga si perde tra le pagine`);
      misure.add(JSON.stringify([L.riquadro, L.pagine.length]));
    }
    assert.equal(misure.size, 1, `${caso}: il foglio balla`);
    if (targhe < 2 && stati < 7 && squadra.length < 6) assert.ok(L.riquadro, `${caso}: con due strisce di stati c'è ancora posto per una voce`);
  }
});
test('dove non sta nemmeno una riga resta il pulsante, che lo dice quando la si apre', () => {
  const L = legenda('it', 640, 360), detti = [], disegna = sopra(L, squadre(L.F).at(-1), 8, 2), { partita: p } = L.pannello;
  disegna({});
  p.dico = f => detti.push(f());
  L.disegna();
  assert.equal(L.schede.length, 1); assert.equal(L.foglio.input.enabled, false); assert.equal(L.aperta, true);
  L.avanti(); assert.equal(L.aperta, false); assert.deepEqual(detti, []);
  L.avanti(); assert.equal(L.aperta, true); assert.deepEqual(detti, [TESTI.it.grafica.legenda.senzaPosto]);
  L.cambia(); p.scelta = 'fendente'; L.cambia(); assert.equal(detti.length, 1, 'la descrizione della mossa scelta resta');
});
