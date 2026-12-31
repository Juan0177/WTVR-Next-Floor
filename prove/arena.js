// Prove dell'Arena e del favore del pubblico: node --test prove/arena.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { tappa } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali, F = G.favore;
const V4 = '{"versione":4,"lingua":"it","progressi":{"oro":210,"essenza":35,"nodi":["marchioDoppio"],"ripartenza":null,"reclute":["chierica","pietra"],"healer":"chierica","tank":"pietra","vinti":{"guardiano":0,"re":1,"capomastro":0,"colosso":1},"completate":{"cripta":1,"fucina":1},"gear":{"spada":0,"corazza":0,"arco":0,"mantello":0,"bastone":0,"veste":0,"pugni":0,"lastra":0,"cannone":0,"zannaRe":1,"veloRe":0,"arcoOttone":0,"piastra":1,"vesteBrace":0},"equip":{"lui":{"arma":"zannaRe","armatura":"corazza"},"lei":{"arma":"arco","armatura":"mantello"},"chierica":{"arma":"bastone","armatura":"veste"},"pietra":{"arma":"pugni","armatura":"lastra"}}},"run":{"seme":-1895507001,"regione":"fucina","piano":1,"gruppo":0,"buff":[],"potenziati":[],"offerta":[],"ripartenza":null,"roundPrecedenti":0,"contatore":2,"nemici":[{"id":"n1","tipo":"automa","lato":"nemici","evocato":false,"lettera":null,"pv":14,"pvMax":106,"attacco":13.2,"velocita":90,"marchiato":1,"sbilanciato":0,"fuoco":0,"calore":1,"inCarica":false,"faseDue":false,"turni":1,"mira":"chierica","attesa":104.57516339869282},{"id":"n2","tipo":"scintilla","lato":"nemici","evocato":false,"lettera":null,"pv":61,"pvMax":67,"attacco":9.6,"velocita":120,"marchiato":0,"sbilanciato":0,"fuoco":0,"calore":1,"inCarica":false,"faseDue":false,"turni":1,"mira":"chierica","attesa":49.01960784313725}],"punti":1,"energia":35,"intesa":1,"basePotenziata":false,"tempo":117.6470588235294,"attore":"pietra","fase":"azione","nodi":["marchioDoppio"],"vinti":{"guardiano":0,"re":1,"capomastro":0,"colosso":1},"completate":{"cripta":1,"fucina":1},"uniciPresi":["zannaRe","piastra"],"guadagni":{"oroNemici":0,"oroPiani":0,"oroUnici":0,"essenzaCapi":0,"essenzaBuff":0,"pezzo":null},"incassato":{"oro":0,"essenza":0},"eroi":[{"id":"lui","tipo":"lui","lato":"eroi","pv":120,"pvMax":120,"guardia":1,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"attacco":24,"velocita":100,"energiaBase":6,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":82.3529411764706},{"id":"lei","tipo":"lei","lato":"eroi","pv":80,"pvMax":80,"guardia":0,"copertura":1,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"attacco":16,"velocita":120,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":49.01960784313725},{"id":"chierica","tipo":"chierica","lato":"eroi","pv":68,"pvMax":75,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"attacco":10,"velocita":105,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":72.82913165266108},{"id":"pietra","tipo":"pietra","lato":"eroi","pv":117,"pvMax":130,"guardia":0,"copertura":0,"scudo":0,"benedetto":0,"provoca":0,"granito":0,"attacco":8,"velocita":85,"energiaBase":0,"intesaIniziale":0,"curaLuce":0,"scudoMassimo":0,"riflesso":0,"attesa":0}],"secondaVitaUsata":false}}';

