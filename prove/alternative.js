// Prove delle ulti a scelta: come si aprono, dove si portano, e che cosa fa ognuna. node --test prove/alternative.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false });
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, G = DATI.gilda, TUTTI = Object.keys(G.personaggi), STORIA = Object.keys(DATI.personaggi).filter(id => R.ultiDi(id));
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, detto = '') => assert.ok(Math.abs(a - b) <= 1, `${detto} ${a} contro ${b}`);

function progressi({ finite = Object.keys(DATI.regioni), nodi = [] } = {}) {
  const p = R.nuoviProgressi();
  for (const id of finite) p.completate[id] = 1;
  p.reclute = [...STORIA]; p.nodi = nodi;
  return p;
}
// Uno scontro con i nemici fermi e forti. chi: i compagni della storia, o "gilda"
function scontro(chi, proprie = {}, { quanti = 3, ulti = 'fuocoIncrociato' } = {}) {
  const p = progressi({ nodi: Object.keys(DATI.nodi).filter(id => DATI.nodi[id].ulti) });
  Object.assign(p, { proprie, ulti });
  const s = chi === 'gilda' ? R.iniziaGilda(p, 7, 'cripta', TUTTI) : R.nuovaRun(7, p, false, 'cripta', 0, null, ['lui', 'lei', ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 1, mira: s.eroi[0].id, turni: 0, attesa: 300 }));
  for (const e of s.eroi) Object.assign(e, { critico: chi === 'gilda' ? -1 : e.critico, eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200 });
  Object.assign(s, { punti: 3, intesa: 0, energia: D.ulti[ulti].energia, fase: 'azione', attore: s.eroi[0].id });
  return { s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
function lancia(s, id, b) { const e = s.eroi.find(x => x.id === D.ulti[id].di); if (e) e.energia = D.ulti[id].massimo ?? D.ulti[id].energia; const ev = R.lanciaUlti(s, id, b?.id ?? null); assert.ok(ev, `${id}: ${R.bloccoUlti(s, id)}`); return ev; }
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && (!id || e.id === id)).reduce((t, e) => t + e.valore, 0);
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };

test('ogni compagno ha almeno due alternative, John e Jane sette ulti insieme', () => {
  for (const id of Object.keys(D.personaggi)) assert.ok(D.personaggi[id].ruolo === 'protagonista' ? R.ultiPer(id).length === 0 : R.ultiPer(id).length >= 3, id);
  assert.equal(Object.values(D.ulti).filter(u => !u.di).length, 7);
  for (const id of Object.keys(D.ulti)) if (!D.ulti[id].di && id !== 'fuocoIncrociato') assert.ok(Object.values(DATI.nodi).some(n => n.ulti === id), id);
  for (const [l, T] of Object.entries(TESTI)) for (const id of Object.keys(D.ulti)) assert.ok((T.ulti[id] || T.gilda.ulti[id]).testo, `${l} ${id}`);
});
test('le alternative si aprono finendo le zone, e una chiusa non si può scegliere', () => {
  const p = progressi({ finite: ['cripta'] });
  for (const id of STORIA) {
    const [prima, ...altre] = R.ultiPer(id);
    assert.deepEqual(R.ultiAperteDi(p, id), [prima], id);
    assert.equal(R.scegliPropria(p, id, altre[0]), false);
    p.completate[D.ulti[altre[0]].dopo] = 1;
    assert.ok(R.scegliPropria(p, id, altre[0]));
    assert.equal(R.propriaDi(p, id), altre[0]);
    p.completate[D.ulti[altre[0]].dopo] = 0;
    assert.equal(R.propriaDi(p, id), prima, 'chiusa di nuovo: torna la prima');
  }
  assert.equal(R.scegliPropria(p, 'chierica', 'frana'), false, 'non quella di un altro');
});
test('in campo c\'è solo quella scelta, e chi riparte dal guardiano ritrova la sua', () => {
  const p = progressi();
  R.scegliPropria(p, 'chierica', 'vespro');
  p.squadra = undefined; delete p.squadra;
  for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id);
  const s = R.iniziaRun(p, 3), c = s.eroi.find(e => e.id === 'chierica');
  assert.ok(c, 'è in squadra');
  assert.equal(R.ultiScelta(c), 'vespro');
  c.energia = D.ulti.vespro.energia;
  Object.assign(s, { fase: 'azione', attore: 'lui' });
  assert.equal(R.bloccoUlti(s, 'alba'), 'adesso');
  assert.equal(R.bloccoUlti(s, 'vespro'), null);
  Object.assign(s, { piano: 4, fase: 'buff', offerta: ['piuPunti'] });
  R.scegliBuff(s, 'piuPunti');
  for (const n of s.nemici) n.pv = 1;
  s.energia = 100; Object.assign(s, { fase: 'azione', attore: 'lui' });
  while (s.fase !== 'buff') { if (s.fase === 'avanza') R.avanza(s); else { for (const n of s.nemici) n.pv = Math.min(n.pv, 1); const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } }
  R.scegliBuff(s, s.offerta[0]);
  R.incassa(p, s);
  assert.ok(p.ripartenza);
  R.scegliPropria(p, 'chierica', 'litania');
  assert.equal(R.ultiScelta(R.iniziaRun(p, 4, true).eroi.find(e => e.id === 'chierica')), 'vespro');
  assert.equal(R.ultiScelta(R.iniziaRun(p, 4).eroi.find(e => e.id === 'chierica')), 'litania');
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi, p);
});
test('un salvataggio della versione 37 si legge, ognuno con la sua prima ulti', () => {
  const p = progressi(), s = R.iniziaRun(p, 3), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  v.versione = 37; delete v.progressi.proprie;
  for (const e of v.run.eroi) for (const k of ['ulti', 'vigila', 'cova', 'promessa']) delete e[k];
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.deepEqual(letto.progressi.proprie, {});
  for (const e of letto.run.eroi) assert.deepEqual([R.ultiScelta(e), e.vigila, e.cova, e.promessa], [R.ultiDi(e.id), 0, 0, 0], e.id);
});

