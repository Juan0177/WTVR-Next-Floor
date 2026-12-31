// Prove della Sacerdotessa e del party a tre: node --test prove/chierica.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli, tappa } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const { luce, cura, benedizione } = DATI.skill, GRAZIA = DATI.passive.grazia.massimo, SPINE = DATI.buff.scudoSpine;

// soloGear: senza substat, che si provano in prove/substat.js
function progressi({ nodi = [], gear = {}, sola = false, soloGear = false } = {}) {
  const p = R.nuoviProgressi();
  if (!sola) { p.vinti.re = p.gear.zannaRe = 1; assert.ok(R.accogli(p, 'chierica')); }
  p.nodi = nodi;
  Object.assign(p.gear, gear);
  if (soloGear) p.substat = null;
  return p;
}
// Piano 1 con nemici robusti e fermi, tocca a "chi"
function scontro(opzioni = {}, chi = 'chierica', buff = [], potenziati = []) {
  const s = R.nuovaRun(1, progressi(opzioni));
  Object.assign(s, { buff, potenziati, punti: 3, intesa: 0 });
  for (const n of s.nemici) Object.assign(n, { pv: 5000, pvMax: 5000, attesa: 5000 });
  tocca(s, chi);
  const [lui, lei, chierica] = s.eroi;
  return { s, lui, lei, chierica, n: s.nemici[0] };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Fa colpire "chi" da un solo nemico, con questo attacco
function colpisci(s, n, chi, attacco) {
  s.nemici = [n];
  Object.assign(n, { tipo: 'scheletro', attacco, mira: chi, attesa: 1, turni: 0 });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  const prevista = R.intenzione(s, n);
  return { prevista, eventi: R.avanza(s) };
}

test('arrivo: solo dopo la prima vittoria contro il Re, una volta sola; chi ha già vinto la riceve', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual(R.squadra(p), ['lui', 'lei']);
  assert.equal(R.reclutaInArrivo(p), null);
  assert.equal(R.accogli(p, 'chierica'), false);
  assert.equal(R.nuovaRun(1, p).eroi.length, 2);
  p.vinti.re = p.gear.zannaRe = 1;
  assert.equal(R.reclutaInArrivo(p), 'chierica');
  assert.ok(R.accogli(p, 'chierica'));
  assert.equal(R.reclutaInArrivo(p), null);
  assert.deepEqual(R.nuovaRun(1, p).eroi.map(e => e.id), ['lui', 'lei', 'chierica']);
  const { scena } = DATI.personaggi.chierica;
  for (const l of Object.keys(TESTI)) assert.equal(TESTI[l].scene.chierica.length, scena.length);
});

test('arrivo: non basta far cadere il Re, bisogna vincere lo scontro', () => {
  for (const vinto of [false, true]) {
    const p = R.nuoviProgressi(), s = R.iniziaRun(p, 1);
    Object.assign(s, { piano: 10, gruppo: 0, fase: 'azione', attore: 'lui' });
    const re = s.nemici[0], evocato = { ...re, id: 'x2' };
    s.nemici = [re, evocato];
    Object.assign(re, { tipo: 're', pv: 1 });
    Object.assign(evocato, { tipo: 'scheletro', evocato: true, pv: vinto ? 1 : 5000, attacco: 9999, attesa: 1 });
    const controlla = atteso => {
      R.incassa(p, s);
      assert.equal(R.reclutaInArrivo(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).progressi), atteso);
    };
    R.esegui(s, 'fendente', re.id);
    assert.equal(p.vinti.re + s.vinti.re, 1);
    controlla(null);
    if (vinto) { tocca(s, 'lei'); R.esegui(s, 'freccia', evocato.id); }
    else for (let i = 0; i < 50 && s.fase !== 'sconfitta'; i++) {
      Object.assign(evocato, { attesa: 0, pv: 5000 });
      if (s.fase === 'azione') { R.esegui(s, DATI.personaggi[s.attore].skill[0], evocato.id); } else R.avanza(s);
    }
    assert.equal(s.fase, vinto ? 'vittoria' : 'sconfitta');
    controlla(vinto ? 'chierica' : null);
  }
});

