// Chi è rimasto a terra, nelle pagine tra un piano e l'altro: si legge chi è, quando si rialza, e tutto sta nei riquadri. node --test prove/a-terra.js
const test = require('node:test'), assert = require('node:assert/strict'), { TESTI, R, schermata, dentro } = require('./schermata');
const FORMATI = [[640, 360], [360, 640]];
function pagina(luogo, lingua, largo, alto, altro, giu = true) {
  const S = schermata(lingua, largo, alto, S => S.luogo && S[S.luogo](S.corpo, S.partita)), p = S.partita, pr = p.progressi;
  for (const id of ['cripta', 'fucina', 'arena', 'castello']) pr.completate[id] = pr.vinti[id] = 1;
  pr.reclute = ['chierica', 'pietra', 'gladiatrice'];
  for (const id of pr.reclute) R.scegliRecluta(pr, id);
  const s = p.stato = R.nuovaRun(1, pr, false, altro.regione || 'castello');
  for (const e of s.eroi) Object.assign(e, { pvPrima: 1234, pv: 4321, pvMax: 9999 });
  if (giu) Object.assign(s.eroi[1], { pvPrima: 0, pv: 0 });
  Object.assign(s, { offerta: [], buff: ['tempra'], saliti: [], strade: [] }, altro);
  Object.assign(S, { vai(l) { this.luogo = l; this.rifai(); }, luogo });
  S.rifai();
  const f = S.corpo;
  for (const q of f.scritte) {
    assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${luogo} ${lingua} ${largo}: "${q.t}" esce`);
    assert.ok(!/undefined|NaN|\{\w+\}|ui\.|ondate\./.test(q.t), q.t);
    const carta = f.schede.find(r => dentro({ ...q, l: 1, a: 1 }, r));
    if (carta) assert.ok(dentro(q, carta), `${luogo} ${lingua} ${largo}: "${q.t}" esce dalla carta`);
  }
  return { p, t: f.scritte.map(q => q.t).join(' ').replace(/\s+/g, ' ') };
}
const CASI = { buff: { fase: 'buff', piano: 3, offerta: ['incendio', 'piuPunti', 'baseTotale'] }, bivio: { fase: 'bivio', piano: 1, ondata: 2, buff: [] }, riposo: { fase: 'riposo', piano: 9 } };
for (const lingua of Object.keys(TESTI)) test(`chi è a terra si legge in ogni pagina tra i piani (${lingua})`, () => {
  for (const [largo, alto] of FORMATI) for (const [luogo, altro] of Object.entries(CASI)) {
    const { p, t } = pagina(luogo, lingua, largo, alto, altro), giu = p.t('ui.giu', { chi: '' }).trim(), righe = { buff: ['ui.restaGiu'], bivio: ['ondate.aTerra'], riposo: ['ui.curaRialza', 'ui.potenziaRialza'] }[luogo];
    assert.ok(t.includes(luogo === 'buff' ? giu : p.t('ui.giu', { chi: p.nomeEroe(p.stato.eroi[1].id) })), `${luogo}: ${t}`);
    for (const k of righe) assert.ok(t.includes(p.t(k, { percento: Math.round(R.ritornoIn(p.stato) * 100) })), `${luogo} ${k}: ${t}`);
    assert.ok(!/\b0 → 0\b|\b0\/9/.test(t), t);
    const su = pagina(luogo, lingua, largo, alto, altro, false).t;
    for (const k of righe) assert.ok(!su.includes(p.t(k, { percento: Math.round(R.ritornoIn(p.stato) * 100) })), `${luogo}: nessuno è a terra`);
  }
});