test('Botta e risposta: sei colpi, un nemico alla volta, e la metà caduta non ferma gli altri', () => {
  const { s } = scontro([], {}, { ulti: 'bottaERisposta' }), ev = lancia(s, 'bottaERisposta'), colpi = ev.filter(e => e.tipo === 'danno');
  assert.equal(colpi.length, 6);
  for (const n of s.nemici) assert.equal(colpi.filter(c => c.id === n.id).length, 2, n.id);
});
test('Tutto o niente: ogni punto abilità la rende più forte, e li consuma tutti', () => {
  const con = punti => { const { s, n } = scontro([], {}, { ulti: 'tuttoONiente' }); s.punti = punti; const d = danni(lancia(s, 'tuttoONiente', n)); assert.equal(s.punti, 0); return d; }, { molt, perPunto } = DATI.ulti.tuttoONiente;
  vicino(con(3) / con(0) * 100, (molt + 3 * perPunto) / molt * 100);
});
test('Promessa da bambini: cura i due, e una volta sola chi cadrebbe resta in piedi', () => {
  const { s, lui, lei, chierica, n } = scontro(['chierica'], {}, { ulti: 'promessa' }), { curaCoppia, salva } = DATI.ulti.promessa;
  lui.pv = lei.pv = 100;
  lancia(s, 'promessa');
  for (const e of [lui, lei]) assert.equal(e.pv, 100 + 1000 * curaCoppia);
  s.energia = DATI.ulti.promessa.energia;
  assert.equal(R.bloccoUlti(s, 'promessa'), 'attivo', 'non si promette due volte');
  Object.assign(chierica, { pv: 10, scudo: 0 }); Object.assign(n, { mira: 'chierica', attacco: 5000 });
  assert.equal(agisce(s, n).filter(e => e.tipo === 'promessa').length, 1);
  assert.equal(chierica.pv, 1000 * salva);
  assert.ok(s.eroi.every(e => !e.promessa), 'vale per tutti insieme');
  Object.assign(n, { mira: 'chierica' });
  agisce(s, n);
  assert.equal(chierica.pv, 0);
});

