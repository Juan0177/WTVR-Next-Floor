// Prove dell'Osservatorio: node --test prove/osservatorio.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { tappa } = require('./gear-vecchio');
const R = creaRegole(DATI), G = DATI.generali;
G.critProbabilita = 0;                        // niente caso

function progressi({ nodi = [], gear = {}, compagni = ['chierica', 'pietra'] } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  p.completate.osservatorio = 0;
  p.vinti.regina = 1;
  for (const [boss, pezzo, chi] of [['re', 'zannaRe', 'chierica'], ['colosso', 'piastra', 'pietra'], ['colosso', 'piastra', 'fuochista'], ['campionessa', 'lamaCampionessa', 'gladiatrice']]) {
    p.vinti[boss] = p.gear[pezzo] = 1;
    assert.ok(R.accogli(p, chi));
  }
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id));
  Object.assign(p.gear, gear);
  return Object.assign(p, { nodi });
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
// Con un solo nemico di questo tipo, molta vita e questo scudo
function scontro(tipo = 'guardastelle', { scudo, pv = 1e6, buff = [], potenziati = [], ...altro } = {}) {
  const s = R.nuovaRun(1, progressi(altro), false, 'osservatorio'), [n] = s.nemici, eroe = id => s.eroi.find(e => e.id === id);
  Object.assign(n, { tipo, pv, pvMax: pv, attacco: 20, attesa: 1, turni: 0, mira: 'lui', scudo: 0, esposto: 0, barra: 1 });
  Object.assign(s, { buff, potenziati, punti: 5, nemici: [n] });
  n.scudo = scudo ?? R.scudoMassimo(s, n);
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0, granito: 0 });
  return { s, n, lui: eroe('lui'), lei: eroe('lei'), chierica: eroe('chierica'), pietra: eroe('pietra') };
}
const agisci = (s, chi, skill, bersaglio) => { tocca(s, chi); const ev = R.esegui(s, skill, bersaglio ?? s.nemici[0].id); assert.ok(ev, skill); return ev; };
const nemico = (s, n) => { Object.assign(n, { attesa: 0 }); s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const lancia = (s, id, bersaglio) => { if (!DATI.ulti[id].di) s.ulti = id; s.energia = 1000; for (const e of s.eroi) if ('energia' in e) e.energia = 1000; tocca(s, 'lui'); const ev = R.lanciaUlti(s, id, bersaglio); assert.ok(ev, id); return ev; };
const cè = (ev, tipo) => ev.some(e => e.tipo === tipo);

test('l\'Osservatorio si apre finendo il Castello, dà pezzi unici suoi e porta il gear di livello 5', () => {
  const p = progressi();
  p.completate.castello = 0;
  assert.equal(R.iniziaRun(p, 1, false, 'osservatorio'), null);
  p.completate.castello = 1;
  assert.ok(R.iniziaRun(p, 1, false, 'osservatorio'));
  assert.deepEqual(R.uniciDi('osservatorio').map(id => DATI.gear[id].per).sort(), ['assassino', 'chierica', 'fuochista', 'gladiatrice', 'lei', 'lui', 'pietra']);
  assert.equal(R.portaGear('castello'), true);
  for (const [id, g] of Object.entries(DATI.gear)) if (g.iniziale) assert.equal(g.livelli[tappa(DATI, id, 5) - 1].dopo, 'castello', id);
});

test('scudo: una mossa troppo debole non lascia traccia, una abbastanza forte lo rompe ed espone', () => {
  const { s, n } = scontro(), pieno = n.scudo, { pv } = n;
  const ev = agisci(s, 'lui', 'fendente');
  assert.deepEqual([n.scudo, n.pv, n.esposto], [pieno, pv, 0]);
  assert.ok(cè(ev, 'scudoRegge') && !cè(ev, 'riverbero'), 'l\'attacco base non rimanda la luce');
  tocca(s, 'lui');
  n.scudo = R.dannoIntero(s, 'fendente', n);
  assert.equal(R.esitoColpo(s, 'fendente', n), 'rompe');
  assert.ok(cè(agisci(s, 'lui', 'fendente'), 'scudoRotto'));
  assert.deepEqual([n.scudo, n.esposto], [0, 1]);
  nemico(s, n);
  assert.equal(n.esposto, 0);
});

test('scudo: il danno in più passa alla vita, e chi colpisce insieme conta nella stessa mossa', () => {
  const { s, n } = scontro('guardastelle', { compagni: ['chierica', 'gladiatrice'] }), { pv } = n;
  tocca(s, 'gladiatrice');
  const intero = R.dannoIntero(s, 'unoDue', n), solo = R.dannoPrevisto(s, 'unoDue', n);
  assert.ok(intero > solo);
  n.scudo = intero - 5;
  assert.equal(R.esitoColpo(s, 'unoDue', n), 'rompe');
  agisci(s, 'gladiatrice', 'unoDue');
  assert.equal(n.scudo, 0);
  assert.ok(n.pv < pv);
});

test('riverbero: una mossa che costa punti e non basta brucia tutto il party, senza uccidere', () => {
  const { s, n, lui, lei } = scontro(), prima = s.eroi.map(e => e.pv), quota = DATI.nemici.guardastelle.riverbero;
  lei.pv = 1; prima[s.eroi.indexOf(lei)] = 1;
  tocca(s, 'lui');
  assert.equal(R.esitoColpo(s, 'affondo', n), 'regge');
  assert.ok(cè(agisci(s, 'lui', 'affondo'), 'riverbero'));
  s.eroi.forEach((e, i) => assert.equal(prima[i] - e.pv, e === lei ? 0 : Math.round(e.pvMax * quota), e.id));
  assert.equal(lui.pv > 0 && lei.pv, 1);
});

test('riverbero: le mosse che preparano sono sicure, le ulti no, e più nemici non lo moltiplicano', () => {
  for (const [chi, skill] of [['lei', 'marchio'], ['lui', 'spazzata'], ['lei', 'frecciaGelida']]) assert.ok(!cè(agisci(scontro().s, chi, skill), 'riverbero'), skill);
  const { s, n, lui } = scontro();
  s.nemici.push({ ...n, id: 'altro' });
  n.marchiato = 1;
  const { pv } = lui, ev = lancia(s, 'tempesta');
  assert.equal(ev.filter(e => e.tipo === 'riverbero').length, 1);
  assert.equal(pv - lui.pv, Math.round(lui.pvMax * DATI.nemici.guardastelle.riverbero));
});

test('Lustralenti rialza gli scudi rotti a tutti, e attacca se sono tutti su', () => {
  const { s, n } = scontro('lustralenti', { scudo: 0 });
  s.nemici.push({ ...n, id: 'altro', tipo: 'guardastelle', attesa: 80, esposto: 1 });
  const i = R.intenzione(s, n);
  assert.deepEqual([i.tipo, i.cupola, i.tutti], ['salda', true, true]);
  assert.equal(nemico(s, n).filter(e => e.tipo === 'scudoRialzato').length, 2);
  assert.ok(s.nemici.every(x => x.scudo === R.scudoMassimo(s, x) && x.esposto === 0));
  n.turni = 0;
  assert.equal(R.intenzione(s, n).azione, 'attacco');
});

test('Orologiaio: sotto il 20% torna al 40%, ogni volta, a meno che la mossa lo finisca', () => {
  const { s, n } = scontro('orologiaio', { pv: 100000, scudo: 0 }), { sotto, a } = G.rinascita;
  for (let i = 0; i < 2; i++) {
    n.pv = n.pvMax * sotto + 1;
    tocca(s, 'lui');
    assert.equal(R.esitoColpo(s, 'fendente', n), 'rinasce');
    assert.ok(cè(agisci(s, 'lui', 'fendente'), 'rinasce'));
    assert.equal(n.pv, n.pvMax * a);
  }
  n.pv = n.pvMax * 0.9;
  tocca(s, 'lui');
  assert.equal(R.esitoColpo(s, 'fendente', n), null);
  n.pv = R.dannoPrevisto(s, 'fendente', n);
  assert.equal(R.esitoColpo(s, 'fendente', n), 'cade');
  agisci(s, 'lui', 'fendente');
  assert.equal(n.pv, 0);
});

test('Astronoma: finita la prima barra si siede, torna l\'Orologiaio, poi si rialza con la barra piena', () => {
  const { s, n } = scontro('astronoma', { scudo: 0 }), { trono, fase2 } = DATI.nemici.astronoma;
  n.pv = 1; n.marchiato = 1;
  const seduta = agisci(s, 'lui', 'affondo');
  assert.ok(cè(seduta, 'siSiede') && cè(seduta, 'evocato') && s.fase !== 'buff');
  const [g] = s.nemici, { piani, forza } = DATI.regioni.osservatorio, vita = piani[0].gruppi[s.gruppo].vita * forza.vita * piani[0].torre.vita;
  assert.deepEqual([s.nemici.length, g.tipo, s.trono], [1, trono.chi, n]);
  assert.equal(g.pv, Math.round(Math.round(DATI.nemici[trono.chi].vita * vita) * trono.vita));
  assert.deepEqual([g.scudo, R.scudoMassimo(s, g), R.regolaAttiva(s, g)], [0, 0, null], 'sul trono non ha né lo scudo né la regola');
  assert.ok(R.previsioni(s)[n.id] === undefined && !R.barraTurni(s).some(t => t.id === n.id), 'da seduta non agisce');
  assert.equal(R.round(s), 1, 'la Furia ricomincia da capo');
  g.pv = 1;
  const alzata = agisci(s, 'lui', 'fendente');
  assert.ok(cè(alzata, 'siRialza'));
  assert.deepEqual([s.trono, s.nemici.at(-1), n.barra, n.pv, n.faseDue, n.marchiato], [null, n, 2, n.pvMax, true, 0]);
  assert.equal(n.scudo, Math.round(fase2.cupola * vita));
  Object.assign(n, { scudo: 0, pv: 1 });
  agisci(s, 'lui', 'fendente', n.id);
  assert.equal(n.pv, 0, 'finita l\'ultima barra cade');
});

test('più barre senza trono: il danno che avanza si perde e la barra nuova è piena', () => {
  DATI.nemici.prova = { ...DATI.nemici.cometa, barre: 3 };
  const { s, n } = scontro('prova', { scudo: 0, pv: 100000 });
  for (const barra of [2, 3]) {
    n.pv = 1;
    assert.ok(cè(agisci(s, 'lui', 'affondo'), 'nuovaBarra'));
    assert.deepEqual([n.barra, n.pv], [barra, n.pvMax]);
  }
  n.pv = 1; agisci(s, 'lui', 'fendente');
  assert.equal(n.pv, 0);
  delete DATI.nemici.prova;
});

test('salvataggio: la run riprende anche con l\'Astronoma seduta', () => {
  const p = progressi(), s = R.iniziaRun(p, 4, false, 'osservatorio'), [n] = s.nemici;
  Object.assign(n, { tipo: 'astronoma', scudo: 0, pv: 1, pvMax: 16000 }); s.nemici = [n];
  agisci(s, 'lui', 'fendente');
  assert.ok(s.trono);
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual(letto.run.trono, JSON.parse(JSON.stringify(n)));
  letto.run.nemici[0].pv = 1;
  assert.ok(cè(agisci(letto.run, 'lui', 'fendente'), 'siRialza'));
});

test('buff degli scudi: Eclissi, Costellazione, Stella cadente, Lente e Occhiali scuri', () => {
  const rompi = buff => { const x = scontro('guardastelle', { scudo: 1, buff }); x.s.punti = 1; x.s.nemici.push({ ...x.n, id: 'altro', scudo: 0 }); agisci(x.s, 'lui', 'fendente'); return x; };
  const nudo = rompi([]);
  assert.equal(rompi(['eclissi']).s.punti, nudo.s.punti + DATI.buff.eclissi.punti);
  assert.ok(rompi(['costellazione']).s.energia > nudo.s.energia);
  const stella = rompi(['stellaCadente']).s;
  assert.equal(stella.nemici[1].pvMax - stella.nemici[1].pv, R.valoriBuff(stella, 'stellaCadente').danno);

  const danno = buff => { const { s, n } = scontro('guardastelle', { buff }); tocca(s, 'lui'); return R.dannoPrevisto(s, 'fendente', n); };
  assert.ok(Math.abs(danno(['lente']) - danno([]) * (1 + DATI.buff.lente.bonus)) <= 1);

  const brucia = (buff, potenziati) => { const { s, lui } = scontro('guardastelle', { buff, potenziati }); agisci(s, 'lui', 'affondo'); return lui.pvMax - lui.pv; };
  assert.ok(Math.abs(brucia(['occhialiScuri']) - brucia([]) / 2) <= 1);
  assert.equal(brucia(['occhialiScuri'], ['occhialiScuri']), 0);
});

test('Allineamento vale per la prima ulti di John e Jane in ogni scontro', () => {
  const s = R.nuovaRun(1, progressi(), false, 'osservatorio');
  s.buff = ['allineamento'];
  const { s: x, n } = scontro('cometa', { scudo: 0, buff: ['allineamento'] });
  x.allineati = true; n.marchiato = 1;
  const { pv } = n; lancia(x, 'tempesta'); const primo = pv - n.pv;
  assert.equal(x.allineati, false);
  n.marchiato = 1; const dopo = n.pv; lancia(x, 'tempesta');
  assert.ok(primo > (dopo - n.pv) * 1.3);
});

test('Auto non spreca mosse forti contro uno scudo che non può rompere', () => {
  const { s, n } = scontro('astronoma');
  tocca(s, 'lui');
  assert.equal(R.sceltaAutomatica(s).skill, 'fendente');
  s.energia = 1000;
  assert.equal(R.ultiAutomatica(s), null);
  Object.assign(n, { scudo: 0, esposto: 1, marchiato: 1 });
  assert.equal(R.sceltaAutomatica(s).skill, 'affondo');
});

test('ogni piano si gioca fino in fondo con ogni squadra, e ogni colpo nemico toglie quanto annunciato', () => {
  let colpi = 0, troni = 0;
  for (const compagni of [['chierica', 'pietra'], ['chierica', 'gladiatrice'], ['pietra', 'fuochista'], ['gladiatrice', 'fuochista']]) for (const piano of [1, 4, 5, 8, 10]) for (let seme = 0; seme < 4; seme++) {
    const p = progressi({ compagni, nodi: seme % 2 ? Object.keys(DATI.nodi) : [] });
    p.ripartenza = { regione: 'osservatorio', piano, ulti: 'fuocoIncrociato', compagni, buff: [], energia: 50, energie: Object.fromEntries(compagni.map(id => [id, 50])), proprie: {}, roundPrecedenti: 0 };
    p.completate.osservatorio = 0;          // con i numeri della zona
    const s = R.nuovaRun(seme, p, true, 'osservatorio');
    for (const e of s.eroi) e.pv = e.pvMax *= 40;
    for (let i = 0; s.piano === piano && ['avanza', 'azione'].includes(s.fase); i++) {
      assert.ok(i < 4000);
      const u = R.ultiAutomatica(s);
      if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
      if (s.fase === 'azione') { const c = R.sceltaAutomatica(s); assert.ok(R.esegui(s, c.skill, c.bersaglio)); continue; }
      const previste = R.previsioni(s), ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      troni += cè(ev, 'siSiede');
      if (!azione?.bersagli.length || !previste[azione.id]?.colpi) continue;
      const dopo = ev.slice(ev.indexOf(azione));
      for (const c of previste[azione.id].colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id);
        assert.deepEqual([c.danno, c.assorbito], [danno.valore, danno.assorbito], azione.azione);
        colpi++;
      }
    }
    for (const n of s.nemici) assert.ok(n.pv >= 0 && n.pv <= n.pvMax);
  }
  assert.ok(colpi > 500, `${colpi} ${troni}`);
});

