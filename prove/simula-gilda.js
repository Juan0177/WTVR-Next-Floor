// Bilanciamento della seconda squadra: node prove/simula-gilda.js [run per caso, predefinito 400] [regioni separate da virgole, predefinite cripta,fucina] [squadra, predefinita chi c'è nella gilda]
// Confronta la squadra della gilda con John e Jane da soli, con lo stesso equipaggiamento e gli stessi livelli. Il gear della gilda non c'è ancora: ognuno usa i numeri di quello di chi gli somiglia (GEAR).
// Per ogni riga: guardiano e boss battuti (vinti / iniziati), e le reazioni: quante a scontro e che parte del danno fanno.
const { DATI, creaRegole } = require('./carica')();
const R = creaRegole(DATI), [quante = 400, regioni = 'cripta,fucina', squadra] = process.argv.slice(2), idRegioni = Object.keys(DATI.regioni);
const GEAR = { assalto: ['gemelle', 'cuoio'], tank: ['pugni', 'lastra'] }, r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

// Tutto quello che si compra prima di entrare in quella regione, e il livello massimo della regione prima
function progressi(regione, ids) {
  const p = R.nuoviProgressi(), prima = idRegioni.slice(0, idRegioni.indexOf(regione));
  for (const id of prima) p.completate[id] = 1;
  for (const id of Object.keys(p.gear)) p.gear[id] = R.livelloMassimo({ ...p, gear: { ...p.gear } }, id);
  for (const id of Object.keys(DATI.gear)) if (!DATI.gear[id].iniziale) p.gear[id] = 0;
  const livello = Math.max(1, ...prima.map(id => DATI.regioni[id].livelloMassimo || 1));
  for (const id of Object.keys(p.livelli)) p.livelli[id] = livello;
  for (const id of ids) { const [arma, armatura] = GEAR[DATI.gilda.personaggi[id].ruolo]; p.equip[id] = { arma, armatura }; }
  p.completate[regione] = 1;                  // la gilda gioca solo dove si è già finito
  return p;
}
function mossaACaso(s) {
  const { skill } = DATI.gilda.personaggi[s.attore] || DATI.personaggi[s.attore], id = scegli(skill.filter(k => !R.blocco(s, k)));
  return { skill: id, bersaglio: scegli(R.bersagliValidi(s, id)).id };
}
function gioca(regione, ids, caso) {
  const p = progressi(regione, ids), seme = Math.floor(r() * 1e9), s = ids.length ? R.iniziaGilda(p, seme, regione, ids) : R.iniziaRun(p, seme, false, regione);
  const piani = DATI.regioni[regione].piani, tot = { guardiano: [0, 0], boss: [0, 0], scontri: 0, reazioni: 0, danno: 0, daReazioni: 0 }, conta = ev => {
    for (const e of ev || []) {
      if (e.tipo === 'reazione') tot.reazioni++;
      if (e.tipo === 'danno' && !s.eroi.some(x => x.id === e.id)) { tot.danno += e.valore; if (e.reazione) tot.daReazioni += e.valore; }
    }
  };
  let piano = 0;
  while (R.inCorso(s)) {
    if (s.piano !== piano && ['avanza', 'azione'].includes(s.fase)) {
      piano = s.piano; tot.scontri++;
      if (piani[piano - 1].raro) tot.guardiano[1]++;
      if (piano === piani.length) tot.boss[1]++;
    }
    const u = ['avanza', 'azione'].includes(s.fase) && r() >= caso && R.ultiAutomatica(s);
    if (u) conta(R.lanciaUlti(s, u.ulti, u.bersaglio));
    else if (s.fase === 'avanza') conta(R.avanza(s));
    else if (s.fase === 'azione') { const m = r() < caso ? mossaACaso(s) : R.sceltaAutomatica(s); conta(R.esegui(s, m.skill, m.bersaglio)); }
    else if (s.fase === 'parata') conta(R.risolviParata(s, R.parataAutomatica(s).esito));
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else R.scegliBuff(s, scegli(s.offerta));
    if (s.fase === 'buff' && piani[s.piano - 1].raro) tot.guardiano[0] = 1;
    if (s.fase === 'vittoria') tot.boss[0] = 1;
  }
  return tot;
}
const parte = (a, b) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
const ids = squadra ? squadra.split(',') : Object.keys(DATI.gilda.personaggi);
for (const regione of regioni.split(',')) for (const [chi, eroi] of [['John e Jane', []], [ids.join('+'), ids]]) for (const [giocatore, caso] of [['medio', 0.5], ['auto', 0]]) {
  const t = { guardiano: [0, 0], boss: [0, 0], scontri: 0, reazioni: 0, danno: 0, daReazioni: 0 };
  for (let i = 0; i < Number(quante); i++) for (const [k, v] of Object.entries(gioca(regione, eroi, caso))) if (Array.isArray(v)) v.forEach((x, j) => { t[k][j] += x; }); else t[k] += v;
  console.log(`${regione.padEnd(13)}${chi.padEnd(16)}${giocatore.padEnd(7)}guardiano ${parte(...t.guardiano)}  boss ${parte(...t.boss)}  run ${parte(t.boss[0], quante)}` + (eroi.length ? `  reazioni a scontro ${(t.reazioni / t.scontri).toFixed(1)}  del danno ${parte(t.daReazioni, t.danno)}` : ''));
}
