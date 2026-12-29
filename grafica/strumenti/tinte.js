// Le tinte cupe del gioco. I disegni si fanno con i colori di partenza; al momento di salvarli sfondi, mappe e titolo perdono un po' di colore e di luce.
// Ogni colore pieno diventa un altro colore pieno, quindi non nascono sfumature. I personaggi restano com'erano, così si leggono anche al buio.
// sat: quanto colore resta. luce: quanta luce resta. tinta: per cosa si moltiplicano rosso, verde e blu. rosso: quanto colore resta ai rossi, che si spengono meno
const TINTE = {
  sfondo: { sat: 0.65, luce: 0.9, tinta: [0.96, 0.96, 1.06], rosso: 0.9 },
  mappa:  { sat: 0.6, luce: 0.86, tinta: [0.95, 0.95, 1.05], rosso: 0.75 },
  titolo: { sat: 0.6, luce: 0.75, tinta: [0.95, 0.94, 1.05], rosso: 0.8 },
};
// Quale tinta prende un disegno, dal suo nome. Luna, finestre e case accese del titolo restano le uniche luci; monti lontani, veli e pipistrelli sono bianchi, e il colore lo dà il cielo
function tintaDi(nome) {
  if (/^sfondo-/.test(nome)) return TINTE.sfondo;
  if (/^(mappa|sede|cantiere|albero|tomba|fontana|fossa)-/.test(nome)) return TINTE.mappa;
  return /^titolo-/.test(nome) && !/^titolo-(luna|finestra|turista|monti-lontani|velo|pipistrello|.*accesa)/.test(nome) ? TINTE.titolo : null;
}
function spegni(colore, { sat, luce, tinta, rosso }) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(colore.slice(i, i + 2), 16)), grigio = r * 0.3 + g * 0.59 + b * 0.11;
  const quanto = r > 90 && r > g * 1.7 && r > b * 1.4 ? rosso : sat;
  return '#' + [r, g, b].map((c, i) => Math.max(0, Math.min(255, Math.round((grigio + (c - grigio) * quanto) * luce * tinta[i]))).toString(16).padStart(2, '0')).join('');
}
// La tela con i colori spenti, pronta da salvare. Quella di partenza non cambia
function incupisci(nome, tela) {
  const come = tintaDi(nome), visti = new Map();
  if (!come) return tela;
  const nuova = Object.assign(Object.create(Object.getPrototypeOf(tela)), tela);
  nuova.px = tela.px.map(c => { if (!c) return c; if (!visti.has(c)) visti.set(c, spegni(c, come)); return visti.get(c); });
  return nuova;
}

module.exports = { incupisci, tintaDi, spegni };
