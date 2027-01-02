// La pagina con cui si sceglie la zona: drop già trovati, regole a richiesta, squadra a parte: node --test prove/zona.js
const test = require('node:test'), assert = require('node:assert/strict'), { ASPETTO, DATI, TESTI, R, schermata } = require('./schermata');
const regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), lingue = Object.keys(TESTI), scritto = f => f.scritte.map(q => q.t).join(' ');
const larghi = Object.fromEntries(Object.keys(DATI.personaggi).map((id, i) => [id, Array.from({ length: 10 }, (_, j) => ((i >> j) & 1 ? '@' : '%')).join('')]));

// La pagina con le prime "finite" regioni superate. quanti(n): quanti drop si hanno su n. salvata: la zona in cui si riparte dal guardiano
function pagina(lingua, largo, alto, { finite = regioni.length, quanti = n => n, salvata, nomi = larghi } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi), { partita: p } = S, pr = p.progressi;
  Object.assign(p, { scoperte: regioni });
  regioni.forEach((id, i) => { pr.completate[id] = +(i < finite); });
  Object.assign(S, { torreVista: { setViewport() {}, setVisible() {}, ignore() {} }, quadro: { mostra: () => [] } });
  for (const id of Object.keys(pr.vinti)) pr.vinti[id] = +(regioni.indexOf(R.postoCapo(id).regione) < finite);
  for (const id of regioni.slice(0, finite)) { const suoi = R.uniciDi(id); suoi.slice(0, quanti(suoi.length)).forEach(g => { pr.gear[g] = 1; }); }
  for (let id; (id = R.reclutaInArrivo(pr));) R.accogli(pr, id);
  if (salvata) pr.ripartenza = { regione: salvata, piano: 6, ulti: pr.ulti, compagni: R.squadra(pr).slice(2), buff: Object.keys(DATI.buff).slice(0, 6), energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0, offerta: null };
  S.rifai();
  return S;
}
const tocca = (f, t) => { const q = f.scritte.find(q => q.t === t); assert.ok(q, `manca "${t}"`); f.tocca(q.x, q.y).azione(); };
function controlla(S, caso) {
  const { corpo: f } = S;
  for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" va da ${q.x} a ${q.x + q.l}`);
  for (const [i, q] of f.scritte.entries()) for (const k of f.scritte.slice(i + 1)) if (Math.abs(k.y - q.y) < 11) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
  assert.ok(!/undefined|NaN|\{\w+\}|grafica\./.test(scritto(f)), scritto(f));
}

for (const [largo, alto] of [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]]) for (const lingua of lingue) test(`zona ${largo}x${alto} ${lingua}: tutto dentro ai riquadri, chiuso sta in una schermata`, () => {
  for (const salvata of [undefined, ...regioni]) {
    const S = pagina(lingua, largo, alto, { salvata }), spazio = alto - 37 - ASPETTO.torre.piede - 12;   // 12: il margine sopra e sotto
    for (const zona of [...regioni, 'ondate']) {
      S.scegliZona(zona);
      assert.equal(S.regioneScelta, zona);
      controlla(S, zona);
      if (!salvata || salvata === zona) assert.ok(S.corpo.y - 45 <= spazio, `${zona}${salvata ? ' con una run salvata' : ''}: ${S.corpo.y - 45} su ${spazio}`);
      S.regoleAperte = true; S.rifai();
      controlla(S, zona + ', regole aperte');
    }
  }
});

