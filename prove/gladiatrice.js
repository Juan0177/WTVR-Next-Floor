// Prove della Gladiatrice, dei suoi attacchi fuori turno e della squadra da scegliere: node --test prove/gladiatrice.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), { tolto } = require('./carica');
const { primaDeiLivelli } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici, tranne quelli sicuri: i danni sono esatti
const R = creaRegole(DATI);
const { unoDue, agguato, pugno, fendente } = DATI.skill, { fuoriTurno } = DATI.passive, { toccaAMe } = DATI.ulti, CRIT = DATI.generali.critMoltiplicatore;

function progressi(compagni = ['pietra', 'gladiatrice'], nodi = []) {
  const p = R.nuoviProgressi();
  for (const id of ['cripta', 'fucina', 'arena']) p.completate[id] = 1;   // in quattro: il quinto posto si apre finito il Castello
  for (const [boss, pezzo, chi] of [['re', 'zannaRe', 'chierica'], ['colosso', 'piastra', 'pietra'], ['colosso', 'piastra', 'fuochista'], ['campionessa', 'lamaCampionessa', 'gladiatrice']]) {
    p.vinti[boss] = p.gear[pezzo] = 1;
    assert.ok(R.accogli(p, chi));
  }
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id));
  return Object.assign(p, { nodi });
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; };
function scontro({ compagni, nodi, buff = [], potenziati = [], regione = 'cripta' } = {}) {
  let seme = 1, s;
  do s = R.nuovaRun(seme++, progressi(compagni, nodi), false, regione); while (s.nemici.length < 2 || s.nemici.some(n => DATI.nemici[n.tipo].difesa));   // i conti sono senza difese
  Object.assign(s, { buff, potenziati, punti: 3, intesa: 0, adatta: null });   // danni e cure fissi della Cripta, non della zona più alta finita
  for (const n of s.nemici) Object.assign(n, { pv: 50000, pvMax: 50000, attesa: 5000, lastre: 0 });
  tocca(s, 'gladiatrice');
  return { s, n: s.nemici[0], altro: s.nemici[1], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
// "n" colpisce adesso, prima di tutti gli altri. Restituisce ciò che era previsto e gli eventi
function colpisci(s, n, chi, attacco = 20, tipo = 'scheletro', turni = 0) {
  Object.assign(n, { tipo, attacco, mira: chi, attesa: 1, turni });
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  const prevista = R.intenzione(s, n);
  return { prevista, eventi: R.avanza(s) };
}
const daPietra = danno => Math.round(danno * (1 - DATI.scale.para));   // la difesa di Rocco toglie una parte dei colpi che prende
const risposte = (ev, quale) => ev.filter(e => e.tipo === 'risposta' && e.risposta === quale);

test('arrivo: solo dopo aver vinto contro la Campionessa; con due compagni nel party resta al villaggio', () => {
  const p = progressi(['chierica', 'pietra']);
  p.reclute = ['chierica', 'pietra', 'fuochista']; p.vinti.campionessa = 1; p.gear.lamaCampionessa = 0;
  assert.equal(R.reclutaInArrivo(p), null, 'la Campionessa è caduta, ma lo scontro non è stato vinto');
  p.gear.lamaCampionessa = 1;
  assert.equal(R.reclutaInArrivo(p), 'gladiatrice');
  assert.ok(R.accogli(p, 'gladiatrice'));
  assert.deepEqual(R.squadra(p), ['lui', 'lei', 'chierica', 'pietra']);
  assert.ok(R.disponibile(p, 'gladiatrice'), 'gear e nodi si comprano anche se resta al villaggio');
  for (const l of Object.keys(TESTI)) {
    assert.equal(TESTI[l].scene.gladiatrice.length, DATI.personaggi.gladiatrice.scena.length);
    assert.ok(TESTI[l].scene.nota.gladiatrice && TESTI[l].scene.fine.gladiatrice);
  }
});

test('squadra: quattro al massimo fino al Castello, John e Jane sempre dentro, si cambia solo liberando un posto', () => {
  const p = progressi(['chierica', 'pietra']);
  assert.equal(R.postiCompagni(p), 2);
  assert.ok(R.squadraPiena(p));
  assert.equal(R.scegliRecluta(p, 'gladiatrice'), false, 'non c\'è posto');
  assert.equal(R.lasciaRecluta(p, 'lui'), false);
  assert.ok(R.lasciaRecluta(p, 'chierica'));
  assert.equal(R.lasciaRecluta(p, 'chierica'), false);
  assert.ok(R.scegliRecluta(p, 'gladiatrice'));
  const s = R.nuovaRun(1, p);
  assert.deepEqual(s.eroi.map(e => e.id), ['lui', 'lei', 'pietra', 'gladiatrice']);
  assert.equal(R.puntiMassimi(s), 5);
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
  assert.deepEqual([letto.progressi, letto.run], [p, s]);
  p.healer = 'chierica';
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p)), null, 'cinque nel party non sono un salvataggio valido');
});

