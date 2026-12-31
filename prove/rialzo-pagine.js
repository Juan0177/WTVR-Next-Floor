// Prima del guardiano, con qualcuno a terra: la pagina in cui si sceglie tra un buff, o l'oro della strada, e rialzare i caduti. node --test prove/rialzo-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata');
const TUTTI = ['lui', 'lei', 'chierica', 'pietra', 'gladiatrice', 'assassino'], LARGHI = Object.fromEntries(Object.keys(R.dati.personaggi).map(id => [id, 'Maddalenaa'])), PERCENTO = Math.round(DATI.generali.rialzo.vita * 100);
function pagina(lingua, largo, alto, { giu = ['lei'], altro = {}, nomi = {} } = {}) {
  const S = schermata(lingua, largo, alto, S => S.luogo && S[S.luogo](S.corpo, S.partita), nomi), p = S.partita;
  p.progressi.reclute = TUTTI.slice(2);
  const s = p.stato = R.nuovaRun(1, p.progressi, false, 'castello'), modello = s.eroi[0];
  s.eroi = TUTTI.map(id => s.eroi.find(e => e.id === id) || { ...modello, id });
  for (const e of s.eroi) Object.assign(e, { pvPrima: giu.includes(e.id) ? 0 : 1234, pv: giu.includes(e.id) ? 0 : 8888, pvMax: 9999 });
  Object.assign(s, { piano: 4, fase: 'buff', offerta: ['incendio', 'piuPunti', 'baseTotale'], buff: ['baluardo'], saliti: [] }, altro);
  Object.assign(S, { taglia(x, y, l, a, contenuto) { this.eccede = Math.max(0, contenuto - a); }, vai(luogo) { this.luogo = luogo; this.rifai(); }, chiudi() { this.luogo = null; }, luogo: 'buff' });
  Object.assign(p, { incassa() {}, piano() { this.avanti = true; } });
  S.rifai();
  const f = S.corpo;
  for (const q of f.scritte) {
    assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${lingua} ${largo}: "${q.t}" esce`);
    assert.ok(!/undefined|NaN|\{\w+\}|ui\.|grafica\./.test(q.t), q.t);
    const carta = f.schede.find(r => dentro({ ...q, l: 1, a: 1 }, r));
    if (carta) assert.ok(dentro(q, carta), `${lingua} ${largo}: "${q.t}" esce dalla carta`);
  }
  for (const [i, q] of f.scritte.entries()) for (const k of f.scritte.slice(i + 1)) assert.ok(k.x >= q.x + q.l || q.x >= k.x + k.l || k.y >= q.y + q.a || q.y >= k.y + k.a, `${lingua} ${largo}: "${q.t}" e "${k.t}" si coprono`);
  return { S, p, s, carte: f.tocchi.filter(t => !t.parola && !t.bottone), t: f.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' ') };
}
for (const lingua of Object.keys(TESTI)) test(`${lingua}: la scelta si legge a ogni misura, anche con quasi tutti a terra, e in orizzontale non si scorre`, () => {
  for (const [largo, alto] of [[640, 360], [851, 424], [360, 640], [412, 915]]) for (const giu of [['lei'], TUTTI.slice(1)]) for (const altro of [{}, { offerta: [], premio: 'oro', regione: 'osservatorio' }, { offerta: ['incendio'] }, { buff: ['baluardo', 'esplosione', 'propagazione', 'piuCritico', 'intesaIniziale', 'puntoMarchiato'] }]) {
    const { S, p, t, carte } = pagina(lingua, largo, alto, { giu, altro, nomi: LARGHI }), oro = !!altro.premio;
    for (const k of ['ui.rialza', 'ui.rialzaTesto', ...(oro ? ['ui.tieniOro'] : [])]) assert.ok(t.includes(p.t(k, { percento: PERCENTO })), `${k}: ${t}`);
    assert.ok(t.includes(p.t(oro ? 'ui.pianoRialzaOro' : 'ui.pianoRialza', { piano: 4 })), t);
    assert.ok(!t.includes(p.t('ui.restaGiu')), 'qui si può rialzare: la riga di sempre confonderebbe');
    assert.equal(carte.length, (altro.offerta ? altro.offerta.length || 1 : 3) + 1);
    if (largo > alto) assert.equal(S.eccede, 0, `${lingua} ${largo} ${giu.length} a terra: ${S.eccede} di troppo`);
  }
});
test('in orizzontale non si scorre con nessun buff, nemmeno avendoli tutti', () => {
  const qui = Object.keys(DATI.buff).filter(id => !DATI.buff[id].raro && !DATI.buff[id].regione);
  for (const lingua of Object.keys(TESTI)) for (const id of qui) {
    const { S } = pagina(lingua, 640, 360, { giu: TUTTI.slice(1), altro: { offerta: [id, ...['piuPunti', 'incendio'].filter(x => x !== id)].slice(0, 3), buff: qui.filter(x => x !== id) } });
    assert.equal(S.eccede, 0, `${lingua} ${id}: ${S.eccede} di troppo`);
  }
});
test('senza nessuno a terra, o prima di un piano qualsiasi, la pagina è quella di sempre', () => {
  for (const caso of [{ giu: [] }, { altro: { piano: 2 } }]) {
    const { t, p, carte } = pagina('it', 640, 360, caso);
    assert.ok(!t.includes(p.t('ui.rialza')));
    assert.equal(carte.length, 3);
  }
});
test('toccando la carta larga si rialzano tutti e non si prende nessun buff; con un buff restano a terra', () => {
  const su = pagina('it', 640, 360, { giu: ['lei', 'pietra'] });
  su.carte.at(-1).azione();
  assert.ok(su.p.avanti);
  assert.equal(su.s.piano, 5);
  assert.deepEqual(su.s.buff, ['baluardo']);
  assert.ok(su.s.eroi.every(e => e.pv > 0));
  assert.deepEqual(su.s.eroi.filter(e => e.intoccabile).map(e => e.id), ['lei', 'pietra']);
  const giu = pagina('it', 640, 360, { giu: ['lei'] });
  giu.carte[0].azione();
  assert.ok(giu.s.buff.length === 2 && giu.s.eroi.find(e => e.id === 'lei').pv === 0);
});
test('l\'immunità ha la sua icona e la sua riga nella legenda', () => {
  const { icona } = ASPETTO.stati.eroi.intoccabile;
  assert.ok(ASPETTO.icone.nomi.includes(icona));
  for (const lingua of Object.keys(TESTI)) assert.equal(TESTI[lingua].grafica.legenda.eroi.intoccabile.length, 2);
});