test('un secondo healer si può aggiungere nei DATI e scegliere al posto della Sacerdotessa', () => {
  const D = JSON.parse(JSON.stringify(DATI));
  D.personaggi.finto = { ...D.personaggi.chierica };
  const R2 = creaRegole(D), p = R2.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = 1;
  while (R2.reclutaInArrivo(p)) assert.ok(R2.accogli(p, R2.reclutaInArrivo(p)));
  assert.equal(p.healer, 'chierica');
  assert.ok(R2.scegliRecluta(p, 'finto'));
  assert.deepEqual(R2.squadra(p), ['lui', 'lei', 'finto']);
  assert.equal(R2.scegliRecluta(p, 'lui'), false);
});

test('le regole funzionano anche con DATI senza la Sacerdotessa', () => {
  const D = JSON.parse(JSON.stringify(DATI));
  delete D.personaggi.chierica;
  const R2 = creaRegole(D), s = R2.nuovaRun(3);
  for (let i = 0; i < 40 && (s.fase === 'avanza' || s.fase === 'azione'); i++) {
    for (const n of R2.vivi(s.nemici)) assert.ok(R2.intenzione(s, n));
    if (s.fase === 'avanza') R2.avanza(s);
    else { const m = R2.sceltaAutomatica(s); assert.ok(R2.esegui(s, m.skill, m.bersaglio)); }
  }
  assert.ok(R2.leggiSalvataggio(R2.scriviSalvataggio(R2.nuoviProgressi())));
});

test('Luce: danno, +1 punto, cura il più ferito in proporzione; niente energia né Intesa', () => {
  const { s, lui, lei, chierica, n } = scontro();
  lui.pv = 60; lei.pv = 30; n.sbilanciato = n.marchiato = 1; s.intesa = 5;
  R.esegui(s, 'luce', n.id);
  assert.equal(5000 - n.pv, Math.round(chierica.attacco * luce.molt));
  assert.deepEqual([s.punti, lui.pv, lei.pv, s.energia, s.intesa, n.sbilanciato, n.marchiato], [4, 60, 30 + luce.cura, 0, 5, 1, 1]);
});

test('Cura: molto, di più sotto il 30%, solo su chi è in piedi, anche su di sé', () => {
  const { s, lui, lei, chierica } = scontro();
  lui.pv = 40; R.esegui(s, 'cura', 'lui');
  assert.deepEqual([lui.pv, s.punti], [40 + cura.cura, 2]);
  tocca(s, 'chierica'); lei.pv = 23; R.esegui(s, 'cura', 'lei');
  assert.equal(lei.pv, 23 + cura.curaGrave);
  tocca(s, 'chierica'); lui.pv = 36; R.esegui(s, 'cura', 'lui');
  assert.equal(lui.pv, 36 + cura.cura, 'al 30% esatto non è sotto');
  tocca(s, 'chierica'); s.punti = 1; lei.pv = 0; chierica.pv = 30;
  assert.equal(R.esegui(s, 'cura', 'lei'), null);
  assert.ok(R.esegui(s, 'cura', 'chierica'));
  tocca(s, 'chierica');
  assert.equal(R.blocco(s, 'cura'), 'punti');
});

test('Benedizione: più danni alla mossa dopo, poi finisce; le risposte automatiche non la consumano', () => {
  const { s, lui, lei, n } = scontro();
  assert.deepEqual(R.bersagliValidi(s, 'benedizione').map(e => e.id), ['lui', 'lei']);
  R.esegui(s, 'benedizione', 'lui');
  tocca(s, 'chierica'); s.punti = 4;
  assert.equal(R.esegui(s, 'benedizione', 'lui'), null, 'non si accumula');
  R.esegui(s, 'benedizione', 'lei');
  tocca(s, 'chierica');
  assert.equal(R.blocco(s, 'benedizione'), 'alleato');
  colpisci(s, n, 'lui', 5);
  assert.equal(lei.benedetto, 1, 'Copertura non la consuma');
  for (const atteso of [1 + benedizione.benedice, 1]) {
    tocca(s, 'lui'); s.intesa = 0;
    const prima = n.pv, previsto = R.dannoPrevisto(s, 'fendente', n);
    R.esegui(s, 'fendente', n.id);
    assert.equal(prima - n.pv, Math.round(lui.attacco * atteso));
    assert.equal(prima - n.pv, previsto);
  }
});

