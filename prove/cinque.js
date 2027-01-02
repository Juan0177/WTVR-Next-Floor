// Prove delle squadre da cinque e dei gruppi di nemici più grandi: node --test prove/cinque.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js');
const R = creaRegole(DATI), { partyMassimo, squadraGrande } = DATI.generali;
const COMPAGNI = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista');
const gruppi = (lista, n) => (n ? lista.flatMap((x, i) => gruppi(lista.slice(i + 1), n - 1).map(g => [x, ...g])) : [[]]);

// Chi ha finito tutte le regioni fino a "ultima" compresa, con questi compagni in squadra
function progressi(compagni, ultima = 'castello') {
  const p = R.nuoviProgressi(), regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio);
  for (const id of regioni.slice(0, regioni.indexOf(ultima) + 1)) p.completate[id] = 1;
  p.reclute = [...COMPAGNI];
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id), id);
  return p;
}

test('chi arriva dice quanti compagni si portano davvero: due fino al Castello di vetro, poi tre', () => {
  for (const [ultima, posti] of [['fucina', 2], ['arena', 2], ['osservatorio', 3]]) for (const l of Object.keys(TESTI)) for (const id of ['gladiatrice', 'fuochista', 'assassino']) {
    const nota = traduci(l, `scene.nota.${id}`, { posti: R.postiCompagni(progressi([], ultima)) });
    assert.match(nota, new RegExp(l === 'en' ? `Up to ${posti} companions` : `al massimo ${posti} compagni`));
  }
  for (const l of Object.keys(TESTI)) for (const [id, nota] of Object.entries(TESTI[l].scene.nota)) assert.doesNotMatch(nota, /\b(two|three|four|due|tre|quattro) (companions|compagni)/i, id);
});

test('finito il Castello di vetro si entra in cinque, prima in quattro', () => {
  const prima = progressi(['chierica', 'pietra'], 'arena'), dopo = progressi(['chierica', 'pietra']);
  assert.deepEqual([R.postiCompagni(prima), R.postiCompagni(dopo)], [partyMassimo - 2, squadraGrande.massimo - 2]);
  assert.equal(R.scegliRecluta(prima, 'gladiatrice'), false);
  assert.deepEqual([R.postoLibero(prima), R.postoLibero(dopo)], [false, true]);
  assert.ok(R.scegliRecluta(dopo, 'gladiatrice'));
  assert.equal(R.postoLibero(dopo), false);
  assert.equal(R.scegliRecluta(dopo, 'fuochista'), false, 'al massimo cinque');
  for (const r of ['osservatorio', 'teatro']) dopo.completate[r] = 1;   // aprono anche il Teatro e il Tribunale
  for (const regione of Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio).filter(id => !R.conMete(id) && !R.soloStoria(id))) {
    const s = R.iniziaRun(dopo, 1, false, regione);
    assert.deepEqual([s.eroi.map(e => e.id), R.puntiMassimi(s)], [['lui', 'lei', 'chierica', 'pietra', 'gladiatrice'], 6], regione);
  }
});

test('salvataggio: in cinque si rilegge uguale, ma non per chi non ha finito il Castello', () => {
  const p = progressi(['chierica', 'pietra', 'gladiatrice']), s = R.iniziaRun(p, 3, false, 'osservatorio');
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual([letto.progressi, letto.run], [p, s]);
  p.completate.castello = 0;
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p)), null);
});

test('chi riparte dal guardiano porta anche il quinto, se quella run era in quattro', () => {
  const p = progressi(['pietra', 'gladiatrice', 'assassino']);
  p.ripartenza = { regione: 'osservatorio', piano: 6, ulti: 'fuocoIncrociato', compagni: ['chierica', 'pietra'], buff: [], energia: 0, energie: { chierica: 10, pietra: 20 }, proprie: {}, roundPrecedenti: 9 };
  assert.deepEqual(R.compagniRipartenza(p), ['chierica', 'pietra', 'gladiatrice'], 'nell\'ordine della squadra, e gli altri restano quelli di allora');
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi, s = R.iniziaRun(letto, 1, true);
  assert.deepEqual(s.eroi.map(e => [e.id, e.energia]), [['lui', 0], ['lei', 0], ['chierica', 10], ['pietra', 20], ['gladiatrice', 0]]);
  p.completate.castello = 0;
  assert.deepEqual(R.compagniRipartenza(p), ['chierica', 'pietra'], 'senza il posto in più non entra nessuno');
});