test('nemici, azioni, buff, nodi, pezzi unici e regione hanno i testi in tutte e due le lingue', () => {
  const tipi = new Set(DATI.regioni.osservatorio.piani.flatMap(x => (x.gruppi || []).flatMap(g => g.nemici)));
  assert.equal(tipi.size, 9);
  for (const lingua of ['en', 'it']) {
    const T = TESTI[lingua];
    for (const id of tipi) {
      assert.ok(T.nemici[id].nome && T.nemici[id].breve, id);
      for (const a of [...DATI.nemici[id].schema, ...(DATI.nemici[id].fase2?.schema || [])]) assert.ok(T.azioniNemici[a], a);
    }
    for (const gruppo of ['buff', 'nodi']) for (const id of Object.keys(DATI[gruppo]).filter(id => DATI[gruppo][id].regione === 'osservatorio')) assert.ok(T[gruppo][id].testo, id);
    for (const id of R.uniciDi('osservatorio')) assert.ok(T.gear[id], id);
    assert.ok(T.regioni.osservatorio.testo && T.stati.cupola && T.stati.barra && T.stati.rinasce && T.effettiGear.colpiForti);
  }
});

test('Coda di cometa: anche le braci di Fiammata e Divampa passano sotto allo scudo, se la mossa non lo rompe', () => {
  const prova = (id, { buff = ['codaCometa'], scudo, braci = 4, ...altro } = {}) => {
    const { s, n } = scontro('guardastelle', { compagni: ['chierica', 'fuochista'], buff, scudo, ...altro });
    n.braci = braci; tocca(s, 'fuochista');
    const previsto = { passa: R.passaSotto(s, id, n), esito: R.esitoColpo(s, id, n), tutto: R.dannoPrevisto(s, id, n) }, pieno = n.scudo, { pv } = n, f = s.eroi.find(e => e.id === 'fuochista');
    const ev = DATI.ulti[id] ? lancia(s, id) : agisci(s, 'fuochista', id);
    return { s, n, f, ev, previsto, pieno, persi: pv - n.pv };
  };
  for (const id of ['fiammata', 'divampa']) {
    const k = DATI.skill[id] || DATI.ulti[id], quante = 4 + (k.braci || 0), { f, n, ev, previsto, pieno, persi } = prova(id);
    assert.ok(Math.abs(persi - Math.min(quante, G.braci.massimo) * f.attacco * G.braci.molt * k.soffia) <= 1, id);
    assert.deepEqual([previsto.passa, previsto.esito, n.scudo], [persi, 'regge', pieno], 'il colpo resta allo scudo, che torna intero');
    assert.ok(cè(ev, 'riverbero'), 'uno scudo che regge rimanda la luce come sempre');
    const senza = prova(id, { buff: [] });
    assert.deepEqual([senza.persi, senza.previsto.passa], [0, 0]);
    const rompe = prova(id, { scudo: previsto.tutto - 5 });
    assert.deepEqual([rompe.previsto.esito, rompe.previsto.passa, rompe.persi, rompe.n.scudo], ['rompe', 0, 5, 0], 'se tutta la mossa basta, lo scudo cede come prima');
  }
  const cade = prova('fiammata', { pv: 10 });
  assert.equal(cade.previsto.esito, 'cade');
  assert.ok(cade.n.pv <= 0 && !cè(cade.ev, 'riverbero'));
  assert.equal(prova('fiammata', { braci: 0 }).persi, 0, 'senza braci non passa niente');
});

