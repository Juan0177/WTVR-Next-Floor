// Il conto dello scontro: di chi è ogni danno e ogni cura, il totale di un attacco, il colpo più forte. node --test prove/conto.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: D, creaRegole } = require('./carica')({ animali: true }), R = creaRegole(D);
const quanto = ev => ev.valore + (ev.assorbito || 0), somma = (s, campo, c = s.conto) => Object.values(c.eroi).reduce((t, e) => t + e[campo], 0), vicino = (a, b) => assert.ok(Math.abs(a - b) < 0.01 * Math.max(1, a), `${a} e ${b}`);

function progressi() {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.reclute = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id));
  p.nodi = Object.keys(D.nodi);
  p.gilda = require('./carica').seiGilda(D);
  return p;
}
// Una run in automatico: dopo ogni passo il conto legge gli eventi, come fa l'interfaccia. guarda(eventi, s) li riceve quando sono già stati contati
function gioca(s, guarda, massimo = 900) {
  let scontro = null;
  for (let mosse = 0; R.inCorso(s) && mosse < massimo; mosse++) {
    // forti quanto basta per arrivare in fondo a ogni zona e vedere scontri di qualche round
    if (s.scontro !== scontro) { scontro = s.scontro; const vita = s.nemici.reduce((t, n) => t + n.pvMax, 0); for (const e of s.eroi) Object.assign(e, { attacco: vita / 25, pvMax: Math.max(e.pvMax, 20 * Math.max(...s.nemici.map(n => n.attacco))) }), e.basi.vita = e.pvMax; }   // anche la vita di base, da cui si riparte salendo di livello
    for (const e of s.eroi) if (e.pv > 0) e.pv = Math.max(e.pv, Math.round(e.pvMax * 0.7));
    const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
    let ev = [];
    if (u) ev = R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') ev = R.avanza(s);
    else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); ev = R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'parata') ev = R.risolviParata(s, R.parataAutomatica(s).esito);
    else if (s.fase === 'lato') ev = R.scegliLato(s, 0);
    else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else if (s.fase === 'schieramento') R.entraMeta(s);
    else if (s.fase === 'dimentica') R.dimentica(s, 'riposo');
    else R.riposa(s, 'cura');
    R.conta(s, ev || []);
    guarda(ev || [], s);
  }
}

test('in ogni zona ogni danno a un nemico ha un autore, e i conti di tutti fanno il totale', () => {
  const orfani = {}, visti = {};
  let tutto = 0, persi = 0;
  for (const regione of Object.keys(D.regioni)) for (const gilda of [false, true]) if (!gilda || !(R.conMete(regione) || R.soloStoria(regione))) for (const [seme, coppia] of [['chierica', 'pietra'], ['fuochista', 'assassino'], ['gladiatrice', 'pietra']].entries()) {
    const p = progressi();
    for (const r of new Set(Object.values(D.personaggi).map(x => x.ruolo))) if (r !== 'protagonista' && r in p) p[r] = null;
    for (const id of coppia) R.scegliRecluta(p, id);
    p.completate[regione] = 0;                // con i numeri della zona: qui il gear è quello di partenza, e nemici alla sua altezza avrebbero pochi punti vita
    const s = gilda ? R.iniziaGilda(p, seme, regione, require('./carica').seiGilda(D)) : R.iniziaRun(p, seme, false, regione);
    if (!s) continue;
    const v = visti[`${regione} ${gilda}`] ||= { piani: 0, tipi: {}, cure: 0 };
    let danni = 0, subiti = 0, scontro = s.scontro;
    gioca(s, (eventi) => {
      const suoi = new Set(Object.keys(R.dati.personaggi)), c = s.scontro === scontro ? s.conto : s.contoPrima;
      for (const ev of eventi) {
        if (ev.tipo === 'cura' && suoi.has(ev.id)) v.cure++;
        if (ev.tipo !== 'danno') continue;
        if (suoi.has(ev.id)) { if (!ev.patto) subiti += quanto(ev); continue; }
        danni += quanto(ev); tutto += quanto(ev);
        const t = c.attacco?.tipo; v.tipi[t] = (v.tipi[t] || 0) + 1; v.piani = Math.max(v.piani, s.piano);
        assert.ok(ev.somma >= quanto(ev) && c.forte.totale >= ev.somma, `${regione}: ${JSON.stringify(ev)}`);
        if (!ev.da.length) { const k = Object.keys(ev).filter(k => ev[k] && !['tipo', 'id', 'cambi', 'valore', 'assorbito', 'da', 'somma'].includes(k)).join() + ' ' + regione; orfani[k] = (orfani[k] || 0) + 1; persi += quanto(ev); danni -= quanto(ev); }
      }
      if (c) { vicino(danni, somma(s, 'danni', c)); vicino(subiti, somma(s, 'subiti', c)); }
      if (s.scontro !== scontro) { scontro = s.scontro; danni = subiti = 0; }
    });
  }
  assert.ok(tutto > 0);
  if (process.env.VEDI) console.log(visti);
  assert.deepEqual(orfani, {}, `senza autore ${persi} su ${tutto}`);
});

