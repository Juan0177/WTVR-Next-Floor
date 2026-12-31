// Prove dei livelli del party e del gear di zona in zona: node --test prove/livelli.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
const { primaDeiLivelli, tappa } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali, L = G.livelli, REGIONI = Object.keys(DATI.regioni), MASSIMO = Math.max(...REGIONI.map(id => DATI.regioni[id].livelloMassimo || 1));
const V5 = '{"versione":5,"progressi":{"oro":95,"essenza":20,"nodi":["marchioDoppio"],"ripartenza":null,"reclute":["chierica","pietra"],"healer":"chierica","tank":"pietra","vinti":{"guardiano":0,"re":1,"capomastro":0,"colosso":1,"beniamino":0,"campionessa":0},"completate":{"cripta":2,"fucina":1,"arena":0},"gear":{"spada":3,"corazza":2,"arco":3,"mantello":1,"bastone":2,"veste":2,"pugni":1,"lastra":0,"cannone":0,"zannaRe":1,"veloRe":0,"arcoOttone":0,"piastra":1,"vesteBrace":0,"lamaCampionessa":0,"mantoApplausi":0,"scettroTrionfo":0,"cuoreMarmo":0},"equip":{"lui":{"arma":"spada","armatura":"piastra"},"lei":{"arma":"arco","armatura":"mantello"},"chierica":{"arma":"bastone","armatura":"veste"},"pietra":{"arma":"pugni","armatura":"lastra"}}},"run":{"seme":-2087330590,"regione":"arena","piano":2,"gruppo":0,"buff":["giaPronto"],"potenziati":[],"offerta":[],"ripartenza":null,"roundPrecedenti":3,"contatore":5,"nemici":[{"id":"n3","tipo":"gladiatore","lato":"nemici","evocato":false,"lettera":null,"pv":55,"pvMax":160,"attacco":24,"velocita":90,"marchiato":1,"sbilanciato":0,"fuoco":0,"calore":0,"inCarica":false,"faseDue":false,"turni":1,"mira":"lei","sfida":0,"attesa":55.55555555555557},{"id":"n4","tipo":"reziario","lato":"nemici","evocato":false,"lettera":null,"pv":119,"pvMax":132,"attacco":19.200000000000003,"velocita":105,"marchiato":0,"sbilanciato":0,"fuoco":0,"calore":0,"inCarica":false,"faseDue":false,"turni":1,"mira":"chierica","sfida":0,"attesa":23.809523809523824},{"id":"n5","tipo":"araldo","lato":"nemici","evocato":false,"lettera":null,"pv":68,"pvMax":84,"attacco":14.4,"velocita":100,"marchiato":0,"sbilanciato":0,"fuoco":0,"calore":0,"inCarica":false,"faseDue":false,"turni":1,"mira":"lei","sfida":0,"attesa":33.33333333333334}],"punti":2,"energia":100,"intesa":2,"basePotenziata":false,"tempo":166.66666666666666,"attore":"lei","fase":"azione","favore":0,"reazione":0,"noia":0,"bis":false,"nodi":["marchioDoppio"],"vinti":{"guardiano":0,"re":1,"capomastro":0,"colosso":1,"beniamino":0,"campionessa":0},"completate":{"cripta":2,"fucina":1,"arena":0},"uniciPresi":["zannaRe","piastra"],"guadagni":{"oroNemici":10,"oroPiani":12,"oroUnici":0,"essenzaCapi":0,"essenzaBuff":0,"pezzo":null},"incassato":{"oro":0,"essenza":0},"eroi":[{"id":"lui","tipo":"lui","lato":"eroi","pv":104,"pvMax":150,"guardia":1,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"ultima":"affondo","attacco":26,"velocita":100,"energiaBase":0,"intesaIniziale":1,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":68.33333333333334,"pvPrima":75},{"id":"lei","tipo":"lei","lato":"eroi","pv":62,"pvMax":88,"guardia":0,"copertura":1,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"ultima":"marchio","attacco":21,"velocita":120,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":0,"pvPrima":88},{"id":"chierica","tipo":"chierica","lato":"eroi","pv":95,"pvMax":95,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"ultima":"luce","attacco":13,"velocita":105,"energiaBase":0,"intesaIniziale":0,"curaLuce":3,"scudoMassimo":8,"riflesso":0,"attesa":23.809523809523824,"pvPrima":95},{"id":"pietra","tipo":"pietra","lato":"eroi","pv":130,"pvMax":130,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":2,"ultima":"pugno","attacco":10,"velocita":85,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":5,"attesa":68.62745098039215,"pvPrima":130}],"secondaVitaUsata":false}}';