test('i kit si leggono anche per chi resta al villaggio, in tutte e due le lingue', () => {
  const p = progressi(['chierica', 'pietra']);
  p.vinti.astronoma = p.gear.lamaMeridiana = 1;
  assert.ok(R.accogli(p, 'assassino'));
  for (const id of Object.keys(DATI.personaggi)) {
    const s = R.runDiProva(p, id), { skill, passiva } = DATI.personaggi[id];
    assert.ok(R.unita(s, id));
    for (const l of Object.keys(TESTI)) for (const [gruppo, k, v] of [...skill.map(k => ['skill', k, R.valoriSkill(s, id, k)]), ['passive', passiva, R.valoriPassiva(s, id, passiva)]])
      assert.doesNotMatch(traduci(l, `${gruppo}.${k}.testo`, v), /undefined|NaN/, k);
  }
  assert.deepEqual(R.squadra(p), ['lui', 'lei', 'chierica', 'pietra'], 'guardare un kit non cambia la squadra');
});

test('chi riparte dal guardiano tiene la squadra con cui l\'ha battuto', () => {
  const p = progressi(['chierica', 'gladiatrice']), s = R.iniziaRun(p, 4);
  s.piano = 5; s.gruppo = 0; s.nemici = s.nemici.slice(0, 1);
  Object.assign(s.nemici[0], { pv: 1 });
  tocca(s, 'lui'); R.esegui(s, 'fendente', s.nemici[0].id);
  R.scegliBuff(s, s.offerta[0]); R.incassa(p, s);
  assert.deepEqual(p.ripartenza.compagni, ['chierica', 'gladiatrice']);
  R.lasciaRecluta(p, 'chierica'); R.scegliRecluta(p, 'pietra');
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi, p);
  assert.deepEqual(R.iniziaRun(JSON.parse(JSON.stringify(p)), 5, true).eroi.map(e => e.id), ['lui', 'lei', 'chierica', 'gladiatrice']);
  assert.deepEqual(R.iniziaRun(p, 5).eroi.map(e => e.id), ['lui', 'lei', 'pietra', 'gladiatrice']);
});

test('Fuori turno: risponde a chi colpisce Rocco, due volte, e si ricarica al suo turno', () => {
  const { s, n, gladiatrice: g, pietra } = scontro();
  for (const atteso of [1, 1, 0]) {
    const prima = n.pv, { prevista, eventi } = colpisci(s, n, 'pietra');
    assert.equal(risposte(eventi, 'fuoriTurno').length, atteso);
    assert.equal(prima - n.pv, prevista.riflesso + (atteso && Math.round(g.attacco * fuoriTurno.molt)));
  }
  assert.equal(g.fuoriTurno, 0);
  g.attesa = 0; for (const x of s.eroi) if (x !== g) x.attesa = 50;
  R.avanza(s);
  assert.deepEqual([s.attore, g.fuoriTurno], ['gladiatrice', fuoriTurno.colpi]);
  pietra.pv = 0;
  assert.equal(R.compagno(s).id, 'lui', 'con Rocco a terra segue John');
});

test('Fuori turno: non risponde per gli altri, né a terra; senza Rocco segue John', () => {
  const a = scontro();
  a.lui.guardia = 0;
  assert.equal(risposte(colpisci(a.s, a.n, 'lei').eventi, 'fuoriTurno').length, 0);
  assert.equal(risposte(colpisci(a.s, a.n, 'lui').eventi, 'fuoriTurno').length, 0);
  a.gladiatrice.pv = 0;
  assert.equal(risposte(colpisci(a.s, a.n, 'pietra').eventi, 'fuoriTurno').length, 0);
  const b = scontro({ compagni: ['chierica', 'gladiatrice'] });
  assert.equal(risposte(colpisci(b.s, b.n, 'lui').eventi, 'fuoriTurno').length, 1);
});

test('Provocazione di Rocco porta i colpi, e lei risponde anche a quelli destinati a Jane', () => {
  const { s, n, lui, pietra } = scontro();
  lui.guardia = 0; tocca(s, 'pietra'); R.esegui(s, 'provocazione', 'pietra');
  assert.equal(risposte(colpisci(s, n, 'lei').eventi, 'fuoriTurno').length, 1);
  assert.ok(pietra.provoca);
});

