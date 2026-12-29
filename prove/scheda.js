// La scheda di ogni personaggio: statistiche, gear e abilità, dentro ai loro riquadri in ogni formato: node --test prove/scheda.js
const test = require('node:test'), assert = require('node:assert/strict'), { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata');
const eroi = Object.keys(DATI.personaggi), lingue = Object.keys(TESTI), larghi = Object.fromEntries(eroi.map((id, i) => [id, '@'.repeat(i) + '%'.repeat(10 - i)]));

function tutto(p) {                           // ogni pezzo, nodo e tratto che c'è
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  for (const id of Object.keys(DATI.gear)) p.gear[id] = DATI.gear[id].livelli.length;
  for (const id of Object.keys(p.tempra)) p.tempra[id] = DATI.forgia.livelli.length;
  Object.assign(p, { nodi: Object.keys(DATI.nodi), tratti: Object.keys(DATI.tratti), materiali: { medaglie: 9999, pergamene: 9999 }, reclute: eroi.filter(id => DATI.personaggi[id].ruolo !== 'protagonista') });
  for (const id of eroi) p.livelli[id] = 10;
}
function scheda(lingua, largo, alto, { pieno = true, scelta = true, nomi } = {}) {
  const S = schermata(lingua, largo, alto, S => S.eroi(S.corpo, S.partita), nomi), p = S.partita;
  if (pieno) tutto(p.progressi);
  p.squadra.scelta = scelta;
  S.rifai();
  return S;
}
const scritto = f => f.scritte.map(q => q.t).join(' ');
const tocca = (f, t) => { const q = f.scritte.find(q => q.t === t); assert.ok(q, `manca "${t}"`); f.tocca(q.x, q.y).azione(); };
const metti = (S, g) => assert.ok(R.equipaggia(S.partita.progressi, g), g);

for (const [largo, alto] of [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]]) for (const lingua of lingue) for (const [caso, come] of [['tutto', {}], ['nomi larghi', { nomi: larghi }], ['da zero', { pieno: false }], ['prima volta', { pieno: false, scelta: false }]])
  test(`scheda ${largo}x${alto} ${lingua}, ${caso}`, () => {
    const S = scheda(lingua, largo, alto, come), { corpo: f, cornice: c, partita: p } = S, verticale = alto > largo, { lato } = ASPETTO.scheda;
    for (const id of S.presenti()) for (const slot of [null, 'arma', 'armatura']) for (const g of slot ? Object.keys(DATI.gear).filter(g => DATI.gear[g].per === id && DATI.gear[g].slot === slot && R.possiede(p.progressi, g)) : [null]) {
      if (g) metti(S, g);
      Object.assign(S, { ramo: id, slotAperto: slot });
      if (!p.squadra.scelta) p.squadra.protagonista = id;
      S.rifai();
      const caso = `${id} ${g ?? ''}`, fine = f.x + f.largo;
      assert.equal(S.ramo, id);
      for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= 8 && q.x + q.l <= fine, `${caso}: "${q.t ?? 'un riquadro'}" va da ${q.x} a ${q.x + q.l} su ${fine}`);
      for (const [i, q] of f.scritte.entries()) for (const k of f.scritte.slice(i + 1)) if (Math.abs(k.y - q.y) < 10) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
      if (!verticale) for (const q of [...c.scritte, ...c.schede].filter(q => q.y > 41 + S.altoTab() + 4)) assert.ok(dentro(q, { x: 8, y: 0, l: lato - 12, a: alto }), `${caso}: "${q.t ?? 'un riquadro'}" esce di lato o in basso: ${JSON.stringify(q)}`);
      // Nell'ordine chiesto da Juan
      const dove = ['statistiche', 'gear', 'abilita'].map(k => f.scritte.find(q => q.t === TESTI[lingua].grafica.scheda[k]).y);
      assert.deepEqual(dove, [...dove].sort((a, b) => a - b));
      const testo = scritto(f), d = DATI.personaggi[id];
      for (const k of [...d.skill.map(k => 'skill.' + k), 'passive.' + d.passiva, 'ulti.' + (R.ultiDi(id) ?? p.progressi.ulti)]) assert.ok(testo.includes(p.t(k + '.nome')), `${caso}: manca ${k}`);
      assert.ok(testo.includes(String(R.statistiche(p.progressi, id).attacco)));
      assert.ok(!/undefined|NaN|\{\w+\}|grafica\./.test(testo), testo);
    }
  });

