// La Stazione di Ribalta: la coincidenza, le valigie, e che cosa se ne vede nella pagina: node --test prove/ribalta-stazione.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, creaRegole, TESTI } = require('./carica')({ difese: false }), R = creaRegole(DATI), D = R.dati, ASPETTO = require('../grafica/aspetto.js'), { progressi } = require('./simula-ribalta');
const leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const { piani, capo } = DATI.regioni.stazione, GUARDIANA = piani.find(x => x.gruppi?.some(g => g.nemici.includes('bigliettaia'))), TRA = D.elementi.reazioni, elemento = e => D.personaggi[e.id].elemento;

// Uno scontro vero contro quel capo, con quelli della gilda che si vogliono, pronto dal primo turno
function scontro(tipo = capo, squadra = ['vera', 'marina', 'selva'], seme = 7, annuncio = true) {
  const p = progressi('stazione', 1); R.raggiungono(p);
  for (const id of squadra) if (!p.gilda.includes(id)) p.gilda.push(id);
  const s = R.iniziaSeconda(p, seme, 'stazione', squadra);
  s.piano = (tipo === capo ? piani.length : 1 + piani.indexOf(GUARDIANA)) - 1;
  Object.assign(s, { fase: 'percorso', strade: [{ premio: null, gruppo: 0 }] });
  R.scegliStrada(s, 0);
  for (const e of s.eroi) e.pv = e.pvMax = 5000;
  const n = s.nemici.find(x => x.tipo === tipo);
  n.pv = n.pvMax = 1e6;
  if (annuncio) assert.ok(R.avanza(s).some(e => e.tipo === 'tabellone'), 'il primo annuncio arriva prima di ogni turno');
  return { s, n };
}
// Passa il tempo, con mosse che non fanno reazioni, finché non arriva quell'evento
function finoA(s, tipo, { ogni = () => {}, giri = 400 } = {}) {
  const tutti = [];
  for (let i = 0; i < giri; i++) {
    ogni(s);
    const ev = s.fase === 'azione' ? (x => R.esegui(s, x, R.bersagliValidi(s, x)[0].id))(D.personaggi[s.attore].skill[0]) : s.fase === 'parata' ? R.risolviParata(s, 'niente') : R.avanza(s);
    for (const e of s.eroi) if (e.pv > 0) e.pv = Math.max(e.pv, 1);
    tutti.push(...ev);
    if (ev.some(e => e.tipo === tipo)) return { ev, tutti };
  }
  assert.fail('non arriva mai: ' + tipo);
}
const senzaTracce = s => { for (const n of s.nemici) n.traccia = ''; };
// La reazione annunciata, fatta davvero: la traccia di un elemento, e la mossa dell'altro
function prendi(s, su, id = s.tabellone.reazione) {
  const [a, b] = TRA[id].tra, chi = s.eroi.find(e => elemento(e) === b), chiA = chi ? a : b, eroe = chi || s.eroi.find(e => elemento(e) === a);
  su.traccia = chiA;
  Object.assign(s, { fase: 'azione', attore: eroe.id, punti: 4 });
  const skill = D.personaggi[eroe.id].skill.find(k => R.bersagliValidi(s, k).some(u => u.id === su.id));
  return R.esegui(s, skill, su.id);
}

