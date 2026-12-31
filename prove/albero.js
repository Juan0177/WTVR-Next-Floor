// Il ventaglio dello skill tree, e le colonne di quelli delle ulti condivise: in ogni formato i nodi stanno nel loro spazio e non si toccano mai. node --test prove/albero.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, R, schermata } = require('./schermata'), { ventaglio, colonne, vicini, sotto, lato, tab, statistiche, icone } = ASPETTO.albero;
const rami = [...new Set(Object.values(DATI.nodi).map(n => n.ramo))], anelli = Math.max(...Object.values(DATI.nodi).map(n => n.posto[0])) + 1;
const delleUlti = ramo => !!DATI.bottega.rami[ramo];   // stanno nella sala d'armi, sotto alla fila delle sezioni
const nodi = (ramo, quanti) => Object.values(DATI.nodi).filter(n => n.ramo === ramo && n.posto[0] < quanti).map(n => ({ anello: n.posto[0], casella: n.posto[1], piccolo: !!n.piccolo }));
// Lo spazio dell'albero negli schermi più comuni, come lo calcola la schermata. avviso: con le due righe del rimborso
const spazio = (l, a, avviso) => (a > l ? [l, a - 41 - tab.verticale - sotto - 34 - avviso] : [l - lato, a - 41 - tab.orizzontale - avviso]);
const area = (l, a, avviso, ramo) => { const [largo, alto] = spazio(l, a, avviso); return [largo, alto - (delleUlti(ramo) ? ASPETTO.sala.stacco + ASPETTO.sala.alta + 4 : 0)]; };
const schermi = [[360, 640], [360, 780], [412, 915], [640, 360], [844, 390], [720, 450], [851, 424], [1080, 1080], [1440, 760]];

test('i nodi non si toccano, non escono dai lati e in basso c\'è sempre il primo anello', () => {
  for (const [l, a] of schermi) for (const avviso of [0, 36]) for (const ramo of rami) for (let quanti = 2; quanti <= anelli; quanti++) {
    const [largo, alto] = area(l, a, avviso, ramo), forma = (delleUlti(ramo) ? colonne : ventaglio)(largo, alto, nodi(ramo, quanti)), dove = `${l}x${a} ${ramo} ${quanti}`;
    const cerchi = nodi(ramo, quanti).map(n => ({ ...n, ...forma.punto(n.anello, n.casella), r: n.piccolo ? forma.piccolo : forma.grande }));
    cerchi.forEach((p, i) => {
      assert.ok(p.x - p.r >= 4 && p.x + p.r <= largo - 4, `${dove}: esce di lato`);
      assert.ok(p.y - p.r >= 4 && p.y + p.r <= forma.alto - 4, `${dove}: esce in altezza`);
      cerchi.slice(i + 1).forEach(q => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= p.r + q.r + vicini, `${dove}: due nodi si toccano`));
    });
    assert.ok(forma.alto - alto <= 48 + 36 * Math.max(0, quanti - 9), `${dove}: si scorre troppo`);
    if (!delleUlti(ramo)) { assert.ok(forma.grande > forma.piccolo); continue; }
    // Il riquadro della ulti sta sotto alla sua colonna, senza coprire niente
    for (const [casella, q] of Object.entries(forma.piedi)) {
      const m = forma.lato / 2, sopra = cerchi.filter(n => n.casella === +casella);
      assert.ok(sopra.length && sopra.every(n => n.x === q.x && n.y + n.r + 5 <= q.y - m), `${dove}: la colonna non sta sopra alla sua ulti`);
      assert.ok(q.x - m >= 0 && q.x + m <= largo && q.y + m <= forma.alto, `${dove}: la ulti esce`);
      for (const n of cerchi) assert.ok(Math.hypot(Math.max(0, Math.abs(n.x - q.x) - m), Math.max(0, Math.abs(n.y - q.y) - m)) >= n.r, `${dove}: un nodo copre una ulti`);
      for (const [altra, k] of Object.entries(forma.piedi)) if (altra !== casella) assert.ok(Math.abs(k.x - q.x) >= forma.lato || Math.abs(k.y - q.y) >= forma.lato, `${dove}: due ulti si toccano`);
    }
  }
});
test('ogni nodo ha la sua icona', () => {
  const S = schermata('it', 640, 360, () => {});
  for (const [id, { ritocca, stat }] of Object.entries(R.dati.nodi)) assert.ok((icone[id] || ASPETTO.mosse[ritocca?.mossa] || statistiche[Object.keys(stat || {})[0]]) && ASPETTO.icone.nomi.includes(S.iconaNodo(id)), id);
  for (const id of Object.keys(icone)) assert.ok(DATI.nodi[id] || DATI.gilda.nodi[id], `${id} non c'è più`);
});