test('battuta l\'Astronoma arriva l\'Assassino: il danno puro passa sotto agli scudi, e Controluce li rompe', () => {
  assert.equal(DATI.personaggi.assassino.arrivo, DATI.regioni.osservatorio.capo);
  const p = progressi({ compagni: ['pietra'] });
  assert.equal(R.reclutaInArrivo(p), null);
  p.vinti.astronoma = p.gear.mezzanotte = 1;
  assert.equal(R.reclutaInArrivo(p), 'assassino');
  assert.ok(R.accogli(p, 'assassino') && (p.reclute.includes('assassino')));
  if (p.parata !== 'assassino') assert.ok(R.scegliRecluta(p, 'assassino'));
  const parata = buff => {
    const s = R.nuovaRun(1, p, false, 'osservatorio'), [n] = s.nemici;
    Object.assign(n, { tipo: 'guardastelle', pv: 1e6, pvMax: 1e6, attacco: 100, attesa: 0, turni: 0, mira: 'lui', barra: 1 });
    Object.assign(s, { buff, nemici: [n], fase: 'avanza' });
    for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0, granito: 0 });
    n.scudo = R.scudoMassimo(s, n);
    s.eroi.find(e => e.id === 'lui').protetto = 1;
    for (let i = 0; i < 20 && s.fase !== 'parata'; i++) { n.attesa = 0; R.avanza(s); }
    assert.equal(s.fase, 'parata');
    const prima = n.scudo;
    return { ev: R.risolviParata(s, 'perfetta'), n, prima };
  };
  const senza = parata([]), con = parata(['controluce']);
  assert.ok(senza.n.pv < 1e6 && senza.n.scudo === senza.prima);
  assert.ok(cè(con.ev, 'scudoRotto') && con.n.scudo === 0);
});

test('Auto non prova a parare per chi è già a terra', () => {
  const p = progressi({ compagni: ['pietra'] });
  p.vinti.astronoma = p.gear.mezzanotte = 1;
  assert.ok(R.accogli(p, 'assassino'));
  if (p.parata !== 'assassino') assert.ok(R.scegliRecluta(p, 'assassino'));
  for (let seme = 0; seme < 150; seme++) {
    const s = R.nuovaRun(seme, p, false, 'osservatorio');
    for (const e of s.eroi) if (e.id !== 'assassino') e.pv = 0;
    for (let i = 0; i < 40 && !['sconfitta', 'buff'].includes(s.fase); i++) {
      if (s.fase === 'parata') { R.risolviParata(s, 'perfetta'); continue; }
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      const m = R.sceltaAutomatica(s);
      assert.ok(R.esegui(s, m.skill, m.bersaglio), `seme ${seme}: ${m.skill} su ${m.bersaglio}`);
    }
  }
});