// Progressi di chi ha finito le prime regioni
function progressi(finite = 1, cambia = () => {}) {
  const p = R.nuoviProgressi();
  for (const id of REGIONI.slice(0, finite)) p.completate[id] = p.vinti[DATI.regioni[id].capo] = 1;
  p.oro = 9999;
  cambia(p);
  return p;
}
function vinci(s) {
  const eventi = [];
  while (s.fase === 'avanza' || s.fase === 'azione') {
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    for (const n of R.vivi(s.nemici)) n.pv = 1;
    eventi.push(...(s.fase === 'azione' ? R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id) : R.avanza(s)));
  }
  return eventi;
}
const prosegui = s => { if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); };
const cresciuto = (n, livello) => Math.round(n * (1 + L.crescita * (livello - 1)));

const SKILL = Object.entries(DATI.personaggi).flatMap(([id, d]) => d.skill.map(k => [id, k]));
const ricco = p => { p.materiali = { medaglie: 99999, pergamene: 99999 }; };
const alLivello = (p, n) => { for (const id of Object.keys(p.livelli)) p.livelli[id] = n; return p; };

test('torre: medaglie e pergamene solo la prima volta che si supera un piano, anche perdendo', () => {
  let p = R.nuoviProgressi(), s = R.iniziaRun(p, 1);
  vinci(s); R.incassa(p, s);
  assert.deepEqual([s.trovati, p.materiali, p.scalati.cripta], [null, { medaglie: 0, pergamene: 0 }, 1], 'nella Cripta non ce ne sono');
  p = progressi(1); s = R.iniziaRun(p, 1, false, 'fucina');
  const M = DATI.regioni.fucina.materiali;
  vinci(s);
  assert.deepEqual(s.trovati, M);
  R.incassa(p, s); R.incassa(p, s);
  assert.deepEqual([p.materiali, p.scalati.fucina], [M, 1], 'incassare due volte non li raddoppia');
  s = R.iniziaRun(p, 2, false, 'fucina');
  vinci(s);
  assert.equal(s.trovati, null);
  prosegui(s); vinci(s);
  assert.deepEqual(s.trovati, M, 'il piano 2 è nuovo');
  R.incassa(p, s);
  assert.equal(p.materiali.medaglie, 2 * M.medaglie);
  while (s.fase !== 'vittoria') { prosegui(s); vinci(s); }
  R.incassa(p, s);
  const tutti = DATI.regioni.fucina.piani.reduce((t, _, i) => t + R.materialiPiano('fucina', i + 1).medaglie, 0);
  assert.deepEqual([p.materiali.medaglie, p.scalati.fucina], [tutti, 10]);
  s = R.iniziaRun(p, 3, false, 'fucina');
  while (s.fase !== 'vittoria') { vinci(s); prosegui(s); }
  R.incassa(p, s);
  assert.equal(p.materiali.medaglie, tutti, 'rifarla non ne dà altri');
});

test('livelli: ognuno il suo, si paga in medaglie e ci si ferma al massimo delle regioni aperte', () => {
  const p = progressi(1);
  assert.deepEqual(R.prossimoLivelloEroe(R.nuoviProgressi(), 'lui'), { livello: 2, costo: { medaglie: L.costi[0] }, blocco: 'cripta' });
  assert.equal(R.prossimoLivelloEroe(p, 'lui').blocco, 'materiali');
  assert.equal(R.alzaEroe(p, 'lui'), false);
  p.materiali.medaglie = L.costi[0];
  assert.ok(R.alzaEroe(p, 'lui'));
  assert.deepEqual([p.livelli.lui, p.livelli.lei, p.materiali.medaglie], [2, 1, 0]);
  assert.equal(R.statistiche(p, 'lui').attacco, cresciuto(DATI.personaggi.lui.attacco, 2));
  assert.equal(R.statistiche(p, 'lei').attacco, DATI.personaggi.lei.attacco);
  assert.equal(R.statistiche(p, 'lei', 2).attacco, cresciuto(DATI.personaggi.lei.attacco, 2), 'anteprima di un livello');
  ricco(p);
  while (R.alzaEroe(p, 'lui'));
  assert.deepEqual([p.livelli.lui, R.prossimoLivelloEroe(p, 'lui').blocco], [5, 'fucina']);
  const q = progressi(REGIONI.length, ricco);
  while (R.alzaEroe(q, 'lui'));
  assert.deepEqual([q.livelli.lui, R.prossimoLivelloEroe(q, 'lui')], [MASSIMO, null]);
  assert.equal(R.alzaEroe(q, 'pietra'), false, 'chi non si è ancora unito non sale');
});

