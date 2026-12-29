// Le parole sottolineate si possono spiegare in ogni momento della partita, chiunque ci sia già: node --test prove/glossario.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const R = creaRegole(DATI), Glossario = new Function('TESTI', 'D', 'R', 'Mattoni', leggi('glossario.js') + '; return Glossario;')(TESTI, DATI, R, class {});
const reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista');

// Ciò che il glossario chiede alla partita, come in grafica/partita.js
const partita = (lingua, progressi, stato = null) => ({
  lingua, progressi, stato, nomeEroe: id => (TESTI[lingua].personaggi[id] || TESTI[lingua].gilda.personaggi[id]).nome,
  t(chiave, valori) { return traduci(lingua, chiave, { ...Object.fromEntries(Object.keys(DATI.personaggi).map(id => [id, this.nomeEroe(id)])), ...valori }); },
  descrivi(s, gruppo, id, valori) { return this.t(`${gruppo}.${id}.${R.qualeTesto(s, id)}`, { ...valori, ...(valori?.compagno && { compagno: this.nomeEroe(valori.compagno) }) }); },
});
function spiegaTutto(progressi, stato) {
  for (const lingua of Object.keys(TESTI)) for (const id of new Set(Glossario.voci(lingua, true).map(([, id]) => id))) {
    const { nome, testo } = Glossario.spiega(id, partita(lingua, progressi, stato));
    assert.ok(nome && testo, `${lingua}: ${id}`);
    assert.doesNotMatch(testo, /undefined|NaN|\{\w+\}/, `${lingua}: ${id}`);
  }
}
const con = arrivate => { const p = R.nuoviProgressi(); p.reclute = [...arrivate]; for (const id of arrivate) R.scegliRecluta(p, id, false); return p; };

for (const [chi, arrivate] of [['nessuna recluta', []], ...reclute.map(id => [`solo ${id}`, [id]]), ...reclute.map(id => [`tutte tranne ${id}`, reclute.filter(x => x !== id)]), ['tutte', reclute]])
  test(`glossario: ${chi}`, () => { const p = con(arrivate); spiegaTutto(p, null); spiegaTutto(p, R.iniziaRun(p, 1, false)); });
test('glossario: leggere una parola non fa arrivare nessuno', () => { const p = con([]), prima = JSON.stringify(p); spiegaTutto(p, null); assert.equal(JSON.stringify(p), prima); });
test('glossario: le voci della gilda ci sono e i loro numeri vengono dai dati', () => {
  const { risonanza } = DATI.elementi, { livelli, livelliSkill } = DATI.generali, p = partita('it', con([])), numeri = id => Glossario.spiega(id, p).testo;
  for (const id of ['traccia', 'reazione', 'tuono', 'spore', 'materiali', 'ripartenza']) assert.ok(numeri(id));
  assert.ok(numeri('risonanza').includes(`A ${risonanza.massimo}, `) && numeri('risonanza').includes(`x${risonanza.molt}`));
  assert.ok(numeri('livelli').includes(`+${Math.round(livelli.crescita * 100)}%`) && numeri('livelli').includes(`ogni ${livelliSkill.ogni} livelli`));
});
test('glossario: anche le voci senza una parola, come l\'ordine dei turni e le intenzioni, si spiegano da sole', () => {
  const p = con(reclute), s = R.iniziaRun(p, 1, false);
  for (const lingua of Object.keys(TESTI)) for (const id of Object.keys(TESTI[lingua].grafica.glossario)) assert.doesNotMatch(Glossario.spiega(id, partita(lingua, p, s)).testo, /undefined|NaN|\{\w+\}/, `${lingua}: ${id}`);
  assert.deepEqual(Object.keys(TESTI.en.grafica.glossario), Object.keys(TESTI.it.grafica.glossario));
});
test('glossario: chi parla può dire "difesa" senza che si sottolinei, nelle mosse invece si spiega', () => {
  for (const [lingua, frase] of [['en', 'takes away the defense'], ['it', 'toglie la difesa']]) {
    assert.deepEqual(Glossario.segna(frase, lingua).ids, ['difesa']);
    assert.deepEqual(Glossario.segna(frase, lingua, { dialogo: true }).ids, []);
  }
});
test('glossario: il massimo dei punti segue la squadra', () => {
  const p = con([]), in2 = Glossario.dellaSquadra(partita('en', p)).massimoPunti;
  assert.equal(in2, DATI.generali.puntiBase + 2 * DATI.generali.puntiPerPersonaggio);
  const q = con(['chierica']);
  assert.equal(Glossario.dellaSquadra(partita('en', q)).massimoPunti, in2 + DATI.generali.puntiPerPersonaggio);
});