test('Benedizione sulla ulti: si somma per ogni benedetto, e la descrizione lo mostra', () => {
  const danno = benedetti => {
    const { s, n, lui, lei } = scontro();
    s.energia = DATI.ulti.fuocoIncrociato.energia; n.marchiato = 1;
    for (const id of benedetti) { tocca(s, 'chierica'); s.punti = 3; R.esegui(s, 'benedizione', id); }
    const mostrato = R.valoriUlti(s, 'fuocoIncrociato').danno;
    assert.ok(R.lanciaUlti(s, 'fuocoIncrociato', n.id));
    assert.equal(5000 - n.pv, mostrato);
    assert.equal(lui.benedetto + lei.benedetto, 0);
    return mostrato;
  };
  const base = danno([]);
  assert.equal(base, Math.round((20 + 16) * DATI.ulti.fuocoIncrociato.molt), 'solo gli attacchi di John e Jane');
  assert.equal(danno(['lui']), Math.round((20 + 16) * DATI.ulti.fuocoIncrociato.molt * (1 + benedizione.benedice)));
  assert.equal(danno(['lui', 'lei']), Math.round((20 + 16) * DATI.ulti.fuocoIncrociato.molt * (1 + 2 * benedizione.benedice)));
});

test('ulti: serve John e Jane in piedi, non la Sacerdotessa', () => {
  const { s, lei, chierica, n } = scontro({}, 'lui');
  s.energia = DATI.ulti.fuocoIncrociato.energia; n.marchiato = 1; chierica.pv = 0;
  assert.equal(R.bloccoUlti(s, 'fuocoIncrociato'), null);
  chierica.pv = 10; lei.pv = 0;
  assert.equal(R.bloccoUlti(s, 'fuocoIncrociato'), 'aTerra');
});

test('Grazia: la cura in eccesso diventa scudo fino al massimo, lo scudo assorbe e finisce con lo scontro', () => {
  const { s, lui, lei, n } = scontro();
  lui.pv = lui.pvMax - 10;
  const [previsto] = R.previstoAlleati(s, 'cura');
  R.esegui(s, 'cura', 'lui');
  assert.deepEqual([lui.pv, lui.scudo], [lui.pvMax, cura.cura - 10]);
  assert.deepEqual(previsto, { id: 'lui', cura: 10, scudo: cura.cura - 10 });
  tocca(s, 'chierica'); R.esegui(s, 'cura', 'lui');
  assert.equal(lui.scudo, GRAZIA);
  const { prevista } = colpisci(s, n, 'lui', GRAZIA + 5);
  assert.deepEqual([prevista.danno, prevista.assorbito, lui.pvMax - lui.pv, lui.scudo], [5, GRAZIA, 5, 0]);
  lei.scudo = 5; tocca(s, 'lui'); n.pv = 1;
  R.esegui(s, 'fendente', n.id);
  assert.deepEqual([s.fase, lei.scudo], ['buff', 0]);
});

test('Guardia protegge solo Jane; Copertura risponde solo per John', () => {
  for (const [mira, bersaglio, risposte] of [['lei', 'lui', 1], ['chierica', 'chierica', 0], ['lui', 'lui', 1]]) {
    const { s, n } = scontro(), { prevista, eventi } = colpisci(s, n, mira, 5);
    assert.equal(prevista.bersaglio, bersaglio);
    assert.deepEqual(eventi.find(e => e.tipo === 'azioneNemico').bersagli, [bersaglio]);
    assert.equal(eventi.filter(e => e.risposta === 'copertura').length, risposte);
    assert.equal(s.energia, bersaglio === 'chierica' ? 0 : 5);
  }
});

test('si perde solo quando cadono tutti e tre', () => {
  const { s, lui, lei, chierica, n } = scontro();
  lui.pv = lei.pv = 0; chierica.pv = 30;
  colpisci(s, n, 'lui', 10);
  assert.deepEqual([s.fase, chierica.pv], ['avanza', 20]);
  colpisci(s, n, 'lei', 50);
  assert.equal(s.fase, 'sconfitta');
});

test('punti massimi: 3 in due, 4 in tre; Riserva +1, potenziata +2', () => {
  for (const [sola, base] of [[true, 3], [false, 4]]) {
    const s = R.nuovaRun(1, progressi({ sola }));
    assert.equal(R.puntiMassimi(s), base);
    s.buff = ['piuPunti']; assert.equal(R.puntiMassimi(s), base + 1);
    s.potenziati = ['piuPunti']; assert.equal(R.puntiMassimi(s), base + 2);
  }
});