test('Clara: Vespro dà uno scudo a tutti, Litania benedice tutti e dà punti', () => {
  let x = scontro(['chierica'], { chierica: 'vespro' });
  lancia(x.s, 'vespro');
  for (const e of x.s.eroi) vicino(e.scudo, 1000 * DATI.ulti.vespro.scudoParte, e.id);
  x = scontro(['chierica'], { chierica: 'litania' }); x.s.punti = 1;
  lancia(x.s, 'litania');
  assert.ok(x.s.eroi.every(e => e.benedetto > 0));
  assert.equal(x.s.punti, 1 + DATI.ulti.litania.punti);
});
test('Rocco: Pelle di pietra dà Granito a tutti, Scossa colpisce e fa perdere turno', () => {
  let x = scontro(['pietra'], { pietra: 'pelleDiPietra' });
  lancia(x.s, 'pelleDiPietra');
  assert.ok(x.s.eroi.every(e => e.granito === 1));
  x = scontro(['pietra'], { pietra: 'scossa' });
  const prima = x.s.nemici.map(n => n.attesa), ev = lancia(x.s, 'scossa');
  assert.ok(x.s.nemici.every((n, i) => n.attesa > prima[i] && danni(ev, n.id) > 0));
});
test('Livia: Pollice verso è molto più forte su chi sta male, Nessuno passa risponde a tre attacchi', () => {
  const con = pv => { const { s, n } = scontro(['gladiatrice'], { gladiatrice: 'polliceVerso' }); n.pv = pv; return danni(lancia(s, 'polliceVerso', n), 'p0'); }, { esegue } = DATI.ulti.polliceVerso;
  vicino(con(4e5) / con(1e6) * 100, esegue.molt * 100);
  const { s, n, gladiatrice } = scontro(['gladiatrice'], { gladiatrice: 'nessunoPassa' });
  lancia(s, 'nessunoPassa');
  assert.equal(gladiatrice.vigila, 3);
  n.mira = 'lui';
  assert.ok(danni(agisce(s, n), 'p0') > 0, 'risponde anche se colpiscono un altro');
  assert.equal(gladiatrice.vigila, 2);
});
test('Brando: Catasta cresce con le braci e le spegne, Terra bruciata le mette al massimo e le tiene accese', () => {
  let { s, n, fuochista } = scontro(['fuochista'], { fuochista: 'catasta' });
  const con = braci => { for (const x of s.nemici) x.braci = braci; return danni(lancia(s, 'catasta', n), 'p0'); };
  assert.ok(con(2) > con(0) * 2);
  assert.ok(s.nemici.every(x => !x.braci));
  ({ s, n, fuochista } = scontro(['fuochista'], { fuochista: 'terraBruciata' }));
  lancia(s, 'terraBruciata');
  const piene = n.braci;
  assert.ok(piene > 2 && s.nemici.every(x => x.braci === piene));
  assert.equal(fuochista.cova, 2);
  assert.ok(danni(agisce(s, n), 'p0') > 0);
  assert.equal(n.braci, piene, 'non si spengono');
});
test('Elio: Lama nel buio è un critico sicuro, Mano lesta riempie il Filo e fa giocare lui', () => {
  let x = scontro(['assassino'], { assassino: 'lamaNelBuio' });
  assert.ok(lancia(x.s, 'lamaNelBuio', x.n).some(e => e.tipo === 'danno' && e.critico));
  x = scontro(['assassino'], { assassino: 'manoLesta' });
  lancia(x.s, 'manoLesta');
  assert.ok(x.assassino.filo > 0);
  assert.equal(x.assassino.attesa, 0);
});