test('livelli delle skill: si pagano in pergamene, al massimo metà del livello del personaggio', () => {
  const p = progressi(REGIONI.length, q => { q.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista'); ricco(q); });
  assert.equal(R.prossimoLivelloSkill(p, 'lui', 'fendente').blocco, 'livello');
  alLivello(p, 9);
  while (R.alzaSkill(p, 'lui', 'fendente'));
  assert.deepEqual([R.livelloSkill(p, 'lui', 'fendente'), R.livelloSkill(p, 'lui', 'affondo')], [4, 1]);
  assert.equal(p.materiali.pergamene, 99999 - G.livelliSkill.costi.slice(0, 3).reduce((a, b) => a + b));
  p.materiali.pergamene = 0; p.livelli.lui = MASSIMO;
  assert.equal(R.prossimoLivelloSkill(p, 'lui', 'fendente').blocco, 'materiali');
  ricco(p); alLivello(p, MASSIMO);
  for (const [id, k] of SKILL) { while (R.alzaSkill(p, id, k)); assert.equal(R.livelloSkill(p, id, k), R.massimoSkill(MASSIMO), k); assert.equal(R.prossimoLivelloSkill(p, id, k), null); }
  assert.deepEqual([R.livelloSkill(p, 'lui', 'guardia'), R.prossimoLivelloSkill(p, 'lui', 'fuocoIncrociato'), R.prossimoLivelloSkill(p, 'lui', 'freccia')], [1, null, null]);
});

test('ogni skill rende di più salendo di livello, e una difesa non toglie mai tutto', () => {
  const alta = 1 + G.livelliSkill.crescita * 9;
  for (const [id, k] of SKILL) {
    const p = alLivello(progressi(REGIONI.length), 20), q = JSON.parse(JSON.stringify(p));
    q.livelliSkill[k] = 10;
    const [a, b] = [p, q].map(x => { const s = R.runDiProva(x, id); return [R.valoriSkill(s, id, k), s]; });
    const numeri = v => ['danno', 'cura', 'curaGrave', 'percento', 'percentoRiduce', 'dannoBrace'].map(c => v[c] || 0);
    assert.ok(numeri(a[0]).some((n, i) => numeri(b[0])[i] > n), k);
    if (a[0].danno && k !== 'fiammata') assert.ok(Math.abs(b[0].danno / a[0].danno - alta) < 0.05, k);
    for (const c of ['percento', 'percentoRiduce']) if (['granito', 'provocazione', 'agguato'].includes(k)) assert.ok((b[0][c] || 0) < 100, k);
    assert.equal(R.piuSkill(b[1], k), alta);
  }
});

test('chi si unisce arriva al livello più basso tra John e Jane', () => {
  const p = progressi(1, q => { q.gear.zannaRe = 1; q.livelli.lui = 4; q.livelli.lei = 3; });
  assert.equal(R.livelloEroe(p, 'chierica'), 3, 'si legge già prima che arrivi');
  assert.ok(R.accogli(p, 'chierica'));
  p.livelli.lei = 5;
  assert.equal(p.livelli.chierica, 3);
});

test('salvataggio: livelli e materiali restano, quelli impossibili si rifiutano', () => {
  const p = progressi(2, q => { ricco(q); q.livelli.lui = 6; q.livelliSkill.affondo = 3; q.scalati.arena = 4; }), run = R.iniziaRun(p, 1, false, 'arena'), testo = R.scriviSalvataggio(p, {}, run), letto = R.leggiSalvataggio(testo);
  assert.deepEqual([letto.progressi, letto.run], [p, run]);
  for (const rovina of [v => { v.livelli.lui = MASSIMO + 1; }, v => { v.livelliSkill.affondo = 4; }, v => { v.materiali.medaglie = -1; }, v => { v.scalati.arena = 11; }]) {
    const rotto = JSON.parse(testo);
    rovina(rotto.progressi);
    assert.equal(R.leggiSalvataggio(JSON.stringify(rotto)), null);
  }
});

test('salvataggio della versione 22: nessuno perde livelli, e le pergamene dei piani già superati arrivano', () => {
  const p = progressi(2, q => { q.vinti.beniamino = 1; q.reclute = ['chierica']; q.healer = 'chierica'; }), v = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 1, false, 'arena')));
  primaDeiLivelli(DATI, v).versione = 22;
  for (const x of [v.progressi, v.run]) { x.esperienza = 23; for (const k of ['livelli', 'livelliSkill', 'materiali', 'scalati', 'trovati']) delete x[k]; }
  Object.assign(v.run, { livello: 8, saliti: 0 });
  for (const e of v.run.eroi) delete e.livello;
  for (const k of ['medaglie', 'pergamene']) { delete v.run.guadagni[k]; delete v.run.incassato[k]; }
  v.run.guadagni.esperienza = 0;
  const { progressi: q, run, convertito } = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(convertito && run);
  assert.ok(Object.values(q.livelli).every(n => n === 8), 'anche chi non si è ancora unito');
  assert.deepEqual([q.scalati.cripta, q.scalati.fucina, q.scalati.arena, q.scalati.castello], [10, 10, 5, 0]);
  const quante = (id, n) => Array.from({ length: n }, (_, i) => R.materialiPiano(id, i + 1).pergamene).reduce((a, b) => a + b);
  assert.deepEqual(q.materiali, { medaglie: 0, pergamene: quante('fucina', 10) + quante('arena', 5) });
  assert.deepEqual([run.eroi[0].livello, 'esperienza' in run, run.guadagni.medaglie], [8, false, 0]);
});

