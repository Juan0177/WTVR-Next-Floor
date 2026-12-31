// La strega e i tratti nascosti: node --test prove/strega.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), R = creaRegole(DATI), T = DATI.tratti, G = DATI.generali;
const { primaDeiLivelli } = require('./gear-vecchio');
const { MAPPE, mappaDi, disegnoDi, tappeDi, caselleChiuse } = require('../grafica/mappe.js'), ASPETTO = require('../grafica/aspetto.js');
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
const TUTTI = Object.keys(DATI.personaggi).filter(id => !DATI.personaggi[id].comprabile), RECLUTE = TUTTI.filter(id => DATI.personaggi[id].ruolo !== 'protagonista'), copia = x => JSON.parse(JSON.stringify(x));

// TUTTI: chi si compra nella gilda non ha tratti, e nessuna ombra piange per loro
// Chi ha finito il Castello, con tutti i compagni. tratti: quali sono svegli
const conPrecedenti = id => (id ? [...conPrecedenti(R.nodoPrecedente(id)), id] : []);
function progressi(tratti = [], nodi = conPrecedenti('primaTu')) {
  const p = R.nuoviProgressi();
  for (const id of ['cripta', 'fucina', 'arena', 'castello']) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  return Object.assign(p, { reclute: [...RECLUTE], prove: 3, lacrime: Object.fromEntries(Object.keys(p.lacrime).map(id => [id, 50])), tratti: [...tratti], nodi: [...nodi] });
}
// Uno scontro in cui tocca a "chi", con quei compagni e un solo nemico che regge ogni colpo (di più con "quanti")
function scontro(chi, compagni, tratti, { nodi, quanti = 1, seme = 1 } = {}) {
  const p = progressi(tratti, nodi);
  for (const id of compagni) R.scegliRecluta(p, id);
  const s = R.iniziaRun(p, seme, false, 'castello');
  s.nemici = s.nemici.slice(0, 1).flatMap(n => Array.from({ length: quanti }, (_, i) => ({ ...copia(n), id: 'n' + (i + 1), lastre: 0, scudo: 0, pv: 1e6 - i, pvMax: 1e6, attesa: 5000 + i })));
  for (const e of s.eroi) Object.assign(e, { critico: 0, scudo: 0, attesa: e.id === chi ? 0 : 3000 });
  Object.assign(s, { attore: chi, fase: 'azione', punti: 3 });
  return s;
}
const eroe = (s, id) => s.eroi.find(e => e.id === id), fai = (s, che) => { const stato = copia(s), eventi = che(stato); assert.ok(eventi); return { stato, eventi }; };
const usa = (s, skill, id) => fai(s, q => R.esegui(q, skill, id));