test('Vera: Tramonto su uno solo più forte di Mezzogiorno, Fuoco greco brucia nel tempo', () => {
  let x = scontro('gilda', { vera: 'tramonto' });
  const uno = lancia(x.s, 'tramonto', x.n);
  assert.deepEqual(x.s.nemici.map(n => danni(uno, n.id) > 0), [true, false, false]);
  x = scontro('gilda', { vera: 'fuocoGreco' });
  lancia(x.s, 'fuocoGreco');
  assert.ok(danni(agisce(x.s, x.n), 'p0') > 0, 'brucia a inizio turno');
});
test('Marina: Bonaccia rallenta tutti, Alta marea protegge e attira', () => {
  let x = scontro('gilda', { marina: 'bonaccia' });
  const prima = x.s.nemici.map(n => n.attesa);
  lancia(x.s, 'bonaccia');
  assert.ok(x.s.nemici.every((n, i) => n.attesa > prima[i]));
  x = scontro('gilda', { marina: 'altaMarea' });
  lancia(x.s, 'altaMarea');
  assert.ok(x.s.eroi.every(e => e.scudo > 0) && x.marina.provoca > 0);
});
test('Selva: Rovi corrode, Sottobosco cura subito e a ogni turno', () => {
  let x = scontro('gilda', { selva: 'rovi' });
  lancia(x.s, 'rovi');
  assert.ok(x.s.nemici.every(n => n.corroso > 0));
  x = scontro('gilda', { selva: 'sottobosco' });
  for (const e of x.s.eroi) e.pv = 200;
  lancia(x.s, 'sottobosco');
  assert.ok(x.s.eroi.every(e => e.pv > 200));
  const { pv } = x.vera;
  agisce(x.s, x.vera);
  assert.ok(x.vera.pv > pv);
});
test('Tullio: Fulmine a ciel sereno fa cinque colpi, Alta tensione carica i tuoni e dà punti', () => {
  let x = scontro('gilda', { tullio: 'cieloSereno' });
  assert.equal(lancia(x.s, 'cieloSereno').filter(e => e.tipo === 'danno' && !e.reazione).length, 5);
  x = scontro('gilda', { tullio: 'altaTensione' });
  x.s.punti = 0;
  lancia(x.s, 'altaTensione');
  assert.equal(x.tullio.tuono, 5);
  assert.equal(x.s.punti, 2);
});
test('Nerina: Vendemmia vale di più con le spore e le consuma, Linfa rubata cura la squadra', () => {
  const con = spore => { const { s, n } = scontro('gilda', { nerina: 'vendemmia' }); n.spore = spore; const d = danni(lancia(s, 'vendemmia'), 'p0'); assert.equal(n.spore, 0); return d; };
  assert.ok(con(4) > con(0) * 1.5);
  const { s } = scontro('gilda', { nerina: 'linfaRubata' });
  for (const e of s.eroi) e.pv = 500;
  lancia(s, 'linfaRubata');
  assert.ok(s.eroi.every(e => e.pv > 500));
});
test('Juan: Mandria travolge tutti, Nitrito dà impeto anche a lui', () => {
  let x = scontro('gilda', { juan: 'mandria' });
  const ev = lancia(x.s, 'mandria');
  assert.ok(x.s.nemici.every(n => danni(ev, n.id) > 0));
  x = scontro('gilda', { juan: 'nitrito' });
  const prima = x.n.attesa;
  lancia(x.s, 'nitrito');
  assert.ok(x.n.attesa > prima);
});

test('Auto sa usare ogni ulti senza bloccarsi', () => {
  for (const chi of ['storia', 'gilda']) for (const giro of [1, 2]) {
    const p = progressi(), usate = new Set(), voluti = chi === 'gilda' ? TUTTI : STORIA;
    for (const id of voluti) assert.ok(R.scegliPropria(p, id, R.ultiPer(id)[giro]));
    for (const squadra of chi === 'gilda' ? [TUTTI] : [['lui', 'lei', 'chierica', 'pietra', 'fuochista'], ['lui', 'lei', 'gladiatrice', 'assassino']]) for (const seme of [1, 2, 3]) {
      const s = chi === 'gilda' ? R.iniziaGilda(p, seme, 'tribunale', squadra) : R.nuovaRun(seme, p, false, 'tribunale', 0, null, squadra);
      for (const id of R.ultiInDue) if (D.ulti[id].dopo) s.completate[D.ulti[id].dopo] = 0;   // quelle in due ruberebbero l'energia: si provano in insieme.js
      for (const e of s.eroi) Object.assign(e, { pv: 9000, pvMax: 9000, energia: Math.min(e.energiaMassima, 1000) });
      for (let i = 0; i < 1500 && R.inCorso(s); i++) {
        const u = ['avanza', 'azione'].includes(s.fase) && R.ultiAutomatica(s);
        if (u) { usate.add(u.ulti); assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio), u.ulti); }
        else if (s.fase === 'avanza') R.avanza(s);
        else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
        else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
        else if (s.fase === 'percorso') R.scegliStrada(s, 0);
        else if (s.fase === 'riposo') R.riposa(s, 'cura');
        else R.scegliBuff(s, s.offerta[0]);
      }
    }
    for (const id of voluti) assert.ok(usate.has(R.ultiPer(id)[giro]), `Auto non usa mai ${R.ultiPer(id)[giro]}`);
  }
});
