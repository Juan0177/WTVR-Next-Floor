// Prove dei livelli del party e del gear di zona in zona: node --test prove/livelli.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali, L = G.livelli, REGIONI = Object.keys(DATI.regioni);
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
    eventi.push(...(s.fase === 'azione' ? R.esegui(s, DATI.personaggi[s.attore].skill[0], R.vivi(s.nemici)[0].id) : R.avanza(s)));
  }
  return eventi;
}
const prosegui = s => { if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); };
const cresciuto = (n, livello) => Math.round(n * (1 + L.crescita * (livello - 1)));

test('esperienza: niente nella Cripta, dalla Fucina in poi si sale a fine piano', () => {
  let p = R.nuoviProgressi(), s = R.iniziaRun(p, 1);
  vinci(s);
  assert.deepEqual([s.esperienza, s.livello, s.saliti], [0, 1, 0]);
  p = progressi(1); s = R.iniziaRun(p, 1, false, 'fucina');
  const base = R.statistiche(p, 'lui');
  assert.equal(vinci(s).some(e => e.tipo === 'livello'), false);
  assert.deepEqual([s.esperienza, s.livello], [L.piano, 1]);
  prosegui(s);
  const eventi = vinci(s), lui = s.eroi[0];
  assert.deepEqual(eventi.filter(e => e.tipo === 'livello'), [{ tipo: 'livello', livello: 2 }]);
  assert.deepEqual([s.livello, s.saliti, lui.pvMax, lui.attacco], [2, 1, cresciuto(base.vita, 2), cresciuto(base.attacco, 2)]);
  R.incassa(p, s); R.incassa(p, s);
  assert.equal(p.esperienza, 2 * L.piano, 'incassare due volte non la raddoppia');
  assert.deepEqual([R.livelloParty(p), R.statistiche(p, 'lui').attacco], [2, lui.attacco]);
});

test('esperienza: ogni regione ha il suo livello massimo, e resta anche perdendo', () => {
  const p = progressi(2), massimi = { fucina: 5, arena: 10 };
  for (const [id, massimo] of Object.entries(massimi)) {
    for (let k = 0; k < 4; k++) {
      const s = R.iniziaRun(p, k, false, id);
      while (s.fase !== 'vittoria') { vinci(s); prosegui(s); }
      R.incassa(p, s);
    }
    assert.equal(R.livelloParty(p), massimo);
    assert.equal(p.esperienza, L.soglie[massimo - 2], 'oltre il massimo non si accumula');
  }
  assert.equal(R.mancaLivello(p), 0);
  const s = R.iniziaRun(p, 9, false, 'fucina');
  vinci(s);
  assert.equal(s.livello, 10, 'tornando indietro non si perde nulla');
  const q = progressi(1), r = R.iniziaRun(q, 1, false, 'fucina');
  for (let k = 0; k < 2; k++) { vinci(r); prosegui(r); }
  while (r.fase !== 'sconfitta') { for (const e of R.vivi(r.eroi)) e.pv = 1; if (r.fase === 'azione') R.esegui(r, DATI.personaggi[r.attore].skill[0], R.vivi(r.nemici)[0].id); else R.avanza(r); }
  R.incassa(q, r);
  assert.equal(R.livelloParty(q), 2);
});

test('esperienza: quanta ne manca, solo per i livelli già raggiungibili', () => {
  assert.equal(R.mancaLivello(R.nuoviProgressi()), 0);
  assert.equal(R.mancaLivello(progressi(1)), L.soglie[0]);
  assert.equal(R.mancaLivello(progressi(1, p => { p.esperienza = L.soglie[3]; })), 0, 'il livello 6 si prende nell\'Arena');
  assert.equal(R.mancaLivello(progressi(2, p => { p.esperienza = L.soglie[3]; })), L.soglie[4] - L.soglie[3]);
});

test('livelli: crescono cure, scudi, fuoco e buff; una caduta non rialza nessuno', () => {
  const p = progressi(1, p => { p.gear.zannaRe = 1; assert.ok(R.accogli(p, 'chierica')); });
  const s = R.nuovaRun(1, p, false, 'fucina'), alto = R.nuovaRun(1, { ...p, esperienza: L.soglie[3] }, false, 'fucina');
  for (const [skill, k] of [['cura', 'cura'], ['cura', 'curaGrave'], ['luce', 'cura']]) assert.equal(R.valoriSkill(alto, 'chierica', skill)[k], cresciuto(R.valoriSkill(s, 'chierica', skill)[k], 5));
  assert.equal(R.valoriPassiva(alto, 'chierica', 'grazia').massimo, cresciuto(DATI.passive.grazia.massimo, 5));
  const { fissi } = DATI.regioni.fucina;
  assert.deepEqual([R.fuocoDanno(R.nuovaRun(1, p)), R.fuocoDanno(s), R.fuocoDanno(alto)], [G.fuocoDanno, G.fuocoDanno * fissi, cresciuto(G.fuocoDanno * fissi, 5)]);
  assert.equal(R.valoriBuff(alto, 'scorie').danno, cresciuto(DATI.buff.scorie.danno * fissi, 5));
  s.esperienza = L.soglie[0] - 1; s.eroi[1].pv = 0;
  s.buff = [];
  const [n] = s.nemici; s.nemici = [Object.assign(n, { pv: 1 })]; s.fase = 'azione'; s.attore = 'lui';
  const eventi = R.esegui(s, 'fendente', n.id), sale = eventi.findIndex(e => e.tipo === 'livello');
  assert.ok(sale >= 0 && s.eroi[1].pvMax > R.statistiche(p, 'lei').vita);
  assert.ok(!eventi.slice(0, sale).some(e => e.id === 'lei'));
});