test('ognuno ha tre tratti, e la strega apre solo dopo il Castello', () => {
  for (const id of TUTTI) assert.equal(R.trattiDi(id).length, DATI.strega.prezzi.length, id);
  const prima = progressi();
  prima.completate.castello = 0;
  assert.ok(!R.stregaAperta(prima) && R.stregaAperta(progressi()));
  assert.equal(R.bloccoTratto(prima, 'seteBattaglia'), 'chiusa');
  assert.equal(R.svegliaTratto(prima, 'seteBattaglia'), false);
});
test('si svegliano in ordine, si pagano in lacrime e si riaddormentano gratis', () => {
  const p = progressi(), [uno, due, tre] = R.trattiDi('lui'), prezzi = DATI.strega.prezzi;
  assert.equal(R.svegliaTratto(p, due), false);
  assert.equal(R.prossimoTratto(p, 'lui'), uno);
  assert.ok(R.svegliaTratto(p, uno) && !R.svegliaTratto(p, uno) && R.svegliaTratto(p, due) && R.svegliaTratto(p, tre));
  assert.equal(R.prossimoTratto(p, 'lui'), null);
  assert.equal(p.lacrime.regina, 50 - prezzi[0] - prezzi[1] - prezzi[2]);
  assert.ok(R.svegliaTratto(p, 'pattoSangue') && p.lacrime.re === 50 - prezzi[0], 'ognuno paga con le lacrime della sua ombra');
  R.rimborsaTratti(p);
  assert.deepEqual([p.lacrime.regina, p.lacrime.re, p.tratti], [50, 50, []]);
  p.lacrime.regina = prezzi[0] - 1;
  assert.equal(R.bloccoTratto(p, uno), 'lacrime');
  assert.equal(R.bloccoTratto(p, 'pattoSangue'), null);
});
test('le lacrime vengono dall\'ombra del boss che ha portato quel personaggio, e solo da quando la strega ha aperto', () => {
  for (const id of RECLUTE) assert.equal(R.fonte(id), DATI.personaggi[id].arrivo, id);
  assert.deepEqual(['lui', 'lei'].map(R.fonte), ['regina', 'regina']);
  const vinci = (p, tomba) => {
    const s = R.iniziaOmbra(p, 3, tomba);
    for (let i = 0; s.fase !== 'uscita' && i < 2000; i++) {
      for (const e of s.eroi) e.pv = e.pvMax;
      for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, scudo: 0, barra: 9 });
      if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s);
    }
    assert.equal(s.fase, 'uscita', tomba);
    R.incassa(p, s); R.incassa(p, s);            // la seconda volta non dà altro
    return s.guadagni.lacrime;
  };
  for (const tomba of R.tombe) {
    const p = progressi(), prima = { ...p.lacrime }, n = prima[tomba] === undefined ? 0 : DATI.strega.lacrime;
    assert.equal(vinci(p, tomba), n, tomba);
    assert.deepEqual(p.lacrime, n ? { ...prima, [tomba]: prima[tomba] + n } : prima, tomba);
  }
  const presto = progressi();
  presto.completate.castello = 0;
  assert.equal(vinci(presto, 're'), 0);
});
test('la prima volta la strega regala un tratto a John e uno a Jane, una volta sola', () => {
  const p = progressi(), chiusa = progressi();
  for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 0;
  chiusa.completate.castello = 0;
  assert.equal(R.donoStrega(chiusa), 0);
  assert.equal(R.donoStrega(p), 2 * DATI.strega.prezzi[0]);
  assert.equal(R.donoStrega(p), 0);
  assert.ok(R.svegliaTratto(p, R.trattiDi('lui')[0]) && R.svegliaTratto(p, R.trattiDi('lei')[0]));
  assert.equal(R.bloccoTratto(p, 'pattoSangue'), 'lacrime');
  const letti = R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi;
  assert.deepEqual([letti.lacrime, letti.dono], [p.lacrime, true]);
});
test('un compagno che non è arrivato non ha tratti da svegliare, e Patto di sangue vuole il suo nodo', () => {
  const p = progressi([], []);
  assert.equal(R.bloccoTratto(p, 'pattoSangue'), 'nodo');
  p.nodi.push('primaTu');
  assert.equal(R.bloccoTratto(p, 'pattoSangue'), null);
  p.reclute = p.reclute.filter(id => id !== 'assassino');
  assert.equal(R.bloccoTratto(p, R.trattiDi('assassino')[0]), 'chiusa');
});

