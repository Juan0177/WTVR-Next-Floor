// Bilanciamento: node prove/simula.js [run per caso, predefinito 2000]
//   PROPOSTE=1 node prove/simula.js   applica prima le modifiche in proposte.js, se c'è
// Ogni percentuale è: scontri vinti / scontri iniziati a quel piano.
const { DATI, creaRegole } = require('./carica')();
const ULTI = 'fuocoIncrociato', r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

// --- Giocatori: mossa e ulti (null = non lanciarla adesso) -------------
const caso = {
  mossa(R, s) {
    const skill = scegli(DATI.personaggi[s.attore].skill.filter(id => !R.blocco(s, id)));
    return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
  },
  ulti: (R, s) => (!R.bloccoUlti(s, ULTI) && r() < 0.5 ? scegli(R.bersagliValidi(s, ULTI)).id : null),
};
const auto = { mossa: (R, s) => R.sceltaAutomatica(s), ulti: (R, s) => R.ultiAutomatica(s)?.bersaglio };
// John solo Fendente, Jane solo Freccia gelida (Freccia se mancano i punti), sempre sul nemico con meno vita
const gelo = {
  mossa(R, s) {
    const bersaglio = R.vivi(s.nemici).reduce((a, b) => (b.pv < a.pv ? b : a)).id;
    return { skill: s.attore === 'lui' ? 'fendente' : R.blocco(s, 'frecciaGelida') ? 'freccia' : 'frecciaGelida', bersaglio };
  },
  ulti: () => null,
};
// Via di mezzo: a ogni scelta, metà delle volte gioca a caso e metà come l'auto
const medio = { mossa: (R, s) => (r() < 0.5 ? caso : auto).mossa(R, s), ulti: (R, s) => (r() < 0.5 ? caso : auto).ulti(R, s) };
const GIOCATORI = { caso, auto, gelo, medio };

// Gioca fino a sconfitta o vittoria. Buff a caso per tutti; al riposo ci si cura sotto il 60% di vita
function gioca(R, s, nome, conta = () => {}) {
  const g = GIOCATORI[nome];
  let iniziato = 0;
  for (let i = 0; i < 20000; i++) {
    if (s.fase === 'sconfitta') return s;
    if (s.fase === 'vittoria') { conta(s.piano, true); return s; }
    if (s.fase === 'buff') {
      if (iniziato === s.piano) conta(s.piano, true);
      R.scegliBuff(s, scegli(s.offerta));
      s.salvata = s.ripartenza;               // resta anche dopo il Re, che azzera la ripartenza
    } else if (s.fase === 'riposo') {
      const vita = s.eroi.reduce((t, e) => t + e.pv / e.pvMax, 0) / s.eroi.length, scelte = R.potenziabili(s);
      const aCaso = nome === 'caso' || (nome === 'medio' && r() < 0.5);
      if (!scelte.length || (aCaso ? r() < 0.5 : vita < 0.6)) R.riposa(s, 'cura');
      else R.riposa(s, 'potenzia', scegli(scelte));
    } else {
      if (iniziato !== s.piano) { iniziato = s.piano; conta(s.piano, false); }
      const b = g.ulti(R, s);
      if (b && R.lanciaUlti(s, ULTI, b)) continue;
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      const m = g.mossa(R, s);
      if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
    }
  }
  throw new Error('run infinita');
}

// Almeno n salite dal piano 1 e n ripartenze dal 6 (se il guardiano è quasi imbattibile, si ferma prima)
function misura(R, p, nome, n) {
  const piani = DATI.piani.map(() => ({ iniziati: 0, vinti: 0 })), seme = () => Math.floor(r() * 2 ** 31);
  const conta = (piano, vinto) => piani[piano - 1][vinto ? 'vinti' : 'iniziati']++;
  for (let salite = 0, ripartenze = 0; salite < n || (ripartenze < n && salite < n * 30); salite++) {
    const q = JSON.parse(JSON.stringify(p)), s = R.iniziaRun(q, seme());
    gioca(R, s, nome, conta);
    if (s.salvata) { q.ripartenza = s.salvata; ripartenze++; gioca(R, R.iniziaRun(q, seme(), true), nome, conta); }
  }
  return piani.map(x => (x.iniziati ? x.vinti / x.iniziati : NaN));
}

