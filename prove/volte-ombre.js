// Un'ombra affrontata più volte insieme, nelle pagine e nello scontro: quante volte si sceglie, che cosa si legge, e la vita sulla barra. node --test prove/volte-ombre.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [851, 424], [1440, 760], [360, 640], [360, 740], [412, 915]], SEI = require('./carica').seiGilda(DATI), RINASCE = R.tombe.find(id => DATI.nemici[id].rinasce);
global.document = { fullscreenEnabled: true };
const { Pannello, ALTO_TURNO, Stati, TASTI_SCONTRO } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'aspettoDi', 'Effetti', ['mattoni.js', 'stati.js'].map(leggi).join('\n') + require('./pannello') + '; return { Pannello, ALTO_TURNO, Stati, TASTI_SCONTRO };')(ASPETTO, DATI, DATI, R, TESTI, id => ASPETTO.unita[id], { tocco: f => f() });

// Davanti a una tomba, con tutto già finito e la gilda al completo. vinte: quante volte quell'ombra è già caduta
function pagina(lingua, largo, alto, tomba = 're', { vinte = 1, luogo = 'tomba' } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo]?.(S.corpo, S.partita)), p = S.partita, pr = p.progressi;
  for (const m of [pr.completate, pr.vinti]) for (const id in m) m[id] = 1;
  Object.assign(pr, { oro: 1e7, quest: 3, prove: 1 });
  require('./carica').sede(R, pr); for (const id of SEI) R.arruola(pr, id);
  for (let id; (id = R.reclutaInArrivo(pr));) R.accogli(pr, id);
  pr.ombre[tomba] = vinte;
  Object.assign(p, { partenze: 0, piano() { this.partenze++; }, borgo: { arriva() {}, tocca: true } });
  Object.assign(S, { tombaScelta: tomba, vai(l) { this.luogo = l; this.rifai(); }, luogo });
  S.rifai();
  return S;
}
const scritte = S => [...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' '), conta = S => S.volteTomba(), tasto = (S, t) => S.cornice.tocchi.find(q => q.tasto === t);
const premi = (S, t) => { const q = tasto(S, t), sotto = S.cornice.tocca(q.x + q.l / 2, q.y + q.a / 2); sotto?.azione(); }, chiave = (S, key, altro = {}) => S.tastoTomba({ key, ...altro });