test('Patto di sangue: Clara paga un quinto della vita e il nemico subisce il 30% in più per tre turni', () => {
  const s = scontro('chierica', ['chierica', 'pietra'], ['pattoSangue'], { quanti: 2 }), clara = eroe(s, 'chierica'), n = s.nemici[1];
  n.marchiato = 1;                             // il marchiato viene prima di chi ha più vita
  assert.equal(R.costoVita(s, 'benedizione'), Math.round(clara.pvMax * T.pattoSangue.vita));
  assert.equal(R.daMaledire(s).id, n.id);
  const { stato } = usa(s, 'benedizione', 'lui'), dopo = stato.nemici[1];
  assert.equal(eroe(stato, 'chierica').pv, clara.pv - Math.round(clara.pvMax * T.pattoSangue.vita));
  assert.deepEqual([dopo.maledetto, stato.nemici[0].maledetto], [3, 0]);
  const prima = { ...scontro('lui', ['chierica'], ['pattoSangue']) }, sano = R.dannoPrevisto(prima, 'fendente', prima.nemici[0]);
  prima.nemici[0].maledetto = 1;
  assert.ok(Math.abs(R.dannoPrevisto(prima, 'fendente', prima.nemici[0]) - sano * 1.3) <= 1);
});
test('Patto di sangue: non la fa cadere, lo scudo non paga per lei, e senza il nodo o a terra non vale', () => {
  const s = scontro('chierica', ['chierica'], ['pattoSangue']), clara = eroe(s, 'chierica');
  Object.assign(clara, { pv: 5, scudo: 50 });
  const dopo = eroe(usa(s, 'benedizione', 'lui').stato, 'chierica');
  assert.deepEqual([dopo.pv, dopo.scudo], [1, 50]);
  assert.equal(R.costoVita(scontro('chierica', ['chierica'], ['pattoSangue'], { nodi: [] }), 'benedizione'), 0);
  assert.equal(R.haTratto(Object.assign(s, { eroi: s.eroi.map(e => (e.id === 'chierica' ? { ...e, pv: 0 } : e)) }), 'pattoSangue'), false);
});
test('la maledizione dura tre turni del nemico, e con Malocchio lui fa meno danni', () => {
  let s = scontro('lui', ['chierica'], ['pattoSangue', 'malocchio']);
  const forza = m => { const q = copia(s); q.nemici[0].maledetto = m; return Object.values(R.previsioni(q))[0].colpi[0].danno; };
  assert.ok(Math.abs(forza(1) - forza(0) * (1 - T.malocchio.danno)) <= 1);
  s.nemici[0].maledetto = 3;
  for (const u of [...s.eroi, ...s.nemici]) Object.assign(u, { pv: 1e6, pvMax: 1e6, attesa: 100 });
  const visti = [3];
  for (let i = 0; i < 200 && visti.at(-1); i++) {
    if (s.fase === 'azione') s = usa(s, DATI.personaggi[s.attore].skill[0], 'n1').stato; else R.avanza(s);
    if (s.nemici[0].maledetto !== visti.at(-1)) visti.push(s.nemici[0].maledetto);
  }
  assert.deepEqual(visti, [3, 2, 1, 0]);
});
test('la maledizione che finisce mentre un nemico carica non conta sul colpo che arriverà, e così dice l\'intenzione', () => {
  const carica = turni => {
    const s = scontro('lui', ['chierica'], ['pattoSangue', 'malocchio']), [n] = s.nemici;
    Object.assign(n, { tipo: 'bruto', mira: 'lui', turni: 0, attesa: 1, maledetto: turni });
    for (const e of s.eroi) Object.assign(e, { attesa: 5000, guardia: 0, pv: 1e6, pvMax: 1e6 });
    Object.assign(s, { fase: 'avanza', attore: null });
    const i = R.previsioni(s).n1;
    assert.equal(i.tipo, 'carica');
    R.avanza(s);
    assert.equal(n.maledetto, turni - 1);
    assert.equal(R.avanza(s).find(e => e.tipo === 'danno').valore, i.dannoDopo);
    return i.dannoDopo;
  };
  assert.ok(Math.abs(carica(2) - carica(1) * (1 - T.malocchio.danno)) <= 1);
});
test('Malocchio: Luce, Cura e Benedizione arrivano a tutta la squadra una volta su quattro, pagando una volta sola', () => {
  const TRE = ['chierica', 'pietra', 'gladiatrice'], due = ['pattoSangue', 'malocchio'];
  const prova = (skill, su, tratti) => Array.from({ length: 2000 }, (_, i) => {
    const s = scontro('chierica', TRE.slice(0, 2), tratti, { seme: i + 1 });
    for (const e of s.eroi) Object.assign(e, { pv: Math.round(e.pvMax * 0.6), cerone: 2 });
    return { s, ...usa(s, skill, su) };
  });
  for (const [skill, su] of [['luce', 'n1'], ['cura', 'lui'], ['benedizione', 'lui']]) {
    const esiti = prova(skill, su, due), tutti = esiti.filter(x => x.eventi.some(e => e.tipo === 'perTutti')), quota = tutti.length / esiti.length;
    assert.ok(Math.abs(quota - T.malocchio.probabilita) < 0.04, skill + ' ' + quota);
    const uno = esiti.find(x => !tutti.includes(x)), { s, stato } = tutti[0], aiutati = q => q.eroi.filter(e => (skill === 'benedizione' ? e.benedetto : e.pv > eroe(s, e.id).pv)).map(e => e.id);
    assert.equal(aiutati(uno.stato).length, 1, skill);
    assert.deepEqual(aiutati(stato), s.eroi.map(e => e.id).filter(id => skill !== 'benedizione' || id !== 'chierica'), skill);
    assert.equal(stato.punti, uno.stato.punti, skill);
    assert.equal(eroe(stato, 'chierica').pv >= eroe(uno.stato, 'chierica').pv, true, skill);
    if (skill === 'cura') assert.ok(stato.eroi.every(e => e.cerone === 2 - Math.min(2, R.toglieCura(s))) && uno.stato.eroi.filter(e => e.cerone === 2).length === 3);
    if (skill === 'benedizione') {
      assert.equal(eroe(stato, 'chierica').pv, eroe(s, 'chierica').pv - R.costoVita(s, 'benedizione'));
      assert.deepEqual(tutti[0].eventi.filter(e => e.tipo === 'anticipo').map(e => e.id), ['lui'], 'avanza solo chi si è scelto');
      assert.equal(stato.nemici.filter(n => n.maledetto).length, 1);
    }
    assert.ok(!prova(skill, su, ['pattoSangue']).some(x => x.eventi.some(e => e.tipo === 'perTutti')), 'senza Malocchio mai');
  }
});
test('Alba nera: Alba maledice tutti', () => {
  const s = scontro('chierica', ['chierica'], ['pattoSangue', 'malocchio', 'albaNera'], { quanti: 3 });
  eroe(s, 'chierica').energia = 999;
  assert.deepEqual(fai(s, q => R.lanciaUlti(q, 'alba')).stato.nemici.map(n => n.maledetto), [3, 3, 3]);
});
test('John: Affondo su un marchiato lo cura e restituisce un punto, e con poca vita colpisce più forte', () => {
  const con = tratti => { const s = scontro('lui', ['chierica'], tratti); s.nemici[0].marchiato = 1; eroe(s, 'lui').pv = 20; return s; };
  const senza = usa(con([]), 'affondo', 'n1').stato, tutti = usa(con(R.trattiDi('lui')), 'affondo', 'n1').stato, lui = eroe(tutti, 'lui');
  assert.equal(lui.pv - eroe(senza, 'lui').pv, Math.round(lui.pvMax * T.seteBattaglia.cura));
  assert.equal(tutti.punti - senza.punti, T.puntoVivo.punti);
  const a = con([]), b = con(R.trattiDi('lui'));
  assert.ok(Math.abs(R.dannoPrevisto(b, 'fendente', b.nemici[0]) - R.dannoPrevisto(a, 'fendente', a.nemici[0]) * (1 + T.spalleMuro.danno)) <= 1);
  eroe(b, 'lui').pv = eroe(b, 'lui').pvMax;
  assert.equal(R.dannoPrevisto(b, 'fendente', b.nemici[0]), R.dannoPrevisto(a, 'fendente', a.nemici[0]));
});
test('Jane: Freccia gelida raddoppia sui marchiati', () => {
  const a = scontro('lei', ['chierica'], []), b = scontro('lei', ['chierica'], R.trattiDi('lei'));
  const gelo = s => R.dannoPrevisto(s, 'frecciaGelida', s.nemici[0]);
  assert.equal(gelo(b), gelo(a));
  a.nemici[0].marchiato = b.nemici[0].marchiato = 1;
  assert.ok(Math.abs(gelo(b) - gelo(a) * T.geloVivo.molt) <= 1);
});
test('Rocco: comincia provocando con un Granito, e Provocazione cura tutti', () => {
  const p = progressi(R.trattiDi('pietra'));
  for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id);
  const inizio = eroe(R.iniziaRun(p, 1, false, 'castello'), 'pietra');
  assert.ok(inizio.provoca && inizio.granito === T.primoPasso.granito);
  const s = scontro('pietra', ['pietra'], R.trattiDi('pietra'));
  for (const e of s.eroi) e.pv = 10;
  for (const e of usa(s, 'provocazione', 'pietra').stato.eroi) assert.equal(e.pv, 10 + Math.round(e.pvMax * T.cuoreTenero.cura), e.id);
});
test('Elio: dopo Esecuzione gli resta del Filo', () => {
  const s = scontro('assassino', ['assassino'], ['manoTesa', 'filoTeso']);
  eroe(s, 'assassino').filo = 3;
  assert.equal(eroe(usa(s, 'colpoDiGrazia', 'n1').stato, 'assassino').filo, T.filoTeso.filo);
});