test('il tabellone c\'è solo dove c\'è un capo che lo usa, e annuncia prima che la squadra agisca', () => {
  for (const tipo of ['bigliettaia', capo]) {
    const { s } = scontro(tipo);
    assert.ok(s.tabellone.fino > 0 && s.tabellone.reazione && s.tabellone.dopo, tipo);
    assert.equal(s.tabellone.turni, 0);
  }
  const p = progressi('stazione', 1); R.raggiungono(p);
  assert.equal(R.iniziaSeconda(p, 7, 'stazione', ['vera', 'marina', 'selva']).tabellone, null, 'al primo piano non c\'è');
});
test('annuncia solo reazioni che la squadra può fare, e mai due volte di fila la stessa se ce n\'è un\'altra', () => {
  for (const squadra of [['vera', 'marina', 'selva'], ['vera', 'marina'], ['marina', 'selva']]) {
    const { s } = scontro(capo, squadra), suoi = s.eroi.map(elemento), possibili = Object.keys(TRA).filter(id => TRA[id].tra.every(e => suoi.includes(e)));
    let prima = s.tabellone.reazione, dopo = s.tabellone.dopo;
    for (let i = 0; i < 12; i++) {
      finoA(s, 'tabellone', { ogni: s => { senzaTracce(s); s.eroi.forEach(e => { e.pv = e.pvMax; }); } });
      const T = s.tabellone;
      assert.ok(possibili.includes(T.reazione) && possibili.includes(T.dopo), `${squadra}: ${T.reazione}`);
      assert.equal(T.reazione, dopo, 'arriva quella promessa il round prima');
      if (possibili.length > 1) assert.notEqual(T.reazione, prima);
      [prima, dopo] = [T.reazione, T.dopo];
    }
  }
});
test('se chi serve cade, il round dopo cambia annuncio, e se non si può fare più niente il treno non passa', () => {
  const { s, n } = scontro();
  s.eroi.slice(1).forEach(e => { e.pv = 0; });
  finoA(s, 'tabellone', { ogni: s => { senzaTracce(s); s.eroi[0].pv = s.eroi[0].pvMax; } });
  assert.equal(s.tabellone.reazione, '');
  const errori = n.errori || 0, { tutti } = finoA(s, 'tabellone', { ogni: s => { senzaTracce(s); s.eroi[0].pv = s.eroi[0].pvMax; } });
  assert.ok(!tutti.some(e => e.tipo === 'treno') && (n.errori || 0) === errori);
});
test('persa: il treno passa su tutti, costa ogni volta di più fino al tetto, e da solo non fa cadere', () => {
  for (const tipo of ['bigliettaia', capo]) {
    const { s, n } = scontro(tipo), { errore } = D.nemici[tipo].regola, visti = [];
    for (let i = 0; i < 7; i++) {
      const attesa = Math.min(errore.tetto, errore.da + errore.passo * (n.errori || 0)), { ev } = finoA(s, 'treno', { ogni: s => { senzaTracce(s); s.eroi.forEach(e => { e.pv = e.pvMax; e.scudo = 0; }); } });
      const danni = ev.slice(ev.findIndex(e => e.tipo === 'treno')).filter(e => e.tipo === 'danno' && s.eroi.some(x => x.id === e.id));
      assert.equal(danni.length, 3, 'tutta la squadra');
      visti.push(danni[0].valore / 5000);
      assert.ok(Math.abs(visti.at(-1) - attesa) < 0.01, `${tipo} ${i}: ${visti.at(-1)} invece di ${attesa}`);
    }
    assert.ok(visti[1] > visti[0] && Math.abs(visti.at(-1) - errore.tetto) < 0.01 && errore.tetto < 1);
  }
  const { s } = scontro(), { ev } = finoA(s, 'treno', { ogni: s => { senzaTracce(s); s.eroi.forEach(e => { e.pv = 1; e.scudo = 0; }); s.nemici.forEach(n => { n.attesa += 500; }); } });
  assert.ok(ev.some(e => e.tipo === 'treno') && s.eroi.every(e => e.pv === 1));
});
test('senza i turni per farla non è un errore', () => {
  const { s, n } = scontro(), { servono } = D.nemici[capo].regola;
  senzaTracce(s);
  const { tutti } = finoA(s, 'tabellone', { ogni: s => { senzaTracce(s); s.tabellone.turni = Math.min(s.tabellone.turni, servono - 1); } });
  assert.ok(!tutti.some(e => e.tipo === 'treno') && !n.errori);
});
test('presa: toglie una parte della vita, lo lascia esposto, toglie un errore, e una volta sola per round', () => {
  for (const tipo of ['bigliettaia', capo]) {
    const { s, n } = scontro(tipo), { premio } = D.nemici[tipo].regola;
    n.errori = 2;
    const ev = prendi(s, n), i = ev.findIndex(e => e.tipo === 'premioRegola');
    assert.ok(ev.some(e => e.tipo === 'inCoincidenza') && i >= 0 && s.tabellone.fatta, tipo);
    assert.equal(n.errori, 1);
    assert.ok(n.esposto > 0);
    assert.ok(Math.abs(ev.slice(i).find(e => e.tipo === 'danno' && e.id === n.id).valore / 1e6 - premio.parte) < 0.01);
    assert.ok(!prendi(s, n).some(e => e.tipo === 'inCoincidenza'));
    assert.ok(!finoA(s, 'tabellone', { ogni: senzaTracce }).tutti.some(e => e.tipo === 'treno'), 'presa, il treno si ferma');
  }
});
test('dalla seconda barra la reazione deve toccare il Capostazione, e ogni reazione ci riesce', () => {
  for (const id of Object.keys(TRA).filter(id => !TRA[id].tra.includes('fulmine'))) for (const barra of [1, 2]) {
    const { s, n } = scontro(), altro = { ...structuredClone(n), id: 'altro', tipo: 'piccioni', regola: undefined, barra: 1, pv: 1e6 };
    s.nemici.push(altro);
    n.barra = barra;
    assert.equal(R.regolaAttiva(s, n).suLui, barra === 2);
    Object.assign(s.tabellone, { reazione: id, fatta: false });
    const suAltro = prendi(s, altro), colpito = suAltro.some(e => e.tipo === 'danno' && e.id === n.id);
    if (!colpito) assert.equal(suAltro.some(e => e.tipo === 'inCoincidenza'), barra === 1, `${id} su un altro, barra ${barra}`);
    Object.assign(s.tabellone, { reazione: id, fatta: false });
    assert.ok(prendi(s, n).some(e => e.tipo === 'inCoincidenza'), `${id} su di lui, barra ${barra}`);
  }
});
test('l\'anteprima del premio dice il vero', () => {
  const { s, n } = scontro(), [a, b] = TRA[s.tabellone.reazione].tra, eroe = s.eroi.find(e => elemento(e) === b);
  Object.assign(s, { fase: 'azione', attore: eroe.id, punti: 4 });
  const skill = D.personaggi[eroe.id].skill.find(k => R.bersagliValidi(s, k).some(u => u.id === n.id));
  n.traccia = '';
  assert.ok(!R.premioPrevisto(s, skill, [n]).some(x => x.id === n.id));
  n.traccia = a;
  assert.ok(R.premioPrevisto(s, skill, [n]).some(x => x.id === n.id));
  assert.ok(R.esegui(s, skill, n.id).some(e => e.tipo === 'inCoincidenza'));
});
test('valigie: chiuse fermano una parte dei colpi, una reazione passa intera, le apre e lascia esposti', () => {
  const chiudono = Object.keys(D.nemici).filter(t => D.nemici[t].chiusa);
  assert.ok(chiudono.length);
  for (const tipo of chiudono) {
    const danno = chiusa => { const { s, n } = scontro(); Object.assign(n, { tipo, chiusa }); Object.assign(s, { fase: 'azione', attore: 'selva' }); return R.esegui(s, D.personaggi.selva.skill[0], n.id).find(e => e.tipo === 'danno' && e.id === n.id).valore; };
    assert.ok(Math.abs(danno(true) / danno(false) - D.nemici[tipo].chiusa) < 0.12, tipo);
    const { s, n } = scontro();
    Object.assign(n, { tipo, chiusa: true });
    const ev = prendi(s, n, 'vapore');
    assert.ok(ev.some(e => e.tipo === 'valigiaAperta' && e.id === n.id) && n.chiusa === false && n.esposto > 0, tipo);
  }
});
test('ogni nemico della Stazione ha il suo foglio, e chi si apre ha quello aperto con l\'animazione', () => {
  for (const tipo of R.nemiciDi('stazione')) {
    const a = ASPETTO.unita[tipo];
    assert.match(a.foglio, /ribalta/, tipo);
    assert.ok(fs.existsSync(path.join(__dirname, '../grafica', a.foglio)), a.foglio);
    if (D.nemici[tipo].chiusa) assert.ok(a.animazioni.apre && ASPETTO.unita[a.aperta], tipo);
  }
  assert.ok(ASPETTO.unita[ASPETTO.unita[capo].barre[2]]);
});
test('ogni reazione sta sulle palette, e ogni capo dice la regola quando entra, in tutte le lingue', () => {
  for (const [lingua, T] of Object.entries(TESTI)) {
    for (const nome of [...Object.keys(TRA).map(id => T.gilda.reazioni[id].nome), T.grafica.stazione.soppresso]) assert.ok(nome.length <= ASPETTO.stazione.lettere, `${lingua}: ${nome}`);
    for (const [tipo, { voci }] of Object.entries(ASPETTO.ingressi)) {
      const frasi = T.grafica.ingressi[tipo];
      assert.equal(frasi.length, voci.length, `${lingua} ${tipo}`);
      if (D.nemici[tipo].regola?.id === 'coincidenza') assert.match(frasi.join(' '), lingua === 'it' ? /tabellone[\s\S]*reazione[\s\S]*treno/ : /board[\s\S]*reaction[\s\S]*train/, `${lingua} ${tipo}`);
    }
  }
});
