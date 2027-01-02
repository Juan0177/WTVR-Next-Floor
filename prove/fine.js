// La fine della run: il primato di tutta la run nelle regole, la pagina che lo racconta e "Ripeti", che ricomincia dalla stessa porta. node --test prove/fine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Controller, Partita, schermata, dentro } = require('./schermata'), { MAPPE, mappaDi, CASELLA, TOMBE } = require('../grafica/mappe.js'), D = R.dati;
const LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [360, 640], [1280, 720]], SEI = require('./carica').seiGilda(DATI), copia = x => JSON.parse(JSON.stringify(x)), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const Borgo = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'MAPPE', 'mappaDi', 'CASELLA', 'TOMBE', 'Phaser', 'Effetti', leggi('borgo.js') + leggi('quest.js') + leggi('carro.js') + '; return Borgo;')(ASPETTO, DATI, D, R, TESTI, MAPPE, mappaDi, CASELLA, TOMBE, { Scene: class {} }, { fai() {} });

// Tutto finito, con la gilda al completo. squadra: chi va con John e Jane
function progressi({ squadra = ['chierica', 'pietra', 'fuochista', 'assassino'], volte = 3 } = {}) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = volte;
  Object.assign(p, { oro: 1e7, quest: 3, prove: 1 });
  p.stampede.vinte = 1;
  for (const id of R.unici) p.gear[id] = 1;
  require('./carica').sede(R, p); for (const id of SEI) R.arruola(p, id);
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  for (const id of squadra) R.scegliRecluta(p, id);
  p.oro = 1e5;
  return p;
}
const unaRun = () => { const s = R.iniziaRun(progressi(), 3, false, 'castello'); R.conta(s, []); return s; }, colpo = (id, valore, altro) => ({ tipo: 'danno', id, valore, cambi: { pv: 1 }, ...altro });
// Fino alla fine, contando come fa l'interfaccia. perde: da quale piano, o ondata, la squadra non regge più. esce: a quale ondata si torna su
function gioca(s, { perde = Infinity, esce = 3, guarda = () => {} } = {}) {
  R.conta(s, []);
  for (let i = 0; R.inCorso(s) && i < 6000; i++) {
    let ev = [];
    if (['avanza', 'azione', 'parata'].includes(s.fase)) {
      const cade = (s.ondata || s.piano) >= perde;
      for (const e of s.eroi) if (e.pv > 0) Object.assign(e, cade ? { pv: 1, scudo: 0 } : { pvMax: 1e9, pv: 1e9, attacco: Math.max(50, ...s.nemici.map(n => n.pvMax / 4)) });
      if (cade) for (const n of s.nemici) if (n.pv > 0) n.pv = n.pvMax;
      if (s.fase === 'parata') ev = R.risolviParata(s, cade ? 'fallita' : 'perfetta'); else if (s.fase === 'avanza') ev = R.avanza(s); else { const u = R.ultiAutomatica(s), m = u || R.sceltaAutomatica(s); ev = u ? R.lanciaUlti(s, u.ulti, u.bersaglio) : R.esegui(s, m.skill, m.bersaglio); }
    } else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'schieramento') R.entraMeta(s);
    else if (s.fase === 'bivio') { if (s.ondata >= esce) ev = R.esciOndate(s); else R.rilancia(s); } else assert.fail(s.fase);
    R.conta(s, ev);
    guarda(s, ev);
  }
  assert.ok(!R.inCorso(s));
  return s;
}