test('Agguato: critico sicuro, rompe il vetro e smorza il colpo, come previsto', () => {
  const { s, n, gladiatrice: g, lui } = scontro();
  R.esegui(s, 'agguato', 'gladiatrice');
  assert.deepEqual([g.agguato, s.punti], [agguato.apposta, 3 - agguato.costo]);
  tocca(s, 'gladiatrice'); s.punti = 3;
  assert.equal(R.blocco(s, 'agguato'), 'attivo');
  n.lastre = 2;
  const vita = R.unita(s, 'pietra').pv, { prevista, eventi } = colpisci(s, n, 'pietra', 40);
  assert.equal(prevista.danno, daPietra(Math.round(40 * (1 - agguato.smorza))));
  assert.equal(vita - R.unita(s, 'pietra').pv, prevista.danno, 'il danno previsto è esatto');
  const colpo = eventi.findLast(e => e.tipo === 'danno' && e.id === n.id);
  assert.ok(colpo.critico);
  assert.equal(colpo.valore, Math.round(g.attacco * fuoriTurno.molt * CRIT));
  assert.deepEqual([n.lastre, g.agguato], [1, agguato.apposta - 1]);
  // un colpo a cui non risponde non è smorzato
  lui.guardia = 0;
  assert.equal(colpisci(s, n, 'lui', 40).prevista.danno, 40);
  assert.equal(g.agguato, agguato.apposta - 1);
});

test('Agguato: le previsioni di più nemici tengono conto di quante risposte restano', () => {
  const { s, gladiatrice: g } = scontro(), pietra = R.unita(s, 'pietra');
  Object.assign(g, { agguato: 1, fuoriTurno: 2 });
  s.nemici.slice(0, 2).forEach((n, i) => Object.assign(n, { tipo: 'scheletro', attacco: 40, mira: 'pietra', attesa: i + 1 }));
  for (const e of s.eroi) e.attesa = 90;
  s.fase = 'avanza'; s.attore = null;
  const p = R.previsioni(s), danni = s.nemici.slice(0, 2).map(n => p[n.id].danno), vita = pietra.pv;
  assert.deepEqual(danni, [daPietra(Math.round(40 * (1 - agguato.smorza))), daPietra(40)]);
  R.avanza(s); assert.equal(vita - pietra.pv, danni[0]);
  R.avanza(s); assert.equal(vita - pietra.pv, danni[0] + danni[1]);
});

test('Uno-due: colpisce lei e subito dopo il compagno, che senza Rocco è John a metà', () => {
  for (const [compagni, chi, danno] of [[['pietra', 'gladiatrice'], 'pietra', e => e.attacco * pugno.molt * unoDue.insieme], [['chierica', 'gladiatrice'], 'lui', e => e.attacco * fendente.molt * unoDue.insiemeSenza]]) {
    const c = scontro({ compagni }), ev = R.esegui(c.s, 'unoDue', c.n.id);
    assert.deepEqual(risposte(ev, 'insieme').map(e => [e.id, e.bersagli]), [[chi, [c.n.id]]]);
    assert.equal(50000 - c.n.pv, Math.round(c.gladiatrice.attacco * unoDue.molt) + Math.round(danno(c[chi])));
    assert.deepEqual([c.s.punti, c.gladiatrice.energia, c.n.sbilanciato], [2, 20, 0]);
  }
  const { s, n, altro } = scontro();
  n.pv = 1;
  assert.deepEqual(risposte(R.esegui(s, 'unoDue', n.id), 'insieme')[0].bersagli, [altro.id], 'se il bersaglio cade, il pugno va a un altro');
});

test('Tocca a me: colpisce dopo le mosse degli altri, non dopo le sue', () => {
  const { s, n, gladiatrice: g } = scontro();
  assert.equal(R.bloccoUlti(s, 'toccaAMe'), 'energia');
  g.energia = DATI.ulti.toccaAMe.energia;
  assert.ok(R.lanciaUlti(s, 'toccaAMe'));
  assert.deepEqual([g.energia, g.raffica], [0, toccaAMe.raffica]);
  R.esegui(s, 'doppiaLama', n.id);
  assert.equal(g.raffica, toccaAMe.raffica);
  const pv = n.pv; tocca(s, 'lui');
  const ev = R.esegui(s, 'fendente', n.id);
  assert.deepEqual(risposte(ev, 'raffica').map(e => e.id), ['gladiatrice']);
  assert.equal(pv - n.pv, R.unita(s, 'lui').attacco + Math.round(g.attacco * toccaAMe.moltRaffica));
  tocca(s, 'pietra'); R.esegui(s, 'granito', 'pietra');
  assert.equal(g.raffica, toccaAMe.raffica - 1, 'una mossa che non colpisce non conta');
});

