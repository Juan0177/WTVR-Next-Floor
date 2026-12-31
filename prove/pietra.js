// Prove del Guardiano di pietra e del party a quattro: node --test prove/pietra.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { tappa } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI);
const { granito } = DATI.skill, SPIGOLI = DATI.passive.spigoli.percento / 100, ATTACCO = DATI.personaggi.pietra.attacco;
const arriva = danno => Math.round(danno * (1 - DATI.scale.para));   // la sua difesa toglie una parte di ogni colpo, dopo Granito e prima dello scudo. Quello che riflette non cambia

// soloGear: senza substat, che si provano in prove/substat.js
function progressi({ nodi = [], gear = {}, senza = false, soloGear = false } = {}) {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  assert.ok(R.accogli(p, 'chierica'));
  if (!senza) { p.vinti.colosso = p.gear.piastra = p.completate.fucina = 1; assert.ok(R.accogli(p, 'pietra')); }
  p.nodi = nodi;
  Object.assign(p.gear, gear);
  if (soloGear) p.substat = null;
  return p;
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
function scontro(opzioni = {}, buff = [], potenziati = []) {
  const s = R.nuovaRun(1, progressi(opzioni));
  Object.assign(s, { buff, potenziati, punti: 3, intesa: 0 });
  for (const n of s.nemici) Object.assign(n, { pv: 5000, pvMax: 5000, attesa: 5000 });
  tocca(s, 'pietra');
  const [lui, lei, chierica, pietra] = s.eroi;
  return { s, lui, lei, chierica, pietra, n: s.nemici[0] };
}
// "n" colpisce adesso, prima di tutti gli altri
function colpisci(s, n, chi, attacco, tipo = 'scheletro', turni = 0) {
  Object.assign(n, { tipo, attacco, mira: chi, attesa: 1, turni });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  const prevista = R.intenzione(s, n);
  return { prevista, eventi: R.avanza(s) };
}

test('arrivo: solo dopo aver vinto contro il Colosso, dopo la Sacerdotessa; chi ha già vinto lo riceve', () => {
  const p = progressi({ senza: true });
  assert.equal(R.reclutaInArrivo(p), null);
  p.vinti.colosso = 1;
  assert.equal(R.reclutaInArrivo(p), null, 'il Colosso è caduto, ma lo scontro non è stato vinto');
  p.gear.piastra = 1;
  assert.equal(R.reclutaInArrivo(p), 'pietra');
  assert.ok(R.accogli(p, 'pietra'));
  assert.equal(R.reclutaInArrivo(p), 'fuochista', 'dalla Fucina ne arrivano due');
  assert.deepEqual([p.healer, p.tank], ['chierica', 'pietra']);
  assert.deepEqual(R.nuovaRun(1, p).eroi.map(e => e.id), ['lui', 'lei', 'chierica', 'pietra']);
  for (const l of Object.keys(TESTI)) {
    assert.equal(TESTI[l].scene.pietra.length, DATI.personaggi.pietra.scena.length);
    assert.ok(TESTI[l].scene.nota.pietra && TESTI[l].scene.fine.pietra);
  }
});

test('punti massimi: 1 più 1 per personaggio, anche se è a terra', () => {
  const { s, pietra } = scontro();
  assert.equal(R.puntiMassimi(s), 5);
  pietra.pv = 0;
  assert.equal(R.puntiMassimi(s), 5);
  assert.equal(R.puntiMassimi(R.nuovaRun(1, progressi({ senza: true }))), 4);
  assert.equal(R.puntiMassimi(R.nuovaRun(1)), 3);
});

test('Pugno: danno e 1 punto; niente energia, Intesa né combo', () => {
  const { s, n } = scontro();
  n.sbilanciato = n.marchiato = 1; s.intesa = 5;
  R.esegui(s, 'pugno', n.id);
  assert.deepEqual([5000 - n.pv, s.punti, s.energia, s.intesa, n.sbilanciato, n.marchiato], [Math.round(ATTACCO * DATI.skill.pugno.molt), 4, 0, 5, 1, 1]);
});

test('Provocazione: attira i colpi singoli, non quelli su tutti, e finisce al suo turno', () => {
  const { s, lui, lei, pietra, n } = scontro();
  s.nemici = [n];
  assert.deepEqual(R.bersagliValidi(s, 'provocazione').map(e => e.id), ['pietra']);
  assert.equal(R.esegui(s, 'provocazione', 'lui'), null);
  R.esegui(s, 'provocazione', 'pietra');
  assert.deepEqual([pietra.provoca, s.punti], [1, 2]);
  for (const chi of ['lei', 'lui', 'chierica']) {
    pietra.pv = pietra.pvMax;
    const { prevista, eventi } = colpisci(s, n, chi, 10);
    assert.deepEqual([prevista.bersaglio, prevista.alPostoDi], ['pietra', null]);
    assert.deepEqual(eventi.find(e => e.tipo === 'azioneNemico').bersagli, ['pietra']);
    assert.equal(pietra.pvMax - pietra.pv, Math.round(10 * (1 - DATI.skill.provocazione.riduce)));
  }
  assert.deepEqual([lui.guardia, lei.copertura], [1, 1], 'Guardia e Copertura non servono');
  assert.equal(colpisci(s, n, 'lei', 10, 'fornace', 2).prevista.colpi.length, 4);
  for (const e of s.eroi) e.attesa = 90;
  pietra.attesa = 1; n.attesa = 50; n.tipo = 'scheletro'; n.mira = 'lui';
  s.fase = 'avanza';
  assert.equal(R.intenzione(s, n).bersaglio, 'lui', 'il colpo arriva dopo il suo turno');
  R.avanza(s);
  assert.deepEqual([s.attore, pietra.provoca], ['pietra', 0]);
});

test('Provocazione: subisce meno anche con Granito e dai colpi su tutti, ma riflette come prima', () => {
  for (const granito of [0, 2]) for (const [tipo, turni] of [['scheletro', 0], ['fornace', 2]]) {
    const [senza, con] = [0, 1].map(provoca => {
      const { s, pietra, n } = scontro();
      s.nemici = [n];
      Object.assign(pietra, { provoca, granito, pv: 5000, pvMax: 5000 });
      const { prevista } = colpisci(s, n, 'pietra', 100, tipo, turni);
      assert.equal(prevista.colpi.find(c => c.id === 'pietra').danno, 5000 - pietra.pv);
      return { subito: 5000 - pietra.pv, riflesso: prevista.riflesso };
    });
    assert.ok(Math.abs(con.subito - senza.subito * (1 - DATI.skill.provocazione.riduce)) <= 1);   // tutti e due sono già arrotondati
    assert.equal(con.riflesso, senza.riflesso);
  }
});

test('Provocazione: chi carica mostra il bersaglio che avrà quando colpirà davvero', () => {
  for (const [attesa, atteso] of [[400, 'pietra'], [60, 'lei']]) {
    const { s, pietra, n } = scontro();
    s.nemici = [n];
    pietra.provoca = 1;
    Object.assign(n, { tipo: 'bruto', attacco: 10, mira: 'lei', attesa: 1, turni: 0 });
    s.fase = 'avanza'; s.attore = null;
    for (const e of s.eroi) e.attesa = 90;
    pietra.attesa = attesa;
    assert.equal(R.intenzione(s, n).bersaglio, atteso);
  }
});

test('Spigoli e Granito: quanto subisce, quanto torna indietro, quanti colpi dura', () => {
  const { s, pietra, n } = scontro();
  s.nemici = [n];
  let r = colpisci(s, n, 'pietra', 30);
  assert.deepEqual([pietra.pvMax - pietra.pv, 5000 - n.pv, r.prevista.riflesso], [arriva(30), Math.round(30 * SPIGOLI), Math.round(30 * SPIGOLI)]);
  tocca(s, 'pietra'); R.esegui(s, 'granito', 'pietra');
  assert.equal(pietra.granito, granito.colpi);
  tocca(s, 'pietra'); s.punti = 3;
  assert.equal(R.blocco(s, 'granito'), 'attivo');
  for (let i = granito.colpi; i > 0; i--) {
    pietra.pv = pietra.pvMax; n.pv = 5000;
    r = colpisci(s, n, 'pietra', 31);
    const subito = Math.round(31 * (1 - granito.para));
    assert.deepEqual([r.prevista.danno, pietra.pvMax - pietra.pv, 5000 - n.pv, pietra.granito], [arriva(subito), arriva(subito), 31 - subito, i - 1]);
  }
  tocca(s, 'pietra');
  assert.equal(R.blocco(s, 'granito'), null);
  n.pv = 5000; colpisci(s, n, 'lui', 30);
  assert.equal(5000 - n.pv, Math.round(16 * DATI.passive.copertura.molt), 'gli altri non riflettono: risponde solo Copertura');
});

test('Granito: prima dimezza, poi lo scudo assorbe; se cade non riflette; il riflesso può vincere lo scontro', () => {
  const { s, pietra, n } = scontro();
  s.nemici = [n];
  Object.assign(pietra, { granito: 1, scudo: 5 });
  const { prevista } = colpisci(s, n, 'pietra', 100), subito = Math.round(100 * (1 - granito.para));
  assert.deepEqual([prevista.danno, prevista.assorbito, prevista.riflesso, 5000 - n.pv], [arriva(subito) - 5, 5, 100 - subito, 100 - subito]);
  n.pv = 5000; pietra.pv = 5;
  assert.equal(colpisci(s, n, 'pietra', 50).prevista.riflesso, 0);
  assert.deepEqual([pietra.pv, n.pv], [0, 5000]);
  pietra.pv = 100; n.pv = 3;
  colpisci(s, n, 'pietra', 50);
  assert.equal(s.fase, 'buff');
  assert.deepEqual([pietra.provoca, pietra.granito, pietra.scudo], [0, 0, 0]);
});

test('gear del Guardiano di pietra: ogni livello cambia i numeri', () => {
  for (const id of ['pugni', 'lastra']) DATI.gear[id].livelli.forEach((l, i) => {
    const { s, pietra, n } = scontro({ gear: { [id]: i + 1 }, soloGear: true }), base = DATI.personaggi.pietra;
    s.nemici = [n];
    const difesa = base.difesa + (l.difesa || 0);
    assert.deepEqual([pietra.pvMax, pietra.difesa, pietra.attacco], [base.vita + (l.vita || 0), difesa, Math.round(difesa * (base.attacco / base.difesa + (l.resaDifesa || 0) / 100))]);
    assert.ok(id === 'pugni' ? l.resaDifesa > 0 : l.difesa > 0);
    const percento = DATI.passive.spigoli.percento + (l.riflesso || 0);
    assert.equal(R.valoriPassiva(s, 'pietra', 'spigoli').percento, percento);
    colpisci(s, n, 'pietra', 100);
    assert.equal(5000 - n.pv, percento);
  });
});

test('nodi del Guardiano di pietra: Mano pesante, Roccia viva, Irremovibile', () => {
  const tutti = ['pugnoPesante', 'granitoTriplo', 'provocazioneSolida'];
  for (const [nodi, ritardo] of [[[], 0], [tutti.slice(0, 1), DATI.nodi.pugnoPesante.ritardo]]) {
    const { s, n } = scontro({ nodi });
    R.esegui(s, 'pugno', n.id);
    assert.equal(n.attesa, 5000 + ritardo);
  }
  const { s, pietra } = scontro({ nodi: tutti });
  R.esegui(s, 'provocazione', 'pietra');
  assert.equal(pietra.granito, 1);
  tocca(s, 'pietra'); R.esegui(s, 'granito', 'pietra');
  assert.equal(pietra.granito, DATI.nodi.granitoTriplo.colpi);
  tocca(s, 'pietra'); R.esegui(s, 'provocazione', 'pietra');
  assert.equal(pietra.granito, DATI.nodi.granitoTriplo.colpi, 'non supera il massimo');
  assert.equal(R.valoriSkill(s, 'pietra', 'granito').colpi, DATI.nodi.granitoTriplo.colpi);
});

test('buff del Guardiano di pietra: escono solo con lui, e funzionano anche potenziati', () => {
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].per === 'pietra' && !DATI.buff[id].regione);
  assert.equal(suoi.length, 3);
  for (const senza of [true, false]) {
    const usciti = new Set();
    for (let seme = 0; seme < 400; seme++) {
      const s = R.nuovaRun(seme, progressi({ senza }));
      for (const n of s.nemici) n.pv = 1;
      while (s.fase !== 'buff') { if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s); }
      s.offerta.forEach(id => usciti.add(id));
    }
    assert.equal(suoi.filter(id => usciti.has(id)).length, senza ? 0 : 3);
  }
  for (const potenziato of [false, true]) {
    const v = id => ({ ...DATI.buff[id], ...(potenziato && DATI.buff[id].potenziato) }), con = id => scontro({}, [id], potenziato ? [id] : []);
    const a = con('schegge'), altro = { ...a.n, id: 'x2', attesa: 5000 };
    a.s.nemici = [a.n, altro];
    colpisci(a.s, a.n, 'pietra', 100);
    assert.deepEqual([5000 - a.n.pv, 5000 - altro.pv], [100 * SPIGOLI, Math.round(100 * SPIGOLI * v('schegge').molt)]);
    const b = con('calamita');
    b.s.nemici = [b.n];
    colpisci(b.s, b.n, 'pietra', 5);
    assert.equal(b.s.energia, 0, 'solo mentre provoca');
    b.pietra.provoca = 1; colpisci(b.s, b.n, 'lei', 5);
    assert.equal(b.s.energia, v('calamita').energia);
    const c = con('giaPronto').s;
    for (const n of c.nemici) n.pv = 1;
    while (c.fase !== 'buff') { if (c.fase === 'azione') R.esegui(c, DATI.personaggi[c.attore].skill[0], R.vivi(c.nemici)[0].id); else R.avanza(c); }
    R.scegliBuff(c, c.offerta[0]);
    assert.equal(c.eroi[3].granito, v('giaPronto').colpi);
  }
});

