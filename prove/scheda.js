// La scheda di ogni personaggio: statistiche, gear e abilità, dentro ai loro riquadri in ogni formato: node --test prove/scheda.js
const test = require('node:test'), assert = require('node:assert/strict'), { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata');
const eroi = Object.keys(DATI.personaggi), lingue = Object.keys(TESTI), larghi = Object.fromEntries(eroi.map((id, i) => [id, Array.from({ length: 10 }, (_, j) => ((i >> j) & 1 ? '@' : '%')).join('')]));

function tutto(p) {                           // ogni pezzo, nodo e tratto che c'è
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  for (const id of Object.keys(R.dati.gear)) if (id in p.gear) p.gear[id] = R.dati.gear[id].livelli.length;
  for (const id of Object.keys(p.tempra)) p.tempra[id] = DATI.forgia.livelli.length;
  Object.assign(p, { nodi: Object.keys(DATI.nodi), ultiComprate: [...R.ultiInVendita], tratti: Object.keys(DATI.tratti), materiali: { medaglie: 9999, pergamene: 9999 }, reclute: eroi.filter(id => DATI.personaggi[id].ruolo !== 'protagonista') });
  for (const id of eroi) p.livelli[id] = 10;
  p.stampede.vinte = 1;                       // anche le ulti di John e Jane da soli
}
function assumi(p) { Object.assign(p, { oro: 1e6, quest: 3, ingaggi: [...R.capitoli] }); R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) assert.ok(R.arruola(p, id)); for (const g of Object.keys(DATI.gilda.gear)) p.gear[g] = DATI.gilda.gear[g].livelli.length; }
function scheda(lingua, largo, alto, { pieno = true, scelta = true, nomi } = {}) {
  const S = schermata(lingua, largo, alto, S => S.eroi(S.corpo, S.partita), nomi), p = S.partita;
  if (pieno) tutto(p.progressi);
  p.squadra.scelta = scelta;
  S.rifai();
  return S;
}
const scritto = f => f.scritte.map(q => q.t).join(' ');
const tocca = (f, t) => { const q = f.scritte.find(q => q.t === t); assert.ok(q, `manca "${t}"`); f.tocca(q.x, q.y).azione(); };
const metti = (S, g) => assert.ok(R.equipaggia(S.partita.progressi, g), g);

