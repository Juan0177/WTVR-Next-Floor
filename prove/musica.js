// La musica: node --test prove/musica.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js');
const fs = require('fs'), path = require('path');
const { SUONI, BRANI, SCALETTA } = Object.assign(global, require('../grafica/brani.js'));
const { PERCUSSIONI, RUMORI, EVENTI } = Object.assign(global, require('../grafica/effetti.js'));
const { Partitura, creaSintesi } = Object.assign(global, require('../grafica/sintesi.js'));
const { Suono, Musica, Effetti } = require('../grafica/musica.js');
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
Object.assign(global, { D: DATI, R: creaRegole(DATI) });

for (const [id, brano] of Object.entries(BRANI)) test(`brano: ${id}`, () => {
  for (const variante of [undefined, ...Object.keys(brano.varianti || {})]) {
    const { durata, note, colpi } = Partitura.leggi(id, variante);   // si ferma da sola se una battuta non torna
    assert.ok(durata > 25 && durata < 75, `dura ${durata}`);
    assert.ok(note.every(n => SUONI[n.suono] && n.a >= 0 && n.a < durata && n.nota >= 28 && n.nota <= 96), 'suoni noti, note né troppo basse né troppo acute');
    assert.ok(colpi.every(c => PERCUSSIONI[c.tipo] && c.a < durata));
  }
});
test('ogni zona ha la sua musica, diversa per scontri e boss', () => {
  const usati = Object.keys(DATI.regioni).flatMap(id => { assert.ok(SCALETTA.zone[id], id); return Object.values(SCALETTA.zone[id]); });
  assert.equal(new Set(usati).size, usati.length);
  for (const id of [...usati, ...Object.values(SCALETTA.luoghi), ...Object.values(SCALETTA.pagine)]) assert.ok(BRANI[id], id);
});
test('la musica giusta al posto giusto', () => {
  const partita = { schermate: { luogo: 'titolo', base: 'titolo' }, borgo: { nome: undefined }, progressi: R.nuoviProgressi(), stato: null, stanza: { introduzione: { regione: null } } };
  const dove = (luogo, altro = {}) => { partita.schermate.luogo = luogo; Object.assign(partita, altro); const q = Musica.dove(partita); return q && q.brano + (q.attutita ? ' attutita' : ''); };
  assert.equal(dove('titolo'), 'titolo');
  assert.equal(dove('menu'), 'titolo');
  partita.schermate.base = 'villaggio';
  assert.equal(dove('villaggio', { borgo: { nome: 'borgo' } }), 'borgo');
  assert.equal(dove('menu'), 'borgo');
  assert.equal(dove('equip', { borgo: { nome: 'casa' } }), 'casa');
  assert.equal(dove('negozio'), 'negozio');
  assert.equal(dove('fabbro'), 'fabbro');
  assert.equal(dove('albero'), 'albero');
  assert.equal(dove('torre'), 'porta');
  assert.equal(dove('villaggio', { borgo: { nome: 'vena' } }), 'vena');
  assert.equal(dove('vena', { borgo: { nome: 'borgo' } }), 'vena');
  const stato = { regione: 'fucina', piano: 1, fase: 'azione' };
  assert.equal(dove(null, { stato }), 'fucina');
  assert.equal(dove('buff'), 'fucina attutita');
  assert.equal(dove('percorso'), 'fucina attutita');
  partita.schermate.dallaPausa = true;
  for (const luogo of ['bestiario', 'elencoQuest']) assert.equal(dove(luogo), 'fucina attutita', luogo + ' dalla pausa');
  partita.schermate.dallaPausa = false;
  assert.equal(dove('riposo'), 'riposo');
  partita.stanza.introduzione.regione = 'fucina';
  assert.equal(dove(null), 'introduzione');
  partita.stanza.introduzione.regione = null;
  stato.piano = 5;
  assert.equal(dove(null), 'guardiano');
  stato.piano = 10;
  assert.equal(dove(null), 'bossFucina');
  stato.fase = 'vittoria';
  assert.equal(dove('riepilogo'), 'vittoria');
  stato.fase = 'sconfitta';
  assert.equal(dove('riepilogo'), 'sconfitta');
  Object.assign(stato, { vena: true, piano: DATI.vena.piani[0], fase: 'azione' });
  assert.equal(dove(null), 'ondate', 'negli scontri della Vena la musica è un\'altra');
  delete stato.vena;
  Object.assign(stato, { ondata: 2, piano: 1, fase: 'azione' });
  assert.equal(dove(null), 'ondate');
  assert.equal(dove('bivio'), 'ondate attutita');
  stato.fase = 'uscita';
  assert.equal(dove('riepilogo'), 'vittoria');
});
test('nella miniera i passi suonano sulla pietra, binari e filone compresi', () => {
  const vero = Effetti.fai, sentiti = [];
  Effetti.fai = nome => sentiti.push(nome);
  try { for (const terreno of ['s', 'i', 'v', ':', '_', '.']) Effetti.passo(terreno); } finally { Effetti.fai = vero; }
  assert.deepEqual(sentiti, ['pietra', 'pietra', 'pietra', 'pietra', 'legno', 'erba']);
});
test('il borgo perde uno strumento ogni due regioni', () => {
  const quanti = v => { const { note, colpi } = Partitura.leggi('borgo', v); return new Set([...note.map(n => n.suono), ...colpi.map(c => c.tipo)]).size; };
  assert.deepEqual([1, 2, 3, 4].map(quanti), [5, 4, 3, 2]);
});
test('la Custode conta: una moneta a battuta in più a ogni parte, come le sue barre', () => {
  const { forma, parti } = BRANI.bossPozzo;
  assert.deepEqual(forma.split(' ').map(p => parti[p].colpi.moneta.replaceAll('.', '').length), [1, 2, 3, 4]);
});
test('i suoni del pozzo: moneta, debito, rallentamento, bruciatura e la cura che li toglie', () => {
  const vero = Effetti.fai, sentiti = [];
  Effetti.fai = nome => sentiti.push(nome);
  try {
    for (const ev of [{ tipo: 'desiderio', quale: 'cura', paga: 'gilda', gratis: false }, { tipo: 'debito', cambi: {} }, { tipo: 'debuff', cambi: {}, lento: 2 }, { tipo: 'debuff', cambi: {}, scotta: 1 },
      { tipo: 'debuff', cambi: {}, via: true }, { tipo: 'danno', valore: 5, scotta: true }, { tipo: 'danno', valore: 0, assorbito: 5, scotta: true }]) Effetti.evento(ev);
  } finally { Effetti.fai = vero; }
  assert.deepEqual(sentiti, ['moneta', 'debito', 'lento', 'scotta', 'scioglie', 'scotta', 'parato']);
  for (const nome of sentiti) assert.ok(RUMORI[nome], nome);
});
test('i testi del volume ci sono in ogni lingua', () => {
  for (const { grafica } of Object.values(TESTI)) for (const k of ['musica', 'effetti', 'tasto', 'quanto']) assert.ok(grafica.suono[k], k);
  assert.ok(ASPETTO.icone.nomi.includes('musica') && ASPETTO.icone.nomi.includes('muto'));
});
test('i suoni si calcolano: niente buchi, niente distorsione, giro senza scatti', () => {
  const s = creaSintesi();
  for (const [id, brano] of Object.entries(BRANI)) for (const v of [undefined, ...Object.keys(brano.varianti || {})]) {
    const letto = Partitura.leggi(id, v), canali = s.brano(letto, SUONI, PERCUSSIONI, Musica.VOLUME);
    for (const c of canali) {
      let cima = 0;
      for (const x of c) { if (!(Math.abs(x) <= 0.93)) assert.fail(`${id}: ${x}`); cima = Math.max(cima, Math.abs(x)); }
      assert.ok(cima > 0.2, `${id} si sente`);
      assert.ok(Math.abs(c[0] - c.at(-1)) < 0.12, `${id}: scatto nel punto in cui ricomincia`);
    }
  }
  for (const [nome, strati] of Object.entries(RUMORI)) {
    const x = s.strati(strati), cima = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(cima > 0.02 && cima <= 1.4 && x.length / s.F < 1.6, `${nome}: cima ${cima}`);
  }
});
test('ogni evento e ogni chiamata usa un effetto che esiste', () => {
  const pagina = ['partita.js', 'casa.js', 'cima.js', 'finale.js', 'mezzanino.js', 'ribalta-stazione.js'].map(f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8')).join('\n');
  for (const [evento, nome] of Object.entries(EVENTI)) { assert.ok(RUMORI[nome], nome); assert.match(pagina, new RegExp(`ev_${evento}\\(`), evento); }
  for (const f of fs.readdirSync(path.join(__dirname, '../grafica')).filter(f => f.endsWith('.js')))
    for (const [, dentro] of fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8').matchAll(/Effetti\.fai\((?:[^'()\n]*(?:\([^)]*\))?[^'()\n]*\? )?('\w+'(?: : '\w+')?)/g))
      for (const nome of dentro.match(/\w+/g)) assert.ok(RUMORI[nome], `${f}: ${nome}`);
});
