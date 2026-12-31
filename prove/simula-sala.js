// Che cosa ha già preso nella sala d'armi una squadra delle simulazioni. Si chiama dopo aver messo le zone finite in p.completate, e legge tutto dai DATI: niente elenchi da tenere aggiornati.
// quanto: 'tutto' sono le ulti condivise di tutte le zone finite e, se quella sezione è aperta, i loro nodi; 'metà' solo le ulti delle zone finite prima dell'ultima, senza nodi.
// Quelle della gilda ci sono solo se c'è la gilda; quelle senza una zona loro contano come della zona che la apre. Mette in "ultiComprate" e in "nodi", e toglie quello che c'era prima della stessa sezione.
// SALA=ulti: si comprano le ulti e i nodi che valgono per tutte, ma non quelli di una ulti sola. Il confronto con una prova normale dice quanto valgono i nodi.
const conNodi = process.env.SALA !== 'ulti';
module.exports.compraSala = (R, p, quanto = 'tutto') => {
  const D = R.dati, zone = Object.keys(D.regioni), ultima = zone.findLast(id => p.completate[id] > 0), dellaSala = id => D.nodi[id].ramo in D.bottega.rami;
  const zonaDi = id => D.ulti[id].dopo ?? (D.ulti[id].di in D.gilda.personaggi ? D.gilda.dopo : undefined), ricco = { ...p, oro: Infinity, ultiComprate: [] };
  p.ultiComprate = R.ultiInVendita.filter(id => (p.gilda || !(D.ulti[id].di in D.gilda.personaggi)) && [null, 'persone'].includes(R.bloccoAcquisto(ricco, id)) && (quanto === 'tutto' || zonaDi(id) !== ultima));
  p.nodi = p.nodi.filter(id => !dellaSala(id));
  if (quanto === 'tutto' && R.sezioneAperta(p, 'albero')) p.nodi.push(...Object.keys(D.nodi).filter(id => dellaSala(id) && R.nodoAperto(p, id) && (!D.nodi[id].su || conNodi && p.ultiComprate.includes(D.nodi[id].su))));
  return p;
};
