// Modifiche ai nemici proposte a Juan e NON applicate al gioco. Si provano con: PROPOSTE=1 node prove/simula.js
const PROPOSTE = [
  { piano: 5, vita: 0.95, danno: 1 },
  { piano: 6, vita: 1.3, danno: 1.3 },
  { piano: 10, vita: 1.05, danno: 1.05 },
];
module.exports = D => {
  for (const { piano, vita, danno } of PROPOSTE)
    for (const g of D.piani[piano - 1].gruppi) { g.vita *= vita; g.danno *= danno; }
};
