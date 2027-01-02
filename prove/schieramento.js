// La pagina prima di ogni piano a due metà: chi c'è in ognuna, con vita e resistenze, e quale squadra ci va. node --test prove/schieramento.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, SEI = require('./carica').seiGilda(DATI);
function progressi(p) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = id === 'giardino' ? 0 : 1;
  p.oro = 1e6; p.quest = 3;
  require('./carica').sede(R, p);
  for (const id of SEI) assert.ok(R.arruola(p, id));
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino']) { p.reclute.push(id); R.scegliRecluta(p, id); }
  return p;
}
function pagina(luogo, lingua = 'it', largo = 640, alto = 360, prepara = () => {}, seme = 3) {
  const S = schermata(lingua, largo, alto, s => { Object.assign(s.corpo, { schede: [], scritte: [], pulsanti: [] }); s[luogo](s.corpo, s.partita); });
  const p = S.partita, pr = progressi(p.progressi);
  p.stato = R.iniziaRun(pr, seme, false, 'giardino');
  Object.assign(p, { ripartiti: 0, piano() { this.ripartiti++; }, incassa: x => x, allineati: 0, allinea() { this.allineati++; } });
  S.vai = l => { S.andato = l; };
  prepara(p.stato);
  S.rifai();
  return S;
}
const testi = S => S.corpo.scritte.map(q => q.t), tocca = (S, t) => { const b = S.corpo.tocchi.find(x => { const q = S.corpo.pulsanti.find(p => p.x === x.x && p.y === x.y); return q && q.t === t; }); assert.ok(b, t); b.azione(); };
const inFondo = s => { s.fase = 'schieramento'; };

