// La scelta del buff: icone diverse, chi aiuta, con che cosa si combina, e tutto dentro ai riquadri. node --test prove/buff.js
const test = require('node:test'), assert = require('node:assert/strict'), { ASPETTO, DATI, TESTI, R, schermata } = require('./schermata');
const D = R.dati, { icone } = ASPETTO.buff, tutti = Object.keys(D.buff), lingue = Object.keys(TESTI), { aiuta, temi } = D.legamiBuff, dellaGilda = id => id in DATI.gilda.buff;
const COMPAGNI = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista');
// Due buff che si possono avere insieme: stessa zona, stessa squadra
const insieme = (a, b) => (!D.buff[a].regione || !D.buff[b].regione || D.buff[a].regione === D.buff[b].regione) && (dellaGilda(a) ? dellaGilda(b) || DATI.gilda.buffTorre.includes(b) : !dellaGilda(b) || DATI.gilda.buffTorre.includes(a));

// La pagina aperta su un piano superato. chi: gli eroi della squadra
function pagina(lingua, largo, alto, { offerta, buff = [], regione = 'castello', piano = 3, chi = ['lui', 'lei', 'chierica', 'pietra', 'gladiatrice', 'assassino'], nomi = {}, altro = {} }) {
  const S = schermata(lingua, largo, alto, S => S.luogo && S[S.luogo](S.corpo, S.partita), nomi), p = S.partita, pr = p.progressi;
  pr.reclute = COMPAGNI;
  const s = p.stato = R.nuovaRun(1, pr, false, 'castello'), modello = s.eroi[0];
  s.eroi = chi.map(id => s.eroi.find(e => e.id === id) || { ...modello, id });
  for (const e of s.eroi) Object.assign(e, { pvPrima: 1234, pv: 8888, pvMax: 9999 });
  Object.assign(s, { regione, piano, fase: 'buff', offerta, buff, saliti: [] }, altro);
  Object.assign(S, { taglia(x, y, l, a, contenuto) { this.eccede = Math.max(0, contenuto - a); }, vai(luogo) { this.luogo = luogo; this.rifai(); }, chiudi() { this.luogo = null; }, luogo: 'buff' });
  S.rifai();
  return S;
}
function controlla({ corpo: f }, caso) {
  for (const q of f.scritte) {
    assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t}" esce`);
    assert.ok(!/undefined|NaN|\{\w+\}|grafica\./.test(q.t), `${caso}: ${q.t}`);
    const carta = f.tocchi.find(t => !t.parola && !t.bottone && q.x >= t.x && q.x < t.x + t.l && q.y >= t.y && q.y < t.y + t.a);
    if (carta) assert.ok(q.x >= carta.x + 8 && q.x + q.l <= carta.x + carta.l - 8 && q.y + q.a <= carta.y + carta.a - 6, `${caso}: "${q.t}" è troppo vicina al bordo`);
  }
  for (const [i, q] of f.scritte.entries()) for (const k of f.scritte.slice(i + 1)) assert.ok(k.x >= q.x + q.l || q.x >= k.x + k.l || k.y >= q.y + q.a || q.y >= k.y + k.a, `${caso}: "${q.t}" e "${k.t}" si coprono`);
}