// La pagina intera, con la scheda che scorre grande quanto dice lei
function pagina(largo, alto, ramo = 'lui', lingua = 'it', nomi = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi), p = S.partita.progressi;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(p, { essenza: 99, reclute: Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista') });
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  p.ultiComprate = [...R.ultiInVendita];
  Object.assign(S, delleUlti(ramo) ? { luogo: 'bottega', parte: 'albero', ramo } : { luogo: 'albero', ramo });
  S.rifai();
  return S;
}
const zooma = (S, ...altro) => { S.zooma(...altro); S.rifai(); };

test('zoom: da rimpicciolito si vede tutto, ingrandito si arriva a ogni nodo e i cerchi restano staccati', () => {
  for (const [l, a] of [[360, 640], [640, 360], [720, 450]]) for (const ramo of rami) {
    const S = pagina(l, a, ramo), uno = S.corpo.tocchi.map(t => t.l);
    assert.deepEqual([S.zoom, S.massimoX], [1, 0]);
    zooma(S, 0.5);
    assert.equal(S.zoom, 1, 'sotto a uno non si va');
    for (const quanto of [1.1, 1.5, 2, 9]) {
      zooma(S, quanto);
      const { width, height } = S.taglio, nodi = S.corpo.tocchi;
      nodi.forEach((t, i) => {
        assert.ok(t.l >= uno[i] && t.x >= 0 && t.y >= 0 && t.x + t.l <= width + S.massimoX && t.y + t.a <= height + S.massimo, `${l}x${a} ${ramo} x${S.zoom}: un nodo resta fuori`);
        nodi.slice(i + 1).forEach(q => assert.ok(Math.hypot(t.x - q.x + (t.l - q.l) / 2, t.y - q.y + (t.a - q.a) / 2) > (t.l + q.l) / 2, 'due nodi si toccano'));
      });
    }
    assert.equal(S.zoom, ASPETTO.albero.zoom.massimo);
    assert.ok(S.massimoX > 0 && S.massimo > 0);
  }
});

test('zoom: il punto sotto al dito resta sotto al dito, e quel nodo si tocca lì', () => {
  const S = pagina(360, 640), nodo = S.corpo.tocchi[8], qui = { x: S.taglio.x + nodo.x + nodo.l / 2 - S.scorreX, y: S.taglio.y + nodo.y + nodo.a / 2 - S.scorre };
  for (const quanto of [1.3, 1.7, 0.8, 1.4]) {
    zooma(S, quanto, qui);
    assert.equal(S.corpo.tocca(qui.x - S.taglio.x + S.scorreX, qui.y - S.taglio.y + S.scorre), S.corpo.tocchi[8], `x${S.zoom}`);
  }
  S.vaiA(-50, 1e6);
  assert.deepEqual([S.scorre, S.scorreX], [0, S.massimoX], 'non si esce dai bordi');
  zooma(S, 0.01);
  assert.deepEqual([S.scorreX, S.massimoX], [0, 0]);
});

test('maxa, rimborsa uno e rimborsa tutto: stanno nello schermo, non coprono niente e le scritte non sono tagliate', () => {
  for (const lingua of ['it', 'en']) for (const [l, a] of [[360, 640], [640, 360], [412, 915], [1440, 760]]) for (const nomi of [{}, { lui: 'Wwwwwwwwww' }]) for (const ramo of nomi.lui ? ['lui'] : rami) for (const pieno of [false, true]) {
    const S = pagina(l, a, ramo, lingua, nomi), p = S.partita.progressi, dove = `${lingua} ${l}x${a} ${ramo} ${pieno}`;
    p.essenza = 99999;
    if (pieno) for (const r of rami) R.sbloccaRamo(p, r);
    for (const nodo of Math.min(l, a) === 360 ? R.ramo(ramo).filter(id => !DATI.nodi[id].piccolo) : R.ramo(ramo).slice(-1)) {   // le spiegazioni lunghe contano solo negli schermi più stretti
      S.nodo = nodo; S.rifai();
      const c = S.cornice, tre = c.pulsanti.slice(pieno ? -3 : -1), sopra = c.schede.filter(q => q.y > (delleUlti(ramo) ? 89 : 41) + S.altoTab() && !tre.some(t => t.x === q.x && t.y === q.y));
      for (const t of tre) {
        assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.l <= l && t.y + t.a <= a, dove);
        assert.ok(c.larga(t.t) <= t.l - 6 && /[a-z]$|\)$/.test(t.t), `${dove}: "${t.t}"`);
        for (const q of [...sopra, ...tre.filter(q => q !== t)]) assert.ok(q.x >= t.x + t.l || t.x >= q.x + q.l || q.y >= t.y + t.a || t.y >= q.y + q.a, `${dove} ${nodo}: si coprono`);
      }
      for (const q of c.scritte) assert.ok(q.x >= 0 && q.x + q.l <= l && q.y + q.a <= a, `${dove}: "${q.t}" esce`);
    }
  }
});
test('i pulsanti agiscono solo sulla tab aperta, e senza niente da fare sono spenti', () => {
  const S = pagina(640, 360, 'lei'), p = S.partita.progressi, premi = testo => { const i = S.cornice.pulsanti.findIndex(b => b.t.startsWith(testo)), b = S.cornice.pulsanti[i]; S.cornice.tocchi.find(t => t.bottone && t.x === b.x && t.y === b.y).azione(); };
  p.essenza = 99999;
  R.sblocca(p, R.ramo('lui')[0]);
  S.rifai();
  premi('Maxa');
  assert.ok(R.ramo('lei').every(id => p.nodi.includes(id)));
  assert.equal(p.nodi.length, R.ramo('lei').length + 1);
  assert.ok(S.cornice.pulsanti.find(b => b.t.startsWith('Maxa')).spento);
  premi('Rimborsa Jane');
  assert.deepEqual(p.nodi, [R.ramo('lui')[0]]);
  assert.ok(S.cornice.pulsanti.find(b => b.t.startsWith('Rimborsa Jane')).spento);
  premi('Rimborsa tutto');
  assert.deepEqual([p.nodi, p.essenza], [[], 99999]);
  assert.equal(S.partita.salvati, 3);
});