test('drop: il numero e i nomi di quelli trovati, mai il nome di quelli che mancano', () => {
  for (const lingua of lingue) for (const quanti of [() => 0, () => 1, n => n - 1, n => n]) {
    const S = pagina(lingua, 640, 360, { quanti, nomi: {} }), { corpo: f, partita: p } = S;
    for (const zona of regioni) {
      S.scegliZona(zona);
      if (R.conBravura(zona)) { assert.ok(f.scritte.some(q => q.t === `0/${R.riportabili.length}`), zona); continue; }   // lì si riportano persone
      if (R.conQuote(zona)) continue;              // la cima non lascia pezzi unici: solo un desiderio
      const suoi = R.uniciDi(zona), n = quanti(suoi.length);
      if (!suoi.length) { assert.ok(!f.scritte.some(q => /^\d+\/0$/.test(q.t)), zona); continue; }   // la cima non lascia pezzi
      assert.ok(f.scritte.some(q => q.t === `${n}/${suoi.length}`), `${zona}: manca ${n}/${suoi.length}`);
      suoi.forEach((id, i) => assert.equal(f.scritte.some(q => q.t === p.t('gear.' + id)), i < n, id));
    }
  }
});

test('regole: una riga corta per ogni zona, il testo intero solo toccando, e si richiude cambiando zona', () => {
  for (const lingua of lingue) {
    const S = pagina(lingua, 640, 360, { nomi: {} }), { corpo: f, partita: p } = S, { zona: t } = TESTI[lingua].grafica;
    for (const zona of [...regioni, 'ondate']) {
      S.scegliZona(zona);
      const breve = t.regole[zona] ?? TESTI[lingua].regioni[zona].testo, intero = p.t(zona === 'ondate' ? 'ondate.regola' : `regioni.${zona}.testo`), ultima = intero.split(' ').slice(-2).join(' ');
      assert.ok(breve.length <= 80, `${zona}: "${breve}" è lunga`);
      if (!t.regole[zona]) continue;
      assert.ok(!scritto(f).includes(ultima));
      tocca(f, t.regoleTitolo);
      assert.ok(scritto(f).includes(ultima), `${zona}: manca "${ultima}" in ${scritto(f)}`);
    }
    S.scegliZona('fucina');
    assert.ok(!S.regoleAperte);
  }
});

test('squadra: ha una pagina sua, da cui si torna alla stessa zona', () => {
  const S = pagina('it', 360, 640, { nomi: {} }), { corpo: f, partita: p } = S;
  S.scegliZona('fucina');
  tocca(f, 'Cambia');
  assert.equal(S.luogo, 'squadraTorre');
  const prima = R.squadra(p.progressi).length;
  f.tocchi.find(t => t.elenco?.[1] === 'chierica').azione();
  assert.equal(R.squadra(p.progressi).length, prima, 'toccarla serve a leggere');
  S.cornice.tocchi.at(-1).azione();           // "Lascia a casa Clara"
  assert.equal(R.squadra(p.progressi).length, prima - 1);
  S.indietro();
  assert.deepEqual([S.luogo, S.regioneScelta], ['torre', 'fucina']);
  assert.ok(scritto(f).includes(TESTI.it.villaggio.postoLibero));
});

test('run salvata: si vedono i suoi buff e la sua squadra senza cambiare niente, e resta scelta tornando indietro', () => {
  const S = pagina('it', 640, 360, { salvata: 'arena', nomi: {} }), { corpo: f, partita: p } = S, prima = JSON.stringify(p.progressi);
  assert.equal(S.regioneScelta, 'arena');
  tocca(f, 'Vedi la run salvata');
  for (const id of p.progressi.ripartenza.buff) assert.ok(scritto(f).includes(p.t(`buff.${id}.nome`)), id);
  controlla(S, 'run salvata');
  S.indietro();
  assert.ok(S.riparte());
  tocca(f, 'Piano 1');
  assert.ok(!S.riparte());
  tocca(f, 'Cambia'); S.indietro();
  assert.ok(!S.riparte());
  assert.equal(JSON.stringify(p.progressi), prima);
});

test('all\'inizio, con niente da scegliere, la squadra non si vede', () => {
  const S = pagina('it', 640, 360, { finite: 0 });
  assert.ok(!scritto(S.corpo).includes(TESTI.it.grafica.zona.squadra));
  assert.ok(scritto(S.corpo).includes('Ancora nessuno.'));
});