test('gear della Sacerdotessa: ogni livello cambia i numeri e una mossa', () => {
  for (const [id, campo] of [['bastone', 'curaLuce'], ['veste', 'scudoMassimo']]) DATI.gear[id].livelli.forEach((l, i) => {
    const { s, lui, chierica, n } = scontro({ gear: { [id]: i + 1 }, soloGear: true }), base = DATI.personaggi.chierica;
    const vita = base.vita + (l.vita || 0);
    assert.deepEqual([chierica.pvMax, chierica.attacco], [vita, Math.round(vita * (base.attacco / base.vita + (l.resaVita || 0) / 100))]);
    assert.ok(id === 'bastone' ? l.resaVita > 0 : l.vita > 0);
    assert.ok(l[campo] > 0);
    assert.equal(R.valoriSkill(s, 'chierica', 'luce').cura, luce.cura + (l.curaLuce || 0));
    assert.equal(R.valoriPassiva(s, 'chierica', 'grazia').massimo, GRAZIA + (l.scudoMassimo || 0));
    lui.pv = 50; R.esegui(s, 'luce', n.id);
    assert.equal(lui.pv, 50 + luce.cura + (l.curaLuce || 0));
    lui.pv = lui.pvMax;
    for (let k = 0; k < 12; k++) { tocca(s, 'chierica'); s.punti = 3; R.esegui(s, 'cura', 'lui'); }
    assert.equal(lui.scudo, GRAZIA + (l.scudoMassimo || 0));
  });
});

test('nodi della Sacerdotessa: Pronto soccorso, Luce diffusa, Fede salda', () => {
  for (const [nodi, atteso] of [[[], 2], [['curaPunto'], 3]]) {
    const { s, lui } = scontro({ nodi });
    lui.pv = 10; R.esegui(s, 'cura', 'lui');
    assert.equal(s.punti, atteso);
    tocca(s, 'chierica'); lui.pv = 60; R.esegui(s, 'cura', 'lui');
    assert.equal(s.punti, atteso - 1, 'sopra il 30% nessun punto');
  }
  for (const [nodi, attesi] of [[[], [50, 23, 75]], [['curaPunto', 'luceDoppia'], [53, 23, 75]]]) {
    const { s, lui, lei, chierica, n } = scontro({ nodi });
    lui.pv = 50; lei.pv = 20; R.esegui(s, 'luce', n.id);
    assert.deepEqual([lui.pv, lei.pv, chierica.pv], attesi);
  }
  for (const [nodi, mosse] of [[[], 1], [['curaPunto', 'luceDoppia', 'benedizioneDoppia'], 2]]) {
    const { s, n, lui } = scontro({ nodi });
    R.esegui(s, 'benedizione', 'lui');
    let forti = 0;
    for (let i = 0; i < 3; i++) { tocca(s, 'lui'); const prima = n.pv; R.esegui(s, 'fendente', n.id); if (prima - n.pv === Math.round(lui.attacco * (1 + benedizione.benedice))) forti++; }
    assert.equal(forti, mosse);
  }
});

test('buff della Sacerdotessa: escono solo con lei nel party', () => {
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].per === 'chierica' && !DATI.buff[id].regione);
  assert.equal(suoi.length, 3);
  for (const sola of [true, false]) {
    const usciti = new Set();
    for (let seme = 0; seme < 300; seme++) {
      const s = R.nuovaRun(seme, progressi({ sola }));
      for (const n of s.nemici) n.pv = 1;
      while (s.fase !== 'buff') { if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s); }
      s.offerta.forEach(id => usciti.add(id));
    }
    assert.equal(suoi.filter(id => usciti.has(id)).length, sola ? 0 : 3);
  }
});

