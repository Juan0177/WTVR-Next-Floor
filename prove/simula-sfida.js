// La sfida del passante, solo John e Jane: node prove/simula-sfida.js [run per caso, predefinito 400]
// "appena" è chi ha finito il Tribunale con tutto il gear e la tempra e metà dello skill tree, "tutto" chi ha anche il resto e la sovratempra. Per ogni riga: piani vinti / iniziati e sfide vinte
const { DATI, creaRegole } = require('./carica')({ animali: true }), R = creaRegole(DATI), quante = Number(process.argv[2] || 400), Q = DATI.gilda.quest;
const r = Math.random, scegli = l => l[Math.floor(r() * l.length)];
function progressi(tutto) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  for (const id of ['lui', 'lei']) { p.livelli[id] = 25; p.tempra[id] = DATI.forgia.livelli.length; for (const k of DATI.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(25); }
  for (const id of Object.keys(p.gear)) if (DATI.gear[id].iniziale) p.gear[id] = R.livelloMassimo(p, id);
  const nodi = Object.keys(DATI.nodi).filter(id => ['lui', 'lei', 'coppia'].includes(DATI.nodi[id].ramo));
  p.nodi = tutto ? nodi : nodi.filter((_, i) => i % 2);
  if (tutto) p.sovratempra = ['lui', 'lei'];
  return Object.assign(p, { gilda: [], quest: 2 });
}
const parte = ([a, b]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
for (const tutto of [false, true]) for (const [giocatore, caso] of [['medio', 0.5], ['auto', 0]]) {
  const piani = Q.piani.map(() => [0, 0]); let vinte = 0, round = 0;
  for (let i = 0; i < quante; i++) {
    const s = R.iniziaSfida(progressi(tutto), Math.floor(r() * 1e9)); let piano = 0;
    while (R.inCorso(s)) {
      if (s.piano !== piano) { if (piano) piani[piano - 1][0]++; piano = s.piano; piani[piano - 1][1]++; }
      const u = ['avanza', 'azione'].includes(s.fase) && r() >= caso && R.ultiAutomatica(s);
      if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
      else if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'buff') R.scegliBuff(s, scegli(s.offerta));
      else if (s.fase === 'parata') R.risolviParata(s, scegli(['perfetta', 'blocco', 'fallita']));
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else if (r() < caso) { const skill = scegli(DATI.personaggi[s.attore].skill.filter(k => !R.blocco(s, k))); R.esegui(s, skill, scegli(R.bersagliValidi(s, skill)).id); }
      else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    }
    if (s.fase === 'uscita') { vinte++; piani[piano - 1][0]++; }
    round += R.roundTotali(s);
  }
  console.log(`${tutto ? 'tutto ' : 'appena'} ${giocatore.padEnd(6)} piani ${piani.map(parte).join(' ')}  sfide ${parte([vinte, quante])}  round ${(round / quante).toFixed(1)}`);
}