test('la Sacerdotessa cura e benedice anche lui; ulti e buff di coppia no', () => {
  const { s, lui, pietra, n } = scontro({}, ['vetro']);
  s.nemici = [n];
  tocca(s, 'chierica'); assert.ok(R.esegui(s, 'benedizione', 'pietra'));
  tocca(s, 'pietra'); R.esegui(s, 'pugno', n.id);
  assert.equal(5000 - n.pv, Math.round(ATTACCO * DATI.skill.pugno.molt * (1 + DATI.skill.benedizione.benedice)));
  assert.equal(colpisci(s, n, 'pietra', 10).prevista.danno, arriva(10));
  s.energia = 100; n.marchiato = 1; pietra.pv = 0;
  assert.equal(R.bloccoUlti(s, 'fuocoIncrociato'), null);
  assert.ok(lui.pv > 0);
});

test('Auto: provoca se qualcuno rischia e lui regge, altrimenti si prepara', () => {
  const { s, lui, lei, n } = scontro();
  s.nemici = [n];
  Object.assign(n, { tipo: 'scheletro', attacco: 45, mira: 'lei', attesa: 1 });
  lei.pv = 40; lui.guardia = 0; lui.attesa = 50;
  assert.deepEqual(R.sceltaAutomatica(s), { skill: 'provocazione', bersaglio: 'pietra' });
  lei.pv = lei.pvMax; n.attacco = 5;
  assert.deepEqual(R.sceltaAutomatica(s), { skill: 'granito', bersaglio: 'pietra' });
});