function progressi({ nodi = [], gear = {}, senza = false } = {}) {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  assert.ok(R.accogli(p, 'chierica'));
  p.vinti.colosso = p.gear.piastra = p.completate.fucina = 1;
  if (!senza) assert.ok(R.accogli(p, 'pietra'));
  p.nodi = nodi;
  Object.assign(p.gear, gear);
  return p;
}
// Gear e livello di chi arriva al boss: contro i nemici dell'Arena le run durano abbastanza
const PRONTO = Object.fromEntries(Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale).map(id => [id, tappa(DATI, id, DATI.gear[id].slot === 'arma' ? 4 : 3)]));
const pronto = opzioni => { const p = progressi({ ...opzioni, gear: PRONTO }); for (const id of Object.keys(p.livelli)) p.livelli[id] = 5; return p; };
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Nell'Arena, con un solo nemico robusto di questo tipo che agisce per primo
function scontro(tipo = 'gladiatore', { buff = [], potenziati = [], nodi = [], regione = 'arena' } = {}) {
  const s = R.nuovaRun(1, progressi({ nodi }), false, regione), [n] = s.nemici, [lui, lei, chierica, pietra] = s.eroi;
  Object.assign(s, { buff, potenziati, punti: 3, nemici: [n] });
  Object.assign(n, { tipo, pv: 5000, pvMax: 5000, attacco: 20, attesa: 1, turni: 0, mira: 'chierica' });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0 });
  return { s, n, lui, lei, chierica, pietra };
}
const agisci = (s, chi, skill, bersaglio) => { tocca(s, chi); const ev = R.esegui(s, skill, bersaglio ?? s.nemici[0].id); assert.ok(ev, skill); return ev; };
const nemico = (s, n, turni = n.turni) => { Object.assign(n, { attesa: 0, turni }); s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const perso = e => e.pvMax - e.pv;
const forza = (n, e) => n.attacco + e.pvMax * (DATI.nemici[n.tipo].regola?.peso || 0);   // la Campionessa colpisce anche in base alla vita di chi ha davanti
function vinci(s) {
  for (let i = 0; s.fase === 'avanza' || s.fase === 'azione'; i++) {
    assert.ok(i < 2000);
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const n of s.nemici) if (n.pv > 0) n.pv = 1;
    if (s.fase === 'azione') R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id); else R.avanza(s);
  }
}
function finisci(s) {
  while (s.fase !== 'vittoria') { vinci(s); if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); }
}

test('l\'Arena si apre finendo la Fucina e dà ogni volta un pezzo unico suo, uno per personaggio', () => {
  const p = progressi();
  p.completate.fucina = 0;
  assert.equal(R.iniziaRun(p, 1, false, 'arena'), null);
  p.completate.fucina = 1;
  for (const atteso of [1, 2, 3, 4, 4]) {
    const s = R.iniziaRun(p, atteso, false, 'arena');
    finisci(s); R.incassa(p, s);
    assert.equal(R.uniciDi('arena').filter(id => p.gear[id]).length, atteso);
  }
  assert.deepEqual(R.uniciDi('arena').map(id => DATI.gear[id].per).sort(), ['chierica', 'lei', 'lui', 'pietra']);
  assert.equal(p.completate.arena, 5);
  assert.ok(p.vinti.beniamino && p.vinti.campionessa);
});

test('favore: ogni scontro riparte da zero, contro il Beniamino da sotto', () => {
  const s = R.nuovaRun(2, progressi(), false, 'arena');
  while (s.piano < 5) { assert.equal(s.favore, 0); vinci(s); R.scegliBuff(s, s.offerta[0]); }
  assert.equal(s.favore, -1);
});

test('favore: combo e uccisioni lo alzano, una caduta e chi si fa acclamare lo abbassano', () => {
  let x = scontro(); x.n.marchiato = 1;
  assert.ok(agisci(x.s, 'lui', 'affondo').some(e => e.tipo === 'favore' && e.su));
  assert.equal(x.s.favore, F.combo);
  x = scontro(); x.s.nemici.push({ ...x.n, id: 'altro', pv: 1 });
  agisci(x.s, 'lui', 'fendente', 'altro');
  assert.equal(x.s.favore, F.uccisione);
  x = scontro(); x.chierica.pv = 1; nemico(x.s, x.n, 0);
  assert.equal(x.s.favore, F.caduta);
  x = scontro();
  assert.deepEqual([R.intenzione(x.s, { ...x.n }).tipo], ['colpo']);
  x.n.turni = 2;
  assert.deepEqual([R.intenzione(x.s, x.n).tipo, R.intenzione(x.s, x.n).favore], ['acclama', F.acclama]);
  nemico(x.s, x.n);
  assert.equal(x.s.favore, F.acclama);
  x.s.favore = -F.massimo; x.n.turni = 2;
  assert.equal(R.intenzione(x.s, x.n).azione, 'attacco', 'se è già al minimo attacca');
});

