// Prove del Castello di vetro: node --test prove/castello.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli } = require('./gear-vecchio');
const R = creaRegole(DATI), G = DATI.generali, C = G.corazza;
const critici = sempre => { G.critProbabilita = sempre ? 1 : 0; };   // niente caso: o tutti critici o nessuno
critici(false);

function progressi({ nodi = [], gear = {} } = {}) {
  const p = R.nuoviProgressi();
  for (const [capo, regione, pezzo, chi] of [['re', 'cripta', 'zannaRe', 'chierica'], ['colosso', 'fucina', 'piastra', 'pietra']]) {
    p.vinti[capo] = p.gear[pezzo] = p.completate[regione] = 1;
    assert.ok(R.accogli(p, chi));
  }
  p.vinti.campionessa = p.completate.arena = 1;
  p.nodi = nodi;
  Object.assign(p.gear, gear);
  return p;
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Nel Castello, con un solo nemico di questo tipo e questo vetro
function scontro(tipo = 'lanciere', { lastre = 2, buff = [], potenziati = [], nodi = [] } = {}) {
  const s = R.nuovaRun(1, progressi({ nodi }), false, 'castello'), [n] = s.nemici, [lui, lei, chierica, pietra] = s.eroi;
  Object.assign(s, { buff, potenziati, punti: 3, nemici: [n] });
  Object.assign(n, { tipo, pv: 50000, pvMax: 50000, attacco: 20, attesa: 1, turni: 0, mira: 'chierica', lastre, esposto: 0 });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0 });
  return { s, n, lui, lei, chierica, pietra };
}
const agisci = (s, chi, skill, bersaglio) => { tocca(s, chi); const ev = R.esegui(s, skill, bersaglio ?? s.nemici[0].id); assert.ok(ev, skill); return ev; };
const nemico = (s, n, turni = n.turni) => { Object.assign(n, { attesa: 0, turni }); s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const colpo = (opzioni, critico, prepara = () => {}) => {   // il danno di un Fendente
  const x = scontro('lanciere', opzioni), { pv } = x.n;
  prepara(x); critici(critico); x.ev = agisci(x.s, 'lui', 'fendente'); critici(false);
  return Object.assign(x, { danno: pv - x.n.pv });
};
function vinci(s) {
  for (let i = 0; s.fase === 'avanza' || s.fase === 'azione'; i++) {
    assert.ok(i < 2000);
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, lastre: 0 });
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s);
  }
}
function finisci(s) {
  while (s.fase !== 'vittoria') { vinci(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); }
}

test('il Castello si apre finendo l\'Arena e dà ogni volta un pezzo unico suo, uno per personaggio', () => {
  const p = progressi();
  p.completate.arena = 0;
  assert.equal(R.iniziaRun(p, 1, false, 'castello'), null);
  p.completate.arena = 1;
  for (const atteso of [1, 2, 3, 4, 5, 6, 6]) {
    const s = R.iniziaRun(p, atteso, false, 'castello');
    finisci(s); R.incassa(p, s);
    assert.equal(R.uniciDi('castello').filter(id => p.gear[id]).length, atteso);
  }
  assert.deepEqual(R.uniciDi('castello').map(id => DATI.gear[id].per).sort(), ['chierica', 'fuochista', 'gladiatrice', 'lei', 'lui', 'pietra']);
  assert.ok(p.vinti.mastro && p.vinti.regina && p.completate.castello === 7);
  assert.equal(R.portaGear('arena'), false, 'niente armi nuove in negozio: lì cresce la forgia');
  assert.equal(R.portaGear('fucina'), true);
});

test('vetro: i colpi normali fanno metà danno e non lo rompono, i critici passano interi e ne rompono uno', () => {
  const nudo = colpo({ lastre: 0 }, false), coperto = colpo({ lastre: 2 }, false);
  assert.ok(Math.abs(coperto.danno - nudo.danno * C.subiti) <= 1);
  assert.equal(coperto.n.lastre, 2);
  const nudoCritico = colpo({ lastre: 0 }, true), critico = colpo({ lastre: 2 }, true);
  assert.equal(critico.danno, nudoCritico.danno);
  assert.deepEqual([critico.n.lastre, critico.n.esposto], [1, 0]);
  assert.ok(critico.ev.some(e => e.tipo === 'vetroRotto' && e.rotte === 1));
});

