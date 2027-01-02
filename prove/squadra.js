// La pagina della squadra: chi viene, le combinazioni e le ulti, per la storia, la gilda, le due insieme e la Stampede: node --test prove/squadra.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { Controller: finto, ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata');
const D = R.dati, LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 915], [541, 981]], PARTI = ['membri', 'insieme', 'ulti'], SEI = require('./carica').seiGilda(DATI);
const copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a, chiaro = t => t.replace(/\s+/g, ' ').trim();
const LARGHI = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'WWWWWWWWWW']));
const PAGINE = { storia: ['squadraTorre', S => { S.regioneScelta = 'teatro'; }], due: ['squadraTorre', S => { S.regioneScelta = 'giardino'; }], pozzo: ['squadraTorre', S => { S.regioneScelta = 'pozzo'; }], gilda: ['squadraGilda'], tomba: ['squadraTomba', S => { S.tombaScelta = R.tombe[0]; }], stampede: ['squadraStampede'] };

// Tutto finito, o solo le prime "finite" zone
function pagina(quale, lingua = 'it', [largo, alto] = [640, 360], { nomi, finite = 99, prepara = () => {} } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi), p = S.partita, pr = p.progressi, [luogo, prima = () => {}] = PAGINE[quale], regioni = Object.keys(DATI.regioni);
  if (finite > regioni.length) { for (const m of [pr.completate, pr.vinti]) for (const id in m) m[id] = 1; Object.assign(pr, { oro: 1e7, quest: 3, ultiComprate: [...R.ultiInVendita] }); pr.stampede.vinte = 1; require('./carica').sede(R, pr); SEI.forEach(id => R.arruola(pr, id)); }
  else for (const id of regioni.slice(0, finite)) { pr.completate[id] = 1; for (const c in pr.vinti) if (R.postoCapo(c).regione === id) pr.vinti[c] = 1; }
  for (const id of regioni) if (pr.completate[id]) for (const g of R.uniciDi(id)) pr.gear[g] = 1;
  for (let id; (id = R.reclutaInArrivo(pr));) R.accogli(pr, id);
  Object.assign(p, { scoperte: regioni, schermate: S, borgo: { arriva() {} } });
  Object.assign(S, { luogo, conGilda: false, regioneScelta: regioni[0], quadro: { mostra: () => [] } });
  Object.assign(S.corpo, { taglio: null });
  S.vai = l => { S.luogo = l; S.rifai(); };
  prima(S); prepara(S, pr);
  S.rifai();
  return S;
}
const testi = S => chiaro([...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' '));
const caselle = S => S.corpo.tocchi.filter(t => t.elenco), casella = (S, id) => caselle(S).find(t => t.elenco[1] === id);
const pulsante = (S, t) => S.cornice.pulsanti.find(b => b.t === t), premi = (S, t) => { const b = pulsante(S, t); assert.ok(b && !b.spento, `manca "${t}"`); S.cornice.tocchi.find(q => q.bottone && q.x === b.x && q.y === b.y).azione(); };
// interi: i nomi delle combinazioni e delle ulti si leggono per intero
function controlla(S, caso, interi = true) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato;
  for (const q of [...f.scritte, ...f.schede]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" esce dall'elenco (${q.x}, ${q.l})`);
  for (const q of [...c.scritte, ...c.schede, ...c.pulsanti]) assert.ok(q.x >= 0 && q.x + q.l <= largo && q.y + q.a <= alto, `${caso}: "${q.t ?? 'un riquadro'}" esce dallo schermo`);
  for (const q of [...f.scritte, ...c.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}?|\b(grafica|squadra|sede|stampede|gilda|sinergie)\.\w/, caso);
  for (const t of caselle(S)) for (const q of f.scritte) if (copre(t, q)) assert.ok(q.x >= t.x + 4 && q.x + q.l <= t.x + t.l - 4 && dentro(q, t), `${caso}: "${q.t}" tocca il bordo della sua casella`);
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { for (const k of l.slice(i + 1)) if (q.t && k.t) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
  for (const b of c.pulsanti) for (const q of c.scritte) if (copre(b, q)) assert.ok(q.x >= b.x + 8 && q.x + q.l <= b.x + b.l - 8, `${caso}: "${q.t}" è troppo vicina al bordo del pulsante`);
  if (!interi) return;
  if (S.parte === 'ulti') for (const g of S.formata.gruppi) for (const id of g.ids) if (R.ultiDi(id)) assert.ok(f.scritte.some(q => q.t === S.partita.nomeEroe(id)), `${caso}: il nome di ${id} non si legge intero`);
  for (const t of caselle(S)) {
    const detto = chiaro(f.scritte.filter(q => dentro(q, t)).map(q => q.t).join(' '));
    if (S.parte === 'ulti') assert.equal(detto, S.partita.nomeMossa(t.elenco[1]), caso);
    if (S.parte === 'insieme') { const k = S.legami(S.formata).find(k => k.dove === t.elenco[1]); assert.ok(detto.startsWith(S.nomeCombinazione(k)), `${caso}: "${detto}" non è ${S.nomeCombinazione(k)}`); }
    if (S.parte === 'membri') assert.ok(detto.startsWith(S.partita.nomeEroe(t.elenco[1])), `${caso}: "${detto}"`);
  }
}
const apri = (S, parte) => { S.parte = parte; S.rifai(); };

for (const lingua of LINGUE) for (const formato of FORMATI) test(`tutto dentro e niente tagliato o coperto, qualunque cosa si guardi: ${formato.join('x')} ${lingua}`, () => {
  for (const quale of Object.keys(PAGINE)) for (const parte of PARTI) {
    const S = pagina(quale, lingua, formato);
    apri(S, parte);
    const voci = caselle(S).map(t => t.elenco);
    assert.ok(voci.length > 5, `${quale} ${parte}`);
    for (const [chiave, id] of voci) { S[chiave] = id; S.rifai(); controlla(S, `${quale} ${parte} ${id}`); }
  }
});
test('i nomi più larghi e le squadre piccole, con i posti liberi, non rompono niente', () => {
  for (const lingua of LINGUE) for (const formato of [[640, 360], [360, 640], [851, 424]]) {
    for (const quale of Object.keys(PAGINE)) for (const parte of PARTI) { const S = pagina(quale, lingua, formato, { nomi: LARGHI }); apri(S, parte); for (const [chiave, id] of caselle(S).map(t => t.elenco)) { S[chiave] = id; S.rifai(); controlla(S, `nomi larghi ${quale} ${parte} ${id}`, false); } }
    for (let finite = 1; finite < 8; finite++) for (const parte of PARTI) for (const vuota of [false, true]) {
      const S = pagina('storia', lingua, formato, { finite, prepara: (S, pr) => { S.regioneScelta = Object.keys(DATI.regioni)[0]; if (vuota) for (const id of R.squadra(pr).slice(2)) R.lasciaRecluta(pr, id); } });
      apri(S, parte); controlla(S, `${finite} zone, ${parte}`);
      if (vuota && parte === 'membri') assert.ok(testi(S).includes(S.sq('libero')));
    }
  }
});
test('di tutti si vedono insieme ruolo e statistiche, senza toccare niente', () => {
  for (const quale of Object.keys(PAGINE)) {
    const S = pagina(quale), p = S.partita;
    for (const t of caselle(S)) {
      const id = t.elenco[1], detto = chiaro(S.corpo.scritte.filter(q => dentro(q, t)).map(q => q.t).join(' ')), s = R.statistiche(p.progressi, id);
      for (const x of [S.sq(`ruoli.${D.personaggi[id].ruolo}.nome`), ...['vita', 'attacco', 'velocita'].map(k => p.breve(s[k]))]) assert.ok(detto.includes(x), `${id}: manca ${x} in "${detto}"`);
    }
  }
});
test('le combinazioni segnate attive sono quelle delle regole, e delle altre si dice chi manca', () => {
  const S = pagina('storia'), pr = S.partita.progressi;
  apri(S, 'insieme');
  const tutte = S.legami(S.formata);
  assert.deepEqual(tutte.filter(k => k.attiva).map(k => k.id), R.combinazioni(pr, R.squadra(pr), S.formata.noti[0]).filter(k => k.attiva).map(k => k.id));
  for (const k of tutte.filter(k => !k.attiva)) { S.comboVista = k.dove; S.rifai(); assert.ok(testi(S).includes(chiaro(S.perAverla(k))), k.id); }
  assert.ok(tutte.some(k => k.manca.length));
});
test('toccare serve a leggere: la squadra e le ulti cambiano solo con il pulsante, o con Spazio', () => {
  const S = pagina('storia'), p = S.partita, pr = p.progressi, prima = JSON.stringify(pr);
  for (const parte of PARTI) { apri(S, parte); for (const { elenco: [, id] } of caselle(S)) casella(S, id).azione(); }
  assert.equal(JSON.stringify(pr), prima); assert.equal(p.salvati, 0);
  apri(S, 'ulti');
  const altra = S.vociUlti('chierica', pr).find(v => v.scelta && !v.sua && !v.con).u;
  casella(S, altra).azione(); assert.equal(JSON.stringify(pr), prima);
  premi(S, S.s('scegliQuesta'));
  assert.equal(R.propriaDi(pr, 'chierica'), altra); assert.equal(p.salvati, 1); assert.equal(S.prendiUlti, null);
});
test('una ulti di John e Jane non ancora comprata porta alla sala d\'armi, e non si può scegliere', () => {
  const S = pagina('storia'), pr = S.partita.progressi;
  pr.ultiComprate = []; S.partita.squadra.scelta = true; apri(S, 'ulti');
  const v = S.vociUlti('lui', pr).find(v => v.compra);
  casella(S, v.u).azione();
  assert.equal(pr.ulti === v.u, false);
  let dove; S.vai = l => { dove = l; }; S.seguiScelta = () => {}; premi(S, S.sa('alla'));
  assert.deepEqual([dove, S.parte, S.ultiVista], ['bottega', 'ulti', v.u]);
});
test('una ulti in due da comprare lo dice nelle combinazioni, con il prezzo; prima della sua zona dice quale finire', () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) {
    const S = pagina('storia', lingua, formato, { nomi: LARGHI }), pr = S.partita.progressi;
    pr.ultiComprate = []; apri(S, 'insieme');
    const mie = S.legami(S.formata).filter(k => k.tipo === 'insieme');
    assert.ok(mie.length && mie.every(k => k.daComprare && !k.attiva));
    for (const k of mie) {
      const prezzo = R.prezzoUlti(k.id);
      S.comboVista = k.dove; S.rifai(); controlla(S, `${lingua} ${formato} ${k.id}`, false);
      assert.ok(S.corpo.scritte.some(q => q.t === S.partita.breve(prezzo)), k.id);
      assert.ok(chiaro(S.perAverla(k)).includes(S.sa('siCompra', { prezzo }))); assert.ok(chiaro(S.perAverla({ ...k, chiusa: 'arena' })).includes(S.partita.nomeRegione('arena')));
    }
  }
});
test('squadra piena: si dice chi resta a casa, poi si cambia; annullando non succede niente', () => {
  for (const annulla of [true, false]) {
    const S = pagina('storia'), p = S.partita, pr = p.progressi, squadra = R.squadra(pr), [fuori] = pr.reclute.filter(id => !squadra.includes(id)), via = squadra[3], prima = JSON.stringify(pr);
    casella(S, fuori).azione(); premi(S, S.sq('porta', { chi: p.nomeEroe(fuori) }));
    assert.equal(S.daScambiare, fuori); assert.ok(testi(S).includes(S.sq('piena'))); controlla(S, 'scambio');
    assert.ok(!casella(S, 'lui') && !casella(S, 'lei'), 'i protagonisti non si lasciano a casa');
    if (annulla) { S.indietro(); assert.equal(S.daScambiare, null); assert.equal(S.luogo, 'squadraTorre'); assert.equal(JSON.stringify(pr), prima); continue; }
    casella(S, via).azione();
    assert.ok(R.squadra(pr).includes(fuori) && !R.squadra(pr).includes(via)); assert.equal(R.squadra(pr).length, squadra.length); assert.equal(p.salvati, 1); assert.equal(S.daScambiare, null);
  }
});
test('chi ha lo stesso ruolo prende il posto dell\'altro, anche a squadra piena: si legge perché, e nessun altro resta a casa', () => {
  const [uno, due] = D.generali.rivali.tra;
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const [dentroC, fuoriC] of [[uno, due], [due, uno]]) {
    const S = pagina('storia', lingua, formato, { prepara: (S, pr) => R.scegliRecluta(pr, dentroC) }), p = S.partita, pr = p.progressi, prima = R.squadra(pr);
    assert.ok(prima.includes(dentroC) && !prima.includes(fuoriC) && R.squadraPiena(pr));
    casella(S, fuoriC).azione(); controlla(S, `${formato.join('x')} ${lingua} ${fuoriC}`);
    const nomi = { chi: p.nomeEroe(fuoriC), altro: p.nomeEroe(dentroC) };
    for (const t of [S.sq('stessoRuolo', nomi), p.t('grafica.rivali.storia')]) assert.ok(testi(S).includes(chiaro(t)), `${formato.join('x')} ${lingua}: manca "${t}" in "${testi(S)}"`);
    premi(S, S.sq('alPosto', { chi: p.nomeEroe(dentroC) }));
    assert.deepEqual([...R.squadra(pr)].sort(), prima.map(id => (id === dentroC ? fuoriC : id)).sort()); assert.ok(!S.daScambiare); assert.equal(p.salvati, 1);
  }
});
test('le frecce passano da una casella all\'altra e raggiungono tutto l\'elenco', () => {
  for (const formato of FORMATI) for (const quale of Object.keys(PAGINE)) for (const parte of PARTI) {
    const S = pagina(quale, 'it', formato); S.seguiScelta = () => {}; apri(S, parte);
    const tutte = new Set(caselle(S).map(t => t.elenco[1])), chiave = caselle(S)[0].elenco[0], viste = new Set(), coda = [S[chiave]];
    while (coda.length) { const id = coda.pop(); if (viste.has(id)) continue; viste.add(id); for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { S[chiave] = id; S.rifai(); S.tastoElenco({ key }); coda.push(S[chiave]); } }
    assert.equal(viste.size, tutte.size, `${formato.join('x')} ${quale} ${parte}: mancano ${[...tutte].filter(id => !viste.has(id))}`);
  }
});
// Il controller vero sopra alla pagina finta: conferma ciò su cui sta il cursore
const sorgente = fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8');
function conController(S) {
  const io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} });
  Object.assign(S, { disegnaCursore() {} }); S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(io, { partita: S.partita, fuoco: null, attivo: false });
  Object.defineProperty(finto, 'fuoco', { configurable: true, get: () => io.fuoco, set: v => { io.fuoco = v; } });
  S.rifai();
  const su = () => io.scelta()?.t.elenco?.[1], premi = () => { io.premi('conferma'); io.inVista(); };
  premi();                                    // la prima pressione accende il cursore
  return { su, premi, vai: id => { for (let i = 0; i < 5 && su() !== id; i++) io.vaiSu(io.voci().find(v => v.t.elenco?.[1] === id)); assert.equal(su(), id); }, chiudi: () => Object.defineProperty(finto, 'fuoco', { configurable: true, writable: true, value: null }) };
}
test('con il controller succede quello che dice il pulsante: il cursore sta sempre su chi si legge', () => {
  for (const formato of FORMATI) {
    let S = pagina('storia', 'it', formato), p = S.partita, pr = p.progressi, c = conController(S);
    const [fuori] = pr.reclute.filter(id => !R.squadra(pr).includes(id));
    c.vai(fuori); c.premi(); assert.equal(S.daScambiare, fuori); assert.equal(c.su(), S.chiVisto, `${formato} scambio`);
    const via = S.chiVisto; c.premi();
    assert.ok(R.squadra(pr).includes(fuori) && !R.squadra(pr).includes(via), `${formato}: esce ${via}`); assert.equal(c.su(), S.chiVisto);
    c.vai('chierica'); const cera = R.squadra(pr).includes('chierica'); if (cera) { c.premi(); assert.ok(!R.squadra(pr).includes('chierica')); assert.equal(c.su(), 'chierica'); assert.equal(S.chiVisto, 'chierica'); }
    apri(S, 'ulti'); finto.fuoco = null; const u = S.vociUlti('pietra', pr).find(v => v.scelta && !v.sua && !v.con).u;
    if (R.squadra(pr).includes('pietra')) { c.vai(u); c.premi(); assert.equal(R.propriaDi(pr, 'pietra'), u); assert.equal(c.su(), u); }
    c.chiudi();
    S = pagina('stampede', 'it', formato); pr = S.partita.progressi; c = conController(S);
    const a = S.chiVisto; c.premi(); assert.equal(S.daScambiare, a); const b = S.chiVisto; assert.equal(c.su(), b); c.premi();
    assert.ok(!R.squadreProposte(pr)[0].includes(a) && R.squadreProposte(pr)[0].includes(b)); assert.equal(c.su(), S.chiVisto);
    c.chiudi();
  }
});
test('durante lo scambio la freccia in alto annulla, come Esc', () => {
  const S = pagina('storia'), [fuori] = S.partita.progressi.reclute.filter(id => !R.squadra(S.partita.progressi).includes(id)), freccia = () => S.cornice.tocchi.find(t => t.x === 4 && t.y === 4).azione();
  S.cominciaScambio(fuori); freccia(); assert.deepEqual([S.daScambiare, S.luogo], [null, 'squadraTorre']);
  freccia(); assert.equal(S.luogo, 'torre');
});
test('in Casa si leggono i numeri con cui lì si combatte, e le scelte restano nei progressi veri', () => {
  const S = pagina('storia', 'it', undefined, { prepara: S => { S.regioneScelta = 'casa'; } }), p = S.partita, pr = p.progressi, prima = JSON.stringify(pr), s = R.nuovaRun(1, pr, false, 'casa');
  for (const e of s.eroi) { const detto = chiaro(S.corpo.scritte.filter(q => dentro(q, casella(S, e.id))).map(q => q.t).join(' ')); for (const n of [e.pvMax, e.attacco, e.velocita]) assert.ok(detto.includes(chiaro(p.breve(n))), `${e.id}: ${n} in "${detto}"`); }
  for (const parte of PARTI) { apri(S, parte); controlla(S, 'casa ' + parte); }
  const u = S.vociUlti('chierica', pr).find(v => v.scelta && !v.sua && !v.con).u;
  assert.equal(JSON.stringify(pr), prima);
  casella(S, u).azione(); premi(S, S.s('scegliQuesta')); assert.equal(R.propriaDi(pr, 'chierica'), u);
});
test('finché la gilda non c\'è, nel Giardino la squadra è una', () => {
  const S = pagina('due', 'it', undefined, { prepara: (S, pr) => { pr.gilda = null; } });
  assert.equal(S.formata.titolo, S.sq('titolo')); assert.equal(S.formata.gruppi[0].nome, S.sq('viene'));
});
test('la run salvata al guardiano si legge soltanto', () => {
  const S = pagina('storia', 'it', undefined, { prepara: (S, pr) => { S.regioneScelta = 'arena'; pr.ripartenza = { regione: 'arena', piano: 6, ulti: pr.ulti, compagni: R.squadra(pr).slice(2), buff: ['tempra'], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 }; } });
  S.dalGuardiano = true; S.rifai();
  assert.equal(caselle(S).length, 0); assert.ok(testi(S).includes(S.partita.t('buff.tempra.nome')));
});
test('ogni ruolo, combinazione e tipo ha i suoi testi nelle due lingue, con gli stessi valori', () => {
  const buchi = t => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort(), piatto = (o, prima = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? piatto(v, prima + k + '.') : [[prima + k, v]]));
  for (const blocco of ['squadra', 'combinazioni']) { const [en, it] = ['en', 'it'].map(l => piatto(TESTI[l].grafica[blocco])); assert.deepEqual(en.map(x => x[0]).sort(), it.map(x => x[0]).sort()); const m = new Map(it); for (const [k, t] of en) assert.deepEqual(buchi(t), buchi(m.get(k)), k); }
  for (const { ruolo } of Object.values(D.personaggi)) assert.ok(TESTI.it.grafica.squadra.ruoli[ruolo], ruolo);
  assert.deepEqual(Object.keys(TESTI.it.grafica.combinazioni).sort(), Object.keys(DATI.combinazioni).sort());
});