// Gioca run intere in tutte e due le regioni: prima di ogni azione nemica l'intenzione mostrata deve essere quello che succede
test('intenzioni esatte in run intere, in quattro', () => {
  const conta = { colpi: 0, attirati: 0, granito: 0, riflessi: 0, cadute: 0, scudi: 0 };
  for (let seme = 0; seme < 240; seme++) {
    const s = R.nuovaRun(seme, progressi({ nodi: seme % 2 ? Object.keys(DATI.nodi) : [] }), false, seme % 4 < 2 ? 'fucina' : 'cripta');
    if (seme % 3 === 0) s.buff.push('schegge', 'calamita', 'giaPronto');
    if (seme % 5 === 0) s.buff.push('secondaVita');
    for (let i = 0; s.fase !== 'sconfitta' && s.fase !== 'vittoria'; i++) {
      assert.ok(i < 5000);
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[seme % s.offerta.length]); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'azione') {
        const mosse = DATI.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)), skill = mosse[(i + seme) % mosse.length];
        const m = seme % 3 ? R.sceltaAutomatica(s) : { skill, bersaglio: R.bersagliValidi(s, skill)[0].id };
        assert.ok(R.esegui(s, m.skill, m.bersaglio));
        continue;
      }
      const previste = R.previsioni(s), provoca = s.eroi[3].provoca, para = s.eroi[3].granito, ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
      if (k < 0 || !ev[k].bersagli.length) continue;
      const p = previste[ev[k].id], dopo = ev.slice(k);
      assert.deepEqual(p.colpi.map(c => c.id), ev[k].bersagli);
      const chi = R.unita(s, ev[k].id), riflesso = dopo.find(e => e.tipo === 'danno' && e.riflesso && e.id === chi.id);
      assert.equal(p.riflesso, riflesso ? riflesso.valore : 0);
      for (const c of p.colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id), cade = dopo.some(e => e.tipo === 'morte' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito, c.cade], [danno.valore, danno.assorbito, cade]);
        conta.colpi++; conta.cadute += cade; conta.scudi += !!c.assorbito;
        if (c.id === 'pietra') { conta.attirati += !!provoca; conta.granito += !!para; conta.riflessi += p.riflesso > 0; }
      }
    }
  }
  assert.ok(conta.colpi > 3000 && conta.attirati > 300 && conta.granito > 300 && conta.riflessi > 500 && conta.cadute > 50 && conta.scudi > 100, JSON.stringify(conta));
});