test('si vedono i nemici di tutte e due le metà, con vita, difesa e resistenze, e quale squadra ci va', () => {
  const S = pagina('schieramento'), t = testi(S), p = S.partita, due = R.mete(p.stato);
  for (const [i, meta] of due.entries()) {
    assert.ok(t.some(x => x.includes(p.t(`grafica.schieramento.stagioni.${meta.stagione}`))), meta.stagione);
    for (const n of meta.nemici) {
      assert.ok(t.join(' ').includes(p.t(`nemici.${n.tipo}.nome`)), n.tipo);
      assert.ok(t.some(x => x.includes(p.breve(n.pv))), `vita ${n.tipo}`);
      for (const v of Object.values(n.resiste)) assert.ok(t.includes(Math.round(Math.abs(v) * 100) + '%'));
    }
    assert.ok(t.some(x => x.includes(p.t('sede.' + (i ? 'squadra' : 'storia')))));
  }
});
test('scambiare le squadre le scambia davvero, ed entrare fa cominciare lo scontro', () => {
  const S = pagina('schieramento'), p = S.partita;
  assert.equal(R.mete(p.stato)[0].squadra, 'storia');
  tocca(S, p.t('grafica.schieramento.scambia'));
  assert.equal(R.mete(p.stato)[0].squadra, 'gilda');
  S.rifai(); tocca(S, p.t('grafica.schieramento.entra'));
  assert.equal(p.stato.fase, 'avanza'); assert.ok(p.stato.gilda); assert.equal(p.ripartiti, 1);
});
test('alla seconda metà non si scambia più, e la prima risulta superata', () => {
  const S = pagina('schieramento', 'it', 640, 360, s => { s.schiera.meta = 1; }), t = testi(S);
  assert.ok(!S.corpo.pulsanti.some(b => b.t === S.partita.t('grafica.schieramento.scambia')));
  assert.ok(t.some(x => x.includes(S.partita.t('grafica.schieramento.superata'))));
});
test('scegliendo un buff si legge quale squadra lo prende, e dopo tocca all\'altra', () => {
  const S = pagina('buff', 'it', 640, 360, s => { s.fase = 'buff'; s.offerta = ['tempra', 'incendio', 'piuPunti']; for (const e of s.eroi) e.pvPrima = e.pv; for (const e of s.schiera.altra.eroi) e.pvPrima = e.pv; }), p = S.partita;
  assert.ok(testi(S).join(' ').includes(p.t('grafica.schieramento.buff', { squadra: p.t('sede.storia') })));
  S.corpo.tocchi.find(t => !t.parola).azione();
  assert.equal(p.stato.fase, 'buff'); assert.ok(p.stato.gilda); assert.equal(p.ripartiti, 0, 'si resta sulla pagina'); assert.equal(S.andato, 'buff');
  S.rifai();
  assert.ok(testi(S).join(' ').includes(p.t('grafica.schieramento.buff', { squadra: p.t('sede.squadra') })));
});
test('al riposo sceglie una squadra per volta', () => {
  const S = pagina('riposo', 'it', 640, 360, s => { s.piano = 9; s.fase = 'riposo'; }), p = S.partita;
  assert.ok(testi(S).join(' ').includes(p.t('grafica.schieramento.riposo', { squadra: p.t('sede.storia') })));
  S.corpo.tocchi.find(t => !t.parola).azione();
  assert.equal(p.stato.fase, 'riposo'); assert.equal(S.andato, 'riposo'); assert.equal(p.ripartiti, 0);
  S.corpo.tocchi.length = 0; S.rifai(); S.corpo.tocchi.find(t => !t.parola).azione();
  assert.equal(p.stato.fase, 'schieramento'); assert.equal(p.ripartiti, 1);
});
for (const [largo, alto] of [[640, 360], [792, 360], [1280, 720], [360, 640], [412, 915]]) for (const lingua of Object.keys(TESTI)) test(`${largo}x${alto} ${lingua}: niente esce dai riquadri e niente si copre, a ogni piano`, () => {
  for (let piano = 1; piano <= 10; piano++) for (const meta of [0, 1]) {
    if (!D.regioni.giardino.piani[piano - 1].mete) continue;
    const { mete } = D.regioni.giardino.piani[piano - 1];
    for (let g = 0; g < Math.max(mete[0].length, mete[1].length); g++) {
      const S = pagina('schieramento', lingua, largo, alto, s => { s.piano = piano; inFondo(s); s.schiera.meta = meta; s.schiera.gruppi = [Math.min(g, mete[0].length - 1), mete[0].length + Math.min(g, mete[1].length - 1)]; }), { corpo } = S;
      const riquadri = corpo.schede;
      for (const q of corpo.scritte) {
        assert.ok(q.x >= corpo.x && q.x + q.l <= corpo.x + corpo.largo, `${piano}: "${q.t}" esce`);
        const r = riquadri.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a);
        if (r) assert.ok(dentro(q, r), `${piano}: "${q.t}" esce dal suo riquadro`);
        for (const k of corpo.scritte) if (k !== q && Math.abs(k.y - q.y) < 10) assert.ok(k.x + k.l <= q.x || q.x + q.l <= k.x, `${piano}: "${q.t}" e "${k.t}"`);
      }
    }
  }
});

