// Le pagine mentre uno dei due protagonisti è rapito: squadra, personaggi, squadre salvate, torre, skill tree, pannello e borgo. node --test prove/rapito-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ASPETTO = require('../grafica/aspetto.js');
// Senza sfondi una zona resta chiusa (partita.js): finché il Mezzanino non ha i suoi, qui prende quelli della cripta
for (const x of ASPETTO.sfondo) x.fogli.mezzanino ??= x.fogli.cripta;
const { DATI, TESTI, R, schermata, dentro } = require('./schermata');
const D = R.dati, FORMATI = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]], LINGUE = Object.keys(TESTI), VITTIME = ['lui', 'lei'];
const altro = id => VITTIME.find(x => x !== id), scritto = S => [...S.cornice.scritte, ...S.corpo.scritte].map(q => q.t).join(' ');

// Chi ha già finito la torre e vince la prima Stampede. senza: chi viene rapito, null se nessuno
function tutto(p, senza) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = id === D.rapimento.zona ? 0 : 1;
  Object.assign(p, { oro: 1e7, essenza: 1e6, quest: 3, nodi: Object.keys(DATI.nodi) });
  for (const r in DATI.regioni) for (const g of R.uniciDi(r)) p.gear[g] = 1;   // senza, chi arriva battendo un boss non si unisce
  p.stampede.vinte = 1;
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  for (const id of p.reclute) R.scegliRecluta(p, id, false);
  assert.ok(p.reclute.length > 4);
  if (senza) { assert.ok(R.scegliGuida(p, altro(senza))); assert.ok(R.daRapire(p) && R.rapisci(p)); assert.equal(p.rapito, senza); }
  return p;
}
function pagina(luogo, senza, [largo, alto] = FORMATI[0], lingua = 'it', cambia = () => {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita)), { partita: p } = S;
  Object.assign(S, { torreVista: { setViewport() {}, setVisible() {}, ignore() {} }, quadro: { mostra: (_, l, a, piani, ...resto) => { S.piani = piani; S.davanti = resto[2]; return []; } }, vai(l) { S.luogo = l; S.rifai(); } });
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  tutto(p.progressi, senza);
  Object.assign(p, { scoperte: Object.keys(D.regioni), stato: null });
  p.squadra.scelta = true; p.squadra.protagonista = p.progressi.guida;
  cambia(p.progressi, S, p);
  S.luogo = luogo; S.rifai();
  return S;
}
function controlla(S, caso) {
  const { corpo: f } = S, t = scritto(S);
  assert.ok(!/undefined|NaN|\{\w+\}|grafica\.|rapimento\./.test(t), `${caso}: ${t}`);
  for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= f.x - 1 && q.x + q.l <= f.x + f.largo + 1, `${caso}: "${q.t ?? 'un riquadro'}" esce di lato`);
}
const ogni = f => { for (const formato of FORMATI) for (const lingua of LINGUE) for (const senza of VITTIME) f(formato, lingua, senza, `${formato.join('x')} ${lingua}, senza ${senza}`); };
const frase = (lingua, chiave, S, valori = {}) => S.partita.t('rapimento.' + chiave, { chi: S.partita.rapito, ...valori });