test('favore: chi rifà la mossa del suo turno prima annoia, una volta per round; nelle altre regioni niente', () => {
  const { s } = scontro();
  agisci(s, 'lui', 'fendente');
  tocca(s, 'lei'); assert.equal(R.annoia(s, 'freccia'), false, 'conta la mossa di ognuno, non quella degli altri');
  tocca(s, 'lui'); assert.equal(R.annoia(s, 'fendente'), true);
  agisci(s, 'lui', 'fendente');
  assert.equal(s.favore, F.ripete);
  agisci(s, 'lei', 'freccia'); tocca(s, 'lei');
  assert.equal(R.annoia(s, 'freccia'), false, 'il pubblico l\'ha già detto in questo round');
  agisci(s, 'lei', 'freccia');
  assert.equal(s.favore, F.ripete);
  s.tempo += G.durataRound + 1;
  tocca(s, 'lei');
  assert.equal(R.annoia(s, 'freccia'), true, 'al round dopo si ricomincia');
  const altrove = scontro('scheletro', { regione: 'cripta' });
  agisci(altrove.s, 'lui', 'fendente'); agisci(altrove.s, 'lui', 'fendente');
  assert.equal(altrove.s.favore, 0);
});

test('favore: sopra lo zero il party fa più danni, sotto li fanno i nemici, e il previsto lo sa', () => {
  const { s, n, lui, chierica } = scontro();
  s.favore = 2; tocca(s, 'lui');
  const danno = Math.round(lui.attacco * (1 + 2 * F.danno));
  assert.equal(R.dannoPrevisto(s, 'fendente', n), danno);
  agisci(s, 'lui', 'fendente');
  assert.equal(perso(n), danno);
  nemico(s, n, 0);
  assert.equal(perso(chierica), 20, 'il favore alto non toglie danni ai nemici normali');
  chierica.pv = chierica.pvMax; s.favore = -2; n.mira = 'chierica';
  const subito = Math.round(20 * (1 + 2 * F.nemici));
  assert.equal(R.intenzione(s, Object.assign(n, { turni: 0 })).danno, subito);
  nemico(s, n, 0);
  assert.equal(perso(chierica), subito);
});

test('Ovazione: al massimo dà punti ed energia e il favore riparte', () => {
  const { s, n } = scontro();
  Object.assign(s, { favore: F.massimo - 1, punti: 1, energia: 0 }); n.marchiato = 1;
  const ev = agisci(s, 'lui', 'affondo'), senza = scontro(); Object.assign(senza.s, { favore: 0, punti: 1, energia: 0 }); senza.n.marchiato = 1;
  agisci(senza.s, 'lui', 'affondo');
  assert.ok(ev.some(e => e.tipo === 'ovazione'));
  assert.equal(s.favore, F.ovazione.resta);
  assert.deepEqual([s.punti - senza.s.punti, s.energia - senza.s.energia], [F.ovazione.punti, F.ovazione.energia]);
});

test('Reziario: la rete ritarda chi colpisce, e l\'ordine dei turni lo mostra', () => {
  const { s, n, chierica, lei } = scontro('reziario');
  Object.assign(chierica, { attesa: 40 }); Object.assign(lei, { attesa: 50 });
  assert.ok(R.intenzione(s, n).ritarda);
  const ev = R.avanza(s);
  assert.ok(ev.some(e => e.tipo === 'ritardo' && e.id === 'chierica'));
  assert.ok(Math.abs(chierica.attesa - lei.attesa - (40 + DATI.azioniNemici.rete.ritarda - 50)) < 1e-6);
  assert.equal(R.prossimeAzioni(s, 1)[0], 'lei');
});

test('Leonessa: punta sempre il più ferito, cambia se lo si cura, e la Provocazione la attira', () => {
  const { s, n, lei, chierica } = scontro('leonessa');
  lei.pv = 10; chierica.pv = 20;
  assert.equal(R.intenzione(s, n).bersaglio, 'lei');
  lei.pv = lei.pvMax;
  assert.equal(R.intenzione(s, n).bersaglio, 'chierica');
  agisci(s, 'pietra', 'provocazione', 'pietra');
  assert.equal(R.intenzione(s, n).bersaglio, 'pietra');
});