for (const [largo, alto] of FORMATI) for (const lingua of LINGUE) test(`tomba ${largo}x${alto} ${lingua}: il contatore si vede sempre, e niente esce o si tocca`, () => {
  for (const tomba of R.tombe) for (const vinte of [0, 12]) {
    const S = pagina(lingua, largo, alto, tomba, { vinte }), { cornice: c, corpo: f } = S, fermi = JSON.stringify(['meno', 'piu', 'entra'].map(t => { const { x, y, l, a } = tasto(S, t); return [x, y, l, a]; }));
    for (const n of [1, 3, R.volteMassime(tomba)]) {
      while (conta(S) < n) premi(S, 'piu');
      const caso = `${tomba} x${n}`, bassi = c.scritte.filter(q => q.y > alto - 110), pulsanti = ['meno', 'piu', 'entra'].map(t => tasto(S, t));
      assert.equal(JSON.stringify(pulsanti.map(({ x, y, l, a }) => [x, y, l, a])), fermi, `${caso}: i pulsanti stanno fermi`);
      for (const q of [...pulsanti, ...bassi]) assert.ok(q.x >= 8 && q.x + q.l <= largo - 8 && q.y + q.a <= alto - 4, `${caso}: "${q.t}" esce`);
      for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" esce`);
      const entra = c.pulsanti.find(b => b.t === S.partita.tOmbra(tomba, 'sfida'));
      assert.ok(entra && entra.l - c.larga(entra.t) >= 16, `${caso}: il pulsante è stretto`);
      for (const [i, q] of bassi.entries()) {
        for (const k of bassi.slice(i + 1)) assert.ok(Math.abs(k.y - q.y) >= 11 || k.x + k.l <= q.x || q.x + q.l <= k.x, `${caso}: "${q.t}" e "${k.t}" si toccano`);
        for (const b of pulsanti) assert.ok(dentro(q, b) || q.y + q.a <= b.y - 7 || q.x + q.l <= b.x - 7 || q.x >= b.x + b.l + 7, `${caso}: "${q.t}" troppo vicina a un pulsante`);   // 7: quanto sporge il tasto da premere
      }
      assert.ok(!/undefined|NaN|\{\w+\}|grafica\.|cimitero\./.test(scritte(S)), scritte(S));
    }
  }
});
test('alla misura di Juan più volte insieme si vede tutto senza scorrere, anche alla prima vittoria con le lacrime', () => {
  for (const lingua of LINGUE) for (const n of [2, 10]) for (const vinte of [0, 5]) {
    const S = pagina(lingua, 640, 360, R.fonte('lui'), { vinte });
    while (conta(S) < n) premi(S, 'piu');
    assert.ok(S.massimo <= 37, `${lingua} x${n}: ${S.massimo}`);   // 37: il foglio delle prove comincia più in basso di quello vero
  }
});
test('più, meno, frecce e controller: da una al massimo, e non oltre', () => {
  const S = pagina('it', 640, 360), massime = R.volteMassime('re');
  assert.equal(conta(S), 1);
  premi(S, 'meno'); assert.equal(conta(S), 1); assert.ok(tasto(S, 'meno').ferma);
  premi(S, 'piu'); chiave(S, 'ArrowRight'); chiave(S, '+'); assert.equal(conta(S), 4);
  chiave(S, 'ArrowLeft'); chiave(S, '-'); assert.equal(conta(S), 2);
  chiave(S, '-', { ctrlKey: true }); assert.equal(conta(S), 2, 'lo zoom del browser non conta');
  for (let i = 0; i < massime + 3; i++) chiave(S, 'ArrowRight', { repeat: true });
  assert.equal(conta(S), massime); assert.ok(tasto(S, 'piu').ferma && !tasto(S, 'meno').ferma);
  const { Controller } = new Function('ASPETTO', 'TESTI', 'Phaser', 'Effetti', leggi('controller.js') + '; return { Controller };')(ASPETTO, TESTI, { Scene: class {} }, { tocco: f => f(), fai() {} });
  Controller.partita = S.partita; S.partita.schermate = S;
  Controller.pagina('veloce'); Controller.pagina('veloce'); Controller.pagina('auto');
  assert.equal(conta(S), massime - 1);
  // Il cursore passa dal pulsante per cominciare al più e al meno
  S.scorreX = 0; const vicino = verso => Controller.muovi(verso);
  Controller.fuoco = { foglio: 'cornice', x: tasto(S, 'entra').x, y: tasto(S, 'entra').y };
  vicino('sinistra'); assert.equal(Controller.scelta().t.tasto, 'piu'); vicino('sinistra'); assert.equal(Controller.scelta().t.tasto, 'meno');
});
test('il premio che si legge è quello di tutte le volte, e l\'avviso c\'è solo sopra a una', () => {
  for (const lingua of LINGUE) for (const [tomba, vinte] of [['regina', 0], ['regina', 5], ['guardiano', 0]]) {
    const S = pagina(lingua, 1440, 760, tomba, { vinte }), { partita: p } = S, avviso = n => p.t('grafica.volte.avviso', { volte: n });
    for (const n of [1, 2, 7]) {
      while (conta(S) < n) premi(S, 'piu');
      const essenza = R.premioOmbra(p.progressi, tomba, vinte, n), lacrime = R.lacrimeOmbra(p.progressi, tomba, n), testo = scritte(S);
      assert.equal(testo.includes(avviso(n)), n > 1);
      assert.equal(testo.includes(p.t('grafica.volte.' + (vinte ? 'essenza' : 'essenzaPrima'), { essenza })), n > 1, testo);
      assert.equal(testo.includes(p.t('grafica.volte.lacrime', { lacrime, chi: S.perChi(tomba) })), n > 1 && lacrime > 0);
      assert.ok(testo.includes(p.t('grafica.volte.' + (n > 1 ? 'tante' : 'una'), { volte: n })));
    }
  }
});
test('il numero resta tornando alla stessa tomba, e riparte da uno su un\'altra', () => {
  const S = pagina('it', 640, 360);
  premi(S, 'piu'); premi(S, 'piu');
  S.vai('squadraTomba'); S.vai('tomba'); assert.equal(conta(S), 3);
  S.tombaScelta = 'colosso'; S.vai('tomba'); assert.equal(conta(S), 1);
  S.tombaScelta = 're'; S.vai('tomba'); assert.equal(conta(S), 1);
});
test('si parte con le volte scelte, con le due squadre, dal pulsante e con Invio; la prova della strega non chiede niente', () => {
  for (const conGilda of [false, true]) for (const come of [S => premi(S, 'entra'), S => chiave(S, 'Enter')]) {
    const S = pagina('it', 640, 360); S.conGilda = conGilda;
    premi(S, 'piu'); premi(S, 'piu'); come(S);
    const { stato, partenze } = S.partita;
    assert.deepEqual([stato.tomba, stato.volte, !!stato.gilda, partenze, stato.nemici[0].volte], ['re', 3, conGilda, 1, 3]);
  }
  const S = pagina('it', 640, 360); S.tombaScelta = R.PROVA; S.partita.progressi.prove = 0; S.rifai();
  assert.ok(!tasto(S, 'piu') && !tasto(S, 'meno'));
  chiave(S, 'ArrowRight'); assert.equal(conta(S), 1);
  premi(S, 'entra'); assert.deepEqual([S.partita.stato.tomba, S.partita.stato.volte], [R.PROVA, 1]);
});
test('riprendere, abbandonare e fine dello scontro dicono quante volte', () => {
  for (const lingua of LINGUE) for (const n of [1, 4]) {
    const S = pagina(lingua, 1440, 760, 'regina'), { partita: p } = S, capo = p.nomeCapo('regina') + (n > 1 ? ' x4' : '');
    p.sfida('regina', false, n);
    assert.equal(S.testoRun(p.stato), p.tOmbra('regina', 'inCorso', { capo }));
    S.vai('abbandona'); assert.ok(scritte(S).includes(p.tOmbra('regina', 'abbandonaTesto', { capo })));
    p.stato.fase = 'uscita'; Object.assign(p.stato.guadagni, { essenzaOmbre: 96, lacrime: n });
    S.vai('riepilogo');
    for (const t of [p.tOmbra('regina', 'ombra', { capo }), p.t(n > 1 ? 'grafica.volte.uscita' : 'strega.uscita', { lacrime: n, chi: S.perChi('regina') })]) assert.ok(scritte(S).includes(t), `${t} in ${scritte(S)}`);
  }
});