test('torre: Casa e la cima si vedono ancora, spente, e una riga dice perché', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua), pr = S.partita.progressi, ordine = Object.keys(D.regioni).filter(id => S.piani.some(x => x.id === id));
  assert.deepEqual(S.piani.filter(x => !x.cantiere).map(x => x.id), ordine, 'nell\'ordine della torre');
  assert.deepEqual(S.piani.filter(x => x.chiusa).map(x => x.id), D.rapimento.chiude);
  assert.equal(S.regioneScelta, D.rapimento.zona, 'si apre sul Mezzanino');
  assert.ok(!S.davanti.includes(senza) && S.davanti.includes(altro(senza)));
  for (const zona of D.rapimento.chiude) {
    S.scegliZona(zona);
    controlla(S, `${caso}, ${zona}`);
    // La riga può andare a capo
    assert.ok(scritto(S).includes(frase(lingua, 'chiusa', S)), `${caso}: ${scritto(S)}`);
    assert.ok(S.cornice.pulsanti.some(b => b.t === frase(lingua, 'chiusaStato', S) && b.spento), caso);
    let entrato = false; S.partita.entra = () => { entrato = true; };
    S.entraNellaTorre();
    assert.ok(!entrato && S.luogo === 'torre', `${caso}: in ${zona} non si entra`);
  }
  assert.equal(pr.rapito, senza);
}));
test('torre: con le frecce si passa anche dalle zone chiuse, e nel Mezzanino si entra', () => {
  const S = pagina('torre', 'lei'), giro = [], tasto = key => S.tastoTorre({ key });
  for (const _ of D.rapimento.chiude) { tasto('ArrowUp'); giro.push(S.regioneScelta); }
  assert.deepEqual(giro, D.rapimento.chiude);
  S.scegliZona(D.rapimento.zona);
  let dove; S.partita.entra = (da, zona) => { dove = zona; };
  tasto('Enter');
  assert.equal(dove, D.rapimento.zona);
});
test('torre: quando non manca nessuno è come prima', () => {
  const S = pagina('torre', null, FORMATI[1], 'it', pr => { pr.completate[D.rapimento.zona] = 1; });
  assert.ok(S.piani.every(x => !x.chiusa) && S.piani.some(x => x.id === 'cima'));
  S.scegliZona('casa'); assert.ok(!S.cornice.pulsanti.find(b => b.t === S.partita.t('rapimento.chiusaStato')));
});
test('torre: una run salvata al guardiano di Casa non fa partire da una zona chiusa', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua, pr => { pr.ripartenza = { regione: 'casa', piano: 6, ulti: pr.ulti, compagni: [], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0, offerta: null, dimenticati: [] }; });
  assert.equal(S.regioneScelta, D.rapimento.zona, caso); assert.ok(!S.riparte(), caso);
  controlla(S, caso);
}));
test('torre: ripartendo da un guardiano si legge la ulti di chi è rimasto', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua, (pr, S) => {
    pr.ripartenza = { regione: 'fucina', piano: 6, ulti: pr.ulti, compagni: R.squadra(pr).slice(1), buff: Object.keys(DATI.buff).slice(0, 3), energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0, offerta: null };
    Object.assign(S, { regioneScelta: 'fucina', dalGuardiano: true });
  });
  const { partita: p } = S, sua = p.nomeMossa(R.portataDi(p.progressi, altro(senza), R.squadra(p.progressi)));
  assert.ok(S.riparte());
  controlla(S, caso); assert.ok(scritto(S).includes(sua), `${caso}: manca ${sua}`);
  S.vai('squadraTorre'); controlla(S, caso + ', squadra salvata'); assert.ok(scritto(S).includes(sua), caso);
}));

test('torre: la ulti che si legge è quella con cui si entra, da capo o dal guardiano', () => {
  for (const senza of [...VITTIME, null]) for (const riparte of [false, true]) {
    const io = altro(senza || 'lei'), sole = R.ultiSole(io), S = pagina('torre', senza, FORMATI[0], 'it', (pr, S) => {
      pr.proprie[io] = sole[2];
      pr.ripartenza = { regione: 'fucina', piano: 6, ulti: pr.ulti, compagni: R.squadra(pr).filter(id => !VITTIME.includes(id)), buff: [], energia: 0, energie: {}, proprie: senza ? { [io]: sole[1] } : {}, roundPrecedenti: 0, offerta: null };
      Object.assign(S, { regioneScelta: 'fucina', dalGuardiano: riparte });
    }), s = R.nuovaRun(1, S.partita.progressi, riparte, 'fucina');
    assert.equal(S.riparte(), riparte);
    assert.equal(S.ultiInCampo(), senza ? s.eroi.find(e => e.id === io).ulti : s.ulti, `senza ${senza}, riparte ${riparte}`);
  }
});