test('esposto: rotto l\'ultimo vetro subisce di più, fino al suo turno', () => {
  const nudo = colpo({ lastre: 0 }, false), { s, n } = colpo({ lastre: 1 }, true);
  assert.deepEqual([n.lastre, n.esposto], [0, 1]);
  const { pv } = n;
  agisci(s, 'lui', 'fendente');
  assert.ok(Math.abs(pv - n.pv - nudo.danno * C.esposto) <= 1);
  nemico(s, n);
  assert.equal(n.esposto, 0);
});

test('le previsioni dei danni contano il vetro', () => {
  const { s, n } = scontro(), { pv } = n;
  tocca(s, 'lui');
  const previsto = R.dannoPrevisto(s, 'fendente', n);
  agisci(s, 'lui', 'fendente');
  assert.equal(pv - n.pv, previsto);
});

test('Vetraia: salda un vetro a tutti, e attacca se non manca niente', () => {
  const { s, n } = scontro('vetraia', { lastre: 0 });
  n.esposto = 1;
  s.nemici.push({ ...n, id: 'altro', tipo: 'lanciere', lastre: 1, esposto: 0, attesa: 80 });
  const i = R.intenzione(s, n);
  assert.deepEqual([i.tipo, i.lastre, i.tutti], ['salda', 1, true]);
  assert.ok(nemico(s, n).some(e => e.tipo === 'vetroSaldato'));
  assert.deepEqual(s.nemici.map(x => [x.lastre, x.esposto]), [[1, 0], [2, 0]]);
  n.turni = 0;
  assert.equal(R.intenzione(s, n).azione, 'attacco');
});

test('Mastro Vetraio: si rimette fino a due vetri, mai più di quanti ne aveva', () => {
  const { s, n } = scontro('mastro', { lastre: 1 }), turno = DATI.nemici.mastro.schema.indexOf('rifonde');
  nemico(s, n, turno); assert.equal(n.lastre, 3);
  nemico(s, n, turno); assert.equal(n.lastre, 4);
  n.turni = turno; assert.equal(R.intenzione(s, n).azione, 'mazzata');
});

test('Regina: a metà vita torna intera con più vetro, e il critico che ce la porta non lo rompe', () => {
  const { s, n } = scontro('regina', { lastre: 1 }), { fase2 } = DATI.nemici.regina;
  n.pv = n.pvMax * fase2.soglia + 1;
  critici(true); agisci(s, 'lui', 'fendente'); critici(false);
  assert.deepEqual([n.faseDue, n.lastre, n.esposto], [true, fase2.lastre, 0]);
  assert.equal(R.lastreMassime(n), fase2.lastre);
});

test('Regina: la Pioggia di vetro è più forte per ogni vetro che le manca, come dice la previsione', () => {
  const con = lastre => {
    const { s, n } = scontro('regina', { lastre });
    Object.assign(n, { attacco: 100, turni: DATI.nemici.regina.schema.indexOf('pioggiaVetro') });
    const i = R.intenzione(s, n), prima = s.eroi.map(e => e.pv + e.scudo);
    assert.ok(i.rotte && i.tutti);
    nemico(s, n);
    return { previsto: i.danno, fatto: Math.max(...s.eroi.map((e, k) => prima[k] - e.pv - e.scudo)) };
  };
  const intera = con(R.lastreMassime({ tipo: 'regina' })), rotta = con(0);
  assert.ok(rotta.fatto > intera.fatto * 1.5);
  assert.ok(rotta.previsto > intera.previsto * 1.5);
});

test('buff del vetro: Crepa, Punto debole, Luce riflessa e Pioggia di schegge', () => {
  const nudo = colpo({ lastre: 0 }, false);
  assert.ok(Math.abs(colpo({ buff: ['crepa'] }, false).danno - nudo.danno * DATI.buff.crepa.subiti) <= 1);
  assert.equal(colpo({ buff: ['crepa'], potenziati: ['crepa'] }, false).danno, nudo.danno);

  const debole = colpo({ lastre: 1, buff: ['puntoDebole'] }, true);
  assert.equal(debole.n.esposto, DATI.buff.puntoDebole.turni);
  nemico(debole.s, debole.n);
  assert.equal(debole.n.esposto, DATI.buff.puntoDebole.turni - 1);

  const energia = buff => { const { s } = colpo({ buff }, true); return s.eroi.map(e => e.energia ?? 0).reduce((a, b) => a + b, s.energia ?? 0); };
  assert.ok(energia(['luceRiflessa']) > energia([]));

  const { s, n } = scontro('lanciere', { buff: ['pioggiaSchegge'] });
  s.nemici.push({ ...n, id: 'altro', lastre: 0 });
  critici(true); agisci(s, 'lui', 'fendente', n.id); critici(false);
  assert.equal(s.nemici[1].pvMax - s.nemici[1].pv, R.valoriBuff(s, 'pioggiaSchegge').danno);
});

