// La pagina di un pezzo di gear, dove lo si alza e lo si azzera: tutto dentro al suo riquadro, livelli, upgrade, ascese, Max, conferma, tastiera e controller: node --test prove/pagina-pezzo.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Valute, schermata, dentro } = require('./schermata'), D = R.dati, CG = D.crescitaGear, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni), LINGUE = Object.keys(TESTI);
const FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 747], [412, 915], [541, 981]], CIMA = D.gear.spada.livelli.length, REFINE = CG.refine.prezzi.length;
function progressi(quante = REGIONI.length, oro = 1e6) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id] && DATI.personaggi[id].ruolo !== 'protagonista');
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); p.stampede.vinte = 1; R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  for (const id of Object.keys(p.gear)) if ((R.soleAperte(p) || !D.ulti[D.gear[id].ulti]?.sola) && R.livelloMassimo(p, id)) p.gear[id] = 1;
  return Object.assign(p, { oro, rune: 5 });
}
function apri(pr, id, [largo, alto] = [640, 360], lingua = 'it', nomi, da = 'eroi') {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi);
  Object.assign(S.partita, { progressi: pr, stato: null }); S.partita.squadra.scelta = true;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(S, { disegnaCursore() {}, luogo: da, ramo: D.gear[id].per, parte: da === 'eroi' ? 'gear' : null });
  for (const f of [S.cornice, S.corpo]) { const scrive = f.testo; f.testo = (x, y, t, colore, scala = 1) => { const o = scrive.call(f, x, y, t, colore, scala), q = f.scritte.at(-1); q.l *= scala; q.a *= scala; q.scala = scala; q.colore = colore; return o; }; }
  S.apriPezzo(id);
  return S;
}
const tutto = S => [...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t).join(' ').replace(/\s+/g, ' '), tasto = (S, t) => S.cornice.tocchi.find(q => q.tasto === t), premi = (S, t) => { S.quietaTiro = 0; tasto(S, t).azione(); }, letto = (S, t) => tutto(S).includes(t.replace(/\s+/g, ' '));
// Quante volte è salita ogni riga
const presi = (pr, id) => R.substatDi(pr, id).map(r => r.length - 2), siCoprono = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.a && b.y < a.y + a.a;