test('dopo il Castello i gruppi sono più numerosi di quelli del Castello, e nella stanza c\'è un posto per ognuno', () => {
  const normali = regione => DATI.regioni[regione].piani.map(p => (p.gruppi && !p.raro && p.gruppi[0].nemici[0] !== DATI.regioni[regione].capo ? p.gruppi.map(g => g.nemici.length) : null));
  const media = l => l.reduce((a, b) => a + b, 0) / l.length, castello = normali('castello'), dopo = normali('osservatorio');
  dopo.forEach((n, i) => n && assert.ok(media(n) > media(castello[i]) && Math.max(...n) <= 5, `piano ${i + 1}`));
  assert.ok(dopo.some(n => n?.includes(4)) && dopo.some(n => n?.includes(5)));
  for (const f of Object.values(ASPETTO.formati)) f.disponi(...f.minimo).posti.nemici.forEach((l, i) => assert.equal(new Set(l.map(String)).size, i + 1));
  for (const f of Object.values(ASPETTO.formati)) assert.equal(f.disponi(...f.minimo).posti.nemici.length, 5);
});

const postiScontro = new Function(fs.readFileSync(path.join(__dirname, '../grafica/scontro/posti.js'), 'utf8') + '; return postiScontro;')();
test('nella stanza e nel pannello ogni personaggio ha un posto suo, con qualsiasi squadra', () => {
  const [funzione] = fs.readFileSync(path.join(__dirname, '../grafica/stanza.js'), 'utf8').match(/^function postoEroe[\s\S]*?^}/m), postoEroe = new Function(funzione + '; return postoEroe;')();
  for (const [nome, f] of Object.entries(ASPETTO.formati)) for (const misura of [f.minimo, f.massimo]) {
    const F = f.disponi(...misura), { posti } = F;
    for (let n = 0; n <= squadraGrande.massimo - 2; n++) for (const compagni of gruppi(COMPAGNI, n)) {
      const chi = ['lui', 'lei', ...compagni], dove = chi.map(id => postoEroe(posti.eroi, id, chi));
      assert.ok(dove.every(Boolean) && new Set(dove).size === chi.length, `${nome}: ${chi}`);
      assert.equal(new Set(postiScontro(F, chi.length, [0, 1]).schede.map(String)).size, chi.length);
    }
  }
});

test('con ogni squadra da cinque: l\'Auto non sbaglia mosse e ogni colpo nemico toglie quanto annunciato', () => {
  let colpi = 0;
  for (const compagni of gruppi(COMPAGNI, 3)) for (let seme = 0; seme < 3; seme++) {
    const s = R.nuovaRun(seme, progressi(compagni), false, 'osservatorio');
    for (let i = 0; i < 1500 && !['sconfitta', 'vittoria'].includes(s.fase); i++) {
      if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta[0])); for (const e of s.eroi) e.pv = e.pvMax; continue; }
      if (s.fase === 'percorso') { assert.ok(R.scegliStrada(s, seme % s.strade.length)); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
      if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill); continue; }
      const previste = R.previsioni(s), ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      if (s.fase === 'parata' || !azione?.bersagli.length) continue;
      const dopo = ev.slice(ev.indexOf(azione));
      for (const c of previste[azione.id].colpi) {
        const danno = dopo.find(e => e.tipo === 'danno' && e.id === c.id);
        if (danno) { assert.deepEqual([c.danno, c.assorbito], [danno.valore, danno.assorbito]); colpi++; }
      }
    }
  }
  assert.ok(colpi > 100, String(colpi));
});

test('i testi del quinto posto ci sono in tutte le lingue', () => {
  new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
  for (const t of Object.values(TESTI)) {
    assert.ok(t.villaggio.postoLibero);
    assert.equal(t.scene.squadra?.length ?? t.grafica.scene.squadra.length, ASPETTO.borgo.scene.squadra.length);
  }
});

// La barra della vita è larga 72 punti e, come nome e stati, resta dentro lo schermo anche quando l'inquadratura si sposta
test('la vita dei nemici non esce dallo schermo, in nessun formato', () => {
  const { eroi, nemici: verso } = ASPETTO.inquadratura;
  for (const [nome, f] of Object.entries(ASPETTO.formati)) for (const misura of [f.minimo, f.massimo]) {
    const { posti, inquadra: [x], largo } = f.disponi(...misura);
    for (const gruppo of posti.nemici) for (const [px] of gruppo)
      assert.ok(px - 36 >= x + verso && px + 36 <= x + largo + eroi, `${nome} ${misura}: ${gruppo.length} nemici, uno a ${px}`);
  }
});