const unaRun = () => { const p = progressi(); p.healer = null; for (const id of ['chierica', 'pietra']) R.scegliRecluta(p, id); const s = R.iniziaRun(p, 3, false, 'castello'); R.conta(s, []); return s; };
const colpo = (id, valore, altro) => ({ tipo: 'danno', id, valore, cambi: { pv: 1 }, ...altro });
test('il totale somma tutti i bersagli e ciò che il colpo si porta dietro, e riparte a ogni attacco', () => {
  const s = unaRun(), ev = [{ tipo: 'azione', id: 'lui', skill: 'spazzata' }, colpo('n1', 100), colpo('n2', 80, { assorbito: 20 }), { tipo: 'esplosione', id: 'n1' }, colpo('n2', 50, { esplosione: true }),
    { tipo: 'risposta', id: 'lei', risposta: 'copertura' }, colpo('n2', 30)];
  R.conta(s, ev);
  assert.deepEqual(ev.map(e => e.somma).filter(Boolean), [100, 200, 250, 30], 'conta anche quello fermato dallo scudo');
  assert.deepEqual([s.conto.eroi.lui.danni, s.conto.eroi.lei.danni], [250, 30]);
  assert.deepEqual(s.conto.forte, { totale: 250, tipo: 'mossa', da: ['lui'], id: 'spazzata' });
});
test('la ulti di John e Jane vale metà a testa, e il totale resta intero', () => {
  const s = unaRun(), ev = [{ tipo: 'ulti', ulti: s.ulti, bersagli: ['n1'] }, colpo('n1', 901)];
  R.conta(s, ev);
  assert.equal(ev[1].somma, 901);
  assert.deepEqual([s.conto.eroi.lui.danni, s.conto.eroi.lei.danni], [450.5, 450.5]);
});
test('il premio di una regola è di chi è in piedi, e di tutti se in quello stesso momento sono caduti tutti', () => {
  const s = unaRun(), premio = () => [{ tipo: 'turno', id: 'n1' }, { tipo: 'premioRegola', id: 'n1', regola: 'leggi' }, colpo('n1', 100, { vero: true, premio: true })], di = () => { const ev = premio(); R.conta(s, ev); return ev[2].da; };
  s.eroi[0].pv = 0;
  assert.deepEqual(di(), s.eroi.slice(1).map(e => e.id));
  for (const e of s.eroi) e.pv = 0;
  assert.deepEqual(di(), s.eroi.map(e => e.id));
});
test('i danni nel tempo vanno a chi li ha messi, anche se intanto ha agito un altro, e il colpo rimandato a chi era di pietra', () => {
  const s = unaRun(), dopo = [{ tipo: 'turno', id: 'n1' }, { tipo: 'stato', id: 'n1', cambi: { ferita: 0 } }, colpo('n1', 40, { ferita: true })];
  R.conta(s, [{ tipo: 'azione', id: 'lui', skill: 'affondo' }, colpo('n1', 10), { tipo: 'stato', id: 'n1', cambi: { ferita: 40 } }]);
  R.conta(s, [{ tipo: 'azione', id: 'lei', skill: 'freccia' }, colpo('n1', 20)]);
  R.conta(s, dopo);
  assert.deepEqual([dopo[2].da, dopo[2].somma], [['lui'], 40]);
  const tank = 'pietra';
  R.conta(s, [{ tipo: 'azioneNemico', id: 'n1', azione: 'spazzata' }, { tipo: 'stato', id: tank, cambi: { granito: 0 } }, colpo(tank, 5), colpo('lei', 7, { assorbito: 3 }), colpo('n1', 60, { riflesso: true })]);
  assert.deepEqual([s.conto.eroi[tank].danni, s.conto.eroi[tank].subiti, s.conto.eroi.lei.subiti, s.conto.eroi.lei.danni], [60, 5, 10, 20]);
});
test('le cure vanno a chi le fa, e ogni scontro riparte da zero', () => {
  const s = unaRun();
  R.conta(s, [{ tipo: 'azione', id: 'chierica', skill: 'cura' }, { tipo: 'cura', id: 'lui', valore: 12, cambi: { pv: 20 } }, { tipo: 'turno', id: 'lui' }, { tipo: 'cura', id: 'lui', valore: 99, cambi: { pv: 30 } }]);
  assert.equal(s.conto.eroi.chierica.cure, 12);
  assert.ok(!s.conto.eroi.lui, 'quello che nessuno ha fatto non è di nessuno');
  s.scontro++;
  R.conta(s, []);
  assert.deepEqual(s.conto.eroi, {});
  assert.ok(s.contoPrima, 'quello finito resta da leggere');
});

test('il conto si salva con la run; una run di prima riprende lo stesso, e un conto rovinato si butta da solo', () => {
  const p = R.nuoviProgressi(), s = R.iniziaRun(p, 3, false, 'cripta'), riletta = cambia => { const x = structuredClone(s); cambia(x); return R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run; };
  gioca(s, () => {}, 12);
  assert.ok(R.inCorso(s) && Object.keys(s.conto.eroi).length);
  assert.deepEqual(riletta(() => {}).conto, s.conto);
  const vecchia = riletta(x => { delete x.conto; delete x.scontro; });
  assert.ok(vecchia, 'chi era a metà di una run non la perde');
  R.conta(vecchia, [{ tipo: 'azione', id: 'lui', skill: 'spazzata' }, colpo('n1', 10)]);
  assert.equal(vecchia.conto.eroi.lui.danni, 10);
  for (const rovina of [x => { x.conto = 3; }, x => { x.conto.eroi.lui = { danni: 'tanti' }; }, x => { x.conto.forte = { da: ['nessuno'], totale: 1 }; }]) { const y = riletta(rovina); assert.ok(y && !y.conto); }
});