// --- La porta della torre ---
const porta = (lingua, largo, alto, sistema = () => {}) => {
  const S = schermata(lingua, largo, alto, s => { s.torre(s.corpo, s.partita); }), p = S.partita;
  progressi(p.progressi); sistema(p.progressi, S);
  const zone = [];
  Object.assign(S, { quadro: { mostra: () => zone }, torreVista: { setViewport() {} }, regioneScelta: 'giardino', presenti: () => ['lui', 'lei'], vai(l) { S.andato = l; } });
  Object.assign(p, { scoperte: Object.keys(DATI.regioni), scene: Object.keys(ASPETTO.introduzioni), entrate: 0, piano() { this.entrate++; } });
  S.rifai();
  return S;
};
for (const lingua of Object.keys(TESTI)) for (const [largo, alto] of [[640, 360], [360, 640]]) test(`senza la gilda al completo la porta dice quanti ne mancano e non si entra, ${largo}x${alto} ${lingua}`, () => {
  for (const [quanti, gilda] of [[6, []], [1, SEI.slice(1)]]) {
    const S = porta(lingua, largo, alto, p => { p.gilda = gilda; }), avviso = S.partita.t('grafica.schieramento.manca', { numero: quanti });
    assert.ok(!avviso.includes('grafica.')); assert.ok(testi(S).join(' ').includes(avviso.split(' ').slice(0, 3).join(' ')), avviso);
    assert.ok(S.cornice.pulsanti.at(-1).spento);
    S.entraNellaTorre();
    assert.equal(S.partita.entrate, 0); assert.equal(S.partita.stato, undefined);
  }
  const S = porta(lingua, largo, alto);
  assert.ok(!S.cornice.pulsanti.at(-1).spento); S.entraNellaTorre(); assert.equal(S.partita.entrate, 1); assert.ok(S.partita.stato.schiera);
});
for (const lingua of Object.keys(TESTI)) test(`senza la gilda costruita la porta sembra aperta, ma chi entra viene buttato fuori, ${lingua}`, () => {
  const S = porta(lingua, 640, 360, p => { p.gilda = null; }), { partita: p } = S, fatto = [];
  p.borgo = { caccia() { fatto.push('fuori'); } };
  assert.ok(!testi(S).join(' ').includes(p.t('grafica.schieramento.mancaTitolo')), 'non lo si dice prima');
  const entra = S.cornice.pulsanti.at(-1);
  assert.ok(!entra.spento && entra.testo !== p.t('prossime.stato'));
  S.entraNellaTorre();
  assert.deepEqual(fatto, ['fuori']); assert.equal(p.entrate, 0); assert.equal(p.stato, undefined);
  S.scegliZona('arena'); S.entraNellaTorre();
  assert.equal(p.entrate, 1, 'nelle altre zone si entra come sempre'); assert.equal(fatto.length, 1);
});
test('nel Giardino la gilda non va da sola, nemmeno se era stata scelta in un\'altra zona', () => {
  const S = porta('it', 640, 360, (p, S) => { p.completate.giardino = 1; S.conGilda = true; });
  assert.ok(!S.puoSeconda('giardino')); assert.ok(S.puoSeconda('arena'));
  S.entraNellaTorre();
  assert.ok(S.partita.stato.schiera);
});
test('ripartendo dal guardiano si vedono i buff di tutte e due le squadre', () => {
  const S = porta('it', 640, 360, p => { p.vinti.spaventapasseri = p.vinti.orso = 1; p.ripartenza = { regione: 'giardino', piano: 6, ulti: 'fuocoIncrociato', compagni: ['chierica'], buff: ['tempra'], buffGilda: ['incendio'], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 }; }), p = S.partita;
  S.dalGuardiano = true; S.rifai();
  assert.ok(testi(S).includes(p.t('grafica.zona.buff', { numero: 2 })));
  S.corpo.ripulisci(8, 45, 624); S.squadraTorre(S.corpo, p);
  for (const id of ['tempra', 'incendio']) assert.ok(testi(S).includes(p.t(`buff.${id}.nome`)), id);
  let elenco = ''; S.conferma = (f, k, v) => { elenco = v.elenco; };
  S.daUno(S.corpo, p);
  for (const id of ['tempra', 'incendio']) assert.ok(elenco.includes(p.t(`buff.${id}.nome`)), id);
});
test('quando tocca all\'altra squadra si rifà anche il pannello', () => {
  for (const [luogo, prepara] of [['buff', s => { s.fase = 'buff'; s.offerta = ['tempra', 'incendio', 'piuPunti']; for (const e of [...s.eroi, ...s.schiera.altra.eroi]) e.pvPrima = e.pv; }], ['riposo', s => { s.piano = 9; s.fase = 'riposo'; }]]) {
    const S = pagina(luogo, 'it', 640, 360, prepara), p = S.partita;
    p.allineati = 0;
    S.corpo.tocchi.find(t => !t.parola).azione();
    assert.equal(p.allineati, 1, luogo);
  }
});