test('livelli: crescono cure, scudi, fuoco e buff', () => {
  const p = progressi(1, p => { p.gear.zannaRe = 1; assert.ok(R.accogli(p, 'chierica')); });
  const s = R.nuovaRun(1, p, false, 'fucina'), alto = R.nuovaRun(1, alLivello(JSON.parse(JSON.stringify(p)), 5), false, 'fucina');
  for (const [skill, k] of [['cura', 'cura'], ['cura', 'curaGrave'], ['luce', 'cura']]) assert.equal(R.valoriSkill(alto, 'chierica', skill)[k], cresciuto(R.valoriSkill(s, 'chierica', skill)[k], 5));
  assert.equal(R.valoriPassiva(alto, 'chierica', 'grazia').massimo, cresciuto(DATI.passive.grazia.massimo, 5));
  const { fissi } = DATI.regioni.fucina;
  p.completate.cripta = 0;                  // con i numeri della zona
  assert.deepEqual([R.fuocoDanno(R.nuovaRun(1, p)), R.fuocoDanno(s), R.fuocoDanno(alto)], [G.fuocoDanno, G.fuocoDanno * fissi, cresciuto(G.fuocoDanno * fissi, 5)]);
  assert.equal(R.valoriBuff(alto, 'scorie').danno, cresciuto(DATI.buff.scorie.danno * fissi, 5));
});

test('negozio: il gear di ogni zona arriva finendo quella prima e si compra un livello alla volta', () => {
  for (const id of Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale && DATI.personaggi[DATI.gear[id].per].ruolo === 'protagonista')) {
    for (const [finite, massimo, scontati] of [[0, 3, 0], [1, 5, 3], [2, 10, 5]]) {   // scontati: i livelli delle tappe prima dell'ultima aperta
      const p = progressi(finite);
      for (let n = 1; n <= massimo; n++) {
        const prima = p.oro, superato = n <= scontati, prezzo = Math.round(DATI.gear[id].livelli[n - 1].prezzo * (superato ? 1 - G.scontoSuperati : 1));
        assert.equal(R.livelloInVendita(p, id), n, 'non si salta nessun livello');
        assert.deepEqual([R.prossimoLivello(p, id).prezzo, R.prossimoLivello(p, id).sconto > 0], [prezzo, superato]);
        assert.ok(R.compra(p, id));
        assert.deepEqual([p.gear[id], prima - p.oro], [n, prezzo]);
      }
      assert.equal(R.compra(p, id), false);
      assert.ok(!('dopo' in R.effettiGear(id, massimo)) && !('prezzo' in R.effettiGear(id, massimo)));
      assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)).progressi.gear[id], massimo);
    }
  }
});