test('Filo teso: una parata perfetta restituisce un punto, un blocco no, e si somma a Bei riflessi', () => {
  const dopo = (esito, tratti, buff = []) => {
    const s = scontro('assassino', ['assassino'], tratti);
    s.buff = buff;
    let q = usa(s, 'parata', 'lui').stato;
    q.nemici[0].attesa = 0;
    q.punti = 1;
    for (const e of q.eroi) e.attesa = 5000;
    for (let i = 0; i < 50 && q.fase !== 'parata'; i++) R.avanza(q);
    assert.equal(q.fase, 'parata');
    const prima = q.punti;
    R.risolviParata(q, esito);
    return q.punti - prima;
  };
  const due = ['manoTesa', 'filoTeso'];
  assert.deepEqual([dopo('perfetta', due), dopo('blocco', due), dopo('fallita', due), dopo('perfetta', ['manoTesa'])], [T.filoTeso.punti, 0, 0, 0]);
  assert.equal(dopo('perfetta', due, ['puntoParata']), T.filoTeso.punti + DATI.buff.puntoParata.punti);
});

test('salvataggi: i tratti restano, quelli vecchi si aprono, quelli rotti no', () => {
  const p = progressi(['pattoSangue', 'seteBattaglia']), testo = R.scriviSalvataggio(p);
  assert.deepEqual(R.leggiSalvataggio(testo).progressi.tratti, ['pattoSangue', 'seteBattaglia']);
  const v = JSON.parse(testo), vecchio = { ...primaDeiLivelli(DATI, copia(v)), versione: 17 };
  for (const campo of ['tratti', 'lacrime', 'dono']) delete vecchio.progressi[campo];
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.deepEqual([letto.progressi.tratti, letto.progressi.lacrime, letto.progressi.dono], [[], R.nuoviProgressi().lacrime, false]);
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(progressi(['malocchio']))), null, 'un tratto senza quello prima');
});