// Salvataggio vero della versione 3, scritto dal gioco prima del Guardiano di pietra, con una run in corso nella Fucina
const V3 = '{"versione":3,"lingua":"it","progressi":{"oro":338,"essenza":71,"nodi":["marchioDoppio","curaPunto"],"ripartenza":{"regione":"fucina","piano":6,"buff":["scorie","baseTotale","intesaIniziale","puntoMarchiato","intesaResta"],"energia":100,"roundPrecedenti":8},"reclute":["chierica"],"healer":"chierica","vinti":{"guardiano":4,"re":3,"capomastro":3,"colosso":1},"completate":{"cripta":3,"fucina":1},"gear":{"spada":0,"corazza":0,"arco":0,"mantello":0,"bastone":1,"veste":0,"cannone":0,"zannaRe":1,"veloRe":1,"arcoOttone":0,"piastra":1,"vesteBrace":0},"equip":{"lui":{"arma":"spada","armatura":"piastra"},"lei":{"arma":"arco","armatura":"mantello"},"chierica":{"arma":"bastone","armatura":"veste"}}},"run":{"seme":56364974,"regione":"fucina","piano":6,"gruppo":1,"buff":["scorie","baseTotale","intesaIniziale","puntoMarchiato","intesaResta"],"potenziati":[],"offerta":[],"ripartenza":{"regione":"fucina","piano":6,"buff":["scorie","baseTotale","intesaIniziale","puntoMarchiato","intesaResta"],"energia":100,"roundPrecedenti":8},"roundPrecedenti":8,"contatore":15,"nemici":[{"id":"n13","tipo":"martello","lato":"nemici","evocato":false,"lettera":"A","pv":111,"pvMax":200,"attacco":22.5,"velocita":75,"marchiato":1,"sbilanciato":0,"fuoco":0,"calore":1,"inCarica":true,"faseDue":false,"turni":1,"mira":"lui","attesa":76.1904761904762},{"id":"n14","tipo":"automa","lato":"nemici","evocato":false,"lettera":null,"pv":86,"pvMax":125,"attacco":16.5,"velocita":90,"marchiato":0,"sbilanciato":0,"fuoco":0,"calore":1,"inCarica":false,"faseDue":false,"turni":1,"mira":"chierica","attesa":31.746031746031747},{"id":"n15","tipo":"martello","lato":"nemici","evocato":false,"lettera":"B","pv":200,"pvMax":200,"attacco":22.5,"velocita":75,"marchiato":0,"sbilanciato":0,"fuoco":0,"calore":1,"inCarica":true,"faseDue":false,"turni":1,"mira":"chierica","attesa":76.1904761904762}],"punti":2,"energia":100,"intesa":4,"basePotenziata":false,"tempo":190.47619047619048,"attore":"chierica","fase":"azione","nodi":["marchioDoppio","curaPunto"],"vinti":{"guardiano":4,"re":3,"capomastro":3,"colosso":1},"completate":{"cripta":3,"fucina":1},"uniciPresi":["zannaRe","veloRe","piastra"],"guadagni":{"oroNemici":68,"oroPiani":58,"oroUnici":0,"essenzaCapi":10,"essenzaBuff":0,"pezzo":null},"incassato":{"oro":126,"essenza":10},"eroi":[{"id":"lui","tipo":"lui","lato":"eroi","pv":150,"pvMax":150,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"attacco":20,"velocita":100,"energiaBase":0,"intesaIniziale":1,"curaLuce":0,"scudoMassimo":0,"attesa":9.523809523809518,"pvPrima":150},{"id":"lei","tipo":"lei","lato":"eroi","pv":80,"pvMax":80,"guardia":0,"copertura":1,"scudo":0,"benedetto":0,"attacco":16,"velocita":120,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"attesa":59.523809523809504,"pvPrima":80},{"id":"chierica","tipo":"chierica","lato":"eroi","pv":75,"pvMax":75,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"attacco":12,"velocita":105,"energiaBase":0,"intesaIniziale":0,"curaLuce":1,"scudoMassimo":0,"attesa":0,"pvPrima":75}],"secondaVitaUsata":false}}';
test('salvataggio della versione 3: non si perde nulla, la run riprende in tre e lui arriva subito', () => {
  const vecchio = JSON.parse(V3), letto = R.leggiSalvataggio(V3), { progressi: p, run } = letto;
  assert.equal(vecchio.versione, 3);
  assert.ok(letto.convertito && run);
  assert.deepEqual([p.nodi, p.essenza], [[], vecchio.progressi.essenza + R.valoreNodi(vecchio.progressi)]);
  for (const k of ['oro', 'reclute', 'healer']) assert.deepEqual(p[k], vecchio.progressi[k]);
  assert.deepEqual(p.ripartenza, { energie: {}, ulti: 'fuocoIncrociato', compagni: ['chierica'], proprie: {}, ...vecchio.progressi.ripartenza, energia: DATI.ulti.fuocoIncrociato.energia }, 'era carica e lo resta, con il costo nuovo');
  for (const k of ['vinti', 'completate']) assert.deepEqual(p[k], { ...R.nuoviProgressi()[k], ...vecchio.progressi[k] });
  for (const [id, l] of Object.entries(vecchio.progressi.gear)) assert.equal(p.gear[id], tappa(DATI, id, l));
  for (const [e, equip] of Object.entries(vecchio.progressi.equip)) assert.deepEqual(p.equip[e], equip);
  assert.equal(p.tank, null);
  assert.deepEqual([run.piano, run.eroi.length, R.puntiMassimi(run)], [vecchio.run.piano, 3, 4 + run.buff.includes('piuPunti')]);
  // vita, attacco e bonus del gear passano ai numeri nuovi, con la stessa parte di vita; il resto è come prima
  const nuovi = ['pv', 'pvMax', 'attacco', 'curaLuce', 'scudoMassimo'];
  for (const [i, e] of vecchio.run.eroi.entries()) {
    for (const k of Object.keys(e)) if (!nuovi.includes(k)) assert.deepEqual(run.eroi[i][k], e[k]);
    assert.ok(Math.abs(run.eroi[i].pv / run.eroi[i].pvMax - e.pv / e.pvMax) < 0.01);
    assert.equal(run.eroi[i].attacco, R.statistiche({ ...p, substat: null }, e.id).attacco, 'le substat arrivano dalla prossima run');
  }
  assert.equal(R.reclutaInArrivo(p), 'pietra');
  assert.ok(R.accogli(p, 'pietra'));
  const dopo = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run));
  assert.deepEqual([dopo.progressi, dopo.run], [p, { ...run, ripartenza: p.ripartenza }], 'la run in tre resta in tre');
  assert.deepEqual(p.ripartenza.compagni, ['chierica', 'pietra'], 'ma c\'è posto anche per lui, ripartendo dal guardiano');
  const quattro = R.iniziaRun(p, 5, true);
  assert.deepEqual([quattro.piano, quattro.eroi.length], [6, 4]);
  const salvata = JSON.parse(R.scriviSalvataggio(p, {}, quattro));
  assert.deepEqual(R.leggiSalvataggio(JSON.stringify(salvata)).run, quattro);
  salvata.progressi.tank = null; salvata.progressi.reclute = ['chierica']; salvata.progressi.ripartenza.compagni = ['chierica'];
  assert.equal(R.leggiSalvataggio(JSON.stringify(salvata)).run, null, 'non si può avere una recluta mai arrivata');
  salvata.progressi.tank = 'chierica';
  assert.equal(R.leggiSalvataggio(JSON.stringify(salvata)), null, 'una Sacerdotessa non è un tank');
});

test('una carica annunciata tiene conto di Granito', () => {
  const { s, n, pietra } = scontro();
  Object.assign(pietra, { granito: 3, pv: 80 });
  const { prevista } = colpisci(s, n, 'pietra', 40, 'bruto', DATI.nemici.bruto.schema.indexOf('carica'));
  assert.equal(prevista.tipo, 'carica');
  assert.equal(prevista.cade, false);
  assert.ok(prevista.dannoDopo < 80);
});

test('ogni nodo che cambia una mossa ha il suo testo, in tutte le lingue', () => {
  for (const [id, { cambia }] of Object.entries(DATI.nodi)) if (cambia) for (const T of Object.values(TESTI))
    assert.ok(['skill', 'passive', 'ulti'].some(g => T[g][cambia]?.testoNodo), `${id}: manca testoNodo di ${cambia}`);
});