test('Campionessa: sfida uno, il Duello va a lui, la Provocazione se lo prende', () => {
  let { s, n, chierica, pietra } = scontro('campionessa');
  let ev = R.avanza(s);
  assert.equal(ev.find(e => e.tipo === 'azioneNemico').sfidato, 'chierica');
  assert.ok(n.sfida > 0);
  assert.deepEqual([R.intenzione(s, n).azione, R.intenzione(s, n).bersaglio], ['duello', 'chierica']);
  chierica.pv = 10 * (chierica.pvMax = 1000);
  nemico(s, n); nemico(s, n);
  assert.equal(10000 - chierica.pv, 2 * Math.round(forza(n, chierica) * DATI.azioniNemici.duello.molt));
  assert.equal(n.sfida, 0, 'dopo due Duelli la sfida finisce');
  ({ s, n, chierica, pietra } = scontro('campionessa'));
  R.avanza(s);
  agisci(s, 'pietra', 'provocazione', 'pietra');
  assert.equal(R.intenzione(s, n).bersaglio, 'pietra');
  pietra.pv = pietra.pvMax = 1000; nemico(s, n);
  assert.deepEqual([perso(chierica), perso(pietra) > 0], [0, true]);
});

test('Campionessa: la combo con uno sfidato tra John e Jane vale doppio per il pubblico', () => {
  const { s, n } = scontro('campionessa');
  Object.assign(n, { sfida: 2, mira: 'lei', marchiato: 1 });
  agisci(s, 'lui', 'affondo');
  assert.equal(s.favore, 2 * F.combo);
});

test('Gran colpo e Verdetto: colpiscono tutti, più deboli se il pubblico è con il party', () => {
  for (const [tipo, turni, faseDue] of [['beniamino', 3, false], ['campionessa', 3, true]]) {
    const a = DATI.azioniNemici[faseDue ? 'verdetto' : 'bordata'];
    for (const favore of [-2, 0, 2]) {
      const { s, n, chierica, lei } = scontro(tipo);
      Object.assign(n, { turni, faseDue, attacco: 60 }); s.favore = favore;
      const { pena } = DATI.nemici[tipo].regola, danno = e => Math.round(forza(n, e) * a.molt * (1 - a.pubblico * favore)) + Math.round(e.pvMax * pena.tutti * Math.max(0, -favore)), i = R.intenzione(s, n);
      assert.ok(i.tutti && i.pubblico && i.colpi.length === 4);
      for (const e of s.eroi) e.pv = e.pvMax * 10;
      R.avanza(s);
      assert.deepEqual([chierica, lei].map(e => e.pvMax * 10 - e.pv), [chierica, lei].map(danno), `${tipo} ${favore}`);
    }
  }
});

test('buff dell\'Arena: ognuno fa quello che dice, anche potenziato', () => {
  for (const potenziato of [false, true]) {
    const con = (id, tipo) => scontro(tipo, { buff: [id], potenziati: potenziato ? [id] : [] }), v = id => ({ ...DATI.buff[id], ...(potenziato && DATI.buff[id].potenziato) });
    const run = R.nuovaRun(2, progressi(), false, 'arena');
    vinci(run); run.offerta[0] = 'beniamini'; R.scegliBuff(run, 'beniamini'); if (potenziato) { run.potenziati = ['beniamini']; vinci(run); R.scegliBuff(run, run.offerta[0]); }
    assert.equal(run.favore, v('beniamini').livelli);
    let x = con('colpoDiScena'); x.n.pvMax = x.n.pv = Math.floor(x.lui.attacco / v('colpoDiScena').parte); x.n.pv *= 5;
    agisci(x.s, 'lui', 'fendente');
    assert.equal(x.s.favore, v('colpoDiScena').favore);
    x = con('facciaTosta'); x.s.favore = -3; nemico(x.s, x.n, 0);
    assert.equal(perso(x.chierica), Math.round(20 * (1 + 3 * F.nemici * v('facciaTosta').molt)));
    x = con('bis'); Object.assign(x.s, { favore: F.massimo - 1, energia: 0 }); x.n.marchiato = 1; x.s.nemici.push({ ...x.n, id: 'altro', marchiato: 0 });
    agisci(x.s, 'lui', 'affondo');
    assert.ok(x.s.basePotenziata && x.s.bis);
    const danno = Math.round(x.lei.attacco * (1 + x.s.intesa * G.intesaDanno) * (1 + x.s.favore * F.danno) * v('bis').molt);
    agisci(x.s, 'lei', 'freccia');
    assert.equal(5000 - x.s.nemici[1].pv, danno, 'colpisce anche gli altri');
    assert.equal(x.s.bis, false);
    x = con('fioriInCampo'); x.chierica.pv = 10; x.n.marchiato = 1;
    agisci(x.s, 'lui', 'affondo');
    assert.equal(x.chierica.pv, 10 + R.valoriBuff(x.s, 'fioriInCampo').cura);
    x = con('granFinale'); Object.assign(x.s, { favore: 2, energia: G.energiaMassima }); x.n.marchiato = 1;
    const ulti = R.dannoPrevisto(x.s, 'fuocoIncrociato', x.n), senza = scontro(); Object.assign(senza.s, { favore: 2, energia: G.energiaMassima }); senza.n.marchiato = 1;
    assert.ok(Math.abs(ulti / R.dannoPrevisto(senza.s, 'fuocoIncrociato', senza.n) - (1 + 2 * v('granFinale').bonus)) < 0.02);
    R.lanciaUlti(x.s, 'fuocoIncrociato', x.n.id);
    assert.equal(x.s.favore, 0);
  }
});