test('le ulti insieme: si vedono con chi si conosce già, e quelle chiuse dicono quale zona manca', () => {
  for (const lingua of lingue) {
    const S = scheda(lingua, 640, 360), { corpo: f, partita: p } = S, T = TESTI[lingua].grafica.scheda;
    for (const id of S.presenti()) {
      S.ramo = id;
      S.rifai();
      const testo = scritto(f), sue = R.inDuePer(id);
      assert.equal(testo.includes(T.inDueSezione), sue.length > 0, id);
      for (const u of sue) { const { di, con } = R.dati.ulti[u]; assert.ok(testo.includes(p.nomeMossa(u)) && testo.includes(p.nomeEroe(di === id ? con : di)), `${id} ${u}`); }
    }
    S.ramo = 'chierica';
    p.progressi.completate.arena = 0;
    S.rifai();
    assert.ok(scritto(f).replace(/\s+/g, ' ').includes(p.t('grafica.scheda.inDueChiusa', { ulti: p.nomeMossa('santuario'), chi: p.nomeEroe('pietra'), regione: p.nomeRegione('arena') })));
    p.progressi.reclute = ['chierica'];
    S.rifai();
    assert.ok(!scritto(f).includes(T.inDueSezione), 'da soli non si vede');
  }
});

test('gear: un tocco apre gli altri pezzi, un altro indossa e resta salvato', () => {
  const S = scheda('it', 640, 360), { corpo: f, partita: p } = S, pr = p.progressi, prima = pr.equip.lui.arma, salvati = p.salvati;
  const altra = Object.keys(DATI.gear).find(g => DATI.gear[g].per === 'lui' && DATI.gear[g].slot === 'arma' && g !== prima), nome = `${p.t('gear.' + altra)} liv. ${pr.gear[altra]}`;
  assert.ok(!scritto(f).includes(nome));
  tocca(f, `${p.t('gear.' + prima)} liv. ${pr.gear[prima]}`);
  assert.equal(S.slotAperto, 'arma');
  tocca(f, nome);
  assert.deepEqual([pr.equip.lui.arma, p.salvati], [altra, salvati + 1]);
  S.cambiaTab(1);                             // chi si guarda dopo parte chiuso
  assert.equal(S.slotAperto, null);
});

test('gear: chi ha un pezzo solo non ha niente da aprire', () => {
  const S = scheda('it', 640, 360, { pieno: false }), { corpo: f } = S;
  assert.ok(!scritto(f).includes('Cambia'));
  assert.equal(f.tocca(f.scritte.find(q => q.t.startsWith('Spada')).x, f.scritte.find(q => q.t.startsWith('Spada')).y), undefined);
});

test('statistiche: il verde è ciò che si perde restando senza gear, nodi e tempra', () => {
  const S = scheda('it', 640, 360), pr = S.partita.progressi, da = () => Object.fromEntries(S.valoriScheda('lui').map(v => [v.nome, v]));
  assert.equal(da().velocita.piu, '');
  const { vita, attacco } = da(), base = (v, k) => assert.equal(Number(v.valore) - Number(v.piu), R.statistiche({ ...pr, equip: { lui: {} }, nodi: [], tempra: {} }, 'lui')[k]);
  base(vita, 'vita'); base(attacco, 'attacco');
  const zero = scheda('it', 640, 360, { pieno: false });
  for (const v of zero.valoriScheda('lui')) assert.equal(v.piu, '');
});

