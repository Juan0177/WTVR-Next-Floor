// Gli animali che si mischiano ai nemici di ogni regione: node --test prove/animali.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ animali: true }), regole = creaRegole(DATI), A = DATI.animali, ids = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), selvatiche = ids.filter(id => !regole.soloStoria(id));   // nella Casa e nella cima i gruppi sono fissi

function progressi(regione, squadra = ['chierica', 'pietra']) {
  const R = regole, p = R.nuoviProgressi();
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  for (const id of ids.slice(0, ids.indexOf(regione))) p.completate[id] = 1;
  p.reclute = squadra;
  for (const id of squadra) R.scegliRecluta(p, id);
  if (R.conMete(regione)) {                    // due squadre: serve la gilda al completo
    Object.assign(p, { oro: 1e6, quest: 3 });
    require('./carica').sede(R, p);
    for (const id of require('./carica').seiGilda(DATI)) assert.ok(R.arruola(p, id), id);
  }
  return p;
}
// I gruppi di un piano, anche dove sono divisi in due metà
const gruppiDi = (regione, i) => regole.pianiDi(regione)[i].gruppi;
// Uno scontro con questo animale da solo
function scontro(tipo) {
  const R = creaRegole({ ...DATI, animali: { ...A, tipi: [tipo], probabilita: 1 } }), s = R.iniziaOndate(progressi('arena'), 5, 'arena'), [n] = s.nemici;
  s.nemici = [n];
  for (const e of s.eroi) e.pv = e.pvMax = 1e6;
  return { s, R, n };
}
// Porta il gioco fino al turno di n, e dice che cosa era previsto e che cosa è successo
function turnoDi(R, s, n) {
  for (const x of [...s.eroi, ...s.nemici]) x.attesa = x === n ? 0 : 50;
  const prima = R.previsioni(s)[n.id], ev = R.avanza(s);
  return { prima, ev, azione: ev.find(e => e.tipo === 'azioneNemico' && e.id === n.id) };
}