test('offerte: i buff dell\'Arena escono solo lì', () => {
  const conta = regione => {
    const usciti = {};
    for (let seme = 0; seme < 400; seme++) { const s = R.nuovaRun(seme, progressi(), false, regione); vinci(s); for (const id of s.offerta) usciti[id] = (usciti[id] || 0) + 1; }
    return usciti;
  };
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].regione === 'arena' && !DATI.buff[id].raro), arena = conta('arena');
  assert.equal(suoi.length, 5);
  assert.ok(suoi.every(id => arena[id] > arena.piuCritico * 1.2), JSON.stringify(arena));
  for (const altra of ['cripta', 'fucina']) { const usciti = conta(altra); assert.ok(suoi.every(id => !usciti[id])); }
});

test('Auto: non si ripete davanti al pubblico quando ha un\'alternativa', () => {
  // Conta solo chi aveva davvero altro da fare: non chi non può usare altre mosse, chi cura uno in pericolo e chi con quel colpo abbatte. Quante volte capita dipende da quanto sono duri gli scontri, il resto no
  let ripetute = 0, mosse = 0;
  const p = Object.assign(pronto(), { substat: null }), { soglia } = DATI.skill.cura;
  for (let seme = 0; seme < 600; seme++) {
    const s = R.nuovaRun(seme, p, false, 'arena');
    while (s.fase === 'avanza' || s.fase === 'azione') {
      if (s.fase !== 'azione') { R.avanza(s); continue; }
      const m = R.sceltaAutomatica(s), b = R.unita(s, m.bersaglio), noiosa = R.annoia(s, m.skill), altre = DATI.personaggi[s.attore].skill.some(k => k !== m.skill && !R.blocco(s, k));
      const urgente = m.skill === 'cura' && (b.pv < b.pvMax * soglia || R.inPericolo(R.previsioni(s)).includes(b.id));
      assert.ok(R.esegui(s, m.skill, m.bersaglio));
      if (!altre || urgente || (b?.lato === 'nemici' && b.pv <= 0)) continue;
      mosse++; ripetute += noiosa;
    }
  }
  assert.ok(mosse > 1000, String(mosse));
  assert.ok(ripetute / mosse < 0.04, `${ripetute}/${mosse}`);
});