test('buff Luce riflessa, Incrollabili e Preghiera esaudita, anche potenziati', () => {
  for (const potenziato of [false, true]) {
    const v = id => ({ ...DATI.buff[id], ...(potenziato && DATI.buff[id].potenziato) }), con = (id, chi) => scontro({}, chi, [id], potenziato ? [id] : []);
    for (const scudo of [0, 3]) {
      const { s, chierica, n } = con('scudoSpine');
      chierica.scudo = scudo;
      colpisci(s, n, 'chierica', 5);
      assert.equal(5000 - n.pv, scudo ? v('scudoSpine').danno : 0);
      const altro = con('scudoForza', 'lui');
      altro.lui.scudo = scudo;
      R.esegui(altro.s, 'fendente', altro.n.id);
      assert.equal(5000 - altro.n.pv, Math.round(20 * (scudo ? 1 + v('scudoForza').bonus : 1)));
    }
    const { s, lui, n } = con('benedizioneEnergia', 'lui');
    lui.benedetto = 1; R.esegui(s, 'fendente', n.id);
    assert.equal(s.energia, 10 + v('benedizioneEnergia').energia);
    lui.benedetto = 1; s.energia = DATI.ulti.fuocoIncrociato.energia; n.marchiato = 1; R.lanciaUlti(s, 'fuocoIncrociato', n.id);
    assert.equal(s.energia, v('benedizioneEnergia').energia);
  }
  const { s, n, chierica } = scontro({}, 'chierica', ['scudoSpine']);
  chierica.scudo = 3; n.pv = 1;
  colpisci(s, n, 'chierica', 5);
  assert.equal(s.fase, 'buff', 'il riflesso può vincere lo scontro');
});

test('buff di coppia: curano John e Jane, non la Sacerdotessa; Anima di vetro non la tocca', () => {
  const { s, lui, lei, chierica, n } = scontro({}, 'lui', ['comboCura', 'curaCombinata', 'vetro']);
  for (const e of s.eroi) e.pv = 30;
  n.marchiato = 2; s.energia = DATI.ulti.fuocoIncrociato.energia;
  R.esegui(s, 'affondo', n.id);
  R.lanciaUlti(s, 'fuocoIncrociato', n.id);
  assert.deepEqual([lui.pv, lei.pv, chierica.pv], [61, 61, 30]);
  assert.equal(colpisci(s, n, 'chierica', 10).prevista.danno, 10);
  assert.equal(colpisci(s, n, 'lui', 10).prevista.danno, Math.round(10 * R.dati.buff.vetro.subiti));
});

test('avviso: più colpi insieme, scudo e cura contati; chi brucia prima di colpire non conta', () => {
  const { s, lui, lei, n } = scontro();
  s.nemici = [n, { ...n, id: 'x2' }];
  s.nemici.forEach((m, i) => Object.assign(m, { tipo: 'scheletro', attacco: 10, mira: 'lei', attesa: 5 + i }));
  lui.guardia = 0; lui.attesa = 50; lei.pv = 15;
  const cade = () => Object.values(R.previsioni(s)).map(i => i.cade);
  assert.deepEqual(cade(), [false, true]);
  lei.scudo = 6;
  assert.deepEqual(cade(), [false, false]);
  assert.deepEqual(Object.values(R.previsioni(s)).map(i => [i.danno, i.assorbito]), [[4, 6], [10, 0]]);
  lei.scudo = 0; R.esegui(s, 'cura', 'lei');
  assert.deepEqual(cade(), [false, false]);
  lei.pv = 10; lei.scudo = 0; n.pv = 1; n.fuoco = 1;
  assert.deepEqual(cade(), [false, true]);
  s.nemici[1].pv = 1; s.nemici[1].fuoco = 1;
  assert.deepEqual(cade(), [false, false]);
  s.nemici = [Object.assign(n, { tipo: 'bruto', turni: 0, fuoco: 0, mira: 'lei' })]; lei.pv = 24;
  assert.deepEqual(cade(), [true], 'anche il colpo che si sta caricando');
  lei.pv = 25;
  assert.deepEqual(cade(), [false]);
});

