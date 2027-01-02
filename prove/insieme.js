// Prove delle ulti di due compagni insieme, dei costi diversi e del +100% di critico. node --test prove/insieme.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false }), { tutteLeUlti } = require('./carica');
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, G = DATI.gilda, TUTTI = Object.keys(G.personaggi), SEI = require('./carica').seiGilda(DATI), STORIA = Object.keys(DATI.personaggi).filter(id => R.ultiDi(id));
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, detto = '') => assert.ok(Math.abs(a - b) <= 3, `${detto} ${a} contro ${b}`);
const dellaGilda = id => TUTTI.includes(D.ulti[id].di);

function progressi({ finite = Object.keys(DATI.regioni), nodi = [] } = {}) {
  const p = R.nuoviProgressi();
  for (const id of finite) p.completate[id] = 1;
  p.reclute = [...STORIA]; p.nodi = nodi;
  return tutteLeUlti(R, p);
}
// Uno scontro con i nemici fermi e forti, e tutti carichi. chi: i compagni della storia, "gilda" per i primi sei o "nuovi" per gli ultimi quattro
function scontro(chi, { quanti = 3, proprie = {}, regole = R, finite } = {}) {
  const p = Object.assign(progressi({ finite }), { proprie });
  const s = typeof chi === 'string' ? regole.iniziaGilda(p, 7, 'cripta', chi === 'gilda' ? SEI : TUTTI.filter(id => !SEI.includes(id))) : regole.nuovaRun(7, p, false, 'cripta', 0, null, ['lui', 'lei', ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6 - i * 1000, pvMax: 1e6, attacco: 1, mira: s.eroi[0].id, turni: 0, attesa: 300 }));
  for (const e of s.eroi) Object.assign(e, { critico: 0, eccesso: 0, critDanno: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200, energia: e.energiaMassima, tuono: 0 });
  Object.assign(s, { punti: 3, intesa: 0, energia: 0, fase: 'azione', attore: s.eroi[0].id });
  return { s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const per = id => (dellaGilda(id) ? (SEI.includes(D.ulti[id].di) ? 'gilda' : 'nuovi') : [D.ulti[id].di, D.ulti[id].con]);
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && (!id || e.id === id)).reduce((t, e) => t + e.valore, 0);