function controlla(S, caso) {
  const { largo, alto } = S.partita.stanza.formato, { corpo: f, cornice: c, taglio: t } = S, y = alto - ASPETTO.pezzo.piede;
  assert.ok(!/undefined|\{|NaN|grafica\.|Infinity/.test(tutto(S)), `${caso}: ${tutto(S)}`);
  assert.deepEqual([t.x, t.y, t.width, t.y + t.height], [0, 37, largo, y], caso);
  for (const [foglio, r] of [[f, { x: 4, y: 0, l: largo - 8, a: 1e4 }], [c, { x: 0, y: 0, l: largo, a: alto }]]) {
    for (const q of [...foglio.scritte, ...foglio.schede]) assert.ok(dentro(q, r), `${caso}: "${q.t ?? 'un riquadro'}" esce dallo schermo`);
    for (const [i, q] of foglio.scritte.entries()) {
      for (const o of foglio.scritte.slice(i + 1)) assert.ok(!siCoprono(q, o), `${caso}: "${q.t}" sopra a "${o.t}"`);
      for (const b of foglio.schede) assert.ok(dentro(q, b) || !siCoprono(q, b), `${caso}: "${q.t}" sta a metà di un riquadro`);
    }
    for (const b of foglio.pulsanti) for (const o of foglio.pulsanti) assert.ok(o === b || !siCoprono(b, o), `${caso}: due pulsanti si coprono`);
  }
  const testi = [...Object.values(TESTI[S.partita.lingua].grafica.pezzo), ...Object.values(TESTI[S.partita.lingua].grafica.substat), S.v('annulla'), S.pz('azzeraSi', { oro: S.partita.cifra(R.rimborsoGear(S.partita.progressi, S.pezzoAperto.id)) }), ''];
  for (const b of [...f.pulsanti, ...c.pulsanti]) assert.ok(testi.includes(b.t), `${caso}: il pulsante "${b.t}" è tagliato`);
  for (const b of c.pulsanti.filter(b => b.y > y)) assert.ok(b.l >= 60 && b.a >= 34, `${caso}: pulsante piccolo`);
  // Nessun tasto finisce sopra a un'altra scritta: sporge di 7 punti sopra al suo pulsante, in mezzo
  for (const foglio of [f, c]) for (const t of foglio.tocchi.filter(t => t.tasto && t.y > 12)) for (const q of foglio.scritte) assert.ok(!siCoprono(q, { x: t.x + t.l / 2 - 10, y: t.y - 7, l: 20, a: 7 }), `${caso}: il tasto copre "${q.t}"`);
}

for (const formato of FORMATI) for (const lingua of LINGUE) test(`${formato.join('x')} ${lingua}: ci sta tutto, per ogni pezzo e a ogni punto della crescita`, () => {
  const larghi = Object.fromEntries(TUTTI.map((id, i) => [id, i % 2 ? '@@@@@@@@@@' : '']));
  for (const id of Object.keys(D.gear).filter(g => TUTTI.includes(D.gear[g].per))) for (const [livello, refine, oro] of [[0, 0, 100], [1, 0, 0], [4, 1, 1e6], [15, 7, 1e6], [25, 8, 1e6], [27, 8, 5], [28, 8, 1e6]]) {
    const pr = progressi(REGIONI.length, 1e9), caso = `${id} ${livello}`; pr.gear[id] = livello && 1; pr.ultiComprate = [...R.ultiInVendita];
    for (let n = 1; n < livello; n++) assert.ok(R.compra(pr, id, n * 7919), caso);
    if (refine) pr.refine[id] = refine; pr.oro = oro;
    const S = apri(pr, id, formato, lingua, larghi); controlla(S, caso);
    if (!livello) { assert.ok(letto(S, S.pz('daComprare', { chi: S.partita.nomeEroe(D.gear[id].per) }).split(' ').at(-1)) && !tasto(S, 'indossa')); continue; }
    assert.ok(letto(S, S.livelloPezzo(livello)) && letto(S, S.pz('refine', { refine, massimo: REFINE })) && letto(S, S.pz('presi', { quanti: R.upgradeA(livello), tutti: 5 })), caso);
    const main = R.effettiGear(id, livello, refine)[R.principale(id)];
    const k = R.principale(id), resa = k.startsWith('resa'), scritta = [resa ? S.su('rese.' + k) : k === 'attacco' ? 'ATK' : 'HP', resa ? S.scriveResa(main) : S.partita.cifra(main)], grandi = S.corpo.scritte.filter(q => q.scala === 2).map(q => q.t);
    if (main && (grandi.length || !resa)) assert.deepEqual(grandi, scritta, caso); else if (main) assert.ok(scritta.every(t => S.corpo.scritte.some(q => q.t === t)), `${caso}: dove il doppio non ci sta si legge in piccolo`);
    S.quietaTiro = 0; if (livello > 1) { S.azzeraPezzo(); controlla(S, `${caso} da azzerare`); S.azzerando = null; S.rifai(); }
    if (S.siAlza(id)) { S.quietaTiro = 0; S.alzaPezzo(true); controlla(S, `${caso} alzato`); S.quietaTiro = 0; S.azzeraPezzo(); S.quietaTiro = 0; S.azzeraPezzo(); controlla(S, `${caso} azzerato`); }
  }
});
for (const formato of [[640, 360], [360, 640]]) for (const lingua of LINGUE) test(`${formato.join('x')} ${lingua}: ogni stat, anche con cinque upgrade sulla stessa riga, si legge intera`, () => {
  const pr = progressi(), S = apri(pr, 'spada', formato, lingua), voci = R.vociSubstat(), alto = D.substat.gradi.length - 1;
  pr.gear.spada = 25;
  for (let k = 0; k < voci.length; k++) {
    const righe = Array.from({ length: 5 }, (_, i) => [voci[(k + i) % voci.length], alto, ...(i ? [] : Array(5).fill(alto))]); pr.substat.spada = { righe, mancati: 0 };
    S.salito = { righe: righe.map(([stat], posto) => ({ posto, stat, gradi: [alto] })) }; S.rifai(); controlla(S, voci[k]);
    for (const [stat, ...gradi] of righe) assert.ok(S.corpo.scritte.some(q => q.t === S.valoreStat(stat, ...gradi)), `${stat} ${S.valoreStat(stat, ...gradi)}`);
    assert.ok(S.corpo.scritte.some(q => q.t === '+5'), 'il numerino');
  }
});

test('si alza un livello alla volta: prezzo, prima e dopo, e a ogni 5 si legge quale substat è salita e di quanto', () => {
  const pr = progressi(), S = apri(pr, 'spada');
  for (let n = 1; n < CIMA; n++) {
    const prossimo = R.prossimoLivello(pr, 'spada'), oro = pr.oro, prima = structuredClone(R.substatDi(pr, 'spada')), scritto = t => assert.ok(letto(S, t), `${n}: manca "${t}" in ${tutto(S)}`);
    if (S.salito) { S.salito = null; S.rifai(); }
    scritto(`${S.livelloPezzo(n)} → ${S.livelloPezzo(n + 1)}`); scritto(S.pz(prossimo.ascesa ? 'ascendi' : 'alza')); scritto(S.partita.cifra(prossimo.prezzo));
    if (prossimo.sconto) scritto(S.pz('scontato', { percento: Math.round(prossimo.sconto * 100) }));
    scritto(`${S.partita.cifra(R.effettiGear('spada', n).attacco)} → ${S.partita.cifra(R.effettiGear('spada', n + 1).attacco)}`);
    if (n >= CG.livelli) scritto(S.pz('soloMain', { stat: 'ATK', livello: CG.livelli })); else if ((n + 1) % CG.upgrade) scritto(S.pz('sale', { livello: Math.ceil((n + 1) / CG.upgrade) * CG.upgrade })); else scritto(S.pz('adesso'));
    S.quietaTiro = 0; tasto(S, 'sblocca').azione();
    assert.deepEqual([pr.gear.spada, pr.oro], [n + 1, oro - prossimo.prezzo]);
    const dopo = R.substatDi(pr, 'spada'), posto = dopo.findIndex((r, i) => r.length > prima[i].length);
    assert.equal(posto >= 0, n + 1 <= CG.livelli && (n + 1) % CG.upgrade === 0);
    if (posto < 0) continue;
    scritto(S.pz('salita', { elenco: `${S.senzaSegno(S.nomeStat(dopo[posto][0]))} ${S.valoreStat(dopo[posto][0], dopo[posto].at(-1))}` }));
    tasto(S, 'sblocca').azione(); assert.equal(pr.gear.spada, n + 1, 'un doppio tocco non copre subito l\'upgrade appena letto');
  }
  assert.ok(letto(S, S.pz('cima')) && letto(S, S.pz('arrivato')) && tasto(S, 'sblocca').ferma && !tasto(S, 'massimo'));
  assert.equal(presi(pr, 'spada').reduce((t, n) => t + n, 0), CG.livelli / CG.upgrade);
});
test('Max arriva fin dove si paga, attraversa le ascese e dice tutte le substat salite', () => {
  for (const oro of [1e6, 700, 300]) {
    const pr = progressi(REGIONI.length, oro), S = apri(pr, 'spada'), fino = R.finoGear(pr, 'spada');
    assert.ok(letto(S, S.l('max', { livello: S.numeroLivello(fino.livello) })) && letto(S, S.partita.cifra(fino.costo.oro)));
    tasto(S, 'massimo').azione();
    assert.deepEqual([pr.gear.spada, pr.oro, S.partita.salvati], [fino.livello, oro - fino.costo.oro, 1]);
    R.substatDi(pr, 'spada').forEach(([stat, , ...gradi]) => { if (gradi.length) assert.ok(letto(S, `${S.senzaSegno(S.nomeStat(stat))} ${S.valoreStat(stat, ...gradi)}`), stat); });
  }
  const pr = progressi(REGIONI.length, 0), S = apri(pr, 'spada'), { prezzo } = R.prossimoLivello(pr, 'spada'); assert.ok(!tasto(S, 'massimo') && tasto(S, 'sblocca').ferma && letto(S, S.pz('oro', { manca: S.partita.cifra(prezzo) })));
  S.alzaPezzo(); S.alzaPezzo(true); assert.deepEqual([pr.gear.spada, pr.oro], [1, 0]);
});
test('azzerare chiede un secondo tocco, dice quanto torna e che cosa si perde, e un doppio tocco non basta', () => {
  const pr = progressi(), S = apri(pr, 'spada'), base = structuredClone(R.substatDi(pr, 'spada'));
  assert.ok(tasto(S, 'indossa').ferma, 'al primo livello non c\'è niente da azzerare'); S.azzeraPezzo(); assert.ok(!S.azzerando);
  pr.refine.spada = 2; S.alzaPezzo(true); S.quietaTiro = 0;
  const oro = pr.oro, torna = R.rimborsoGear(pr, 'spada'), livello = pr.gear.spada, cifra = S.partita.cifra(torna);
  tasto(S, 'indossa').azione(); assert.equal(pr.gear.spada, livello);
  assert.ok(letto(S, S.pz('azzeraTesto', { oro: cifra, percento: 50, numero: 5 })) && letto(S, S.pz('azzeraSi', { oro: cifra })), tutto(S));
  tasto(S, 'indossa').azione(); assert.equal(pr.gear.spada, livello, 'subito dopo non vale');
  tasto(S, 'sblocca').azione(); assert.ok(!S.azzerando && !letto(S, S.pz('azzeraSi', { oro: cifra })), 'annulla'); assert.equal(pr.gear.spada, livello);
  premi(S, 'indossa'); premi(S, 'indossa');
  assert.deepEqual([pr.gear.spada, pr.oro, R.refineDi(pr, 'spada'), R.substatDi(pr, 'spada')], [1, oro + torna, 2, base]);
  assert.ok(letto(S, S.pz('azzerato', { oro: cifra })));
});
test('fermo: dice quale zona finire. In attesa di un tiro: porta lì. Da comprare: porta al negozio', () => {
  for (let quante = 0; quante < REGIONI.length; quante++) {
    const pr = progressi(quante); for (const id of ['spada', 'corazza']) {
      if (!D.gear[id].iniziale) continue;
      R.compraMax(pr, id); const S = apri(pr, id), zona = R.zonaGear(pr, id);
      if (pr.gear[id] === CIMA) continue;
      assert.ok(zona && letto(S, S.pz('ferma', { regione: S.partita.nomeRegione(zona) })), `${quante} ${zona}`); assert.ok(tasto(S, 'sblocca').ferma);
    }
  }
  const pr = progressi(), stat = R.vociSubstat().find(k => !R.bloccoTiro(pr, 'spada', 0, k)); pr.tiro = { id: 'spada', posto: 0, stat, grado: 0 };
  const S = apri(pr, 'spada'); assert.ok(letto(S, S.pz('sospeso')) && !tasto(S, 'indossa')); S.alzaPezzo(); assert.equal(pr.gear.spada, 1);
  tasto(S, 'sblocca').azione(); assert.deepEqual([S.luogo, S.parte, S.sub.id], ['bottega', 'substat', 'spada']);
  for (const [id, luogo] of [['spada', 'negozio'], ['pugniValanga', 'bottega']]) { const q = progressi(); q.gear[id] = 0; const T = apri(q, id); tasto(T, 'sblocca').azione(); assert.deepEqual([T.luogo, T.pezzo, T.ramo], [luogo, id, D.gear[id].per]); }
});
test('si apre prima che ci sia la sala d\'armi, senza parlare di substat da cambiare', () => {
  const pr = progressi(0), S = apri(pr, 'spada');
  assert.ok(!R.substatAperte(pr) && !letto(S, S.pz('cambia')) && !letto(S, S.pz('prima')) && letto(S, S.pz('negozio')));
  premi(S, 'sblocca'); assert.equal(pr.gear.spada, 2);
  assert.deepEqual(Object.keys(Valute.pagina(S, pr)), ['oro']);
});
test('da dove si viene si torna, anche dopo aver guardato altri pezzi; dalla scheda allo stesso punto', () => {
  const pr = progressi(), S = apri(pr, 'spada', [360, 640]); S.massimo = 1e4;
  const pezzi = S.pezziDi('lui', 'spada'); assert.deepEqual(pezzi.slice(0, 2), Object.values(pr.equip.lui)); S.cambiaTab(-1); assert.equal(S.pezzoAperto.id, 'spada');
  for (const id of pezzi.slice(1)) { S.cambiaTab(1); assert.equal(S.pezzoAperto.id, id); } S.cambiaTab(1); assert.equal(S.pezzoAperto.id, pezzi.at(-1));
  S.indietro(); assert.deepEqual([S.luogo, S.parte, S.ramo], ['eroi', 'gear', 'lui']);
  for (const [lettera, luogo, parte] of [['n', 'negozio', null], ['c', 'bottega', 'substat']]) {
    S.apriPezzo('corazza'); S.tastoPezzo({ key: lettera }); assert.deepEqual([S.luogo, S.parte, S.ramo], [luogo, parte, 'lui']); assert.equal(luogo === 'negozio' ? S.pezzo : S.sub.id, 'corazza');
    S.apriPezzo('corazza'); S.cambiaTab(-1); S.indietro(); assert.equal(S.luogo, luogo); assert.equal(luogo === 'negozio' ? S.pezzo : S.sub.id, 'spada');
  }
});
test('tastiera e controller: Spazio alza, X il Max, R azzera; con la domanda aperta Spazio la chiude', () => {
  const sorgente = fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  for (const come of ['tasti', 'pad']) {
    const pr = progressi(REGIONI.length, 500), S = apri(pr, 'spada'), T = { alza: ' ', azzera: 'r', max: 'x' }, P = { azzera: 'ulti', max: 'legenda' };
    Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S; Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
    const fai = cosa => { S.quietaTiro = 0; S.tasto = null; if (come === 'tasti') return io.daTastiera({ key: T[cosa], target: {} }); io.attivo = true; if (P[cosa]) return io.premi(P[cosa]); io.vaiSu(io.voci().find(v => v.t.tasto === 'sblocca')); io.premi('conferma'); };
    fai('alza'); assert.equal(pr.gear.spada, 2, come);
    fai('azzera'); assert.ok(S.azzerando); fai('alza'); assert.ok(!S.azzerando); assert.equal(pr.gear.spada, 2);
    const { livello } = R.finoGear(pr, 'spada'); fai('max'); assert.equal(pr.gear.spada, livello);
    fai('azzera'); fai('azzera'); assert.equal(pr.gear.spada, 1);
  }
});
test('le due lingue hanno le stesse voci, senza lineette lunghe', () => {
  const [a, b] = LINGUE.map(l => TESTI[l].grafica.pezzo); assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort());
  for (const t of [...Object.values(a), ...Object.values(b)]) assert.ok(t && !/[—–]/.test(t), t);
});