// --- Potenziamenti ------------------------------------------------------
const NORMALE = Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale);
const META = ['affondoLetale', 'guardiaDoppia', 'marchioDoppio', 'intesaEnergia'];
function progressi(R, livello, nodi, altro = () => {}) {
  const p = R.nuoviProgressi();
  for (const id of NORMALE) p.gear[id] = livello;
  p.nodi = [...nodi];
  altro(p);
  return p;
}
const indossa = (R, id) => p => { p.gear[id] = 1; R.equipaggia(p, id); };
const CASI = R => ({
  'niente': progressi(R, 0, []),
  'metà': progressi(R, 1, META),
  'tutto': progressi(R, 2, Object.keys(DATI.nodi)),
  'tutto + unici': progressi(R, 2, Object.keys(DATI.nodi), p => { indossa(R, 'zannaRe')(p); indossa(R, 'veloRe')(p); }),
  'solo cannone': progressi(R, 0, [], indossa(R, 'cannone')),
  'metà + cannone': progressi(R, 1, META, indossa(R, 'cannone')),
});

// Una carriera intera: compra appena può la cosa meno cara, riparte sempre dal 6 quando si può
function carriera(R, nome) {
  const p = R.nuoviProgressi(), tappe = {};
  for (let run = 1; run <= 80; run++) {
    const s = gioca(R, R.iniziaRun(p, Math.floor(r() * 2 ** 31), !!p.ripartenza), nome);
    R.incassa(p, s);
    if (s.fase === 'vittoria') tappe.re ??= run;
    if (p.vinti.guardiano) tappe.guardiano ??= run;
    for (let comprato = true; comprato;) {
      comprato = NORMALE.filter(id => R.prossimoLivello(p, id)).sort((a, b) => R.prossimoLivello(p, a).prezzo - R.prossimoLivello(p, b).prezzo).some(id => R.compra(p, id)) ||
        Object.keys(DATI.nodi).some(id => R.sblocca(p, id));
      if (comprato) tappe.primo ??= run;
    }
    if (NORMALE.every(id => !R.prossimoLivello(p, id))) tappe.gear ??= run;
    if (p.nodi.length === Object.keys(DATI.nodi).length) tappe.nodi ??= run;
    if (tappe.gear && tappe.nodi) { tappe.tutto = run; break; }
  }
  return tappe;
}

module.exports = { DATI, creaRegole, misura, progressi, carriera, CASI, GIOCATORI, NORMALE, META };
if (require.main === module) {
  const n = Number(process.argv[2]) || 2000, R = creaRegole(DATI);
  if (process.env.PROPOSTE) require('./proposte')(DATI);
  const pc = x => (Number.isNaN(x) ? '-' : Math.round(x * 100) + '%').padStart(5);
  console.log('caso'.padEnd(16) + 'giocatore ' + DATI.piani.map((_, i) => String(i + 1).padStart(5)).join(''));
  for (const [caso, p] of Object.entries(CASI(R)))
    for (const nome of Object.keys(GIOCATORI)) console.log(caso.padEnd(16) + nome.padEnd(10) + misura(R, p, nome, n).map(pc).join(''));
  for (const nome of ['medio', 'auto']) {
    const c = Array.from({ length: 500 }, () => carriera(R, nome));
    const q = (k, f) => c.map(t => t[k] ?? 99).sort((a, b) => a - b)[Math.floor(c.length * f)];
    console.log(`\n${nome}: run per arrivarci (un quarto entro, metà entro, tre quarti entro)`);
    for (const k of ['primo', 'guardiano', 're', 'gear', 'nodi', 'tutto']) console.log(k.padEnd(12), q(k, .25), q(k, .5), q(k, .75));
  }
}