test('ogni compagno è in due coppie, la Prefica solo in quella con Elio e gli ultimi quattro della gilda in una, sempre con uno della sua squadra, e la ulti insieme c\'è solo con tutti e due', () => {
  const COPPIE = { prefica: 1, assassino: 3, cesira: 1, linda: 1, nilo: 1, zeno: 1, ...Object.fromEntries(STORIA.filter(R.comprabile).map(id => [id, 1])) };   // chiesto da Juan: lei ha una sola ulti in due, ed è con Elio. Chi arriva dopo il Giardino ne ha una, nella storia e nella gilda
  for (const id of [...STORIA, ...TUTTI]) assert.equal(R.inDuePer(id).length, COPPIE[id] ?? 2, id);
  for (const id of R.ultiInDue) {
    const { di, con } = D.ulti[id];
    assert.equal(STORIA.includes(di), STORIA.includes(con), id);
    assert.ok(!R.ultiPer(di).includes(id), 'non è tra quelle a scelta');
    assert.ok(R.ultiInsieme(scontro(per(id)).s).includes(id), id);
    if (!dellaGilda(id)) { const { s } = scontro([di]); assert.ok(!R.ultiInsieme(s).includes(id)); assert.equal(R.bloccoUlti(s, id), 'adesso'); }
    const { s } = scontro(per(id));            // finché non la si compra non c'è
    s.ultiComprate = s.ultiComprate.filter(x => x !== id); assert.equal(R.bloccoUlti(s, id), 'adesso'); assert.equal(R.lanciaUlti(s, id), null);
  }
  for (const [l, T] of Object.entries(TESTI)) for (const id of R.ultiInDue) assert.ok((T.ulti[id] || T.gilda.ulti[id]).testo, `${l} ${id}`);
});
// Quanta energia chiede a ognuno: il costo della sua, o solo la parte scritta in quota. Quali ce l'hanno lo dicono i dati
const serveA = (s, e, id, d = D) => Math.ceil(R.costoPropria(s, e) * (d.ulti[id].quota ?? 1));
test('serve l\'energia di tutti e due, in piedi, e ognuno paga il costo della sua o la parte che dice quota', () => {
  for (const id of R.ultiInDue) for (const manca of ['di', 'con']) {
    const { s } = scontro(per(id)), e = R.unita(s, D.ulti[id][manca]), costo = serveA(s, e, id);
    e.energia = costo - 1;
    assert.equal(R.bloccoUlti(s, id), 'cariche', id);
    e.energia = costo; e.pv = 0;
    assert.equal(R.bloccoUlti(s, id), 'aTerra');
    e.pv = 1000;
    assert.equal(R.bloccoUlti(s, id), null);
    const altro = R.unita(s, D.ulti[id][manca === 'di' ? 'con' : 'di']), prima = altro.energia, suo = serveA(s, altro, id), ev = R.lanciaUlti(s, id);
    assert.ok(ev);
    // chi si carica quando gli altri attaccano può averne già ripresa un po'
    const colori = s.eroi.some(x => x.id === 'zeno') ? ev.filter(x => x.tipo === 'reazione').length * G.passive.colori.energia : 0;   // e con Zeno in squadra ogni reazione ne dà a tutti
    const ripresa = x => colori + (R.ultiScelta(x) && D.ulti[R.ultiScelta(x)].mira && D.ulti[id].bersaglio === 'tutti' ? D.ulti[R.ultiScelta(x)].mira : 0);
    assert.equal(e.energia, ripresa(e), id); assert.equal(altro.energia, prima - suo + ripresa(altro), id);
  }
});
test('Il conto ci mette il minimo e tiene il resto', () => {
  const { s, assassino } = scontro(['fuochista', 'assassino']);
  assassino.energia = 250;
  assert.equal(R.costoPropria(s, assassino), 100);
  assert.ok(R.lanciaUlti(s, 'fumoECenere'));
  assert.equal(assassino.energia, 250 - 100 * (D.ulti.fumoECenere.quota ?? 1));
});
// Le stesse regole con la quota scelta qui, così la prova non dipende da quali ulti ce l'hanno adesso
function conQuota(id, quota) { const dati = copia(DATI), k = dati.ulti[id] || dati.gilda.ulti[id]; if (quota) k.quota = quota; else delete k.quota; return creaRegole(dati); }
test('con metà quota basta metà dell\'energia a testa, e si paga metà; senza quota ci vuole e si paga tutta', () => {
  for (const id of R.ultiInDue) for (const quota of [0.5, 0]) {
    const regole = conQuota(id, quota), { s } = scontro(per(id), { regole }), due = [D.ulti[id].di, D.ulti[id].con].map(x => regole.unita(s, x)), serve = due.map(e => Math.ceil(regole.costoPropria(s, e) * (quota || 1)));
    const { serveUno, serveDue, costo } = regole.valoriUlti(s, id);
    assert.deepEqual([serveUno, serveDue], serve, `${id}: i numeri che si leggono`); assert.equal(costo, serve[0] + serve[1], id);
    due.forEach((e, i) => { e.energia = serve[i]; });
    assert.equal(regole.bloccoUlti(s, id), null, id);
    due.forEach((e, i) => { e.energia = serve[i] - 1; assert.equal(regole.bloccoUlti(s, id), 'cariche', `${id}: a ${e.id} manca poco`); e.energia = serve[i]; });
    due.forEach(e => { e.energia = e.energiaMassima; });
    const ev = regole.lanciaUlti(s, id), speso = due.map(e => e.energiaMassima - ev.find(x => x.id === e.id && x.tipo === 'energiaPropria').cambi.energia);
    assert.deepEqual(speso, serve, `${id}: quanto pagano`);
  }
});
test('Il conto chiede metà del suo minimo, e Juan metà di quello da cui parte', () => {
  let x = scontro(['prefica', 'assassino'], { regole: conQuota('ultimoSaluto', 0.5) }), regole = conQuota('ultimoSaluto', 0.5);
  x.assassino.energia = 49; assert.equal(regole.bloccoUlti(x.s, 'ultimoSaluto'), 'cariche');
  x.assassino.energia = 50; assert.equal(regole.bloccoUlti(x.s, 'ultimoSaluto'), null);
  assert.ok(regole.lanciaUlti(x.s, 'ultimoSaluto')); assert.equal(x.assassino.energia, 0);
  regole = conQuota('zoccoliERadici', 0.5);
  for (const propria of R.ultiPer('juan')) {
    x = scontro('gilda', { regole, proprie: { juan: propria } });
    const serve = Math.ceil(D.ulti[propria].energia / 2);
    x.juan.energia = serve - 1; assert.equal(regole.bloccoUlti(x.s, 'zoccoliERadici'), 'cariche', propria);
    x.juan.energia = serve + 7; assert.equal(regole.bloccoUlti(x.s, 'zoccoliERadici'), null, propria);
    const ev = regole.lanciaUlti(x.s, 'zoccoliERadici');
    assert.equal(ev.find(e => e.id === 'juan' && e.tipo === 'energiaPropria').cambi.energia, 7, `${propria}: paga metà, il resto gli rimane`);
  }
});
test('l\'armatura per le ulti in due toglie dalla metà che si paga, non da quella che serve', () => {
  for (const id of ['ultimoSaluto', 'bancoDiNebbia']) {
    const regole = conQuota(id, 0.5), { s } = scontro(per(id), { regole }), e = regole.unita(s, D.ulti[id].con), pezzo = Object.keys(D.gear).find(g => D.gear[g].per === e.id && D.gear[g].inDue), serve = Math.ceil(regole.costoPropria(s, e) / 2);
    e.perUlti = [pezzo];
    e.energia = serve - 1; assert.equal(regole.bloccoUlti(s, id), 'cariche');
    e.energia = serve; assert.ok(regole.lanciaUlti(s, id));
    assert.equal(e.energia, serve - Math.round(serve * (1 - D.gear[pezzo].inDue)), id);
  }
});
test('l\'anteprima dice i danni giusti, a uno e a più nemici', () => {
  for (const id of R.ultiInDue.filter(id => D.ulti[id].molt)) for (const quanti of [1, 2, 3]) {
    const { s } = scontro(per(id), { quanti });
    s.nemici.forEach((n, i) => { n.spore = i; });
    const bersagli = [...s.nemici], attesi = bersagli.map(b => R.dannoPrevisto(s, id, b)), reazioni = R.reazioniPreviste(s, id, bersagli);
    const ev = R.lanciaUlti(s, id);
    bersagli.forEach((b, i) => {
      const dirette = ev.filter(e => e.tipo === 'danno' && e.id === b.id && !e.reazione).reduce((t, e) => t + e.valore, 0), reagite = danni(ev.filter(e => e.reazione), b.id);
      vicino(dirette, attesi[i] * (D.ulti[id].certo ? DATI.generali.critMoltiplicatore : 1), `${id} su ${quanti}, nemico ${i}`);
      vicino(reagite, reazioni.flatMap(r => r.colpi).filter(c => c.id === b.id).reduce((t, c) => t + c.danno, 0), `reazioni di ${id}`);
    });
    assert.ok(attesi.every(d => d > 0));
  }
});
test('nella gilda due elementi diversi reagiscono da soli', () => {
  const reazione = { bancoDiNebbia: 'vapore', mareInTempesta: 'conduzione', polveriera: 'rogo', zoccoliERadici: 'corrosione' };
  for (const [id, r] of Object.entries(reazione)) {
    const { s } = scontro('gilda'), ev = R.lanciaUlti(s, id);
    assert.deepEqual(ev.filter(e => e.tipo === 'reazione').map(e => e.reazione), [r], id);
  }
});
test('gli effetti arrivano a chi devono', () => {
  let x = scontro(['chierica', 'pietra']);
  x.lui.pv = 0; x.lei.pv = 500;
  R.lanciaUlti(x.s, 'santuario');
  assert.equal(x.lui.pv, Math.round(1000 * D.ulti.santuario.rialza)); assert.equal(x.lei.pv, 500 + 1000 * D.ulti.santuario.curaParte);
  for (const e of x.s.eroi) assert.ok(e.granito, e.id);
  x = scontro(['fuochista', 'chierica']); x.lei.pv = 500;
  R.lanciaUlti(x.s, 'fuocoSacro');
  assert.equal(x.n.braci, D.ulti.fuocoSacro.braci, 'le braci una volta sola'); assert.equal(x.lei.pv, 500 + 1000 * D.ulti.fuocoSacro.risana);
  x = scontro(['pietra', 'gladiatrice']);
  R.lanciaUlti(x.s, 'testuggine');
  assert.ok(x.pietra.provoca && !x.gladiatrice.provoca); assert.equal(x.gladiatrice.vigila, D.ulti.testuggine.vigila); assert.equal(x.pietra.vigila, 0); assert.ok(x.n.sbilanciato);
  x = scontro(['fuochista', 'assassino']);
  const attesa = x.n.attesa;
  R.lanciaUlti(x.s, 'fumoECenere');
  assert.ok(x.assassino.filo > 0 && !x.fuochista.filo); assert.ok(x.n.attesa > attesa); assert.equal(x.n.braci, D.ulti.fumoECenere.braci);
  x = scontro('gilda');
  R.lanciaUlti(x.s, 'caricaDelTuono');
  assert.equal(x.tullio.tuono, D.ulti.caricaDelTuono.tuoni); assert.equal(x.juan.tuono, 0); for (const e of x.s.eroi) assert.ok(e.impeto, e.id);
  x = scontro('gilda');
  R.lanciaUlti(x.s, 'sottoterra');
  assert.equal(x.n.spore, D.ulti.sottoterra.spore, 'le spore una volta sola'); assert.ok(x.n.corroso); for (const e of x.s.eroi) assert.ok(e.germogli, e.id);
});
test('nella Danza di lame si danno il cambio, e tutti i colpi sono critici', () => {
  const { s, gladiatrice, assassino, n } = scontro(['gladiatrice', 'assassino'], { quanti: 1 });
  gladiatrice.attacco = 100; assassino.attacco = 200;
  const colpi = R.lanciaUlti(s, 'danzaDiLame').filter(e => e.tipo === 'danno' && e.id === n.id);
  assert.equal(colpi.length, D.ulti.danzaDiLame.colpi);
  assert.ok(colpi.every(c => c.critico));
  colpi.forEach((c, i) => assert.ok(i % 2 ? c.valore > colpi[0].valore * 1.5 : c.valore === colpi[0].valore));
});
test('le ulti di un personaggio costano tutte diverse, e John e Jane si caricano fino al costo della loro', () => {
  for (const id of [...STORIA, ...TUTTI]) { const costi = R.ultiPer(id).map(u => D.ulti[u].energia); assert.equal(new Set(costi).size, costi.length, id); }
  const insieme = Object.values(D.ulti).filter(u => !u.di).map(u => u.energia);
  assert.equal(new Set(insieme).size, insieme.length);
  for (const id of Object.keys(D.ulti).filter(id => !D.ulti[id].di)) { const { s } = scontro([]); s.ulti = id; assert.equal(R.energiaMassima(s), D.ulti[D.ulti[id].torna ?? id].energia); }
  const { s } = scontro([]); s.ulti = 'adesso'; s.energia = D.ulti.adesso.energia - 1;
  const { skill, bersaglio } = R.sceltaAutomatica(s);
  R.esegui(s, skill, bersaglio);
  assert.equal(s.energia, D.ulti.adesso.energia, 'non va oltre');
});
test('un salvataggio della versione 40 tiene l\'energia, ma non più di quella che serve adesso', () => {
  const p = progressi(); p.proprie = { fuochista: 'catasta' };
  for (const id of ['chierica', 'fuochista']) R.scegliRecluta(p, id);
  const s = R.iniziaRun(p, 3), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  v.versione = 40; v.run.energia = 100;
  for (const e of v.run.eroi) if (e.ulti) Object.assign(e, { energia: 100, energiaMassima: 100 });
  const { run } = R.leggiSalvataggio(JSON.stringify(v));
  assert.equal(run.energia, D.ulti.fuocoIncrociato.energia);
  for (const e of run.eroi.filter(e => e.ulti && e.id !== 'assassino')) assert.deepEqual([e.energia, e.energiaMassima], [Math.min(100, D.ulti[e.ulti].energia), D.ulti[e.ulti].energia], e.id);
});
test('+100% di critico: quello che passa il 100% diventa danno critico, solo per chi lo converte', () => {
  const colpo = (critico, eccesso) => {
    const { s, assassino, n } = scontro(['assassino'], { quanti: 1, proprie: { assassino: 'lamaNelBuio' } });
    Object.assign(assassino, { critico, eccesso });
    const [e] = R.lanciaUlti(s, 'lamaNelBuio', n.id).filter(e => e.tipo === 'danno');
    assert.ok(e.critico);
    return e.valore;
  }, base = colpo(0, 0), molt = DATI.generali.critMoltiplicatore;
  assert.equal(colpo(0.6, 0), base, 'senza Sovratempra non cambia niente');
  assert.equal(colpo(0, 1), base, 'giusto 100%: niente da convertire');
  vicino(colpo(0.6, 1), base * (molt + 0.6) / molt);
});
test('Auto usa ogni ulti insieme', () => {
  const usate = new Set();
  for (const id of R.ultiInDue) for (let seme = 1; seme < 12 && !usate.has(id); seme++) {
    const { s } = scontro(per(id));
    s.seme = seme;
    if (D.ulti[id].bersaglio === 'party') for (const e of s.eroi) e.pv = 350;
    if (dellaGilda(id)) for (const e of s.eroi) if (![D.ulti[id].di, D.ulti[id].con].includes(e.id)) e.energia = 0;
    const u = R.ultiAutomatica(s);
    if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); usate.add(u.ulti); }
  }
  assert.deepEqual(R.ultiInDue.filter(id => !usate.has(id)), []);
});
