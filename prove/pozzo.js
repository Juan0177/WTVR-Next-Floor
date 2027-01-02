// Zona 9, il Pozzo: la moneta, i debiti che paga l'altra squadra, e un boss con quattro metà. node --test prove/pozzo.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), G = DATI.gilda, SEI = require('./carica').seiGilda(DATI), Z = DATI.regioni.pozzo, M = Z.moneta;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const CAPI = ['verricello', 'riflesso', 'custode'];
function progressi() {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = id === 'pozzo' || CAPI.includes(id) ? 0 : 1;
  p.oro = 1e6; p.quest = 3;
  require('./carica').sede(R, p);
  for (const id of SEI) assert.ok(R.arruola(p, id), id);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino']) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const id of Object.keys(p.gear)) p.gear[id] = { ...DATI.gear, ...G.gear }[id].iniziale ? 8 : 0;
  for (const id in p.livelli) p.livelli[id] = 30;
  return p;
}
const conElio = () => { const p = progressi(); p.scelte.storia[Z.posti] = ['pietra', 'assassino']; return p; };   // quattro posti: John, Jane e altri due
const nuova = (seme = 1, p = progressi(), regione = 'pozzo') => ({ p, s: R.iniziaRun(p, seme, false, regione) });
const chi = s => s.eroi.map(e => e.id);
function vinci(s) {
  for (let i = 0; i < 400 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const n of s.nemici) { n.attacco = Math.min(n.attacco, 100); if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0 }); }   // con l'attacco basso la squadra resta in piedi, comunque sia tarata la torre
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
}
function arriva(s, piano) {
  for (let i = 0; i < 80 && s.piano < piano; i++) {
    if (s.fase === 'schieramento') { R.entraMeta(s); vinci(s); } else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') assert.ok(R.riposa(s, 'cura'));
  }
  assert.equal(s.piano, piano);
}
const alTurno = s => { while (s.fase === 'avanza') R.avanza(s); if (s.fase === 'parata') { R.risolviParata(s, 'perfetta'); alTurno(s); } };
const vicino = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`);

test('si apre finito il Giardino d\'inverno, con livello 35 e gear di livello 9', () => {
  const p = progressi();
  assert.ok(R.regioneAperta(p, 'pozzo'));
  p.completate.giardino = 0;
  assert.ok(!R.regioneAperta(p, 'pozzo'));
  assert.equal(Z.livelloMassimo, 35);
  assert.equal(DATI.generali.livelli.costi.length + 1, Z.livelloMassimo); assert.equal(DATI.generali.livelli.soglie.length + 1, Z.livelloMassimo);
  assert.equal(DATI.generali.livelliSkill.costi.length + 1, R.massimoSkill(Z.livelloMassimo));
  for (const [id, g] of Object.entries({ ...DATI.gear, ...G.gear })) if (g.iniziale) assert.equal(g.livelli[8].dopo, 'giardino', id);
  assert.deepEqual(R.uniciDi('pozzo').map(id => DATI.gear[id].per).sort(), ['assassino', 'chierica', 'fuochista', 'gladiatrice', 'lei', 'lui', 'pietra', 'prefica']);
});
const BARRE = { secchio: 2, rospo: 2, anguilla: 2, annegato: 3 };
test('i nemici normali hanno più barre di vita: ce n\'è uno in quasi ogni gruppo, e finita una si riparte pieni, con lo scudo', () => {
  for (const [id, barre] of Object.entries(BARRE)) assert.equal(DATI.nemici[id].barre, barre, id);
  for (const { mete } of Z.piani) for (const [m, gruppi] of (mete || []).slice(0, 2).entries()) if (!CAPI.includes(gruppi[0].nemici[0])) {
    const con = gruppi.filter(g => g.nemici.some(t => BARRE[t])).length;
    assert.ok(con >= gruppi.length - 1, `metà ${m}: ${con} su ${gruppi.length}`);
  }
  const { s } = nuova(3);
  s.schiera.prima = 'gilda';
  s.schiera.gruppi = [3, Z.piani[0].mete[0].length + 3];   // Secchio, Rospo e Sanguisuga, poi Annegato, Anguilla e Lanterna: chi cura ne ha una sola
  assert.deepEqual(R.mete(s).map(m => m.nemici.map(n => n.barre)), [[2, 2, 1], [3, 2, 1]]);
  R.entraMeta(s); vinci(s); R.entraMeta(s);
  const [n] = s.nemici, intero = n.scudo;
  assert.equal(n.tipo, 'annegato'); assert.ok(intero > 0);
  for (const barra of [2, 3]) {
    alTurno(s);
    for (const e of s.eroi) e.pv = e.pvMax;
    Object.assign(n, { pv: 1, scudo: 0 }); s.attore = 'lui'; s.punti = 3;
    const ev = R.esegui(s, 'fendente', n.id);
    assert.ok(ev.some(x => x.tipo === 'nuovaBarra' && x.id === n.id), `barra ${barra}`);
    assert.deepEqual([n.barra, n.pv, n.scudo], [barra, n.pvMax, intero]);
  }
});
test('salvataggio: chi era già in campo nel Pozzo prima delle barre finisce lo scontro con la vita di prima', () => {
  const { s, p } = nuova(3);
  s.schiera.gruppi[0] = 3; R.entraMeta(s); alTurno(s);
  const testo = JSON.parse(R.scriviSalvataggio(p, {}, s));
  testo.versione = 48;
  const { run } = R.leggiSalvataggio(JSON.stringify(testo));
  assert.deepEqual(run.nemici.map(n => [n.tipo, n.barra, n.pvMax]), s.nemici.map(n => [n.tipo, BARRE[n.tipo] ?? 1, n.pvMax]));
});
test('una moneta a round: punti, cure o energia, e il debito passa all\'altra squadra', () => {
  const { s } = nuova(2);
  R.entraMeta(s); alTurno(s);
  s.punti = 0;
  assert.equal(R.bloccoDesiderio(s, 'punti'), null);
  const ev = R.desidera(s, 'punti');
  assert.ok(ev.some(e => e.tipo === 'desiderio' && e.quale === 'punti' && e.paga === 'gilda'));
  assert.equal(s.punti, M.desideri.punti);
  assert.deepEqual(s.schiera.debiti, { storia: 0, gilda: 1 });
  assert.equal(R.bloccoDesiderio(s, 'cura'), 'gia'); assert.equal(R.desidera(s, 'cura'), null, 'una sola a round');
  s.tempo += 100;
  for (const e of s.eroi) e.pv = Math.round(e.pvMax / 2);
  R.desidera(s, 'cura');
  for (const e of s.eroi) assert.equal(e.pv, Math.round(e.pvMax / 2) + Math.round(Math.round(e.pvMax * M.desideri.cura) * (1 + e.cureRicevute)), e.id);
  s.tempo += 100;
  const prima = s.eroi.map(e => e.energia), comune = s.energia;
  R.desidera(s, 'energia');
  assert.ok(s.energia > comune); assert.ok(s.eroi.some((e, i) => e.energia > prima[i]));
  assert.equal(s.schiera.debiti.gilda, 3);
});
test('un desiderio che non serve a niente, o oltre il massimo dei debiti, non si può esprimere', () => {
  const { s } = nuova(2);
  R.entraMeta(s); alTurno(s);
  for (const e of s.eroi) e.pv = e.pvMax;
  assert.equal(R.bloccoDesiderio(s, 'cura'), 'inutile');
  s.punti = R.puntiMassimi(s);
  assert.equal(R.bloccoDesiderio(s, 'punti'), 'inutile');
  s.punti = 0; s.schiera.debiti.gilda = M.massimo;
  assert.equal(R.bloccoDesiderio(s, 'punti'), 'debito'); assert.equal(R.desidera(s, 'punti'), null);
  const altrove = nuova(2, progressi(), 'giardino').s;
  R.entraMeta(altrove); alTurno(altrove);
  assert.equal(R.bloccoDesiderio(altrove, 'punti'), 'zona');
});
test('chi paga trova nemici più forti nella sua metà, si vede prima, e poi il debito è saldato', () => {
  const senza = nuova(3).s, { s } = nuova(3);
  for (const x of [senza, s]) { R.entraMeta(x); }
  s.schiera.debiti.gilda = 3;
  for (const x of [senza, s]) vinci(x);
  const [a, b] = [R.mete(senza)[1], R.mete(s)[1]];
  assert.equal(b.debiti, 3); assert.equal(a.debiti, 0);
  b.nemici.forEach((n, i) => { vicino(n.attacco / a.nemici[i].attacco, 1 + 3 * M.danno); assert.equal(n.pv, a.nemici[i].pv); });
  R.entraMeta(senza); R.entraMeta(s);
  s.nemici.forEach((n, i) => vicino(n.attacco / senza.nemici[i].attacco, 1 + 3 * M.danno));
  assert.equal(s.schiera.debiti.gilda, 0); assert.equal(s.schiera.pagati, 3);
});
test('il debito della seconda metà passa al piano dopo, qualunque metà giochi chi lo paga', () => {
  const { s } = nuova(4);
  R.entraMeta(s); vinci(s); R.entraMeta(s); alTurno(s);
  s.punti = 0; R.desidera(s, 'punti');
  assert.deepEqual(s.schiera.debiti, { storia: 1, gilda: 0 });
  vinci(s);
  while (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  assert.equal(s.piano, 2);
  assert.deepEqual(R.mete(s).map(m => [m.squadra, m.debiti]), [['storia', 1], ['gilda', 0]]);
  R.scambiaMete(s);
  assert.deepEqual(R.mete(s).map(m => [m.squadra, m.debiti]), [['gilda', 0], ['storia', 1]]);
});
test('la Custode ha quattro metà: le squadre si alternano, ognuna con la sua difesa', () => {
  const { p, s } = nuova(9);
  arriva(s, 10);
  const mete = R.mete(s);
  assert.deepEqual(mete.map(m => m.squadra), ['storia', 'gilda', 'storia', 'gilda']);
  assert.deepEqual(mete.map(m => m.stagione), [...Z.stagioni, ...Z.stagioni]);
  assert.notEqual(mete[0].nemici[0].difesa, mete[1].nemici[0].difesa);
  assert.deepEqual(mete[0].nemici[0].resiste, mete[2].nemici[0].resiste);
  for (let k = 0; k < 4; k++) {
    assert.equal(s.schiera.meta, k); assert.equal(s.vinti.custode, 0);
    R.entraMeta(s);
    assert.equal(s.nemici[0].barra, k + 1); assert.equal(R.difesa(s.nemici[0]), mete[k].nemici[0].difesa);
    const { run } = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.ok(run, 'si riprende alla barra ' + (k + 1));
    vinci(s);
    if (k < 3) assert.equal(s.fase, 'schieramento');
  }
  assert.equal(s.fase, 'vittoria'); assert.equal(s.vinti.custode, 1); assert.equal(s.completate.pozzo, 1); assert.ok(s.guadagni.pezzo);
});
test('chi è caduto contro la Custode resta a terra anche nella barra dopo', () => {
  const { s } = nuova(9);
  arriva(s, 10);
  R.entraMeta(s); s.eroi.at(-1).pv = 0; const { id } = s.eroi.at(-1); vinci(s); R.entraMeta(s); vinci(s); R.entraMeta(s);
  assert.equal(s.eroi.find(e => e.id === id).pv, 0);
});
test('nell\'ultima barra non c\'è più nessuno che paghi: il debito cade subito su chi esprime il desiderio', () => {
  const { s } = nuova(9);
  arriva(s, 10);
  s.buff = []; s.schiera.altra.buff = [];
  for (let k = 0; k < 3; k++) { R.entraMeta(s); vinci(s); }
  R.entraMeta(s); alTurno(s);
  const { attacco } = s.nemici[0];
  s.punti = 0;
  const ev = R.desidera(s, 'punti');
  assert.ok(ev.some(e => e.tipo === 'desiderio' && e.paga === null));
  const { danno, calma } = DATI.nemici.custode.regola;   // con lei i conti sono i suoi: senza debiti è più calma
  vicino(s.nemici[0].attacco / attacco, (1 + danno) / (1 - calma));
  assert.deepEqual(s.schiera.debiti, { storia: 0, gilda: 0 }); assert.equal(s.schiera.pagati, 1);
});
test('nel cimitero la Custode si affronta con una squadra sola, tutte e quattro le barre', () => {
  const p = progressi();
  p.completate.pozzo = 1; for (const id of CAPI) p.vinti[id] = 1;
  const o = R.iniziaOmbra(p, 3, 'custode');
  assert.ok(o && !o.schiera); assert.equal(o.nemici[0].barra, 1);
  const prima = R.difesa(o.nemici[0]);
  for (let i = 0; i < 200 && o.nemici[0]?.barra === 1; i++) { o.nemici[0].pv = 1; for (const e of o.eroi) e.pv = e.pvMax; if (o.fase === 'avanza') R.avanza(o); else if (o.fase === 'parata') R.risolviParata(o, 'perfetta'); else { const m = R.sceltaAutomatica(o); R.esegui(o, m.skill, m.bersaglio); } }
  assert.equal(o.nemici[0].barra, 2); assert.notEqual(R.difesa(o.nemici[0]), prima);
  assert.equal(R.bloccoDesiderio(o, 'punti'), 'zona');
  assert.ok(R.iniziaOndate(p, 3, 'pozzo').nemici.length);
});
test('una run si riprende in ogni momento, debiti compresi', () => {
  const { p, s } = nuova(10);
  const prova = () => {
    const { run } = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.ok(run, `${s.fase} piano ${s.piano} meta ${s.schiera.meta}`);
    const { ripartenza: a, ...x } = run, { ripartenza: b, ...y } = JSON.parse(JSON.stringify(s));
    assert.deepEqual(x, y);
  };
  for (let i = 0; i < 80 && s.piano < 3; i++) {
    prova();
    if (s.fase === 'schieramento') { R.entraMeta(s); prova(); alTurno(s); s.punti = 0; R.desidera(s, 'punti'); prova(); vinci(s); } else R.scegliBuff(s, s.offerta[0]);
    R.incassa(p, s);
  }
  const rotta = JSON.parse(R.scriviSalvataggio(p, {}, s));
  rotta.run.schiera.debiti.storia = 99;
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotta)).run, null);
});
test('Auto chiede una cura quando la squadra è messa male, e non spende monete quando sta bene', () => {
  const { s } = nuova(2);
  R.entraMeta(s); alTurno(s);
  assert.equal(R.desiderioAutomatico(s), null);
  for (const e of s.eroi) e.pv = Math.round(e.pvMax * 0.3);
  assert.equal(R.desiderioAutomatico(s), 'cura');
  s.schiera.debiti.gilda = M.massimo;
  assert.equal(R.desiderioAutomatico(s), null);
});

// --- Buff e skill tree della zona ---
const colpo = (s, id, skill) => { s.nemici[0].immune = null; Object.assign(s, { fase: 'azione', attore: id }); return R.dannoPrevisto(s, skill, s.nemici[0]); };
test('i buff della zona: moneta lucida, buon cuore, pozzo basso, desiderio libero', () => {
  const dentro = (buff, prepara = () => {}) => { const { s } = nuova(2); if (buff) s.buff.push(buff); prepara(s); R.entraMeta(s); alTurno(s); return s; };
  const lucida = dentro('monetaLucida'); lucida.punti = 0; R.desidera(lucida, 'punti');
  assert.equal(lucida.punti, Math.round(M.desideri.punti * DATI.buff.monetaLucida.molt));
  const debiti = s => { s.schiera.debiti.storia = 2; }, base = dentro(null, debiti), cuore = dentro('buonCuore', debiti), basso = dentro('pozzoBasso', debiti);
  vicino(colpo(cuore, 'lui', 'fendente') / colpo(base, 'lui', 'fendente'), 1 + 2 * DATI.buff.buonCuore.bonus);
  vicino(basso.nemici[0].attacco / base.nemici[0].attacco, (1 + 2 * M.danno * DATI.buff.pozzoBasso.peso) / (1 + 2 * M.danno));
  const libero = dentro('desiderioLibero'); libero.punti = 0;
  assert.ok(R.desidera(libero, 'punti').some(e => e.tipo === 'desiderio' && e.gratis));
  assert.equal(libero.schiera.debiti.gilda, 0);
  libero.tempo += 100; libero.punti = 0; R.desidera(libero, 'punti');
  assert.equal(libero.schiera.debiti.gilda, 1);
});
test('testa o croce: a volte il desiderio non lo paga nessuno', () => {
  let gratis = 0;
  for (let seme = 1; seme <= 60; seme++) { const { s } = nuova(seme); s.buff.push('testaOCroce'); R.entraMeta(s); alTurno(s); s.punti = 0; if (['avanza', 'azione'].includes(s.fase)) gratis += R.desidera(s, 'punti').some(e => e.gratis); }
  assert.ok(gratis > 15 && gratis < 45, String(gratis));
});
test('skill tree: un nodo di statistiche e uno per i debiti a ogni personaggio', () => {
  const nodi = Object.entries(DATI.nodi).filter(([, n]) => n.regione === 'pozzo' && !n.piccolo);
  for (const ramo of ['lui', 'lei', 'chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino']) assert.deepEqual(nodi.filter(([, n]) => n.ramo === ramo).map(([, n]) => 'stat' in n), [true, false], ramo);
  const conNodo = (id, debiti = 2) => { const p = progressi(); if (id) p.nodi.push(id); const { s } = nuova(4, p); s.schiera.debiti.storia = debiti; R.entraMeta(s); return s; };
  vicino(colpo(conNodo('testaDura'), 'lui', 'fendente') / colpo(conNodo(null), 'lui', 'fendente'), 1 + 2 * DATI.nodi.testaDura.perDebito);
  vicino(colpo(conNodo('testaDura', 0), 'lui', 'fendente') / colpo(conNodo(null, 0), 'lui', 'fendente'), 1);
  const lancia = s => { alTurno(s); s.punti = 0; const x = s.eroi.find(e => e.id === 'chierica'), prima = x.energia; R.desidera(s, 'punti'); return x.energia - prima; };
  assert.equal(lancia(conNodo('acquaSanta')) - lancia(conNodo(null)), DATI.nodi.acquaSanta.energiaLancio);
  vicino(conNodo('spiccioli').nemici[0].attacco / conNodo(null).nemici[0].attacco, (1 + 2 * (M.danno - DATI.nodi.spiccioli.peso)) / (1 + 2 * M.danno));
});
test('una run intera in automatico finisce, con i desideri, senza numeri rotti', () => {
  const forza = 240 * Math.max(...R.pianiDi('pozzo').map(x => x.torre?.vita ?? 0));   // vincono sempre: colpiscono più forte quanto più vita hanno i nemici, comunque sia tarata la torre
  for (let seme = 1; seme <= 4; seme++) {
    const { s } = nuova(seme);
    for (const e of R.tutti(s)) { e.basi.attacco *= forza; e.attacco *= forza; }
    let mosse = 0;
    while (R.inCorso(s) && mosse++ < 8000) {
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s), quale = ['azione', 'avanza'].includes(s.fase) && Object.keys(M.desideri).find(k => !R.bloccoDesiderio(s, k));
      if (s.fase === 'schieramento') { if (seme % 2) R.scambiaMete(s); R.entraMeta(s); }
      else if (quale && mosse % 7 === 0) assert.ok(R.desidera(s, quale));
      else if (u) assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio));
      else if (s.fase === 'avanza') { for (const n of s.nemici) n.attacco = Math.min(n.attacco, 100); R.avanza(s); }
      else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio)); }
      else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
      else if (s.fase === 'riposo') R.riposa(s, 'cura');
      else { assert.ok(s.offerta.length); R.scegliBuff(s, s.offerta[0]); }
      assert.doesNotMatch(JSON.stringify(s), /"(pv|pvMax|attacco|scudo|attesa|energia|rogo)":null/, `${seme}`);
    }
    assert.equal(s.fase, 'vittoria', `${seme} piano ${s.piano}`);
  }
});
test('testi: ogni nome della zona c\'è in tutte le lingue', () => {
  for (const [lingua, T] of Object.entries(TESTI)) {
    assert.ok(T.regioni.pozzo.nome, lingua);
    for (const k of [...Object.keys(M.desideri), 'gia', 'inutile', 'debito']) assert.ok(T.desideri[k], `${lingua} ${k}`);
  }
});

// --- Attacchi perforanti: attraversano il bersaglio e colpiscono chi sta dietro in fila ---
const unita = (s, id) => s.eroi.find(e => e.id === id);
const diRibalta = new Set(Object.keys(DATI.regioni).filter(R.rovescia).flatMap(R.nemiciDi));   // lì sotto le regole sono altre, e le provano le ribalta-*.js
const perforanti = Object.keys(DATI.azioniNemici).filter(id => DATI.azioniNemici[id].perfora);
function contro(tipo, azione, prepara = () => {}) {
  const { s } = nuova(2, conElio());
  R.entraMeta(s);
  const n = s.nemici[0], b = s.eroi.find(e => e.id === 'lei');
  s.nemici = [Object.assign(n, { tipo, immune: null, scudo: 0, turni: DATI.nemici[tipo].schema.indexOf(azione), attesa: 1, mira: 'lei' })];
  for (const e of s.eroi) Object.assign(e, { attesa: 50, scudo: 0, guardia: 0, provoca: 0, protetto: 0, granito: 0 });
  b.scudo = 100000; b.pv = Math.round(b.pvMax * 0.9);   // chi mira al più ferito sceglie lei
  prepara(s, b);
  return { s, n, b };
}
// Dal Pozzo in poi lo fa anche qualcuno del Mezzanino, e nessun altro
const PROFONDI = ['pozzo', 'mezzanino'], nemiciDi = id => new Set(R.pianiDi(id).flatMap(p => (p.gruppi || []).flatMap(g => g.nemici)));
test('nel Pozzo e nel Mezzanino alcuni nemici attraversano chi colpiscono, altrove nessuno', () => {
  assert.ok(perforanti.length >= 3);
  const chi = Object.keys(DATI.nemici).filter(id => !diRibalta.has(id)).filter(id => [DATI.nemici[id].schema, ...(DATI.nemici[id].atti || [])].flat().some(a => perforanti.includes(a)));
  for (const id of chi) assert.ok(PROFONDI.some(z => nemiciDi(z).has(id)), id);
  for (const z of PROFONDI) { const zona = nemiciDi(z), suoi = chi.filter(id => zona.has(id)); assert.ok(suoi.length >= (z === 'pozzo' ? 3 : 1) && suoi.length < zona.size, `${z}: alcuni, non tutti`); }
});
// La fila, da davanti a dietro: il tank per primo, chi cura per ultimo
const inFila = s => R.fila(s).map(e => e.id);
test('la fila: tank davanti, chi cura in fondo, John prima di Jane', () => {
  const { s } = nuova(2), f = inFila(s);
  assert.deepEqual([...f].sort(), chi(s).sort());
  assert.equal(f[0], 'pietra'); assert.equal(f.at(-1), 'chierica'); assert.ok(f.indexOf('lui') < f.indexOf('lei'));
});
test('un colpo perforante attraversa il bersaglio e chi sta dietro, sempre più debole; chi sta davanti e gli scudi contano come sempre', () => {
  const { s, n, b } = contro('anguilla', 'morsoCieco'), f = inFila(s), dietro = f.slice(f.indexOf('lei')), i = R.previsioni(s)[n.id];
  assert.ok(i.perfora);
  assert.deepEqual(i.colpi.map(c => c.id), dietro);
  const pv = new Map(s.eroi.map(e => [e.id, e.pv])), q = DATI.azioniNemici.morsoCieco.perfora, scudo = b.scudo;
  assert.ok(q > 0 && q < 1);
  i.colpi.forEach((c, k) => k && vicino((c.danno + c.assorbito) / (i.colpi[0].danno + i.colpi[0].assorbito) / q ** k, 1));
  assert.equal(i.colpi[0].danno, 0); assert.ok(i.colpi[0].assorbito > 0, 'lo scudo regge');
  R.avanza(s);
  for (const c of i.colpi) assert.equal(pv.get(c.id) - unita(s, c.id).pv, Math.min(c.danno, pv.get(c.id)), c.id);
  assert.equal(scudo - b.scudo, i.colpi[0].assorbito);
  for (const id of f) if (!dietro.includes(id)) assert.equal(unita(s, id).pv, pv.get(id), id);
});
test('chi è caduto non fa da schermo e un colpo normale si ferma al primo', () => {
  const { s, n } = contro('anguilla', 'morsoCieco'), f = inFila(s), secondo = f[f.indexOf('lei') + 1];
  unita(s, secondo).pv = 0;
  assert.ok(!R.previsioni(s)[n.id].colpi.some(c => c.id === secondo));
  const x = contro('rospo', 'attacco');
  assert.equal(R.previsioni(x.s)[x.n.id].colpi.length, 1);
});
test('la Guardia di John prende il posto di Jane, che non viene colpita', () => {
  const { s, n } = contro('anguilla', 'morsoCieco', s => { unita(s, 'lui').guardia = 1; }), f = inFila(s);
  assert.deepEqual(R.previsioni(s)[n.id].colpi.map(c => c.id), ['lui', ...f.slice(f.indexOf('lei') + 1)]);
});
test('la parata di Elio ferma il colpo nel punto di chi protegge: davanti lo prendono, lui e chi sta dietro no', () => {
  for (const esito of ['perfetta', 'fallita']) {
    const { s, n } = contro('anguilla', 'morsoCieco'), f = inFila(s), davanti = f[f.indexOf('lei')], protetto = f[f.indexOf('lei') + 1];
    assert.ok(f.includes('assassino'));
    unita(s, 'lei').scudo = 0; unita(s, protetto).protetto = 1;
    const pv = new Map(s.eroi.map(e => [e.id, e.pv]));
    R.avanza(s);
    assert.equal(s.fase, 'parata');
    R.risolviParata(s, esito);
    assert.ok(unita(s, davanti).pv < pv.get(davanti), 'davanti');
    for (const id of f.slice(f.indexOf(protetto))) assert.equal(unita(s, id).pv < pv.get(id), esito === 'fallita', `${id} ${esito}`);
    assert.ok(n.id);
  }
});
test('chi perfora si vede prima di colpire: mai con un bersaglio nascosto, mai dopo una carica', () => {
  for (const [id, d] of Object.entries(DATI.nemici)) for (const m of d.atti || [d.schema]) if (m.some(a => perforanti.includes(a))) {
    assert.notEqual(d.mira, 'nascosta', id);
    m.forEach((a, i) => { if (DATI.azioniNemici[a].tipo === 'carica') assert.ok(!perforanti.includes(m[(i + 1) % m.length]), id); });
  }
});
test('prima di entrare si vede chi perfora, contro la Custode barra per barra', () => {
  const { s } = nuova(9), visti = new Map();
  for (let i = 0; i < 80 && s.piano < 10; i++) {
    if (s.fase === 'schieramento') { for (const n of R.mete(s).flatMap(m => m.nemici)) visti.set(n.tipo, n.perfora); R.entraMeta(s); vinci(s); } else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else R.riposa(s, 'cura');
  }
  for (const [tipo, si] of visti) assert.equal(si, [DATI.nemici[tipo].schema, ...(DATI.nemici[tipo].atti || [])].flat().some(a => perforanti.includes(a)), tipo);
  assert.deepEqual(R.mete(s).map(m => m.nemici[0].perfora), DATI.nemici.custode.atti.map(a => a.some(x => perforanti.includes(x))));
});

// --- Debuff: turni rallentati e bruciatura di chi attacca ---
const DB = DATI.generali.debuff;
test('nel Pozzo ci sono nemici che rallentano e nemici che bruciano, e qualcuno nel Mezzanino, altrove solo il Mangiafuoco dell\'Arena', () => {
  for (const k of ['lento', 'scotta']) {
    const chi = Object.keys(DATI.nemici).filter(id => !diRibalta.has(id)).filter(id => [DATI.nemici[id].schema, ...(DATI.nemici[id].atti || [])].flat().some(a => DATI.azioniNemici[a][k]));
    assert.ok(chi.filter(id => nemiciDi('pozzo').has(id)).length >= 2, k);
    for (const id of chi) assert.ok((id === 'mangiafuoco' && k === 'scotta') || PROFONDI.some(z => nemiciDi(z).has(id)), `${k} ${id}`);
  }
});
test('rallentato: il turno si allontana subito, i seguenti sono più lunghi per quanti ne dice il numero, poi passa', () => {
  const { s, b } = contro('corda', 'stretta'), quanti = DATI.azioniNemici.stretta.lento;
  const senza = 100 * DATI.generali.durataRound / b.velocita;
  vicino(R.intervallo(b), senza);
  R.avanza(s);
  assert.equal(b.lento, quanti);
  vicino(b.attesa, 49 * (1 + DB.lento));
  s.eroi = [b];
  const turni = R.barraTurni(s).filter(t => t.id === 'lei').map(t => t.tra), passi = turni.slice(1).map((t, i) => t - turni[i]);
  passi.forEach((p, i) => vicino(p, senza * (i < quanti - 1 ? 1 + DB.lento : 1)));
});
test('la bruciatura costa vita a chi attacca, in parte del danno fatto, con un tetto, e non fa mai cadere', () => {
  const colpisci = (prepara = () => {}, id = 'freccia') => {
    const { s, n, b } = contro('rospo', 'attacco');
    Object.assign(n, { attesa: 90 }); Object.assign(b, { attesa: 0, scudo: 0, scotta: 2 }); s.buff = [];
    prepara(b, n);
    alTurno(s);
    const pv = b.pv, prima = n.pv, atteso = R.ritornoPrevisto(s, id, R.bersagliValidi(s, id)).find(x => x.id === 'lei');
    R.esegui(s, id, n.id);
    return { perso: pv - b.pv, fatto: prima - n.pv, b, atteso, scotta: b.scotta };
  };
  const a = colpisci(b => { b.critico = 0; });
  assert.ok(a.fatto > 0);
  assert.equal(a.perso, Math.min(Math.round(a.fatto * DB.scotta.parte), Math.round(a.b.pvMax * DB.scotta.massimo)));
  assert.equal(a.scotta, 1, 'un turno in meno');
  assert.ok(a.atteso?.danno > 0, 'si vede prima di attaccare');
  const forte = colpisci(b => { b.attacco *= 1000; });
  assert.ok(forte.perso <= Math.round(forte.b.pvMax * DB.scotta.massimo));
  assert.equal(colpisci(b => { b.pv = 3; b.attacco *= 1000; }).b.pv, 1);
  assert.equal(colpisci(b => { b.scotta = 0; }).perso, 0);
});
test('ogni cura toglie rallentamento e bruciatura, anche a vita piena e anche con la moneta', () => {
  const { s } = nuova(2);
  R.entraMeta(s); alTurno(s);
  for (const e of s.eroi) Object.assign(e, { lento: 2, scotta: 2, attesa: 60 });
  R.desidera(s, 'cura');
  for (const e of s.eroi) { assert.equal(e.lento, 0, e.id); assert.equal(e.scotta, 0, e.id); if (e.id !== s.attore) vicino(e.attesa, 60 / (1 + DB.lento)); }
  for (const [cura, chiCura] of [['luce', 'chierica'], ['cura', 'chierica'], ['linfaViva', 'selva']]) if (R.dati.skill[cura]) {
    const x = nuova(2).s;
    if ((chiCura === 'selva') !== (x.schiera.prima === 'gilda')) R.scambiaMete(x);
    R.entraMeta(x);
    const h = x.eroi.find(e => e.id === chiCura), b = x.eroi.find(e => e !== h);
    for (const e of x.eroi) e.attesa = 50;
    h.attesa = 0; b.pv = Math.round(b.pvMax / 2);
    alTurno(x); assert.equal(x.attore, chiCura);
    Object.assign(b, { lento: 2, scotta: 2 });
    x.punti = 5;
    R.esegui(x, cura, R.dati.skill[cura].bersaglio === 'alleato' ? b.id : R.bersagliValidi(x, cura)[0].id);
    assert.deepEqual([b.lento, b.scotta], [0, 0], cura);
  }
});
test('una parata riuscita ferma anche i debuff', () => {
  const { s, b } = contro('corda', 'stretta', (s, b) => { b.protetto = 1; });
  R.avanza(s); R.risolviParata(s, 'perfetta');
  assert.equal(b.lento, 0);
});
test('prima di entrare si vede chi rallenta e chi brucia', () => {
  const { s } = nuova(3), l = R.mete(s).flatMap(m => m.nemici);
  for (const n of l) for (const k of ['lento', 'scotta']) assert.equal(n[k], DATI.nemici[n.tipo].schema.some(a => DATI.azioniNemici[a][k]), n.tipo);
});