// --- Le regole ---
test('il colpo più forte è di tutta la run: il conto riparte, il primato no, e dice a che piano e su chi', () => {
  const s = unaRun(), [uno, due] = s.nemici, tipi = [uno.tipo, due.tipo];
  R.conta(s, [{ tipo: 'azione', id: 'lui', skill: 'spazzata' }, colpo(uno.id, 300), colpo(due.id, 200)]);
  s.scontro++; s.piano++; s.nemici = copia(s.nemici).map(n => ({ ...n, id: n.id + 'x' }));
  R.conta(s, []);
  R.conta(s, [{ tipo: 'azione', id: 'lei', skill: 'freccia' }, colpo(s.nemici[0].id, 100)]);
  assert.equal(s.conto.forte.totale, 100);
  assert.deepEqual(s.primato.forte, { totale: 500, tipo: 'mossa', da: ['lui'], id: 'spazzata', dove: 1, su: tipi });
  assert.deepEqual(s.primato.danni, { lui: 500, lei: 100 });
});
test('un colpo che chiude lo scontro mentre comincia quello dopo resta al piano e al nemico giusto', () => {
  const s = unaRun(), [uno] = s.nemici, { tipo } = uno;
  s.scontro++; s.piano++; s.nemici = [{ ...copia(uno), tipo: 'regina' }];     // le regole sono già al piano dopo, dove c'è un altro con lo stesso nome
  R.conta(s, [{ tipo: 'azione', id: 'lei', skill: 'freccia' }, colpo(uno.id, 700)]);
  assert.deepEqual([s.primato.forte.dove, s.primato.forte.su], [1, [tipo]]);
  assert.ok(s.contoPrima);
});
test('in run intere, con una squadra e con due, il primato è il massimo dei colpi e la somma dei danni, e i livelli sono quelli saliti', () => {
  for (const regione of ['cripta', 'arena', 'giardino']) {
    const p = progressi(), s = R.iniziaRun(p, 11, false, regione), saliti = {};
    let forte = 0, danni = 0;
    gioca(s, { guarda: (s, ev) => { for (const e of ev) { if (e.somma) { forte = Math.max(forte, e.somma); if (e.da.length) danni += e.valore + (e.assorbito || 0); } if (e.tipo === 'livello') for (const x of e.saliti) saliti[x.id] = x.livello; } } });
    assert.equal(s.fase, 'vittoria');
    assert.ok(forte > 0 && Math.abs(s.primato.forte.totale - forte) < 1, regione);
    assert.ok(Math.abs(Object.values(s.primato.danni).reduce((t, n) => t + n, 0) - danni) < 1 + danni * 1e-9, regione);
    assert.deepEqual(s.primato.livelli, saliti);
    assert.ok(s.primato.forte.su.length && s.primato.forte.su.every(id => D.nemici[id]), regione);
    if (regione === 'giardino') assert.ok(['lui', 'lei'].some(id => s.primato.danni[id]) && SEI.some(id => s.primato.danni[id]), 'tutte e due le squadre');
  }
});
test('si salva e si riprende; rovinato si butta da solo e la run resta', () => {
  const p = progressi(), s = R.iniziaRun(p, 3, false, 'castello'), riletta = cambia => { const x = copia(s); cambia(x); return R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run; };
  R.conta(s, []); R.conta(s, [{ tipo: 'azione', id: 'lui', skill: 'spazzata' }, colpo(s.nemici[0].id, 40.5)]);
  assert.deepEqual(riletta(() => {}).primato, s.primato);
  const rovine = [x => { x.primato = 7; }, x => { x.primato = null; }, x => { x.primato.danni = null; }, x => { x.primato.danni.lui = 'tanti'; }, x => { x.primato.danni.nessuno = 3; }, x => { x.primato.livelli = { lui: -1 }; }, x => { delete x.primato.livelli; },
    x => { x.primato.forte.id = 'boh'; }, x => { x.primato.forte.da = ['nessuno']; }, x => { x.primato.forte.totale = null; }, x => { x.primato.forte.su = ['nessuno']; }, x => { x.primato.forte.dove = 'qui'; }, x => { delete x.primato.forte.su; }];
  for (const rovina of rovine) { const y = riletta(rovina); assert.ok(y, String(rovina)); assert.equal(y.primato, undefined, String(rovina)); R.conta(y, []); assert.deepEqual(y.primato, { forte: null, danni: {}, livelli: {} }); }
  const vecchia = riletta(x => { delete x.primato; delete x.conto; });
  assert.ok(vecchia && !vecchia.primato, 'una run di prima si riprende');
  assert.equal(riletta(x => { x.conto.attacco.su = 3; }).conto, undefined);
  assert.equal(riletta(x => { x.daGuardiano = 'sì'; }).daGuardiano, undefined);
});
test('ripartendo dal guardiano il primato è vuoto, e la run ricorda da dove è partita', () => {
  const p = progressi(), s = gioca(R.iniziaRun(p, 5, false, 'castello'), { perde: 7 });
  R.incassa(p, s);
  assert.ok(p.ripartenza && s.primato.forte && !s.daGuardiano);
  const nuova = R.iniziaRun(p, 6, true);
  assert.ok(nuova.daGuardiano && !nuova.primato);
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, nuova)).run.daGuardiano, true);
  assert.ok(!R.iniziaRun(p, 6, false, 'castello').daGuardiano);
});

