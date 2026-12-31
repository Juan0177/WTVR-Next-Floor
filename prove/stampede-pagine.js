// La Stampede vista da chi gioca: le squadre, l'ondata, il buff, la fine, la torre e il villaggio. Le regole sono in stampede.js: node --test prove/stampede-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata'), { progressi: pronti } = require('./simula-stampede');
const D = R.dati, T = DATI.stampede, LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [360, 640], [1280, 720]], copia = x => JSON.parse(JSON.stringify(x));
const grafica = path.join(__dirname, '../grafica'), leggi = f => fs.readFileSync(path.join(grafica, f), 'utf8'), fatti = {};
const progressi = (tappa = 'giardino') => copia(fatti[tappa] ??= pronti(R, tappa));      // tappa: l'ultima zona finita
const LUNGHI = ['Maddalenaa', 'WWWWWWWWWW'].map(nome => Object.fromEntries(Object.keys(D.personaggi).map(id => [id, nome])));

// Una pagina aperta davvero, con i tocchi che funzionano. prepara(p, S): prima di disegnarla. run: la Stampede è già cominciata
function pagina(luogo, lingua = 'it', [largo, alto] = [640, 360], { tappa, nomi, run, prepara = () => {} } = {}) {
  const S = schermata(lingua, largo, alto, s => { if (s.luogo && s.luogo !== 'villaggio') s[s.luogo](s.corpo, s.partita); }, nomi), p = S.partita, zone = [], { ripulisci } = S.corpo;
  Object.assign(S.corpo, { ripulisci(...x) { ripulisci.apply(this, x); this.facce = []; }, ritratto(x, y, u) { this.facce.push({ x, y, l: 20, a: 20, ...u }); return Object.getPrototypeOf(this).ritratto.call(this, x, y, u); } });
  Object.assign(S, { luogo, daScambiare: null, quadro: { mostra: () => zone }, regioneScelta: 'giardino' });
  Object.assign(p, { schermate: S, progressi: progressi(tappa), stato: null, scoperte: Object.keys(DATI.regioni), scene: Object.keys(ASPETTO.introduzioni), fatto: [], ferma() {}, prepara() { this.fatto.push('prepara'); }, piano() { this.fatto.push('piano'); }, risorgono() { this.fatto.push('risorgono'); },
    borgo: { arriva(...dove) { p.fatto.push(dove.join()); } } });
  if (run) p.stato = R.iniziaStampede(p.progressi, run, R.squadreProposte(p.progressi));
  prepara(p, S);
  S.rifai();
  return S;
}
const piatto = t => t.replace(/\s+/g, ' ').trim(), letto = S => piatto([...S.cornice.scritte, ...S.corpo.scritte].map(q => q.t).join(' ')), st = (S, k, v) => piatto(S.st(k, v));
const legge = (S, t, si = true) => assert.equal(letto(S).includes(piatto(t)), si, `${si ? 'manca' : 'non ci va'}: "${t}"\n${letto(S)}`);
const bottone = (S, t) => [S.cornice, S.corpo].flatMap(f => f.pulsanti.filter(b => b.t === t).map(b => f.tocchi.find(x => x.x === b.x && x.y === b.y && x.bottone)))[0];
const premi = (S, t) => { const b = bottone(S, t); assert.ok(b && !b.ferma, t); b.azione(); };
// Niente esce dalla pagina o dal suo riquadro, niente si copre, e non resta un segnaposto da riempire
function controlla(S, caso) {
  const { corpo: f, cornice: c } = S, { largo } = S.partita.stanza.formato, copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
  for (const q of [...f.scritte, ...f.schede, ...f.tocchi.filter(t => !t.parola)]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t}" esce dalla pagina (${q.x}, ${q.l})`);
  for (const q of [...c.scritte, ...c.pulsanti]) assert.ok(q.x >= 0 && q.x + q.l <= largo, `${caso}: "${q.t}" esce dallo schermo`);
  for (const q of [...f.scritte, ...c.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}?|\b(grafica|stampede|nemici|buff|sede|regioni)\.\w/, caso);
  for (const q of f.scritte) { const r = f.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); if (r) assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal suo riquadro`); }
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { for (const k of l.slice(i + 1)) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
}
const ovunque = f => { for (const lingua of LINGUE) for (const formato of FORMATI) f(lingua, formato, `${formato.join('x')} ${lingua}`); };
// Gioca lo scontro sul posto: chi deve cadere ha un punto vita
function gioca(s, vince) {
  for (let i = 0; i < 3000 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const e of s.eroi) if (e.pv > 0) Object.assign(e, vince ? { pv: e.pvMax } : { pv: 1, scudo: 0 });
    for (const n of s.nemici) if (n.pv > 0) Object.assign(n, vince ? { pv: 1, scudo: 0 } : { pv: n.pvMax });
    if (s.fase === 'parata') R.risolviParata(s, vince ? 'perfetta' : 'fallita'); else if (s.fase === 'avanza') R.avanza(s); else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
}

// --- Le squadre ---
const squadre = S => R.squadreProposte(S.partita.progressi), fuoriDa = S => R.perStampede(S.partita.progressi).filter(id => !squadre(S).flat().includes(id));
test('alla fossa si vedono le due squadre da sei, quante combinazioni hanno, e niente esce o si copre', () => ovunque((lingua, formato, caso) => {
  for (const nomi of [undefined, ...LUNGHI]) {
    const S = pagina('stampede', lingua, formato, { nomi });
    assert.deepEqual(squadre(S).map(l => l.length), [T.quanti, T.quanti]);
    assert.deepEqual(S.corpo.facce.map(q => q.tipo), squadre(S).flat(), caso);
    for (const t of [S.st('squadra', { numero: 1 }), S.st('squadra', { numero: 2 }), S.st('testo'), S.st('forma', { numero: 6 })]) legge(S, t);
    for (const l of squadre(S)) legge(S, S.sq('attive', { numero: R.combinazioni(S.partita.progressi, l, R.perStampede(S.partita.progressi)).filter(k => k.attiva).length }));
    assert.ok(bottone(S, S.st('sfida')) && !bottone(S, S.st('sfida')).ferma); assert.ok(S.cornice.scritte.some(q => q.t === S.st('sfida')), 'il pulsante si legge intero');
    controlla(S, caso);
  }
}));
// Nella pagina delle squadre: si guarda uno, si preme "Scambia" e si tocca con chi
const tocca = (S, id) => { const t = S.corpo.tocchi.find(t => t.elenco?.[1] === id); if (t) t.azione(); return !!t; };
const scambia = (S, a, b) => { tocca(S, a); premi(S, S.sq('scambia')); assert.equal(S.daScambiare, a); return tocca(S, b); };
test('dalla fossa si aprono le squadre: ci sono tutti e quattordici, due fuori', () => {
  const S = pagina('stampede');
  S.corpo.tocchi.find(t => !t.parola && !t.bottone).azione();
  assert.equal(S.luogo, 'squadraStampede'); assert.equal(fuoriDa(S).length, 2); assert.equal(S.corpo.tocchi.filter(t => t.elenco).length, 14);
  assert.deepEqual(S.corpo.tocchi.filter(t => t.elenco).map(t => t.elenco[1]), [...squadre(S).flat(), ...fuoriDa(S)]);
});
test('due si scambiano: tra le squadre e con chi resta fuori, e la scelta si salva', () => {
  const S = pagina('squadraStampede'), p = S.partita, [[a], [b]] = squadre(S), [c, d] = fuoriDa(S), fuori = () => fuoriDa(S).sort();
  scambia(S, a, b);
  assert.equal(S.daScambiare, null); assert.equal(p.salvati, 1);
  assert.ok(squadre(S)[0].includes(b) && squadre(S)[1].includes(a));
  scambia(S, a, c);                           // prima chi è in squadra
  assert.ok(squadre(S)[1].includes(c)); assert.deepEqual(fuori(), [a, d].sort());
  scambia(S, a, b);                           // e prima chi è fuori
  assert.ok(squadre(S)[0].includes(a)); assert.deepEqual(fuori(), [b, d].sort());
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p.progressi)).progressi.stampede.squadre, squadre(S));
});
test('non ci si scambia con chi è già nella stessa squadra, e annullando non cambia niente', () => {
  const S = pagina('squadraStampede'), prima = squadre(S), [a, b] = prima[0];
  assert.ok(!scambia(S, a, b)); assert.equal(S.daScambiare, a);
  S.indietro(); assert.equal(S.daScambiare, null); assert.equal(S.luogo, 'squadraStampede');
  assert.deepEqual(squadre(S), prima); assert.equal(S.partita.salvati, 0);
});
test('comunque si scambi, le squadre restano due da sei e si può sempre partire', () => {
  const S = pagina('squadraStampede', 'it', [360, 640]), { partita: p } = S, ci = R.perStampede(p.progressi);
  let cambi = 0;
  for (let i = 0, x = 7; i < 200; i++) {
    x = (x * 1103515245 + 12345) % 2 ** 31;
    if (i % 2 && !S.daScambiare) premi(S, S.sq('scambia'));
    tocca(S, ci[(x >> 8) % ci.length]);
    if (p.salvati > cambi) cambi = p.salvati;
    assert.ok(R.squadreValide(p.progressi, squadre(S)), `tocco ${i}`);
    assert.deepEqual(S.corpo.tocchi.filter(t => t.elenco).map(t => t.elenco[1]).filter(id => squadre(S).flat().includes(id)).length > 5, true);
  }
  assert.ok(cambi > 30, `scambi: ${cambi}`);
  const due = squadre(S).map(l => [...l].sort());
  S.vai('stampede'); premi(S, S.st('sfida'));
  if (S.rivaliStampede(squadre(S))) { assert.deepEqual(p.fatto, []); assert.equal(S.luogo, 'rivaliNellaFossa'); premi(S, p.t('grafica.rivali.vai')); }
  assert.deepEqual(p.fatto, ['piano']);
  assert.deepEqual([p.stato.eroi, p.stato.stampede.altra.eroi].map(l => l.map(e => e.id).sort()), due);
});
// Clara e Fosca insieme: si legge ovunque prima di partire, e partire chiede una conferma
const insieme = p => { const [[...prima], [...seconda]] = R.squadreProposte(p.progressi), [uno, due] = D.generali.rivali.tra, altri = [...prima, ...seconda].filter(id => id !== uno && id !== due); p.progressi.stampede.squadre = [altri.slice(0, 6), [uno, due, ...altri.slice(6)].slice(0, 6)]; while (p.progressi.stampede.squadre[1].length < 6) p.progressi.stampede.squadre[1].push(R.perStampede(p.progressi).find(id => !p.progressi.stampede.squadre.flat().includes(id))); };
test('due rivali nella stessa squadra: un avviso rosso alla fossa e tra le squadre, e una conferma prima di partire', () => ovunque((lingua, formato, caso) => {
  for (const nomi of [undefined, ...LUNGHI]) {
    const S = pagina('stampede', lingua, formato, { nomi, prepara: insieme }), p = S.partita, avviso = S.allarmeStampede(squadre(S));
    assert.ok(R.rivali(squadre(S)[1]) && R.squadreValide(p.progressi, squadre(S)));
    assert.ok(avviso.startsWith(S.st('squadra', { numero: 2 }))); legge(S, avviso); controlla(S, `${caso} fossa`);
    S.vai('squadraStampede'); legge(S, avviso); controlla(S, `${caso} squadre`);
    S.vai('stampede'); S.tasto = null; S.tastoTomba({ key: 'Enter' });
    assert.equal(S.luogo, 'rivaliNellaFossa'); assert.equal(p.stato, null, 'nemmeno con Invio si parte senza averlo letto'); legge(S, avviso); controlla(S, `${caso} conferma`);
    S.indietro(); assert.equal(S.luogo, 'stampede');
    premi(S, S.st('sfida')); premi(S, p.t('grafica.rivali.cambia')); assert.equal(S.luogo, 'squadraStampede'); assert.equal(p.stato, null);
    S.vai('stampede'); premi(S, S.st('sfida')); premi(S, p.t('grafica.rivali.vai')); assert.deepEqual(p.fatto, ['piano']); assert.ok(p.stato);
  }
}));
test('senza rivali insieme nessun avviso e nessuna conferma: le squadre proposte non li mettono mai nella stessa', () => {
  const S = pagina('stampede'), p = S.partita, solo = p.testoRivali('rivaliPrima');
  assert.ok(!S.rivaliStampede(squadre(S))); legge(S, solo, false);
  S.vai('squadraStampede'); legge(S, solo, false);
  S.vai('stampede'); premi(S, S.st('sfida')); assert.deepEqual(p.fatto, ['piano']);
});
test('dopo una sconfitta, o se manca qualcuno, la pagina dice perché e il pulsante è spento', () => ovunque((lingua, formato, caso) => {
  for (const [come, prepara, testo] of [['persa', p => { p.progressi.stampede.persa = true; }, S => S.st('persa')], ['manca', p => { p.progressi.gilda = p.progressi.gilda.slice(0, 2); }, S => S.st('mancano', { numero: 6, mancano: 2 })]]) {
    const S = pagina('stampede', lingua, formato, { prepara }), p = S.partita;
    controlla(S, `${caso} ${come}`); legge(S, testo(S)); assert.equal(S.corpo.facce.length, 0, 'non c\'è niente da scegliere');
    assert.ok(bottone(S, S.st('sfida')).ferma); assert.ok(S.cornice.pulsanti.at(-1).spento);
    S.tastoTomba({ key: 'Enter' });
    assert.equal(p.stato, null); assert.deepEqual(p.fatto, [], 'nemmeno con Invio');
  }
}));
test('il premio detto è quello che si riceve, e la strada nuova si promette solo se è chiusa', () => {
  const prima = pagina('stampede', 'it', undefined, { prepara: p => { p.progressi.stampede.blocca = true; } }), poi = pagina('stampede', 'it', undefined, { prepara: p => { p.progressi.stampede.vinte = 2; } }), apre = S => S.st('apre', { regione: S.partita.nomeRegione(T.chiude) });
  legge(prima, prima.st('premioPrima', { essenza: R.premioStampede(0), poi: R.premioStampede(1) })); legge(prima, apre(prima));
  legge(poi, poi.st('premio', { essenza: R.premioStampede(2) })); legge(poi, poi.st('vinte', { volte: 2 })); legge(poi, apre(poi), false);
});

// --- L'ondata ---
// Di ogni carta, chi si vede: gli eroi e i nemici. I riquadri bassi sono i pulsanti
const visti = S => S.corpo.schede.filter(q => q.l > 100 && q.a > 60).map(r => ['eroi', 'nemici'].map(lato => S.corpo.facce.filter(q => q.lato === lato && dentro(q, r)).map(q => q.tipo)));
test('a ogni ondata si vedono i due scontri, con i nemici e la squadra di ognuno, e niente esce o si copre', () => ovunque((lingua, formato, caso) => {
  for (const run of [3, 8]) for (let ondata = 0; ondata < R.ondateStampede; ondata++) for (const meta of [0, 1]) {
    const S = pagina('schieramento', lingua, formato, { run, prepara: p => Object.assign(p.stato.stampede, { ondata, meta }) }), p = S.partita, due = R.ondataStampede(p.stato);
    controlla(S, `${caso} ${run} ${ondata} ${meta}`);
    legge(S, S.st('ondata', { ondata: ondata + 1, totale: R.ondateStampede }));
    assert.deepEqual(visti(S), due.map(m => [m.chi, m.nemici.map(n => n.tipo)]), caso);
    for (const [i, m] of due.entries()) { legge(S, S.st('scontro', { numero: i + 1 })); legge(S, S.st('squadra', { numero: m.squadra + 1 })); for (const n of m.nemici) legge(S, p.t(`nemici.${n.tipo}.nome`)); }
  }
}));
test('le squadre si scambiano toccando uno scontro o il pulsante, ma solo prima del primo', () => {
  const S = pagina('schieramento', 'it', undefined, { run: 3 }), p = S.partita, quali = () => R.ondataStampede(p.stato).map(m => m.squadra), scambia = S.meta('scambia');
  premi(S, scambia); assert.deepEqual(quali(), [1, 0]); assert.deepEqual(visti(S).map(c => c[0]), R.ondataStampede(p.stato).map(m => m.chi), 'e si vede');
  S.corpo.tocchi.find(t => !t.parola && !t.bottone).azione(); assert.deepEqual(quali(), [0, 1]); assert.equal(p.salvati, 2);
  legge(S, S.st('prima'));
  p.stato.stampede.meta = 1; S.rifai();
  assert.ok(!bottone(S, scambia)); assert.ok(!S.corpo.tocchi.some(t => !t.parola && !t.bottone), 'le carte non si toccano');
  legge(S, S.st('poi', { squadra: S.st('squadra', { numero: 2 }) })); legge(S, S.st('vinto'));
});
test('Combatti porta al buff con la squadra giusta in scena', () => {
  for (const lingua of LINGUE) for (const [scambiate, meta] of [[false, 0], [true, 0], [false, 1]]) {
    const S = pagina('schieramento', lingua, undefined, { run: 3, prepara: p => { if (scambiate) R.scambiaOndata(p.stato); p.stato.stampede.meta = meta; } }), p = S.partita, { chi } = R.ondataStampede(p.stato)[meta];
    premi(S, { it: 'Combatti', en: 'Fight' }[lingua]);
    assert.equal(p.stato.fase, 'buff'); assert.equal(S.luogo, 'buff'); assert.deepEqual(p.fatto, ['prepara']); assert.ok(p.salvati);
    assert.deepEqual(p.stato.eroi.map(e => e.id), chi); legge(S, S.st('perScontro', { squadra: S.st('squadra', { numero: scambiate || meta ? 2 : 1 }) }));
  }
});

// --- Il buff ---
const alBuff = (lingua, formato, { run = 3, offerta, ...altro } = {}) => pagina('buff', lingua, formato, { run, ...altro, prepara: p => { R.entraOndata(p.stato); if (offerta) p.stato.offerta = offerta; } });
const carte = S => S.corpo.tocchi.filter(t => !t.parola && !t.bottone), dentroA = (S, t) => piatto(S.corpo.scritte.filter(q => dentro(q, t)).map(q => q.t).join(' '));
const testoBuff = (S, id, forte) => piatto(S.partita.t(`buff.${id}.testo`, R.valoriBuff(S.partita.stato, id, forte)));
test('la gilda offre tre buff già potenziati, e non si contano i guadagni', () => ovunque((lingua, formato, caso) => {
  for (const run of [3, 4, 5, 6]) {
    const S = alBuff(lingua, formato, { run, nomi: LUNGHI[run % 2] }), p = S.partita, c = carte(S);
    controlla(S, `${caso} ${run}`); assert.equal(c.length, T.buff);
    legge(S, S.st('offre')); legge(S, p.finora(), false);
    p.stato.offerta.forEach((id, i) => { const forte = !!D.buff[id].potenziato; assert.ok(dentroA(S, c[i]).includes(testoBuff(S, id, forte)), `${caso} ${id}: ${dentroA(S, c[i])}`); });
  }
}));
test('tutti i testi potenziati stanno nella loro carta', () => ovunque((lingua, formato, caso) => {
  const forti = Object.keys(D.buff).filter(id => D.buff[id].potenziato && !T.senza.includes(id));
  let cambiano = 0;
  for (let i = 0; i < forti.length; i += 3) {
    const offerta = forti.slice(i, i + 3), S = alBuff(lingua, formato, { offerta });
    controlla(S, `${caso} ${offerta}`);
    offerta.forEach((id, k) => { const t = dentroA(S, carte(S)[k]); assert.ok(t.includes(testoBuff(S, id, true)), `${id}: ${t}`); if (testoBuff(S, id, false) !== testoBuff(S, id, true)) { cambiano++; assert.ok(!t.includes(testoBuff(S, id, false)), `${id} non è quello normale`); } });
  }
  assert.ok(cambiano > 10);
}));
test('scelto il buff i boss escono dalle tombe, e durante lo scontro lo si rilegge potenziato', () => {
  const S = alBuff('it', undefined, { offerta: ['tempra', 'incendio', 'piuPunti'] }), p = S.partita;
  p.fatto.length = 0; carte(S)[1].azione();
  assert.deepEqual(p.stato.buff, ['incendio']); assert.deepEqual(p.fatto, ['risorgono'], 'non si comincia un piano come gli altri');
  S.vai('buffPresi');
  legge(S, S.st('inUso')); legge(S, testoBuff(S, 'incendio', true)); legge(S, S.st('perScontro', { squadra: S.st('squadra', { numero: 1 }) })); controlla(S, 'buff presi');
});

// --- La fine ---
const finita = (vince, lingua, formato, prepara = () => {}) => pagina('riepilogo', lingua, formato, { run: 3, prepara: p => {
  prepara(p); const s = p.stato; if (vince) Object.assign(s.stampede, { ondata: R.ondateStampede - 1, meta: 1 });
  R.entraOndata(s); R.scegliBuff(s, s.offerta[0]); gioca(s, vince); R.incassa(p.progressi, s); assert.equal(s.fase, vince ? 'uscita' : 'sconfitta'); } });
test('vinta: l\'essenza, la strada che si apre, e si torna davanti alla fossa', () => ovunque((lingua, formato, caso) => {
  for (const vista of [false, true]) {
    const S = finita(true, lingua, formato, p => { p.progressi.stampede.blocca = true; if (!vista) p.scoperte = p.scoperte.filter(id => id !== T.chiude); }), p = S.partita;
    controlla(S, caso); legge(S, S.st('uscita')); legge(S, S.st('uscitaTesto', { essenza: R.premioStampede(0) }));
    legge(S, S.st('aperta', { regione: p.nomeRegione(T.chiude) }), !vista); assert.ok(R.regioneAperta(p.progressi, T.chiude));
    premi(S, S.st('ritorna')); assert.equal(p.fatto.at(-1), 'cimitero,fossa'); assert.equal(S.luogo, 'villaggio');
  }
}));
test('persa: si legge da che piano rifare il Giardino, e ci si sveglia a letto', () => ovunque((lingua, formato, caso) => {
  const S = finita(false, lingua, formato), p = S.partita;
  controlla(S, caso); legge(S, S.st('sconfitta')); legge(S, S.st('sconfittaTesto')); assert.match(S.st('sconfittaTesto'), /\b5\b/); legge(S, S.st('uscita'), false);
  assert.ok(p.progressi.stampede.persa); premi(S, S.v('indietro')); assert.equal(p.fatto.at(-1), 'casa,letto');
}));
test('andarsene a metà vale come perdere, e lo si dice prima; annullando non succede niente', () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) {
    const S = pagina('abbandona', lingua, formato, { run: 3 }), p = S.partita, { stato } = p;
    controlla(S, 'abbandona'); legge(S, S.st('abbandonaTesto'));
    premi(S, S.v('annulla')); assert.equal(p.stato, stato); assert.ok(!p.progressi.stampede.persa); assert.equal(S.luogo, 'villaggio');
    S.vai('abbandona'); premi(S, S.v('abbandonaSi'));
    assert.equal(p.stato, null); assert.ok(p.progressi.stampede.persa); assert.ok(p.salvati); assert.ok(!R.stampedeAperta(p.progressi));
    assert.equal(R.iniziaRun(p.progressi, 5, false, 'giardino').piano, 5);
  }
  const S = pagina('abbandona', 'it', undefined, { prepara: p => { p.stato = R.iniziaRun(p.progressi, 3, false, 'arena'); } });
  premi(S, S.v('abbandonaSi')); assert.ok(!S.partita.progressi.stampede.persa, 'lasciare la torre è un\'altra cosa');
});

// --- La torre ---
const porta = (lingua, formato, stampede = {}, prepara = () => {}) => pagina('torre', lingua, formato, { prepara: (p, S) => { Object.assign(p.progressi.stampede, stampede); prepara(p, S); } });
test('davanti alla torre si legge perché la zona dopo è chiusa, e da dove si riparte se si è persa', () => ovunque((lingua, formato, caso) => {
  for (const [blocca, persa] of [[true, false], [true, true], [false, true], [false, false]]) {
    const S = porta(lingua, formato, { blocca, persa }), p = S.partita, chiusa = S.st('torreTesto', { regione: p.nomeRegione(T.chiude) }), entra = p.t('grafica.entraTorre', { piano: persa ? 5 : 1 });
    controlla(S, `${caso} ${blocca} ${persa}`);
    legge(S, chiusa, blocca); legge(S, S.st('torrePersa'), persa); assert.match(S.st('torrePersa'), /\b5\b/);
    premi(S, entra); assert.equal(p.stato.piano, persa ? 5 : 1); assert.equal(p.stato.regione, 'giardino');
  }
  const S = porta(lingua, formato, { blocca: true, persa: true }, (p, S) => { S.regioneScelta = 'arena'; });
  legge(S, S.st('torrePersa'), false); assert.ok(bottone(S, S.partita.t('grafica.entraTorre', { piano: 1 })), 'nelle altre zone non cambia niente');
}));
// Ripreso il Giardino dopo una sconfitta, i buff salvati ci sono: la pagina non deve dire che si parte senza, o dal piano 1
const ripreso = lingua => porta(lingua, undefined, { persa: true }, (p, S) => { R.iniziaRun(p.progressi, 5, false, 'giardino'); S.dalGuardiano = false; });
test('persa e poi ripreso il Giardino: chi riparte dal piano 5 ha i suoi buff, e non si legge "senza buff"', () => {
  for (const lingua of LINGUE) { const S = ripreso(lingua), { progressi: pr } = S.partita; assert.ok(R.iniziaRun(copia(pr), 5, false, 'giardino').buff.length); legge(S, S.partita.t('grafica.zona.senzaBuff'), false); }
});
test('persa e poi ripreso il Giardino: la conferma non parla del piano 1 se si riparte dal 5', () => {
  for (const lingua of LINGUE) {
    const S = ripreso(lingua), p = S.partita;
    S.entraNellaTorre();
    if (S.luogo === 'daUno') legge(S, S.v('perdiBuffSi'), false);
    else assert.equal(p.stato.piano, 5);
  }
});
test('finito il Giardino il riepilogo non annuncia la zona dopo se è ancora chiusa', () => ovunque((lingua, formato, caso) => {
  for (const blocca of [true, false]) {
    const S = pagina('riepilogo', lingua, formato, { prepara: p => {
      const pr = p.progressi, s = p.stato = R.iniziaRun(pr, 3, false, 'giardino');
      pr.completate.giardino = 0; s.completate.giardino = 1; s.fase = 'vittoria'; if (!blocca) pr.stampede.vinte = 1;
      R.incassa(pr, s); assert.equal(pr.stampede.blocca, blocca);
    } }), regione = S.partita.nomeRegione(T.chiude);
    controlla(S, caso); legge(S, S.v('nuovaRegione', { regione }), !blocca); legge(S, S.st('torreTesto', { regione }), blocca);
  }
}));

// --- I testi ---
test('i testi della Stampede sono gli stessi nelle due lingue, con gli stessi valori da riempire', () => {
  const buchi = t => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort(), base = TESTI.en.stampede;
  for (const lingua of LINGUE) {
    const t = TESTI[lingua].stampede;
    assert.deepEqual(Object.keys(t).sort(), Object.keys(base).sort(), lingua);
    for (const k in base) { assert.ok(t[k].length, k); assert.deepEqual(buchi(t[k]), buchi(base[k]), `${lingua} ${k}`); }
  }
  for (const k in base) if (!['nome', 'breve'].includes(k)) assert.notEqual(TESTI.it.stampede[k], base[k], `${k} non è tradotto`);
});
test('ogni testo che il codice chiede esiste', () => {
  const chieste = fs.readdirSync(grafica).filter(f => f.endsWith('.js')).flatMap(f => [...leggi(f).matchAll(/(?:this\.st\(|t\('stampede\.)([^,)]*)/g)].flatMap(m => (m[0].startsWith('this') ? [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]) : [m[1].replace(/'.*/, '')]))).filter(Boolean);
  assert.ok(chieste.length > 30);
  for (const k of [...chieste, 'riprendiTesto', 'abbandonaTesto', 'inCorso', 'ritorna', 'ondata']) assert.ok(TESTI.en.stampede[k], k);
});
test('le scene del villaggio hanno una battuta per ogni voce, e ogni cosa nuova il suo nome e il suo cartello', () => {
  for (const lingua of LINGUE) {
    const { scene, cartelli, cose } = TESTI[lingua].grafica;
    for (const nome of ['risorti', 'quiete']) assert.equal(scene[nome].length, ASPETTO.borgo.scene[nome].length, `${lingua} ${nome}`);
    for (const k of ['sangue', 'fontanaRotta']) assert.ok(cartelli[k] && cose[k], `${lingua} ${k}`);
  }
});

// --- Il villaggio ---
// Una sprite che accetta tutto e si ricorda il suo disegno
const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const { Borgo, MAPPE, TOMBE, SPORGE } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, TOMBE, SPORGE };')(ASPETTO, DATI, D, R, TESTI, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto);
// Un borgo che non si vede ma in cui si cammina davvero. tappa: l'ultima zona finita
function villaggio(tappa, { nome = 'borgo', dove = 'inizio', scene = [], lingua = 'it', risponde = 2, stato = null } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: progressi(tappa), scene, scoperte: [], riserve: [], stato, salvati: 0, salva() { this.salvati++; }, fatto: [], piano() { this.fatto.push('piano'); } }), detto = [];
  p.squadra = p.squadraNuova(); p.schermate = { vai(x) { p.fatto.push(x); } };
  const b = Object.assign(Object.create(Borgo.prototype), { partita: p, detto, mondo: [], gente: [], gruppo: [], tasti: [], cose: new Map(), dette: {}, bloccato: 0, attivo: false, salutato: true, schermo: finto, luci: finto, vita: finto, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite: (x, y, f) => sprite(f), image: (x, y, f) => sprite(f), rectangle: () => sprite(), graphics: () => sprite() }, inquadra() {}, async pausa() {}, passa: f => f(), async dice(chi, testo, scelte) { detto.push(`${chi.nome()}: ${testo()}`); return scelte && risponde; } });
  b.arriva(nome, dove);
  return b;
}
const quieto = () => new Promise(f => setImmediate(f));
// Si tocca un punto della mappa e si va fin lì, un passo alla volta
async function va(b, x, y) {
  b.vaiVerso(x, y);
  assert.ok(b.strada, `${b.nome}: a ${x},${y} non si arriva`);
  for (let i = 0; b.strada && i < 300; i++) { b.decidi(1e6, 0, true); for (const g of b.gruppo) g.avanza(1); }
  await quieto();
}
const PRIMA = ['arena', 'castello', 'tribunale'], DOPO = ['giardino', 'pozzo', 'casa'], FOSSA = [8, 9, 10], ALBERO = [25, 11];

test('prima della fine della zona 8 il becchino è al suo posto, la fontana è intera e nel cimitero non c\'è nessuna fossa', async () => {
  for (const tappa of PRIMA) {
    const b = villaggio(tappa, { scene: ['cimitero'] });
    assert.ok(!b.risorti); assert.equal(b.personaA(26, 11)?.id, 'becchino'); assert.equal(b.cose.get('alberoSecco').foglio, ASPETTO.borgo.cose.alberoSecco[1]);
    if (b.livello > 3) { assert.equal(b.cose.get('fontana').foglio, ASPETTO.borgo.cose.fontana[0]); assert.equal(b.azioneA(9, 16).dico, 'fontana'); }
    await va(b, ...ALBERO); assert.equal(b.nome, 'cimitero', 'l\'albero porta subito là'); assert.deepEqual(b.detto, []);
    assert.ok(!b.cose.has('fossaComune')); for (const x of FOSSA) assert.ok(b.libera(x, 48) && !b.azioneA(x, 48), 'lì si cammina');
  }
  assert.ok(villaggio('tribunale').livello > 3, 'la fontana si è vista');
});
test('dopo, il becchino è sparito, le statue non hanno la testa e l\'albero è insanguinato', async () => {
  for (const tappa of DOPO) for (const lingua of LINGUE) {
    const b = villaggio(tappa, { lingua }), { cose } = ASPETTO.borgo, { cartelli } = TESTI[lingua].grafica;
    assert.ok(b.risorti); assert.ok(!b.gente.some(g => g.id === 'becchino'));
    assert.equal(b.cose.get('fontana').foglio, cose.fontana[1]); assert.equal(b.cose.get('alberoSecco').foglio, cose.alberoSecco[2]);
    await va(b, 9, 16); assert.ok(b.detto.at(-1).endsWith(cartelli.fontanaRotta));
  }
});
test('alla fossa si arriva a piedi da ogni parte, e toccandola si apre la pagina delle squadre', async () => {
  for (const tappa of DOPO) for (const dove of ['porta', 'strega', 'giardiniera']) for (const [x, y] of [...FOSSA.map(x => [x, 48]), [9, 47]]) {   // anche toccando il disegno, che sporge in alto
    const b = villaggio(tappa, { nome: 'cimitero', dove });
    assert.equal(b.cose.get('fossaComune').foglio, ASPETTO.borgo.cose.fossaComune[0]);
    await va(b, x, y);
    assert.deepEqual(b.partita.fatto, ['stampede'], `${tappa} da ${dove}`); assert.ok(b.libera(b.capo.x, b.capo.y), 'da una casella libera');
  }
});
test('tornando dalla Stampede si ricompare davanti alla fossa, su una casella libera e con la strada per uscire', () => {
  for (const tappa of DOPO) {
    const b = villaggio(tappa, { nome: 'cimitero', dove: 'fossa' }), { x, y } = b.capo;
    assert.deepEqual([x, y], MAPPE.cimitero.arrivi.fossa.slice(0, 2)); assert.ok(b.libera(x, y)); assert.equal(b.davanti?.azione?.apri, 'stampede', 'la si ha davanti');
    b.premiA(); assert.deepEqual(b.partita.fatto, ['stampede']);
    assert.ok([1, -1].some(d => b.libera(x + d, y)), 'accanto c\'è posto per chi parla');
  }
});
test('la fossa non chiude la strada a niente e non copre niente', () => {
  for (const tappa of DOPO) {
    const b = villaggio(tappa, { nome: 'cimitero', dove: 'porta' }), arriva = ([x, y]) => b.percorso((X, Y) => X === x && Y === y);
    for (const [nome, posto] of Object.entries(MAPPE.cimitero.arrivi)) assert.ok(arriva(posto), `${tappa}: ${nome}`);
    for (const q of b.mappa.porte) assert.ok(arriva([q.x, q.y]), `porta ${q.x},${q.y}`);
    for (const [nome, m] of [['cimitero', b.mappa], ['borgo', villaggio(tappa).mappa]]) {
      const posti = m.oggetti.filter(o => !o.aperto).flatMap(o => Array.from({ length: o.l * o.a }, (_, i) => `${o.x + i % o.l},${o.y - Math.floor(i / o.l)}`)), azioni = m.azioni.map(a => `${a.x},${a.y}`);
      assert.equal(new Set(posti).size, posti.length, `${nome}: due cose nello stesso posto`); assert.equal(new Set(azioni).size, azioni.length, `${nome}: due azioni nella stessa casella`);
    }
  }
  assert.ok(SPORGE.fossaComune); assert.ok(TOMBE.every(t => t.y !== 48 || t.x > 10 || t.x + t.l <= 8));
});
test('l\'albero si usa anche senza aver mai parlato con il becchino: prima si guarda il sangue, poi si passa', async () => {
  for (const lingua of LINGUE) for (const scene of [[], ['cimitero']]) {
    const b = villaggio('giardino', { lingua, scene: [...scene] }), p = b.partita, { sangue } = TESTI[lingua].grafica.cartelli;
    await va(b, ...ALBERO);
    assert.equal(b.nome, 'borgo'); assert.equal(b.detto.length, 1); assert.ok(b.detto[0].endsWith(sangue)); assert.ok(p.scene.includes('sangue') && p.salvati);
    b.premiA(); await quieto();
    assert.equal(b.nome, 'cimitero'); assert.equal(b.detto.length, 1, 'il sangue si legge una volta sola'); assert.deepEqual([b.capo.x, b.capo.y], MAPPE.cimitero.arrivi.porta.slice(0, 2));
    const q = Object.assign(Object.create(Partita.prototype), { stato: null, vesti() {} }); q.squadra = q.squadraNuova(); q.applica(R.leggiSalvataggio(p.testoSalvataggio()));
    assert.ok(q.scene.includes('sangue'), 'e anche ricaricando la pagina');
  }
  const b = villaggio('tribunale'); await va(b, ...ALBERO);
  assert.equal(b.nome, 'borgo', 'prima della Stampede serve il becchino'); assert.equal(b.detto.length, 1);
});
test('con la Stampede in sospeso la fossa chiede che cosa farne', async () => {
  for (const [risponde, atteso] of [[0, 'piano'], [1, 'abbandona'], [2, undefined]]) for (const lingua of LINGUE) {
    const pr = progressi(), b = villaggio('giardino', { nome: 'cimitero', dove: 'fossa', risponde, lingua, stato: R.iniziaStampede(pr, 3, R.squadreProposte(pr)) });
    b.premiA(); await quieto();
    assert.equal(b.detto.length, 1); assert.ok(b.detto[0].endsWith(TESTI[lingua].stampede.riprendiTesto)); assert.equal(b.partita.fatto[0], atteso);
  }
});
test('John e Jane ne parlano una volta sola: quando i boss escono e quando tornano sotto', async () => {
  const altre = Object.keys(ASPETTO.borgo.scene).filter(s => !['risorti', 'quiete'].includes(s));
  for (const lingua of LINGUE) {
    const b = villaggio('giardino', { lingua, dove: 'torre', scene: [...altre, ...ASPETTO.borgo.segnate] }), { scene, stampede } = { scene: ASPETTO.borgo.scene, ...b.partita.progressi };
    let rapiti = 0; b.partita.rapimento = async () => { rapiti++; };   // la scena è in mezzanino-pagine.js: qui conta che parta subito dopo
    await b.racconta(); assert.equal(b.detto.length, scene.risorti.length); assert.ok(b.partita.scene.includes('risorti'));
    stampede.vinte = 1; b.arriva('cimitero', 'fossa'); b.detto.length = 0;
    await b.racconta(); assert.equal(b.detto.length, scene.quiete.length);
    assert.equal(rapiti, R.daRapire ? 1 : 0);
    if (rapiti) b.partita.progressi.stampede.vinte = 0;     // qui non manca nessuno
    b.detto.length = 0; b.arriva('borgo', 'torre'); await b.racconta(); assert.deepEqual(b.detto, []);
    assert.doesNotMatch(b.detto.join(), /undefined|\{/);
  }
});
test('i disegni del villaggio e del cimitero di notte ci sono tutti', () => {
  const file = [...Object.values(ASPETTO.borgo.cose).flat(), ...ASPETTO.sfondo.map(s => s.fogli.cimitero), ...Object.values(ASPETTO.borgo.mappe).flat()];
  assert.equal(ASPETTO.borgo.cose.alberoSecco.length, 3); assert.equal(ASPETTO.borgo.cose.fontana.length, 2); assert.ok(ASPETTO.ambienti.cimitero);
  for (const f of file) { assert.ok(f, 'manca un nome'); assert.ok(fs.existsSync(path.join(grafica, f)), f); }
});