test('buff: lame larghe, ti copro io, tempismo e taglio netto', () => {
  const { s, n, altro, gladiatrice: g, pietra } = scontro({ buff: ['lameLarghe', 'tiCopro', 'tempismo'] });
  pietra.pv = 60;
  const { prevista } = colpisci(s, n, 'pietra', 20);
  assert.equal(50000 - altro.pv, Math.round(g.attacco * fuoriTurno.molt * DATI.buff.lameLarghe.molt));
  assert.equal(pietra.pv, 60 - prevista.danno + DATI.buff.tiCopro.cura);
  assert.equal(s.energia, DATI.buff.tempismo.energia);
  const c = scontro({ regione: 'castello', buff: ['taglioNetto'] });
  Object.assign(c.gladiatrice, { agguato: 1, fuoriTurno: 1 });
  c.n.lastre = 3;
  colpisci(c.s, c.n, 'pietra', 20, 'lanciere');
  assert.equal(c.n.lastre, 3 - 1 - DATI.buff.taglioNetto.lastre);
});

test('i buff della Gladiatrice escono solo se è nel party', () => {
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].per === 'gladiatrice' && [undefined, 'castello'].includes(DATI.buff[id].regione)), visti = compagni => {
    const fuori = new Set();
    for (let i = 0; i < 300; i++) {
      const s = R.nuovaRun(i, progressi(compagni), false, 'castello');
      s.nemici = s.nemici.slice(0, 1); s.nemici[0].pv = 1; s.nemici[0].lastre = 0;
      tocca(s, 'lui'); R.esegui(s, 'fendente', s.nemici[0].id);
      s.offerta.forEach(id => fuori.add(id));
    }
    return suoi.filter(id => fuori.has(id));
  };
  assert.deepEqual(visti(['chierica', 'pietra']), []);
  assert.deepEqual(visti(['pietra', 'gladiatrice']), suoi);
});

test('nodi: sbilancia, terza risposta, muro e lame, improvvisata, alla ribalta', () => {
  const nodi = ['unoDueSbilancia', 'terzaRisposta', 'spallaDura', 'attaccoGladiatrice', 'varietaGladiatrice', 'vitaGladiatrice', 'ribalta'];
  const { s, n, gladiatrice: g, pietra } = scontro({ nodi });
  R.esegui(s, 'unoDue', n.id);
  assert.equal(n.sbilanciato, 1);
  tocca(s, 'gladiatrice'); R.esegui(s, 'doppiaLama', n.id);
  assert.equal(g.agguato, 1, 'mossa diversa da quella di prima');
  assert.equal(g.fuoriTurno, 3);
  g.energia = 0;
  const vita = pietra.pv, { prevista } = colpisci(s, n, 'pietra', 40);
  assert.equal(prevista.danno, daPietra(Math.round(40 * (1 - DATI.nodi.spallaDura.smorza))));
  assert.equal(vita - pietra.pv, prevista.danno);
  assert.equal(g.energia, DATI.nodi.ribalta.energia);
  const c = scontro({ compagni: ['chierica', 'gladiatrice'], nodi });
  Object.assign(c.gladiatrice, { agguato: 1 });
  assert.equal(colpisci(c.s, c.n, 'lui', 40).prevista.danno, Math.round(40 * (1 - agguato.smorza)), 'senza Rocco resta quello di Agguato');
  const descritto = s => { const { percento, compagno, colpi } = R.valoriSkill(s, 'gladiatrice', 'agguato'); return [percento, compagno, colpi]; };
  assert.deepEqual(descritto(s), [DATI.nodi.spallaDura.smorza * 100, 'pietra', agguato.apposta], 'la descrizione dice chi protegge e quanto toglie davvero');
  assert.deepEqual(descritto(c.s), [agguato.smorza * 100, 'lui', agguato.apposta]);
});