test('testi: nome e descrizione di ogni tratto, con tutti i numeri, nelle due lingue', () => {
  const nomi = { ...Object.fromEntries(TUTTI.map(id => [id, id])) };
  for (const [lingua, testi] of Object.entries(TESTI)) {
    assert.deepEqual(Object.keys(testi.tratti), Object.keys(T), lingua);
    assert.deepEqual(Object.keys(testi.strega), Object.keys(TESTI.en.strega), lingua);
    for (const id of Object.keys(T)) assert.doesNotMatch(traduci(lingua, `tratti.${id}.testo`, { ...nomi, ...R.valoriTratto(id) }), /undefined|NaN|\{\w+\}/, `${lingua}: ${id}`);
    const { grafica: g } = testi;
    for (const s of ['strega', 'incontro']) assert.equal(g.scene[s].length, ASPETTO.borgo.scene[s].length, `${lingua}: ${s}`);
    for (const { dico } of MAPPE.casaStrega.azioni) assert.ok(g.cose[dico] && g.cartelli[dico], `${lingua}: ${dico}`);
    assert.ok(g.luoghi.casaStrega && g.gente.strega && testi.stati.maledetto && testi.ui.maledice && testi.ui.saraMaledetto);
  }
});
test('la casa c\'è solo dopo il Castello, ci si arriva e se ne esce', () => {
  assert.ok(R.livelloVillaggio(progressi()) > 2, 'è la stessa tappa in cui il villaggio diventa città');
  const vai = (nome, livello, da) => {
    const m = mappaDi(nome, livello), chiuse = caselleChiuse(m), visti = new Set([m.arrivi[da].slice(0, 2).join()]), coda = [m.arrivi[da]];
    for (const g of m.gente) chiuse.add(g.x + ',' + g.y);
    for (const [x, y] of coda) for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!visti.has(X + ',' + Y) && !chiuse.has(X + ',' + Y) && m.terreno[Y]?.[X]) { visti.add(X + ',' + Y); coda.push([X, Y]); }
    return visti;
  };
  for (const livello of [1, 2, 3]) assert.ok(!mappaDi('cimitero', livello).oggetti.some(o => o.tipo === 'casaStrega') && !mappaDi('cimitero', livello).porte.some(q => q.verso === 'casaStrega'));
  const porta = mappaDi('cimitero', 4).porte.find(q => q.verso === 'casaStrega'), dopo = vai('cimitero', 4, 'porta');
  assert.ok(dopo.has(porta.x + ',' + porta.y));
  for (const t of MAPPE.cimitero.oggetti.filter(o => o.capo)) assert.ok(dopo.has(MAPPE.cimitero.arrivi[t.capo].slice(0, 2).join()), t.capo);
  const dentro = vai('casaStrega', 4, 'porta'), uscita = MAPPE.casaStrega.porte[0], g = MAPPE.casaStrega.gente[0];
  assert.ok(dentro.has(uscita.x + ',' + uscita.y) && dentro.has(g.x + ',' + (g.y + 1)) && MAPPE.cimitero.arrivi[uscita.arrivo]);
  for (const nome of Object.keys(MAPPE)) for (const l of tappeDi(nome)) for (const f of ASPETTO.borgo.mappe[disegnoDi(nome, l)]) assert.ok(fs.existsSync(path.join(__dirname, '../grafica', f)), f);
});
test('la luce della maledizione c\'è sia al buio sia di giorno', () => {
  assert.ok(ASPETTO.luci.tinte.incanto && ASPETTO.luci.sole.incanto && fs.existsSync(path.join(__dirname, '../grafica', ASPETTO.effetti.maledizione.foglio)));
});