test('Vetro soffiato: ogni vetro rotto dà uno scudo al più ferito', () => {
  const { lei } = colpo({ buff: ['vetroSoffiato'] }, true, x => { x.lei.pv = 1; });
  assert.ok(lei.scudo > 0);
});

test('Vetro soffiato: se il colpo che torna indietro rompe il vetro quando è già caduto l\'ultimo di noi, la run finisce e basta', () => {
  const { s, n, pietra } = scontro('lanciere', { lastre: 1, buff: ['vetroSoffiato'], nodi: ['granitoRompe'] });
  for (const e of s.eroi) if (e !== pietra) e.pv = 0;
  Object.assign(pietra, { granito: 1, scudo: 0 });
  Object.assign(n, { attacco: 1, mira: 'pietra' });
  s.nemici.push({ ...n, id: 'damigella', tipo: 'damigella', attacco: 1e5, attesa: 90 });   // lo segue, e lo finisce prima che il colpo torni indietro
  nemico(s, n, 0);
  assert.equal(n.lastre, 0, 'il vetro si è rotto');
  assert.equal(s.fase, 'sconfitta');
});

test('Cattedrale: Fuoco incrociato rompe tutto il vetro prima di colpire', () => {
  const lancia = buff => {
    const { s, n } = scontro('lanciere', { buff }), { pv } = n;
    Object.assign(n, { marchiato: 1 }); s.energia = 1000; for (const e of s.eroi) if ('energia' in e) e.energia = 1000;
    tocca(s, 'lui');
    assert.ok(R.lanciaUlti(s, Object.keys(DATI.ulti).find(id => !DATI.ulti[id].di), n.id));
    return { danno: pv - n.pv, n };
  };
  const senza = lancia([]), con = lancia(['cattedrale']);
  assert.equal(senza.n.lastre, 2);
  assert.deepEqual([con.n.lastre, con.n.esposto], [0, 1]);
  assert.ok(Math.abs(con.danno - senza.danno / C.subiti * C.esposto) <= 3);
});

test('schegge: chi colpisce il vetro con una mossa che costa punti si fa male, con l\'attacco base no', () => {
  const quota = e => Math.round(e.pvMax * C.rimbalzo);
  for (const [chi, skill, lastre, critico, torna] of [
    ['lui', 'fendente', 2, false, false], ['lui', 'affondo', 2, false, true], ['lui', 'affondo', 0, false, false], ['lui', 'affondo', 1, true, true],
    ['lui', 'spazzata', 2, false, true], ['lei', 'freccia', 2, false, false], ['lei', 'marchio', 2, false, true], ['chierica', 'cura', 2, false, false],
  ]) {
    const x = scontro('lanciere', { lastre }), e = x[chi];
    if (skill === 'cura') x.lui.pv = 1;
    tocca(x.s, chi);
    const bersaglio = skill === 'cura' ? 'lui' : x.n.id, previsto = R.rimbalzo(x.s, skill, [skill === 'cura' ? x.lui : x.n]);
    critici(critico); const { pv } = e, ev = agisci(x.s, chi, skill, bersaglio); critici(false);
    assert.deepEqual(previsto, torna ? [{ id: chi, danno: quota(e) }] : [], `${skill} su ${lastre}`);
    assert.equal(pv - e.pv, torna ? quota(e) : 0, `${skill} su ${lastre}`);
    assert.equal(ev.some(x => x.tipo === 'rimbalzo'), torna);
  }
});