test('negozio: il gear di ogni zona arriva finendo quella prima e si compra un livello alla volta', () => {
  for (const id of Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale && DATI.personaggi[DATI.gear[id].per].ruolo === 'protagonista')) {
    for (const [finite, massimo] of [[0, 2], [1, 3], [2, 4]]) {
      const p = progressi(finite);
      for (let n = 1; n <= massimo; n++) {
        const prima = p.oro, superato = finite > 0 && n < massimo, prezzo = DATI.gear[id].livelli[n - 1].prezzo * (superato ? 1 - G.scontoSuperati : 1);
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
  for (const n of [2, 3]) {
    assert.ok(R.compra(p, 'zannaRe'));
    assert.equal(p.gear.zannaRe, n);
    assert.equal(R.statistiche(p, 'lui').attacco, DATI.personaggi.lui.attacco + DATI.gear.zannaRe.livelli[n - 1].attacco);
  }
  assert.equal(R.compra(p, 'zannaRe'), false);
});

test('crescita: con le armi nuove e i livelli il danno triplica a ogni zona', () => {
  const p = progressi(2), attacco = (gear, livello) => { p.gear.spada = gear; p.esperienza = livello > 1 ? L.soglie[livello - 2] : 0; return R.statistiche(p, 'lui').attacco; };
  const zone = [attacco(2, 1), attacco(3, 5), attacco(4, 10)];
  for (let i = 1; i < 3; i++) assert.ok(zone[i] / zone[i - 1] > 2.7 && zone[i] / zone[i - 1] < 3.3, zone.join());
});

test('testi dei livelli e dei nuovi effetti in tutte e due le lingue', () => {
  for (const lingua of Object.values(TESTI)) {
    assert.ok(lingua.ui.livelloSu.includes('{livello}'));
    for (const k of ['party', 'esperienza', 'gearNuovo', 'scontato']) assert.ok(lingua.villaggio[k]);
    for (const id of Object.keys(DATI.gear)) for (let l = 1; l <= DATI.gear[id].livelli.length; l++) for (const k of Object.keys(R.effettiGear(id, l))) assert.ok(lingua.effettiGear[k], k);
  }
});

test('salvataggio della versione 5: il vecchio livello 3 diventa il 4, chi ha finito la Fucina è al livello 5, la run riprende', () => {
  const vecchio = JSON.parse(V5), letto = R.leggiSalvataggio(V5), { progressi: p, run } = letto;
  assert.equal(vecchio.versione, 5);
  assert.ok(letto.convertito && run);
  assert.deepEqual([p.oro, p.nodi, p.equip.lui], [vecchio.progressi.oro, [], vecchio.progressi.equip.lui]);
  assert.deepEqual([p.gear.spada, p.gear.corazza, p.gear.arco, p.gear.mantello, p.gear.zannaRe], [4, 2, 4, 1, 1]);
  assert.deepEqual([R.livelloParty(p), run.livello, run.esperienza, run.saliti], [5, 5, p.esperienza, 0]);
  for (const [i, e] of vecchio.run.eroi.entries()) {
    assert.equal(run.eroi[i].pvMax, R.statistiche(p, e.id).vita);
    assert.equal(run.eroi[i].attacco, R.statistiche(p, e.id).attacco);
    assert.ok(Math.abs(run.eroi[i].pv / run.eroi[i].pvMax - e.pv / e.pvMax) < 0.01);
  }
  const { piani, forza } = DATI.regioni.arena, gruppo = piani[run.piano - 1].gruppi[run.gruppo];
  for (const [i, n] of run.nemici.entries()) {
    assert.deepEqual([n.pvMax, n.attacco], [Math.round(DATI.nemici[n.tipo].vita * (gruppo.vita * forza.vita)), DATI.nemici[n.tipo].attacco * (gruppo.danno * forza.danno)]);
    assert.ok(Math.abs(n.pv / n.pvMax - vecchio.run.nemici[i].pv / vecchio.run.nemici[i].pvMax) < 0.01);
  }
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run)).run, run);
  while (run.fase !== 'vittoria') { vinci(run); prosegui(run); }
  assert.ok(run.livello > 5);
  // chi non aveva ancora finito la Fucina parte dal livello 1
  vecchio.progressi.completate.fucina = 0; vecchio.run = null;
  assert.equal(R.livelloParty(R.leggiSalvataggio(JSON.stringify(vecchio)).progressi), 1);
});