test('la prima volta la tab sceglie chi si è, e il pulsante entra', () => {
  const S = scheda('it', 640, 360, { pieno: false, scelta: false }), { partita: p, cornice: c } = S;
  let entrato = 0;
  p.entra = () => entrato++;
  S.cambiaTab(1);
  assert.deepEqual([p.squadra.protagonista, p.squadra.scelta], ['lei', false]);
  tocca(c, 'Entra come Jane');
  assert.deepEqual([p.squadra.protagonista, p.squadra.scelta, entrato], ['lei', true, 1]);
});

test('dopo, sfogliare le tab non cambia chi si è: lo fa solo il pulsante', () => {
  const S = scheda('it', 640, 360), { partita: p, cornice: c } = S;
  S.cambiaTab(1);
  assert.equal(p.squadra.protagonista, 'lui');
  tocca(c, 'Gioca con Jane');
  assert.equal(p.squadra.protagonista, 'lei');
  S.cambiaTab(1);
  assert.ok(!c.scritte.some(q => q.t.startsWith('Gioca con')));
});

test('gear: ogni differenza tra due pezzi si legge prima di cambiare, in verde o in rosso', () => {
  const S = scheda('it', 640, 360), pr = S.partita.progressi, { bene, male } = ASPETTO.colori;
  for (const id of eroi) for (const slot of ['arma', 'armatura']) {
    const suoi = Object.keys(DATI.gear).filter(g => DATI.gear[g].per === id && DATI.gear[g].slot === slot);
    const statistiche = () => ({ ...R.statistiche(pr, id), critico: R.criticoDi(pr, id).percento });   // oltre il 100% il critico non cambia niente, e la scheda non lo dice
    for (const da of suoi) for (const a of suoi) {
      metti(S, da);
      const prima = statistiche(), righe = S.confrontoGear(id, a);
      assert.equal(pr.equip[id][slot], da);
      metti(S, a);
      const dopo = statistiche(), diverse = Object.keys(dopo).filter(k => Math.abs(dopo[k] - prima[k]) > 0.001);
      for (const [colore, quante] of [[bene, diverse.filter(k => dopo[k] > prima[k])], [male, diverse.filter(k => dopo[k] < prima[k])]])
        assert.equal((righe.find(r => r.colore === colore)?.testo ?? '').split(', ').filter(Boolean).length, quante.length, `${da} -> ${a}: ${JSON.stringify(righe)}, ${quante}`);
    }
  }
});

test('livelli: il pulsante alza il personaggio, la carta la sua skill, e chi non può legge perché', () => {
  const S = scheda('it', 640, 360), { corpo: f, cornice: c, partita: p } = S, pr = p.progressi, { livelli, livelliSkill } = DATI.generali;
  S.ramo = 'lui'; S.rifai();
  tocca(c, `Alza: ${livelli.costi[9]} medaglie`);
  assert.deepEqual([pr.livelli.lui, pr.livelli.lei, p.salvati], [11, 10, 1]);
  const primo = `Alza: ${livelliSkill.costi[0]} pergamene`;
  tocca(f, primo);
  assert.deepEqual(pr.livelliSkill, { fendente: 2 });
  pr.materiali = { medaglie: 0, pergamene: 0 }; S.rifai();
  assert.ok(scritto(c).includes('ne hai 0') && !scritto(f).includes('Alza:'));
  pr.livelli.lui = 3; S.rifai();
  assert.ok(scritto(f).includes('Prima alza John'));
  pr.livelli.lui = livelli.costi.length + 1; S.rifai();
  assert.ok(scritto(c).includes('Livello più alto'));
  const zero = scheda('it', 640, 360, { pieno: false });
  assert.ok(!scritto(zero.cornice).includes('Livello'), 'prima della Fucina non se ne parla');
});