const animale = n => A.tipi.includes(n.tipo), copia = x => JSON.parse(JSON.stringify(x));
const alPiano = (regione, piano, seme, R = regole) => {
  const p = progressi(regione, ids.indexOf(regione) > 1 ? ['chierica', 'pietra'] : ids.indexOf(regione) ? ['chierica'] : []);
  p.ripartenza = { regione, piano, ulti: 'fuocoIncrociato', compagni: [], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  const s = R.nuovaRun(seme, p, piano > 1, regione);
  if (s.fase === 'percorso') R.scegliStrada(s, 0);   // dove ci sono le strade si riparte scegliendone una
  if (s.fase === 'schieramento') R.entraMeta(s);     // e dove ci sono due metà si entra nella prima
  return { p: { ...p, ripartenza: null }, s };
};

for (const regione of selvatiche) test(`${regione}: escono in ogni piano normale quanto dicono i dati, mai al 5 e al 10`, () => {
  for (const [i, piano] of DATI.regioni[regione].piani.entries()) {
    let animali = 0, tutti = 0;
    for (let seme = 1; seme <= 250; seme++) {
      const { s } = alPiano(regione, i + 1, seme);
      assert.equal(s.piano, i + 1);
      animali += s.nemici.filter(animale).length; tutti += s.nemici.length;
    }
    if (piano.riposo) assert.equal(tutti, 0);
    else if (i === 4 || i === 9) assert.equal(animali, 0, `piano ${i + 1}`);
    else assert.ok(Math.abs(animali / tutti - A.probabilita) < 0.08, `piano ${i + 1}: ${animali / tutti}`);
  }
});

test('nei Sotterranei escono dalla prima ondata, ma mai accanto al miniboss', () => {
  const p = progressi('arena'); let prima = 0;
  for (let seme = 1; seme <= 200; seme++) {
    const s = regole.iniziaOndate(p, seme, 'arena');
    prima += s.nemici.some(animale);
    Object.assign(s, { ondata: 4, fase: 'bivio', nemici: [] });
    regole.rilancia(s);
    assert.equal(s.nemici.filter(n => DATI.nemici[n.tipo].capo).length, 1);
    assert.equal(s.nemici.some(animale), false);
  }
  assert.ok(prima > 40);
});

for (const regione of selvatiche) test(`${regione}: un animale ha la vita e l'attacco medi del suo gruppo, vale altrettanto oro, e la run si riprende`, () => {
  const N = DATI.nemici, media = (lista, f) => lista.reduce((t, x) => t + f(x), 0) / lista.length;
  let provati = 0;
  for (let seme = 1; seme <= 60; seme++) {
    const { p, s } = alPiano(regione, 1, seme), g = gruppiDi(regione, 0)[s.gruppo % gruppiDi(regione, 0).length];
    assert.deepEqual(regole.leggiSalvataggio(regole.scriviSalvataggio(p, {}, s)).run, copia(s));
    const forza = (DATI.regioni[regione].forza?.danno ?? 1) * (DATI.regioni[regione].torre?.danno ?? 1) * (DATI.regioni[regione].piani[0].torre?.danno ?? 1);
    for (const [i, n] of s.nemici.entries()) {
      if (!animale(n)) { assert.equal(n.tipo, g.nemici[i]); assert.ok(Math.abs(n.attacco - N[n.tipo].attacco * g.danno * forza) < 1e-6); continue; }
      assert.ok(Math.abs(n.attacco * n.velocita / (media(g.nemici, x => N[x].attacco * N[x].velocita) * g.danno * forza * A.danno) - 1) < 1e-9);
      provati++;
    }
    const [n] = s.nemici.filter(animale);
    if (!n) continue;
    const oro = s.guadagni.oroNemici;
    for (const x of s.nemici) if (x !== n) x.pv = 0;
    n.pv = 1; n.scudo = 0; n.immune = null; s.fase = 'azione'; s.attore = 'lui';
    regole.esegui(s, 'fendente', n.id);
    assert.equal(s.guadagni.oroNemici - oro, Math.round(media(g.nemici, x => DATI.guadagni.oroNemici[x])));
  }
  assert.ok(provati > 5);
});

for (const regione of selvatiche) test(`${regione}: in run intere piene di animali l'Auto non sbaglia mosse, e ogni colpo toglie quanto annunciato`, () => {
  const R = creaRegole({ ...DATI, animali: { ...A, probabilita: 0.6 } }), conta = { esatti: 0, nascosti: 0 };
  for (let seme = 1; seme <= 12; seme++) {
    const s = R.nuovaRun(seme, progressi(regione, ids.indexOf(regione) > 1 ? ['chierica', 'pietra'] : ids.indexOf(regione) ? ['chierica'] : []), false, regione);
    for (let i = 0; !['sconfitta', 'vittoria', 'uscita'].includes(s.fase); i++) {
      assert.ok(i < 5000);
      if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta[0])); for (const e of s.eroi) e.pv = e.pvMax; continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      if (s.fase === 'percorso') { assert.ok(R.scegliStrada(s, 0)); continue; }
      if (s.fase === 'schieramento') { assert.ok(R.entraMeta(s)); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
      if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill); continue; }
      const previste = R.previsioni(s), nascosto = Object.fromEntries(s.nemici.map(n => [n.id, R.intenzione(s, n)?.nascosta])), ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      if (!azione?.bersagli.length || !animale(s.nemici.find(n => n.id === azione.id))) continue;
      const dopo = ev.slice(ev.indexOf(azione));
      if (nascosto[azione.id]) { conta.nascosti++; continue; }
      for (const c of previste[azione.id].colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito], [danno.valore, danno.assorbito]);
        conta.esatti++;
      }
    }
  }
  assert.ok(conta.esatti > 5 && conta.nascosti > 2, JSON.stringify(conta));
});