test('squadra: chi manca non c\'è, il suo posto è di tutti e la guida dice perché resta', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua), { partita: p } = S, pr = p.progressi, M = S.diStoria();
  assert.equal(M.gruppi[0].posti, R.postiCompagni(pr) + 1);
  assert.ok(![...M.gruppi[0].ids, ...M.fuori.ids].includes(senza));
  assert.equal(M.mossa(altro(senza)).perche, frase(lingua, 'guida', S, { guida: p.nomeEroe(altro(senza)) }));
  for (const parte of ['membri', 'insieme', 'ulti', 'salvate']) {
    Object.assign(S, { parte, chiVisto: altro(senza) });
    S.vai('squadraTorre');
    controlla(S, `${caso}, ${parte}`);
  }
  // Fino all'ultimo posto, anche quello che era suo
  for (const id of pr.reclute) if (!R.squadraPiena(pr)) R.scegliRecluta(pr, id);
  assert.equal(R.squadra(pr).length, M.gruppi[0].posti);
  S.parte = 'membri'; S.rifai(); controlla(S, caso + ', squadra piena');
}));
test('squadra: uno dei due da solo, senza compagni, non rompe la parte delle ulti', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua, pr => { for (const id of R.squadra(pr).slice(1)) R.lasciaRecluta(pr, id); });
  assert.deepEqual(R.squadra(S.partita.progressi), [altro(senza)]);
  for (const parte of ['membri', 'insieme', 'ulti', 'salvate']) { S.parte = parte; S.vai('squadraTorre'); controlla(S, `${caso}, ${parte}`); }
}));
test('squadre salvate: quella con chi manca resta in elenco e dice chi non c\'è; al ritorno vale anche il contrario', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', null, formato, lingua, pr => { R.scegliGuida(pr, altro(senza)); assert.ok(R.salvaSquadra(pr, 'storia')); assert.ok(R.rapisci(pr)); }), { partita: p } = S, pr = p.progressi;
  const guarda = numero => { Object.assign(S, { parte: 'salvate', salvataVista: numero }); S.vai('squadraTorre'); controlla(S, `${caso}, salvata ${numero}`); return scritto(S); };
  assert.ok(guarda(pr.salvate.storia[0].numero).includes(S.sv('manca.assenti', { chi: p.nomeEroe(senza) })), caso);
  assert.equal(S.prendiUlti, null, 'non si può mettere in campo');
  assert.ok(R.salvaSquadra(pr, 'storia'));
  pr.completate[D.rapimento.zona] = 1; pr.rapito = null;
  const [prima, seconda] = pr.salvate.storia;
  assert.deepEqual(R.mancaSalvata(pr, 'storia', prima), []);
  assert.ok(guarda(seconda.numero).includes(S.sv('manca.sempre', { chi: p.nomeEroe(senza) })), `${caso}: ${scritto(S)}`);
}));

test('personaggi: chi manca non ha la tab e non si può diventare lui', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('eroi', senza, formato, lingua, (pr, S) => { S.ramo = senza; }), { partita: p } = S, tab = R.rami(p.progressi);
  assert.ok(!tab.includes(senza), caso); assert.notEqual(S.ramo, senza);
  for (const parte of ['abilita', 'ulti', 'gear']) { S.parte = parte; S.rifai(); controlla(S, `${caso}, ${parte}`); }
  assert.ok(!scritto(S).includes(p.t('grafica.squadra.gioca', { chi: p.nomeEroe(senza) })), caso);
  p.guida(senza);
  assert.deepEqual([p.progressi.guida, p.squadra.protagonista, p.progressi.rapito], [altro(senza), altro(senza), senza], 'la guida resta');
  p.stato = R.nuovaRun(1, p.progressi, false, D.rapimento.zona); p.guida(senza);
  assert.equal(p.stato.guida, altro(senza));
}));
test('scheda e squadra: di chi è rimasto si apre la ulti in solitaria, e il suo ruolo non promette quella in due', () => ogni((formato, lingua, senza, caso) => {
  const io = altro(senza), S = pagina('eroi', senza, formato, lingua, (pr, S) => { S.ramo = io; S.parte = 'ulti'; S.ultiVista = null; }), { partita: p } = S;
  assert.equal(S.ultiVista, R.solaDi(p.progressi, io), caso); assert.equal(S.elencoUlti[0], R.ultiSole(io)[0]); controlla(S, caso);
  Object.assign(S, { parte: 'membri', chiVisto: io }); S.vai('squadraTorre'); controlla(S, caso);
  const parla = k => S.cornice.aCapo(S.sq('ruoli.protagonista.' + k), 999)[0].split(' ').slice(0, 3).join(' ');
  assert.ok(scritto(S).includes(parla('solo')) && !scritto(S).includes(parla('testo')), `${caso}: ${scritto(S)}`);
}));
test('skill tree: il ramo di coppia si legge ma è spento, e i nodi restano dove sono', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('albero', senza, formato, lingua, (pr, S) => { S.ramo = 'coppia'; pr.nodi = pr.nodi.filter(id => DATI.nodi[id].ramo !== 'coppia' || !R.nodoPrecedente(id)); }), pr = S.partita.progressi, nodi = [...pr.nodi];
  assert.equal(S.ramo, 'coppia'); assert.ok(scritto(S).includes(frase(lingua, 'coppia', S)), `${caso}: ${scritto(S)}`);
  assert.ok(!R.sbloccabili(pr, 'coppia').length);
  S.ramo = altro(senza); S.rifai(); assert.ok(!scritto(S).includes(frase(lingua, 'coppia', S)), caso);
  assert.deepEqual(pr.nodi, nodi);
}));
test('glossario e numeri di coppia si leggono anche in uno solo', () => {
  for (const senza of VITTIME) {
    const S = pagina('torre', senza), { eroi } = R.runInsieme(S.partita.progressi);
    assert.deepEqual(eroi.slice(0, 2).map(e => e.id).sort(), ['lei', 'lui']);
  }
});