test('negozio: i pezzi unici si rinforzano solo dopo averli trovati, un livello alla volta', () => {
  const p = progressi(2);
  assert.equal(R.compra(p, 'zannaRe'), false);
  p.gear.zannaRe = 1;
  assert.ok(R.equipaggia(p, 'zannaRe'));
  p.substat = null;                           // conta solo il pezzo: le substat sono in prove/substat.js
  for (let n = 2; n <= 10; n++) {
    assert.ok(R.compra(p, 'zannaRe'));
    assert.equal(p.gear.zannaRe, n);
    assert.equal(R.statistiche(p, 'lui').attacco, DATI.personaggi.lui.attacco + DATI.gear.zannaRe.livelli[n - 1].attacco);
  }
  assert.equal(R.compra(p, 'zannaRe'), false);
});

test('crescita: con le armi nuove e i livelli il danno triplica a ogni zona', () => {
  const p = progressi(2), attacco = (gear, livello) => { p.gear.spada = tappa(DATI, 'spada', gear); p.livelli.lui = livello; return R.statistiche(p, 'lui').attacco; };
  const zone = [attacco(2, 1), attacco(3, 5), attacco(4, 10)];
  for (let i = 1; i < 3; i++) assert.ok(zone[i] / zone[i - 1] > 2.7 && zone[i] / zone[i - 1] < 3.3, zone.join());
});

test('testi dei livelli e dei nuovi effetti in tutte e due le lingue', () => {
  for (const lingua of Object.values(TESTI)) {
    for (const k of ['gearNuovo', 'scontato']) assert.ok(lingua.villaggio[k]);
    for (const k of R.MATERIALI) assert.ok(lingua.materiali[k] && lingua.materiali.quanti[k].includes('{numero}'));
    for (const id of Object.keys(DATI.gear)) for (let l = 1; l <= DATI.gear[id].livelli.length; l++) for (const k of Object.keys(R.effettiGear(id, l))) assert.ok(lingua.effettiGear[k], k);
  }
});

test('salvataggio della versione 5: il vecchio livello 3 diventa il 4, cioè il 10 di adesso, chi ha finito la Fucina è al livello 5, la run riprende', () => {
  const vecchio = JSON.parse(V5), letto = R.leggiSalvataggio(V5), { progressi: p, run } = letto;
  assert.equal(vecchio.versione, 5);
  assert.ok(letto.convertito && run);
  assert.deepEqual([p.oro, p.nodi, p.equip.lui], [vecchio.progressi.oro, [], vecchio.progressi.equip.lui]);
  assert.deepEqual([p.gear.spada, p.gear.corazza, p.gear.arco, p.gear.mantello, p.gear.zannaRe], [['spada', 4], ['corazza', 2], ['arco', 4], ['mantello', 1], ['zannaRe', 1]].map(([id, n]) => tappa(DATI, id, n)));
  assert.deepEqual([p.livelli.lui, run.eroi[0].livello], [5, 5]);
  for (const [i, e] of vecchio.run.eroi.entries()) {
    const { vita, attacco } = R.statistiche({ ...p, substat: null }, e.id);   // le substat arrivano dalla prossima run
    assert.deepEqual([run.eroi[i].pvMax, run.eroi[i].attacco], [vita, attacco]);
    assert.ok(Math.abs(run.eroi[i].pv / run.eroi[i].pvMax - e.pv / e.pvMax) < 0.01);
  }
  const { piani, forza } = DATI.regioni.arena, { gruppi, torre = { vita: 1, danno: 1 } } = piani[run.piano - 1], gruppo = gruppi[run.gruppo];
  for (const [i, n] of run.nemici.entries()) {
    assert.ok(Math.abs(n.pvMax - DATI.nemici[n.tipo].vita * gruppo.vita * forza.vita * torre.vita) <= 1);
    assert.equal(n.attacco, DATI.nemici[n.tipo].attacco * (gruppo.danno * forza.danno * torre.danno));
    assert.ok(Math.abs(n.pv / n.pvMax - vecchio.run.nemici[i].pv / vecchio.run.nemici[i].pvMax) < 0.01);
  }
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run)).run, run);
  while (run.fase !== 'vittoria') { vinci(run); prosegui(run); }
  // chi non aveva ancora finito la Fucina parte dal livello 1
  vecchio.progressi.completate.fucina = 0; vecchio.run = null;
  assert.equal(R.leggiSalvataggio(JSON.stringify(vecchio)).progressi.livelli.lui, 1);
});