// --- La pagina ---
const LUNGHI = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'Maddalenaa']));
// run(p, partita): la run già finita. scene: quelle viste, tutte se non lo si dice
function finita(run, { lingua = 'it', formato = [640, 360], pr = progressi(), nomi = {}, scene = [...Object.keys(ASPETTO.borgo.scene), ...Object.keys(ASPETTO.introduzioni), ...ASPETTO.borgo.segnate] } = {}) {
  const S = schermata(lingua, ...formato, s => { s.cambiaTab = null; if (s.luogo && s.luogo !== 'villaggio') s[s.luogo](s.corpo, s.partita); }, nomi), p = S.partita;
  S.taglia = function (x, y, l, a, contenuto) { Object.assign(this, { vista: { x, y, l, a }, massimo: Math.max(0, contenuto - a) }); };
  S.vaiA = function (y) { this.scorre = y; };
  const borgo = Object.assign(Object.create(Borgo.prototype), { partita: p, arriva() {} });
  Object.assign(p, { schermate: S, progressi: pr, scene, scoperte: Object.keys(D.regioni), borgo, partenze: 0, piano() { this.partenze++; }, ferma() {}, stato: run(pr) });
  R.incassa(pr, p.stato);
  Object.assign(S, { luogo: 'riepilogo', vai(l) { this.luogo = l; this.rifai(); } });
  S.rifai();
  return S;
}
const torre = (come, regione = 'castello', altro = {}) => pr => gioca(R.iniziaRun(pr, 5, false, regione), come), scritte = S => [...S.cornice.scritte, ...S.corpo.scritte].map(q => q.t).join(' '), ripeti = S => S.cornice.tocchi.find(t => t.tasto === 'ripeti'), torna = S => S.cornice.pulsanti.find(b => [S.v('indietro'), S.partita.t('cimitero.ritorna')].includes(b.t));
function controlla(S, caso) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato, copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
  for (const q of [...f.scritte, ...f.schede]) assert.ok(q.x >= 10 && q.x + q.l <= S.vista.l - 10, `${caso}: "${q.t}" esce dal riquadro (${q.x}, ${q.l})`);
  for (const q of [...f.scritte, ...c.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}?|\b(grafica|nemici|buff|regioni|villaggio)\.\w/, caso);
  for (const q of f.scritte) { const r = f.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); if (r) assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal suo riquadro`); }
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { for (const k of l.slice(i + 1)) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
  for (const b of c.pulsanti) {
    assert.ok(b.x >= 8 && b.x + b.l <= largo - 8 && b.y + b.a <= alto - 6 && b.y - 7 >= S.vista.y + S.vista.a, `${caso}: "${b.t}" fuori posto`);
    assert.ok(b.l - c.larga(b.t) >= 16, `${caso}: "${b.t}" è stretto`);
    for (const q of c.scritte) assert.ok(dentro(q, b) || q.y + q.a <= b.y - 7 || q.x + q.l <= b.x || q.x >= b.x + b.l || q.y >= b.y + b.a, `${caso}: "${q.t}" sotto al tasto di "${b.t}"`);
  }
  assert.ok(torna(S), `${caso}: si può sempre tornare`);
}
test('niente esce e niente si copre: torre, due squadre, Sotterranei e ombre, vinte e perse, in due e in sei', () => {
  const casi = [['torre persa', torre({ perde: 7 })], ['torre vinta', torre()], ['due squadre', torre({}, 'giardino')], ['Sotterranei', pr => gioca(R.iniziaOndate(pr, 5, 'pozzo'))], ['Sotterranei persi', pr => gioca(R.iniziaOndate(pr, 5, 'pozzo', SEI), { perde: 3 })],
    ['caduti subito', torre({ perde: 1 })], ['ombra', pr => gioca(R.iniziaOmbra(pr, 5, 'custode', null, 10))], ['ombra persa', pr => gioca(R.iniziaOmbra(pr, 5, 'regina', SEI), { perde: 1 })], ['prima volta', torre({}, 'castello'), 0]];
  for (const [nome, run, volte = 3] of casi) for (const squadra of [undefined, []]) {
    const pronti = progressi({ squadra }); if (!volte) { pronti.completate.castello = 0; for (const id of R.uniciDi('castello')) pronti.gear[id] = 0; }
    let fatta; const una = pr => (fatta ??= run(pr));
    for (const lingua of LINGUE) for (const formato of FORMATI) for (const nomi of [{}, LUNGHI]) for (const grande of [1, 1e6]) {
      const S = finita(una, { lingua, formato, nomi, pr: copia(pronti) }), { primato: P } = S.partita.stato, prima = copia(P);
      P.forte.totale *= grande; for (const id in P.danni) P.danni[id] *= grande;
      S.rifai();
      controlla(S, `${nome}, ${lingua}, ${formato.join('x')}, ${squadra ? 'in due' : 'in sei'}, x${grande}`);
      assert.ok(scritte(S).includes(S.partita.t('grafica.resoconto.forte')));
      Object.assign(P, prima);
    }
  }
});
test('nel primo scontro senza un colpo la pagina si apre lo stesso', () => {
  const S = finita(pr => { const s = R.iniziaRun(pr, 5, false, 'castello'); s.fase = 'sconfitta'; return s; });
  controlla(S, 'senza primato');
  assert.ok(!scritte(S).includes(S.partita.t('grafica.resoconto.forte')) && scritte(S).includes(S.v('niente')));
});
test('i buff ci sono tutti con il loro nome, e di quello scelto si legge il testo; con due squadre quelli di tutte e due', () => {
  for (const regione of ['castello', 'giardino']) for (const lingua of LINGUE) {
    const S = finita(torre({}, regione), { lingua }), p = S.partita, { stato: s } = p, tutti = [...s.buff, ...(s.schiera ? s.schiera.altra.buff : [])], nomi = S.corpo.tocchi.filter(t => t.sopra);
    assert.equal(nomi.length, tutti.length);
    for (const id of tutti) assert.ok(scritte(S).includes(p.t(`buff.${id}.nome`)), id);
    nomi[0].azione();
    const primo = S.buffLetto; S.cambiaTab(-1); assert.equal(S.buffLetto, tutti.length - 1); S.cambiaTab(1); assert.equal(S.buffLetto, primo);
    const alti = new Set(tutti.map((_, i) => { S.buffLetto = i; S.rifai(); return S.corpo.y; })); assert.equal(alti.size, 1, 'leggendone un altro la pagina non si muove');
  }
  const S = finita(pr => gioca(R.iniziaOndate(pr, 5, 'castello'))); assert.ok(!scritte(S).includes(S.fine('buff')));
});
test('le voci di sempre non spariscono', () => {
  const pr = progressi(); pr.completate.castello = 0; for (const id of R.uniciDi('castello')) pr.gear[id] = 0;
  const S = finita(torre(), { pr, formato: [1280, 720] }), p = S.partita, { stato: s } = p, g = s.guadagni, letto = scritte(S);
  for (const voce of ['oroNemici', 'oroPiani', 'essenzaCapi', 'essenzaBuff']) { assert.ok(g[voce], voce); assert.ok(letto.includes(S.v(voce)) && letto.includes('+' + p.cifra(g[voce])), voce); }
  for (const t of [S.v('totale'), p.t('gear.' + g.pezzo), S.v('valute', R.totaleGuadagni(s)), p.t('regioni.castello.vittoria'), p.t('ui.riepilogo', { round: R.roundTotali(s) }), p.nomeRegione('osservatorio')]) assert.ok(letto.includes(t), t);
  for (const k of R.MATERIALI) assert.ok(letto.includes('+' + p.cifra(g[k])), k);
  const persa = finita(torre({ perde: 7 })); assert.ok(scritte(persa).includes(persa.partita.t('grafica.zona.salvata')));
  const sotto = finita(pr => gioca(R.iniziaOndate(pr, 5, 'castello'), { perde: 3 })), { stato } = sotto.partita; assert.ok(scritte(sotto).includes(sotto.partita.testoBottino(R.bottino(stato))));
});

// --- Ripeti ---
const riparte = S => { ripeti(S).azione(); return S.partita.stato; };
test('Ripeti ricomincia la stessa cosa con la stessa squadra, e il pulsante acceso resta quello per tornare', () => {
  const S = finita(torre({ perde: 3 })), vecchia = S.partita.stato, salvati = S.partita.salvati;
  assert.ok(!ripeti(S).vivo && S.cornice.tocchi.find(t => t.vivo));
  const nuova = riparte(S);
  assert.deepEqual([nuova.regione, nuova.piano, nuova.fase, !!nuova.primato, S.partita.partenze], ['castello', 1, 'avanza', false, 1]); assert.notEqual(nuova, vecchia); assert.ok(S.partita.salvati > salvati, 'si salva come entrando');
  const gilda = finita(pr => gioca(R.iniziaSeconda(pr, 5, 'castello', SEI.slice(1)), { perde: 3 })); gilda.partita.riserve = [SEI[0]];
  gilda.rifai(); assert.deepEqual(riparte(gilda).eroi.map(e => e.id), SEI.slice(1));
  for (const seconda of [false, true]) {
    const o = finita(pr => gioca(R.iniziaOndate(pr, 5, 'castello', seconda ? SEI : null))); o.conGilda = !seconda; o.rifai();
    let s = riparte(o); assert.deepEqual([s.ondata, !!s.gilda], [1, seconda]);
    const t = finita(pr => gioca(R.iniziaOmbra(pr, 5, 'regina', seconda ? SEI : null, 4), { perde: seconda ? 1 : 99 }));
    s = riparte(t); assert.deepEqual([s.tomba, s.volte, !!s.gilda], ['regina', 4, seconda]);
  }
  const due = riparte(finita(torre({ perde: 2 }, 'giardino'))); assert.ok(due.schiera && !due.daGuardiano);
});
test('superato il guardiano si riparte da lì, anche partiti dal piano 1; senza run salvata dal piano 1', () => {
  const S = finita(torre({ perde: 7 })), p = S.partita;
  const salvata = copia(p.progressi), uno = finita(torre({ perde: 2 }));
  assert.ok(scritte(uno).includes(uno.fine('ripetiDa', { piano: 1 }))); assert.equal(riparte(uno).piano, 1);
  assert.ok(scritte(S).includes(S.fine('ripetiDa', { piano: 6 })));
  const dopo = riparte(S); assert.ok(dopo.daGuardiano && dopo.piano === 6 && dopo.buff.length && p.progressi.ripartenza); assert.equal(p.partenze, 1);
  const G = finita(pr => gioca(R.iniziaRun(pr, 5, true), { perde: 7 }), { pr: copia(salvata) });
  assert.ok(scritte(G).includes(G.fine('ripetiDa', { piano: 6 })));
  const s = riparte(G); assert.ok(s.daGuardiano && s.piano === 6 && s.buff.length); assert.equal(G.partita.partenze, 1);
  const V = finita(pr => gioca(R.iniziaRun(pr, 5, true)), { pr: copia(salvata) }); assert.equal(V.partita.progressi.ripartenza, null);
  assert.ok(scritte(V).includes(V.fine('ripetiDa', { piano: 1 }))); assert.equal(riparte(V).piano, 1);
});
test('non c\'è quando prima serve il villaggio, e la pagina lo dice', () => {
  const nuovo = prima => { const pr = progressi(); prima(pr); return pr; }, senza = (S, dice, caso) => { assert.ok(!ripeti(S), caso); assert.equal(scritte(S).includes(S.fine('novita')), dice, caso); assert.ok(torna(S), caso); };
  senza(finita(torre(), { pr: nuovo(p => { p.completate.castello = 0; }) }), false, 'prima vittoria');
  senza(finita(torre({ perde: 2 }), { pr: nuovo(p => { p.reclute = p.reclute.filter(id => id !== 'gladiatrice'); }) }), true, 'arriva qualcuno');
  senza(finita(torre({ perde: 2 }), { scene: [] }), true, 'una scena da vedere');
  senza(finita(torre({ perde: 2 }), { pr: nuovo(p => { p.quest = 2; p.gilda = p.gilda.filter(id => id !== 'juan'); }), scene: [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate].filter(s => s !== 'passante') }), true, 'il passante');
  const provaVinta = pr => { const s = R.iniziaOmbra(pr, 5, R.PROVA); s.prove++; s.fase = 'uscita'; return s; }, provaPersa = pr => { const s = R.iniziaOmbra(pr, 5, R.PROVA); s.fase = 'sconfitta'; return s; };
  assert.ok(!ripeti(finita(provaVinta))); assert.equal(riparte(finita(provaPersa)).tomba, R.PROVA);
  const casa = finita(pr => { const s = R.iniziaRun(pr, 5, false, 'casa'); s.fase = 'vittoria'; s.completate.casa++; return s; });
  assert.ok(!ripeti(casa)); assert.ok(casa.cornice.pulsanti.some(b => b.t === casa.inCasa('riporta.titolo')) && torna(casa));
});
test('quello che il villaggio ha da dire è quello che racconta davvero: finito quello, si può ripetere', async () => {
  const p = Object.assign(Object.create(Partita.prototype), { lingua: 'it', progressi: progressi(), scene: ['passante'], salva() {} }), b = Object.assign(Object.create(Borgo.prototype), { partita: p, salutato: true, gente: [], async battute() {}, async davantiAlCarro() {}, passa: f => f(), porta() {}, async duetto(nome) { if (!p.scene.includes(nome)) p.scene.push(nome); }, async moneta() { p.scene.push('moneta'); }, arriva() {} });
  p.squadra = p.squadraNuova();
  let giri = 0;
  while (b.novita && giri < 6) { if (p.attendeRitorno()) p.scene.push('ritorno'); b.rientrati = true;   // il ritorno del rapito si vede prima di arrivare al villaggio (finale.js)
    await b.racconta(); giri++; }
  assert.ok(giri > 0 && giri < 6, `${giri}`); assert.ok(!b.novita);
});
test('premendo in fretta non si riparte; R e il pulsante delle ulti sì, i numeri no', () => {
  const { Controller: C } = new Function('ASPETTO', 'TESTI', 'Phaser', 'Effetti', leggi('controller.js') + '; return { Controller };')(ASPETTO, TESTI, { Scene: class {} }, { tocco: f => f(), fai() {} });
  const tasto = key => C.daTastiera({ key, target: { tagName: 'BODY' } }), S = finita(torre({ perde: 3 })), p = S.partita;
  C.partita = p; C.quieta = 0;
  assert.equal(C.numerate().length, 0); assert.equal(C.iniziale(C.voci()).t.testo, undefined); assert.ok(C.iniziale(C.voci()).t.vivo, 'il cursore parte da quello per tornare');
  Controller.quieta = performance.now() + 1e5; ripeti(S).azione(); assert.equal(p.partenze, 0); Controller.quieta = 0;
  tasto('1'); assert.equal(p.partenze, 0);
  tasto('ArrowDown'); assert.equal(S.scorre, 42);
  tasto('r'); assert.equal(p.partenze, 1);
  const altra = finita(torre({ perde: 3 })); C.partita = altra.partita; C.pagina('ulti'); assert.equal(altra.partita.partenze, 1);
  const vinta = finita(torre(), { scene: [] }); C.partita = vinta.partita; C.pagina('ulti'); tasto('r'); assert.equal(vinta.partita.partenze, 0, 'senza il pulsante non succede niente');
});
test('i testi ci sono in tutte le lingue', () => { for (const l of LINGUE) assert.deepEqual(Object.keys(TESTI[l].grafica.fine), Object.keys(TESTI.en.grafica.fine), l); });