// Gioca run intere; prima di ogni azione nemica l'intenzione mostrata deve essere quello che succede
test('intenzioni esatte in run intere, in due e in tre', () => {
  let colpi = 0, scudi = 0, cadute = 0, furie = 0;
  for (let seme = 0; seme < 240; seme++) {
    const nodi = seme % 2 ? Object.keys(DATI.nodi).filter(id => !DATI.nodi[id].piccolo && (seme % 3 || DATI.nodi[id].ramo !== 'chierica')) : [];   // senza i piccoli gli scontri arrivano fino alla Furia
    const s = R.nuovaRun(seme, progressi({ nodi, sola: seme % 3 === 0 }));
    let piano = 0;
    for (let i = 0; s.fase !== 'sconfitta' && s.fase !== 'vittoria'; i++) {
      assert.ok(i < 5000);
      if (piano !== s.piano) { piano = s.piano; if (seme % 8 === 1) s.tempo += (DATI.generali.furia.round - 2) * DATI.generali.durataRound; }   // una run su otto combatte già vicino alla Furia
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[seme % s.offerta.length]); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'azione') { const m = seme % 5 ? R.sceltaAutomatica(s) : { skill: DATI.personaggi[s.attore].skill[0], bersaglio: R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id }; R.esegui(s, m.skill, m.bersaglio); continue; }
      const previsioni = R.previsioni(s), ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      if (!azione || !azione.bersagli.length) continue;
      const p = previsioni[azione.id], danno = ev.slice(ev.indexOf(azione)).find(e => e.tipo === 'danno'), [b] = azione.bersagli;
      assert.deepEqual([p.bersaglio, p.danno, p.assorbito, p.azione], [b, danno.valore, danno.assorbito, azione.azione]);
      assert.equal(p.cade, ev.some(e => e.tipo === 'morte' && e.id === b));
      colpi++; scudi += !!danno.assorbito; cadute += p.cade; furie += R.furia(s) > 1;
    }
  }
  assert.ok(colpi > 3000 && scudi > 100 && cadute > 50 && furie > 0, [colpi, scudi, cadute, furie].join());
});

test('Furia: solo in tre, dal round indicato; passato l\'ultimo round cadono tutti', () => {
  const { round, fine } = DATI.generali.furia;
  for (const sola of [true, false]) {
    const s = R.nuovaRun(1, progressi({ sola })), n = s.nemici[0];
    s.nemici = [n];
    let prima = 0;
    for (let i = 0; s.fase !== 'sconfitta' && s.tempo < 2500; i++) {
      for (const e of s.eroi) e.pv = e.pvMax = 1e6;
      n.pv = n.pvMax = 1e6;
      if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], n.id); else R.avanza(s);
      const r = R.round(s);
      if (sola) assert.equal(R.furia(s), 1);
      else { assert.equal(R.furia(s), Math.max(1, r - round + 2)); assert.ok(r <= fine); }
      prima = r;
    }
    assert.equal(s.fase === 'sconfitta', !sola);
    assert.equal(prima > fine, sola);
  }
});

test('Auto: cura chi sta per cadere e benedice John prima dell\'Affondo', () => {
  const { s, lei, n, lui } = scontro();
  s.nemici = [n];                             // un altro, anche lontano, metterebbe in pericolo qualcun altro
  lei.pv = 40; lui.guardia = 0; lui.attesa = 50;
  Object.assign(n, { tipo: 'scheletro', attacco: 45, mira: 'lei', attesa: 1 });
  assert.deepEqual(R.sceltaAutomatica(s), { skill: 'cura', bersaglio: 'lei' });
  lei.pv = lei.pvMax; n.attacco = 5; n.marchiato = 1;
  assert.deepEqual(R.sceltaAutomatica(s), { skill: 'benedizione', bersaglio: 'lui' });
});