// Esperienza: i nemici della torre alzano chi è in squadra, fino al livello massimo della regione
const primoPiano = (p, regione) => { const s = R.iniziaRun(p, 3, false, regione); vinci(s); return s; };

test('esperienza: ogni nemico sconfitto nella torre la dà a tutta la squadra, e chi arriva alla soglia sale', () => {
  const p = progressi(1, q => { q.reclute = ['chierica']; }), s = primoPiano(p, 'fucina');   // la Sacerdotessa resta al villaggio
  const quanta = DATI.regioni.fucina.piani[0].gruppi[s.gruppo].nemici.length * L.esperienza.nemico;
  assert.equal(s.guadagni.esperienza, quanta);
  R.incassa(p, s); R.incassa(p, s);
  assert.deepEqual([p.esperienza.lui, p.esperienza.lei, p.esperienza.chierica], [quanta, quanta, 0], 'si incassa una volta sola');
  assert.deepEqual(R.versoLivello(p, 'lui'), { adesso: quanta, soglia: L.soglie[0] });
  p.esperienza.lui = L.soglie[0] - quanta;
  const prima = R.statistiche(p, 'lui').attacco, t = primoPiano(p, 'fucina');
  R.incassa(p, t);
  assert.deepEqual([t.saliti, p.livelli.lui, p.livelli.lei, p.esperienza.lui], [[{ id: 'lui', livello: 2 }], 2, 1, 0]);
  assert.equal(t.eroi[0].attacco, cresciuto(prima, 2), 'sale subito, durante la run');
});

test('esperienza: ogni regione ha il suo livello massimo, e lì non se ne accumula', () => {
  for (const [regione, livello] of [['cripta', 1], ['fucina', 5], ['arena', 10]]) {
    const p = alLivello(progressi(REGIONI.length), livello), s = primoPiano(p, regione);
    for (const e of s.eroi) assert.deepEqual([e.livello, e.esperienza], [livello, 0], regione);
    R.incassa(p, s);
    assert.deepEqual([p.livelli.lui, p.esperienza.lui], [livello, 0], regione);
  }
  const q = progressi(1);
  q.esperienza.lui = 9999;
  R.incassa(q, primoPiano(q, 'fucina'));
  assert.deepEqual([q.livelli.lui, q.esperienza.lui], [5, 0]);
});

test('esperienza: chi perde tiene quella dei nemici già sconfitti, e chi intanto sale con le medaglie non la perde', () => {
  const p = progressi(1), s = R.iniziaRun(p, 3, false, 'fucina');
  s.guadagni.esperienza = 4; for (const e of s.eroi) { e.esperienza = 4; e.pv = 1; }
  R.incassa(p, s);
  p.materiali.medaglie = L.costi[0];
  assert.ok(R.alzaEroe(p, 'lui'));
  for (let i = 0; i < 500 && s.fase !== 'sconfitta'; i++) { for (const e of s.eroi) { e.pv = Math.min(e.pv, 1); e.scudo = 0; } if (s.fase === 'avanza') R.avanza(s); else R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); }
  assert.equal(s.fase, 'sconfitta');
  R.incassa(p, s);
  assert.deepEqual([p.livelli.lui, p.livelli.lei, p.esperienza.lui], [2, 1, s.guadagni.esperienza]);
});

test('salvataggio della versione 24: la run in corso resta, senza esperienza', () => {
  const p = progressi(2), v = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 1, false, 'arena')));
  primaDeiLivelli(DATI, v).versione = 24;
  delete v.progressi.esperienza; delete v.run.saliti; delete v.run.guadagni.esperienza; delete v.run.incassato.esperienza;
  for (const e of v.run.eroi) delete e.esperienza;
  const { progressi: q, run } = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(run);
  assert.deepEqual([q.esperienza.lui, run.eroi[0].esperienza, run.saliti], [0, 0, []]);
});