test('ogni buff ha la sua icona, e due che capitano nella stessa run non hanno la stessa', () => {
  assert.deepEqual(Object.keys(icone).sort(), [...tutti].sort());
  for (const id of tutti) assert.ok(ASPETTO.icone.nomi.includes(icone[id]), id);
  for (const [i, a] of tutti.entries()) for (const b of tutti.slice(i + 1)) if (insieme(a, b)) assert.notEqual(icone[a], icone[b], `${a} e ${b}`);
});
test('chi aiuta e che cosa si combina parla solo di buff e personaggi che esistono, e di coppie che si possono avere', () => {
  const detti = aiuta.flatMap(x => x.buff);
  assert.equal(new Set(detti).size, detti.length, 'un buff sta in una voce sola');
  for (const id of [...detti, ...Object.values(temi).flatMap(t => [...t.da, ...t.usa])]) assert.ok(D.buff[id], id);
  for (const { chi } of aiuta) for (const x of chi) assert.ok(['tutti', 'compagno'].includes(x) || DATI.personaggi[x], x);
  for (const [nome, { da, usa }] of Object.entries(temi)) for (const [suoi, altri] of [[da, usa], [usa, da]]) for (const a of suoi) assert.ok(altri.some(b => a !== b && insieme(a, b)), `${nome}: ${a} non si combina mai`);
  for (const a of tutti) for (const b of tutti) assert.equal(R.siCombinano(a, b), R.siCombinano(b, a));
});
test('chi aiuta: chi lo usa, il compagno della Gladiatrice, o tutta la squadra', () => {
  const { partita: { stato: s } } = pagina('it', 640, 360, { offerta: ['piuPunti'] });
  assert.deepEqual(R.aiutati(s, 'curaCombinata'), ['lui', 'lei']);
  assert.deepEqual(R.aiutati(s, 'schegge'), ['pietra']);
  assert.deepEqual(R.aiutati(s, 'tempismo'), ['lui', 'lei', 'gladiatrice']);
  assert.deepEqual(R.aiutati(s, 'tiCopro'), ['pietra', 'gladiatrice']);
  assert.equal(R.aiutati(s, 'piuCritico').length, s.eroi.length);
  s.eroi = s.eroi.filter(e => e.id !== 'pietra');
  assert.deepEqual(R.aiutati(s, 'tiCopro'), ['lui', 'gladiatrice'], 'senza il Guardiano tocca a John');
  s.buff = ['incendio', 'piuCritico', 'baluardo'];
  assert.deepEqual(R.combinati(s, 'esplosione'), ['incendio']);
  assert.deepEqual(R.combinati(s, 'criticoEnergia'), ['piuCritico']);
  assert.deepEqual(R.combinati(s, 'contrattacco'), []);
});
for (const [largo, alto] of [[640, 360], [851, 424], [360, 640], [412, 915]]) for (const lingua of lingue) test(`${largo}x${alto} ${lingua}: tutti i buff stanno nella loro carta, con sei personaggi e i nomi più larghi`, () => {
  const nomi = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'Maddalenaa']));
  for (const id of tutti) for (const buff of [[], ['baluardo'], tutti.filter(x => x !== id && insieme(id, x))]) {
    const S = pagina(lingua, largo, alto, { offerta: [id, 'piuPunti', 'incendio'].filter((x, i, l) => l.indexOf(x) === i), buff, nomi, ...(dellaGilda(id) && { chi: Object.keys(DATI.gilda.personaggi) }), regione: D.buff[id].regione });
    controlla(S, `${id} con ${buff.length}`);
  }
});
test('alla misura più piccola in orizzontale non si scorre, nemmeno con tutti i buff presi, due squadre o il camerino', () => {
  const lunghi = ['cambioGuardia', 'testaOCroce'];   // con due squadre, solo questi due hanno un testo che spinge giù il fondo della pagina
  for (const lingua of lingue) for (const id of tutti) for (const due of [false, true]) {
    if (due ? !['giardino', 'pozzo', undefined].includes(D.buff[id].regione) || lunghi.includes(id) : id === 'cambioGuardia') continue;
    const S = pagina(lingua, 640, 360, { offerta: [id, 'piuPunti', 'incendio'].filter((x, i, l) => l.indexOf(x) === i), buff: tutti.filter(x => x !== id && insieme(id, x)), regione: D.buff[id].regione, altro: due ? { schiera: {} } : {} });
    assert.equal(S.eccede, 0, `${lingua} ${id}: ${S.eccede} di troppo`);
  }
});
test('con uno o due buff da scegliere la pagina regge, e si sceglie toccando la carta', () => {
  for (const offerta of [['incendio'], ['incendio', 'piuPunti']]) {
    const S = pagina('it', 640, 360, { offerta, regione: 'cripta' }), carte = S.corpo.tocchi.filter(t => !t.parola && !t.bottone);
    Object.assign(S.partita, { incassa() {}, piano() { this.avanti = true; } });
    controlla(S, offerta.join());
    assert.equal(carte.length, offerta.length);
    carte.at(-1).azione();
    assert.deepEqual(S.partita.stato.buff, [offerta.at(-1)]);
  }
});
test('i buff presi si rileggono senza perdere la scelta', () => {
  const S = pagina('it', 640, 360, { offerta: ['incendio', 'piuPunti'], buff: ['baluardo'] });
  S.corpo.tocchi.find(t => t.bottone).azione();
  assert.equal(S.luogo, 'buffPresi');
  S.indietro();
  assert.equal(S.luogo, 'buff');
  assert.ok(!pagina('it', 640, 360, { offerta: ['incendio'] }).corpo.tocchi.some(t => t.bottone), 'senza buff non c\'è niente da rileggere');
});