test('pannello: energia e Intesa di coppia solo se ci sono tutti e due', () => {
  const codice = require('./pannello'), testo = codice.match(/ {2}coppia\(\) \{[\s\S]*?\n {2}\}\n/)[0], coppia = new Function('R', `return { ${testo.trim()} };`)(R);
  const quanti = stato => coppia.coppia.call({ partita: { stato } }).length, p = tutto(R.nuoviProgressi());
  assert.equal(quanti(R.nuovaRun(1, p, false, 'fucina')), 2);
  assert.equal(quanti(null), 2);
  assert.ok(R.rapisci(p)); assert.equal(quanti(R.nuovaRun(1, p, false, D.rapimento.zona)), 0);
});
test('borgo: le scene in due aspettano che torni chi manca', async () => {
  const Borgo = new Function('Phaser', 'ASPETTO', 'DATI', 'R', 'D', 'TESTI', fs.readFileSync(path.join(__dirname, '../grafica/borgo.js'), 'utf8') + '; return Borgo;')({ Scene: class {} }, ASPETTO, DATI, R, D, TESTI);
  const scene = [], p = { lingua: 'it', progressi: tutto(R.nuoviProgressi(), 'lei'), scene, salva() {}, attendeFinale: () => false }, b = Object.assign(Object.create(Borgo.prototype), { partita: p, gruppo: [{ id: 'lui' }], detto: [], battute(n) { this.detto.push(n); } });
  for (const nome of ['quiete', 'risorti', 'pista']) await b.duetto(nome);
  assert.deepEqual([b.detto, scene], [[], []]);
  assert.equal(b.vinto, null);
});

test('fine della run: chi è tornato, chi gli ha lasciato il posto e la zona che si riapre', () => ogni((formato, lingua, senza, caso) => {
  const S = pagina('torre', senza, formato, lingua, pr => { pr.completate.casa = pr.scalati.casa = pr.completate.cima = pr.scalati.cima = 0; for (const id of pr.reclute) R.scegliRecluta(pr, id, false); }), { partita: p } = S, pr = p.progressi;
  const s = p.stato = R.iniziaRun(pr, 5, false, D.rapimento.zona), erano = R.squadra(pr).slice(1);
  s.fase = 'vittoria'; s.piano = R.pianiDi(D.rapimento.zona).length; s.completate[D.rapimento.zona] = 1;
  R.incassa(pr, s);
  assert.equal(pr.rapito, null); assert.equal(s.liberato.chi, senza); assert.equal(erano.length, 5); assert.equal(R.squadra(pr).length, 5); assert.deepEqual(s.liberato.aCasa, erano.filter(id => !R.squadra(pr).includes(id))); assert.equal(s.liberato.aCasa.length, 2);
  S.taglia = function (x, y, l, a, contenuto) { Object.assign(this, { vista: { x, y, l, a }, massimo: Math.max(0, contenuto - a) }); };
  Object.assign(p.borgo, { arriva() {}, novita: true }); p.schermate = S;
  S.luogo = 'riepilogo'; S.rifai();
  const t = scritto(S).replace(/\s+/g, ' ');
  assert.ok(!/undefined|NaN|\{\w+\}|grafica\.|rapimento\./.test(t), `${caso}: ${t}`);
  assert.ok(t.includes(p.t('rapimento.aCasa', { chi: p.nomeEroe(senza), elenco: s.liberato.aCasa.map(id => p.nomeEroe(id)).join(', ') })), `${caso}: ${t}`);
  assert.ok(t.includes(p.nomeRegione('casa')), `${caso}: Casa si apre. ${t}`);
}));