// Prima di ogni azione nemica, l'intenzione mostrata deve essere quello che succede a ogni bersaglio
test('intenzioni esatte in run intere nell\'Arena', () => {
  const visti = {}, R = creaRegole(require('./carica')({ torre: false }).DATI);   // con le difese vere, come nel gioco, e senza il rinforzo della torre: se si cade presto certe mosse non si vedono mai
  for (let seme = 0; seme < 480; seme++) {
    const s = R.nuovaRun(seme, pronto({ nodi: seme % 2 ? Object.keys(DATI.nodi) : [] }), false, 'arena');
    if (seme % 4 === 0) s.buff.push('facciaTosta', 'incendio', 'fioriInCampo');
    if (seme % 5 === 0) s.buff.push('secondaVita', 'bis');
    for (let i = 0; s.fase !== 'sconfitta' && s.fase !== 'vittoria'; i++) {
      assert.ok(i < 5000);
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[seme % s.offerta.length]); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'azione') { const m = seme % 3 ? R.sceltaAutomatica(s) : { skill: DATI.personaggi[s.attore].skill[0], bersaglio: R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id }; R.esegui(s, m.skill, m.bersaglio); continue; }
      const previste = R.previsioni(s), prima = s.favore, barra = R.barraTurni(s), ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
      assert.ok(Math.abs(s.favore) <= F.massimo);
      if (k < 0) continue;
      const p = previste[ev[k].id], dopo = ev.slice(k);
      assert.equal(p.azione, ev[k].azione);
      visti[p.azione] = (visti[p.azione] || 0) + 1;
      if (p.tipo === 'acclama') assert.equal(s.favore, Math.max(-F.massimo, prima + p.favore));
      if (p.tipo === 'sfida') assert.equal(p.bersaglio, ev[k].sfidato);
      if (!ev[k].bersagli.length) continue;
      assert.deepEqual(p.colpi.map(c => c.id), ev[k].bersagli);
      for (const c of p.colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id), cade = dopo.some(e => e.tipo === 'morte' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito, c.cade], [danno.valore, danno.assorbito, cade]);
        const ritardo = dopo.find(e => e.tipo === 'ritardo' && e.id === c.id);   // la freccia: di quanti posti indietreggia
        assert.equal(!!ritardo, c.posti !== undefined);
        if (!ritardo) continue;
        const [da, verso] = [barra, ritardo.turni].map(b => b.slice(1).findIndex(t => t.id === c.id));
        if (da >= 0 && verso >= 0) { assert.equal(c.posti, verso - da); visti.spostati = (visti.spostati || 0) + 1; }
      }
    }
  }
  assert.ok(visti.spostati > 20, `${visti.spostati}`);
  for (const a of ['attacco', 'acclama', 'aizza', 'rete', 'balzo', 'mazzata', 'bordata', 'sfida', 'duello', 'annuncio', 'verdetto']) assert.ok(visti[a] > 20, `${a}: ${visti[a]}`);
});

test('salvataggio della versione 4: progressi intatti e la run in corso riprende', () => {
  const vecchio = JSON.parse(V4), letto = R.leggiSalvataggio(V4);
  assert.equal(vecchio.versione, 4);
  assert.ok(letto.convertito && letto.run);
  assert.deepEqual([letto.progressi.oro, letto.progressi.essenza, letto.progressi.healer, letto.progressi.tank, letto.progressi.nodi], [210, 35 + DATI.nodi.marchioDoppio.costo, 'chierica', 'pietra', []]);
  assert.equal(letto.progressi.completate.arena, 0);
  assert.ok(R.regioneAperta(letto.progressi, 'arena'));
  const s = letto.run;
  assert.equal(s.regione, 'fucina');
  finisci(s); R.incassa(letto.progressi, s);
  assert.equal(letto.progressi.completate.fucina, 2);
});

test('salvataggio nell\'Arena: si riprende identico, con favore e sfida', () => {
  const p = progressi(), s = R.iniziaRun(p, 9, false, 'arena');
  for (let i = 0; i < 14; i++) { if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else R.avanza(s); }
  Object.assign(s, { favore: -2, fase: 'avanza', attore: null });
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, JSON.parse(JSON.stringify(s)));
});

test('testi: le due lingue hanno le stesse chiavi e gli stessi valori da riempire', () => {
  const foglie = (o, via = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? foglie(v, `${via}${k}.`) : [[via + k, [...String(v).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join()]]));
  const en = Object.fromEntries(foglie(TESTI.en)), it = Object.fromEntries(foglie(TESTI.it));
  for (const k of ['buff', 'azioniNemici', 'nemici', 'regioni', 'gear']) for (const id of Object.keys(en).filter(x => x.startsWith(k + '.'))) assert.equal(it[id], en[id], id);
  for (const k of ['favore', 'favoreParty', 'favoreNemici', 'annoia', 'ovazione', 'favoreSu', 'favoreGiu', 'siSfida', 'ritarda', 'favoreMeno', 'pubblicoDecide']) assert.ok(`ui.${k}` in en && en['ui.' + k] === it['ui.' + k], k);
});
