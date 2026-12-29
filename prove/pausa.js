// La pausa dello scontro ha un pulsante e un riquadro suoi, separati da quello dei buff: node --test prove/pausa.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), lingue = Object.keys(TESTI), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + require('./pannello') + '; return { Pannello, ALTO_TURNO };')(ASPETTO, DATI, DATI, R);
const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), misure = [[640, 360], [720, 360], [851, 424], [1440, 760], [360, 640], [412, 915], [1080, 1080]];
global.document = { fullscreenEnabled: true };
global.schermoIntero = () => {};
global.Suono = { LIVELLI: [0, 1, 2, 3], livello: () => 2, volume() {} };

// Il pannello in alto, senza disegnarlo: dove finiscono riquadri e scritte
function inAlto(lingua, largo, alto, stato, furia = 1) {
  const p = schermata(lingua, largo, alto, () => {}).partita, F = ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto), schede = [], scritte = [], niente = () => {};
  const P = Object.assign(Object.create(Pannello.Pannello.prototype), { partita: p, scena: { formato: F }, icona: niente, TASTI: [{ x: largo - 176 }], scheda: (x, y, l, a) => schede.push({ x, y, l, a }),
    larga: t => [...t].reduce((s, c) => s + (avanza.get(c.charCodeAt(0)) || 0), 0), testo(x, y, t) { scritte.push({ x, y, l: this.larga(t), a: 11, t }); } });
  Object.assign(p, { turni: [1], furia, round: 20, stato: { regione: 'cripta', piano: 1, buff: [], fase: 'azione', guadagni: {}, ...stato } });
  P.disegnaPiano(); P.disegnaPausa();
  return { F, P, schede, scritte };
}
for (const [largo, alto] of misure) for (const lingua of lingue) test(`pulsanti in alto ${largo}x${alto} ${lingua}: nessuno ne copre un altro`, () => {
  const casi = [...Object.keys(DATI.regioni).map(regione => ({ regione, piano: 10 })), { ondata: 12 }, { tomba: 're' }, { tomba: R.PROVA, prove: 0 }];
  for (const stato of casi) for (const furia of [1, 2.5]) {
    const { F, P, schede, scritte } = inAlto(lingua, largo, alto, stato, furia), [x, y] = F.turni;
    const turni = { x, y, l: P.postoTurno(DATI.generali.azioniInBarra + 1) - 3, a: Pannello.ALTO_TURNO }, tutti = [turni, ...schede, { x: largo - 176, y: F.tasti, l: 172, a: 28 }];
    assert.equal(schede.length, 3);
    for (const q of tutti) for (const r of tutti) if (q !== r) assert.ok(q.x + q.l <= r.x || r.x + r.l <= q.x || q.y + q.a <= r.y || r.y + r.a <= q.y, JSON.stringify([stato, furia, q, r]));
    for (const s of scritte) assert.ok(schede.some(r => dentro(s, r)), `"${s.t}" esce`);
  }
});
for (const [largo, alto] of [[640, 360], [360, 640]]) for (const lingua of lingue) test(`riquadro della pausa ${largo}x${alto} ${lingua}`, () => {
  for (const stato of [{}, { ondata: 2 }, { tomba: 're' }, { tomba: R.PROVA, prove: 0 }]) {
    const S = schermata(lingua, largo, alto, S => S.pausa(S.corpo, S.partita)), p = S.partita;
    p.stato = { regione: 'cripta', buff: [], guadagni: {}, ...stato };
    p.borgo = { tocca: false };
    p.stanza.formato = ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto);
    S.rifai();
    const testi = S.corpo.pulsanti.map(b => b.t), volumi = S.corpo.pulsanti.slice(1, 9).map(b => b.y);
    assert.equal(new Set(volumi).size, 2, 'i volumi stanno su una riga ciascuno');
    for (const t of [p.t('grafica.continua'), S.tornando(p.stato)]) assert.equal(testi.filter(x => x === t).length, 1, t);
    assert.equal(testi[0], p.t('grafica.continua'));
    for (const q of S.corpo.tocchi) assert.ok(q.x >= 0 && q.x + q.l <= p.stanza.formato.finestra - 4, 'un pulsante esce dal riquadro');
    assert.equal(S.massimo, 0, 'si legge tutto senza scorrere');
    S.luogo = 'pausa'; S.indietro(); assert.equal(S.luogo, null);
  }
});
test('il riquadro dei buff non fa più da pausa', () => {
  const S = schermata('it', 640, 360, S => S.buffPresi(S.corpo, S.partita));
  S.partita.stato = { regione: 'cripta', buff: [], potenziati: [], guadagni: {} };
  S.rifai();
  assert.deepEqual(S.corpo.pulsanti.map(b => b.t), [S.partita.t('grafica.continua')]);
});
test('barra dei turni: la bandierina sta dove finisce un round, mai prima di chi agisce ora', () => {
  const P = Object.create(Pannello.Pannello.prototype), fini = (...round) => P.finiRound(round.map(round => ({ round }))).map(f => [f.round, f.i]);
  assert.deepEqual(fini(3, 3, 3, 4, 4), [[4, 3]]);
  assert.deepEqual(fini(3, 4, 4, 5), [[4, 1], [5, 3]]);
  assert.deepEqual(fini(3, 3), []);
  assert.deepEqual(fini(), []);
});