// --- Nello scontro ---
const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((s, c) => s + (avanza.get(c.charCodeAt(0)) || 0), 0);
function inAlto(lingua, largo, alto, volte, furia) {
  const S = pagina(lingua, largo, alto, 'regina'), p = S.partita, F = p.stanza.formato, schede = [], testi = [], zona = () => ({ input: {}, setPosition() { return this; }, setSize() { return this; } });
  p.sfida('regina', false, volte);
  Object.assign(p, { turni: [1], furia, round: 199 });
  const P = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato: F }, larga, icona() {}, scheda: (x, y, l, a) => schede.push({ x, y, l, a }), testo: (x, y, t) => testi.push({ x, y, l: larga(t), a: 11, t }), TASTI: TASTI_SCONTRO.map(t => ({ ...t, zona: zona() })), zonaBuff: zona(), zonaPausa: zona() });
  P.disponiTasti(); P.disegnaPiano(); P.disegnaPausa(); P.disegnaTasti();
  return { P, F, p, schede, testi };
}
test('in alto: quante volte e il premio sommato, senza coprire niente', () => {
  for (const lingua of LINGUE) for (const [l, a] of FORMATI) for (const volte of [1, 3, 10]) for (const furia of [1, 6]) {
    const { P, F, p, schede, testi } = inAlto(lingua, l, a, volte, furia), caso = `${lingua} ${l}x${a} x${volte} furia ${furia}`, [x, y] = F.turni;
    const tutti = [{ x, y, l: P.postoTurno(DATI.generali.azioniInBarra + 1) - 3, a: ALTO_TURNO }, ...schede];
    for (const [i, q] of tutti.entries()) for (const r of tutti.slice(i + 1)) assert.ok(q.x + q.l <= r.x || r.x + r.l <= q.x || q.y + q.a <= r.y || r.y + r.a <= q.y, `${caso}: ${JSON.stringify([q, r])}`);
    for (const t of testi) assert.ok(schede.some(r => dentro(t, r)), `${caso}: "${t.t}" esce`);
    assert.ok(testi.some(t => [P.nomePiano(), 'x' + volte].includes(t.t)), `${caso}: manca quante volte`); if (l >= 640) assert.ok(testi.some(t => t.t === P.nomePiano()), `${caso}: manca il nome`); assert.equal(P.nomePiano().endsWith('x' + volte), volte > 1, caso);
    if (l >= 640) assert.ok(P.tutteLeVoci, `${caso}: mancano le lacrime`);
    assert.deepEqual(P.vociBuff().map(v => v.testo), [`+${R.premioOmbra(p.progressi, 'regina', 1, volte)}`, `+${volte}`], caso);
  }
});
test('la vita sta sulla barra anche dieci volte più grande', () => {
  for (const lingua of LINGUE) {
    const p = pagina(lingua, 640, 360).partita, P = Object.assign(Object.create(Pannello.prototype), { partita: p, larga });
    for (const vita of [7, 9999, 123456, 46811335, 99999999, 468113350, 1999999999]) {
      const pezzi = [];
      P.vitaSuBarra((x, y, t) => pezzi.push([x, x + larga(t)]), 0, vita);
      assert.ok(Math.min(...pezzi.map(q => q[0])) >= -38 && Math.max(...pezzi.map(q => q[1])) <= 38, `${lingua} ${vita}: ${pezzi}`);
    }
  }
});
test('le percentuali accanto all\'ombra valgono sulla barra più lunga, e il crollo dice il round giusto', () => {
  const S = pagina('it', 640, 360, RINASCE), p = S.partita, G = DATI.generali, su = (tomba, k, volte) => { p.progressi.vinti[tomba] = 1; const s = R.iniziaOmbra(p.progressi, 5, tomba, null, volte), n = s.nemici[0]; return Stati.nemico(n, new Map(s.nemici.map(x => [x.id, x]))).find(([id]) => id === k)?.[1]; };
  for (const n of [1, 2, 5, 10]) {
    assert.equal(su(RINASCE, 'rinasce', n), Math.round(G.rinascita.sotto / n * 100) + '%');
    assert.equal(su('impresario', 'duro', n), Math.round(DATI.nemici.impresario.tettoColpo / n * 100) + '%');
  }
  let detto;
  Object.assign(p, { stato: { regione: 'cripta' }, dico: f => { detto = f(); }, stanza: { scossa() {}, pausa() {} } });
  p.ev_crollo({ tipo: 'crollo', fine: 60 });
  assert.equal(detto, p.t('ui.crollo', { fine: 60, regione: p.nomeRegione() }));
});
