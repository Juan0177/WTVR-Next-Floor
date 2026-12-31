// La pagina delle quest: tutto si legge e niente esce dal suo posto, si sceglie quale seguire, e dalla pausa si torna alla pausa: node --test prove/pagina-quest.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, Quest, Partita, Controller, schermata, dentro } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI), ZONE = Object.keys(D.regioni), copia = x => JSON.parse(JSON.stringify(x));
const FORMATI = [[640, 360], [851, 424], [960, 540], [1440, 760], [360, 640], [390, 844], [412, 747], [541, 981]], TUTTE_SCENE = [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate], PERSI = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id));
global.document = { fullscreenEnabled: true };
global.schermoIntero = () => {};
global.Suono = { PASSO: 5, livello: () => 60, volume() {} };

const finite = fino => p => { for (const id of ZONE.slice(0, ZONE.indexOf(fino) + 1)) { p.completate[id] = 1; for (const c of Quest.capiDi(id)) { p.vinti[c] = 1; p.bestiario.volte[c] = 1; } } };
// Chi comincia, chi è a metà, chi ha un rapito da riprendere, e chi ha fatto tutto quello che c'è
const metà = p => { finite('tribunale')(p); Object.assign(p, { reclute: PERSI, essenza: 500, oro: 5000, gilda: ['vera'].filter(id => id in DATI.gilda.personaggi), quest: 1, prove: 2 }); };
function tutto(p) {
  finite('mezzanino')(p); for (const id of ZONE) p.completate[id] = 1;
  Object.assign(p, { reclute: PERSI, oro: 1e9, essenza: 1e9, gilda: Object.keys(DATI.gilda.personaggi), quest: 3, ingaggi: [...R.capitoli], liberato: 'lui', prove: D.strega.prova.livelli.length, finali: D.finali.map(x => x.id ?? x), tornati: [...R.riportabili], nodi: Object.keys(D.nodi), ultiComprate: [...R.ultiInVendita], tratti: Object.keys(D.tratti), sovratempra: Object.keys(p.livelli) });
  p.stampede.vinte = 1; p.substat = { spada: { righe: [['critico', 0, 2], ...R.substatDi({ ...p, gear: { spada: 1 }, substat: {} }, 'spada').slice(1)], rune: 5 } }; p.runeUsate = 5;
  for (const id of Object.keys(D.gear)) if (id in p.gear) p.gear[id] = D.gear[id].livelli.length;
  for (const id of Object.keys(p.tempra)) p.tempra[id] = D.forgia.livelli.length;
  for (const id of R.tombe) p.ombre[id] = 1;
  for (const { id } of Object.keys(D.personaggi).flatMap(id => R.temprePersonali(id))) p[id] = true;
}
const STATI = { inizio: [() => {}], metà: [metà, ['ottavia', 'minatrice', 'cimitero', 'incontro', 'indizio']], rapito: [p => { metà(p); finite('giardino')(p); p.stampede.vinte = 1; p.rapito = 'lei'; }, ['pista', 'solchi']], cima: [p => { metà(p); finite('cima')(p); p.stampede.vinte = 1; p.liberato = 'lui'; p.finali = ['tetto']; p.quest = 2; }, ['pista', 'indizio']], tutto: [tutto, TUTTE_SCENE] };
function apri(lingua, largo, alto, stato = 'inizio', { pausa = false, id = null } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo]?.(S.corpo, S.partita)), p = S.partita, [prepara, scene = []] = STATI[stato];
  prepara(p.progressi);
  Object.assign(p, { scene: [...scene], lezioni: stato === 'tutto' ? [...R.lezioni] : [] });
  Object.assign(S, { base: 'villaggio', luogo: null, dallaPausa: false });
  S.apriQuest(pausa, id);
  return S;
}
const tutte = S => Quest.tutte(S.partita), unita = q => q.replace(/\s+/g, ' '), scritto = f => unita(f.scritte.map(q => q.t).join(' ')), tocca = (S, testo) => { const b = [...S.cornice.pulsanti, ...S.corpo.pulsanti].find(b => b.t === testo); assert.ok(b, `manca "${testo}"`); (S.cornice.tocca(b.x + 2, b.y + 2) || S.corpo.tocca(b.x + 2, b.y + 2)).azione(); };
const siToccano = (scritte, chi) => { for (const [i, q] of scritte.entries()) for (const o of scritte.slice(i + 1)) assert.ok(!(o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${chi}: "${q.t}" sopra a "${o.t}"`); };

for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) test(`${largo}x${alto} ${lingua}: niente esce dal suo posto e niente si copre, qualunque quest si legga`, () => {
  const verticale = alto > largo, M = ASPETTO.quest.pagina, T = TESTI[lingua].grafica.elencoQuest;
  for (const stato of Object.keys(STATI)) for (const { id, stato: come } of tutte(apri(lingua, largo, alto, stato))) for (const seguita of come === 'attiva' ? [false, true] : [false]) {
    const S = apri(lingua, largo, alto, stato, { id });
    Quest.segui(S.partita, seguita && id); S.rifai();
    const { corpo: f, cornice: c, taglio } = S, chi = `${stato} ${id}`, l = verticale ? largo : M.lato(largo), a = verticale ? M.sotto(alto) : alto - 37, posto = { x: largo - l, y: alto - a, l, a }, q = tutte(S).find(q => q.id === id);
    assert.equal(S.questVista, id);
    // Il riquadro di quella che si legge
    const sue = c.scritte.filter(t => t.x >= posto.x && t.y >= posto.y);
    for (const t of sue) assert.ok(dentro(t, { x: posto.x + 6, y: posto.y + 4, l: l - 12, a: a - 8 }), `${chi}: "${t.t}" esce dal riquadro`);
    for (const t of c.scritte) assert.ok(t.x >= 0 && t.x + t.l <= largo && t.y + t.a <= alto, `${chi}: "${t.t}" esce dallo schermo`);
    siToccano(c.scritte, chi);
    const [pulsante] = c.pulsanti.filter(b => dentro(b, posto));
    assert.equal(!!pulsante, q.stato === 'attiva', chi);
    if (pulsante) { assert.equal(pulsante.t, seguita ? T.smetti : T.segui); for (const t of sue) assert.ok(t.y + t.a + 4 <= pulsante.y || dentro(t, pulsante), `${chi}: "${t.t}" tocca il pulsante`); }
    // Si legge tutto ciò che resta da fare
    const letto = unita(sue.map(t => t.t).join(' ')), raccolti = letto.includes(T.fatti.split('{numero}')[1].trim());
    for (const t of [q.testo, q.attesa, q.premio, q.stato === 'attiva' && q.dove, q.altri && T.altri]) if (t) assert.ok(letto.includes(unita(t)), `${chi}: non si legge "${t}"`);
    for (const s of q.passi) if (!s.fatto || !raccolti) { const parole = s.testo.split(' '); assert.ok(parole.every(w => letto.includes(w)) && letto.includes(s.chiuso) && (!s.conta || s.chiuso || s.fatto || letto.includes(s.conta.join('/'))), `${chi}: manca il passo "${s.testo}"`); }
    assert.doesNotMatch(letto + scritto(f), /undefined|\{|NaN|null|\[object|elencoQuest/, chi);
    // L'elenco scorre, e quella scelta si vede
    const righe = f.tocchi.filter(t => t.elenco), qui = righe.find(t => t.primo);
    assert.ok(taglio.height !== undefined && righe.length === tutte(S).filter(o => (o.stato === 'finita') === (q.stato === 'finita')).length);
    assert.equal(qui.elenco[1], id);
    for (const t of righe) { const dentroLei = f.scritte.filter(o => o.y >= t.y && o.y < t.y + t.a); assert.ok(dentroLei.length); for (const o of dentroLei) assert.ok(dentro(o, { x: t.x + 6, y: t.y + 3, l: t.l - 12, a: t.a - 4 }), `${chi}: "${o.t}" esce dalla riga`); }
    for (const t of f.scritte) assert.ok(t.x >= 8 && t.x + t.l <= (verticale ? largo : largo - l) - 8, `${chi}: "${t.t}" esce dall'elenco`);
    siToccano(f.scritte, chi);
  }
});
// Il foglio finto non sa quanto è grande la finestra: qui la si segna davvero
test('aprendola l\'elenco arriva fino a quella scelta, e scorre fino in fondo', () => {
  for (const [largo, alto] of FORMATI) for (const stato of ['metà', 'tutto']) for (const { id } of tutte(apri('it', largo, alto, stato))) {
    const S = schermata('it', largo, alto, S => S[S.luogo](S.corpo, S.partita)), [prepara, scene] = STATI[stato];
    prepara(S.partita.progressi); S.partita.scene = scene;
    const vista = { x: 0, y: 0, width: 0, height: 0, setViewport(x, y, width, height) { Object.assign(this, { x, y, width, height }); }, setScroll() {}, ignore() {} };
    S.taglio = vista;
    S.apriQuest(false, id);
    const t = S.corpo.tocchi.find(t => t.primo), ultima = S.corpo.tocchi.filter(t => t.elenco).at(-1);
    assert.ok(t.y >= S.scorre && t.y + t.a <= S.scorre + vista.height, `${largo}x${alto} ${id}`);
    assert.ok(ultima.y + ultima.a <= S.massimo + vista.height, 'l\'ultima si raggiunge');
    assert.ok(vista.height >= 170, `${largo}x${alto}: si vedono solo ${vista.height} punti di elenco`);
  }
});
test('appena aperta si legge quella chiesta, se no quella che si segue, se no la prima', () => {
  assert.equal(apri('it', 640, 360).questVista, 'zona.cripta');
  assert.equal(apri('it', 640, 360, 'inizio', { id: 'negozio' }).questVista, 'negozio');
  assert.equal(apri('it', 640, 360, 'inizio', { id: 'strega' }).questVista, 'zona.cripta', 'una che ancora non c\'è');
  const S = apri('it', 640, 360, 'metà', { id: 'zona.cripta' });
  assert.equal(S.parte, 'finite');
  Quest.segui(S.partita, 'fabbro');
  S.apriQuest();
  assert.deepEqual([S.questVista, S.parte], ['fabbro', 'attive']);
  Quest.segui(S.partita, false);
  S.apriQuest();
  assert.equal(S.questVista, S.corpo.tocchi.find(t => t.elenco).elenco[1]);
});
test('prima la storia e poi le secondarie, quelle in attesa in fondo al loro gruppo; i conti delle due parti tornano', () => {
  for (const lingua of LINGUE) for (const stato of Object.keys(STATI)) {
    const S = apri(lingua, 640, 360, stato), T = TESTI[lingua].grafica.elencoQuest, voci = tutte(S), finita = voci.filter(q => q.stato === 'finita');
    for (const [parte, quante] of [['attive', voci.length - finita.length], ['finite', finita.length]]) {
      assert.ok(S.cornice.scritte.some(t => t.t === `${T[parte]} (${quante})`), `${stato} ${parte}`);
      if (S.parte !== parte) S.cambiaTab(parte === 'finite' ? 1 : -1);
      assert.equal(S.parte, parte);
      const ordine = S.corpo.tocchi.filter(t => t.elenco).map(t => voci.find(q => q.id === t.elenco[1])).map(q => (q.gruppo === 'storia' ? 0 : 2) + (q.stato === 'ferma' ? 1 : 0));
      assert.equal(ordine.length, quante);
      assert.deepEqual(ordine, [...ordine].sort());
      if (!quante) assert.ok(scritto(S.corpo).includes(parte === 'finite' ? T.nessunaFinita : T.nessunaAttiva), 'vuota lo dice');
    }
  }
});
test('con tutto finito non resta niente da fare, e non si rompe niente', () => {
  const S = apri('it', 360, 640, 'tutto'), resta = tutte(S).filter(q => q.stato !== 'finita');
  assert.deepEqual(resta.map(q => q.id), []);
  assert.equal(S.parte, 'finite');
  S.cambiaTab(-1);
  assert.equal(S.questVista, null);
  assert.equal(S.prendiUlti, null);
});
test('si segue e si smette, dal pulsante, con Spazio e dal controller; quella ferma o finita no', () => {
  const S = apri('it', 640, 360), p = S.partita, T = TESTI.it.grafica.elencoQuest, segue = () => Quest.seguita(p)?.id;
  S.corpo.tocchi.find(t => t.elenco?.[1] === 'negozio').azione();
  assert.equal(S.questVista, 'negozio');
  assert.equal(segue(), 'zona.cripta', 'leggerla non basta');
  tocca(S, T.segui);
  assert.equal(segue(), 'negozio');
  assert.ok(scritto(S.corpo).includes(T.seguita));
  tocca(S, T.smetti);
  assert.equal(segue(), undefined);
  assert.ok(!scritto(S.corpo).includes(T.seguita));
  S.prendiUlti();
  assert.equal(segue(), 'negozio');
  S.corpo.tocchi.find(t => t.elenco?.[1] === 'lezioni').conferma();
  assert.equal(segue(), 'lezioni');
  const q = tutte(apri('it', 640, 360, 'rapito')).find(q => q.stato === 'ferma'), F = apri('it', 640, 360, 'rapito', { id: q.id });
  assert.equal(F.prendiUlti, null);
  assert.ok(!F.cornice.pulsanti.some(b => [T.segui, T.smetti].includes(b.t)));
});
test('i segni di novità restano finché la pagina è aperta, e la volta dopo non ci sono più', () => {
  const S = apri('it', 640, 360), p = S.partita;
  assert.deepEqual(S.questNuove, ['zona.cripta', 'lezioni', 'negozio']);
  assert.deepEqual(Quest.nuove(p), []);
  S.cambiaTab(1); S.cambiaTab(-1);
  assert.equal(S.questNuove.length, 3);
  S.indietro();
  assert.equal(S.questNuove, null);
  S.apriQuest();
  assert.deepEqual(S.questNuove, []);
});
// schermate.js vero, con "rifai" suo: che cosa succede alla stanza
function conStanza(lingua, largo = 640, alto = 360) {
  const S = apri(lingua, largo, alto), fatto = [], { rifai } = Object.getPrototypeOf(S), finta = () => {};
  Object.assign(S.partita, { borgo: { tocca: false, mostra: finta, nascondi: finta }, stato: { regione: 'cripta', piano: 1, buff: [], guadagni: {} } });
  Object.assign(S, { torreVista: { setVisible: finta }, zona: { setSize: finta }, input: {}, spiegazione: { aperta: null, chiudi: finta },
    scene: { get: () => ({ mostra: finta, nascondi: finta }), setVisible: finta, pause: x => fatto.push('ferma ' + x), resume: x => fatto.push('riparte ' + x) } });
  global.document = { fullscreenEnabled: true, documentElement: {} };
  S.rifai = () => rifai.call(S);
  return { S, ultimo: () => fatto.at(-1) };
}
test('dalla pausa: lo scontro resta fermo, e si torna alla pausa; dal Menu si torna al villaggio', () => {
  for (const lingua of LINGUE) for (const stato of [{}, { scuola: 'base' }, { saggio: null, tomba: 're' }]) for (const [voce, luogo] of [['elencoQuest', 'elencoQuest'], ['bestiario', 'bestiario']]) {
    const { S, ultimo } = conStanza(lingua);
    if (stato.scuola) stato.scuola = R.lezioni[0];
    Object.assign(S.partita.stato, stato);
    S.vai('pausa');
    assert.equal(ultimo(), 'ferma stanza');
    tocca(S, TESTI[lingua].grafica[voce].titolo);
    assert.deepEqual([S.luogo, ultimo()], [luogo, 'ferma stanza']);
    if (luogo === 'elencoQuest') { S.prendiUlti(); S.cambiaTab(1); assert.deepEqual([S.luogo, ultimo()], [luogo, 'ferma stanza']); }
    S.indietro();
    assert.deepEqual([S.luogo, ultimo()], ['pausa', 'ferma stanza']);
    S.indietro();
    assert.deepEqual([S.luogo, ultimo()], [null, 'riparte stanza']);
    S[luogo === 'elencoQuest' ? 'apriQuest' : 'apriBestiario']();
    assert.equal(ultimo(), 'riparte stanza');
    S.indietro();
    assert.equal(S.luogo, 'villaggio');
  }
});