test('schegge: le ulti feriscono chi le lancia, tranne con la Cattedrale, e non uccidono mai', () => {
  const lancia = (id, buff = [], prepara = () => {}) => {
    const x = scontro('lanciere', { buff });
    x.s.energia = 1000; for (const e of x.s.eroi) if ('energia' in e) e.energia = 1000;
    x.n.marchiato = 1; prepara(x); tocca(x.s, 'lui');
    const prima = x.s.eroi.map(e => e.pv);
    assert.ok(R.lanciaUlti(x.s, id, x.n.id), id);
    return { ...x, feriti: x.s.eroi.filter((e, i) => e.pv < prima[i]).map(e => e.id) };
  };
  assert.deepEqual(lancia('fuocoIncrociato').feriti, ['lui', 'lei']);
  assert.deepEqual(lancia('fuocoIncrociato', ['cattedrale']).feriti, []);
  assert.deepEqual(lancia('frana').feriti, ['pietra']);
  assert.deepEqual(lancia('alba').feriti, []);
  assert.equal(lancia('fuocoIncrociato', [], x => { x.lui.pv = 3; }).lui.pv, 1);
  assert.equal(lancia('fuocoIncrociato', [], x => { x.lui.pv = 1; }).lui.pv, 1);
});

test('Auto: sul vetro usa gli attacchi base, e i colpi forti quando il nemico è esposto', () => {
  const sceglie = (chi, cambi) => { const x = scontro('lanciere'); Object.assign(x.n, cambi); tocca(x.s, chi); return R.sceltaAutomatica(x.s).skill; };
  assert.equal(sceglie('lui', { marchiato: 1 }), 'fendente');
  assert.equal(sceglie('lui', { marchiato: 1, lastre: 0, esposto: 1 }), 'affondo');
  assert.equal(sceglie('lei', {}), 'freccia');
  assert.equal(sceglie('lei', { lastre: 0, esposto: 1 }), 'marchio');
});

test('pezzi unici: il critico si somma a quello della forgia', () => {
  const p = progressi({ gear: { lamaVetro: 1, arcoCristallo: 1 } });
  p.tempra.lei = 1;
  assert.ok(R.equipaggia(p, 'lamaVetro') && R.equipaggia(p, 'arcoCristallo'));
  const [lui, lei] = R.iniziaRun(p, 3, false, 'castello').eroi, tempra = DATI.forgia.livelli[0];
  assert.equal(lui.critDanno, DATI.gear.lamaVetro.livelli[0].critDanno / 100);
  assert.ok(Math.abs(lei.critico - tempra.critico - DATI.gear.arcoCristallo.livelli[0].critico / 100) < 1e-9);
});

test('salvataggio della versione 9: la run in corso riprende e i nemici non hanno vetro', () => {
  const p = progressi(), vecchio = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 9, false, 'arena')));
  primaDeiLivelli(DATI, vecchio).versione = 9;
  for (const x of [vecchio.progressi, vecchio.run]) { delete x.vinti.mastro; delete x.vinti.regina; delete x.completate.castello; }
  for (const id of R.uniciDi('castello')) delete vecchio.progressi.gear[id];
  for (const n of vecchio.run.nemici) { delete n.lastre; delete n.esposto; }
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto.convertito && letto.run);
  assert.ok(letto.run.nemici.every(n => n.lastre === 0 && n.esposto === 0));
  assert.equal(letto.progressi.completate.castello, 0);
});

test('nemici, azioni, buff, pezzi unici e regione hanno i testi in tutte e due le lingue', () => {
  const { castello } = DATI.regioni, tipi = new Set(castello.piani.flatMap(x => (x.gruppi || []).flatMap(g => g.nemici)));
  assert.equal(tipi.size, 9);
  for (const lingua of ['en', 'it']) {
    const T = TESTI[lingua];
    for (const id of tipi) {
      assert.ok(T.nemici[id].nome && T.nemici[id].breve, id);
      for (const a of [...DATI.nemici[id].schema, ...(DATI.nemici[id].fase2?.schema || [])]) assert.ok(T.azioniNemici[a], a);
    }
    for (const id of Object.keys(DATI.buff).filter(id => DATI.buff[id].regione === 'castello')) assert.ok(T.buff[id].testo, id);
    for (const id of R.uniciDi('castello')) assert.ok(T.gear[id], id);
    assert.ok(T.regioni.castello.testo && T.stati.vetro && T.stati.esposto && T.effettiGear.critico && T.effettiGear.critDanno);
  }
});