test('le strade dicono anche gli animali, e sono quelli che si trovano', () => {
  let visti = 0;
  for (let seme = 1; seme <= 80; seme++) {
    const { s } = alPiano('osservatorio', 1, seme);
    for (let i = 0; i < 400 && s.fase !== 'percorso'; i++) {
      for (const e of s.eroi) e.pv = e.pvMax;
      for (const n of s.nemici) { n.pv = Math.min(n.pv, 1); n.scudo = 0; }
      if (s.fase === 'buff') regole.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'avanza') regole.avanza(s);
      else if (s.fase === 'parata') regole.risolviParata(s, 'fallita');
      else regole.esegui(s, DATI.personaggi[s.attore].skill[0], regole.vivi(s.nemici)[0].id);
    }
    assert.equal(s.fase, 'percorso');
    const strada = regole.stradeAperte(s)[0], attesi = strada.nemici.flatMap(x => Array(x.quanti).fill(x.tipo)).sort();
    regole.scegliStrada(s, 0);
    assert.deepEqual(s.nemici.map(n => n.tipo).sort(), attesi);
    visti += s.nemici.some(animale);
  }
  assert.ok(visti > 10);
});

test('il Randagio: chi morde non si sa, ma il danno detto è giusto', () => {
  const visti = new Set(), { s, R, n } = scontro('randagio');
  for (let i = 0; i < 60; i++) {
    for (const e of s.eroi) e.guardia = 0;     // altrimenti John si prende i colpi di Jane
    const { prima, azione, ev } = turnoDi(R, s, n);
    assert.equal(prima.nascosta, true);
    assert.deepEqual(prima.colpi.map(c => c.id).sort(), R.vivi(s.eroi).map(e => e.id).sort(), 'può toccare a tutti');
    const [chi] = azione.bersagli, danno = ev.find(e => e.tipo === 'danno' && e.id === chi);
    assert.equal(danno.valore, prima.colpi.find(c => c.id === chi).danno);
    visti.add(chi);
  }
  assert.equal(visti.size, s.eroi.length, 'prima o poi tocca a tutti');
});

test('il Randagio: chi provoca lo attira e scopre le carte, e con uno solo in piedi non c\'è niente da nascondere', () => {
  const { s, R, n } = scontro('randagio'), pietra = s.eroi.find(e => e.id === 'pietra');
  pietra.provoca = 1;
  assert.deepEqual([R.previsioni(s)[n.id].nascosta, R.previsioni(s)[n.id].bersaglio], [undefined, 'pietra']);
  pietra.provoca = 0;
  assert.equal(R.previsioni(s)[n.id].nascosta, true);
  for (const e of s.eroi) if (e !== pietra) e.pv = 0;
  assert.deepEqual([R.previsioni(s)[n.id].nascosta, R.previsioni(s)[n.id].bersaglio], [undefined, 'pietra']);
});

for (const tipo of A.tipi.filter(t => DATI.nemici[t].estrae)) test(`${tipo}: la mossa esce a caso, ed è sempre quella che si vedeva`, () => {
  const { s, R, n } = scontro(tipo), { schema } = DATI.nemici[tipo], conta = {};
  for (let i = 0; i < 800; i++) {
    n.pv = Math.round(n.pvMax / 2); s.punti = 1;
    const { prima, azione } = turnoDi(R, s, n), a = DATI.azioniNemici[azione.azione];
    assert.equal(azione.azione, prima.azione);
    if (a.regala) assert.deepEqual([s.punti, prima.regala], [1 + a.regala, a.regala]);
    if (a.rubaPunti) assert.equal(s.punti, 1 - a.rubaPunti);
    if (a.curaSe) assert.equal(n.pv - Math.round(n.pvMax / 2), prima.cura);
    conta[azione.azione] = (conta[azione.azione] || 0) + 1;
  }
  for (const id of new Set(schema)) assert.ok(Math.abs(conta[id] / 800 - schema.filter(x => x === id).length / schema.length) < 0.07, `${id} ${conta[id]}`);
});

test('nomi e mosse ci sono in tutte e due le lingue', () => {
  for (const lingua of Object.keys(TESTI)) for (const tipo of A.tipi) {
    assert.ok(TESTI[lingua].nemici[tipo].nome && TESTI[lingua].nemici[tipo].breve);
    for (const id of DATI.nemici[tipo].schema) assert.ok(TESTI[lingua].azioniNemici[id], `${lingua} ${id}`);
  }
});