// --- La prova: Re e Colosso insieme, prima di poter svegliare qualcosa ---
const senzaProva = () => Object.assign(progressi(), { prove: 0 });
function finisci(s, vinta) {
  for (let i = 0; !['uscita', 'sconfitta'].includes(s.fase) && i < 3000; i++) {
    for (const e of s.eroi) if (e.pv > 0) e.pv = vinta ? e.pvMax : 1;
    if (vinta) for (const n of s.nemici) if (n.pv > 0) n.pv = 1;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s);
  }
  return s.fase;
}
test('prima della prova non si sveglia niente, e il regalo della strega arriva lo stesso', () => {
  const p = Object.assign(senzaProva(), { lacrime: { ...R.nuoviProgressi().lacrime } });
  assert.equal(R.donoStrega(p), 2 * DATI.strega.prezzi[0]);
  assert.equal(R.bloccoTratto(p, 'seteBattaglia'), 'prova');
  assert.equal(R.svegliaTratto(p, 'seteBattaglia'), false);
});
test('la prova mette in campo i due boss, scalati sulla squadra, e chi evocano segue chi l\'ha chiamato', () => {
  const p = senzaProva(), s = R.iniziaOmbra(p, 1, R.PROVA), forte = Object.assign(senzaProva(), { livelli: Object.fromEntries(Object.keys(DATI.personaggi).map(id => [id, 20])) }), t = R.iniziaOmbra(forte, 1, R.PROVA);
  assert.deepEqual(s.nemici.map(n => n.tipo), DATI.strega.prova.capi);
  s.nemici.forEach((n, i) => {
    assert.equal(n.pvMax, Math.round(DATI.nemici[n.tipo].vita * s.misura[n.tipo].vita));
    assert.ok(t.nemici[i].pvMax > n.pvMax && t.nemici[i].attacco > n.attacco, n.tipo);
  });
  for (let i = 0; !s.nemici.some(n => n.evocato) && i < 400; i++) {
    for (const u of [...s.eroi, ...s.nemici]) u.pv = u.pvMax;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], s.nemici[0].id); else R.avanza(s);
  }
  const evocato = s.nemici.find(n => n.evocato), di = evocato.tipo === 'automa' ? 'colosso' : 're';
  const { vita: robusto = 1 } = DATI.nemici[di].schema.map(id => DATI.azioniNemici[id]).find(a => a.chi === evocato.tipo);   // quanto è più forte del solito chi viene chiamato
  assert.equal(evocato.pvMax, Math.round(DATI.nemici[evocato.tipo].vita * robusto * s.misura[di].vita));
});
test('vinta apre i tratti e non dà altro, persa non toglie nulla, e una volta basta', () => {
  const p = senzaProva(), prima = copia(p), persa = R.iniziaOmbra(p, 1, R.PROVA);
  assert.equal(finisci(persa, false), 'sconfitta');
  R.incassa(p, persa);
  assert.deepEqual(p, { ...prima, bestiario: p.bestiario });
  const s = R.iniziaOmbra(p, 1, R.PROVA);
  assert.equal(finisci(s, true), 'uscita');
  R.incassa(p, s);
  assert.deepEqual(p, { ...prima, prove: 1, bestiario: p.bestiario });
  for (const capo of DATI.strega.prova.capi) assert.equal(p.bestiario.volte[capo], 1);
  assert.equal(R.bloccoTratto(p, 'seteBattaglia'), null);
  assert.equal(R.iniziaOmbra(p, 1, R.PROVA), null);
  const chiusa = senzaProva();
  chiusa.completate.castello = 0;
  assert.equal(R.iniziaOmbra(chiusa, 1, R.PROVA), null);
});
test('la prova si salva e si riprende a metà; rovinata no, e un salvataggio della versione 18 si apre', () => {
  const p = senzaProva(), s = R.iniziaOmbra(p, 5, R.PROVA);
  for (let i = 0; i < 3 && s.fase === 'avanza'; i++) R.avanza(s);
  const testo = R.scriviSalvataggio(p, {}, s);
  assert.deepEqual(R.leggiSalvataggio(testo).run, copia(s));
  for (const rovina of [r => { r.misura = null; }, r => { delete r.misura.re; }, r => { r.misura.colosso.vita = -1; }]) {
    const v = JSON.parse(testo);
    rovina(v.run);
    assert.equal(R.leggiSalvataggio(JSON.stringify(v))?.run ?? null, null);
  }
  const vecchio = JSON.parse(R.scriviSalvataggio(progressi(['seteBattaglia']), {}, R.iniziaRun(progressi(), 4, false, 'cripta')));
  primaDeiLivelli(DATI, vecchio).versione = 18;
  delete vecchio.progressi.prove; delete vecchio.run.prove;
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto.run);
  assert.deepEqual([letto.progressi.prove, letto.progressi.tratti], [0, ['seteBattaglia']]);
});
// Una torre finta in cui le regioni delle prove esistono già: quelle che mancano sono copie dell'ultima
function conTutte() {
  const D = copia(DATI), id = Object.keys(D.regioni), serve = D.strega.prova.livelli.at(-1).regione;
  for (let i = id.length; i < serve; i++) D.regioni['finta' + i] = { ...copia(D.regioni[id.at(-1)]), dopo: Object.keys(D.regioni).at(-1) };
  return { Q: creaRegole(D), regioni: Object.keys(D.regioni) };
}
test('ogni difficoltà si apre finita la sua regione, e sveglia solo i tratti del suo livello', () => {
  const { livelli } = DATI.strega.prova, { Q, regioni } = conTutte(), p = Q.nuoviProgressi(), [uno, due, tre] = Q.trattiDi('lui');
  assert.equal(livelli.length, DATI.strega.prezzi.length);
  assert.equal(regioni[livelli[0].regione - 1], DATI.strega.dopo, 'la prima si apre insieme alla casa');
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  Object.assign(p, { reclute: [...RECLUTE], lacrime: Object.fromEntries(Object.keys(p.lacrime).map(id => [id, 50])) });
  [uno, due, tre].forEach((id, i) => {
    regioni.slice(0, livelli[i].regione - 1).forEach(r => { p.completate[r] = 1; });
    assert.equal(Q.bloccoTratto(p, id), i ? 'zona' : 'chiusa');
    assert.equal(Q.iniziaOmbra(p, 1, Q.PROVA), null, 'chiusa fino alla sua regione');
    p.completate[regioni[livelli[i].regione - 1]] = 1;
    assert.equal(Q.bloccoTratto(p, id), 'prova');
    const s = Q.iniziaOmbra(p, 1, Q.PROVA);
    assert.equal(Q.numeroProva(p, s), i + 1);
    for (let k = 0; s.fase !== 'uscita' && k < 3000; k++) {
      for (const e of s.eroi) e.pv = e.pvMax;
      for (const n of s.nemici) if (n.pv > 0) n.pv = 1;
      if (s.fase === 'azione') Q.esegui(s, DATI.personaggi[s.attore].skill[0], Q.vivi(s.nemici)[0].id); else Q.avanza(s);
    }
    assert.equal(Q.numeroProva(p, s), i + 1, 'anche appena vinta');
    Q.incassa(p, s); Q.incassa(p, s);
    assert.equal(p.prove, i + 1);
    assert.ok(Q.svegliaTratto(p, id), id);
  });
  assert.equal(Q.iniziaOmbra(p, 1, Q.PROVA), null, 'finite le prove non ce ne sono altre');
});
test('con la torre di oggi si sveglia solo il primo tratto, e chi ne aveva altri riprende le lacrime', () => {
  const [uno, due, tre] = R.trattiDi('lui'), { prezzi } = DATI.strega, oggi = Object.assign(progressi([uno]), { prove: 1 });
  assert.equal(R.bloccoTratto(oggi, due), 'zona');
  const v = JSON.parse(R.scriviSalvataggio(progressi([uno, due, tre, 'pattoSangue']), {}, R.iniziaRun(progressi([uno, due, tre]), 4, false, 'cripta')));
  primaDeiLivelli(DATI, v).versione = 21;
  for (const x of [v.progressi, v.run]) { delete x.prove; x.provaVinta = true; }
  const { progressi: p, run } = R.leggiSalvataggio(JSON.stringify(v));
  assert.deepEqual([p.prove, p.tratti, p.lacrime.regina, p.lacrime.re], [1, [uno, 'pattoSangue'], 50 + prezzi[1] + prezzi[2], 50]);
  assert.deepEqual([run.prove, run.tratti], [1, [uno]]);
});
test('la prova ha tutti i suoi testi nelle due lingue, e posti per due boss', () => {
  for (const [lingua, testi] of Object.entries(TESTI)) {
    assert.deepEqual(Object.keys(testi.strega.prova), Object.keys(TESTI.en.strega.prova), lingua);
    for (const k of ['breve', 'ombra', 'regola', 'senzaBuff', 'uscita', 'uscitaTesto', 'sconfitta', 'sconfittaTesto', 'ritorna', 'riprendiTesto', 'abbandonaTesto', 'inCorso', 'inPalio', 'sfida', 'livello', 'zona', 'prossima']) assert.ok(testi.strega.prova[k], `${lingua}: ${k}`);
    DATI.strega.prova.livelli.forEach((_, i) => assert.ok(testi.strega.prova.quali[i + 1], `${lingua}: tratto ${i + 1}`));
    assert.equal(testi.grafica.scene.promossi.length, ASPETTO.borgo.scene.promossi.length);
  }
  for (const { minimo, disponi } of Object.values(ASPETTO.formati)) assert.equal(disponi(...minimo).posti.coppia.length, DATI.strega.prova.capi.length);
});

test('ogni ombra dice a chi serve, e il riepilogo della strega le conta tutte', () => {
  const p = progressi();
  assert.deepEqual(R.tombe.filter(id => R.lacrimePer(p, id).length).sort(), Object.keys(p.lacrime).sort());
  assert.deepEqual(R.tombe.flatMap(id => R.lacrimePer(p, id)).sort(), [...TUTTI].sort(), 'ognuno sta sotto a una sola ombra');
  assert.deepEqual(R.lacrimePer(p, 'guardiano'), []);
  p.reclute = p.reclute.filter(id => id !== 'assassino');
  assert.deepEqual(R.lacrimePer(p, 'astronoma'), [], 'chi non è ancora arrivato non si svela');
  for (const [lingua, testi] of Object.entries(TESTI)) for (const k of ['per', 'nessuna', 'riepilogo']) assert.ok(testi.strega[k], `${lingua}: ${k}`);
  assert.ok(ASPETTO.icone.nomi.includes('lacrima'));
});