test('salvataggio della versione 10: squadra e run restano quelle, lei arriva subito a chi ha già vinto', () => {
  const p = progressi(['chierica', 'pietra']);
  p.reclute = ['chierica', 'pietra', 'fuochista'];
  const s = R.iniziaRun(p, 3, false, 'castello'), v = JSON.parse(R.scriviSalvataggio(p, { lingua: 'it' }, s));
  primaDeiLivelli(DATI, v).versione = 10;
  v.progressi.ripartenza = { regione: 'castello', piano: 6, ulti: 'fuocoIncrociato', buff: ['incendio'], energia: 40, energie: { chierica: 10, pietra: 20 }, roundPrecedenti: 9 };
  delete v.progressi.spalla; delete v.progressi.equip.gladiatrice; delete v.progressi.gear.gemelle; delete v.progressi.gear.cuoio; delete v.progressi.gear.gemelleSchegge; delete v.progressi.tempra.gladiatrice;
  for (const e of v.run.eroi) for (const k of ['fuoriTurno', 'agguato', 'raffica']) delete e[k];
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(letto.convertito && letto.run);
  assert.deepEqual(letto.run.eroi, s.eroi);
  assert.deepEqual(letto.progressi.ripartenza.compagni, ['chierica', 'pietra']);
  assert.equal(R.reclutaInArrivo(letto.progressi), 'gladiatrice');
  assert.ok(R.accogli(letto.progressi, 'gladiatrice'));
  assert.deepEqual(letto.progressi.ripartenza.compagni, ['chierica', 'pietra']);
  assert.deepEqual(R.iniziaRun(letto.progressi, 1, true).eroi.map(e => e.energia), [0, 0, 10, 20]);
});

test('le previsioni sono esatte anche con lei: ogni colpo nemico toglie quanto annunciato', () => {
  let colpi = 0, smorzati = 0;
  for (const compagni of [['chierica', 'gladiatrice'], ['pietra', 'gladiatrice']]) for (const regione of ['arena', 'castello']) for (let seme = 0; seme < 40; seme++) {
    const s = R.nuovaRun(seme, progressi(compagni, seme % 2 ? Object.keys(DATI.nodi) : []), false, regione);
    for (const n of s.nemici) n.pv = n.pvMax = 20000;
    for (let i = 0; i < 400 && ['avanza', 'azione'].includes(s.fase); i++) {
      if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); continue; }
      const previste = R.previsioni(s), pronta = R.unita(s, 'gladiatrice').agguato, ev = R.avanza(s), azione = ev.find(e => e.tipo === 'azioneNemico');
      if (!azione?.bersagli.length) continue;
      const dopo = ev.slice(ev.indexOf(azione));
      for (const c of previste[azione.id].colpi) {
        assert.deepEqual([c.danno, c.assorbito], tolto(dopo, c.id, previste[azione.id]));
        colpi++;
      }
      smorzati += R.unita(s, 'gladiatrice').agguato < pronta;
    }
  }
  assert.ok(colpi > 1000 && smorzati > 100, [colpi, smorzati].join());
});

test('Furia: vale con qualunque compagno, così nessuno scontro dura all\'infinito', () => {
  const { s } = scontro();
  s.tempo = DATI.generali.furia.round * 100;
  assert.ok(R.furia(s) > 1);
  const due = R.nuovaRun(1);
  due.tempo = s.tempo;
  assert.equal(R.furia(due), 1);
});

test('l\'Auto gioca il Castello con ogni coppia di compagni senza mosse rifiutate', () => {
  for (const compagni of [['chierica', 'gladiatrice'], ['pietra', 'gladiatrice'], ['gladiatrice'], ['pietra']]) for (let seme = 0; seme < 15; seme++) {
    const s = R.nuovaRun(seme, progressi(compagni, Object.keys(DATI.nodi)), false, 'castello');
    for (let i = 0; i < 3000 && !['sconfitta', 'vittoria'].includes(s.fase); i++) {
      if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta[0])); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      const m = R.sceltaAutomatica(s);
      assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill);
    }
    assert.ok(['sconfitta', 'vittoria'].includes(s.fase));
  }
});

test('nella versione grafica ogni personaggio ha sprite, passi, un posto nel titolo e le sue frasi', () => {
  const ASPETTO = require('../grafica/aspetto.js'), fs = require('node:fs'), path = require('node:path');
  new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
  const { en, it } = TESTI;
  for (const id of Object.keys(DATI.personaggi)) {
    assert.ok(ASPETTO.unita[id] && ASPETTO.borgo.passi[id], id);
    for (const f of [[640, 360, 'orizzontale'], [360, 640, 'verticale']]) assert.ok(ASPETTO.formati[f[2]].disponi(f[0], f[1]).titolo.eroi[id], `${id}: ${f[2]}`);
    const [a, b] = [en, it].map(t => t.grafica.compagni[id].frasi.map(g => g.length).join());
    assert.equal(a, b, id);
  }
  for (const u of Object.values(DATI.ulti).filter(u => u.di)) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.mosse[Object.keys(DATI.ulti).find(k => DATI.ulti[k] === u)].icona));
  for (const regione in en.grafica.introduzioniSenza) assert.deepEqual(Object.keys(en.grafica.introduzioniSenza[regione]), Object.keys(it.grafica.introduzioniSenza[regione]));
});