const PARTI = ['gear', 'abilita', 'ulti'], FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 915], [541, 981]];
const siToccano = (scritte, caso) => { for (const [i, q] of scritte.entries()) for (const k of scritte.slice(i + 1)) if (Math.abs(k.y - q.y) < 10) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`); };
// Ogni cosa nel suo spazio. pagina: quella aperta, della storia o della gilda
function inOrdine(S, caso) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato, verticale = alto > largo, { lato, parti: { stacco, alta }, dettaglio } = ASPETTO.scheda, fine = f.x + f.largo, cima = 41 + S.altoTab(), da = cima + stacco + alta;
  for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= 8 && q.x + q.l <= fine, `${caso}: "${q.t ?? 'un riquadro'}" va da ${q.x} a ${q.x + q.l} su ${fine}`);
  siToccano(f.scritte, caso); siToccano(c.scritte, caso);
  const x = verticale ? 0 : lato, posto = S.parte === 'ulti' && (verticale ? { x: 0, y: alto - dettaglio.sotto, l: largo, a: dettaglio.sotto } : { x: largo - dettaglio.lato(largo - lato), y: da, l: dettaglio.lato(largo - lato), a: alto - da });
  for (const q of [...c.scritte, ...c.schede].filter(q => q.y > cima + 4)) {
    const suo = !verticale && q.x < lato ? { x: 8, y: 0, l: lato - 12, a: alto } : q.y < da ? { x: x + 8, y: cima + stacco, l: largo - x - 16, a: alta } : { x: posto.x + 8, y: posto.y + 8, l: posto.l - 16, a: posto.a - 14 };
    assert.ok(dentro(q, suo), `${caso}: "${q.t ?? 'un riquadro'}" esce dal suo spazio: ${JSON.stringify(q)} ${JSON.stringify(suo)}`);
  }
  const testo = scritto(f) + ' ' + scritto(c);
  assert.ok(!/undefined|NaN|\{\w+\}|grafica\./.test(testo), testo);
  return testo;
}
// Tutte le ulti dell'elenco, una per volta: il nome intero nella casella e la descrizione intera nel riquadro
function ognuna(S, caso, nomiSuoi = true) {
  for (const u of [...S.elencoUlti]) {
    S.ultiVista = u; S.rifai();
    const qui = `${caso} ${u}`, testo = inOrdine(S, qui), nome = S.partita.nomeMossa(u);
    if (nomiSuoi) assert.ok(S.corpo.scritte.some(q => q.t === nome), `${qui}: il nome è tagliato`);
    assert.ok(S.cornice.scritte.some(q => q.t === nome), qui);
    const pulsante = S.cornice.pulsanti.find(q => [S.s('scegliQuesta'), S.sa('alla')].includes(q.t));
    if (pulsante) for (const q of S.cornice.scritte) if (q.t !== pulsante.t && q.x + q.l > pulsante.x && q.x < pulsante.x + pulsante.l) assert.ok(q.y + 13 <= pulsante.y - 7 || q.y > pulsante.y, `${qui}: "${q.t}" finisce sotto al tasto`);
    assert.equal(!!pulsante, !!S.prendiUlti);
    assert.ok(testo.length);
  }
}

for (const [largo, alto] of FORMATI) for (const lingua of lingue) for (const [caso, come] of [['tutto', {}], ['nomi larghi', { nomi: larghi }], ['da zero', { pieno: false }], ['prima volta', { pieno: false, scelta: false }]])
  test(`scheda ${largo}x${alto} ${lingua}, ${caso}`, () => {
    const S = scheda(lingua, largo, alto, come), { corpo: f, partita: p } = S;
    if (caso === 'tutto') assumi(p.progressi);   // chi è della gilda, una volta assunto, sta anche qui
    for (const id of S.presenti()) {
      const apri = (parte, altro = {}) => { Object.assign(S, { ramo: id, parte, slotAperto: null, ultiVista: null }, altro); if (!p.squadra.scelta) p.squadra.protagonista = id; S.rifai(); assert.deepEqual([S.ramo, S.parte], [id, parte]); return inOrdine(S, `${id} ${parte}`); };
      const d = R.dati.personaggi[id], cE = (testo, ...chiavi) => { for (const k of chiavi) assert.ok(testo.includes(p.t(k)), `${id}: manca ${k}`); };
      for (const slot of [null, 'arma', 'armatura']) for (const g of slot ? Object.keys(R.dati.gear).filter(g => R.dati.gear[g].per === id && R.dati.gear[g].slot === slot && R.possiede(p.progressi, g)) : [null]) {
        if (g) metti(S, g);
        const testo = apri('gear', { slotAperto: slot }), dove = ['statistiche', 'gear'].map(k => f.scritte.find(q => q.t === TESTI[lingua].grafica.scheda[k]).y);
        assert.ok(dove[0] < dove[1]);         // nell'ordine chiesto da Juan
        const riga = f.scritte.filter(q => q.y > dove[0] + 8 && q.y < dove[1] - 20);   // tra il nome di una statistica e il suo numero resta aria
        for (const nome of ['vita', 'attacco', 'velocita', 'critico', 'dannoCritico']) {
          const T = TESTI[lingua].grafica.scheda, q = riga.find(q => q.t === T[nome] || q.t === T.corti[nome]), dopo = riga.filter(k => k.y === q.y && k.x > q.x).sort((a, b) => a.x - b.x)[0];
          assert.ok(dopo.x - q.x - q.l >= 7, `${id}: "${q.t}" e "${dopo.t}" troppo vicini, ${dopo.x - q.x - q.l}`);
        }
        assert.ok(testo.includes(p.cifra(R.statistiche(p.progressi, id).attacco)));
      }
      cE(apri('abilita'), ...d.skill.map(k => `skill.${k}.nome`), `passive.${d.passiva}.nome`);
      const alte = f.schede.filter(q => q.l > 150), righe = new Map(alte.map(q => [q.y, q.a]));
      if (p.squadra.scelta) for (const q of alte) assert.equal(q.a, righe.get(q.y), `${id}: carte di altezza diversa sulla stessa riga`);
      cE(apri('ulti'), `ulti.${R.ultiDi(id) ?? p.progressi.ulti}.nome`);
      ognuna(S, id);
    }
  });

for (const [largo, alto] of FORMATI) for (const lingua of lingue) test(`gilda ${largo}x${alto} ${lingua}: le stesse parti, anche per chi non è ancora assunto`, () => {
  const S = schermata(lingua, largo, alto, S => S.assumi(S.corpo, S.partita)), p = S.partita, pr = p.progressi;
  tutto(pr);
  Object.assign(pr, { oro: 1e6, quest: 3, ingaggi: [...R.capitoli] });
  R.costruisciGilda(pr);
  for (const assunti of [false, true]) for (const id of Object.keys(DATI.gilda.personaggi)) {
    if (assunti && !pr.gilda.includes(id)) assert.ok(R.arruola(pr, id));
    for (const parte of ['statistiche', 'abilita', 'ulti']) {
      Object.assign(S, { ramo: id, parte, ultiVista: null }); S.rifai();
      assert.equal(S.parte, parte);
      inOrdine(S, `${id} ${parte}`);
    }
    ognuna(S, id);
  }
  Object.assign(pr, { quest: 0, gilda: [] });
  S.ramo = 'juan'; S.rifai();
  assert.equal(S.apriParte, null, 'di chi non si conosce non ci sono parti');
});

test('le parti: si aprono con un tocco o con il numero, e restano aperte passando a un altro', () => {
  const S = scheda('it', 640, 360), { cornice: c } = S;
  assert.equal(S.parte, 'gear');
  tocca(c, 'Abilità');
  assert.equal(S.parte, 'abilita');
  S.cambiaTab(1);
  assert.deepEqual([S.ramo, S.parte], ['lei', 'abilita']);
  for (const [key, parte] of [['3', 'ulti'], ['1', 'gear'], ['4', 'gear'], ['x', 'gear'], ['2', 'abilita']]) { S.tastoParti({ key }); assert.equal(S.parte, parte, key); }
  S.passaParte(1); S.passaParte(1);
  assert.equal(S.parte, 'ulti');
  for (const fermo of [{ campo: {} }, { spiegazione: { aperta: 'x' } }]) { const prima = { campo: S.campo, spiegazione: S.spiegazione }; Object.assign(S, fermo); S.tastoParti({ key: '1' }); assert.equal(S.parte, 'ulti'); Object.assign(S, prima); }
});

test('ulti: guardarla non la cambia, il pulsante sì, e i tasti fanno lo stesso', () => {
  const S = scheda('it', 640, 360), { corpo: f, cornice: c, partita: p } = S, pr = p.progressi, prima = pr.ulti;
  S.apriParte(2);
  assert.deepEqual([S.ultiVista, S.prendiUlti], [prima, null]);
  tocca(f, p.nomeMossa('tempesta'));
  assert.deepEqual([S.ultiVista, pr.ulti, p.salvati], ['tempesta', prima, 0]);
  tocca(c, 'Scegli questa');
  assert.deepEqual([pr.ulti, p.salvati, S.prendiUlti], ['tempesta', 1, null]);
  S.tastoUlti({ key: 'ArrowDown' });
  assert.equal(S.ultiVista, S.elencoUlti[S.elencoUlti.indexOf('tempesta') + 1]);
  for (let i = 0; i < 30; i++) S.tastoUlti({ key: 'ArrowDown' });
  assert.equal(S.ultiVista, S.elencoUlti.at(-1));
  const t = f.tocchi.find(t => t.primo);
  assert.ok(t.y >= S.scorre && t.y + t.a <= S.scorre + S.taglio.height, 'l\'elenco la segue');
  S.prendiUlti();
  assert.deepEqual([R.solaDi(pr, 'lui'), pr.ulti], [S.elencoUlti.at(-1), 'tempesta'], 'l\'ultima è di quando è solo, e quella insieme resta');
  Object.assign(S, { ramo: 'pietra', ultiVista: 'scossa' }); S.rifai();
  tocca(c, 'Scegli questa');
  assert.equal(R.propriaDi(pr, 'pietra'), 'scossa');
  S.ultiVista = 'santuario'; S.rifai();
  assert.equal(S.prendiUlti, null, 'quelle in coppia non si scelgono');
});

test('John e Jane: anche le ulti che non si hanno si vedono, e dicono dove si comprano, a quanto e che cosa manca', () => {
  for (const lingua of lingue) {
    const S = scheda(lingua, 640, 360, { pieno: false }), { cornice: c, partita: p } = S, pr = p.progressi, T = TESTI[lingua].grafica, vendita = R.ultiInVendita.filter(u => !R.dati.ulti[u].con), t = (k, v) => p.t('grafica.sala.' + k, v);
    const detto = () => scritto(c).replace(/\s+/g, ' '), guarda = u => { S.ultiVista = u; S.rifai(); return detto(); }, prezzo = u => t('siCompra', { prezzo: R.prezzoUlti(u) });
    S.apriParte(2);
    assert.deepEqual([...S.elencoUlti].sort(), [pr.ulti, ...vendita].sort());
    for (const u of vendita) {
      const testo = guarda(u);
      for (const frase of [prezzo(u), t('finisci', { regione: p.nomeRegione(DATI.bottega.sezioni.ulti) })]) assert.ok(testo.includes(frase), `${u}: "${frase}" in "${testo}"`);
      assert.ok(!testo.includes(T.sala.alla), 'finché la sala è chiusa non ci si va');
      assert.ok(S.corpo.scritte.some(q => q.t === p.breve(R.prezzoUlti(u))), 'il prezzo è già nella casella');
    }
    pr.completate[DATI.bottega.sezioni.ulti] = 1; pr.oro = 0;
    const u = R.listinoUlti(pr).find(v => v.blocco === 'oro').id, lontana = vendita.find(x => !R.listinoUlti(pr).some(v => v.id === x));
    assert.ok(guarda(u).includes(t('haiOro', { oro: 0 })));
    assert.ok(guarda(lontana).includes(t('finisci', { regione: p.nomeRegione(R.dati.ulti[lontana].dopo) })) && !detto().includes(T.sala.alla));
    pr.oro = 1e4;
    assert.ok(guarda(u).includes(t('puoi')) && detto().includes(T.sala.alla));
    p.squadra.scelta = false; assert.ok(!guarda(u).includes(T.sala.alla)); p.squadra.scelta = true;
    p.stato = {}; const { inCorso } = R; R.inCorso = () => true; S.rifai(); assert.ok(!detto().includes(T.sala.alla), 'durante una run non si va via'); R.inCorso = inCorso; S.rifai();
    const vai = [], { vai: vera } = S; S.vai = l => vai.push(l); S.seguiScelta = () => {};
    tocca(c, T.sala.alla);
    assert.deepEqual([vai, S.parte, S.ultiVista], [['bottega'], 'ulti', u]);
    delete S.seguiScelta; S.vai = vera;
    assert.ok(R.compraUlti(pr, u));
    assert.ok(guarda(u).includes(T.scheda.scegliQuesta), 'comprata, si sceglie');
  }
});

test('le ulti insieme: si vedono con chi si conosce già, e quelle da comprare dicono a quanto e quale zona manca', () => {
  for (const lingua of lingue) {
    const S = scheda(lingua, 640, 360), { corpo: f, cornice: c, partita: p } = S, T = TESTI[lingua].grafica.scheda;
    S.apriParte(2);
    for (const id of S.presenti()) {
      S.ramo = id;
      S.rifai();
      const testo = scritto(f), sue = R.inDuePer(id);
      assert.equal(testo.includes(T.inDueSezione), sue.length > 0, id);
      for (const u of sue) { const { di, con } = R.dati.ulti[u]; assert.ok(testo.includes(p.nomeMossa(u)) && testo.includes(p.nomeEroe(di === id ? con : di)), `${id} ${u}`); }
    }
    // Quella che si guarda dice quanta energia serve a testa: il costo della ulti che porta ognuno, o la parte scritta nei dati
    for (const id of S.presenti()) for (const u of R.inDuePer(id)) {
      Object.assign(S, { ramo: id, ultiVista: u }); S.rifai();
      const { di, con } = R.dati.ulti[u], v = R.valoriUlti(R.runInDue(p.progressi, u), u);
      assert.ok(scritto(c).replace(/\s+/g, ' ').includes(p.t('grafica.scheda.inDueServe', { ...v, uno: p.nomeEroe(di), due: p.nomeEroe(con) })), `${lingua} ${u}: ${scritto(c)}`);
    }
    S.ramo = 'chierica'; S.ultiVista = 'santuario';
    p.progressi.ultiComprate = p.progressi.ultiComprate.filter(u => u !== 'santuario');
    const detto = () => { S.rifai(); return scritto(c).replace(/\s+/g, ' '); }, prezzo = p.t('grafica.sala.siCompra', { prezzo: R.prezzoUlti('santuario') });
    p.progressi.oro = 1e4; assert.ok(detto().includes(prezzo) && detto().includes(TESTI[lingua].grafica.sala.alla));
    p.progressi.completate.arena = 0;
    assert.ok(detto().includes(prezzo) && detto().includes(p.t('grafica.sala.finisci', { regione: p.nomeRegione('arena') })));
    p.progressi.reclute = ['chierica'];
    S.rifai();
    assert.ok(!scritto(f).includes(T.inDueSezione), 'da soli non si vede');
  }
});

test('gear: un tocco apre gli altri pezzi, un altro indossa e resta salvato', () => {
  const S = scheda('it', 640, 360), { corpo: f, partita: p } = S, pr = p.progressi, prima = pr.equip.lui.arma, salvati = p.salvati;
  const altra = Object.keys(DATI.gear).find(g => DATI.gear[g].per === 'lui' && DATI.gear[g].slot === 'arma' && g !== prima), nome = p.t('gear.' + altra);
  assert.ok(!scritto(f).includes(nome));
  assert.equal(S.livelloCorto(pr.gear[prima]).replaceAll('\u00a0', ' '), 'liv. 25 +3');
  tocca(f, `${p.t('gear.' + prima)} ${S.livelloCorto(pr.gear[prima])}`);
  assert.equal(S.slotAperto, 'arma');
  tocca(f, nome);
  assert.deepEqual([pr.equip.lui.arma, p.salvati], [altra, salvati + 1]);
  S.cambiaTab(1);                             // chi si guarda dopo parte chiuso
  assert.equal(S.slotAperto, null);
});

test('gear: ogni pezzo ha il pulsante per la sua pagina, la L apre l\'arma, e tornando si è allo stesso punto', () => {
  const S = scheda('it', 360, 640), pr = S.partita.progressi, { arma, armatura } = pr.equip.lui, bottoni = () => S.corpo.pulsanti.filter(b => b.t === S.pz('apri'));
  S.vai = function (luogo) { Object.assign(this, { luogo, slotAperto: null, parte: null, scorre: 0 }); this.rifai(); };
  Object.assign(S, { luogo: 'eroi', ramo: 'lui', parte: 'gear', massimo: 1e4, slotAperto: 'arma' }); S.rifai();
  const suoi = Object.keys(DATI.gear).filter(g => DATI.gear[g].per === 'lui' && DATI.gear[g].slot === 'arma');
  assert.equal(bottoni().length, suoi.filter(g => R.possiede(pr, g)).length + 1, 'anche quelli che non indossa');
  S.scorre = 77; const b = bottoni()[1]; S.corpo.tocca(b.x + 2, b.y + 2).azione();
  assert.equal(S.pezzoAperto.id, armatura); assert.deepEqual(S.pezzoAperto.da, { luogo: 'eroi', parte: 'gear', scorre: 77, slotAperto: 'arma' });
  S.dalPezzo(); assert.deepEqual([S.luogo, S.parte, S.ramo, S.slotAperto, S.scorre], ['eroi', 'gear', 'lui', 'arma', 77]);
  S.tastoPezzo({ key: 'L' }); assert.equal(S.pezzoAperto.id, arma);
});
test('gear: il quadretto si accende se si può alzare ciò che si indossa; da comprare si va al negozio, e la prima volta niente pulsanti', () => {
  const S = scheda('it', 640, 360, { pieno: false }), pr = S.partita.progressi, { arma } = pr.equip.lui;
  assert.ok(S.corpo.pulsanti.some(b => b.t === S.pz('compra')) && !S.corpo.pulsanti.some(b => b.t === S.pz('apri')));
  pr.gear[arma] = 1; pr.oro = R.prossimoLivello(pr, arma).prezzo; assert.ok(S.daAlzare('lui') && !S.daAlzare('lei'));
  pr.oro--; assert.ok(!S.daAlzare('lui')); pr.oro = 1e6; R.compraMax(pr, arma); assert.ok(!S.daAlzare('lui'), 'più su non va');
  const altra = Object.keys(DATI.gear).find(g => DATI.gear[g].per === 'lui' && DATI.gear[g].slot === 'arma' && g !== arma && R.livelloMassimo(pr, g)); if (altra) { pr.gear[altra] = 1; assert.ok(!S.daAlzare('lui'), 'quella non la indossa'); }
  const P = scheda('it', 640, 360, { pieno: false, scelta: false }); P.partita.progressi.gear[arma] = 1; P.partita.progressi.oro = 1e6; P.rifai();
  assert.ok(![S.pz('compra'), S.pz('apri')].some(t => P.corpo.pulsanti.some(b => b.t === t)));
});
test('gear: su uno schermo alto le altre armi si vedono subito, e chiuse restano chiuse', () => {
  const S = scheda('it', 1276, 636), { partita: p, corpo: f } = S;
  assert.equal(S.slotAperto, 'arma');
  tocca(f, 'Chiudi');
  assert.equal(S.slotAperto, false);
  S.rifai();
  assert.ok(!scritto(f).includes(p.t('grafica.scheda.scegli', { slot: p.t('slot.arma') })));
});

test('gear: chi ha un pezzo solo non ha niente da aprire', () => {
  const S = scheda('it', 640, 360, { pieno: false }), { corpo: f } = S;
  assert.ok(!scritto(f).includes('Cambia'));
  assert.equal(f.tocca(f.scritte.find(q => q.t.startsWith('Spada')).x, f.scritte.find(q => q.t.startsWith('Spada')).y), undefined);
});

test('statistiche: il verde è ciò che si perde restando senza gear, nodi e tempra', () => {
  const S = scheda('it', 640, 360), pr = S.partita.progressi, da = () => Object.fromEntries(S.valoriScheda('lui').map(v => [v.nome, v]));
  const { vita, attacco, velocita } = da(), numero = t => Number(t.replaceAll('.', '')), base = (v, k) => assert.equal(numero(v.valore) - numero(v.piu), R.statistiche({ ...pr, equip: { lui: {} }, nodi: [], tempra: {} }, 'lui')[k]);
  base(vita, 'vita'); base(attacco, 'attacco'); base(velocita, 'velocita');
  pr.substat = null;                          // il resto del gear non fa correre
  assert.equal(da().velocita.piu, '');
  const zero = scheda('it', 640, 360, { pieno: false });
  zero.partita.progressi.substat = null;      // anche i pezzi di partenza hanno le loro
  for (const v of zero.valoriScheda('lui')) assert.equal(v.piu, '');
});

test('la prima volta la tab sceglie chi si è, e il pulsante porta alla torre', () => {
  const S = scheda('it', 640, 360, { pieno: false, scelta: false }), { partita: p, cornice: c } = S;
  let entrato = 0;
  const pagine = [];
  p.entra = () => entrato++;
  S.vai = nome => pagine.push(nome);
  S.cambiaTab(1);
  assert.deepEqual([p.squadra.protagonista, p.squadra.scelta], ['lei', false]);
  tocca(c, 'Entra come Jane');
  assert.deepEqual([p.squadra.protagonista, p.squadra.scelta, entrato, pagine], ['lei', true, 0, ['torre']]);   // nella torre c'è già scelto il piano terra, con il tutorial
});

test('dopo, sfogliare le tab non cambia chi si è: lo fa solo il pulsante', () => {
  const S = scheda('it', 640, 360), { partita: p, cornice: c } = S;
  S.cambiaTab(1);
  assert.equal(p.squadra.protagonista, 'lui');
  tocca(c, 'Gioca con Jane');
  assert.equal(p.squadra.protagonista, 'lei');
  S.cambiaTab(1);
  assert.ok(!c.scritte.some(q => q.t.startsWith('Gioca con')));
});

test('gear: ogni differenza tra due pezzi si legge prima di cambiare, in verde o in rosso', () => {
  const S = scheda('it', 640, 360), pr = S.partita.progressi, { bene, male } = ASPETTO.colori;
  for (const id of eroi) for (const slot of ['arma', 'armatura']) {
    const suoi = Object.keys(DATI.gear).filter(g => DATI.gear[g].per === id && DATI.gear[g].slot === slot);
    const statistiche = () => ({ ...R.statistiche(pr, id), critico: R.criticoDi(pr, id).percento });   // oltre il 100% il critico non cambia niente, e la scheda non lo dice
    for (const da of suoi) for (const a of suoi) {
      metti(S, da);
      const prima = statistiche(), righe = S.confrontoGear(id, a);
      assert.equal(pr.equip[id][slot], da);
      metti(S, a);
      assert.equal(righe.some(r => r.ulti && r.colore === male), da !== a && !!S.effettoUlti(da), `${da} -> ${a}: ciò che perde la ulti`);
      assert.equal(righe.some(r => r.ulti && r.colore !== male), da !== a && !!S.effettoUlti(a), `${da} -> ${a}: ciò che guadagna la ulti`);
      const dopo = statistiche(), diverse = Object.keys(dopo).filter(k => Math.abs(dopo[k] - prima[k]) > 0.001);
      for (const [colore, quante] of [[bene, diverse.filter(k => dopo[k] > prima[k])], [male, diverse.filter(k => dopo[k] < prima[k])]])
        assert.equal((righe.find(r => r.colore === colore && !r.ulti)?.testo ?? '').split(', ').filter(Boolean).length, quante.length, `${da} -> ${a}: ${JSON.stringify(righe)}, ${quante}`);
    }
  }
});

test('livelli: il pulsante alza il personaggio, la carta la sua skill, e chi non può legge perché', () => {
  const S = scheda('it', 640, 360), { corpo: f, cornice: c, partita: p } = S, pr = p.progressi, { livelli, livelliSkill } = DATI.generali;
  S.ramo = 'lui'; S.rifai();
  tocca(c, 'Alza');                           // con medaglie per più livelli sta in due righe, accanto al Max (prove/max.js)
  assert.deepEqual([pr.livelli.lui, pr.livelli.lei, p.salvati], [11, 10, 1]);
  S.apriParte(1);
  const primo = `Alza: ${livelliSkill.costi[0]} pergamene`;
  tocca(f, primo);
  assert.deepEqual(pr.livelliSkill, { fendente: 2 });
  pr.materiali.medaglie = livelli.costi[10]; S.rifai();
  tocca(c, `Alza: ${livelli.costi[10]} medaglie`);   // per uno solo c'è il pulsante di sempre
  assert.equal(pr.livelli.lui, 12);
  pr.materiali = { medaglie: 0, pergamene: 0 }; S.rifai();
  assert.ok(scritto(c).includes('ne hai 0') && !scritto(f).includes('Alza:'));
  pr.livelli.lui = 3; S.rifai();
  assert.ok(scritto(f).includes('Prima alza John'));
  pr.livelli.lui = livelli.costi.length + 1; S.rifai();
  assert.ok(scritto(c).includes('Livello più alto'));
  const zero = scheda('it', 640, 360, { pieno: false });
  assert.ok(!scritto(zero.cornice).includes('Livello'), 'prima della Fucina non se ne parla');
});

// --- Il gear per le ulti ---
const PER_ULTI = Object.keys(R.dati.gear).filter(g => R.effettiUlti(g)), di = (id, slot) => PER_ULTI.filter(g => R.dati.gear[g].per === id && R.dati.gear[g].slot === slot);
const inRiga = f => scritto(f).replace(/\s+/g, ' ');
for (const [largo, alto] of [[640, 360], [1276, 636], [360, 640], [541, 981]]) for (const lingua of lingue) for (const nomi of [undefined, larghi]) test(`gear per le ulti ${largo}x${alto} ${lingua}${nomi ? ', nomi larghi' : ''}: con ogni coppia addosso e ogni ulti scelta sta tutto al suo posto`, () => {
  const S = scheda(lingua, largo, alto, { nomi }), { partita: p, corpo: f, cornice: c } = S, pr = p.progressi;
  assumi(pr);
  for (const id of S.presenti()) for (const i of Array(Math.max(di(id, 'arma').length, di(id, 'armatura').length)).keys()) {
    const [arma, armatura] = ['arma', 'armatura'].map(slot => di(id, slot)[i % di(id, slot).length]);
    metti(S, arma); metti(S, armatura);
    const { aperte, sole, scegli } = S.ultiAScelta(id, pr);
    for (const u of [...aperte, ...sole]) {
      scegli(u);
      const caso = `${id} ${arma} ${armatura} ${u}`;
      for (const slotAperto of ['arma', 'armatura']) {
        Object.assign(S, { ramo: id, parte: 'gear', slotAperto }); S.rifai();
        inOrdine(S, caso);
        const testo = inRiga(f);
        for (const g of [arma, armatura]) {
          if (!R.serveAdesso(pr, g)) { assert.ok(testo.includes(S.ultiNonPortata(g)), `${caso}: non dice che ${g} non serve`); const sua = R.dati.ulti[R.dati.gear[g].ulti].sola ? R.solaDi(pr, id) : R.dati.ulti[u].sola ? pr.ulti : u; assert.ok(sua === R.dati.gear[g].ulti || S.ultiNonPortata(g).includes(p.nomeMossa(sua)), `${caso}: ${g}`); }
          else assert.equal(S.ultiNonPortata(g), '');
        }
      }
      Object.assign(S, { parte: 'ulti', ultiVista: u }); S.rifai();
      ognuna(S, caso, false);
    }
  }
});
test('gear per le ulti: il verde delle statistiche conta solo quello della ulti che si porta', () => {
  for (const lingua of lingue) {
    const S = scheda(lingua, 640, 360), pr = S.partita.progressi;
    metti(S, 'pugniValanga'); S.ramo = 'pietra'; S.slotAperto = false;
    const verde = () => { S.rifai(); const da = S.corpo.scritte.find(q => q.t === S.s('gear')).y; return S.corpo.scritte.filter(q => q.y < da).map(q => q.t).join(' ').replace(/\s+/g, ' '); };
    assert.ok(verde().includes(S.effettoUlti('pugniValanga').slice(1)));
    assert.ok(R.scegliPropria(pr, 'pietra', 'scossa'));
    assert.ok(!verde().includes(S.effettoUlti('pugniValanga').slice(1)));
  }
});
test('gear per le ulti: nel riquadro di una ulti si legge chi la rinforza, solo tra i pezzi che si hanno', () => {
  for (const lingua of lingue) {
    const S = scheda(lingua, 640, 360), { partita: p, cornice: c } = S, pr = p.progressi, nome = g => p.t('gear.' + g), apri = (id, u) => { Object.assign(S, { ramo: id, parte: 'ulti', ultiVista: u }); S.rifai(); return inRiga(c); };
    assert.ok(apri('pietra', 'frana').includes(S.s('rinforzata', { pezzi: nome('pugniValanga') })));
    metti(S, 'pugniValanga');
    assert.ok(apri('pietra', 'frana').includes(S.s('rinforzata', { pezzi: S.s('pezzoAddosso', { pezzo: nome('pugniValanga') }) })));
    assert.ok(!apri('pietra', 'scossa').includes(nome('pugniValanga')));
    const due = apri('pietra', 'santuario');
    for (const g of PER_ULTI.filter(g => R.dati.gear[g].inDue)) assert.equal(due.includes(nome(g)), ['pietra', 'chierica'].includes(R.dati.gear[g].per), g);
    const promessa = apri('lui', 'promessa');
    for (const g of ['corazzaGiuramento', 'mantelloParola']) assert.ok(promessa.includes(nome(g)), g);
    for (const g of PER_ULTI) if (g in pr.gear) pr.gear[g] = 0;
    pr.equip.pietra.arma = 'pugni';
    assert.deepEqual(S.rinforzi(pr, 'frana'), []);
    assert.ok(!apri('pietra', 'frana').includes(S.s('rinforzata', { pezzi: '' }).slice(0, -1)));
  }
});

// --- Chi fa i danni con la vita o con la difesa ---
const SCALE = Object.keys(R.dati.personaggi).filter(id => R.dati.personaggi[id].scala), unaRiga = f => scritto(f).replace(/\s+/g, ' ');
test('la riga Difesa c\'è solo per chi ci fa i danni, con il suo numero e quanto viene dal gear', () => {
  assert.equal(SCALE.length, 9);
  for (const lingua of lingue) for (const pieno of [false, true]) {
    const S = scheda(lingua, 1276, 636, { pieno }), { partita: p } = S, pr = p.progressi; if (pieno) assumi(pr);
    for (const id of S.presenti()) {
      Object.assign(S, { ramo: id, parte: 'gear' }); S.rifai();
      const { difesa } = R.statistiche(pr, id), voce = S.valoriScheda(id).find(v => v.nome === 'difesa'), nome = TESTI[lingua].grafica.scheda.difesa, corto = TESTI[lingua].grafica.scheda.corti.difesa, q = S.corpo.scritte.find(q => [nome, corto].includes(q.t));
      assert.equal(!!voce, R.dati.personaggi[id].scala === 'difesa', id); assert.equal(!!q, !!voce, id);
      if (!voce) { assert.equal(difesa, 0); continue; }
      assert.equal(voce.valore, p.cifra(difesa));
      assert.ok(S.corpo.scritte.some(k => k.y === q.y && k.t === voce.valore), `${id}: ${voce.valore}`);
      if (pieno) assert.equal(voce.piu, '+' + p.cifra(difesa - R.statistiche({ ...pr, equip: { ...pr.equip, [id]: {} }, nodi: [], tempra: {}, sovratempra: [] }, id).difesa));
    }
  }
});
test('sotto alle statistiche si legge da dove viene l\'attacco, e la resa scritta dà davvero quell\'attacco', () => {
  for (const lingua of lingue) for (const [largo, alto] of FORMATI) {
    const S = scheda(lingua, largo, alto), { partita: p } = S, pr = p.progressi; assumi(pr);
    for (const id of S.presenti()) {
      Object.assign(S, { ramo: id, parte: 'gear' }); S.rifai();
      const s = R.statistiche(pr, id), testo = unaRiga(S.corpo), { scala: frasi } = TESTI[lingua].grafica.scheda;
      if (!s.scala) { for (const f of Object.values(frasi)) assert.ok(!testo.includes(f.split('{')[0].trim()), id); continue; }
      assert.ok(testo.includes(S.daScala(s)), `${id}: ${S.daScala(s)} in ${testo}`);
      const resa = Math.round(s.resa * 100); assert.ok(resa > 0 && S.daScala(s).includes(`${p.cifra(resa)}%`), `${id} ${resa}`);
      assert.ok(Math.abs(s[s.scala] * resa / 100 - s.attacco) <= s[s.scala] / 200 + 1, `${id}: ${s[s.scala]} x ${resa}% e ${s.attacco}`);
      if (s.scala === 'difesa') assert.ok(S.daScala(s).includes(p.cifra(Math.round((s.para + s.difesaPiu) * 1000) / 10) + '%'), id); else assert.equal(s.para, 0, id);
    }
  }
});
test('scala, resa, para e difesa non finiscono tra gli altri effetti, e nei confronti la resa è in percento', () => {
  const S = scheda('it', 1276, 636), pr = S.partita.progressi; assumi(pr);
  for (const id of SCALE) {
    assert.ok(!S.altriEffetti(R.statistiche(pr, id)).some(k => ['scala', 'resa', 'para', 'difesa'].includes(k)), id);
    const suoi = Object.keys(R.dati.gear).filter(g => R.dati.gear[g].per === id && R.possiede(pr, g)), arma = suoi.find(g => R.dati.gear[g].iniziale && R.dati.gear[g].slot === 'arma'), altra = suoi.find(g => g !== arma && R.dati.gear[g].slot === 'arma' && !R.dati.gear[g].livelli[0].moltAttacco);
    metti(S, arma); pr.gear[altra] = 1;
    const prima = R.statistiche(pr, id).resa, poi = structuredClone(pr); R.equipaggia(poi, altra);
    const perde = S.confrontoGear(id, altra).map(q => q.testo).join(' '), cala = Math.round((prima - R.statistiche(poi, id).resa) * 1e4) / 100;
    assert.ok(perde.includes(`${S.siglaResa(id)} −${S.scriveResa(cala)}`), `${id}: ${cala} in ${perde}`);
  }
});