// Salvataggio vero della versione 1, scritto dal gioco prima della Sacerdotessa
const V1 = '{"versione":1,"lingua":"it","squadra":{"protagonista":"lei","scelta":true,"nomi":{"lui":"Marco","lei":""}},"progressi":{"oro":137,"essenza":52,"nodi":["affondoLetale","guardiaDoppia","marchioDoppio","intesaEnergia"],"ripartenza":{"piano":6,"buff":["incendio","piuPunti","comboCura","geloCarica","vetro"],"energia":45,"roundPrecedenti":21},"vinti":{"guardiano":3,"re":1},"gear":{"spada":2,"corazza":1,"arco":1,"mantello":0,"cannone":1,"zannaRe":1,"veloRe":0},"equip":{"lui":{"arma":"zannaRe","armatura":"corazza"},"lei":{"arma":"arco","armatura":"mantello"}}}}';
test('salvataggio della versione 1: convertito senza perdere nulla', () => {
  const vecchio = JSON.parse(V1), letto = R.leggiSalvataggio(V1);
  assert.equal(vecchio.versione, 1);
  assert.equal(letto.convertito, true);
  assert.deepEqual(letto.altro, { lingua: vecchio.lingua, squadra: vecchio.squadra });
  assert.equal(letto.progressi.oro, vecchio.progressi.oro);
  assert.deepEqual([letto.progressi.nodi, letto.progressi.essenza - vecchio.progressi.essenza], [[], R.valoreNodi(vecchio.progressi)], 'l\'essenza spesa torna');
  assert.deepEqual(letto.progressi.vinti, { ...R.nuoviProgressi().vinti, ...vecchio.progressi.vinti });
  assert.deepEqual(letto.progressi.ripartenza, { regione: 'cripta', energie: {}, proprie: {}, ulti: 'fuocoIncrociato', compagni: [], ...vecchio.progressi.ripartenza });
  assert.deepEqual(letto.progressi.completate, { ...R.nuoviProgressi().completate, cripta: 1 });
  for (const [id, l] of Object.entries(vecchio.progressi.gear)) assert.equal(letto.progressi.gear[id], tappa(DATI, id, l));
  for (const e of ['lui', 'lei']) assert.deepEqual(letto.progressi.equip[e], vecchio.progressi.equip[e]);
  assert.equal(R.reclutaInArrivo(letto.progressi), 'chierica', 'ha già battuto il Re: la riceve subito');
  R.accogli(letto.progressi, 'chierica');
  const s = R.iniziaRun(letto.progressi, 1, true);
  assert.deepEqual([s.piano, s.eroi.length, s.buff.length, R.puntiMassimi(s)], [6, 3, 5, 5]);
  const ancora = R.leggiSalvataggio(R.scriviSalvataggio(letto.progressi, letto.altro));
  assert.deepEqual(ancora, { progressi: letto.progressi, altro: letto.altro, run: null });
  const senzaRe = JSON.parse(V1); senzaRe.progressi.vinti.re = 0;
  assert.equal(R.reclutaInArrivo(R.leggiSalvataggio(JSON.stringify(senzaRe)).progressi), null);
  for (const rovina of [o => { o.versione = 0; }, o => { o.versione = 99; }, o => { delete o.versione; }, o => { delete o.progressi.equip; }, o => { o.progressi.oro = -1; }]) {
    const o = JSON.parse(V1); rovina(o);
    assert.equal(R.leggiSalvataggio(JSON.stringify(o)), null);
  }
});

test('run in corso: quella della versione 1 riprende in due, anche dopo l\'arrivo della Sacerdotessa; quella in tre resta in tre', () => {
  const p = progressi({ sola: true });
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  p.scalati.cripta = 10;
  const s = R.iniziaRun(p, 4);
  while (s.fase !== 'azione') R.avanza(s);
  const vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  primaDeiLivelli(DATI, vecchio).versione = 1;
  delete vecchio.progressi.reclute; delete vecchio.progressi.healer; delete vecchio.progressi.equip.chierica;
  for (const id of ['bastone', 'veste']) delete vecchio.progressi.gear[id];
  for (const x of [vecchio.progressi, vecchio.run]) { delete x.completate; for (const id of ['capomastro', 'colosso']) delete x.vinti[id]; }
  delete vecchio.run.regione;
  for (const n of vecchio.run.nemici) delete n.calore;
  for (const e of vecchio.run.eroi) for (const k of ['scudo', 'benedetto', 'curaLuce', 'scudoMassimo']) delete e[k];
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.deepEqual(letto.run, { ...s, bestiario: letto.run.bestiario });   // il bestiario lo controlla bestiario.js
  assert.ok(R.accogli(letto.progressi, 'chierica'));
  const dopo = R.leggiSalvataggio(R.scriviSalvataggio(letto.progressi, {}, letto.run));
  assert.deepEqual(dopo.run, letto.run);
  assert.equal(R.iniziaRun(dopo.progressi, 1).eroi.length, 3);
  const rovinato = JSON.parse(JSON.stringify(vecchio)); rovinato.run.eroi = 5;
  assert.equal(R.leggiSalvataggio(JSON.stringify(rovinato)).run, null, 'una run rovinata non porta via i progressi');

  const q = progressi(), tre = R.iniziaRun(q, 4), testo = JSON.parse(R.scriviSalvataggio(q, {}, tre));
  assert.deepEqual(R.leggiSalvataggio(JSON.stringify(testo)).run, tre);
  testo.progressi.reclute = []; testo.progressi.healer = null;
  assert.equal(R.leggiSalvataggio(JSON.stringify(testo)).run, null, 'non si può avere una recluta mai arrivata');
});
