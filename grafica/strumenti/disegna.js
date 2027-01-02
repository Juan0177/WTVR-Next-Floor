// Disegna i segnaposto in grafica/segnaposto/. Uso: node grafica/strumenti/disegna.js
// Serve solo a chi vuole cambiare i segnaposto: per usare sprite veri basta grafica/aspetto.js.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js'), { incupisci } = require('./tinte.js'), ASPETTO = require('../aspetto.js'), VESTITI = require('./vestiti.js');
const cartella = path.join(__dirname, '../segnaposto');
const salva = (nome, tela) => fs.writeFileSync(path.join(cartella, nome + '.png'), incupisci(nome, tela).png());
for (const c of ['gear', 'gear-passi']) fs.mkdirSync(path.join(cartella, c), { recursive: true });
const LATO = 48, TERRA = 45, NERO = '#14111c';

// Lo stesso manichino più grande: si ingrandiscono le misure, non i pixel, così contorni e dettagli restano fini
class Scala {
  constructor(t, k, dx = 0, dy = 0) { this.t = t; this.k = k; this.dx = dx; this.dy = dy; }
  punto(x, y, c) { this.rett(x, y, 1, 1, c); }
  rett(x, y, l, a, c) {
    const { k, dx, dy } = this, X = Math.round(x * k) + dx, Y = Math.round(y * k) + dy;
    this.t.rett(X, Y, Math.max(1, Math.round((x + l) * k) + dx - X), Math.max(1, Math.round((y + a) * k) + dy - Y), c);
  }
  ellisse(x, y, rx, ry, c) { const { k, dx, dy } = this; this.t.ellisse(x * k + dx, y * k + dy, rx * k, ry * k, c); }
  linea(x0, y0, x1, y1, c, s = 1) { const { k, dx, dy } = this; this.t.linea(x0 * k + dx, y0 * k + dy, x1 * k + dx, y1 * k + dy, c, Math.max(1, Math.round(s * k))); }
  poligono(punti, c) { this.t.poligono(punti.map(([x, y]) => [x * this.k + this.dx, y * this.k + this.dy]), c); }
  pezzo(contorno, disegna) { this.t.pezzo(contorno, q => disegna(new Scala(q, this.k, this.dx, this.dy))); }
  ruotata(gradi, cx, cy, dx, dy) { const { k } = this; return new Scala(this.t.ruotata(gradi, cx * k + this.dx, cy * k + this.dy, dx * k, dy * k), k, this.dx, this.dy); }
}
const latoDi = nome => STILI[nome].lato || LATO;
const foglioVuoto = nome => { const t = new Tela(latoDi(nome), latoDi(nome)), { k, dx, dy } = STILI[nome]; return k ? new Scala(t, k, dx, dy) : t; };

/* ---------------------------------------------------------------------
   Personaggi: un manichino con le stesse articolazioni, vestito in modi diversi.
   Ogni posa sposta solo ciò che cambia rispetto a quella ferma.
   --------------------------------------------------------------------- */
const RIPOSO = { x: 0, giu: 0, busto: 0, testa: [0, 0], mano: [31, 31], dietro: [15, 31], piedi: [18, 26], arma: 60, arma2: 130, corda: 0, freccia: false, scia: 0 };

const STILI = {
  john: {
    pelle: '#e2aa7c', pelleOmbra: '#b5764f', capelli: '#5b3423', capelliLuce: '#85502f', veste: '#b9482f', vesteOmbra: '#7e2c27', vesteLuce: '#dd7048',
    gambe: '#3b3a50', stivali: '#5a3a2a', bracci: '#8d93a6', cinta: '#e0b050', arma: 'spada', lama: '#dfe5ee', lamaOmbra: '#8d93a6',
  },
  jane: {
    pelle: '#edbb92', pelleOmbra: '#c08560', capelli: '#8e3b2c', capelliLuce: '#c05c39', veste: '#b77d1e', vesteOmbra: '#73480f', vesteLuce: '#e2ae45',
    gambe: '#4a3c55', stivali: '#6a432b', bracci: '#6a432b', cinta: '#f0dcae', arma: 'arco', legno: '#a4683a', lunghi: true, snella: true,
  },
  scheletro: {
    ossa: true, pelle: '#ddd9c3', pelleOmbra: '#97937f', veste: '#5d4a44', vesteOmbra: '#3f3233', vesteLuce: '#7d6657', occhi: '#ff6a3c',
    arma: 'spada', lama: '#b08a68', lamaOmbra: '#76523e', scudo: true,
  },
  arciere: {
    ossa: true, pelle: '#d3d6bd', pelleOmbra: '#8b9079', veste: '#4f7a5b', vesteOmbra: '#30503f', vesteLuce: '#79a575', occhi: '#b8f06a',
    arma: 'arco', legno: '#7b6a58', cappuccio: true, snella: true,
  },
  chierica: {
    pelle: '#f0c49c', pelleOmbra: '#c48e66', capelli: '#d9a94e', capelliLuce: '#f3d486', veste: '#3f8a80', vesteOmbra: '#27574f', vesteLuce: '#79c4b2',
    gambe: '#33474a', stivali: '#5d4836', bracci: '#e9e4d2', cinta: '#f4ecd2', arma: 'bastone', legno: '#b98a4e', globo: '#fff2b0', globoLuce: '#ffffff',
    lunghi: true, snella: true, tunica: true, fascia: '#f4ecd2',
  },
  // Una statua che si è alzata: testa squadrata con il muschio sopra, crepe e pugni larghi. Una corda le fa da cintura
  pietra: {
    k: 1.2, lato: 70, dx: 6, largo: 7, braccia: 7, pelle: '#a7acb8', pelleOmbra: '#6b7080', veste: '#868c9b', vesteOmbra: '#575c6c', vesteLuce: '#b9beca',
    gambe: '#6f7585', stivali: '#8a90a0', bracci: '#969cab', cinta: '#c9a56a', occhi: '#ffd27a', muschio: '#6f8f4a', muschioLuce: '#9dbd62', faccia: 'pietra', arma: 'pugni',
  },
  bruto: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#9aa57e', pelleOmbra: '#68734f', veste: '#7a4a70', vesteOmbra: '#4f2e4c', vesteLuce: '#a06a94',
    gambe: '#4b3a45', stivali: '#3a2c30', bracci: '#8a9570', cinta: '#c79a5a', occhi: '#ffb347', faccia: 'bruta', arma: 'mazza', legno: '#7a5236', ferro: '#8a8d9e', ferroLuce: '#c3c7d6',
  },
  spettro: {
    pelle: '#8fe0dc', pelleOmbra: '#3f9a9c', veste: '#2f7f86', vesteOmbra: '#1d5560', vesteLuce: '#6ec6c4', bracci: '#5cb4b4', occhi: '#f2ffe8',
    faccia: 'vuota', snella: true, fantasma: true, arma: 'artigli',
  },
  negromante: {
    pelle: '#d8d2c0', pelleOmbra: '#99927f', veste: '#6b4fa3', vesteOmbra: '#432f6c', vesteLuce: '#9a7fd0', bracci: '#543c86', cinta: '#c9a24e', occhi: '#8cf07a',
    faccia: 'vuota', tunica: true, arma: 'bastone', legno: '#5d4a44', globo: '#8cf07a', globoLuce: '#e4ffd4',
  },
  guardiano: {
    k: 1.75, lato: 98, dx: 7, largo: 7, braccia: 6, pelle: '#7f94bd', pelleOmbra: '#4d608a', veste: '#3f629c', vesteOmbra: '#28406c', vesteLuce: '#7fa0d4',
    gambe: '#34486f', stivali: '#5c7099', bracci: '#6c82ae', cinta: '#d6a94c', occhi: '#8ff0ff', faccia: 'elmo', arma: 'mazza', legno: '#5a4636', ferro: '#6f7690', ferroLuce: '#b6bfd8', scudoAlto: true,
  },
  re: {
    k: 1.85, lato: 104, dx: 8, largo: 6, pelle: '#e3dcc2', pelleOmbra: '#9d957c', veste: '#8c2f4b', vesteOmbra: '#571b33', vesteLuce: '#c25670',
    gambe: '#3a2436', stivali: '#6e5a3a', bracci: '#c79a3e', cinta: '#f0c454', occhi: '#ff5a3c', teschio: true, corona: '#f4c64a', manto: '#6a1f3a', mantoOmbra: '#431229',
    arma: 'spada', lama: '#e6dcc6', lamaOmbra: '#a07c6a',
  },
};

// La Fucina: automi di ferro con il fuoco nella pancia. macchina: testa a scatola e grata accesa sul petto
Object.assign(STILI, {
  automa: {
    pelle: '#b98a52', pelleOmbra: '#7a5636', veste: '#8a6f5c', vesteOmbra: '#57443c', vesteLuce: '#b99b80', gambe: '#4a4550', stivali: '#6e6672', bracci: '#7d7580',
    cinta: '#d19a48', occhi: '#ffb347', brace: '#ff8a3c', faccia: 'macchina', arma: 'artigli', camino: true,
  },
  martello: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#a4a9bd', pelleOmbra: '#676c84', veste: '#646b8c', vesteOmbra: '#3f4460', vesteLuce: '#949cc0', gambe: '#3b3d50', stivali: '#555a72',
    bracci: '#7f86a4', cinta: '#d19a48', occhi: '#ff6a3c', brace: '#ff8a3c', faccia: 'macchina', arma: 'mazza', legno: '#6b4a34', ferro: '#8a5a44', ferroLuce: '#ff9a4a',
  },
  capomastro: {
    k: 1.75, lato: 98, dx: 7, largo: 8, braccia: 7, pelle: '#c98a5c', pelleOmbra: '#8a5638', veste: '#96631f', vesteOmbra: '#5e3b14', vesteLuce: '#cf9440', gambe: '#3c3440', stivali: '#4d3a30',
    bracci: '#a5714a', cinta: '#5a5f78', occhi: '#ffcf5a', brace: '#ff8a3c', faccia: 'saldatore', arma: 'mazza', legno: '#5a4030', ferro: '#7b8198', ferroLuce: '#ffb050',
  },
  colosso: {
    k: 1.85, lato: 104, dx: 8, largo: 8, braccia: 8, pelle: '#8d7a7c', pelleOmbra: '#5c4b52', veste: '#7f3d38', vesteOmbra: '#4f2429', vesteLuce: '#b8655a', gambe: '#3d3038', stivali: '#66505a',
    bracci: '#7d6a70', cinta: '#d19a48', occhi: '#ffe08a', brace: '#ffb347', faccia: 'macchina', arma: 'mazza', legno: '#4a3a3a', ferro: '#6a6478', ferroLuce: '#ff8a3c', camino: true, corna: true,
  },
});

// L'Arena: gente in carne e ossa, vestita per farsi guardare. galea: elmo con la grata sul viso e una cresta sopra
Object.assign(STILI, {
  gladiatore: {
    pelle: '#d39a6a', pelleOmbra: '#9c6643', veste: '#c98d5e', vesteOmbra: '#8f5a3a', vesteLuce: '#e3b07c', gambe: '#a83a34', stivali: '#7a5236', bracci: '#8f939f', cinta: '#e0b050',
    faccia: 'galea', elmo: '#b9853a', elmoOmbra: '#7c5423', elmoLuce: '#e8bd62', cresta: '#c43a34', crestaLuce: '#ee6a54', occhi: '#fff0a8',
    arma: 'spada', lama: '#dfe5ee', lamaOmbra: '#8d93a6', scudo: true, tondo: ['#a83a34', '#d8675a', '#e8bd62'], gonna: '#7a4a32',
  },
  reziario: {
    pelle: '#b87a52', pelleOmbra: '#7f4f35', capelli: '#2c2230', capelliLuce: '#54435a', veste: '#b0744e', vesteOmbra: '#774a33', vesteLuce: '#d2976a', gambe: '#3a7a88', stivali: '#7f4f35', bracci: '#c9a24e',
    cinta: '#e0d2a4', fascia: '#3a9aa8', arma: 'tridente', legno: '#8a6240', ferro: '#c3c9d8', ferroLuce: '#ffffff', rete: '#e6dcc0', reteOmbra: '#a89a78', gonna: '#3a7a88',
  },
  araldo: {
    pelle: '#eec39a', pelleOmbra: '#c08a62', capelli: '#7a4a2a', capelliLuce: '#a86c3e', veste: '#7a4fa8', vesteOmbra: '#523378', vesteLuce: '#a57ad0', gambe: '#4a3c55', stivali: '#5a3a4a', bracci: '#e8bd62',
    cinta: '#e8bd62', snella: true, tunica: true, cappello: '#c43a5a', cappelloOmbra: '#8a2542', piuma: '#fff0c8', arma: 'tromba', legno: '#e8bd62', ferro: '#e8bd62', ferroLuce: '#fff0b0',
  },
  mirmillone: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#c98d60', pelleOmbra: '#8f5c3e', veste: '#5a7492', vesteOmbra: '#3a4c66', vesteLuce: '#8aa6c4', gambe: '#3a4660', stivali: '#6e7f9c', bracci: '#7d92b2', cinta: '#d6a94c',
    faccia: 'galea', elmo: '#7d92b2', elmoOmbra: '#4f607e', elmoLuce: '#b8cae2', cresta: '#3a5a8a', crestaLuce: '#6a92c8', occhi: '#8ff0ff',
    arma: 'spada', lama: '#dfe5ee', lamaOmbra: '#8d93a6', scudoAlto: true, targa: ['#4a6a9c', '#2f4670', '#d6a94c'],
  },
  beniamino: {
    k: 1.75, lato: 98, dx: 7, largo: 8, braccia: 7, pelle: '#e0a878', pelleOmbra: '#a8714a', capelli: '#e0a83c', capelliLuce: '#ffd97a', veste: '#d99e6e', vesteOmbra: '#a06a46', vesteLuce: '#f2c08e', gambe: '#8a4a34', stivali: '#b8862a',
    bracci: '#e8bd62', cinta: '#ffe08a', lunghi: true, alloro: '#6fae4a', alloroLuce: '#a8dc72', manto: '#c43a4a', mantoOmbra: '#862536', bordoManto: '#ffe08a', gonna: '#b8862a', arma: 'mazza', legno: '#6e4630', ferro: '#e0a83c', ferroLuce: '#fff0b0',
  },
  campionessa: {
    k: 1.85, lato: 104, dx: 8, largo: 6, braccia: 5, pelle: '#c98a62', pelleOmbra: '#8f5a40', capelli: '#2e2030', capelliLuce: '#5c3f58', veste: '#d8a040', vesteOmbra: '#94651f', vesteLuce: '#ffdc84', gambe: '#7a2436', stivali: '#c08a34',
    bracci: '#e8bd62', cinta: '#a8323a', lunghi: true, alloro: '#ffd45a', alloroLuce: '#fff6c0', manto: '#a8323a', mantoOmbra: '#6a1c2a', bordoManto: '#ffe08a', gonna: '#a8323a', stella: '#fff6c0', arma: 'spada', lama: '#fff4d0', lamaOmbra: '#c79a4e',
  },
});

// Il Castello: corti di vetro, e la gente che lo soffia. vetro: riflessi e piombo sul corpo, i colori dei tasselli; cade in frantumi
Object.assign(STILI, {
  paggio: {
    pelle: '#bfe6f0', pelleOmbra: '#74a8c8', veste: '#5f9cc4', vesteOmbra: '#3c6a94', vesteLuce: '#a8dcec', gambe: '#e0b45a', stivali: '#3c6a94', bracci: '#d8705a', cinta: '#f4d27a',
    snella: true, faccia: 'vetro', chioma: '#e0b45a', chiomaLuce: '#fbe6a4', cappello: '#d8705a', cappelloOmbra: '#9c4038', piuma: '#f4fbff', occhi: '#24406a',
    vetro: ['#d8705a', '#f4d27a'], arma: 'spada', lama: '#f0fcff', lamaOmbra: '#8cc4dc',
  },
  lanciere: {
    pelle: '#a8c4e8', pelleOmbra: '#6484b4', veste: '#5876b4', vesteOmbra: '#384e84', vesteLuce: '#9cbce8', gambe: '#6e8cc4', stivali: '#384e84', bracci: '#86a4d8', cinta: '#f4d27a',
    faccia: 'galea', elmo: '#8cb0e0', elmoOmbra: '#5876b4', elmoLuce: '#dcf0ff', cresta: '#6cb88c', crestaLuce: '#b8ecc0', occhi: '#ffffff',
    vetro: ['#6cb88c', '#f4d27a'], arma: 'lancia', legno: '#c8a050', ferro: '#a8dcec', ferroLuce: '#ffffff', scudo: true, tondo: ['#384e84', '#6cb88c', '#f4d27a'],
  },
  specchiera: {
    pelle: '#e4d4f0', pelleOmbra: '#a890c4', veste: '#8f74b8', vesteOmbra: '#5f4a88', vesteLuce: '#c8b0e4', bracci: '#f0e8f8', cinta: '#f0e8f8', snella: true, tunica: true,
    faccia: 'vetro', chioma: '#5f4a88', chiomaLuce: '#a890d0', cuffia: '#f4f0fa', occhi: '#3c2c60', vetro: ['#e89cb0', '#f0e8f8'], arma: 'specchio', legno: '#d8a84a', globo: '#d4f0f8', globoLuce: '#ffffff',
  },
  vetraia: {
    pelle: '#e0a47a', pelleOmbra: '#ac7450', capelli: '#7a3c28', capelliLuce: '#b0623c', veste: '#c8b494', vesteOmbra: '#8c7658', vesteLuce: '#e8dcc0', gambe: '#5a4a58', stivali: '#6a4630', bracci: '#8a5a3c',
    cinta: '#8a5a3c', lunghi: true, snella: true, fascia: '#c85a3c', grembiule: ['#8a5a3c', '#b47c54'], arma: 'soffio', legno: '#9aa0b4', ferro: '#ff9a4a', ferroLuce: '#fff0b0',
  },
  armatura: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#8ca4bc', pelleOmbra: '#56687e', veste: '#6c849c', vesteOmbra: '#44566a', vesteLuce: '#b4ccdc', gambe: '#566a80', stivali: '#6c849c', bracci: '#8ca4bc',
    cinta: '#e0b45a', faccia: 'celata', cresta: '#c85a5a', crestaLuce: '#f09484', vetro: ['#c85a5a', '#e0b45a', '#6cb88c'], arma: 'mazza', legno: '#8c7658', ferro: '#8cc8dc', ferroLuce: '#f0fcff',
  },
  mastro: {
    k: 1.75, lato: 98, dx: 7, largo: 8, braccia: 7, pelle: '#dc9c74', pelleOmbra: '#a4684a', veste: '#a8bcc8', vesteOmbra: '#6c8094', vesteLuce: '#dcebf0', gambe: '#4c4454', stivali: '#5c3c2c', bracci: '#dc9c74',
    cinta: '#5c3c2c', faccia: 'mastro', baffi: '#f0ece0', baffiOmbra: '#b8b0a4', occhi: '#a8ecf4', grembiule: ['#7c4c34', '#a86c48'], arma: 'canna', legno: '#8c94a8', ferro: '#f08038', ferroLuce: '#fff0b0',
  },
  regina: {
    k: 1.85, lato: 104, dx: 8, largo: 5, braccia: 4, pelle: '#e8f8fc', pelleOmbra: '#9cc8dc', veste: '#7cb8d8', vesteOmbra: '#4c80a8', vesteLuce: '#d4f0f8', bracci: '#e8f8fc', cinta: '#f4d27a', tunica: true,
    faccia: 'vetro', chioma: '#b8d8f0', chiomaLuce: '#ffffff', lunga: true, guglie: '#dcf6fc', guglieOmbra: '#7cb8d8', gemma: '#e0607c', occhi: '#2c4c7c', manto: '#c8708c', mantoOmbra: '#8c4464', bordoManto: '#fbf4e0',
    vetro: ['#e0607c', '#f4d27a', '#6cb88c', '#a890d0'], arma: 'spada', lama: '#ffffff', lamaOmbra: '#8cc8e0',
  },
});

// Chi si unisce dopo l'Arena. gemella: una seconda lama nella mano dietro
Object.assign(STILI, {
  gladiatrice: {
    k: 1, lato: 64, dx: 8, pelle: '#c98a5e', pelleOmbra: '#93593c', capelli: '#2a2444', capelliLuce: '#5a4c86', veste: '#7a4f9a', vesteOmbra: '#4f3068', vesteLuce: '#a67cc6', gambe: '#93593c', stivali: '#8a5a34', bracci: '#d6a94c', cinta: '#e8bd62',
    lunghi: true, snella: true, fascia: '#d8463c', gonna: '#5a3a2e', arma: 'gemelle', lama: '#eef3fa', lamaOmbra: '#8d93a6', gemella: true,
  },
});

// Chi si unisce dopo la Fucina. barba, occhialoni: sul viso; fuliggine: una macchia sulla guancia
Object.assign(STILI, {
  fuochista: {
    k: 1, lato: 64, dx: 8, largo: 6, braccia: 5, pelle: '#d39a72', pelleOmbra: '#96613f', capelli: '#8c3a22', capelliLuce: '#c8623a', veste: '#b5651d', vesteOmbra: '#74400f', vesteLuce: '#e0944a', gambe: '#41394a', stivali: '#2f2830', bracci: '#d39a72',
    cinta: '#3a2c2a', barba: '#a8482a', barbaLuce: '#e07c48', occhialoni: ['#3a2c2a', '#c8a050', '#ffd27a'], fuliggine: '#6e4a3c', grembiule: ['#5a4238', '#8a6a54'], arma: 'pala', legno: '#8a5a38', ferro: '#7d8198', ferroLuce: '#c3c7d6',
  },
});

// L'Osservatorio: chi ci lavora veste di blu notte e d'oro. punta: cappello da astronomo; cilindro: quello dell'Orologiaio; orologio: sul petto; stelle: ricamate su manto e tunica
Object.assign(STILI, {
  apprendista: {
    pelle: '#e8b48c', pelleOmbra: '#b07a58', capelli: '#8a4a2c', capelliLuce: '#c07a48', veste: '#4a5cb0', vesteOmbra: '#2f3a7c', vesteLuce: '#8090dc', gambe: '#e8dcc0', stivali: '#7a4a34', bracci: '#f0e4c8', cinta: '#f0c45a',
    snella: true, punta: ['#3a4690', '#262f68', '#ffe08a'], arma: 'spada', lama: '#f4d88a', lamaOmbra: '#b88a34',
  },
  guardastelle: {
    pelle: '#d8a078', pelleOmbra: '#9c6a4a', capelli: '#ece4d4', capelliLuce: '#ffffff', veste: '#6a4a9c', vesteOmbra: '#45306c', vesteLuce: '#a084d0', bracci: '#f0d8a0', cinta: '#f0c45a', snella: true, tunica: true, lunghi: true,
    stelle: '#ffe08a', punta: ['#53397e', '#382658', '#ffe08a'], arma: 'cannocchiale', legno: '#3a4690', ferro: '#f0c45a', ferroLuce: '#fff6d0',
  },
  lustralenti: {
    pelle: '#f0c49c', pelleOmbra: '#bc8862', capelli: '#3c2c34', capelliLuce: '#6c5460', veste: '#3f8f8a', vesteOmbra: '#28605e', vesteLuce: '#80c8c0', gambe: '#4a4458', stivali: '#5a3e30', bracci: '#f0c49c', cinta: '#c89a4a',
    lunghi: true, snella: true, occhialoni: ['#4a3630', '#f0c45a', '#bfeaf6'], grembiule: ['#c8a070', '#ecd0a0'], arma: 'specchio', legno: '#e0b04c', globo: '#bfeaf6', globoLuce: '#ffffff',
  },
  orologiaio: {
    k: 1.75, lato: 98, dx: 7, largo: 7, braccia: 6, pelle: '#e0ac84', pelleOmbra: '#a87654', veste: '#7a4432', vesteOmbra: '#4e2a22', vesteLuce: '#b06c4c', gambe: '#3c3448', stivali: '#2e2430', bracci: '#f0e4cc', cinta: '#f0c45a',
    faccia: 'mastro', cilindro: ['#33304e', '#1f1d34', '#f0c45a'], baffi: '#e8e4e0', baffiOmbra: '#b0a8a8', occhi: '#fff0b0', orologio: ['#e0a83c', '#fff6dc', '#4e2a22'], manto: '#33407c', mantoOmbra: '#212a58', bordoManto: '#f0c45a',
    arma: 'pendolo', legno: '#c08a34', ferro: '#f0c45a', ferroLuce: '#fff6d0',
  },
  astronoma: {
    k: 1.85, lato: 104, dx: 8, largo: 5, braccia: 4, pelle: '#c88c68', pelleOmbra: '#8c5a42', capelli: '#dcdcec', capelliLuce: '#ffffff', veste: '#3a4394', vesteOmbra: '#252b66', vesteLuce: '#7c88dc', bracci: '#f0c45a', cinta: '#f0c45a', tunica: true,
    lunghi: true, falce: '#ffe08a', falceOmbra: '#c8923c', stelle: '#fff0b0', manto: '#5a3a84', mantoOmbra: '#3a2458', bordoManto: '#f0c45a', arma: 'cannocchiale', legno: '#c08a34', ferro: '#f0c45a', ferroLuce: '#fff6d0',
  },
});

// Il Teatro: velluto rosso, oro e facce bianche. viso: la maschera sulla faccia [colore, ombra, bocca, allegra]; tuba: cilindro su una testa vera; coppola: il berretto; bretelle: sul busto;
// cartello: chi non ha una parte porta scritto quale sarebbe; guancia: cipria sulle guance; maglia: la maschera da scherma; conchiglia: la buca del suggeritore, portata sulla schiena; alamari: bottoni sul petto
Object.assign(STILI, {
  comparsa: {
    pelle: '#e4b48e', pelleOmbra: '#a87a58', capelli: '#6a4a34', capelliLuce: '#946a4c', veste: '#c08a4a', vesteOmbra: '#7e5428', vesteLuce: '#e4b878', gambe: '#6e7a9c', stivali: '#5c4434', bracci: '#e8dcc0', cinta: '#7e5428',
    viso: ['#f6ecdc', '#cbb8a0', '#5a3a34', true], cartello: ['#fbf4e0', '#5a4030'], arma: 'spada', lama: '#c89a64', lamaOmbra: '#8a5e34', guardia: '#e8dcc0',
  },
  maschera: {
    pelle: '#d8a680', pelleOmbra: '#9c6e50', capelli: '#2a1e28', capelliLuce: '#54404e', veste: '#8e2c40', vesteOmbra: '#5c1a2c', vesteLuce: '#c05468', gambe: '#2e2434', stivali: '#1f1824', bracci: '#8e2c40', cinta: '#e8b64c',
    viso: ['#ffffff', '#c4bcd0', '#8e2c40', false], coppola: ['#8e2c40', '#5c1a2c', '#e8b64c'], alamari: '#e8b64c', arma: 'bastone', legno: '#4a3a44', anello: '#e8b64c', globo: '#ffe08a', globoLuce: '#ffffff', inclina: 62,
  },
  truccatrice: {
    pelle: '#f0c8a8', pelleOmbra: '#bc8c70', capelli: '#c8506a', capelliLuce: '#f08c9c', veste: '#4a8a86', vesteOmbra: '#2e5c5c', vesteLuce: '#84c0b8', bracci: '#f0c8a8', cinta: '#f4e4d0', tunica: true, lunghi: true, snella: true, guancia: '#f07a8c',
    grembiule: ['#f4e4d0', '#ffffff'], fascia: '#f4e4d0', inclina: 64, arma: 'piumino', legno: '#e8b64c', globo: '#f8d4d8', globoLuce: '#ffffff',
  },
  macchinista: {
    largo: 6, braccia: 5, pelle: '#c8906a', pelleOmbra: '#8c5c42', capelli: '#3a2c2a', capelliLuce: '#64504a', veste: '#e4dcc8', vesteOmbra: '#a89c88', vesteLuce: '#ffffff', gambe: '#4c5a48', stivali: '#33291f', bracci: '#c8906a', cinta: '#4c5a48',
    coppola: ['#4c5a48', '#323d30', '#7a8a70'], bretelle: '#8e2c40', barba: '#3a2c2a', barbaLuce: '#64504a', arma: 'sacco', legno: '#d8b888', ferro: '#b89a70', ferroLuce: '#e4cca0',
  },
  schermidore: {
    pelle: '#e4b48e', pelleOmbra: '#a87a58', capelli: '#2a1e28', capelliLuce: '#54404e', veste: '#f0ece4', vesteOmbra: '#a8a4b4', vesteLuce: '#ffffff', gambe: '#c4c0cc', stivali: '#3a3448', bracci: '#f0ece4', cinta: '#4a7aa8',
    snella: true, maglia: ['#4e5468', '#8a92aa', '#262a3a'], pennacchio: ['#4a7aa8', '#8cc0e4'], alamari: '#4a7aa8', arma: 'spada', lama: '#ffffff', lamaOmbra: '#9aa8c0', larga: 1, lungaLama: 19, disco: '#8cc0e4', guardia: '#e8b64c',
  },
  suggeritore: {
    k: 1.75, lato: 98, dx: 7, largo: 7, braccia: 5, pelle: '#d8b090', pelleOmbra: '#987058', capelli: '#c4bcb4', capelliLuce: '#f0ece4', veste: '#5a4a3c', vesteOmbra: '#382c26', vesteLuce: '#8c7860', gambe: '#33291f', stivali: '#241c18', bracci: '#5a4a3c', cinta: '#c8963c',
    conchiglia: ['#d8a040', '#94641f', '#ffe08a'], barba: '#c4bcb4', barbaLuce: '#f0ece4', occhialoni: ['#382c26', '#e8b64c', '#fff6d0'], alamari: '#c8963c', arma: 'penna', legno: '#f0ece4', ferro: '#a8323a', ferroLuce: '#f07a6c',
  },
  impresario: {
    k: 1.85, lato: 104, dx: 8, largo: 5, braccia: 4, pelle: '#e8c4a4', pelleOmbra: '#a87c64', capelli: '#1f1824', capelliLuce: '#4c3c50', veste: '#a8283a', vesteOmbra: '#68142a', vesteLuce: '#e0586a', gambe: '#241c2c', stivali: '#14101a', bracci: '#a8283a', cinta: '#f0c45a',
    viso: ['#ffffff', '#ccc4d8', '#a8283a', true], tuba: ['#2a2034', '#17101f', '#a8283a'], alamari: '#f0c45a', manto: '#68142a', mantoOmbra: '#420a1c', bordoManto: '#f0c45a', orloManto: '#f0c45a',
    arma: 'bastone', legno: '#17101f', anello: '#f0c45a', globo: '#f0c45a', globoLuce: '#fff6d0', inclina: 66, scia: '#ff8a94',
  },
});

// Chi si unisce dopo la regione che segue il Castello. cappuccio: anche su un viso vero; bavaglio: copre la bocca; lungaLama: 16 se non c'è
Object.assign(STILI, {
  assassino: {
    k: 1, lato: 64, dx: 8, pelle: '#d8a884', pelleOmbra: '#8f6650', capelli: '#1f2438', capelliLuce: '#46527a', veste: '#34507f', vesteOmbra: '#1e3052', vesteLuce: '#5f86bf', gambe: '#262c42', stivali: '#1c2032', bracci: '#8a93ad', cinta: '#c9a04c',
    snella: true, cappuccio: true, bavaglio: ['#a83a44', '#6e2430'], manto: '#24375c', mantoOmbra: '#16233d', arma: 'gemelle', lama: '#f4f8ff', lamaOmbra: '#7f93b8', gemella: true, lungaLama: 11,
  },
});

// La versione oscura della Sacerdotessa, dopo la prima Stampede. velo: da lutto, dalla testa ai fianchi [colore, ombra, luce, orlo]; crisantemo: il fiore sul velo [petali, cuore]; pianto: il trucco colato sotto agli occhi
Object.assign(STILI, {
  prefica: {
    k: 1, lato: 64, dx: 8, pelle: '#eae2ea', pelleOmbra: '#a896ac', capelli: '#b9b0c4', capelliLuce: '#f0eaf6', veste: '#5a2a4a', vesteOmbra: '#2e1630', vesteLuce: '#a05a84', gambe: '#2e1630', stivali: '#1c1424', bracci: '#eae2ea', cinta: '#a8527e',
    snella: true, tunica: true, velo: ['#30283c', '#1e1828', '#7a688c', '#a8527e'], crisantemo: ['#f0e4ec', '#d09a4a'], pianto: '#4a2440', arma: 'campanella', legno: '#6a4438', ferro: '#8f8a9e', ferroLuce: '#e4e0ec', scia: '#e0a4c8',
  },
});

// Il Tribunale: toghe nere, avorio, ceralacca e ottone. parrucca: a riccioli [colore, ombra, luce], lunga se arriva al petto; anonimo: niente occhi né bocca; buioViso: il viso è solo ombra [colore, occhi];
// benda: sugli occhi, con le code al vento; lucerna: il cappello a due punte dell'Usciere; cappa: il cappuccio chiuso del Boia; lisci: capelli all'indietro; ghigno: un sorriso troppo largo; naso: a punta; pizzetto;
// tavole: le due strisce bianche al collo; tracolla: la fascia di traverso; gorgiera: il colletto a pieghe; numero: quello del giurato; pergamena: esce dalla mano dietro e striscia per terra; fascicolo: fogli a ventaglio nella mano dietro
Object.assign(STILI, {
  giurato: {
    pelle: '#d8d0cc', pelleOmbra: '#a29aa2', capelli: '#e8e2d8', capelliLuce: '#ffffff', veste: '#7e8296', vesteOmbra: '#54586e', vesteLuce: '#a8acc0', bracci: '#7e8296', cinta: '#54586e', tunica: true,
    parrucca: ['#f0eae0', '#b4aca8', '#ffffff'], anonimo: true, tavole: ['#fbf4e4', '#c8bca8'], numero: ['#fbf4e4', '#a8323a'], arma: 'paletta', legno: '#8a5e3c', ferro: '#a8323a', ferroLuce: '#fbf4e4', scia: '#e8c8bc',
  },
  usciere: {
    largo: 6, braccia: 5, pelle: '#d8a078', pelleOmbra: '#9c6a4c', capelli: '#4a3228', capelliLuce: '#74503c', veste: '#2f4a6c', vesteOmbra: '#1d2f4a', vesteLuce: '#5a7ca4', gambe: '#e4dcc8', stivali: '#241f2c', bracci: '#2f4a6c', cinta: '#d8a848',
    lucerna: ['#241f30', '#14111c', '#d8a848', '#b8363c'], baffoni: '#4a3228', tracolla: ['#b8363c', '#e8746a'], alamari: '#d8a848', arma: 'alabarda', legno: '#6e4630', ferro: '#c4c8d4', ferroLuce: '#ffffff', inclina: 74,
  },
  testimone: {
    pelle: '#edc09a', pelleOmbra: '#b88462', capelli: '#a8562c', capelliLuce: '#d8864a', veste: '#5c8a5c', vesteOmbra: '#3a5e40', vesteLuce: '#8cb884', bracci: '#5c8a5c', cinta: '#e8d8b0', tunica: true, lunghi: true, snella: true,
    benda: ['#fbf4e4', '#c0b4a8'], balza: ['#d8a848', '#f4d088'], arma: 'dito',
  },
  scrivano: {
    largo: 4, braccia: 3, pelle: '#e4d4b8', pelleOmbra: '#a89478', capelli: '#6a6470', capelliLuce: '#948e9a', veste: '#3a3448', vesteOmbra: '#24202e', vesteLuce: '#645c78', gambe: '#24202e', stivali: '#14111c', bracci: '#fbf4e4', cinta: '#a8323a', snella: true,
    calvo: true, naso: true, gorgiera: ['#fbf4e4', '#b8aca0'], pergamena: ['#f0dcae', '#bc9c68', '#6e5440', '#a8323a'], arma: 'penna', legno: '#fbf4e4', ferro: '#2f2a4a', ferroLuce: '#8c84c4', scia: '#3c3560',
  },
  boia: {
    k: 1.3, lato: 76, dx: 6, largo: 8, braccia: 6, pelle: '#c88e6c', pelleOmbra: '#8c5a44', veste: '#c88e6c', vesteOmbra: '#8c5a44', vesteLuce: '#e4b490', gambe: '#3c3444', stivali: '#241f2c', bracci: '#c88e6c', cinta: '#6a2028',
    cappa: ['#2c2838', '#181520', '#4c465c'], occhi: '#ffffff', grembiule: ['#7c2430', '#a83c44'], borchie: '#d8a848', arma: 'mannaia', legno: '#5c3c2c', ferro: '#a8aebe', ferroLuce: '#ffffff', scia: '#f0a098',
  },
  avvocato: {
    k: 1.75, lato: 98, dx: 7, largo: 6, braccia: 5, pelle: '#e8c0a0', pelleOmbra: '#a87c64', capelli: '#2a2434', capelliLuce: '#6c647c', veste: '#2e2a3a', vesteOmbra: '#1a1722', vesteLuce: '#5a5470', bracci: '#fbf4e4', cinta: '#d8a848', tunica: true,
    lisci: true, ghigno: '#7a2430', pizzetto: '#2a2434', tavole: ['#ffffff', '#c4bcc8'], manto: '#1a1722', mantoOmbra: '#0e0c14', bordoManto: '#a8323a', orloManto: '#a8323a', fascicolo: ['#fbf4e4', '#c8bca4', '#8a7c74'],
    arma: 'rotolo', legno: '#f0dcae', ferro: '#a8323a', ferroLuce: '#fffaf0', scia: '#fbf4e4',
  },
  giudice: {
    k: 2, lato: 132, dx: 10, largo: 7, braccia: 6, pelle: '#fbf4e4', pelleOmbra: '#b0a6ac', capelli: '#e8e2d8', capelliLuce: '#ffffff', veste: '#a82a34', vesteOmbra: '#681824', vesteLuce: '#dc5a54', bracci: '#a82a34', cinta: '#e8b84c', tunica: true,
    parrucca: ['#f4eee4', '#b0a6ac', '#ffffff'], lunga: true, buioViso: ['#1c1526', '#ffd45a'], tavole: ['#ffffff', '#c4bcc8'], balza: ['#fbf4e4', '#e8b84c'], bavero: ['#fbf4e4', '#e8b84c'], collana: ['#e8b84c', '#fff0b0'], polsini: '#e8b84c',
    manto: '#681824', mantoOmbra: '#420e18', bordoManto: '#fbf4e4', orloManto: '#e8b84c', arma: 'martelletto', legno: '#7a4a2c', ferro: '#9c6238', ferroLuce: '#d89a5c', anello: '#e8b84c', scia: '#ffc890',
  },
});

// La gilda: la seconda squadra, ognuno con il colore del suo elemento. Arrivano già ben vestiti, quindi hanno un aspetto solo e non cambiano con il gear.
// conchiglie: cucite sul busto; foglie: un collare di foglie sulle spalle; funghi: spuntano da una spalla; saetta: ricamata sul petto; onde: ricamo ondulato sull'orlo del busto; treccia: un ciuffo lungo raccolto dietro;
// cavallo: al posto delle gambe [manto, ombra, luce, crine, balzane]
Object.assign(STILI, {
  vera: {
    k: 1, lato: 64, dx: 8, pelle: '#d89a70', pelleOmbra: '#9c6444', capelli: '#e0562b', capelliLuce: '#ffb35c', veste: '#4a2c34', vesteOmbra: '#2e1a24', vesteLuce: '#8a4a48', gambe: '#33242e', stivali: '#5a3230', bracci: '#c4422b', cinta: '#ffb347',
    lunghi: true, snella: true, occhialoni: ['#33242e', '#d19a48', '#ffd27a'], manto: '#8e2c26', mantoOmbra: '#5c1a1e', bordoManto: '#e07c48', orloManto: '#ff8a3c', mantoLungo: 0.8, arma: 'torcia', basso: 8, inclina: 74, legno: '#6b4a34', ferro: '#c08a3c', ferroLuce: '#ffe08a',
  },
  marina: {
    k: 1.2, lato: 76, dx: 8, largo: 6, braccia: 5, pelle: '#b87a56', pelleOmbra: '#7f4f38', capelli: '#173a5c', capelliLuce: '#4a8ab8', veste: '#2f6f9f', vesteOmbra: '#1c466c', vesteLuce: '#7ab8dc', gambe: '#24405c', stivali: '#8ca4bc', bracci: '#d8e4ea', cinta: '#f0d8a8',
    lunghi: true, fascia: '#f0d8a8', conchiglie: ['#f6e8d0', '#d89a8c'], onde: '#bfeaf6', gonna: '#1c466c', spalla: ['#f0d8c4', '#b88a80', '#ffffff', 3.5], arma: 'mazza', legno: '#5a7a8c', ferro: '#4a90b8', ferroLuce: '#d4f6ff', scia: '#9fe6f6',
  },
  selva: {
    k: 1, lato: 64, dx: 8, pelle: '#8a5a3e', pelleOmbra: '#5c3a2a', capelli: '#2f2420', capelliLuce: '#6a4a38', veste: '#4f8a3a', vesteOmbra: '#305a28', vesteLuce: '#92c45c', gambe: '#5a4636', stivali: '#6a4a30', bracci: '#a8845c', cinta: '#c9a56a',
    lunghi: true, snella: true, tunica: true, alloro: '#8fbf4a', alloroLuce: '#f4a0b8', foglie: ['#6fae4a', '#a8dc72'], balza: ['#7a5a3a', '#a8845c'], arma: 'falcetto', basso: 8, inclina: 74, legno: '#8a6240', ferro: '#e0c060', ferroLuce: '#fff6d0',
  },
  tullio: {
    k: 1, lato: 64, dx: 8, pelle: '#ecc09a', pelleOmbra: '#b88462', capelli: '#ece4f4', capelliLuce: '#ffffff', veste: '#d8b02c', vesteOmbra: '#94721c', vesteLuce: '#ffe47a', gambe: '#3a3a58', stivali: '#2a2a40', bracci: '#d8b02c', cinta: '#3a3a58',
    barba: '#ece4f4', barbaLuce: '#ffffff', cappello: '#d8b02c', cappelloOmbra: '#94721c', piuma: '#a4c8ff', saetta: '#3a3a58', arma: 'diapason', basso: 8, inclina: 74, legno: '#5a5a80', ferro: '#a4b4d8', ferroLuce: '#ffffff',
  },
  nerina: {
    k: 1, lato: 64, dx: 8, pelle: '#d8c4b4', pelleOmbra: '#a08478', capelli: '#5a3a6c', capelliLuce: '#9a6cb0', veste: '#7a5a8a', vesteOmbra: '#4e365c', vesteLuce: '#b490c4', bracci: '#8fae4a', cinta: '#8fae4a',
    snella: true, tunica: true, cappuccio: true, bavaglio: ['#8fae4a', '#5c7430'], funghi: ['#e07c8c', '#fff0e0'], grembiule: ['#5a5a3c', '#8fae4a'], arma: 'alambicco', basso: 8, inclina: 74, legno: '#c08a3c', globo: '#a8dc52', globoLuce: '#f0ffc0',
  },
  juan: {
    k: 1.15, lato: 92, dx: 24, dy: 18, largo: 6, braccia: 5, pelle: '#c98a5e', pelleOmbra: '#93593c', capelli: '#2f2024', capelliLuce: '#6a4638', veste: '#ece4d4', vesteOmbra: '#a89c94', vesteLuce: '#ffffff', bracci: '#d8a83c', cinta: '#d8a83c',
    barba: '#2f2024', barbaLuce: '#6a4638', petto: ['#d8a83c', '#94701c', '#ffe08a'], gemma: '#7ab4ff', spalla: ['#d8a83c', '#94701c', '#fff0a8', 3.5], manto: '#3a4a8c', mantoOmbra: '#26305c', bordoManto: '#d8a83c', orloManto: '#d8a83c', mantoLungo: 0.55,
    cavallo: ['#a0522d', '#6a3420', '#c97a48', '#2f2024', '#f0e4d0'], arma: 'giostra', legno: '#ece4d4', ferro: '#d8a83c', ferroLuce: '#ffffff', fascia: '#3a4a8c', scia: '#ffe47a',
  },
});

function braccio(t, da, a, s, davanti) {
  const g = [(da[0] + a[0]) / 2 - (davanti ? 1 : 2), (da[1] + a[1]) / 2 + 2], osso = s.ossa;
  t.pezzo(NERO, p => {
    p.linea(...da, ...g, osso ? s.pelle : davanti ? s.veste : s.vesteOmbra, osso ? 2 : s.braccia || 4);
    p.linea(...g, ...a, osso ? s.pelleOmbra : s.bracci, osso ? 2 : (s.braccia || 4) - 1);
    if (s.polsini) p.linea(a[0] + (g[0] - a[0]) * 0.35, a[1] + (g[1] - a[1]) * 0.35, a[0] + (g[0] - a[0]) * 0.5, a[1] + (g[1] - a[1]) * 0.5, s.polsini, s.braccia);
    if (s.arma === 'pugni') { p.rett(a[0] - 3, a[1] - 3, 8, 7, s.pelle); p.rett(a[0] - 3, a[1] + 2, 8, 2, s.pelleOmbra); p.rett(a[0] - 2, a[1] - 3, 6, 1, s.vesteLuce); p.rett(a[0] + 2, a[1], 1, 2, s.pelleOmbra); }
    else p.rett(a[0] - 1, a[1] - 1, 3, 3, s.guanti || s.pelle);
  });
}

// Le facce del Tribunale, sopra alla testa di sempre
function visoTribunale(t, x, y, s, chiusi) {
  t.pezzo(s.buioViso ? null : NERO, p => {
    if (!s.buioViso) { p.ellisse(x, y, 6, 6, s.pelle); p.rett(x - 3, y + 4, 7, 2, s.pelleOmbra); p.rett(x - 6, y - 2, 2, 5, s.pelleOmbra); }
    if (s.anonimo) { p.rett(x + 1, y - 2, 5, 1, s.pelleOmbra); p.rett(x + 3, y - 1, 1, 4, s.pelleOmbra); return; }   // la forma di un viso, e nient'altro
    if (s.buioViso) { p.ellisse(x + 1, y + 1, 6, 7, s.buioViso[0]); if (chiusi) p.rett(x + 1, y + 1, 5, 1, '#5c4a68'); else for (const d of [0, 4]) p.rett(x + d, y, 2, 1, s.buioViso[1]); return; }
    if (s.lisci) { p.poligono([[x - 7, y + 4], [x - 7, y - 4], [x - 3, y - 8], [x + 4, y - 7], [x + 6, y - 3], [x + 1, y - 4], [x - 3, y - 1], [x - 4, y + 5]], s.capelli); p.linea(x - 5, y - 4, x + 2, y - 7, s.capelliLuce); p.linea(x - 6, y - 1, x - 3, y - 4, s.capelliLuce); }
    if (s.calvo) { p.rett(x - 1, y - 5, 4, 1, '#ffffff'); p.poligono([[x - 6, y - 2], [x - 10, y - 3], [x - 9, y + 4], [x - 4, y + 3]], s.capelli); p.linea(x - 8, y - 1, x - 6, y + 2, s.capelliLuce); }
    if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO); else { p.rett(x + 1, y, 1, 3, NERO); p.rett(x + 4, y, 1, 3, NERO); }
    if (s.naso) { p.poligono([[x + 5, y], [x + 9, y + 3], [x + 5, y + 3]], s.pelle); p.rett(x + 5, y + 3, 4, 1, s.pelleOmbra); p.rett(x + 2, y + 5, 3, 1, '#7a5c4c'); }
    if (s.ghigno) { p.linea(x + 3, y - 2, x + 6, y - 3, NERO); p.poligono([[x - 1, y + 3], [x + 7, y + 2], [x + 5, y + 5], [x + 1, y + 6]], '#ffffff'); p.linea(x - 1, y + 3, x + 7, y + 2, s.ghigno); p.linea(x + 1, y + 6, x + 5, y + 5, s.ghigno); for (const a of [2, 4]) p.rett(x + a, y + 4, 1, 1, '#c4bcc8'); }
  });
  if (s.pizzetto) t.pezzo(NERO, p => p.poligono([[x + 1, y + 7], [x + 5, y + 7], [x + 4, y + 11]], s.pizzetto));
}

function gamba(t, anca, piede, s, davanti) {
  const gin = [(anca[0] + piede) / 2 + 1, (anca[1] + TERRA) / 2];
  t.pezzo(NERO, p => {
    if (s.ossa) {
      p.linea(...anca, ...gin, davanti ? s.pelle : s.pelleOmbra, 2);
      p.linea(...gin, piede, TERRA - 1, davanti ? s.pelle : s.pelleOmbra, 2);
      p.rett(piede - 1, TERRA - 1, 5, 2, davanti ? s.pelle : s.pelleOmbra);
      return;
    }
    p.linea(...anca, ...gin, s.gambe, 4);
    p.linea(...gin, piede, TERRA - 3, s.stivali, 4);
    p.rett(piede - 2, TERRA - 2, 7, 3, s.stivali);
  });
}

// Il Pozzo. Una moneta [oro, ombra, luce], con il segno in mezzo; e le gocce, che cadono sempre dritte, comunque sia girata l'arma
function moneta(p, x, y, r, [oro, ombra, luce]) {
  p.ellisse(x, y, r, r, ombra); p.ellisse(x - 0.4, y - 0.4, r - 0.6, r - 0.6, oro);
  p.rett(x - r / 2, y - r + 1, r, 1, luce); p.rett(x - r + 1, y - r / 2, 1, r, luce); p.rett(x, y - r / 2 + 0.5, 1, r - 0.5, ombra);
}
const gocce = (p, punti, { gocce: c, lato = LATO, dx = 0 }) => { for (const [x, y] of punti) if (y < TERRA - 1 && x < lato - dx - 2) { p.rett(x, y, 1, 1, '#ffffff'); p.rett(x, y + 1, 1, 2, c); } };
// cuore: una riga al centro della lama; larga: 3 se non c'è; pomo: la punta del manico; disco: un tondo al posto dell'elsa dritta; denti: tacche sul filo
// acqua: la lama è una colonna d'acqua che ondeggia, con questa spuma; soldo: la lama è una moneta affilata; moneta: al posto dell'elsa; gocce: cadono dalla lama
// curva: la lama si piega in su; croce: due strade incrociate sull'elsa; dado: al posto dell'elsa; ali: ai lati dell'elsa
// vuoto: mezza lama c'è, dell'altra metà resta solo il bordo; cicatrice: la lama si è spezzata ed è stata ricucita, un po' storta
function spada(t, mano, gradi, s) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), [x, y] = mano, lunga = s.lungaLama || 16, guardia = s.guardia || s.cinta || s.lamaOmbra;
  const P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  if (s.gocce) t.pezzo(NERO, p => gocce(p, (lunga > 12 ? [8, 14] : [9]).map((d, i) => [P(d)[0], P(d)[1] + 4 + i * 2]), s));
  t.pezzo(NERO, p => {
    p.linea(x - dx * 3, y - dy * 3, x, y, '#6b4428', 2);
    if (s.acqua) {
      const onda = d => Math.sin(d * 0.62) * 1.1, lati = [3, 5, 7, 9, 11, 13, 15], l = d => d > 13 ? 1.6 : 2.4;
      p.poligono([...lati.map(d => P(d, onda(d) - l(d))), P(17, -0.5), ...lati.slice().reverse().map(d => P(d, onda(d) + l(d)))], s.lama);
      lati.slice(1).forEach((d, i) => p.linea(...P(lati[i], onda(lati[i]) + 1.6), ...P(d, onda(d) + 1.4), s.lamaOmbra));
      lati.slice(1).forEach((d, i) => p.linea(...P(lati[i], onda(lati[i]) - 0.8), ...P(d, onda(d) - 0.8), s.cuore));
      for (const d of [15, 16.5]) p.rett(P(d, -0.5)[0] - 0.5, P(d, -0.5)[1] - 0.5, 2, 2, s.acqua);
    } else if (s.curva) {                     // la lama si piega verso l'alto, con il filo chiaro fuori e la punta sottile
      const q = [3, 5, 7, 9, 11, 13, 15].map(d => d * lunga / 16), arco = d => -((d / lunga) ** 2) * 6 + 1;
      p.poligono([...q.map(d => P(d, arco(d) - 1)), P(lunga + 1, -7), ...q.slice().reverse().map(d => P(d, arco(d) + 2.6 - d / lunga))], s.lama);
      q.slice(1).forEach((d, i) => p.linea(...P(q[i], arco(q[i]) + 2), ...P(d, arco(d) + 1.6), s.lamaOmbra));
    } else if (s.vuoto) {                     // tra la metà piena e il bordo di quella che manca non c'è niente
      p.poligono([P(3, -4.5), P(lunga - 4, -4.5), P(lunga + 1, -1), P(3, -1)], s.lama); p.linea(...P(4, -1), ...P(lunga - 1, -1), s.lamaOmbra);
      [P(4, 1.5), P(4, 5), P(lunga - 4, 5), P(lunga + 1, 1)].forEach((q, i, tutti) => i && p.linea(...tutti[i - 1], ...q, s.vuoto));
    } else if (s.cicatrice) {                 // la metà di sopra è rimontata di lato; in mezzo il taglio, con i punti di traverso
      const [taglio, filo] = s.cicatrice, m = lunga / 2 + 1.5;
      p.poligono([P(3, -3.5), P(m + 3, -3.5), P(m - 3, 3), P(3, 3)], s.lama); p.linea(...P(3, 2.5), ...P(m - 3, 2.5), s.lamaOmbra);
      p.poligono([P(m + 3, -2), P(lunga - 1, -2), P(lunga + 3, 3), P(lunga, 4.5), P(m - 3, 4.5)], s.cuore);
      p.linea(...P(m + 3, -3), ...P(m - 3, 4), taglio, 2);
      for (const f of [-2, 1, 4]) { const d = m - f * 0.85; p.linea(...P(d - 2.5, f - 1.5), ...P(d + 2.5, f + 0.5), filo); }
    } else p.linea(x + dx * 3, y + dy * 3, x + dx * lunga, y + dy * lunga, s.lama, s.larga || 3);
    const intera = !s.acqua && !s.curva && !s.vuoto && !s.cicatrice;
    if (intera) p.linea(x + dx * 3 - dy, y + dy * 3 + dx, x + dx * (lunga - 2) - dy, y + dy * (lunga - 2) + dx, s.lamaOmbra, 1);
    if (s.cuore && !s.acqua && !s.cicatrice) p.linea(x + dx * 4, y + dy * 4, x + dx * (lunga - 3), y + dy * (lunga - 3), s.cuore, 1);
    if (s.denti) for (const d of [7, 10, 13]) p.punto(x + dx * d + dy * 2, y + dy * d - dx * 2, s.denti);
    p.linea(x + dx * 2 - dy * 3, y + dy * 2 + dx * 3, x + dx * 2 + dy * 3, y + dy * 2 - dx * 3, guardia, 2);
    if (s.disco) { p.ellisse(x + dx * 3, y + dy * 3, 3, 3, guardia); p.rett(x + dx * 3, y + dy * 3, 1, 1, s.disco); }
    if (s.moneta) moneta(p, ...P(lunga < 14 ? 5 : 3), 3.2, s.moneta);
    if (s.ali) for (const f of [-1, 1]) { p.poligono([P(2, f * 2), P(4, f * 7), P(0, f * 6), P(-1, f * 3)], s.ali[0]); p.linea(...P(1, f * 3), ...P(1, f * 6), s.ali[1]); }
    if (s.pomo) p.rett(x - dx * 4 - 0.5, y - dy * 4 - 0.5, 2, 2, s.pomo);
  });
  if (s.soldo) t.pezzo(NERO, p => {           // tonda, con il filo chiaro dalla parte che taglia
    p.ellisse(...P(11), 5.5, 5.5, s.lama); moneta(p, ...P(10.4), 4.3, s.soldo);
  });
  if (s.croce) t.pezzo(NERO, p => {          // due strade che si incrociano, dritte comunque sia girata la lama
    const [a, b] = P(5).map(Math.round), [una, altra, centro] = s.croce; p.linea(a - 4, b + 4, a + 4, b - 4, una, 2); p.linea(a - 4, b - 4, a + 4, b + 4, altra, 2); p.rett(a - 1, b - 1, 2, 2, centro);
  });
  if (s.dado) t.pezzo(NERO, p => {           // sempre dritto, con il cinque in faccia
    const [a, b] = P(3).map(Math.round), [c, ombra, punti] = s.dado; p.rett(a - 3, b - 3, 7, 7, c); p.rett(a - 3, b + 3, 7, 1, ombra); p.rett(a + 3, b - 3, 1, 7, ombra);
    for (const [u, v] of [[-2, -2], [2, -2], [0, 0], [-2, 2], [2, 2]]) p.punto(a + u, b + v, punti);
  });
}

// Un'asta tenuta a metà, con in cima una testa di ferro oppure un globo che si accende quando lancia
function asta(t, mano, gradi, s, acceso) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), [x, y] = mano, mazza = ['mazza', 'mannaia', 'martelletto'].includes(s.arma), cima = mazza ? 13 : s.arma === 'torta' || s.arma === 'boccale' ? 4 : s.arma === 'canna' || s.arma === 'soffio' ? 10 : 15;
  const P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  if (ATTREZZI[s.arma]) { t.pezzo(NERO, p => ATTREZZI[s.arma](p, P, s, acceso)); return; }
  if (s.gocce) t.pezzo(NERO, p => gocce(p, s.arma === 'pala' ? [[P(15, 4)[0], P(15, 4)[1] + 4], [P(20)[0], P(20)[1] + 5]] : s.arma === 'campanella' ? [[P(14, -5)[0], P(14, -5)[1] + 3], [P(14, 5)[0], P(14, 5)[1] + 4]] : [[P(cima - 3, -4)[0], P(cima - 3)[1] + 3], [P(cima - 3, 4)[0], P(cima - 3)[1] + 5]], s));
  if (s.cordino) t.pezzo(NERO, p => {           // la corda che si legava al dito di chi veniva sepolto, se mai si fosse svegliato: pende sempre dritta, con l'anello in fondo
    const [c, luce] = s.cordino, [a, b] = P(-3).map(Math.round), X = Math.min(a + 9, 46), fondo = Math.min(b + 19, TERRA - 5);
    p.linea(a, b, a + 5, b - 1, c); p.linea(a + 5, b - 1, X, b + 3, c); p.linea(X, b + 3, X, fondo, c); for (let y = b + 5; y < fondo; y += 3) p.punto(X, y, luce);
    p.rett(X - 1, fondo, 3, 1, luce); p.rett(X - 1, fondo + 4, 3, 1, luce); p.rett(X - 2, fondo + 1, 1, 3, luce); p.rett(X + 2, fondo + 1, 1, 3, luce);
  });
  if (s.raggi) t.pezzo(NERO, p => {          // il sole che si leva dietro al globo; dalla parte del viso i raggi sono corti
    const [a, b] = P(cima + 2); for (const g of [0, 45, 90, 135]) { const u = Math.cos(g * Math.PI / 180), v = -Math.sin(g * Math.PI / 180), l = acceso ? 11 : g > 90 ? 6 : 8; p.linea(a + u * 4, b + v * 4, a + u * l, b + v * l, s.raggi, 2); }
  });
  t.pezzo(NERO, p => {
    if (!['torta', 'boccale', 'buste', 'ago', 'campanella', 'turibolo'].includes(s.arma)) p.linea(...P(mazza ? -4 : -13), ...P(cima), s.legno, mazza ? 3 : 2);
    if (s.arma === 'mannaia') {                // la lama larga quasi quanto chi la porta, con il foro per appenderla
      p.poligono([P(6, -1), P(8, 10), P(14, 12), P(20, 11), P(21, -1)], s.ferro);
      p.linea(...P(8, 9), ...P(14, 11), s.ferroLuce, 2); p.linea(...P(14, 11), ...P(20, 10), s.ferroLuce, 2); p.linea(...P(7, 0), ...P(20, 0), '#6c7084', 2);
      p.rett(P(17, 5)[0] - 1, P(17, 5)[1] - 1, 2, 2, NERO); p.linea(...P(4, -2), ...P(4, 2), '#d8a848', 2);
    } else if (s.arma === 'martelletto') {     // un martelletto da giudice grande come una botte
      p.poligono([P(11, -9), P(23, -9), P(23, 9), P(11, 9)], s.ferro);
      p.linea(...P(21, -8), ...P(21, 8), s.ferroLuce, 2); p.linea(...P(12, -8), ...P(12, 8), '#5c3420', 2);
      for (const f of [-8, 8]) p.linea(...P(10, f), ...P(24, f), s.anello, 3);
      for (const f of [-3, 3]) p.linea(...P(11, f), ...P(23, f), s.anello, 1);
      p.linea(...P(-6, -1), ...P(-6, 1), s.anello, 3); p.linea(...P(8, -2), ...P(8, 2), s.anello, 2);
    } else if (mazza) {
      p.poligono([P(8, -4), P(16, -5), P(18, 0), P(16, 5), P(8, 4)], s.ferro);
      p.linea(...P(9, -3), ...P(15, -4), s.ferroLuce, 1);
      p.linea(...P(12, -5), ...P(12, 5), s.ferroLuce, 1);
    } else if (s.arma === 'pala') {            // il manico a T, la pala di ferro e i tizzoni che ci stanno sopra
      p.linea(...P(-13, -3), ...P(-13, 3), s.ferro, 2);
      p.poligono([P(12, -4), P(19, -4), P(22, 0), P(19, 4), P(12, 4)], s.ferro);
      p.linea(...P(13, -3), ...P(18, -3), s.ferroLuce, 1);
      if (s.filo) { p.linea(...P(19, -4), ...P(22, 0), s.filo, 1); p.linea(...P(22, 0), ...P(19, 4), s.filo, 1); }
      if (s.anello) p.linea(...P(10, -2), ...P(10, 2), s.anello, 2);
      if (s.moneta) moneta(p, ...P(8), 3.2, s.moneta);
      if (s.mota) {                           // un mucchio di mota che cola dai bordi, con un soldo rimasto dentro
        const [c, ombra, luce, soldo] = s.mota;
        for (const [d, f, r] of [[13, -4, 2.6], [13, 3, 2.6], [16, 0, 4], [18, -2, 2.6]]) p.ellisse(...P(d, f), r, r, c);
        for (const [d, h] of [[12, 7], [15, 9], [18, 6]]) { const [a, b] = P(d); p.rett(a, b, 2, h, c); p.rett(a, b + h - 1, 2, 1, ombra); }
        p.linea(...P(13, -5), ...P(19, -4), luce); p.linea(...P(13, 5), ...P(17, 4), ombra); const [a, b] = P(17, -1); p.rett(a - 1, b - 1, 3, 3, soldo[0]); p.rett(a - 1, b - 1, 2, 1, soldo[2]);
      }
      if (s.ceppi && acceso !== false) {       // tre ceppi accatastati, che cominciano a prendere
        const [scorza, taglio, anelli] = s.ceppi, [a, b] = P(16);
        for (const [u, v] of [[-4, 0], [3, 0], [-0.5, -5]]) { p.ellisse(a + u, b + v, 3.4, 3, scorza); p.ellisse(a + u, b + v, 2.2, 1.9, taglio); p.rett(a + u, b + v, 1, 1, anelli); }
      } else if (s.pane) { const [c, ombra, luce] = s.pane; if (acceso !== false) { p.ellisse(...P(16), 4.5, 3, ombra); p.ellisse(...P(16.5, -0.5), 3.5, 2, c); for (const d of [14, 17]) p.linea(...P(d, -2), ...P(d + 1, 1), luce); } }
      else if (acceso !== false) for (const [d, f, c] of [[14, 1, '#d9542b'], [17, -1, '#ff9a3c'], [16, 2, '#ffe08a'], [19, 1, '#d9542b']]) { const [a, b] = P(d, f); p.rett(a - 1, b - 1, acceso ? 3 : 2, acceso ? 3 : 2, c); }
      if (s.fiamme && acceso !== false) {      // la pala brucia: tre lingue, che salgono sempre dritte
        const [c, luce, cuore] = s.fiamme, [a, b] = P(16), h = acceso ? 4 : 0;
        p.poligono([[a - 6, b + 1], [a - 6, b - 7 - h], [a - 3, b - 4], [a, b - 13 - h], [a + 3, b - 5], [a + 6, b - 9 - h], [a + 6, b + 1]], c);
        p.poligono([[a - 4, b + 1], [a - 3, b - 3], [a, b - 8 - h], [a + 3, b - 3], [a + 4, b + 1]], luce); p.rett(a - 1, b - 3, 3, 4, cuore);
      }
    } else if (s.arma === 'vanga') {           // il manico a T, la lama dritta di chi scava, consumata in punta e con la terra attaccata. acceso: ne porta un mucchio; false: è pulita
      const [terra, ombra, luce] = s.terra;
      p.linea(...P(-13, -3), ...P(-13, 3), s.legno, 2); p.linea(...P(9), ...P(12), s.ferroOmbra, 3);
      p.poligono([P(12, -5), P(21, -5), P(24, -2), P(25, 0), P(24, 2), P(21, 5), P(12, 5)], s.ferro);
      p.linea(...P(12, -5), ...P(12, 5), s.ferroOmbra, 1); p.linea(...P(14, 0), ...P(20, 0), s.ferroOmbra, 1); p.linea(...P(14, -4), ...P(20, -4), s.ferroLuce, 1);
      if (acceso !== false) for (const [d, g, R] of acceso ? [[15, -3, 3], [18, 2, 4], [21, -1, 3]] : [[22, 1, 2.4], [20, 3, 2]]) p.ellisse(...P(d, g), R, R, terra);
      if (acceso) { p.linea(...P(14, -4), ...P(19, -3), luce); p.linea(...P(16, 5), ...P(21, 3), ombra); }
    } else if (s.arma === 'attizzatoio') {     // un ferro lungo con l'uncino, rovente in punta
      const caldo = acceso === false ? s.ferro : s.filo;
      p.linea(...P(-13), ...P(9), s.legno, 2); p.linea(...P(-13, -2), ...P(-13, 2), s.anello, 2); p.linea(...P(8), ...P(15), s.ferro, 2);
      p.linea(...P(15), ...P(23), caldo, 3); p.linea(...P(16), ...P(18, 6), caldo, 2); p.linea(...P(18, 6), ...P(14, 7), caldo, 2); p.linea(...P(17), ...P(22), s.ferroLuce, 1);
    } else if (s.arma === 'campanella') {      // la campanella dei funerali, tenuta per il manico con la bocca in fuori. acceso: suona. fiocco: il nastro sul manico
      p.linea(...P(-3), ...P(4), s.legno, 3); if (s.pomo) p.rett(P(-4)[0] - 0.5, P(-4)[1] - 0.5, 2, 2, s.pomo);
      if (s.fiocco) { const [a, b] = P(1); p.linea(a - 1, b, a - 5, b + 5, s.fiocco, 2); p.linea(a - 1, b, a - 2, b + 7, s.fiocco, 1); }
      p.poligono([P(4, -2), P(6, -4), P(11, -4), P(14, -6), P(14, 6), P(11, 4), P(6, 4), P(4, 2)], s.ferro);
      p.linea(...P(6, -2), ...P(11, -2), s.ferroLuce, 1); p.linea(...P(7, 3), ...P(12, 4), s.ferroOmbra || '#5a5068', 1);
      p.linea(...P(14, -6), ...P(14, 6), s.anello || s.ferroLuce, 1); if (s.anello) p.linea(...P(9, -4), ...P(9, 4), s.anello, 1);
      if (s.gemma) p.rett(P(11)[0] - 1, P(11)[1] - 1, 2, 2, s.gemma);
      if (s.moneta) moneta(p, ...P(9), 2.6, s.moneta);
      if (s.cola) for (const [f, h] of [[-4, 8], [0, 4], [3, 6]]) { const [a, b] = P(6, f); p.rett(a, b, 2, h, s.cola[0]); p.rett(a, b + h - 1, 1, 1, s.cola[1]); }
      p.ellisse(...P(16), 1.5, 1.5, s.battaglio || s.ferroLuce);
    } else if (s.arma === 'turibolo') {        // un incensiere appeso a tre catene: oscilla, e il fumo sale comunque sia girato
      const catena = dy < -0.5 ? 11 : 15, [a, b] = P(catena), n = acceso ? 6 : 3;   // in alto è più corta, per non uscire dal fotogramma
      for (let i = 0; i < n; i++) { const m = [3, 3, 2, 4, 3, 2][i]; p.rett(a - 1 + [0, 3, -2, -5, 5, 1][i], b - 9 - [0, 4, 8, 5, 9, 13][i], m, m, s.fumo[i % 2]); }
      p.linea(...P(-1, -2), ...P(-1, 2), s.legno, 2); for (const f of [-3, 0, 3]) p.linea(...P(0), ...P(catena - 4, f), f ? s.catena : s.ferroLuce, 1);
      p.ellisse(a, b, 5, 4, s.ferro); p.poligono([[a - 4, b - 2], [a, b - 7], [a + 4, b - 2]], s.ferro); p.rett(a - 5, b - 1, 11, 1, s.anello); p.rett(a - 3, b - 4, 2, 2, s.ferroLuce);
      for (const d of [-3, 0, 3]) p.rett(a + d, b + 1, 1, 2, s.brace); p.rett(a - 2, b + 4, 5, 2, s.anello);
    } else if (s.arma === 'torta') {           // una torta su un piatto, sempre dritta come se la stesse portando in tavola
      const [a, b] = P(5), [c, ombra, crema, ciliegia] = s.torta;
      p.rett(a - 8, b + 2, 17, 2, s.ferro); p.rett(a - 5, b + 4, 11, 1, '#8c8898'); p.rett(a - 6, b - 4, 13, 6, c); p.rett(a - 6, b, 13, 2, ombra); p.rett(a - 6, b - 5, 13, 2, crema);
      for (const d of [-5, -1, 3]) p.rett(a + d, b - 3, 2, 2, crema); for (const d of [-4, 0, 4]) p.rett(a + d, b - 7, 2, 2, ciliegia);
      if (acceso) for (const d of [-3, 2]) p.rett(a + d, b - 11, 1, 3, '#ffffff');
    } else if (s.arma === 'boccale') {         // un boccale grande come una testa, con la schiuma che trabocca
      const [a, b] = P(6), [c, luce, schiuma] = s.boccale;
      p.rett(a + 4, b - 4, 4, 8, s.ferro); p.rett(a + 4, b - 2, 2, 4, NERO); p.rett(a - 5, b - 6, 10, 12, c); p.rett(a - 4, b - 5, 2, 9, luce); for (const h of [-3, 3]) p.rett(a - 5, b + h, 10, 1, s.ferro);
      p.ellisse(a, b - 7, 6, 2.6, schiuma); p.rett(a - 6, b - 6, 3, 5, schiuma); if (acceso) for (const [d, h] of [[-8, -11], [4, -13], [9, -9], [0, -16]]) p.rett(a + d, b + h, 2, 2, schiuma);
    } else if (s.arma === 'buste') {           // le lettere tenute a ventaglio, ognuna col suo sigillo
      for (const [g, c] of [[-26, '#c8bca4'], [0, '#e8dcc0'], [26, '#fbf4e4']]) {
        const q = r + g * Math.PI / 180, X = Math.cos(q), Y = -Math.sin(q), z = (d, f) => [x + X * d - Y * f, y + Y * d + X * f];
        p.poligono([z(3, -4), z(16, -4), z(16, 4), z(3, 4)], c); p.linea(...z(4, -3), ...z(10, 0), '#8a7c74'); p.linea(...z(4, 3), ...z(10, 0), '#8a7c74'); p.rett(z(10, 0)[0] - 1, z(10, 0)[1] - 1, 3, 3, g ? '#a8323a' : '#241f30');
      }
    } else if (s.arma === 'ago') {             // un ago lungo quanto lei, con il filo che pende dalla cruna
      p.linea(...P(-9), ...P(18), s.ferro, 2); p.linea(...P(18), ...P(23), s.ferroLuce, 1); p.linea(...P(-6, -1), ...P(16, -1), s.ferroLuce, 1);
      p.poligono([P(-7, -2), P(-13, -2), P(-13, 2), P(-7, 2)], s.ferro); p.linea(...P(-9), ...P(-12), NERO);
      const [a, b] = P(-11); p.linea(a, b, a - 5, b + 5, s.globo); p.linea(a - 5, b + 5, a - 2, b + 9, s.globo); p.linea(a - 2, b + 9, a - 7, b + 12, s.globo);
    } else if (s.arma === 'mestolo') {         // un mestolo da pentolone per tutto il paese. acceso: dentro c'è la zuppa che fuma
      p.linea(...P(-13), ...P(-15, 3), s.ferro, 2); p.linea(...P(-2, -1), ...P(14, -1), s.ferroLuce);
      const [a, b] = P(18); p.ellisse(a, b, 6, 6, s.ferro); p.rett(a - 6, b - 6, 12, 5, null); p.rett(a - 6, b - 2, 12, 2, s.globo); p.linea(a - 4, b + 3, a, b + 5, s.ferroLuce);
      p.linea(...P(13), a, b + 1, s.legno, 2); if (acceso) for (const [d, h] of [[-4, -8], [0, -11], [3, -7]]) p.rett(a + d, b + h, 1, 4, s.globoLuce);
    } else if (s.arma === 'lampione') {        // un lampione strappato dalla strada: la lanterna in cima è accesa e non fa ombra
      p.rett(P(11)[0] - 3, P(11)[1] - 1, 7, 2, s.ferro); const [a, b] = P(16), l = acceso ? '#ffffff' : s.globo;
      p.poligono([[a - 4, b + 5], [a - 6, b - 5], [a + 6, b - 5], [a + 4, b + 5]], s.ferro); p.poligono([[a - 3, b + 4], [a - 4, b - 4], [a + 4, b - 4], [a + 3, b + 4]], l); p.rett(a - 1, b - 2, 2, 5, s.globoLuce);
      p.poligono([[a - 6, b - 5], [a, b - 10], [a + 6, b - 5]], s.ferro); p.rett(a - 1, b - 11, 2, 2, s.ferro); if (acceso) for (const [d, h] of [[-10, 0], [9, 0], [-8, -9], [7, -9]]) p.rett(a + d, b + h, 2, 2, s.globo);
    } else if (s.arma === 'tridente') {
      p.linea(...P(13, -4), ...P(13, 4), s.ferro, 2);
      for (const f of [-4, 0, 4]) p.linea(...P(13, f), ...P(f ? 19 : 21, f), f ? s.ferro : s.ferroLuce, 1);
    } else if (s.arma === 'lancia') {
      p.poligono([P(12, -3), P(22, 0), P(12, 3), P(10, 0)], s.ferro);
      p.linea(...P(12, -1), ...P(20, 0), s.ferroLuce, 1);
    } else if (s.arma === 'specchio') {
      p.ellisse(...P(cima + 2), 6, 7, s.legno);
      p.ellisse(...P(cima + 2), 4, 5, s.globo);
      const [a, b] = P(cima + 2);
      p.linea(a - 2, b + 2, a + 2, b - 2, s.globoLuce, acceso ? 3 : 1);
    } else if (s.arma === 'soffio' || s.arma === 'canna') {      // il vetro fuso in punta alla canna
      const g = s.arma === 'canna' ? 5 : acceso ? 7 : 4;
      p.ellisse(...P(cima + g - 2), g, g, '#c8482c');
      p.ellisse(...P(cima + g - 2), g - 1, g - 1, s.ferro);
      const [a, b] = P(cima + g - 2);
      p.rett(a - g / 2, b - g / 2, 2, 2, s.ferroLuce);
    } else if (s.arma === 'sacco') {           // un sacco di sabbia, legato alla corda con cui si tirano su le scene
      p.poligono([P(9, -2), P(13, -6), P(20, -6), P(23, 0), P(20, 6), P(13, 6), P(9, 2)], s.ferro);
      p.linea(...P(13, -4), ...P(19, -5), s.ferroLuce, 1);
      p.linea(...P(9, -3), ...P(9, 3), '#8e2c40', 2);
      p.linea(...P(14, 3), ...P(19, 3), '#8a6e48', 1);
    } else if (s.arma === 'penna') {           // una penna d'oca alta quanto lui: scrive le battute, e le cancella
      p.poligono([P(2, -1), P(8, -5), P(18, -4), P(24, 0), P(18, 2), P(8, 3), P(2, 1)], s.legno);
      p.linea(...P(0), ...P(23), '#b8b0a4', 1);
      for (const d of [7, 12, 17]) p.linea(...P(d), ...P(d + 3, -4), '#d4ccc0', 1);
      p.poligono([P(-13, -2), P(-13, 2), P(-19, 0)], s.ferro); p.linea(...P(-14), ...P(-18), s.ferroLuce, 1);
    } else if (s.arma === 'alabarda') {        // punta, scure da una parte e becco dall'altra
      p.poligono([P(18, -1.5), P(26, 0), P(18, 1.5)], s.ferro); p.linea(...P(18), ...P(24), s.ferroLuce, 1);
      p.poligono([P(12, 0), P(9, 6), P(13, 8), P(18, 7), P(20, 4), P(17, 0)], s.ferro); p.linea(...P(10, 6), ...P(18, 7), s.ferroLuce, 1);
      p.poligono([P(13, 0), P(12, -5), P(16, 0)], s.ferro); p.linea(...P(9, -1), ...P(9, 1), '#d8a848', 2);
      p.linea(...P(7, -1), ...P(4, -3), '#b8363c', 2);
    } else if (s.arma === 'paletta') {         // si alza per votare: il voto è sempre lo stesso
      p.ellisse(...P(12), 6, 6, s.ferro);
      const [a, b] = P(12); p.linea(a - 2, b - 2, a + 2, b + 2, s.ferroLuce, 2); p.linea(a - 2, b + 2, a + 2, b - 2, s.ferroLuce, 2);
    } else if (s.arma === 'cesoie') {         // un paio di cesoie da siepe alte quanto lei: aperte finché non colpisce
      const g = acceso ? 1 : 4;
      for (const [f, c] of [[-1, s.ferro], [1, s.ferroLuce]]) { p.linea(...P(6), ...P(-9, f * g * 0.9), s.legno, 3); p.poligono([P(5, f * -1), P(12, f * g * 0.8), P(25, f * g), P(12, f * (g * 0.8 + 3))], s.ferro); p.linea(...P(9, f * g * 0.7), ...P(23, f * g), c); }
      p.ellisse(...P(6), 2, 2, s.anello);
    } else if (s.arma === 'retino') {         // il retino con cui ripesca le monete dal fondo: un cerchio, la rete e quello che c'è dentro
      const u = P(17), giuDi = (d, f, h) => { const [a, b] = P(d, f); return [a, b + h]; };
      p.poligono([P(11, -4), P(11, 4), giuDi(15, 4, 8), giuDi(20, 1, 9), P(23, -1)], s.retina[0]);
      for (const f of [-3, 0, 3]) p.linea(...P(11, f), ...giuDi(18, f / 2, 8), s.retina[1]); for (const h of [2, 5]) p.linea(...giuDi(12, 4, h), ...giuDi(21, 0, h), s.retina[1]);
      for (const [d, f, h] of [[14, 2, 5], [18, 1, 6], [16, -1, 3], [19, -1, 3]]) { const [a, b] = giuDi(d, f, h); p.ellisse(a, b, 2, 2, s.globo); p.rett(a - 1, b - 1, 1, 1, s.globoLuce); }
      for (let g = 0; g < 360; g += 8) { const q = g * Math.PI / 180; p.rett(...P(17 + Math.cos(q) * 6.5, Math.sin(q) * 5), 2, 2, g > 180 ? s.ferroLuce : s.ferro); }
      if (acceso) for (const [a, b] of [[-6, -9], [0, -14], [5, -9], [-10, -14]]) { p.ellisse(u[0] + a, u[1] + b, 2, 2, s.globo); p.rett(u[0] + a - 1, u[1] + b - 1, 1, 1, s.globoLuce); }
    } else if (s.arma === 'rotolo') {          // gli atti del processo arrotolati, legati con il nastro rosso, e un foglio che scappa
      p.linea(...P(-7), ...P(20), s.legno, 6);
      p.linea(...P(-6, -2), ...P(19, -2), s.ferroLuce, 1); p.linea(...P(-6, 2), ...P(19, 2), '#bc9c68', 1);
      for (const d of [4, 14]) p.linea(...P(d, -3), ...P(d, 3), s.ferro, 2);
      p.ellisse(...P(20), 2, 2, '#bc9c68'); p.linea(...P(5, 3), ...P(3, 8), s.ferro, 2); p.linea(...P(5, 3), ...P(7, 7), s.ferro, 1);
    } else if (s.arma === 'piumino') {         // il piumino della cipria
      const g = acceso ? 7 : 5;
      p.ellisse(...P(cima + 1), g, g, s.globo); p.ellisse(...P(cima + 2, -1), g - 3, g - 3, s.globoLuce);
      if (acceso) for (const [d, f] of [[24, -4], [26, 2], [22, 7], [18, -9]]) { const [a, b] = P(d, f); p.rett(a, b, 2, 2, s.globoLuce); }
    } else if (s.arma === 'pendolo') {         // il disco d'ottone di un orologio grande come una casa
      p.ellisse(...P(17), 7, 7, s.legno);
      p.ellisse(...P(17), 6, 6, s.ferro);
      p.ellisse(...P(17), 3, 3, s.legno);
      p.linea(...P(13, -3), ...P(18, -5), s.ferroLuce, 1);
    } else if (s.arma === 'cannocchiale') {    // tre tubi, uno dentro all'altro, e una lente in cima
      p.linea(...P(-9), ...P(-2), s.legno, 2);
      p.linea(...P(-2), ...P(7), s.legno, 4);
      p.linea(...P(7), ...P(15), s.legno, 5);
      for (const [d, f] of [[-2, 2], [7, 3], [15, 3]]) p.linea(...P(d, -f), ...P(d, f), s.ferro, 2);
      p.linea(...P(1, -1), ...P(13, -1), s.ferroLuce, 1);
      p.linea(...P(17, -2), ...P(17, 2), acceso ? '#ffffff' : '#bfeaf6', acceso ? 3 : 1);
    } else if (s.arma === 'torcia') {          // una gabbia di ferro con il fuoco dentro, che divampa quando lancia
      const [a, b] = P(cima), h = acceso ? 13 : 9, r = acceso ? 5 : 4;
      for (const [c, k] of [['#d9542b', 1], ['#ff9a3c', 0.7], ['#fff0a8', 0.4]]) p.poligono([[a - r * k, b], [a - r * k * 0.9, b - h * k * 0.5], [a - 1, b - h * k], [a + r * k * 0.8, b - h * k * 0.55], [a + r * k, b]], c);
      p.linea(...P(cima - 2, -4), ...P(cima - 2, 4), s.ferro, 3); for (const f of [-4, 4]) p.linea(...P(cima - 1, f), ...P(cima + 3, f), s.ferro, 1);
      p.linea(...P(cima - 3, -3), ...P(cima - 3, 2), s.ferroLuce, 1);
    } else if (s.arma === 'falcetto') {        // una mezzaluna d'oro in cima al bastone, con una foglia
      const punti = []; for (let g = -70; g <= 170; g += 20) punti.push(P(cima + 2 + Math.sin(g * Math.PI / 180) * 7, 3 - Math.cos(g * Math.PI / 180) * 7));
      punti.forEach((q, i) => i && p.linea(...punti[i - 1], ...q, s.ferro, i > 2 && i < 10 ? 3 : 2)); p.linea(...punti[4], ...punti[7], s.ferroLuce, 1);
      const [a, b] = P(cima - 4, -2); p.ellisse(a, b, acceso ? 3 : 2, 2, acceso ? '#d4ff9c' : '#8fbf4a');
    } else if (s.arma === 'diapason') {        // due rebbi che vibrano: tra uno e l'altro salta la scintilla
      p.linea(...P(8, -4), ...P(8, 4), s.ferro, 2);
      for (const f of [-4, 4]) { p.linea(...P(8, f), ...P(20, f), s.ferro, 2); p.linea(...P(10, f), ...P(19, f), s.ferroLuce, 1); }
      const z = [P(11, -2), P(13, 2), P(15, -2), P(18, 2)]; if (acceso !== undefined || s.sempre) z.forEach((q, i) => i && p.linea(...z[i - 1], ...q, '#ffe47a', acceso ? 2 : 1));
      if (acceso) for (const [d, f] of [[23, -6], [24, 5], [20, 9], [19, -9]]) { const [a, b] = P(d, f); p.rett(a, b, 2, 2, '#ffffff'); }
    } else if (s.arma === 'alambicco') {       // un'ampolla di vetro con il becco, e dentro qualcosa che ribolle
      const [a, b] = P(cima + 1), r = acceso ? 6 : 5;
      p.ellisse(a, b, r, r, '#e4fbe0'); p.ellisse(a, b + 1, r - 1, r - 2, s.globo); p.rett(a - 2, b - r - 4, 4, 5, '#bfd8c0'); p.rett(a - 3, b - r - 5, 6, 2, s.legno);
      p.linea(a + 3, b - r, a + 8, b - r + 3, '#bfd8c0', 2); p.rett(a - 2, b - 1, 2, 2, s.globoLuce); p.punto(a + 2, b + 2, s.globoLuce);
      if (acceso) for (const [d, e, m] of [[8, -4, 3], [-7, -7, 2], [2, -13, 3], [11, 3, 2]]) p.rett(a + d, b + e, m, m, d % 2 ? '#e07c8c' : s.globo);
    } else if (s.arma === 'tromba') {
      p.poligono([P(12, -1), P(19, -5), P(20, 0), P(19, 5), P(12, 1)], s.ferro);
      p.linea(...P(19, -4), ...P(19, 4), s.ferroLuce, 1);
      p.poligono([P(-2, 1), P(9, 1), P(8, 9), P(4, 7), P(0, 9)], '#c43a5a');       // lo stendardo appeso alla tromba
    } else {
      p.linea(...P(12, -3), ...P(12, 3), s.cinta, 1);
      if (s.anello) { p.linea(...P(cima - 3, -3), ...P(cima - 3, 3), s.anello, 2); for (const f of [-4, 4]) p.linea(...P(cima - 3, f), ...P(cima + (s.corna || 0), f), s.anello, 1); }
      if (s.goccia) { const [a, b] = P(cima + 2), r = acceso ? 4 : 3; p.poligono([[a - r, b], [a, b - r - 4], [a + r, b]], s.globo); }   // il globo è una goccia
      const grande = s.goccia ? 4 : 5;
      p.ellisse(...P(cima + 2), acceso ? grande : 3, acceso ? grande : 3, s.globo);
      p.ellisse(...P(cima + 2), acceso ? grande - 2 : 1, acceso ? grande - 2 : 1, s.globoLuce);
    }
  });
  if (s.grani) t.pezzo(NERO, p => {          // un rosario appeso sotto al globo, con la croce in fondo
    const [c, luce] = s.grani, [a, b] = P(cima - 3, 4).map(Math.round);
    for (const [u, v] of [[0, 0], [2, 2], [3, 5], [3, 8], [2, 11]]) { p.rett(a + u, b + v, 2, 2, c); p.punto(a + u, b + v, '#ffffff'); }
    p.rett(a + 2, b + 13, 2, 6, luce); p.rett(a, b + 15, 6, 2, luce);
  });
}

function arco(t, mano, corda, conFreccia, s) {
  const [x, y] = mano, a = s.altoArco || 11, tira = x - 3 - corda;
  if (s.gocce) t.pezzo(NERO, p => gocce(p, [[x - 3, y + a + 3], [x + 2, y + 10]], s));
  t.pezzo(NERO, p => {
    for (let j = -a; j <= a; j++) {
      const curva = Math.round(5 * (1 - (j / a) ** 2)) - 3 - Math.round(corda / 5 * Math.abs(j) / a);
      p.rett(x + curva, y + j, 2, 1, s.punte && Math.abs(j) > a - (s.punteLunghe || 3) ? s.punte : s.legno);
      if (s.filo && Math.abs(j) > 2 && Math.abs(j) < 8) p.rett(x + curva + 1, y + j, 1, 1, s.filo);
    }
    if (s.impugnatura) p.rett(x + 2, y - 3, 2, 7, s.impugnatura);
    if (s.punte) for (const j of [-a, a]) p.rett(x - 4 - Math.round(corda / 5), y + j, 2, 1, s.punte);
    if (s.moneta) moneta(p, x + 3.5, y, 3.2, s.moneta);
  });
  // carrucole [ferro, ombra, perno]: una ruota per capo, con la fune che ci passa sopra
  if (s.carrucole) t.pezzo(NERO, p => { const [ferro, ombra, perno] = s.carrucole; for (const j of [-a - 1, a + 1]) { const X = x - 3 - Math.round(corda / 5), Y = y + j; p.ellisse(X, Y, 3.4, 3.4, ombra); p.ellisse(X, Y, 2.4, 2.4, ferro); p.rett(X, Y, 1, 1, perno); } });
  if (s.chicchi) t.pezzo(NERO, p => {        // chicchi di grandine gelati sul legno
    const [c, luce] = s.chicchi; for (const [j, r] of [[-a, 2.2], [-6, 1.5], [6, 1.5], [a, 2.2]]) { const X = x + Math.round(5 * (1 - (j / a) ** 2)) - 2 - Math.round(corda / 5 * Math.abs(j) / a); p.ellisse(X, y + j, r, r, c); p.rett(X - 1, y + j - 1, 1, 1, luce); }
  });
  if (s.caricatore) t.pezzo(NERO, p => {     // la cassetta delle frecce sopra all'impugnatura, con le punte che aspettano
    const [c, ombra, ferro] = s.caricatore; p.rett(x - 3, y - 8, 9, 6, c); p.rett(x - 3, y - 3, 9, 1, ombra); p.rett(x - 1, y - 8, 1, 6, ombra);
    for (const h of [-7, -5]) p.rett(x + 6, y + h, 3, 1, ferro);
  });
  if (s.nastro) t.pezzo(NERO, p => {         // una striscia di stoffa annodata al legno, con due code
    const [c, ombra] = s.nastro; p.linea(x + 2, y + 6, x + 7, y + 8, c, 3); p.linea(x + 7, y + 8, x + 8, y + 13, c, 2); p.linea(x + 2, y + 7, x + 4, y + 13, ombra, 2); p.rett(x, y + 5, 4, 3, c);
  });
  if (s.fede) t.pezzo(NERO, p => {           // un anello da matrimonio appeso a un filo, davanti al legno
    const [oro, luce] = s.fede, a = x + 8, b = y - 5; p.linea(x + 3, y - 9, a, b - 4, '#c8c0d8'); p.rett(a - 1, b - 3, 3, 1, luce); p.rett(a - 1, b + 3, 3, 1, oro); for (const [u, v] of [[-3, -1], [2, -1]]) p.rett(a + u, b + v, 2, 3, oro); for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) p.punto(a + u, b + v, oro);
  });
  if (s.fila) for (const [i, j] of [-9, -5, 5, 9].entries()) t.pezzo(NERO, p => {   // quattro frecce in colonna, già puntate. La prima è di un altro
    const [asta, ferro, prima] = s.fila, c = i ? ferro : prima; p.rett(x - 3, y + j, 10, 1, i ? asta : prima); p.rett(x + 6, y + j - 1, 2, 3, c); p.rett(x + 8, y + j, 1, 1, c);
  });
  const punta = x - 3 - Math.round(corda / 5);
  if (s.fune) { t.linea(punta - 1, y - a, tira - 1, y, s.fune); t.linea(tira - 1, y, punta - 1, y + a, s.fune); }   // la corda è grossa, a due capi
  t.linea(punta, y - a, tira, y, s.corda || '#e8e4d8');
  t.linea(tira, y, punta, y + a, s.corda || '#e8e4d8');
  if (conFreccia) {
    t.linea(tira, y, x + 7, y, '#f2e6c4');
    t.rett(x + 7, y - 1, 2, 3, s.dardo || '#ffffff');
  }
}

const p2 = (t, x, y, c) => t.rett(x, y, 2, 2, c);
// Un cappello a tesa larga, con un nastro e qualcosa infilato sopra
function faldaLarga(t, x, y, s) {
  if (s.rami) for (const [u, v] of [[-1, -1], [1, 1]]) t.pezzo(NERO, p => {
    const [legno, punta] = s.rami, X = x + (u < 0 ? -4 : 3);
    p.linea(X, y - 9, X + u * 4, y - 15, legno, 2); p.linea(X + u * 4, y - 15, X + u * 3, y - 20, legno); p.linea(X + u * 3, y - 14, X + u * 9, y - 17, legno);
    for (const [a, b] of [[4, -15], [3, -20], [9, -17], [7, -15]]) p.rett(X + u * a - 1, y + b - 1, 2, 2, punta);
  });
  if (s.falda) t.pezzo(NERO, p => {
    const [c, ombra, nastro, sopra] = s.falda;
    p.poligono([[x - 6, y - 5], [x - 5, y - 11], [x - 1, y - 13], [x + 4, y - 11], [x + 6, y - 5]], c); p.poligono([[x - 6, y - 5], [x - 5, y - 11], [x - 2, y - 12], [x - 2, y - 5]], ombra);
    p.rett(x - 6, y - 7, 12, 2, nastro); p.poligono([[x - 12, y - 3], [x - 8, y - 6], [x + 8, y - 6], [x + 12, y - 4], [x + 6, y - 4], [x - 6, y - 4]], c); p.linea(x - 11, y - 3, x - 5, y - 4, ombra);
    p.ellisse(x + 4, y - 8, 2, 2, sopra); p.punto(x + 4, y - 8, '#fff6d0');
  });
}
// Il tetto del pozzo, portato come un cappello: tegole, la trave in cima, e un soldo appeso alla gronda. occhialini: tondi, sotto alla tettoia
function tettoia(t, x, y, s, chiusi) {
  const [c, ombra, luce, trave, soldo] = s.tetto;
  if (s.occhialini) t.pezzo(null, p => {
    p.rett(x - 3, y, 2, 1, s.occhialini); for (const d of [0, 4]) { p.rett(x + d - 1, y - 1, 4, 4, s.occhialini); p.rett(x + d, y, 2, 2, chiusi ? s.pelleOmbra : s.lenti || '#eafcff'); if (!chiusi) p.rett(x + d + 1, y, 1, 2, NERO); }
    p.rett(x + 1, y + 4, 4, 1, s.pelleOmbra); p.punto(x - 1, y + 3, s.pelleOmbra);
  });
  t.pezzo(NERO, p => { p.rett(x + 13, y - 4, 1, 9, trave); p.ellisse(x + 13.5, y + 7, 2.4, 2.4, soldo); p.punto(x + 13, y + 6, '#fff6d0'); });
  t.pezzo(NERO, p => {
    p.poligono([[x - 14, y - 3], [x - 1, y - 17], [x + 2, y - 17], [x + 16, y - 3]], c); p.poligono([[x - 14, y - 3], [x - 1, y - 17], [x, y - 17], [x - 5, y - 3]], ombra);
    for (const [r, v] of [[0, -13], [1, -10], [2, -7], [3, -4]]) { const l = v + 17; p.linea(x - l + 0.5, y + v, x + 1 + l, y + v, ombra); for (let i = -l + 2 + r % 2 * 2; i < l; i += 4) { p.rett(x + i, y + v - 2, 1, 2, ombra); if (i > -2) p.rett(x + i + 1, y + v - 2, 2, 1, luce); } }
    p.rett(x - 15, y - 4, 32, 2, trave); p.rett(x - 15, y - 4, 32, 1, luce); p.rett(x - 3, y - 19, 7, 3, trave); p.rett(x - 3, y - 19, 7, 1, luce);
    if (s.muschioTetto) { p.poligono([[x - 11, y - 6], [x - 7, y - 10], [x - 4, y - 8], [x - 3, y - 5], [x - 9, y - 4]], s.muschioTetto); p.rett(x + 6, y - 13, 3, 2, s.muschioTetto); p.rett(x - 9, y - 3, 1, 4, s.muschioTetto); }
  });
}
function testa(t, x, y, s, chiusi) {
  if (s.faccia === 'vuota') {                 // un cappuccio con dentro solo due occhi
    t.pezzo(NERO, p => {
      p.poligono([[x - 8, y + 8], [x - 8, y - 3], [x - 4, y - 9], [x + 3, y - 9], [x + 8, y - 3], [x + 7, y + 5], [x + 2, y + 8]], s.veste);
      p.linea(x - 7, y + 7, x - 7, y - 2, s.vesteOmbra, 2);
      p.linea(x - 3, y - 8, x + 3, y - 8, s.vesteLuce);
      p.ellisse(x + 2, y, 5, 6, '#171527');
      if (!chiusi) { p.rett(x + 1, y - 1, 2, 3, s.occhi); p.rett(x + 5, y - 1, 2, 3, s.occhi); }
      else { p.rett(x + 1, y + 1, 2, 1, s.occhi); p.rett(x + 5, y + 1, 2, 1, s.occhi); }
    });
    return;
  }
  if (s.faccia === 'vetro') {                 // un viso sfaccettato: mezza faccia in luce, mezza in ombra
    if (s.lunga) t.pezzo(NERO, p => {
      p.poligono([[x - 6, y - 4], [x - 1, y - 4], [x - 2, y + 12], [x - 7, y + 17], [x - 11, y + 13]], s.chioma);
      p.linea(x - 7, y - 1, x - 8, y + 13, s.chiomaLuce);
    });
    t.pezzo(NERO, p => {
      p.poligono([[x - 5, y - 5], [x + 5, y - 5], [x + 7, y], [x + 4, y + 6], [x - 2, y + 6], [x - 6, y + 1]], s.pelle);
      p.poligono([[x - 5, y - 2], [x - 1, y - 2], [x - 1, y + 6], [x - 2, y + 6], [x - 6, y + 1]], s.pelleOmbra);
      p.linea(x + 5, y - 1, x + 4, y + 4, '#ffffff');
      if (chiusi) p.rett(x, y + 1, 6, 1, s.occhi);
      else { p.rett(x + 1, y, 1, 3, s.occhi); p.rett(x + 4, y, 1, 3, s.occhi); }
      p.poligono([[x - 7, y + 4], [x - 7, y - 4], [x - 3, y - 7], [x + 4, y - 7], [x + 6, y - 2], [x + 1, y - 3], [x - 2, y - 2], [x - 3, y + 4]], s.chioma);
      p.linea(x - 2, y - 6, x + 3, y - 6, s.chiomaLuce);
    });
    if (s.cuffia) t.pezzo(NERO, p => { p.poligono([[x - 7, y - 2], [x - 8, y - 6], [x - 4, y - 10], [x + 3, y - 9], [x + 5, y - 6], [x - 2, y - 6]], s.cuffia); p.linea(x - 6, y - 4, x + 3, y - 7, s.vesteLuce); });
    if (s.guglie) t.pezzo(NERO, p => {        // la corona: schegge alte, una diversa dall'altra
      for (const [a, h, l] of [[-7, 4, 3], [-4, 6, 3], [0, 8, 4], [4, 5, 3], [7, 3, 2]]) { p.poligono([[x + a - l / 2, y - 5], [x + a, y - 6 - h], [x + a + l / 2 + 1, y - 5]], s.guglie); p.linea(x + a - 1, y - 6, x + a, y - 5 - h * 0.7, s.guglieOmbra); }
      p.rett(x - 8, y - 6, 16, 2, s.cinta); p.rett(x, y - 8, 2, 3, s.gemma);
    });
    if (s.cappello) t.pezzo(NERO, p => {
      p.ellisse(x - 1, y - 7, 8, 3, s.cappello); p.rett(x - 7, y - 6, 13, 2, s.cappelloOmbra);
      p.poligono([[x - 5, y - 8], [x - 12, y - 12], [x - 11, y - 7], [x - 6, y - 5]], s.piuma);
    });
    return;
  }
  if (s.faccia === 'celata') {                // un elmo chiuso, e dentro nessuno
    t.pezzo(NERO, p => { p.poligono([[x - 3, y - 7], [x - 9, y - 12], [x - 13, y - 6], [x - 11, y + 3], [x - 7, y - 2]], s.cresta); p.linea(x - 5, y - 8, x - 11, y - 5, s.crestaLuce, 2); });
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 7, y - 4], [x - 3, y - 8], [x + 3, y - 8], [x + 7, y - 3], [x + 9, y + 2], [x + 5, y + 7]], s.veste);
      p.rett(x - 7, y - 3, 3, 9, s.vesteOmbra);
      p.linea(x - 2, y - 7, x + 4, y - 6, s.vesteLuce);
      p.poligono([[x - 2, y - 3], [x + 7, y - 2], [x + 8, y], [x - 2, y]], '#10182a');
      if (!chiusi) p.rett(x + 3, y - 2, 1, 1, '#dcf6fc');
      for (const d of [0, 3, 6]) p.rett(x + d, y + 3, 1, 3, s.vesteOmbra);
      p.rett(x - 3, y + 1, 11, 1, s.vesteLuce);
    });
    return;
  }
  if (s.faccia === 'mastro') {                // pelato, occhiali tondi alzati e baffi grandi
    t.pezzo(NERO, p => {
      p.ellisse(x, y, 7, 7, s.pelle); p.rett(x - 7, y - 2, 3, 7, s.pelleOmbra); p.rett(x - 1, y - 6, 4, 1, '#f4c8a0');
      p.rett(x - 7, y - 1, 14, 2, '#5c3c2c');
      for (const d of [1, 6]) { p.ellisse(x + d, y, 2, 2, '#e0b45a'); p.rett(x + d - 1, y - 1, 2, 3, chiusi ? '#5c3c2c' : s.occhi); }
      p.poligono([[x - 5, y + 3], [x + 8, y + 3], [x + 10, y + 7], [x + 6, y + 7], [x + 4, y + 11], [x - 3, y + 11], [x - 6, y + 7]], s.baffi);
      p.linea(x - 4, y + 6, x - 2, y + 10, s.baffiOmbra, 2); p.rett(x + 2, y + 6, 4, 1, s.baffiOmbra);
    });
    if (s.cilindro) t.pezzo(NERO, p => {
      const [c, ombra, nastro] = s.cilindro;
      p.poligono([[x - 6, y - 5], [x - 7, y - 12], [x + 6, y - 12], [x + 5, y - 5]], c); p.rett(x - 6, y - 12, 3, 7, ombra);
      p.rett(x - 9, y - 6, 18, 2, c); p.rett(x - 6, y - 9, 12, 2, nastro); p.ellisse(x + 3, y - 8, 2, 2, '#fff6dc');
    });
    return;
  }
  if (s.faccia === 'pietra') {
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 8, y - 4], [x - 5, y - 8], [x + 5, y - 8], [x + 7, y - 4], [x + 7, y + 6]], s.pelle);
      p.rett(x - 7, y - 3, 3, 9, s.pelleOmbra);
      p.rett(x - 2, y - 3, 9, 2, s.pelleOmbra);         // la fronte sporge sugli occhi
      if (chiusi) p.rett(x, y, 6, 1, NERO);
      else { p.rett(x, y - 1, 2, 3, s.occhi); p.rett(x + 4, y - 1, 2, 3, s.occhi); }
      p.rett(x + 1, y + 4, 5, 1, s.pelleOmbra);
      p.linea(x - 4, y - 5, x - 2, y + 1, s.vesteOmbra);  // una crepa
      p.poligono([[x - 8, y - 4], [x - 6, y - 9], [x + 3, y - 10], [x + 5, y - 7], [x + 1, y - 6], [x - 3, y - 7], [x - 5, y - 2]], s.muschio);
      p.rett(x - 5, y - 9, 6, 1, s.muschioLuce);
    });
    return;
  }
  if (s.faccia === 'galea') {
    t.pezzo(NERO, p => {
      p.poligono([[x - 9, y - 1], [x - 10, y - 8], [x - 4, y - 14], [x + 4, y - 14], [x + 8, y - 9], [x + 3, y - 8], [x - 4, y - 7]], s.cresta);
      for (let i = -7; i < 6; i += 3) p.linea(x + i, y - 12 + Math.abs(i) / 3, x + i * 0.8, y - 8, s.crestaLuce);
    });
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 8, y - 3], [x - 4, y - 8], [x + 4, y - 8], [x + 7, y - 4], [x + 7, y + 6]], s.elmo);
      p.rett(x - 7, y - 3, 3, 9, s.elmoOmbra);
      p.rett(x - 3, y - 8, 7, 1, s.elmoLuce);
      p.rett(x - 9, y - 3, 19, 2, s.elmoLuce);           // la tesa
      p.rett(x - 1, y, 8, 5, '#241a22');
      if (!chiusi) { p.rett(x + 1, y + 1, 1, 2, s.occhi); p.rett(x + 5, y + 1, 1, 2, s.occhi); }
      p.rett(x + 3, y, 1, 5, s.elmoOmbra); p.rett(x - 1, y + 5, 8, 1, s.elmoOmbra);
    });
    return;
  }
  if (s.faccia === 'macchina') {
    t.pezzo(NERO, p => {
      if (s.camino) for (const [a, h] of [[-6, 4], [-1, 2]]) { p.rett(x + a, y - 7 - h, 3, h, s.pelleOmbra); p.rett(x + a - 1, y - 8 - h, 5, 2, s.pelle); }
      p.rett(x - 7, y - 7, 14, 13, s.veste);
      p.rett(x - 7, y - 7, 4, 13, s.vesteOmbra);
      p.rett(x - 7, y - 7, 14, 2, s.vesteLuce);
      p.rett(x - 2, y - 3, 9, 4, '#241318');
      if (!chiusi) { p.rett(x - 1, y - 2, 3, 2, s.occhi); p.rett(x + 4, y - 2, 3, 2, s.occhi); }
      p.rett(x - 2, y + 3, 9, 1, s.vesteOmbra);
      p.rett(x - 5, y - 1, 2, 2, s.cinta);
      if (s.corna) { p.poligono([[x - 7, y - 3], [x - 12, y - 8], [x - 11, y - 12], [x - 6, y - 7]], s.pelle); p.poligono([[x + 5, y - 6], [x + 10, y - 11], [x + 8, y - 13], [x + 3, y - 8]], s.pelle); }
    });
    return;
  }
  if (s.faccia === 'saldatore') {            // un uomo grosso, con la maschera di ferro e la barba di brace
    t.pezzo(NERO, p => {
      p.ellisse(x, y, 7, 7, s.pelle);
      p.rett(x - 7, y - 3, 4, 7, s.pelleOmbra);
      p.rett(x - 7, y - 7, 13, 4, s.cinta);
      p.rett(x - 2, y - 5, 9, 8, s.cinta);
      p.rett(x - 2, y - 5, 9, 1, s.ferro);
      p.rett(x, y - 2, 7, 3, '#241318');
      if (!chiusi) p.rett(x + 1, y - 1, 5, 1, s.occhi);
      p.poligono([[x - 4, y + 3], [x + 7, y + 3], [x + 6, y + 8], [x + 2, y + 12], [x - 2, y + 8]], '#b8481f');
      p.linea(x + 1, y + 4, x + 2, y + 10, '#ff9a4a', 2);
    });
    return;
  }
  if (s.faccia === 'elmo') {
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 7, y - 4], [x - 3, y - 8], [x + 4, y - 8], [x + 7, y - 4], [x + 7, y + 6]], s.veste);
      p.rett(x - 7, y - 3, 3, 9, s.vesteOmbra);
      p.linea(x - 3, y - 7, x + 4, y - 7, s.vesteLuce);
      p.rett(x - 1, y - 1, 8, 3, '#141526');
      p.rett(x + 2, y - 5, 2, 11, s.cinta);
      if (!chiusi) { p.rett(x, y, 2, 1, s.occhi); p.rett(x + 5, y, 2, 1, s.occhi); }
      p.poligono([[x - 6, y - 5], [x - 11, y - 9], [x - 10, y - 13], [x - 4, y - 8]], '#d8d2c0');
      p.poligono([[x + 5, y - 6], [x + 9, y - 10], [x + 8, y - 13], [x + 3, y - 8]], '#d8d2c0');
    });
    return;
  }
  if (s.faccia === 'bruta') {
    t.pezzo(NERO, p => {
      p.ellisse(x + 1, y + 1, 6, 6, s.pelle);
      p.rett(x - 2, y + 3, 9, 4, s.pelle);
      p.rett(x - 5, y - 2, 3, 6, s.pelleOmbra);
      p.rett(x - 1, y - 2, 8, 2, s.pelleOmbra);
      if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO);
      else { p.rett(x + 1, y, 2, 2, s.occhi); p.rett(x + 5, y, 2, 2, s.occhi); }
      p.rett(x, y + 5, 7, 1, NERO);
      p.rett(x + 1, y + 3, 1, 2, '#f2ecd8'); p.rett(x + 5, y + 3, 1, 2, '#f2ecd8');
      p.rett(x - 3, y - 6, 6, 2, s.veste);
    });
    return;
  }
  if (s.ossa || s.teschio) {
    t.pezzo(NERO, p => {
      p.ellisse(x, y - 1, 6, 6, s.pelle);
      p.rett(x - 3, y + 3, 8, 4, s.pelle);
      p.rett(x - 6, y - 2, 2, 4, s.pelleOmbra);
      p.rett(x - 3, y + 5, 7, 1, s.pelleOmbra);
      for (let i = -2; i < 5; i += 2) p.punto(x + i, y + 5, NERO);
      p.rett(x, y - 1, 2, 3, NERO); p.rett(x + 4, y - 1, 2, 3, NERO);
      p.punto(x + 1, y, s.occhi); p.punto(x + 4, y, s.occhi);
      p.punto(x + 3, y + 2, NERO);
    });
    if (s.cappuccio) t.pezzo(NERO, p => {
      p.poligono([[x - 8, y + 8], [x - 8, y - 4], [x - 3, y - 9], [x + 4, y - 8], [x + 7, y - 4], [x + 2, y - 5], [x - 2, y - 2], [x - 3, y + 8]], s.veste);
      p.linea(x - 7, y + 7, x - 7, y - 3, s.vesteOmbra, 2);
      p.linea(x - 2, y - 7, x + 5, y - 6, s.vesteLuce);
    });
    if (s.corona) t.pezzo(NERO, p => {
      p.poligono([[x - 7, y - 4], [x - 8, y - 11], [x - 4, y - 7], [x, y - 12], [x + 4, y - 7], [x + 8, y - 11], [x + 7, y - 4]], s.corona);
      p.rett(x - 6, y - 5, 13, 1, '#b8861f');
      p.rett(x - 1, y - 7, 2, 2, '#e0482a');
    });
    return;
  }
  if (s.sacco) {                              // un sacco di tela legato al collo, con la bocca cucita
    const [c, ombra, buio, luce] = s.sacco;
    t.pezzo(NERO, p => {
      p.poligono([[x - 6, y - 5], [x + 5, y - 6], [x + 7, y], [x + 5, y + 6], [x - 4, y + 6], [x - 7, y + 1]], c); p.poligono([[x - 6, y - 5], [x - 3, y - 5], [x - 3, y + 6], [x - 4, y + 6], [x - 7, y + 1]], ombra);
      for (const [u, v] of [[-1, -4], [3, -5], [5, 2]]) p.punto(x + u, y + v, ombra);
      if (chiusi) { p.rett(x, y - 1, 3, 1, buio); p.rett(x + 4, y - 1, 3, 1, buio); }
      else { p.poligono([[x - 1, y - 3], [x + 2, y - 1], [x + 2, y + 1], [x - 1, y]], buio); p.poligono([[x + 7, y - 3], [x + 4, y - 1], [x + 4, y + 1], [x + 7, y]], buio); p.punto(x + 1, y - 1, luce); p.punto(x + 5, y - 1, luce); }
      p.linea(x - 1, y + 4, x + 5, y + 3, buio); for (const u of [0, 2, 4]) p.linea(x + u, y + 2, x + u, y + 5, buio);
    });
    t.pezzo(NERO, p => { for (let i = -5; i < 6; i += 3) p.poligono([[x + i - 1, y + 6], [x + i + 2, y + 6], [x + i + (i < 0 ? -1 : 2), y + 10]], i % 2 ? s.paglia[0] : s.paglia[1]); p.rett(x - 4, y + 6, 9, 1, buio); });
    faldaLarga(t, x, y, s);
    return;
  }
  if (s.lunghi) t.pezzo(NERO, p => {
    p.poligono([[x - 6, y - 4], [x - 2, y - 4], [x - 2, y + 9], [x - 6, y + 13], [x - 9, y + 10]], s.capelli);
    p.linea(x - 7, y + 1, x - 7, y + 9, s.capelliLuce);
  });
  t.pezzo(NERO, p => {
    p.ellisse(x, y, 6, 6, s.pelle);
    p.rett(x - 3, y + 4, 7, 2, s.pelleOmbra);
    if (s.calvo || s.lisci || s.pelata) return;            // i capelli, se ci sono, li mette visoTribunale
    p.rett(x - 6, y - 6, 12, 5, s.capelli);
    p.rett(x - 4, y - 7, 9, 2, s.capelli);
    p.rett(x - 6, y - 2, 4, 5, s.capelli);
    p.rett(x + 4, y - 3, 2, 2, s.capelli);
    p.rett(x - 2, y - 6, 6, 1, s.capelliLuce);
    if (!s.lunghi) { p.punto(x - 5, y - 8, s.capelli); p.punto(x + 2, y - 8, s.capelli); p.rett(x + 4, y - 7, 2, 2, s.capelli); }
    if (s.fascia) { p.rett(x - 6, y - 4, 12, 2, s.fascia); p.punto(x + 3, y - 4, '#5fd0c0'); }
    if (s.occhialoni) { const [cinghia, bordo, lente] = s.occhialoni; p.rett(x - 6, y - 4, 12, 2, cinghia); for (const d of [0, 4]) { p.rett(x + d - 1, y - 5, 4, 4, bordo); p.rett(x + d, y - 4, 2, 2, lente); } }
    if (s.fuliggine) p.rett(x - 1, y + 1, 2, 2, s.fuliggine);
    if (s.barba) {
      p.poligono([[x - 5, y + 2], [x - 1, y + 4], [x + 6, y + 3], [x + 6, y + 6], [x + 3, y + 10], [x - 1, y + 10], [x - 5, y + 6]], s.barba);
      p.rett(x + 1, y + 3, 5, 1, s.barbaLuce); p.linea(x + 1, y + 6, x + 2, y + 8, s.barbaLuce); p.rett(x + 2, y + 5, 3, 1, s.pelleOmbra);
    }
    if (s.alloro) for (let i = 0; i < 6; i++) { p.rett(x - 6 + i * 2, y - 4 - i % 2, 2, 2, i % 2 ? s.alloroLuce : s.alloro); }
    if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO);
    else { p.rett(x + 1, y, 1, 3, NERO); p.rett(x + 4, y, 1, 3, NERO); }
  });
  if (s.lisci || s.calvo || s.anonimo || s.buioViso || s.ghigno) visoTribunale(t, x, y, s, chiusi);
  if (s.guancia) p2(t, x + 3, y + 3, s.guancia);
  if (s.sorriso) t.pezzo(null, p => {         // gli occhi strizzati e un sorriso troppo largo, che resta anche mentre cadono
    p.rett(x, y - 1, 6, 4, s.pelle);
    for (const d of [0, 4]) { p.rett(x + d, y, 3, 1, NERO); if (!chiusi) { p.punto(x + d - 1, y + 1, NERO); p.punto(x + d + 2, y + 1, NERO); } }
    p.rett(x - 1, y + 3, 7, 1, s.sorriso); p.rett(x, y + 4, 6, 1, '#ffffff'); p.rett(x + 1, y + 5, 4, 1, s.sorriso); p.rett(x - 2, y + 2, 1, 1, s.sorriso); p.rett(x + 6, y + 2, 1, 1, s.sorriso);
  });
  if (s.crocchia) t.pezzo(NERO, p => { p.ellisse(x - 7, y - 6, 4, 4, s.capelli); p.rett(x - 9, y - 9, 3, 1, s.capelliLuce); p.linea(x - 12, y - 9, x - 3, y - 4, s.crocchia, 1); });
  if (s.lacrima && !chiusi) t.pezzo(null, p => { p.rett(x + 5, y + 2, 1, 3, s.lacrima); });
  if (s.viso) t.pezzo(NERO, p => {            // bianca, con le fessure degli occhi e la bocca disegnata
    const [c, ombra, bocca, allegra] = s.viso;
    p.poligono([[x - 3, y - 4], [x + 6, y - 4], [x + 7, y + 1], [x + 4, y + 6], [x, y + 6], [x - 3, y + 2]], c);
    p.linea(x - 3, y - 3, x - 2, y + 2, ombra); p.linea(x - 2, y + 3, x, y + 6, ombra);
    if (chiusi) p.rett(x, y - 1, 6, 1, NERO);
    else { p.poligono([[x - 1, y - 2], [x + 2, y - 1], [x + 2, y + 1], [x - 1, y]], NERO); p.poligono([[x + 4, y - 1], [x + 7, y - 2], [x + 6, y], [x + 4, y + 1]], NERO); }
    p.linea(x + 1, y + 4, x + 4, y + 4, bocca); for (const a of [0, 5]) p.punto(x + a, y + (allegra ? 3 : 5), bocca);
  });
  if (s.maglia) t.pezzo(NERO, p => {          // una rete di ferro, e dietro non si vede chi c'è
    const [c, luce, fondo] = s.maglia;
    p.poligono([[x - 6, y - 6], [x + 3, y - 7], [x + 7, y - 3], [x + 8, y + 3], [x + 4, y + 8], [x - 5, y + 6]], fondo);
    for (let i = -4; i < 8; i += 3) p.linea(x + i, y - 6, x + i + 1, y + 6, c);
    for (let j = -4; j < 6; j += 3) p.linea(x - 4, y + j, x + 7, y + j, c);
    p.linea(x - 5, y - 6, x + 3, y - 7, luce); p.linea(x + 3, y - 7, x + 7, y - 3, luce);
    p.poligono([[x - 7, y - 6], [x - 3, y - 7], [x - 3, y + 7], [x - 8, y + 5]], s.veste); p.linea(x - 7, y - 4, x - 7, y + 4, s.vesteOmbra);
    if (!chiusi) { p.rett(x + 1, y, 1, 2, '#ffffff'); p.rett(x + 5, y, 1, 2, '#ffffff'); }
  });
  if (s.pennacchio) t.pezzo(NERO, p => { p.poligono([[x - 3, y - 7], [x - 5, y - 13], [x - 12, y - 14], [x - 14, y - 8], [x - 9, y - 10], [x - 7, y - 6]], s.pennacchio[0]); p.linea(x - 5, y - 9, x - 11, y - 12, s.pennacchio[1], 2); });
  if (s.coppola) t.pezzo(NERO, p => {
    const [c, ombra, orlo] = s.coppola;
    p.poligono([[x - 7, y - 4], [x - 8, y - 8], [x - 3, y - 11], [x + 4, y - 10], [x + 6, y - 5]], c); p.linea(x - 7, y - 5, x - 6, y - 8, ombra, 2);
    p.rett(x - 7, y - 6, 13, 2, orlo); p.poligono([[x + 3, y - 5], [x + 10, y - 4], [x + 9, y - 3], [x + 3, y - 3]], ombra);
  });
  if (s.tuba) t.pezzo(NERO, p => {
    const [c, ombra, nastro] = s.tuba;
    p.poligono([[x - 6, y - 5], [x - 7, y - 12], [x + 7, y - 12], [x + 5, y - 5]], c); p.linea(x - 5, y - 6, x - 6, y - 11, ombra, 3); p.linea(x + 3, y - 10, x + 4, y - 11, '#5c4c68');
    p.rett(x - 10, y - 6, 20, 2, c); p.rett(x - 9, y - 6, 18, 1, '#5c4c68'); p.rett(x - 6, y - 9, 12, 2, nastro); p.ellisse(x + 3, y - 8, 2, 2, s.cinta);
  });
  if (s.punta) t.pezzo(NERO, p => {
    const [c, ombra, stella] = s.punta;
    p.poligono([[x - 7, y - 5], [x - 5, y - 9], [x - 9, y - 12], [x - 1, y - 12], [x + 6, y - 5]], c);
    p.poligono([[x - 7, y - 5], [x - 5, y - 9], [x - 9, y - 12], [x - 4, y - 11], [x - 3, y - 5]], ombra);
    p.rett(x - 9, y - 6, 18, 2, c); p.rett(x - 9, y - 5, 18, 1, stella);
    p.rett(x, y - 10, 1, 3, stella); p.rett(x - 1, y - 9, 3, 1, stella); p.punto(x - 4, y - 11, stella);
  });
  if (s.falce) t.pezzo(NERO, p => {           // una mezzaluna tra i capelli, con le punte in su
    p.ellisse(x, y - 8, 7, 4, s.falce);
    p.ellisse(x, y - 11, 5, 4, null);
    p.rett(x - 6, y - 6, 12, 2, s.falceOmbra);
    p.rett(x, y - 11, 1, 3, s.stelle); p.rett(x - 1, y - 10, 3, 1, s.stelle);
  });
  if (s.parrucca) t.pezzo(NERO, p => {        // riccioli a rotoli, uno sotto all'altro
    const [c, ombra, luce] = s.parrucca, rotolo = (X, Y, l) => { p.rett(X, Y, l, 3, c); p.rett(X, Y + 2, l, 1, ombra); p.rett(X, Y, 1, 2, ombra); p.rett(X + 1, Y, l - 2, 1, luce); };
    p.poligono([[x - 7, y - 2], [x - 8, y - 6], [x - 4, y - 10], [x + 3, y - 10], [x + 7, y - 6], [x + 7, y - 3], [x + 3, y - 4], [x - 3, y - 3]], c);
    p.linea(x - 3, y - 9, x + 3, y - 9, luce); p.linea(x - 5, y - 5, x + 5, y - 6, ombra); p.linea(x, y - 9, x, y - 5, ombra);
    for (let i = 0; i < (s.lunga ? 6 : 3); i++) rotolo(x - 9 - (s.lunga && i > 1 ? 1 : 0), y - 3 + i * 3, s.lunga ? 7 : 5);
    if (s.lunga) for (let i = 0; i < 6; i++) rotolo(x + 6, y - 4 + i * 3, 5);
    else p.rett(x - 10, y + 7, 3, 4, ombra);
  });
  if (s.benda) t.pezzo(NERO, p => {
    p.poligono([[x - 6, y], [x - 12, y - 3], [x - 15, y], [x - 11, y + 1], [x - 14, y + 5], [x - 10, y + 5], [x - 6, y + 2]], s.benda[1]); p.linea(x - 7, y, x - 12, y - 2, s.benda[0]);
    p.rett(x - 6, y - 1, 13, 3, s.benda[0]); p.rett(x - 6, y + 1, 13, 1, s.benda[1]);
  });
  if (s.benda) { t.pezzo(NERO, p => { p.poligono([[x - 6, y - 5], [x - 2, y - 8], [x + 5, y - 7], [x + 6, y - 3], [x + 2, y - 4], [x - 2, y - 2], [x - 3, y + 7], [x - 7, y + 9]], s.capelli); p.linea(x - 5, y - 4, x - 5, y + 6, s.capelliLuce); p.linea(x - 2, y - 7, x + 3, y - 6, s.capelliLuce); }); p2(t, x + 3, y + 4, '#8c3a34'); }
  if (s.baffoni) t.pezzo(null, p => { p.rett(x, y + 3, 7, 2, s.baffoni); p.punto(x - 1, y + 5, s.baffoni); p.punto(x + 7, y + 2, s.baffoni); });
  if (s.lucerna) t.pezzo(NERO, p => {         // il cappello a due punte, con la coccarda e il pennacchio
    const [c, ombra, orlo, piuma] = s.lucerna;
    p.poligono([[x - 4, y - 8], [x - 8, y - 12], [x - 14, y - 11], [x - 13, y - 6], [x - 8, y - 5]], piuma); p.linea(x - 6, y - 9, x - 12, y - 9, '#e8746a');
    p.poligono([[x - 11, y - 2], [x - 8, y - 8], [x, y - 12], [x + 7, y - 9], [x + 11, y - 2], [x + 5, y - 4], [x - 5, y - 4]], c); p.poligono([[x - 11, y - 2], [x - 8, y - 8], [x - 5, y - 8], [x - 5, y - 4]], ombra);
    p.linea(x - 10, y - 3, x - 5, y - 5, orlo); p.linea(x - 5, y - 5, x + 5, y - 5, orlo); p.linea(x + 5, y - 5, x + 10, y - 3, orlo); p.ellisse(x + 3, y - 8, 2, 2, orlo); p.rett(x + 3, y - 8, 1, 1, piuma);
  });
  if (s.cappa) t.pezzo(NERO, p => {           // chiuso fino alle spalle: restano due buchi
    const [c, ombra, luce] = s.cappa;
    p.poligono([[x - 9, y + 11], [x - 8, y - 3], [x - 5, y - 8], [x, y - 10], [x + 5, y - 7], [x + 8, y - 1], [x + 8, y + 7], [x + 5, y + 12], [x - 2, y + 9]], c);
    p.linea(x - 7, y + 9, x - 7, y - 2, ombra, 3); p.linea(x - 2, y - 8, x + 4, y - 7, luce); p.linea(x + 7, y, x + 7, y + 6, luce);
    if (chiusi) p.rett(x, y + 1, 7, 1, ombra); else for (const d of [0, 5]) { p.rett(x + d, y - 1, 3, 3, NERO); p.rett(x + d + 1, y, 1, 1, s.occhi); }
    p.linea(x + 3, y + 5, x + 3, y + 9, ombra);
  });
  if (s.bavaglio) t.pezzo(NERO, p => { p.poligono([[x - 4, y + 3], [x + 6, y + 2], [x + 6, y + 6], [x - 4, y + 7]], s.bavaglio[0]); p.linea(x - 3, y + 6, x + 5, y + 5, s.bavaglio[1]); });
  if (s.cappuccio) t.pezzo(NERO, p => {
    p.poligono([[x - 8, y + 8], [x - 8, y - 4], [x - 4, y - 9], [x + 3, y - 9], [x + 7, y - 5], [x + 7, y - 3], [x + 2, y - 5], [x - 2, y - 3], [x - 4, y + 2], [x - 4, y + 8]], s.veste);
    p.linea(x - 7, y + 7, x - 7, y - 3, s.vesteOmbra, 2);
    p.linea(x - 3, y - 8, x + 4, y - 7, s.vesteLuce);
  });
  if (s.pianto && !chiusi) t.pezzo(null, p => { p.rett(x + 1, y + 3, 1, 2, s.pianto); p.rett(x + 4, y + 3, 1, 3, s.pianto); });
  if (s.velo) t.pezzo(NERO, p => {            // cade dietro, fino ai fianchi, e davanti lascia scoperto solo il viso
    const [c, ombra, luce, orlo] = s.velo;
    p.poligono([[x + 6, y - 5], [x + 3, y - 9], [x - 3, y - 10], [x - 8, y - 6], [x - 10, y + 2], [x - 12, y + 13], [x - 15, y + 24], [x - 9, y + 22], [x - 6, y + 25], [x - 4, y + 10], [x - 4, y - 1], [x, y - 4]], c);
    p.poligono([[x - 8, y - 5], [x - 10, y + 2], [x - 12, y + 13], [x - 15, y + 24], [x - 12, y + 23], [x - 9, y + 12], [x - 7, y + 2]], ombra);
    p.linea(x - 3, y - 9, x + 3, y - 8, luce); p.linea(x - 5, y + 3, x - 7, y + 20, luce);
    p.linea(x - 15, y + 24, x - 9, y + 22, orlo); p.linea(x - 9, y + 22, x - 6, y + 25, orlo); p.linea(x - 4, y - 1, x, y - 4, orlo); p.linea(x, y - 4, x + 6, y - 5, orlo); p.linea(x - 4, y, x - 4, y + 8, orlo);
    if (s.stelle) for (const [a, b] of [[-7, 0], [-9, 8], [-8, 15], [-11, 19]]) p.punto(x + a, y + b, s.stelle);
    if (s.ceri) for (const [a, b] of [[-7, -2], [-8, 4], [-6, 8], [-9, 11], [-6, 14], [-10, 17], [-7, 19], [-12, 21], [-9, 6]]) { p.punto(x + a, y + b, s.ceri[0]); p.punto(x + a, y + b + 1, s.ceri[1]); }   // nove, uno per notte
    if (s.risacca) for (const [i, a] of [-14, -11, -8].entries()) { p.rett(x + a, y + 21 + i % 2, 3, 3, s.risacca[0]); p.rett(x + a, y + 20 + i % 2, 2, 1, s.risacca[1]); }
  });
  if (s.crisantemo) t.pezzo(NERO, p => { const [a, b] = [x - 5, y - 6], [c, cuore] = s.crisantemo; p.rett(a - 1, b - 2, 3, 5, c); p.rett(a - 2, b - 1, 5, 3, c); p.punto(a, b, cuore); });
  if (s.falda) faldaLarga(t, x, y, s);
  if (s.tetto) tettoia(t, x, y, s, chiusi);
  if (s.cappello) t.pezzo(NERO, p => {
    p.poligono([[x - 8, y - 4], [x - 8, y - 8], [x - 3, y - 11], [x + 5, y - 9], [x + 8, y - 4]], s.cappello);
    p.rett(x - 8, y - 5, 16, 2, s.cappelloOmbra);
    p.poligono([[x - 5, y - 9], [x - 13, y - 15], [x - 12, y - 10], [x - 6, y - 6]], s.piuma);
  });
  for (const k in ADDOSSO.testa) if (s[k]) ADDOSSO.testa[k](t, x, y, s[k], chiusi, s, s.onda);
}

/* Un personaggio è fatto di sei strati, dal fondo: 0, 2 e 4 sono il corpo con ciò che ha addosso, 1, 3 e 5 l'arma. Disegnati uno alla volta e
   sovrapposti danno la figura intera, così ogni arma sta con ogni armatura. strato: solo quello. veste: colori e pezzi del gear, da vestiti.js */
const STRATI = { armatura: [0, 2, 4], arma: [1, 3, 5] };
let strato = null, veste = null;

// Il corpo di un centauro. alza: di quanto si impenna; steso: per terra con le zampe piegate; passo: quanto si aprono le zampe
const BUSTO_SU = 9;
function cavallo(t, { x = 0, giu = 0, alza = 0, passo = 0, coda = 0, steso }, s) {
  const [P, O, L, C, B] = s.cavallo, a = 22 + x, g = steso ? 39 : 31 + giu / 2, d = g - alza, dietro = a - 21;
  const zampa = (X, Y, piede, su, c, ombra) => t.pezzo(NERO, p => {
    const terra = TERRA - su, gin = [(X + piede) / 2 + (su ? 4 : 1), (Y + terra) / 2 - (su ? 1 : 0)];
    p.linea(X, Y, ...gin, c, 4); p.linea(...gin, piede, terra - 3, c, 3); p.rett(piede - 1, terra - 5, 4, 2, ombra ? '#b4a898' : B); p.rett(piede - 2, terra - 3, 6, 3, C);
  });
  t.pezzo(NERO, p => { p.poligono([[dietro - 5, g - 5], [dietro - 9, g - 5 - coda / 2], [dietro - 13, g + 1 - coda], [dietro - 13, g + (steso ? 5 : 11) - coda], [dietro - 9, g + (steso ? 5 : 8) - coda], [dietro - 7, g + 2]], C); p.linea(dietro - 9, g - 3 - coda / 2, dietro - 11, g + 4 - coda, '#6a4638'); });
  if (steso) t.pezzo(NERO, p => { for (const X of [a - 3, dietro + 1]) { p.linea(X, g + 3, X + 9, g + 5, O, 3); p.rett(X + 8, g + 4, 4, 3, C); } });
  else { zampa(a - 1, d + 3, a + 1 + passo, alza ? 5 + alza : 0, O, true); zampa(dietro + 1, g + 3, dietro + 3 - passo, 0, O, true); }
  t.pezzo(NERO, p => {
    p.poligono([[dietro, g - 6], [a - 8, (g + d) / 2 - 5], [a + 2, d - 7], [a + 5, d], [a + 1, d + 6], [a - 9, (g + d) / 2 + 5], [dietro, g + 6]], P);
    p.ellisse(dietro, g, 7, 7, P); p.ellisse(a - 1, d, 6, 7, P);
    p.linea(dietro - 3, g - 5, a - 9, (g + d) / 2 - 4, L, 2); p.linea(dietro + 3, g + 5, a - 6, (g + d) / 2 + 4, O, 2); p.linea(dietro + 5, g - 2, dietro + 6, g + 3, O);
  });
  t.pezzo(NERO, p => {                        // la gualdrappa
    const [m, o, orlo] = [s.manto, s.mantoOmbra, s.orloManto], y = X => g + (d - g) * (X - dietro) / 21;
    p.poligono([[dietro + 5, y(dietro + 5) - 7], [a - 4, y(a - 4) - 7], [a - 5, y(a - 5) + 5], [dietro + 4, y(dietro + 4) + 5]], m); p.linea(dietro + 6, y(dietro + 6) - 4, dietro + 5, y(dietro + 5) + 3, o, 2); p.linea(dietro + 4, y(dietro + 4) + 4, a - 5, y(a - 5) + 4, orlo, 1);
    p.linea(a - 9, y(a - 9) - 5, a - 12, y(a - 12) - 1, orlo, 2); p.linea(a - 12, y(a - 12) - 1, a - 8, y(a - 8) - 1, orlo, 1); p.linea(a - 8, y(a - 8) - 1, a - 11, y(a - 11) + 3, orlo, 2);
  });
  if (steso) t.pezzo(NERO, p => { for (const X of [a + 1, dietro + 6]) { p.linea(X - 2, g + 5, X + 8, g + 5, P, 3); p.rett(X + 7, g + 4, 5, 3, C); } });
  else { zampa(a + 2, d + 3, a + 4 + passo * 1.6, alza ? 9 + alza : 0, P); zampa(dietro - 2, g + 3, dietro - 3 - passo * 1.3, 0, P); }
}
// La lancia da torneo: un cono a strisce, con il disco che copre la mano
function giostra(t, mano, gradi, s) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), [x, y] = mano, P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  t.pezzo(NERO, p => {
    p.linea(...P(-11), ...P(2), s.manto, 3);
    p.poligono([P(3, -3), P(24, -0.6), P(24, 0.6), P(3, 3)], s.legno);
    for (const d of [7, 13, 19]) { const l = f => 3 - (d + f) * 0.11; p.poligono([P(d, -l(0)), P(d + 2, -l(2)), P(d + 4, l(4)), P(d + 2, l(2))], s.manto); }
    p.linea(...P(24), ...P(27), s.ferro, 2); p.poligono([P(2, -5), P(5, -4), P(5, 4), P(2, 5)], s.ferro); p.linea(...P(4, -3), ...P(4, 1), s.ferroLuce);
  });
}
// Uno spallaccio tondo sopra al braccio
function spallaccio(t, [x, y], [colore, ombra, luce, r, soldo]) {
  t.pezzo(NERO, p => { p.ellisse(x, y, r, r - 0.5, colore); p.rett(x - r + 1, y + 1, r * 2 - 1, 1, ombra); p.rett(x - 1, y - r + 1, 2, 1, luce); if (soldo) { p.rett(x - 1, y - 1, 3, 3, soldo[0]); p.rett(x - 1, y - 1, 2, 1, soldo[2]); p.rett(x + 1, y + 1, 1, 1, soldo[1]); } });
}
// Ferro sulle nocche, sopra al pugno di pietra
function nocche(t, [x, y], [colore, ombra, luce, tutto, soldo, spine], { massi, crepa }) {
  if (massi) return t.pezzo(NERO, p => {      // al posto del ferro un macigno, con la neve ancora sopra
    p.poligono([[x - 6, y - 1], [x - 4, y - 6], [x + 2, y - 7], [x + 7, y - 4], [x + 8, y + 2], [x + 5, y + 6], [x - 2, y + 7], [x - 6, y + 4]], colore);
    p.poligono([[x - 6, y + 2], [x - 1, y + 4], [x + 8, y + 1], [x + 5, y + 6], [x - 2, y + 7], [x - 6, y + 4]], ombra); p.linea(x + 1, y - 2, x + 3, y + 2, ombra);
    p.poligono([[x - 5, y - 3], [x - 4, y - 6], [x + 2, y - 7], [x + 7, y - 4], [x + 5, y - 3], [x + 3, y - 4], [x, y - 2], [x - 2, y - 4]], massi);
  });
  if (spine) t.pezzo(NERO, p => { for (const [a, b, u, v] of [[0, -3, 0, -7], [4, -3, 6, -7], [5, 0, 10, -1], [5, 3, 9, 6], [1, 4, 2, 8], [-3, 1, -7, 2]]) p.poligono([[x + a - (v && 1), y + b - (u && 1)], [x + u, y + v], [x + a + (v && 1), y + b + (u && 1)]], spine); });
  t.pezzo(tutto ? NERO : null, p => { p.rett(x + (tutto ? -3 : 1), y - 3, tutto ? 9 : 4, 7, colore); p.rett(x + (tutto ? -3 : 1), y + 2, tutto ? 9 : 4, 2, ombra); p.rett(x + (tutto ? -2 : 1), y - 3, tutto ? 7 : 4, 1, luce); for (const j of [-1, 1]) p.rett(x + 4, y + j, 1, 1, luce); if (soldo) moneta(p, x + 1.5, y, 2.8, soldo);
    if (crepa) { p.linea(x - 2, y - 3, x + 1, y - 1, crepa[0], 2); p.linea(x + 1, y - 1, x, y + 1, crepa[0], 2); p.linea(x, y + 1, x + 4, y + 3, crepa[0], 2); p.linea(x, y - 1, x, y + 1, crepa[1]); p.rett(x + 3, y + 2, 2, 1, crepa[1]); } });
}

// I nemici che curano e che proteggono. imbuto: rovesciato in testa; nodo: le code della fascia, dietro alla nuca; hennin: il cappello a cono delle dame, con il velo [colore, ombra, luce, velo, ombra del velo]
function copricapo(t, x, y, s) {
  if (s.imbuto) t.pezzo(NERO, p => {
    const [c, ombra, luce] = s.imbuto;
    p.rett(x - 2, y - 12, 3, 3, c); p.poligono([[x - 9, y - 6], [x - 2, y - 10], [x + 1, y - 10], [x + 8, y - 6]], c); p.poligono([[x - 9, y - 6], [x - 2, y - 10], [x - 2, y - 6]], ombra); p.rett(x - 9, y - 6, 18, 1, luce); p.rett(x, y - 12, 1, 2, luce);
  });
  if (s.nodo) t.pezzo(NERO, p => { p.linea(x - 6, y - 3, x - 11, y - 1, s.nodo[0], 2); p.linea(x - 6, y - 3, x - 10, y + 4, s.nodo[0], 2); p.linea(x - 10, y, x - 11, y - 1, s.nodo[1]); p.linea(x - 9, y + 4, x - 10, y + 5, s.nodo[1]); });
  if (s.hennin) {
    const [c, ombra, luce, velo, veloOmbra] = s.hennin;
    t.pezzo(NERO, p => { p.poligono([[x - 13, y - 12], [x - 10, y - 9], [x - 9, y + 2], [x - 11, y + 13], [x - 17, y + 16], [x - 15, y + 2]], velo); p.linea(x - 13, y - 9, x - 15, y + 10, veloOmbra); });
    t.pezzo(NERO, p => { p.poligono([[x - 7, y - 2], [x - 13, y - 12], [x - 11, y - 13], [x, y - 8], [x, y - 6]], c); p.linea(x - 8, y - 4, x - 12, y - 11, ombra, 2); p.linea(x - 10, y - 12, x - 2, y - 8, luce); p.linea(x - 7, y - 2, x, y - 7, s.cinta, 2); });
  }
}
// Una borsa al fianco con la croce sulla toppa [cuoio, ombra, toppa, croce]
function bisaccia(t, x, y, [c, ombra, toppa, croce]) {
  t.pezzo(NERO, p => { p.rett(x - 6, y - 1, 10, 9, c); p.rett(x - 6, y + 6, 10, 2, ombra); p.rett(x - 4, y, 7, 6, toppa); p.rett(x - 1, y + 1, 1, 4, croce); p.rett(x - 2, y + 2, 3, 2, croce); });
}
// Un fascio di scudi legati sulla schiena, che spuntano sopra alla spalla e sotto al braccio. Ognuno è [bordo, dentro, segno]
function fascio(t, x, y, [alto, mandorla, tondo, corda]) {
  t.pezzo(NERO, p => { p.poligono([[x - 9, y - 13], [x, y - 15], [x + 4, y + 10], [x - 5, y + 12]], alto[0]); p.poligono([[x - 7, y - 11], [x - 1, y - 13], [x + 2, y + 9], [x - 4, y + 10]], alto[1]); p.linea(x - 4, y - 12, x - 1, y + 9, alto[2]); });
  t.pezzo(NERO, p => { p.poligono([[x - 14, y - 6], [x - 5, y - 9], [x - 2, y + 1], [x - 4, y + 11], [x - 12, y + 4]], mandorla[0]); p.poligono([[x - 12, y - 5], [x - 6, y - 7], [x - 4, y + 1], [x - 5, y + 8], [x - 11, y + 3]], mandorla[1]); p.linea(x - 11, y - 1, x - 4, y - 3, mandorla[2], 2); });
  t.pezzo(NERO, p => { p.ellisse(x - 5, y + 11, 8, 8, tondo[0]); p.ellisse(x - 5, y + 11, 6, 6, tondo[1]); p.ellisse(x - 5, y + 11, 2, 2, tondo[2]); });
  t.pezzo(NERO, p => p.linea(x - 14, y + 3, x + 4, y + 1, corda, 2));
}
// Ciò che tiene in mano chi cura. L'oliatore segue il braccio; bende e coppa restano dritte
function rimedio(t, [x, y], gradi, s, acceso) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  if (s.arma === 'oliatore') {                // la latta a cono, il becco lungo e la goccia in punta
    t.pezzo(NERO, p => {
      p.linea(...P(4), ...P(15), s.ferroLuce, 1); p.linea(...P(4), ...P(10), s.ferro, 2);
      p.poligono([P(-5, -5), P(-5, 5), P(0, 5), P(5, 1.5), P(5, -1.5), P(0, -5)], s.ferro); p.linea(...P(-4, 4), ...P(0, 4), s.legno, 2); p.linea(...P(-3, -4), ...P(1, -3), s.ferroLuce); p.linea(...P(-5, -5), ...P(-5, 5), s.legno);
    });
    const [a, b] = P(16); t.pezzo(NERO, p => {
      if (acceso) { p.ellisse(a, b, 4, 4, s.globo); p.rett(a - 1, b - 2, 2, 2, s.globoLuce); }
      else { p.poligono([[a - 1, b + 3], [a, b], [a + 1, b + 3]], s.globo); p.rett(a - 1, b + 2, 3, 2, s.globo); }
    });
  } else if (s.arma === 'bende') {            // un rotolo che si srotola. acceso: la striscia vola in avanti, con la luce attorno
    const [c, ombra] = s.bende, onda = acceso ? [[3, 1], [6, 4], [9, 1], [11, 3]] : [[4, 0], [5, 5], [3, 9], [5, 13]];
    t.pezzo(NERO, p => { onda.forEach(([a, b], i) => i && p.linea(x + onda[i - 1][0], y + onda[i - 1][1], x + a, y + b, c, 3)); onda.forEach(([a, b], i) => i && p.linea(x + onda[i - 1][0] - 1, y + onda[i - 1][1] + 1, x + a - 1, y + b + 1, ombra)); });
    t.pezzo(NERO, p => { p.ellisse(x + 1, y - 3, 5, 5, c); for (const [a, b, l, h] of [[-2, -6, 6, 1], [3, -6, 1, 6], [-1, -1, 5, 1], [-1, -4, 1, 4], [-1, -4, 3, 1]]) p.rett(x + a, y + b, l, h, ombra); });
    if (acceso) t.pezzo(NERO, p => { for (const [a, b, m] of [[8, -6, 3], [2, -12, 2]]) { p.rett(x + a, y + b - m, 2, m * 2 + 2, s.globo); p.rett(x + a - m, y + b, m * 2 + 2, 2, s.globo); p.rett(x + a, y + b, 2, 2, s.globoLuce); } });
  } else {                                    // una coppa d'oro grande, piena fino all'orlo
    x += 2;
    t.pezzo(NERO, p => {
      p.rett(x - 3, y + 4, 7, 2, s.legno); p.rett(x, y - 3, 2, 8, s.legno); p.rett(x - 1, y + 1, 4, 1, s.ferroLuce);
      p.poligono([[x - 5, y - 11], [x + 6, y - 11], [x + 5, y - 6], [x + 2, y - 3], [x - 1, y - 3], [x - 4, y - 6]], s.legno); p.linea(x - 4, y - 9, x - 2, y - 5, s.ferroLuce); p.rett(x - 5, y - 12, 12, 2, s.globo); p.rett(x - 3, y - 12, 4, 1, s.globoLuce); p.rett(x + 2, y - 8, 2, 2, s.globo);
    });
    if (acceso) t.pezzo(NERO, p => { for (const [a, b, m] of [[-2, -15, 2], [3, -17, 3], [7, -14, 2]]) { p.poligono([[x + a - m, y + b], [x + a, y + b - m - 1], [x + a + m, y + b], [x + a, y + b + m]], s.globo); p.rett(x + a, y + b - 1, 1, 1, s.globoLuce); } });
  }
}
// Uno scudo tenuto davanti a sé con il braccio teso: copre chi lo porta, e chi gli sta dietro. gradi: 90 è dritto
function scudone(t, [x, y], gradi, s) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  if (s.scudone.bara) return t.pezzo(NERO, p => {      // il coperchio di una bara, con la croce e i chiodi ancora piantati
    const [bordo, legno, ombra, luce, ottone] = s.scudone.bara;
    p.poligono([P(22, -5), P(22, 5), P(12, 9), P(-13, 5), P(-13, -5), P(12, -9)], bordo); p.poligono([P(20, -3.5), P(20, 3.5), P(11.5, 7), P(-11, 3.5), P(-11, -3.5), P(11.5, -7)], legno);
    p.linea(...P(19, -2), ...P(-10, -2), ombra); p.linea(...P(18, 3), ...P(-10, 2.5), ombra); p.linea(...P(20, -4), ...P(12, -7), luce); p.linea(...P(11, -7), ...P(-10, -4), luce);
    p.linea(...P(17, 0.5), ...P(0, 0.5), ottone, 2); p.linea(...P(12, -3.5), ...P(12, 4.5), ottone, 2); p.linea(...P(-4, 3), ...P(-9, -1), NERO);
    for (const [d, f] of [[21, -4], [21, 4], [12, -8], [12, 8], [-12, -4], [-12, 4]]) p.rett(P(d, f)[0], P(d, f)[1], 1, 1, ottone);
  });
  t.pezzo(NERO, p => { const [bordo, dentro, segno, luce] = s.scudone.tondo; p.ellisse(x, y, 7, 10, bordo); p.ellisse(x, y, 5, 8, dentro); p.rett(x - 5, y - 1, 11, 2, segno); p.rett(x - 0.5, y - 8, 2, 16, segno); p.ellisse(x + 0.5, y, 3, 3, bordo); p.rett(x - 1, y - 2, 2, 2, luce); p.linea(x - 5, y - 6, x - 3, y - 8, luce); });
}
// Il fiato di fuoco, dalla bocca al bordo: tre colori pieni uno dentro all'altro
function fiato(t, x, y, quanto) {
  const l = 20 * quanto;
  for (const [c, k] of [['#d9542b', 1], ['#ff9a3c', 0.68], ['#fff0a8', 0.36]]) { const L = l * (0.45 + k * 0.55), h = 8 * k * quanto; t.poligono([[x, y], [x + L * 0.45, y - h * 0.7], [x + L * 0.7, y - h * 1.1], [x + L * 0.78, y - h * 0.5], [x + L, y - h * 0.4], [x + L * 0.86, y + h * 0.1], [x + L * 0.96, y + h * 0.7], [x + L * 0.65, y + h * 0.6], [x + L * 0.4, y + h * 0.6], [x, y + 2]], c); }
}
function figura(nome, posa) {
  const s = { ...STILI[nome], ...veste }, su = (n, disegna) => { if (strato === null || strato === n) disegna(); }, p = { ...RIPOSO, ...posa }, foglio = foglioVuoto(nome);
  if (s.curvo) { p.busto += 2; p.testa = [p.testa[0] + 3, p.testa[1] + 4]; }   // la schiena piegata: la testa sta avanti e in basso, qualunque cosa faccia
  if (p.chiusi) s.gocce = null;               // chi è colpito o cade si inclina, e le gocce non cadrebbero più dritte
  s.onda = p.onda;
  if (p.cade) for (const k in ADDOSSO.terra) s[k] = null;
  if (p.cade) s.grani = s.fiamme = s.cordino = s.bolle = null;      // per terra il rosario resta sotto, la pala si spegne e il fiato è finito
  const t = s.cavallo ? new Scala(foglio.t, s.k, s.dx, s.dy - Math.round((BUSTO_SU + (p.alza || 0) - (p.steso ? 8 : 0)) * s.k)) : foglio;
  const bx = 22 + p.x, by = 34 + p.giu, sx = bx + p.busto, sy = 22 + p.giu, m = s.largo || (s.snella ? 4 : 5);
  const spallaD = [sx + m - 1, sy + 1], spallaS = [sx - m, sy + 1], angolo = p.arma === RIPOSO.arma && s.inclina || p.arma, misure = { s, sx, sy, bx, by, m, arma: angolo * Math.PI / 180, arma2: p.arma2 * Math.PI / 180 }, porta = dove => { for (const k in ADDOSSO[dove]) if (s[k]) ADDOSSO[dove][k](t, { sx, sy, bx, by, m, p }, s[k]); };

  su(0, () => {
    porta('dietro');
    if (s.sotto) s.sotto(t, p, misure);
    if (s.conchiglia) t.pezzo(NERO, q => {      // a ventaglio dietro alla testa, con le costole
      const [c, ombra, luce] = s.conchiglia, a = sx - 3, b = sy + 9, raggio = g => [a + Math.cos(g * Math.PI / 180) * 17, b - Math.sin(g * Math.PI / 180) * 23];
      q.poligono([[a - 5, b + 5], ...[185, 165, 145, 125, 105, 85, 65, 45, 25].map(raggio), [a + 5, b + 5]], c);
      for (const g of [165, 145, 125, 105, 85, 65, 45]) { const [X, Y] = raggio(g); q.linea(a, b + 3, X, Y, ombra); q.rett(X - 1, Y, 3, 2, luce); }
    });
    if (s.dorso) t.pezzo(NERO, q => {         // uno scudo tondo portato sulla schiena, che spunta da dietro
      const [bordo, dentro, luce] = s.dorso, a = sx - m - 3, b = sy + 6;
      q.ellisse(a, b, 8, 9, bordo); q.ellisse(a, b, 6, 7, dentro); q.linea(a - 5, b - 3, a - 5, b + 3, luce); q.rett(a - 3, b - 1, 3, 3, bordo);
    });
    if (s.faretra) t.pezzo(NERO, q => {       // una faretra piena, che spunta da dietro la spalla
      const [cuoio, ombra, penne, asta] = s.faretra, a = sx - m - 3, b = sy + 9;
      for (const [u, v] of [[-7, -15], [-3, -17], [-10, -11]]) { q.linea(a + u / 2, b - 5, a + u, b + v, asta); q.rett(a + u - 1, b + v - 2, 3, 4, penne); q.rett(a + u, b + v - 2, 1, 4, asta); }
      q.poligono([[a - 8, b - 6], [a - 1, b - 9], [a + 4, b + 6], [a - 1, b + 8]], cuoio); q.linea(a - 7, b - 5, a - 1, b + 7, ombra, 2); q.linea(a - 8, b - 6, a - 1, b - 9, penne, 2);
    });
    if (s.manto) t.pezzo(NERO, q => {
      if (s.vento) {                            // corto e tirato indietro dalla corsa, con due punte
        q.poligono([[sx - m - 2, sy - 3], [sx + m, sy - 3], [sx - 1, sy + 11], [sx - m - 6, sy + 14], [sx - m - 4, sy + 9], [sx - m - 13, sy + 9], [sx - m - 6, sy + 2]], s.manto);
        q.linea(sx - m - 3, sy + 2, sx - m - 9, sy + 7, s.mantoOmbra, 2); q.linea(sx - m - 12, sy + 9, sx - m - 5, sy + 9, s.orloManto); q.linea(sx - m - 5, sy + 13, sx - 2, sy + 11, s.orloManto); q.rett(sx - m - 2, sy - 3, m * 2 + 3, 3, s.bordoManto);
        return;
      }
      const k = s.mantoLungo || 1, giu = y => sy + (y - sy) * k, [ax, az] = [sx - m - 2 + (bx - 8 - sx) * k, sx + m + (bx + 2 - sx - m) * k];   // mantoLungo: 1 arriva a terra
      q.poligono([[sx - m - 2, sy - 3], [sx + m, sy - 3], [az, giu(TERRA - 3)], [ax, giu(TERRA)]], s.manto);
      q.linea(sx - m, sy, ax + 4, giu(TERRA - 2), s.mantoOmbra, 2);
      if (s.orloManto) q.linea(ax + 1, giu(TERRA) - 1, az, giu(TERRA - 3) - 1, s.orloManto, 1);
      q.rett(sx - m - 2, sy - 3, m * 2 + 3, 3, s.bordoManto || '#f0ead8');
      if (s.stelle) for (const [a, b] of [[-3, 8], [-6, 14], [-4, 19]]) q.punto(sx - m + a + 2, sy + b, s.stelle);
      if (s.risacca) {                          // l'orlo è un'onda che si rompe: creste d'acqua con la spuma sopra
        const [acqua, spuma] = s.risacca, z = giu(TERRA);
        for (const h of s.cascata ? [8, 16] : []) for (const d of [0, 4, 8]) q.linea(sx - m - 1 + d * 0.6 - h / 4, sy + h - 4, sx - m - 2 + d * 0.6 - h / 4, sy + h, d === 4 ? spuma : acqua);
        for (let i = 0; i < 4; i++) { const X = ax + (az - ax) * i / 3 - 1, Y = z - 2 - i; q.rett(X - 1, Y - 1, 3, 3, acqua); q.rett(X - 1, Y - 2 + i % 2, 2, 1, spuma); }
      }
    });
    if (s.pergamena) t.pezzo(NERO, q => {       // scende dalla mano dietro e continua per terra, più lunga di lui
      const [c, ombra, righe, sigillo] = s.pergamena, [a, b] = p.dietro, z = p.piedi[0] - 18;
      q.poligono([[a - 3, b - 1], [a + 3, b - 1], [a + 1, TERRA - 3], [a - 6, TERRA - 3]], c); for (let y = b + 3; y < TERRA - 5; y += 3) q.linea(a - 3 - (y - b) / 6, y, a + 1, y, righe);
      q.poligono([[a - 7, TERRA - 3], [a + 1, TERRA - 3], [a + 2, TERRA], [1 + z, TERRA], [2 + z, TERRA - 4], [6 + z, TERRA - 2]], c); q.linea(3 + z, TERRA, a + 1, TERRA, ombra); q.ellisse(2.5 + z, TERRA - 3, 2, 2, ombra); q.rett(a - 7, TERRA - 2, 3, 2, sigillo);
    });
    if (s.fascio) fascio(t, sx - m + 1, sy, s.fascio);
    if (s.arma === 'pugni') braccio(t, spallaS, p.dietro, s, false);
  });
  su(1, () => {
    if (s.gemella) spada(t, p.dietro, p.arma2, s);
    if (s.nocche) nocche(t, p.dietro, s.nocche, s);
  });
  su(2, () => {
    if (s.arma !== 'pugni') braccio(t, spallaS, p.dietro, s, false);
    if (s.spalla) spallaccio(t, spallaS, s.spalla);
    porta('mano');
    if (s.fascicolo) t.pezzo(NERO, q => {       // un ventaglio di fogli: la stessa accusa in cinque copie
      const [c, ombra, righe] = s.fascicolo, [a, b] = p.dietro;
      for (const g of [150, 122, 94, 66]) { const X = Math.cos(g * Math.PI / 180), Y = -Math.sin(g * Math.PI / 180), z = (d, f) => [a + X * d - Y * f, b + Y * d + X * f]; q.poligono([z(1, -2), z(13, -4), z(13, 4), z(1, 2)], g % 4 ? ombra : c); q.linea(...z(13, -4), ...z(13, 4), c); for (const d of [6, 9]) q.linea(...z(d, -2), ...z(d, 2), righe); }
    });
    if (s.scudoAlto) t.pezzo(NERO, q => {
      const [a, b] = p.dietro;
      if (s.targa) {                            // lo scudo del Mirmillone: un muro curvo, alto quasi quanto lui
        const [c, ombra, borchia] = s.targa;
        q.rett(a - 7, b - 13, 14, 25, borchia); q.rett(a - 6, b - 12, 12, 23, c); q.rett(a - 6, b - 12, 4, 23, ombra);
        q.rett(a - 6, b - 1, 12, 1, borchia); q.ellisse(a + 0.5, b - 1, 3, 3, borchia); q.rett(a, b - 11, 1, 21, borchia);
        return;
      }
      q.poligono([[a - 6, b - 11], [a + 6, b - 11], [a + 6, b + 4], [a, b + 11], [a - 6, b + 4]], s.vesteLuce);
      q.poligono([[a - 4, b - 9], [a + 4, b - 9], [a + 4, b + 3], [a, b + 8], [a - 4, b + 3]], s.vesteOmbra);
      q.rett(a - 1, b - 8, 2, 14, s.cinta); q.rett(a - 4, b - 3, 8, 2, s.cinta);
    });
    if (s.scudo) t.pezzo(NERO, q => {
      const [bordo, dentro, centro] = s.tondo || ['#6e5140', '#8f6d50', '#b3b0a4'];
      q.ellisse(p.dietro[0], p.dietro[1], 6, 6, bordo);
      q.ellisse(p.dietro[0], p.dietro[1], 4, 4, dentro);
      q.rett(p.dietro[0] - 1, p.dietro[1] - 1, 3, 3, centro);
    });
    if (s.rete && !p.lancia) t.pezzo(NERO, q => {           // la rete arrotolata nella mano dietro
      const [a, b] = p.dietro;
      q.poligono([[a - 3, b - 2], [a + 4, b - 2], [a + 6, b + 10], [a, b + 13], [a - 6, b + 9]], s.reteOmbra);
      for (let i = -4; i <= 4; i += 2) { q.linea(a + i / 3, b - 1, a + i, b + 10, s.rete); }
      q.linea(a - 4, b + 5, a + 5, b + 5, s.rete);
    });
    if (s.cavallo) cavallo(foglio, p, s);
    else if (s.tunica) t.pezzo(NERO, q => {
      const [d, a] = p.piedi;
      q.poligono([[bx - m, by], [bx + m, by], [a + 3, TERRA + 1], [d - 5, TERRA + 1]], s.veste);
      q.linea(bx - m + 1, by + 2, d - 3, TERRA, s.vesteOmbra, 3);
      q.linea(bx + m - 1, by + 2, a + 1, TERRA - 1, s.vesteLuce);
      if (s.vetro) for (let i = 0; i < 5; i++) {   // la gonna è una vetrata: losanghe tenute dal piombo
        const X = d - 1 + i * (a - d + 2) / 4, Y = TERRA - 5 - i % 2 * 2;
        q.poligono([[X, Y - 3], [X + 2, Y], [X, Y + 3], [X - 2, Y]], s.vetro[i % s.vetro.length]);
      }
      if (s.stelle) for (const [k, h] of [[0.2, 3], [0.55, 6], [0.85, 3], [0.4, 9]]) q.punto(d - 1 + k * (a - d), TERRA - 1 - h, s.stelle);
      if (s.balza) { q.poligono([[d - 4, TERRA - 3], [a + 2, TERRA - 3], [a + 3, TERRA + 1], [d - 5, TERRA + 1]], s.balza[0]); q.linea(d - 4, TERRA - 3, a + 2, TERRA - 3, s.balza[1]); }
      if (s.risacca) for (let i = d - 4, k = 0; i <= a + 1; i += 3, k++) { q.rett(i, TERRA - 5 - k % 2, 3, 3, s.risacca[0]); q.rett(i, TERRA - 5 - k % 2, 2, 1, s.risacca[1]); }
      q.rett(d - 4, TERRA - 1, a - d + 7, 1, s.cinta);
      if (s.conci) for (const [k, h] of [[0.1, 4], [0.5, 4], [0.9, 4], [0.3, 8], [0.75, 8], [0.1, 12], [0.6, 12]]) { const X = d - 2 + k * (a - d + 2); q.rett(X, TERRA - h, 4, 1, s.conci[0]); q.rett(X, TERRA - h, 1, 3, s.conci[0]); q.rett(X + 1, TERRA - h + 1, 2, 1, s.conci[1]); }   // la gonna è un muretto
      if (s.stola) { q.linea(bx + 1, by + 2, (d + a) / 2 + 1, TERRA - 3, s.stola[0], 3); q.linea(bx + 2, by + 2, (d + a) / 2 + 2, TERRA - 3, s.stola[1]); }
    });
    else if (s.fantasma) t.pezzo(NERO, q => {   // la veste finisce in brandelli che non toccano terra
      const o = p.piedi[0] - 18;
      q.poligono([[bx - m - 1, by - 2], [bx + m, by - 2], [bx + 5, 40], [bx + 1 + o, 37], [bx - 2 + o, 43], [bx - 5 + o, 38], [bx - 10 + o, 42], [bx - 7, 36]], s.veste);
      q.linea(bx - m, by, bx - 7 + o, 39, s.vesteOmbra, 2);
      q.linea(bx + m - 1, by, bx + 4, 38, s.vesteLuce);
    });
    else {
      gamba(t, [bx - 2, by], p.piedi[0], s, false);
      gamba(t, [bx + 2, by], p.piedi[1], s, true);
    }

    if (s.coda) t.pezzo(NERO, q => {            // le falde della giacca, lunghe dietro e corte davanti, con l'orlo a pezzi
      const [c, ombra] = s.coda;
      q.poligono([[bx - m - 1, by], [bx + m, by], [bx + m + 1, by + 7], [bx + 3, by + 5], [bx + 1, by + 9], [bx - 2, by + 7], [bx - 4, by + 12], [bx - 7, by + 9], [bx - m - 4, by + 12]], c);
      q.poligono([[bx - m - 1, by], [bx - m + 2, by], [bx - 5, by + 9], [bx - 7, by + 8], [bx - m - 4, by + 12]], ombra);
    });
    if (s.gobba) t.pezzo(NERO, q => { q.poligono([[sx - m - 2, sy + 9], [sx - m - 5, sy + 3], [sx - m - 3, sy - 3], [sx - 3, sy - 6], [sx + 3, sy - 3], [sx, sy + 6]], s.veste); q.linea(sx - m - 4, sy + 3, sx - m - 1, sy + 9, s.vesteOmbra, 2); q.linea(sx - m - 2, sy - 3, sx - 3, sy - 5, s.vesteLuce); });
    if (s.gonna) t.pezzo(NERO, q => {            // strisce di cuoio sui fianchi
      q.poligono([[bx - m, by], [bx + m, by], [bx + m + 2, by + 8], [bx - m - 2, by + 8]], s.gonna);
      for (let i = -m; i <= m; i += 3) q.linea(bx + i, by + 3, bx + i * 1.2, by + 7, s.cinta);
    });
    t.pezzo(NERO, q => {                        // busto
      if (s.ossa) {
        q.linea(sx, sy - 2, bx, by, s.pelleOmbra, 2);
        for (let i = 0; i < 4; i++) q.rett(Math.round(sx - 4 + i / 2), sy + i * 3, 9 - i, 2, i % 2 ? s.pelleOmbra : s.pelle);
        q.rett(bx - 4, by - 1, 9, 5, s.veste);
        q.rett(bx - 4, by + 3, 3, 3, s.vesteOmbra);
        q.rett(bx + 2, by + 3, 3, 2, s.veste);
        if (s.cappuccio) q.poligono([[sx - 6, sy - 3], [sx + 5, sy - 3], [sx + 4, sy + 4], [sx - 3, sy + 7], [sx - 8, by + 2]], s.vesteOmbra);
        return;
      }
      q.poligono([[sx - m - 1, sy - 2], [sx + m, sy - 2], [bx + m - 1, by], [bx + m + 1, by + 5], [bx - m - 1, by + 5], [bx - m + 1, by]], s.veste);
      q.linea(sx - m, sy, bx - m + 1, by + 4, s.vesteOmbra, 3);
      q.linea(sx + m - 1, sy - 1, bx + m - 1, by - 2, s.vesteLuce);
      if (s.cinta) q.rett(bx - m + 1, by - 1, m * 2 - 1, 2, s.cinta);
      if (s.faccia === 'macchina') {            // la grata con il fuoco dentro
        q.rett(sx - 3, sy, 7, 7, '#241318');
        for (let i = 0; i < 3; i++) q.rett(sx - 2 + i * 2, sy + 1, 1, 5, s.brace);
      }
      if (s.faccia === 'saldatore') { q.rett(sx - 2, sy + 2, 7, 11, '#5a4030'); q.rett(sx - 2, sy + 2, 7, 1, '#8a6a4a'); }   // grembiule di cuoio
      if (s.muschio) {                          // crepe sul petto e muschio su una spalla
        q.linea(sx + 1, sy, sx + 3, sy + 4, s.vesteOmbra); q.linea(sx + 3, sy + 4, sx, sy + 8, s.vesteOmbra);
        q.rett(sx - m - 1, sy - 2, 6, 3, s.muschio); q.rett(sx - m, sy - 2, 3, 1, s.muschioLuce);
      }
      if (s.petto) {                            // una piastra sul petto; gemma: una pietra al centro
        const [c, ombra, luce] = s.petto;
        q.poligono([[sx - 2, sy - 1], [sx + m - 1, sy - 1], [bx + m - 1, by - 4], [bx + 1, by - 2], [bx - 2, by - 4]], c);
        q.linea(sx - 2, sy, bx - 2, by - 5, ombra); q.linea(sx - 1, sy - 1, sx + m - 2, sy - 1, luce);
        if (s.gemma) q.rett(sx + 1, sy + 2, 2, 3, s.gemma);
        if (s.conci) { q.linea(sx - 1, sy + 3, sx + m - 2, sy + 3, ombra); q.linea(sx - 1, sy + 7, sx + m - 2, sy + 7, ombra); q.rett(sx, sy, 1, 3, ombra); q.rett(sx + 3, sy + 8, 1, 2, ombra); }   // blocchi di pietra
        if (s.grata) { q.rett(sx - 1, sy + 2, m + 1, 4, '#241318'); for (let i = 0; i < m; i += 2) q.rett(sx - 1 + i, sy + 2, 1, 4, s.grata); }
      }
      if (s.bavero) { q.poligono([[sx - m - 1, sy - 2], [sx + m, sy - 2], [sx + m, sy], [sx + 1, sy + 3], [sx - m - 1, sy + 3]], s.bavero[0]); q.linea(sx - m - 1, sy + 3, sx + 1, sy + 3, s.bavero[1]); q.linea(sx + 1, sy + 3, sx + m, sy, s.bavero[1]); }
      if (s.scanalature) { for (let d = -m + 2; d < m; d += 3) q.linea(sx + d, sy + 1, bx + d, by - 2, s.scanalature[0]); q.rett(sx - m, sy - 2, m * 2, 2, s.scanalature[1]); q.rett(bx - m, by + 2, m * 2 + 1, 3, s.scanalature[1]); }
      if (s.venature) { q.linea(sx - 3, sy + 1, sx, sy + 5, s.venature); q.linea(sx, sy + 5, sx - 2, sy + 9, s.venature); q.linea(sx + 4, sy + 3, sx + 2, sy + 9, s.venature); }
      if (s.grembiule) { q.rett(sx - 2, sy + 2, m + 3, 13, s.grembiule[0]); q.rett(sx - 2, sy + 2, m + 3, 1, s.grembiule[1]); q.rett(sx, sy + 8, m, 1, s.grembiule[1]); if (s.borchie) for (const [a, h] of [[-1, 4], [m - 1, 4], [-1, 13], [m - 1, 13]]) q.rett(sx + a, sy + h, 1, 1, s.borchie); }
      if (s.vetro && !s.tunica) {               // tasselli colorati tra due righe di piombo, e un riflesso
        s.vetro.forEach((c, i) => q.rett(sx - 2 + i % 2 * 3, sy + 1 + (i >> 1) * 4, 3, 4, c));
        q.linea(sx + m - 2, sy, sx + m - 4, sy + 6, '#ffffff');
      }
      if (s.sporco) { for (const [a, b, l, h, c] of [[1, 2, 3, 2, 0], [2, 3, 3, 2, 0], [-2, 8, 4, 2, 0], [3, 9, 2, 2, 1], [0, 5, 1, 1, 1], [-3, 4, 2, 1, 0]]) q.rett(sx + a, sy + b, l, h, s.sporco[c]); }   // terra secca sulla giacca
      if (s.pezze) { q.rett(sx + 1, sy + 3, 4, 4, s.pezze[0]); q.rett(bx - m + 2, by - 5, 3, 3, s.pezze[1]); for (const [a, b] of [[0, 3], [5, 5], [2, 7]]) q.punto(sx + a, sy + b, '#fbf4e4'); }
      if (s.fiori) s.fiori.forEach((c, i) => { const [a, b] = [[2, 3], [-1, 7], [3, 10]][i]; q.rett(sx + a - 1, sy + b, 3, 1, c); q.rett(sx + a, sy + b - 1, 1, 3, c); q.punto(sx + a, sy + b, '#e8b84c'); });
      if (s.bretelle) for (const d of [-3, 3]) q.linea(sx + d, sy - 1, bx + d - (d > 0 ? 1 : 0), by - 1, s.bretelle);
      if (s.alamari) for (const d of [1, 4, 7]) { q.rett(sx, sy + d, m, 1, s.alamari); q.rett(sx + m - 1, sy + d - 1, 1, 1, s.alamari); }
      if (s.tracolla) { q.linea(sx - m + 1, sy, bx + m - 1, by - 3, s.tracolla[0], 3); q.linea(sx - m + 2, sy - 1, bx + m - 1, by - 5, s.tracolla[1]); }
      if (s.numero) { q.rett(sx - 3, sy + 4, 6, 6, s.numero[0]); q.rett(sx - 2, sy + 5, 4, 1, s.numero[1]); q.linea(sx + 1, sy + 6, sx - 1, sy + 8, s.numero[1]); }
      if (s.cartello) { q.linea(sx - 2, sy - 1, sx - 2, sy + 3, s.cartello[1]); q.linea(sx + 4, sy - 1, sx + 4, sy + 3, s.cartello[1]); q.rett(sx - 3, sy + 3, 9, 6, s.cartello[0]); q.rett(sx - 2, sy + 4, 6, 1, s.cartello[1]); q.rett(sx - 2, sy + 6, 4, 1, s.cartello[1]); }
      if (s.orologio) {                         // segna sempre la stessa ora
        const [bordo, quadrante, lancette] = s.orologio;
        q.ellisse(sx + 1, sy + 5, 6, 6, bordo); q.ellisse(sx + 1, sy + 5, 4, 4, quadrante);
        q.linea(sx + 1, sy + 5, sx + 1, sy + 2, lancette); q.linea(sx + 1, sy + 5, sx + 3, sy + 6, lancette);
      }
      if (s.conchiglie) for (const [a, h] of [[-2, 1], [2, 1], [0, 5], [4, 5], [2, 9]]) { q.rett(sx + a - 1, sy + h, 3, 3, s.conchiglie[0]); q.rett(sx + a - 1, sy + h + 2, 3, 1, s.conchiglie[1]); }
      if (s.saetta) { q.linea(sx + 3, sy, sx, sy + 5, s.saetta, 2); q.linea(sx, sy + 5, sx + 4, sy + 5, s.saetta, 2); q.linea(sx + 4, sy + 5, sx + 1, sy + 10, s.saetta, 2); }
      if (s.onde) for (let i = -m; i < m; i++) q.punto(bx + i, by - 3 - (Math.abs(i) >> 1) % 2, s.onde);
      if (s.stella) { q.rett(sx - 1, sy + 1, 3, 3, s.stella); q.punto(sx, sy, s.stella); q.punto(sx, sy + 4, s.stella); q.punto(sx - 2, sy + 2, s.stella); q.punto(sx + 2, sy + 2, s.stella); q.linea(sx - m, sy + 6, sx + m - 1, sy + 6, s.vesteOmbra); }
      if (s.corona || s.faccia === 'elmo') { q.rett(sx - 2, sy, 5, 5, s.vesteLuce); q.rett(sx - 1, sy + 1, 3, 3, s.cinta); }
    });
    if (s.borsa) t.pezzo(NERO, q => {           // una borsa di cuoio per fianco, piene di lettere
      const [c, ombra, carta] = s.borsa; for (const [a, l] of [[bx - m - 6, 7], [bx + m - 2, 8]]) { for (const d of [0, 3]) q.rett(a + 1 + d, by - 3 - d % 2, 3, 4, carta); q.rett(a, by, l, 8, c); q.rett(a, by, l, 3, ombra); q.rett(a + 3, by + 2, 2, 2, s.cinta); }
    });
    if (s.chiavi) t.pezzo(NERO, q => { q.ellisse(bx - 2, by + 4, 2, 2, s.chiavi); for (const d of [-4, -2, 0]) q.rett(bx + d, by + 6, 1, 4 + d % 4, s.chiavi); });   // le chiavi di tutte le case
    if (s.chiuso) t.pezzo(NERO, q => {        // il manto chiuso davanti fino alle ginocchia: non si muove niente
      const [c, ombra, orlo] = s.chiuso, z = TERRA - 5;
      q.poligono([[sx - m - 2, sy - 3], [sx + m + 1, sy - 3], [bx + m + 3, z], [bx - m - 4, z]], c); q.linea(sx - m - 1, sy, bx - m - 2, z, ombra, 3); q.linea(sx + 2, sy, bx + 3, z, ombra); q.rett(bx - m - 4, z - 1, m * 2 + 8, 2, orlo);
    });
    if (s.registro) t.pezzo(NERO, q => {        // il registro dei morti, legato alla cinta con lo spago: copertina, pagine e un segnalibro
      const [c, ombra, carta, spago] = s.registro, a = bx - m + 1, b = by + 3;
      q.linea(a + 3, by, a + 1, b + 1, spago); q.linea(a + 4, by, a + 7, b + 1, spago);
      q.rett(a, b, 9, 11, c); q.rett(a, b, 2, 11, ombra); q.rett(a + 8, b + 1, 2, 10, carta); q.rett(a + 1, b + 10, 8, 1, carta); q.rett(a + 3, b + 3, 4, 1, spago); q.rett(a + 3, b + 5, 3, 1, spago); q.rett(a + 6, b + 11, 1, 3, s.segnalibro);
    });
    if (s.medaglia) t.pezzo(NERO, q => moneta(q, sx + 1.5, sy + 5, 3.2, s.medaglia));
    if (s.anelli) t.pezzo(NERO, q => {        // due anelli infilati uno nell'altro, appesi alla cinta
      const [uno, due] = s.anelli, anello = (a, b, c) => { q.rett(a + 1, b, 3, 1, c); q.rett(a + 1, b + 4, 3, 1, c); q.rett(a, b + 1, 1, 3, c); q.rett(a + 4, b + 1, 1, 3, c); q.rett(a + 1, b + 1, 3, 3, NERO); };
      anello(bx - 5, by - 1, uno); anello(bx - 1, by, due); q.rett(bx - 1, by + 1, 1, 1, uno);
    });
    if (s.vera) t.pezzo(NERO, q => {            // addosso ha il bordo del pozzo: due file di pietre attorno alla vita, con il muschio sopra
      const [c, ombra, luce, muschio, muschioLuce] = s.vera, a = bx - m - 4, l = m * 2 + 8, y = by - 3;
      q.rett(a - 1, y, l + 2, 3, luce); q.rett(a, y + 3, l, 7, c); q.rett(a - 1, y + 2, l + 2, 1, ombra); q.rett(a, y + 6, l, 1, ombra); q.rett(a, y + 3, 2, 7, ombra);
      for (let i = 4; i < l; i += 5) { q.rett(a + i, y, 1, 2, ombra); q.rett(a + i, y + 3, 1, 3, ombra); q.rett(a + i - 2, y + 7, 1, 3, ombra); }
      for (const [i, w, h] of [[-1, 5, 3], [6, 3, 2], [l - 4, 5, 4]]) { q.rett(a + i, y, w, h, muschio); q.rett(a + i, y, w - 1, 1, muschioLuce); }
    });
    if (s.tavole) t.pezzo(NERO, q => {          // il colletto e le due tavole che ne scendono
      const [c, ombra] = s.tavole; q.rett(sx - 2, sy - 3, m + 2, 3, c);
      q.poligono([[sx, sy - 1], [sx + 2, sy - 1], [sx + 1, sy + 7], [sx - 3, sy + 7]], c); q.poligono([[sx + 2, sy - 1], [sx + 4, sy - 1], [sx + 6, sy + 7], [sx + 3, sy + 7]], c); q.linea(sx - 2, sy + 7, sx, sy + 7, ombra); q.linea(sx + 4, sy + 7, sx + 6, sy + 7, ombra);
    });
    if (s.collana) t.pezzo(NERO, q => {         // la catena della carica, con il medaglione
      const [c, luce] = s.collana; q.linea(sx - m + 2, sy + 1, sx + 1, sy + 10, c, 2); q.linea(sx + m - 1, sy + 1, sx + 1, sy + 10, c, 2); q.ellisse(sx + 1, sy + 11, 3, 3, c); q.rett(sx, sy + 10, 2, 2, luce);
    });
    if (s.gorgiera) t.pezzo(NERO, q => { const a = sx + 1 + p.testa[0]; q.ellisse(a, sy - 2, 8, 3, s.gorgiera[0]); for (let i = -6; i < 8; i += 3) q.rett(a + i, sy - 2, 1, 3, s.gorgiera[1]); });
    if (s.paglia) t.pezzo(NERO, q => { for (let i = -m; i <= m; i += 2) q.linea(bx + i, by + 3, bx + i * 1.3, by + 8 - Math.abs(i) % 3, i % 4 ? s.paglia[0] : s.paglia[1]); });
    if (s.scialle) t.pezzo(NERO, q => {         // incrociato sul petto, con la frangia
      const [c, ombra, luce, frangia] = s.scialle;
      for (let i = -m - 2; i <= m + 1; i += 2) q.linea(sx + i, sy + 5 - Math.abs(i) / 3, sx + i, sy + 9 - Math.abs(i) / 2, frangia);
      q.poligono([[sx - m - 3, sy + 1], [sx - m, sy - 4], [sx + m, sy - 4], [sx + m + 2, sy + 1], [sx + m, sy + 5], [sx + 1, sy + 8], [sx - m - 1, sy + 5]], c); q.poligono([[sx - m - 3, sy + 1], [sx - m, sy - 4], [sx - 3, sy - 4], [sx - 2, sy + 6], [sx - m - 1, sy + 5]], ombra);
      q.linea(sx + m - 1, sy - 3, sx, sy + 6, luce); q.linea(sx + m, sy + 1, sx + 2, sy + 6, ombra); q.ellisse(sx + 1, sy + 3, 1.6, 1.6, s.cinta);
    });
    if (s.monete) t.pezzo(NERO, q => { for (let i = -m + 1; i <= m; i += 3) { q.ellisse(bx + i, by + 2 + (i + m) % 2, 1.7, 1.7, s.monete[0]); q.rett(bx + i - 0.5, by + 1.5 + (i + m) % 2, 1, 1, s.monete[1]); } });   // il conto dei desideri, infilato alla cinta
    porta('davanti');
    if (s.treccia) t.pezzo(NERO, q => { q.linea(sx - 5 + p.testa[0], sy - 11, sx - 9, sy - 5, s.capelli, 3); q.linea(sx - 9, sy - 5, sx - 8, sy + 3, s.capelli, 2); q.punto(sx - 8, sy - 5, s.capelliLuce); q.rett(sx - 9, sy, 2, 1, s.cinta); });
    testa(t, sx + 1 + p.testa[0], sy - 9 + p.testa[1], s, p.chiusi); copricapo(t, sx + 1 + p.testa[0], sy - 9 + p.testa[1], s);
    if (s.torso) t.pezzo(null, q => { const [o, l] = s.torso; q.rett(sx - 1, sy + 4, 3, 1, o); q.rett(sx + 3, sy + 4, 2, 1, o); q.rett(sx + 2, sy + 1, 1, 9, o); q.rett(sx - 1, sy + 7, 6, 1, o); q.rett(sx, sy + 2, 2, 1, l); });   // petto nudo
    if (s.bisaccia) bisaccia(t, bx - m, by, s.bisaccia);
    if (s.bolle) t.pezzo(NERO, q => {         // l'aria che le resta: due bolle piccole e una grande, vuota dentro
      const [aria, luce] = s.bolle, X = sx + 12 + p.testa[0], Y = sy - 13;
      for (const [a, b] of [[-2, 7], [-2, -5]]) { q.rett(X + a, Y + b, 2, 2, aria); q.punto(X + a, Y + b, luce); }
      q.rett(X + 1, Y, 3, 1, aria); q.rett(X + 1, Y + 4, 3, 1, aria); q.rett(X, Y + 1, 1, 3, aria); q.rett(X + 4, Y + 1, 1, 3, aria); q.punto(X + 1, Y + 1, luce);
    });
    if (s.foglie) t.pezzo(NERO, q => { for (let i = -m - 1; i <= m; i += 3) { q.poligono([[sx + i - 1, sy - 3], [sx + i + 2, sy - 3], [sx + i + (i < 0 ? -1 : 2), sy + 2]], s.foglie[0]); q.punto(sx + i, sy - 2, s.foglie[1]); } });
    if (s.funghi) t.pezzo(NERO, q => { for (const [a, h, r] of [[-5, -3, 3], [-8, 1, 2]]) { q.rett(sx + a, sy + h, 2, 3, s.funghi[1]); q.poligono([[sx + a - r + 1, sy + h], [sx + a + 1, sy + h - r], [sx + a + r + 1, sy + h]], s.funghi[0]); q.punto(sx + a + 1, sy + h - 1, s.funghi[1]); } });
  });

  const lama = s.arma === 'spada' || s.gemella, lunga = ['mazza', 'vanga', 'attizzatoio', 'tridente', 'tromba', 'lancia', 'soffio', 'canna', 'pala', 'pendolo', 'cannocchiale', 'sacco', 'penna', 'paletta', 'alabarda', 'mannaia', 'rotolo', 'martelletto', 'cesoie', 'retino', 'torta', 'boccale', 'buste', 'ago', 'mestolo', 'lampione', 'campanella', 'turibolo'].includes(s.arma), bastone = ['bastone', 'specchio', 'piumino', 'torcia', 'falcetto', 'diapason', 'alambicco'].includes(s.arma);
  su(3, () => {
    if (ARMI[s.arma]) impugna(t, p.mano, p.arma, s, p);
    else if (s.arma === 'giostra') giostra(t, p.mano, p.arma, s);
    else if (lama) spada(t, p.mano, p.arma, s);
    else if (lunga) asta(t, p.mano, p.arma, s, p.acceso);
    else if (bastone) asta(t, p.mano, p.arma === RIPOSO.arma ? s.inclina || (s.arma === 'specchio' ? 66 : 88) : p.arma, s, p.acceso);
    else if (s.arma === 'arco') arco(t, p.mano, p.corda, p.freccia, s);
    else if (['oliatore', 'bende', 'coppa'].includes(s.arma)) rimedio(t, p.mano, p.chiusi ? 40 : p.arma, s, p.acceso);
    else if (ATTREZZI[s.arma] && s.impugna !== conGranScudo) asta(t, p.mano, angolo, s, p.acceso);
  });
  su(4, () => {
    braccio(t, spallaD, p.mano, s, true);
    if (s.arma === 'dito') t.pezzo(NERO, q => { // la mano chiusa e l'indice, più lungo del dovuto
      const [a, b] = p.mano, g = p.arma * Math.PI / 180, dx = Math.cos(g), dy = -Math.sin(g);
      q.rett(a - 2, b - 2, 5, 5, s.pelle); q.rett(a - 2, b + 1, 5, 2, s.pelleOmbra); q.linea(a + dx * 2, b + dy * 2 - 1, a + dx * (p.acceso ? 9 : 7), b + dy * (p.acceso ? 9 : 7) - 1, s.pelle, 2);
    });
    if (s.arma === 'artigli') for (const [a, b] of [p.dietro, p.mano]) for (const j of [-2, 0, 2]) t.linea(a + 1, b + j, a + 5, b + j + 1, j ? s.pelle : '#ffffff');
    if (s.arma === 'arco' && p.corda > 2) braccio(t, [sx - 1, sy + 1], [p.mano[0] - 3 - p.corda, p.mano[1]], s, true);
    if (s.spalla) spallaccio(t, spallaD, s.spalla);
    if (s.sopra) s.sopra(t, p, misure);
  });
  su(5, () => {
    if (s.nocche) nocche(t, p.mano, s.nocche, s);
    if (s.scudone) scudone(t, p.mano, p.cade ? 90 : p.chiusi ? 82 : p.arma, s);
    if (p.beve) t.pezzo(NERO, q => { const [a, b] = p.dietro; q.rett(a - 3, b - 5, 5, 5, s.fiasca); q.rett(a + 2, b - 4, 3, 2, s.cinta); });
    if (p.fiato) fiato(t, sx + 7 + p.testa[0], sy - 5 + p.testa[1], p.fiato);
    if (p.affondo) for (const [h, l] of [[-6, 12], [7, 15]]) { t.rett(p.mano[0] + 25 - l, p.mano[1] + h, l, 1, s.scia); t.rett(p.mano[0] + 30 - l, p.mano[1] + h, l - 7, 1, '#ffffff'); }
    if (p.scia) {                               // la scia della lama: due archi pieni, chiaro e scuro
      const [da, a, r] = p.scia;
      for (let g = da; g <= a; g += 1) {
        const c = Math.cos(g * Math.PI / 180), d = -Math.sin(g * Math.PI / 180), k = (g - da) / (a - da);
        const spessore = Math.round(5 * Math.sin(k * Math.PI));
        for (let j = 0; j < spessore; j++) t.punto(23 + c * (r - j), 26 + d * (r - j), j < 2 ? '#ffffff' : s.fantasma ? '#8fe0dc' : s.ossa ? '#d9a67c' : s.scia || '#ffd98a');
      }
    }
  });
  return t;
}

// Cadere: la figura si inclina a scatti e resta distesa
const caduta = nome => {
  const alto = STILI[nome].tetto ? 8 : 0;     // un tetto in testa ha bisogno di più posto per distendersi
  const base = figura(nome, { mano: [30, 28], dietro: [13, 28], arma: -30, chiusi: true, cade: true, testa: [-1, 1] }), s = STILI[nome];
  const steso = (...giro) => { const t = foglioVuoto(nome), f = base.ruotata(...giro); for (const k in ADDOSSO.terra) if (s[k]) ADDOSSO.terra[k](t, s[k], s); (t.t || t).incolla(f.t || f); return t; };
  const ginocchio = figura(nome, { giu: 5, busto: -2, testa: [-1, 2], mano: [29, 36], dietro: [13, 36], piedi: [14, 28], arma: -20, chiusi: true });
  return [figura(nome, { x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [11, 25], arma: 40, chiusi: true }), ginocchio,
    steso(-35, 22, 45, 6, 0), steso(-65, 22, 45, 14 + alto / 2, -2), steso(-90, 22, 45, 19 + alto, -5), steso(-90, 22, 45, 19 + alto, -5)];
};

// Gli scheletri si smontano: cade prima il corpo, poi il cranio
const crollo = nome => {
  const s = STILI[nome], mucchio = quanto => {
    const t = new Tela(LATO, LATO);
    t.pezzo(NERO, p => {
      for (const [x0, y0, x1, y1] of [[10, 43, 20, 44], [17, 40, 27, 44], [26, 43, 37, 42], [22, 38, 33, 41]].slice(0, quanto)) {
        p.linea(x0, y0, x1, y1, s.pelle, 2);
        p.rett(x0 - 1, y0 - 1, 3, 3, s.pelleOmbra);
      }
      p.rett(16, 41, 10, 4, s.veste);
      p.rett(16, 44, 10, 1, s.vesteOmbra);
    });
    return t;
  };
  const f = [figura(nome, { x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [11, 25], arma: 20 }),
    figura(nome, { giu: 5, busto: 2, testa: [2, 1], mano: [30, 38], dietro: [13, 38], piedi: [13, 30], arma: -10 })];
  for (const [y, q] of [[27, 2], [35, 3], [32, 4], [38, 4]]) {
    const t = mucchio(q);
    testa(t, y === 32 ? 32 : 31, y, { ...s, cappuccio: false, occhi: y === 38 ? NERO : s.occhi });
    f.push(t);
  }
  return f;
};

const colpito = nome => [
  figura(nome, { x: -3, busto: -3, testa: [-2, 1], mano: [30, 24], dietro: [10, 25], piedi: [16, 25], arma: 100, chiusi: true }),
  figura(nome, { x: -1, busto: -1, testa: [-1, 1], mano: [30, 28], dietro: [13, 29], piedi: [17, 26], arma: 80, chiusi: true })];

// Gli spettri si disfano a pezzi, salendo
const svanisce = nome => [0, 1, 2, 3, 4, 5].map(i => {
  const f = figura(nome, { giu: -i, busto: -2, mano: [30, 24 - i], dietro: [11, 24 - i], arma: 40, chiusi: i > 1 }), l = f.l;
  f.px.forEach((c, n) => { const x = n % l, y = Math.floor(n / l); if ((x * 7 + y * 13 + (x >> 1) * 5 + (y >> 1) * 3) % 11 < i * 2.4 - 1) f.px[n] = null; });
  return f;
});
// Il vetro si crepa, si spacca in schegge e le schegge cadono
const frantuma = nome => {
  const base = figura(nome, { x: -2, busto: -2, testa: [-1, 1], mano: [30, 26], dietro: [12, 27], arma: 60, chiusi: true }), tela = base.t || base, L = tela.l, k = L / LATO, fondo = Math.round(TERRA * (STILI[nome].k || 1)) + 1;
  const sorte = (a, b, n) => (a * 37 + b * 101 + n * 53) % 17 / 17;
  return [0, 1, 2, 3, 4, 5].map(i => {
    const t = new Tela(L, L), lato = Math.round(4 * k);
    tela.px.forEach((c, n) => {
      if (!c) return;
      const x = n % L, y = Math.floor(n / L), a = Math.floor((x + y / 2) / lato), b = Math.floor((y - x / 3) / lato + 50), r = sorte(a, b, 1), q = sorte(a, b, 2);
      if (i < 2) { t.punto(x, y, (x + y / 2) % lato < 1 && r < 0.25 + i * 0.35 ? '#ffffff' : c); return; }
      const v = i - 1, giu = (r * 3 + v * v * (1.6 + q * 1.4)) * k;
      if (i > 3 && r > 1.1 - (i - 3) * 0.3) return;            // le schegge più piccole spariscono
      const Y = Math.min(fondo - q * 5 * k + (y % lato) * 0.6, y + giu);
      t.punto(x + (x - 22 * k) * 0.09 * v + (r - 0.5) * 3 * v, Math.min(fondo, Y), Y < y + giu && q < 0.3 ? '#ffffff' : c);
    });
    return t;
  });
};
const conSpada = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [31, 31 + g], dietro: [15, 31 + g], arma: 58 + g * 4 })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [16, 21], dietro: [28, 29], piedi: [15, 26], arma: 130 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [13, 19], dietro: [28, 27], piedi: [14, 27], arma: 150 }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [31, 18], dietro: [14, 29], piedi: [15, 30], arma: 50, scia: [40, 140, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 34], dietro: [12, 30], piedi: [14, 32], arma: -20, scia: [-40, 75, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [33, 36], dietro: [12, 31], piedi: [14, 32], arma: -32 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [32, 33], piedi: [16, 28], arma: 20 })],
});
// Un centauro: si impenna, poi parte con la lancia in resta. Quando cade si piega sulle zampe
const inCarica = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 30 + g], dietro: [15, 31 + g], arma: 76 + g * 2, coda: [0, 1, 3, 1][i] })),
  attacco: [
    figura(nome, { x: -2, busto: -1, alza: 4, passo: 1, mano: [27, 25], dietro: [18, 30], arma: 60, coda: 2 }),
    figura(nome, { x: -3, busto: -2, alza: 9, passo: 2, mano: [25, 23], dietro: [18, 29], arma: 48, coda: 4 }),
    figura(nome, { x: 3, busto: 3, passo: 5, giu: 2, mano: [29, 31], dietro: [20, 33], arma: 4, coda: 7 }),
    figura(nome, { x: 5, busto: 5, testa: [1, 1], passo: 6, giu: 3, mano: [36, 32], dietro: [20, 34], arma: 0, coda: 8 }),
    figura(nome, { x: 5, busto: 4, testa: [1, 1], passo: 4, giu: 2, mano: [34, 32], dietro: [19, 34], arma: -4, coda: 4 }),
    figura(nome, { x: 1, busto: 1, passo: 1, mano: [32, 31], arma: 40, coda: 1 })],
});
const siAccascia = nome => {
  const giu = extra => figura(nome, { x: -2, steso: true, busto: 5, testa: [4, 7], mano: [32, 37], dietro: [22, 38], arma: -8, chiusi: true, coda: -2, ...extra });
  return [figura(nome, { x: -3, busto: -4, alza: 5, testa: [-2, 0], mano: [30, 23], dietro: [12, 24], arma: 96, chiusi: true, coda: 4 }), figura(nome, { x: -2, busto: 2, giu: 4, testa: [1, 3], mano: [31, 35], dietro: [18, 36], arma: 30, chiusi: true }),
    giu({ busto: 3, testa: [2, 4], mano: [32, 35], arma: 10 }), giu(), giu(), giu()];
};
// Due colpi in una mossa sola: prima la lama dietro, poi quella davanti
const conGemelle = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g + 1, busto: 1, testa: [0, i === 2 ? 1 : 0], mano: [32, 30 + g], dietro: [14, 29 + g], piedi: [16, 28], arma: 38 + g * 5, arma2: 112 - g * 5 })),
  attacco: [
    figura(nome, { x: -2, giu: 3, busto: -1, mano: [17, 27], dietro: [12, 24], piedi: [13, 27], arma: 150, arma2: 140 }),
    figura(nome, { x: 2, giu: 2, busto: 3, mano: [15, 24], dietro: [33, 27], piedi: [13, 31], arma: 135, arma2: 5, scia: [-10, 70, 20] }),
    figura(nome, { x: 3, giu: 2, busto: 4, mano: [30, 17], dietro: [27, 33], piedi: [13, 32], arma: 75, arma2: -60, scia: [20, 110, 25] }),
    figura(nome, { x: 4, giu: 3, busto: 5, testa: [1, 1], mano: [36, 32], dietro: [14, 32], piedi: [13, 33], arma: -18, arma2: 200, scia: [-40, 75, 25] }),
    figura(nome, { x: 4, giu: 3, busto: 5, testa: [1, 1], mano: [35, 35], dietro: [13, 32], piedi: [13, 33], arma: -32, arma2: 205 }),
    figura(nome, { x: 1, giu: 2, busto: 2, mano: [33, 32], dietro: [14, 31], piedi: [15, 29], arma: 15, arma2: 140 })],
});
const conArco = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 30 + g], dietro: [16, 32 + g] })),
  attacco: [
    figura(nome, { mano: [33, 23], corda: 3, freccia: true, dietro: [28, 25] }),
    figura(nome, { x: -1, busto: -1, mano: [35, 21], corda: 7, freccia: true, dietro: [26, 23], piedi: [15, 27] }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [36, 21], corda: 12, freccia: true, dietro: [22, 23], piedi: [14, 28] }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [37, 21], corda: 0, dietro: [11, 24], piedi: [14, 28] }),
    figura(nome, { x: -1, busto: -1, mano: [36, 22], corda: 0, dietro: [11, 26], piedi: [15, 27] }),
    figura(nome, { mano: [34, 26], dietro: [14, 30] })],
});

// basso: quanto si tiene più giù chi ha in cima qualcosa di grande, che altrimenti uscirebbe dal fotogramma
const conBastone = (nome, basso = STILI[nome].basso || 0) => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 31 + g], dietro: [15, 32 + g] })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [30, 27 + basso / 2], dietro: [14, 29], arma: 95 }),
    figura(nome, { x: -1, busto: -2, mano: [28, 21 + basso], dietro: [28, 26 + basso], arma: 100, acceso: true }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [28, 20 + basso], dietro: [28, 25 + basso], arma: 105, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 26], dietro: [12, 28], piedi: [16, 29], arma: 48, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 27], dietro: [12, 29], piedi: [16, 29], arma: 44, acceso: true }),
    figura(nome, { mano: [32, 30], dietro: [14, 31], arma: 75 })],
});
// La campanella pende dalla mano alzata. Quando attacca la porta indietro sopra alla testa e la fa suonare in faccia a chi ha davanti
const conCampana = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [36, 25 + g], dietro: [15, 32 + g], arma: -84 + [0, 5, 9, 5][i] })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [33, 21], dietro: [14, 30], arma: -66 }),
    figura(nome, { x: -1, busto: -2, testa: [-1, 0], mano: [33, 19], dietro: [12, 28], piedi: [16, 27], arma: 96 }),
    figura(nome, { x: -1, giu: 1, busto: -2, testa: [-1, 0], mano: [32, 19], dietro: [12, 27], piedi: [15, 27], arma: 106 }),
    figura(nome, { x: 2, giu: 1, busto: 3, testa: [1, 1], mano: [36, 25], dietro: [12, 27], piedi: [15, 30], arma: -14, acceso: true, scia: [2, 80, 23] }),
    figura(nome, { x: 2, giu: 1, busto: 3, testa: [1, 1], mano: [36, 26], dietro: [12, 28], piedi: [15, 30], arma: -30, acceso: true }),
    figura(nome, { mano: [35, 26], dietro: [14, 31], arma: -96 })],
});
// Riempie la pala in basso, poi la rovescia davanti a sé. acceso false: la pala è vuota
const conPala = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [31, 31 + g], dietro: [16, 32 + g], arma: 64 - g * 3 })),
  attacco: [
    figura(nome, { x: -1, giu: 2, busto: 1, testa: [1, 1], mano: [24, 35], dietro: [17, 34], piedi: [15, 27], arma: -24 }),
    figura(nome, { x: -3, giu: 2, busto: -3, mano: [15, 30], dietro: [24, 32], piedi: [14, 27], arma: 160, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [26, 25], dietro: [19, 29], piedi: [15, 30], arma: 98, acceso: true, scia: [60, 150, 24] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [34, 29], dietro: [22, 32], piedi: [14, 32], arma: 4, acceso: true, scia: [-10, 85, 25] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [34, 31], dietro: [22, 33], piedi: [14, 32], arma: -8, acceso: false }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [32, 32], dietro: [17, 32], piedi: [16, 28], arma: 35 })],
});
// L'araldo alza la tromba e soffia
const conTromba = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [31, 33 + g], dietro: [16, 32 + g], arma: 68 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [31, 27], dietro: [27, 28], arma: 50 }),
    figura(nome, { x: -1, busto: -2, testa: [-1, 0], mano: [32, 20], dietro: [27, 21], arma: 30 }),
    figura(nome, { x: -1, giu: 1, busto: -3, testa: [-1, 0], mano: [32, 18], dietro: [27, 20], arma: 34, piedi: [16, 28] }),
    figura(nome, { x: 1, busto: 1, mano: [34, 17], dietro: [28, 19], arma: 18, piedi: [16, 29] }),
    figura(nome, { x: 1, busto: 1, mano: [34, 17], dietro: [28, 19], arma: 22, piedi: [16, 29] }),
    figura(nome, { mano: [32, 27], dietro: [20, 29], arma: 50 })],
});
// Il pugno parte da dietro e arriva dritto davanti
const conPugni = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 33 + g], dietro: [12, 33 + g] })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [17, 27], dietro: [28, 27], piedi: [15, 26] }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [12, 25], dietro: [28, 25], piedi: [14, 27] }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [33, 24], dietro: [14, 29], piedi: [15, 30] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [41, 25], dietro: [13, 30], piedi: [14, 32] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [40, 26], dietro: [13, 31], piedi: [14, 32] }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 30], dietro: [13, 32], piedi: [16, 28] })],
});
// Lo spettro ondeggia sospeso e graffia con tutte e due le mani
const conArtigli = nome => ({
  fermo: [0, -1, -2, -1].map((g, i) => figura(nome, { giu: g - 2, mano: [32, 27 + g], dietro: [26, 30 + g], piedi: [[18, 17, 16, 17][i], 26] })),
  attacco: [
    figura(nome, { x: -2, giu: -3, busto: -3, mano: [20, 16], dietro: [16, 18], piedi: [20, 26] }),
    figura(nome, { x: -3, giu: -4, busto: -4, mano: [16, 13], dietro: [13, 16], piedi: [21, 26] }),
    figura(nome, { x: 2, giu: -2, busto: 3, mano: [34, 20], dietro: [30, 17], piedi: [15, 26], scia: [40, 130, 23] }),
    figura(nome, { x: 4, giu: -1, busto: 4, mano: [36, 32], dietro: [33, 29], piedi: [12, 26], scia: [-40, 70, 23] }),
    figura(nome, { x: 3, giu: -1, busto: 3, mano: [35, 33], dietro: [31, 31], piedi: [13, 26] }),
    figura(nome, { x: 1, giu: -2, busto: 1, mano: [33, 29], dietro: [27, 30], piedi: [16, 26] })],
});
// Con un'arma alta o pesante cambia solo come la si tiene da fermi, perché non copra il viso
const inGuardia = (mano, arma, altro = {}) => nome => {
  const c = conSpada(nome);
  return { ...c, fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [mano[0], mano[1] + g], dietro: [15, 31 + g], arma: arma + g * 2, ...altro })) };
};
// Il martelletto del Giudice si carica sopra alla spalla e scende fino a terra
const conMartelletto = nome => ({
  ...inGuardia([37, 32], 76)(nome),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [18, 29], dietro: [28, 29], piedi: [15, 26], arma: 128 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [16, 28], dietro: [28, 28], piedi: [14, 27], arma: 142 }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [31, 27], dietro: [14, 29], piedi: [15, 30], arma: 70, scia: [40, 130, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 32], dietro: [12, 30], piedi: [14, 32], arma: -14, scia: [-40, 75, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 33], dietro: [12, 31], piedi: [14, 32], arma: -20 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 32], piedi: [16, 28], arma: 30 })],
});
// Il becchino si appoggia alla vanga. Per colpire la pianta, la carica piena di terra e la porta giù con tutta la schiena
const conVanga = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [42, 24 + g], dietro: [33, 32 + g], piedi: [17, 27], arma: -90 })),
  attacco: [
    figura(nome, { x: -1, giu: 2, busto: 1, testa: [1, 1], mano: [27, 34], dietro: [18, 32], piedi: [15, 27], arma: -30, acceso: true }),
    figura(nome, { x: -3, giu: 1, busto: -4, testa: [-2, 0], mano: [16, 26], dietro: [27, 28], piedi: [14, 27], arma: 136, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [29, 24], dietro: [20, 28], piedi: [15, 30], arma: 74, acceso: true, scia: [50, 140, 25] }),
    figura(nome, { x: 2, giu: 3, busto: 4, testa: [1, 1], mano: [33, 30], dietro: [23, 33], piedi: [14, 32], arma: -18, scia: [-30, 75, 25] }),
    figura(nome, { x: 2, giu: 3, busto: 4, testa: [1, 1], mano: [33, 31], dietro: [23, 34], piedi: [14, 32], arma: -26, acceso: false }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [39, 25], dietro: [30, 32], piedi: [16, 28], arma: -76 })],
});
// Il testimone non porta armi: alza il braccio e punta il dito
const conDito = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, busto: 1, testa: [0, i === 2 ? 1 : 0], mano: [34, 26 + g], dietro: [14, 32 + g], arma: 8 })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [27, 18], dietro: [13, 30], arma: 80 }),
    figura(nome, { x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [24, 13], dietro: [12, 29], piedi: [15, 27], arma: 100 }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [34, 17], dietro: [12, 29], piedi: [15, 29], arma: 40 }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [38, 23], dietro: [10, 28], piedi: [14, 31], arma: 0, acceso: true }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [38, 24], dietro: [10, 29], piedi: [14, 31], arma: -3, acceso: true }),
    figura(nome, { busto: 1, mano: [35, 25], dietro: [13, 31], arma: 5 })],
});
// Chi porta uno scudo davanti a sé non lo alza mai: lo tira indietro e poi ci si butta contro. avanti: fin dove arriva il braccio
const conScudo = avanti => nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [avanti - 4, 31 + (g >> 1)], dietro: [15, 32 + g], arma: 90 })),
  attacco: [
    figura(nome, { x: -2, giu: 1, busto: -1, mano: [avanti - 9, 30], dietro: [14, 30], piedi: [15, 26], arma: 94 }),
    figura(nome, { x: -3, giu: 2, busto: -2, mano: [avanti - 11, 30], dietro: [12, 29], piedi: [12, 25], arma: 100 }),
    figura(nome, { x: 1, giu: 1, busto: 3, mano: [avanti - 4, 29], dietro: [12, 28], piedi: [13, 29], arma: 86 }),
    figura(nome, { x: 3, giu: 3, busto: 5, testa: [1, 1], mano: [avanti, 30], dietro: [14, 30], piedi: [12, 32], arma: 80 }),
    figura(nome, { x: 3, giu: 3, busto: 5, testa: [1, 1], mano: [avanti - 1, 30], dietro: [14, 31], piedi: [12, 32], arma: 82 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [avanti - 4, 31], piedi: [16, 28], arma: 88 })],
});
// Chi cura tiene il rimedio bene in vista; quando lo usa lo alza sopra alla testa, poi lo porge. fermo, su, porge: come lo inclina; basso: quanto lo alza di meno
const conRimedio = (fermo, su, porge, basso = 0) => nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [34, 28 + g], dietro: [15, 32 + g], arma: fermo })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [32, 25], dietro: [14, 30], arma: su }),
    figura(nome, { x: -1, busto: -2, testa: [-1, 0], mano: [33, 21 + basso], dietro: [28, 26 + basso], arma: su, acceso: true }),
    figura(nome, { x: -1, giu: 1, busto: -2, testa: [-1, 0], mano: [33, 20 + basso], dietro: [28, 25 + basso], arma: su, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 25], dietro: [12, 28], piedi: [16, 29], arma: porge, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 26], dietro: [12, 29], piedi: [16, 29], arma: porge, acceso: true }),
    figura(nome, { mano: [33, 27], dietro: [14, 31], arma: fermo })],
});
// Beve dalla fiasca, gonfia il petto e soffia sulla torcia
const conFiato = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [34, 33 + g], dietro: [14, 31 + g], arma: 78 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, testa: [-1, 0], mano: [34, 33], dietro: [26, 20], arma: 70, beve: true }),
    figura(nome, { x: -2, busto: -3, testa: [-2, -1], mano: [33, 32], dietro: [24, 18], piedi: [16, 26], arma: 66, beve: true }),
    figura(nome, { x: -3, giu: 1, busto: -4, testa: [-1, 0], mano: [30, 32], dietro: [9, 27], piedi: [14, 26], arma: 70, fiato: 0.35 }),
    figura(nome, { x: -2, giu: 1, busto: 1, testa: [1, 1], mano: [32, 35], dietro: [9, 28], piedi: [14, 28], arma: 72, fiato: 0.88 }),
    figura(nome, { x: -2, giu: 1, busto: 1, testa: [1, 1], mano: [32, 35], dietro: [9, 29], piedi: [14, 28], arma: 74, fiato: 0.78 }),
    figura(nome, { x: -1, mano: [33, 34], dietro: [13, 31], arma: 78 })],
});
// Il Giardino d'inverno. paglia: ciuffi che escono dalle maniche, dal collo e dalla cinta; pezze: toppe cucite sulla veste; sacco: la testa è un sacco di tela con gli occhi tagliati;
// falda: un cappello largo [colore, ombra, nastro, ciò che c'è sopra]; fiori: tre sulla veste; rami: due corna di legno, spoglie o fiorite
const GIARDINIERA = {
  k: 2, lato: 132, dx: 10, dy: 14, largo: 6, braccia: 5, pelle: '#f0c4a0', pelleOmbra: '#b0805c', capelli: '#a8482c', capelliLuce: '#e07a48', lunghi: true, veste: '#4f8a4a', vesteOmbra: '#2f5a38', vesteLuce: '#8cc06a', bracci: '#fbf4e4', cinta: '#e8b84c', tunica: true,
  balza: ['#fbf4e4', '#e8b84c'], fiori: ['#ff8468', '#ffd24a', '#ffffff'], falda: ['#ecc878', '#b08a44', '#d9542b', '#ff8468'], rami: ['#7a5030', '#8cc06a'], manto: '#8a3f2a', mantoOmbra: '#5c2820', bordoManto: '#ffd24a', orloManto: '#ffd24a',
  arma: 'cesoie', legno: '#7a4a2c', ferro: '#c4ccd8', ferroLuce: '#ffffff', anello: '#e8b84c', scia: '#ffe08a',
};
Object.assign(STILI, {
  spaventapasseri: {
    k: 1.75, lato: 98, dx: 7, dy: 4, largo: 6, braccia: 5, pelle: '#d8b878', pelleOmbra: '#a08048', capelli: '#ecc858', capelliLuce: '#fff0a0', veste: '#a8502c', vesteOmbra: '#6e3020', vesteLuce: '#d8804c', gambe: '#4a5a86', stivali: '#5a4030', bracci: '#a8502c', cinta: '#e0c890',
    sacco: ['#e0c890', '#a88c54', '#2a1a1c', '#ff9a2c'], paglia: ['#ecc858', '#b8903c'], pezze: ['#4a5a86', '#e8b84c'], falda: ['#8a5a34', '#5c3a24', '#c23a3a', '#ecc858'],
    arma: 'tridente', legno: '#7a4a2c', ferro: '#8d93a6', ferroLuce: '#e4e8f0', scia: '#ffe08a',
  },
  giardiniera: GIARDINIERA,
  // La stessa, d'inverno: le foglie sono cadute, i fiori sono di brina
  'giardiniera-inverno': { ...GIARDINIERA, pelle: '#d4e0f0', pelleOmbra: '#8c9cc0', capelli: '#c4d8f0', capelliLuce: '#ffffff', veste: '#4a78b0', vesteOmbra: '#2c4a7c', vesteLuce: '#9cd0f0', cinta: '#dff4ff', balza: ['#ffffff', '#9cd0f0'],
    fiori: ['#ffffff', '#bfe8fa', '#ffffff'], falda: ['#dce8f4', '#94a8c8', '#4a78b0', '#ffffff'], rami: ['#5a5468', '#e4f8ff'], manto: '#34486e', mantoOmbra: '#1f2c4c', bordoManto: '#ffffff', orloManto: '#bfe8fa', ferro: '#9cd0f0', anello: '#dff4ff', scia: '#bfe8fa' },
});

// Il Pozzo. tetto: la tettoia di un pozzo al posto del cappello [tegole, ombra, luce, trave, soldo appeso]; scialle: sulle spalle; monete: infilate alla cinta; conci: la gonna di pietre
const conRetino = nome => ({
  ...inGuardia([35, 32], 74, { acceso: false })(nome),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [18, 28], dietro: [28, 29], piedi: [15, 26], arma: 122 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [16, 28], dietro: [28, 28], piedi: [14, 27], arma: 138 }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [31, 27], dietro: [14, 29], piedi: [15, 30], arma: 66, scia: [40, 130, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 31], dietro: [12, 30], piedi: [14, 32], arma: 2, acceso: true, scia: [-30, 75, 25] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 32], dietro: [12, 31], piedi: [14, 32], arma: -6, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 32], piedi: [16, 28], arma: 40 })],
});
const CUSTODE = {
  k: 2, lato: 132, dx: 10, dy: 14, largo: 6, braccia: 5, pelle: '#f0ccb0', pelleOmbra: '#b88470', capelli: '#dce8f0', capelliLuce: '#ffffff', treccia: true, veste: '#2f78a0', vesteOmbra: '#1c4c70', vesteLuce: '#6cc4e0', bracci: '#d8f0f4', cinta: '#ffd24a', tunica: true,
  onde: '#bfeaf6', balza: ['#8cd8ec', '#eafcff'], scialle: ['#4a4488', '#312c60', '#8c84d0', '#c4bcf0'], monete: ['#ffd24a', '#a8691c'], occhialini: '#e8b84c', tetto: ['#a8503c', '#702c2c', '#e08a64', '#7a5030', '#ffd24a'], manto: '#1f5a80', mantoOmbra: '#123c5c', bordoManto: '#6cc4e0', orloManto: '#8cd8ec',
  arma: 'retino', legno: '#8a5a34', ferro: '#c08a34', ferroLuce: '#ffe08a', retina: ['#2c5c78', '#d8f0f4'], globo: '#ffd24a', globoLuce: '#fff6d0', scia: '#8cd8ec',
};
Object.assign(STILI, {
  custode: CUSTODE,
  // La stessa, quando si fa muro: pietra bagnata, muschio, e gli occhi accesi dietro alle lenti
  'custode-pietra': { ...CUSTODE, pelle: '#b4bcc4', pelleOmbra: '#747e8c', capelli: '#8c98a4', capelliLuce: '#c8d4dc', veste: '#7c8896', vesteOmbra: '#4c5664', vesteLuce: '#b8c4ce', bracci: '#98a4b0', onde: null, balza: ['#66727f', '#a4b0bc'], conci: ['#4c5664', '#a4b0bc'], venature: '#4c5664',
    scialle: ['#6c8c44', '#46602e', '#a4c45c', '#587838'], lenti: '#ffd24a', occhialini: '#3e4654', tetto: ['#66727f', '#424c5a', '#a4b0bc', '#58544e', '#ffd24a'], muschioTetto: '#7a9c42', manto: '#4c5664', mantoOmbra: '#343c48', bordoManto: '#7a9c42', orloManto: '#7a9c42',
    legno: '#66727f', ferro: '#7c8896', ferroLuce: '#d8e4ec', retina: ['#343c48', '#98a4b0'], scia: '#c8d4dc' },
  // I due nell'acqua, una figura sola: questo è John, Jane la mette specchio() da GEMELLA
  riflesso: { k: 1.75, lato: 98, dx: 7, dy: 4, largo: 6, braccia: 5, pelle: '#e2aa7c', pelleOmbra: '#b5764f', capelli: '#5b3423', capelliLuce: '#a86844', veste: '#d04a30', vesteOmbra: '#8c2c2c', vesteLuce: '#ff8a5c', gambe: '#3b3a50', stivali: '#5a3a2a', bracci: '#a4accc', cinta: '#ffd24a',
    arma: 'spada', lama: '#f4fbff', lamaOmbra: '#8d93a6', lungaLama: 19, larga: 4, guardia: '#ffd24a', scia: '#bfeaf6' },
});
const GEMELLA = { pelle: '#f4c49c', pelleOmbra: '#c08560', capelli: '#b8402c', capelliLuce: '#f07c50', veste: '#e0a02c', vesteOmbra: '#94601c', vesteLuce: '#ffdc6c', gambe: '#4a3c70', stivali: '#7a4c34', bracci: '#7a4c34', cinta: '#fff0c4', lunghi: true, arma: 'niente', manto: '#3a8a6c', mantoOmbra: '#225a48', bordoManto: '#8cdcb0', orloManto: '#8cdcb0', mantoLungo: 0.8 };
/* Il Riflesso. Metà di dietro Jane, con l'arco, metà davanti John, con la spada: i loro colori sotto a un velo d'acqua, divisi da una crepa di luce, e le righe che ondeggiano.
   fase: a che punto è l'onda; ampia: di quanti pixel sposta; via: quanto è già tornato nella pozza */
function specchio(posa, { fase = 0, ampia = 1.2, via = 0 } = {}) {
  const s = STILI.riflesso, L = s.lato, p = { ...RIPOSO, ...posa }, lui = figura('riflesso', posa).t;
  veste = GEMELLA; const lei = figura('riflesso', posa).t; veste = null;
  const px = v => Math.round(v * s.k), velo = new Map(), bagna = (c, k = 0.36) => { const id = c + k; if (!velo.has(id)) velo.set(id, '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + [0x3c, 0xa0, 0xd0][n] * k).toString(16).padStart(2, '0')).join('')); return velo.get(id); };
  const alto = 22 + p.giu, basso = 34 + p.giu, taglio = y => { const v = (y - s.dy) / s.k, k = Math.max(0, Math.min(1, (v - alto + 14) / (basso - alto + 14))); return px((22 + p.x + p.busto + 3.5) * (1 - k) + (22 + p.x + 0.5) * k) + s.dx + [0, 1, 2, 1, 0, -1, -2, -1][Math.floor(y / 2) % 8]; };
  const intero = new Tela(L, L), arma = new Scala(intero, s.k, s.dx, s.dy), [u, v] = p.dietro;
  arma.pezzo(NERO, q => { for (let j = -13; j <= 13; j++) q.rett(u - 7 + (j / 13) ** 2 * 7, v + j, 2, 1, Math.abs(j) > 10 ? '#fff0c4' : '#c8824c'); q.linea(u, v - 13, u, v + 13, '#f4fbff'); });       // l'arco, nella mano dietro
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const m = taglio(y), c = (x < m ? lei : lui).leggi(x, y);
    if (c) intero.punto(x, y, (x === m || x === m - 1) && c !== NERO && lui.leggi(x + 2, y) && lei.leggi(x - 2, y) ? '#f4ffff' : c);
  }
  const t = new Tela(L, L), terra = px(TERRA) + s.dy, onda = y => Math.round(Math.sin(y / 5 + fase * 1.6) * ampia * (0.4 + 0.6 * Math.max(0, (y - 20) / terra)));
  const pozza = (rx, ry, c, dy = 0) => t.ellisse(px(22) + s.dx, terra - 1 + dy, rx, ry, c);
  pozza(38 + via * 6, 7, '#1c4a6c'); pozza(36 + via * 6, 6, '#3f8cb4'); pozza(27, 4, '#2c6c94', 1);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const Y = terra - (terra - y) / (1 - via || 1), c = via < 1 && Y >= 0 && y <= terra + 1 && intero.leggi(x - onda(y), Math.round(Y));
    if (c) t.punto(x, y, c === NERO ? '#123450' : c === '#f4ffff' ? c : (y + fase * 3) % 13 < 1 ? bagna(c, 0.72) : bagna(c));
  }
  for (const [a, b, l] of [[-30, 2, 12], [14, 4, 16], [-12, 5, 9]]) t.rett(px(22) + s.dx + a + (fase % 2) * 2, terra - 1 + b - 2, l, 1, '#bfeaf6');       // l'acqua gli passa davanti ai piedi
  return t;
}
const conSpecchio = () => {
  const fermo = [0, 1, 1, 0].map((g, i) => specchio({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 30 + g], dietro: [13, 30 + g], arma: 58 + g * 4 }, { fase: i }));
  const attacco = [{ x: -1, busto: -2, mano: [16, 21], dietro: [26, 29], piedi: [15, 26], arma: 130 }, { x: -2, giu: 1, busto: -3, mano: [13, 19], dietro: [26, 27], piedi: [14, 27], arma: 146 }, { x: 2, giu: 1, busto: 3, mano: [31, 18], dietro: [12, 29], piedi: [15, 30], arma: 50, scia: [40, 140, 24] },
    { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 34], dietro: [11, 30], piedi: [14, 32], arma: -14, scia: [-40, 75, 25] }, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [33, 35], dietro: [11, 31], piedi: [14, 32], arma: -20 }, { x: 1, giu: 1, busto: 1, mano: [32, 33], dietro: [13, 31], piedi: [16, 28], arma: 20 }].map((q, i) => specchio(q, { fase: i }));
  const male = { x: -3, busto: -3, testa: [-2, 1], mano: [30, 24], dietro: [10, 25], piedi: [16, 25], arma: 100, chiusi: true }, piu = [2, 3, 4, 5, 5, 0], via = [0, 0.2, 0.5, 0.8, 1, 1];
  return { fermo, attacco, colpito: [specchio(male, { ampia: 3, fase: 1 }), specchio({ ...male, x: -1, busto: -1 }, { ampia: 2, fase: 2 })], morte: via.map((v, i) => specchio({ ...male, x: -1, busto: -1, arma: 60 }, { fase: i, ampia: piu[i], via: v })) };
};

/* Le macchine senza braccia: disegnate a parte, con una posa più semplice.
   apre: da 0 a 2, quanto si apre la bocca di fuoco. chiusi: spenta */
const MACCHINE = {
  // Un drone rotondo che gira sospeso, con due eliche e un becco che sputa scintille
  scintilla: { vola: true, disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 26 + giu;
    t.pezzo(NERO, p => {
      for (const d of [-9, 9]) { p.rett(a + d - 1, b - 10, 2, 7, '#7d6a5a'); p.rett(a + d - (gira ? 6 : 3), b - 12, gira ? 12 : 6, 2, gira ? '#d8d2c0' : '#a59a8c'); }
      p.rett(a - 11, b - 4, 22, 4, '#6b4a3a');
    });
    t.pezzo(NERO, p => {
      p.ellisse(a, b, 9, 9, '#b0561c');
      p.poligono([[a - 9, b], [a - 6, b + 7], [a, b + 9], [a + 2, b + 5], [a - 4, b - 2]], '#6e3018');
      p.rett(a - 4, b - 8, 8, 2, '#e88a3c');
      p.rett(a - 9, b + 1, 18, 2, '#d19a48');
    });
    t.pezzo(NERO, p => { p.ellisse(a + 4, b - 1, 4, 4, '#241318'); if (!chiusi) { p.ellisse(a + 4, b - 1, 2 + apre / 2, 2 + apre / 2, '#ffb347'); p.rett(a + 4, b - 2, 2, 2, '#fff0a8'); } });
    t.pezzo(NERO, p => { p.rett(a + 8, b + 3, 5 + apre, 3, '#7d8198'); if (apre) p.rett(a + 13 + apre, b + 2 - apre / 2, 2 + apre, 4 + apre, apre > 1 ? '#fff0a8' : '#ffb347'); });
    t.pezzo(NERO, p => { p.poligono([[a - 4, b + 9], [a + 3, b + 9], [a, b + 14 + (gira ? 1 : 0)]], chiusi ? '#4a3a3a' : '#ff8a3c'); });
  } },
  // Un grande mantice con le ruote: si gonfia e si schiaccia
  mantice: { disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 20 + x, alto = 14 - apre * 4 + gira, cima = 38 + giu - alto - 6;
    t.pezzo(NERO, p => { p.rett(a - 14, 37, 26, 4, '#6b4a34'); p.rett(a - 14, 37, 26, 1, '#97704e'); });
    for (const d of [-9, 8]) t.pezzo(NERO, p => { p.ellisse(a + d, 41, 4, 4, '#555a72'); p.rett(a + d - 1, 40, 3, 3, '#a4a9bd'); });
    t.pezzo(NERO, p => {                     // il cuoio a pieghe
      p.rett(a - 12, cima + 5, 20, alto + 1, '#7d3f30');
      for (let y = cima + 6; y < cima + alto + 5; y += 4) { p.rett(a - 14, y, 24, 2, '#a85a40'); p.rett(a - 14, y + 2, 24, 1, '#54281f'); }
    });
    t.pezzo(NERO, p => { p.rett(a - 15, cima, 26, 5, '#97704e'); p.rett(a - 15, cima, 26, 1, '#c79a6a'); p.rett(a - 15, cima + 4, 26, 1, '#5a3d2a'); p.rett(a - 17, cima - 5, 3, 9, '#a4a9bd'); });
    t.pezzo(NERO, p => { p.rett(a - 3, cima - 1, 9, 5, '#241318'); if (!chiusi) { p.rett(a - 2, cima + 1, 2, 2, '#ffb347'); p.rett(a + 3, cima + 1, 2, 2, '#ffb347'); } });
    t.pezzo(NERO, p => {
      p.poligono([[a + 11, 31], [a + 19, 33], [a + 19, 37], [a + 11, 39]], '#7d8198'); p.linea(a + 12, 32, a + 18, 34, '#b6bfd8');
      if (apre) { p.poligono([[a + 20, 33], [a + 23 + apre, 31 - apre], [a + 23 + apre, 39 + apre], [a + 20, 37]], '#ff8a3c'); p.rett(a + 20, 34, 2 + apre, 3, '#fff0a8'); }
    });
  } },
  // Una stufa che cammina: quattro gambe di ferro e lo sportello che si spalanca
  fornace: { k: 1.3, lato: 76, dx: 6, disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 26 + giu;
    for (const [d, c] of [[-11, '#3b3440'], [6, '#3b3440'], [-7, '#5a4f5c'], [10, '#5a4f5c']]) t.pezzo(NERO, p => { p.linea(a + d, b + 9, a + d + (d > 0 ? 2 : -2), 42, c, 4); p.rett(a + d + (d > 0 ? 0 : -4), 42, 6, 3, c); });
    t.pezzo(NERO, p => { p.rett(a - 9, b - 23, 6, 12, '#5a4f5c'); p.rett(a - 11, b - 25, 10, 3, '#8a7c88'); if (!chiusi) p.rett(a - 8, b - 28 - gira, 4, 3 + gira, '#ff8a3c'); });
    t.pezzo(NERO, p => {
      p.poligono([[a - 12, b - 9], [a - 8, b - 13], [a + 9, b - 13], [a + 13, b - 9], [a + 13, b + 10], [a - 12, b + 10]], '#8c3a26');
      p.rett(a - 12, b - 8, 4, 18, '#57231d'); p.rett(a - 7, b - 12, 16, 2, '#c0603c');
      p.rett(a - 12, b + 7, 25, 2, '#d19a48'); p.rett(a - 12, b - 9, 25, 1, '#d19a48');
      for (const d of [-9, 10]) p.rett(a + d, b - 7, 2, 2, '#d19a48');
    });
    t.pezzo(NERO, p => {                     // due occhi sopra allo sportello
      p.rett(a - 3, b - 7, 5, 3, '#241318'); p.rett(a + 5, b - 7, 5, 3, '#241318');
      if (!chiusi) { p.rett(a - 1, b - 7, 3, 2, '#ffe08a'); p.rett(a + 7, b - 7, 3, 2, '#ffe08a'); }
    });
    t.pezzo(NERO, p => {
      const h = 4 + apre * 2;
      p.rett(a - 5, b, 16, h, '#241318');
      if (!chiusi) { p.rett(a - 4, b + 1, 14, h - 2, '#ff8a3c'); if (apre) p.rett(a - 2, b + 2, 10, h - 4, '#fff0a8'); }
      for (let i = 0; i < 4; i++) p.rett(a - 3 + i * 4, b, 1, h, '#57231d');
    });
  } },
  // Un globo dentro a tre anelli d'ottone, su un treppiede. Quando si carica gli anelli si aprono e il globo si accende
  astrolabio: { k: 1.3, lato: 76, dx: 6, rottami: ['#c08a34', '#fff0b0', '#4a5cb0'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 21 + giu, O = '#e0a83c', S = '#94642a', L = '#fff0b0', anello = (p, rx, ry, c, l) => {
      for (let g = 0; g < 360; g += 3) p.rett(a + Math.cos(g * Math.PI / 180) * rx, b + Math.sin(g * Math.PI / 180) * ry, 1.4, 1.4, g > 190 && g < 280 ? l : c);
    };
    for (const [d, c] of [[-10, S], [11, O], [1, O]]) t.pezzo(NERO, p => { p.linea(a, b + 12, a + d, 43, c, 2); p.rett(a + d - 2, 43, 5, 2, c); });
    t.pezzo(NERO, p => { p.rett(a - 4, b + 12, 9, 4, S); p.rett(a - 4, b + 12, 9, 1, L); });
    t.pezzo(NERO, p => anello(p, 15 + apre, 15 + apre, S, O));
    t.pezzo(NERO, p => {
      p.ellisse(a, b, 8, 8, '#3a4690'); p.poligono([[a - 8, b], [a - 5, b + 6], [a, b + 8], [a + 3, b + 5], [a - 3, b - 2]], '#262f68');
      p.poligono([[a - 2, b - 6], [a + 4, b - 5], [a + 3, b - 1], [a - 1, b - 2]], '#8090dc');
      if (!chiusi) { p.ellisse(a + 4, b + 1, 2 + apre, 2 + apre, '#ffe08a'); p.rett(a + 4, b, 1 + apre, 2 + apre, '#ffffff'); }
    });
    t.pezzo(NERO, p => anello(p, 15, 4 + gira + apre * 2, O, L));
    t.pezzo(NERO, p => anello(p, 5 + gira + apre * 2, 15, O, L));
    t.pezzo(NERO, p => { p.rett(a - 1, b - 19 - apre, 3, 4, O); p.ellisse(a + 0.5, b - 20 - apre, 2, 2, L); });
  } },
  // Il Giardino d'inverno. L'estate: un girasole che si carica di sole, con la faccia nel mezzo
  girasole: { rottami: ['#4a6a2c', '#ffd24a', '#6a3a1c'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 17 + giu, V = '#5c8a34', S = '#3a5e26', L = '#8fc04c', raggio = 9 + apre;
    t.pezzo(NERO, p => { p.linea(20, 44, a - 1, b + 6, S, 4); p.linea(21, 44, a, b + 6, V, 2); });
    t.pezzo(NERO, p => { p.poligono([[20, 38], [8, 30 + gira], [5, 36 + gira], [12, 41]], V); p.linea(19, 38, 8, 34 + gira, L); });
    t.pezzo(NERO, p => { p.poligono([[21, 36], [33, 29 - gira - apre], [37, 34 - gira - apre], [30, 39]], V); p.linea(22, 36, 34, 33 - gira - apre, L); });
    t.pezzo(NERO, p => { p.poligono([[11, 46], [14, 42], [28, 42], [32, 46]], '#6b4630'); p.rett(13, 43, 16, 1, '#97704e'); });
    t.pezzo('#7a4a14', p => {                 // due corone di petali
      for (const [r, c, da] of [[raggio + 4, '#f0a024', 0], [raggio + 2, '#ffd24a', 15]]) for (let g = da; g < 360; g += 30) {
        const u = Math.cos((g + gira * 8) * Math.PI / 180), v = Math.sin((g + gira * 8) * Math.PI / 180);
        p.poligono([[a + u * r, b + v * r], [a + u * 6 - v * 3, b + v * 6 + u * 3], [a + u * 6 + v * 3, b + v * 6 - u * 3]], c);
      }
    });
    t.pezzo(NERO, p => {
      p.ellisse(a, b, 7, 7, apre > 1 ? '#ffb347' : apre ? '#c86a24' : '#7a4524'); p.poligono([[a - 7, b], [a - 5, b + 5], [a, b + 7], [a - 1, b + 3], [a - 4, b]], '#54301c');
      for (const [i, j] of [[-3, -5], [0, -6], [3, -5], [-5, -2]]) p.punto(a + i, b + j, '#c08a4c');
      if (chiusi) { p.rett(a, b - 1, 3, 1, NERO); p.rett(a + 4, b - 1, 2, 1, NERO); }
      else { p.poligono([[a - 1, b - 3], [a + 2, b - 2], [a + 2, b], [a - 1, b]], '#fff6d0'); p.rett(a + 4, b - 2, 2, 2, '#fff6d0'); p.rett(a + 1, b - 1, 1, 1, NERO); p.rett(a + 5, b - 1, 1, 1, NERO); }
      if (apre) { p.ellisse(a + 3, b + 3, 2 + apre / 2, 1 + apre, '#fff6d0'); } else p.linea(a, b + 4, a + 5, b + 3, NERO);
    });
    if (apre > 1) t.pezzo('#ff9a2c', p => { p.poligono([[a + 8, b + 1], [a + 16, b - 4], [a + 23, b + 3], [a + 16, b + 10], [a + 8, b + 5]], '#ffe08a'); p.rett(a + 9, b + 2, 9, 3, '#ffffff'); });
  } },
  // Una vespa dentro a una goccia d'ambra che si è svegliata
  vespa: { vola: true, rottami: ['#b8641c', '#ffd98a', '#241318'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 21 + x, b = 25 + giu, A = '#f0a02c', O = '#b8641c', L = '#ffe0a0', N = '#2c1a24';
    for (const [d, c] of [[-3, '#a8c4dc'], [3, '#dceefa']]) t.pezzo('#4a5a78', p => p.poligono(gira ? [[a + d, b - 4], [a + d - 12, b - 17], [a + d - 4, b - 19], [a + d + 4, b - 6]] : [[a + d, b - 4], [a + d - 17, b - 10], [a + d - 14, b - 3], [a + d + 2, b - 2]], c));
    t.pezzo(NERO, p => { for (const d of [-1, 3, 7]) p.linea(a + d, b + 3, a + d - 2, b + 10, N); });
    t.pezzo(NERO, p => {                      // l'addome si piega in avanti quando punge
      const c = apre ? [[0, 5, 5], [2, 11, 5], [7, 15 - apre, 4]] : [[-6, 2, 6], [-11, 6, 5], [-14, 11, 3]];
      for (const [d, e, r] of c) { p.ellisse(a + d, b + e, r, r, A); p.linea(a + d - r + 1, b + e, a + d + r - 1, b + e - 1, N, 2); }
      p.punto(a - 7, b - 1, L);
      if (apre) { p.poligono([[a + 9, b + 12], [a + 17 + apre * 2, b + 13], [a + 10, b + 17]], '#ffffff'); } else p.poligono([[a - 15, b + 13], [a - 17, b + 19], [a - 12, b + 14]], '#fbf4e4');
    });
    t.pezzo(NERO, p => { p.ellisse(a + 1, b - 1, 6, 6, A); p.poligono([[a - 5, b], [a - 2, b + 5], [a + 3, b + 5], [a - 1, b + 2]], O); p.rett(a - 1, b - 5, 4, 2, L); });
    t.pezzo(NERO, p => {
      p.linea(a + 10, b - 8, a + 14, b - 14, N); p.linea(a + 8, b - 8, a + 9, b - 15, N);
      p.ellisse(a + 9, b - 3, 5, 5, A); p.rett(a + 6, b - 8, 5, 2, L);
      if (chiusi) p.rett(a + 9, b - 3, 4, 1, N); else { p.ellisse(a + 11, b - 4, 2, 3, '#b8283c'); p.punto(a + 11, b - 6, '#ffffff'); }
      p.linea(a + 12, b + 1, a + 15, b + 3 + apre, N, 2);
    });
  } },
  // Un groviglio di rami che cammina, con le more e due occhi in fondo
  rovo: { rottami: ['#3f5a2c', '#7ca044', '#a8323a'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 21 + x, b = 29 + giu, V = '#55803a', S = '#34552a', L = '#8cb454', M = '#a8325a', ML = '#e87a9a';
    const ramo = (p, punti, c, s) => { punti.forEach((q, i) => i && p.linea(...punti[i - 1], ...q, c, s)); for (let i = 1; i < punti.length; i++) { const [u, v] = punti[i]; p.linea(u, v, u + 2, v - 3, '#e8dcc0'); } };
    t.pezzo(NERO, p => ramo(p, [[a - 8, b + 4], [a - 15, b - 4 - gira], [a - 13, b - 14 - gira], [a - 7, b - 18 - gira]], S, 3));
    t.pezzo(NERO, p => { for (const [d, e] of [[-10, -3], [-4, 1], [4, -1], [9, 3]]) { p.linea(a + d, b + 6, a + d + e, 44, S, 3); p.rett(a + d + e - 1, 44, 4, 2, S); } });
    t.pezzo(NERO, p => {
      p.ellisse(a, b, 13, 11, S);
      for (const [u, v, r] of [[-5, -3, 7], [4, -4, 7], [-1, 3, 8]]) for (let g = 0; g < 360; g += 8) p.rett(a + u + Math.cos(g * Math.PI / 180) * r, b + v + Math.sin(g * Math.PI / 180) * r * 0.8, 2, 2, g > 180 && g < 300 ? L : V);
      for (const [u, v] of [[-11, -6], [-5, -11], [3, -11], [11, -5], [12, 3], [-12, 4]]) p.linea(a + u * 0.9, b + v * 0.9, a + u * 1.25, b + v * 1.25, '#e8dcc0');
      p.ellisse(a + 5, b - 1, 6, 5, '#141a16');
      if (!chiusi) for (const d of [3, 7]) { p.rett(a + d, b - 3, 2, 3, '#ffe08a'); p.punto(a + d + 1, b - 2, '#ffffff'); }
    });
    for (const [u, v] of [[-8, 1], [-3, -8], [-2, 7]]) t.pezzo(NERO, p => { p.ellisse(a + u, b + v, 2, 2, M); p.punto(a + u, b + v - 1, ML); });
    t.pezzo(NERO, p => ramo(p, apre ? [[a + 6, b + 5], [a + 13, b + 1 - apre * 2], [a + 19, b - 2 - apre], [a + 22 + apre, b + 2]] : [[a + 7, b + 5], [a + 14, b + 1], [a + 15, b - 8 + gira], [a + 10, b - 13 + gira]], V, 3));
  } },
  // L'inverno: un pupazzo di neve che lancia quella che ha intorno
  pupazzo: { rottami: ['#dce8f4', '#ffffff', '#e8742c'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 20 + x, b = 26 + giu, B = '#f4f8fc', O = '#a8bcd8', L = '#ffffff', R = '#c23a3a';
    t.pezzo(NERO, p => { p.linea(a - 6, b, a - 14, b - 6 + gira, '#6b4630', 2); p.linea(a - 14, b - 6 + gira, a - 17, b - 5 + gira, '#6b4630'); p.linea(a - 13, b - 6 + gira, a - 15, b - 10 + gira, '#6b4630'); });
    const palla = (u, v, r) => t.pezzo('#3a4866', p => { p.ellisse(u, v, r, r * 0.92, B); p.poligono([[u - r, v], [u - r * 0.7, v + r * 0.6], [u, v + r * 0.92], [u + r * 0.4, v + r * 0.75], [u - r * 0.3, v + r * 0.4], [u - r * 0.7, v - 1]], O); p.rett(u, v - r + 2, r * 0.6, 2, L); });
    palla(a, 38, 10); palla(a + 1, b, 8);
    t.pezzo(NERO, p => { for (const v of [0, 4]) p.rett(a + 4, b + v, 2, 2, NERO); });
    palla(a + 2, b - 12, 6.5);
    t.pezzo(NERO, p => { p.poligono([[a - 5, b - 8], [a + 9, b - 8], [a + 8, b - 5], [a - 4, b - 5]], R); p.poligono([[a - 4, b - 6], [a, b - 6], [a - 3, b + 4 + gira], [a - 7, b + 3 + gira]], R); p.rett(a - 7, b + 1 + gira, 4, 1, '#f0a08c'); p.rett(a - 4, b - 8, 12, 1, '#e8746a'); });
    t.pezzo(NERO, p => { p.poligono([[a + 6, b - 13], [a + 15, b - 11], [a + 6, b - 10]], '#e8742c'); p.rett(a + 7, b - 12, 4, 1, '#ffb05c'); });
    if (chiusi) for (const d of [2, 6]) t.rett(a + d, b - 14, 2, 1, NERO); else { t.rett(a + 2, b - 15, 2, 3, NERO); t.rett(a + 6, b - 15, 2, 3, NERO); t.linea(a, b - 17, a + 4, b - 16, NERO); }
    t.pezzo(NERO, p => { p.rett(a - 3, b - 25, 10, 8, '#2f3a54'); p.rett(a - 6, b - 18, 16, 2, '#2f3a54'); p.rett(a - 3, b - 20, 10, 2, '#6fa8d8'); p.rett(a - 2, b - 24, 2, 4, '#54648a'); });
    const [u, v] = apre ? [a + 11 + apre, b - 4 + apre * 2] : [a + 13, b - 5 - gira];
    t.pezzo(NERO, p => { p.linea(a + 7, b, u, v, '#6b4630', 2); p.linea(u, v, u + 3, v - 2, '#6b4630'); p.linea(u, v, u + 1, v - 4, '#6b4630'); });
    if (apre !== 1) { const z = apre > 1 ? [u + 6, v - 1] : [u + 1, v - 6]; t.pezzo('#3a4866', p => { p.ellisse(...z, 4, 4, B); p.poligono([[z[0] - 4, z[1]], [z[0] - 2, z[1] + 3], [z[0] + 1, z[1] + 4], [z[0] - 1, z[1] + 1]], O); }); }
  } },
  // Una stalattite caduta dal vetro, che non ha mai toccato terra
  ghiacciolo: { vola: true, rottami: ['#7ab4e0', '#ffffff', '#3f78b8'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 23 + x, b = 24 + giu, C = '#8cc8ee', O = '#4a88c4', L = '#e4f8ff', z = apre * 2;
    for (const [d, e, h] of [[-13, -4 + gira, 12], [12 + z, -6 - gira, 14]]) t.pezzo('#24406c', p => { p.poligono([[a + d - 3, b + e], [a + d + 3, b + e - 2], [a + d, b + e + h]], C); p.poligono([[a + d - 3, b + e], [a + d - 1, b + e], [a + d, b + e + h]], O); });
    t.pezzo('#24406c', p => {
      p.poligono([[a - 9, b - 12], [a - 4, b - 19], [a + 1, b - 14], [a + 5, b - 20], [a + 9, b - 11], [a + 8, b + 2], [a + z, b + 20], [a - 7, b + 3]], C);
      p.poligono([[a - 9, b - 12], [a - 4, b - 19], [a - 3, b - 6], [a + z, b + 20], [a - 7, b + 3]], O);
      p.poligono([[a + 5, b - 20], [a + 9, b - 11], [a + 8, b + 1], [a + 5, b - 4]], L); p.linea(a - 3, b - 6, a + z, b + 18, L);
    });
    t.pezzo('#24406c', p => {
      if (chiusi) { p.rett(a - 1, b - 6, 3, 1, NERO); p.rett(a + 4, b - 6, 3, 1, NERO); }
      else { p.poligono([[a - 2, b - 9], [a + 2, b - 7], [a + 2, b - 4], [a - 1, b - 5]], '#1a2c54'); p.poligono([[a + 7, b - 9], [a + 4, b - 7], [a + 4, b - 4], [a + 7, b - 5]], '#1a2c54'); p.rett(a, b - 6, 1, 1, '#ffffff'); p.rett(a + 5, b - 6, 1, 1, '#ffffff'); }
    });
    if (apre) t.pezzo('#24406c', p => { for (const [d, e] of [[14, -2], [18, 4], [15, 9]].slice(0, apre + 1)) p.poligono([[a + d + z, b + e - 2], [a + d + 8 + z, b + e], [a + d + z, b + e + 2]], L); });
  } },
  // Il guardiano dell'inverno: un orso bianco in piedi, con la brina sulla schiena
  orso: { k: 1.75, lato: 98, dx: 7, steso: true, disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 21 + x, b = 27 + giu, P = '#e8eef6', O = '#9cb0cc', L = '#ffffff', G = '#7ab8e4', N = '#2a3450', C = '#3a4866';
    t.pezzo(C, p => { p.linea(a - 6, b - 4, a - 13, b + 3 - gira, O, 7); p.ellisse(a - 13, b + 6 - gira, 3, 3, O); });       // il braccio dietro
    for (const [d, c] of [[-6, O], [5, P]]) t.pezzo(C, p => { p.linea(a + d, b + 8, a + d + 1, 42, c, 8); p.rett(a + d - 3, 42, 11, 4, c); for (let i = 0; i < 3; i++) p.rett(a + d + 5 + i, 45, 1, 1, N); });
    t.pezzo(C, p => {
      p.poligono([[a - 9, b - 9], [a + 6, b - 10], [a + 11, b], [a + 10, b + 11], [a + 4, b + 15], [a - 7, b + 14], [a - 12, b + 4]], P);
      p.poligono([[a - 9, b - 9], [a - 6, b - 8], [a - 6, b + 6], [a - 2, b + 14], [a - 7, b + 14], [a - 12, b + 4]], O);
      p.ellisse(a + 4, b + 5, 5, 7, L); for (const [u, v] of [[-2, -4], [1, 9], [-4, 5]]) p.linea(a + u, b + v, a + u - 1, b + v + 2, O);
    });
    t.pezzo(C, p => { for (const [u, v, h] of [[-12, 2, 5], [-12, -4, 8], [-9, -9, 9], [-4, -11, 7]]) { p.poligono([[a + u + 2, b + v + 3], [a + u - h * 0.7, b + v - h * 0.7], [a + u + 4, b + v - 1]], G); p.linea(a + u + 2, b + v, a + u - h * 0.5, b + v - h * 0.5, L); } });
    const X = a + 6, Y = b - 14;
    t.pezzo(C, p => {
      for (const d of [-5, 4]) { p.ellisse(X + d, Y - 6, 3, 3, P); p.ellisse(X + d, Y - 6, 1, 1, O); }
      p.ellisse(X, Y, 8, 7, P); p.poligono([[X - 8, Y], [X - 6, Y + 5], [X - 1, Y + 7], [X - 3, Y + 2], [X - 6, Y - 3]], O); p.rett(X - 2, Y - 6, 5, 1, L);
      p.ellisse(X + 7, Y + 2, 5, 3, L); p.rett(X + 9, Y - 1, 4, 3, N);
      if (chiusi) p.rett(X + 1, Y - 2, 4, 1, N); else { p.rett(X + 1, Y - 3, 3, 3, '#5ac0f0'); p.rett(X + 2, Y - 2, 1, 2, N); p.linea(X, Y - 5, X + 4, Y - 4, O); }
      if (apre) { p.poligono([[X + 2, Y + 4], [X + 12, Y + 4], [X + 9, Y + 6 + apre * 2], [X + 3, Y + 6 + apre * 2]], '#a8323a'); p.rett(X + 10, Y + 4, 1, 3, L); p.rett(X + 4, Y + 4, 1, 3, L); } else p.rett(X + 5, Y + 5, 6, 1, O);
    });
    const [u, v] = apre > 1 ? [a + 21, b + 3] : apre ? [a + 14, b - 17] : [a + 14, b + 3 + gira];
    t.pezzo(C, p => { p.linea(a + 6, b - 5, u, v, P, 8); p.ellisse(u, v, 4.5, 4.5, P); for (const j of [-3, 0, 3]) p.linea(u + 3, v + j, u + 7, v + j + (apre > 1 ? 3 : apre ? -3 : 2), G); });
    if (apre > 1) for (const [r, c] of [[24, '#ffffff'], [22, '#bfe8fa'], [20, '#bfe8fa']]) for (let g = -20; g < 62; g += 2) t.punto(a + 3 + Math.cos(g * Math.PI / 180) * r, b - 2 - Math.sin(g * Math.PI / 180) * r, c);
  } },
  // Il Pozzo. L'orlo: un secchio che ha imparato a tornare su da solo. gradi: quanto è inclinato; via: quanta acqua ha perso
  secchio: { morte: [{ x: -2, gira: 1, chiusi: true }, { x: -2, gradi: -28, chiusi: true }, { x: 0, gradi: -62, chiusi: true, via: 1 }, { x: 2, gradi: -84, chiusi: true, via: 2 }, { x: 2, gradi: -84, chiusi: true, via: 3 }, { x: 2, gradi: -84, chiusi: true, via: 3 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, gradi = [0, -14, 34][apre], via = 0 }) {
      const a = 21 + x - (apre > 1 ? 4 : 0), steso = Math.abs(gradi) > 60, terra = 39 + giu, L = '#dca868', M = '#b07a42', S = '#76492a', F = '#7c86a0', A = '#4fa4c8', AL = '#c4ecf4', AS = '#2f6f96';
      const r = gradi * Math.PI / 180, P = (u, v) => [a + (steso ? 10 : 0) + u * Math.cos(r) - v * Math.sin(r), (steso ? 36 : terra) + u * Math.sin(r) + v * Math.cos(r)], tondo = (u, v, rx, ry) => Array.from({ length: 24 }, (_, i) => P(u + Math.cos(i * Math.PI / 12) * rx, v + Math.sin(i * Math.PI / 12) * ry));
      if (via) t.pezzo('#24506e', p => { p.ellisse(14, 43.5, 6 + via * 2.4, 1 + via / 2, A); p.rett(5, 43, 5 + via, 1, AL); });
      if (!steso) for (const [d, z] of [[-6, gira], [4, 0]]) t.pezzo(NERO, p => { p.linea(a + d, terra - 1, a + d - z, 43, S, 3); p.rett(a + d - 2 - z, 43, 7, 3, '#4a3440'); p.rett(a + d - 1 - z, 43, 4, 1, '#7c5c64'); });
      const manico = [[-12, -20], [-11, -28], [-6, -33], [2, -34 + gira], [8, -31], [12, -20]];
      t.pezzo(NERO, p => { for (let i = 1; i < manico.length; i++) p.linea(...P(...manico[i - 1]), ...P(...manico[i]), i % 2 ? '#c8b088' : '#9a7e54', 2); });
      t.pezzo(NERO, p => {
        p.poligono([P(-13, -21), P(13, -21), P(9, 0), P(-9, 0)], M); p.poligono([P(-13, -21), P(-7, -21), P(-5, 0), P(-9, 0)], S); p.poligono([P(8, -21), P(12, -21), P(9, 0), P(6, 0)], L);
        for (const [u, v] of [[-7, -5], [-1, -1], [4, 3]]) p.linea(...P(u, -20), ...P(v, -1), S);
        for (const [v, l] of [[-17, 12], [-3, 9.6]]) { p.linea(...P(-l, v), ...P(l, v), F, 2); p.linea(...P(1, v - 1), ...P(l - 2, v - 1), '#dce4f0'); }
        p.poligono([P(-10, -3), P(-7, -8), P(-5, -3), P(-6, 0), P(-9, 0)], '#6f9440');      // il muschio
      });
      t.pezzo(NERO, p => { p.poligono(tondo(0, -21, 13, 4), S); if (via < 1) { p.poligono(tondo(0, -21, 11, 3), A); p.linea(...P(-6, -22 - gira), ...P(2, -22 + gira), AL); p.linea(...P(4, -20), ...P(8, -21), AL); } });
      if (!steso || chiusi) t.pezzo(null, p => {
        const occhio = u => { const [X, Y] = P(u, -11.5); if (chiusi) p.linea(...P(u - 1, -11), ...P(u + 2, -11), NERO); else { p.rett(X - 1, Y - 2, 4, 5, NERO); p.rett(X, Y - 1, 2, 3, '#ffffff'); p.rett(X + 1, Y, 1, 2, '#1c3c58'); } };
        occhio(1); occhio(7); p.linea(...P(3, -7), ...P(6, -7), NERO, apre ? 2 : 1);
      });
      if (!via && !apre) t.pezzo('#24506e', p => { p.rett(a - 13, terra - 14 + gira * 4, 2, 4, AL); p.rett(a + 13, terra - 6 - gira * 2, 2, 3, A); });
      if (apre > 1) t.pezzo('#24506e', p => {          // la secchiata
        const [X, Y] = P(6, -21); p.poligono([[X - 6, Y - 3], [X + 3, Y - 8], [X + 9, Y - 5], [X + 12, Y + 3], [X + 8, Y + 1], [X + 11, Y + 10], [X + 5, Y + 5], [X + 3, Y + 12], [X, Y + 4]], A);
        p.poligono([[X - 3, Y - 2], [X + 3, Y - 5], [X + 8, Y - 3], [X + 4, Y], [X + 3, Y + 4]], AL); p.rett(X + 10, Y - 9, 2, 2, AL); p.poligono([[X - 6, Y - 3], [X - 1, Y + 1], [X, Y + 4], [X - 3, Y + 2]], AS);
      });
    } },
  // Una corda bagnata, arrotolata su sé stessa, con un nodo per testa. via: quanto si è allentata
  corda: { morte: [{ x: -3, chiusi: true }, { x: -2, chiusi: true, via: 0.35 }, { chiusi: true, via: 0.7 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const a = 20 + x, C = '#d0a864', O = '#86602f', L = '#f4dca4';
      const giroDi = (u, v, rx, ry) => t.pezzo(NERO, p => {
        for (const [c, z, h] of [[O, 0, 0], [C, 0, 1]]) { p.rett(u - rx + 1, v - ry + 1, rx * 2 - 2, ry * 2 - 2 - h, c); p.rett(u - rx, v - ry + 2, rx * 2, ry * 2 - 4 - h, c); p.rett(u - rx + 3, v - ry, rx * 2 - 6, ry * 2 - h, c); }
        for (let i = -rx + 3; i < rx; i += 4) p.linea(u + i + 1, v - ry, u + i - 1, v + ry - 1, O); for (let i = -rx + 5; i < rx - 2; i += 4) p.rett(u + i, v - ry + 1, 2, 1, L);
      });
      giroDi(a, 43, 15, 3); giroDi(a - 1, 39 + Math.round(via * 2), 12, 3); if (via < 0.6) giroDi(a, 35 + Math.round(via * 6), 9, 3);
      const testaA = via ? [a + 6 + via * 12, 13 + via * 27] : [[a + 7 - gira, 12 + giu], [a - 3, 11], [a + 14, 21]][apre], [u, v] = testaA;
      const collo = via ? [[a - 4, 36], [a - 2 + via * 8, 26 + via * 12], [a + 4 + via * 6, 18 + via * 24], testaA] : apre > 1 ? [[a - 3, 34], [a - 6, 27], [a - 1, 20], [a + 7, 20], testaA] : apre ? [[a - 2, 34], [a + 6, 28], [a + 4, 20], testaA] : [[a - 3, 34], [a - 8 + gira, 27 + giu], [a - 2, 20 + giu], testaA];
      const curva = []; for (let i = 0; i + 1 < collo.length; i++) { const [p0, p1, p2, p3] = [collo[i - 1] || collo[i], collo[i], collo[i + 1], collo[i + 2] || collo[i + 1]]; for (let k = 0; k < 1; k += 0.08) curva.push([0, 1].map(n => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * k + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * k * k + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * k ** 3))); }
      t.pezzo(NERO, p => { for (const [X, Y] of curva) p.ellisse(X, Y, 3, 3, C); curva.forEach(([X, Y], i) => { if (i % 5 === 0) p.linea(X - 2, Y + 2, X + 2, Y - 2, O); else if (i % 5 === 2) p.rett(X + 1, Y - 1, 1, 1, L); }); });
      for (const [du, dv] of [[-12, -7], [-13, -2], [-8, -11]]) t.pezzo(NERO, p => { p.linea(u - 5, v - 3, u + du, v + dv - gira, C, 2); p.rett(u + du, v + dv - gira, 2, 2, L); });     // il capo sfilacciato
      t.pezzo(NERO, p => { p.ellisse(u - 3, v - 3, 6, 5, O); p.linea(u - 7, v - 4, u - 1, v - 7, C, 2); });      // il nodo: un giro dietro, uno davanti e uno che stringe
      t.pezzo(NERO, p => { p.ellisse(u + 1, v + 1, 7.5, 5.5, C); p.linea(u - 4, v + 5, u + 5, v + 5, O, 2); p.linea(u, v - 3, u + 5, v - 3, L); });
      t.pezzo(NERO, p => { p.poligono([[u - 6, v - 6], [u - 2, v - 7], [u - 1, v + 7], [u - 5, v + 7]], C); p.linea(u - 5, v - 2, u - 2, v - 4, O); p.linea(u - 5, v + 2, u - 2, v, O); p.linea(u - 5, v + 6, u - 2, v + 4, O); p.rett(u - 4, v - 6, 2, 1, L); });
      t.pezzo(null, p => {
        if (chiusi) { p.rett(u, v, 3, 1, NERO); p.rett(u + 4, v, 3, 1, NERO); }
        else { p.poligono([[u - 1, v - 3], [u + 2, v - 1], [u + 2, v + 2], [u - 1, v + 1]], NERO); p.poligono([[u + 7, v - 3], [u + 4, v - 1], [u + 4, v + 2], [u + 7, v + 1]], NERO); p.rett(u + 1, v, 1, 1, '#bfeaf6'); p.rett(u + 5, v, 1, 1, '#bfeaf6'); }
      });
      if (!via) t.pezzo('#24506e', p => { p.rett(a - 13, 40 + gira, 2, 3, '#7cc8e4'); p.rett(u - 3, v + 10 + gira * 3, 2, 3, '#7cc8e4'); });
    } },
  // Un rospo largo come una pentola, con un soldo in bilico sulla testa. via: quanto si è sgonfiato
  rospo: { morte: [{ x: -3, chiusi: true }, { x: -2, chiusi: true, via: 0.3 }, { x: -1, chiusi: true, via: 0.7 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const a = 19 + x, g = giu + via * 9, V = '#7a9c42', O = '#4a6a2e', L = '#b4d068', P = '#ece0a8', PO = '#c0a86c', k = 1 - via * 0.35, R = '#e0607c';
      t.pezzo(NERO, p => { p.ellisse(a - 9, 38 + g * 0.4, 7, 6, O); p.rett(a - 17, 42, 13, 3, O); p.rett(a - 17, 44, 3, 2, V); });
      t.pezzo(NERO, p => {
        p.poligono([[a - 14, 34 + g], [a - 9, 27 + g], [a, 22 + g], [a + 8, 24 + g], [a + 14, 31 + g], [a + 13, 41], [a + 4, 44], [a - 10, 43], [a - 15, 39]], V);
        p.poligono([[a - 14, 34 + g], [a - 9, 27 + g], [a - 6, 28 + g], [a - 8, 36 + g * 0.6], [a - 3, 43], [a - 10, 43], [a - 15, 39]], O);
        p.ellisse(a + 7, 39, 8, 5 * k, P); p.poligono([[a - 1, 40], [a + 4, 43], [a + 12, 43], [a + 6, 44], [a, 43]], PO);
        for (const [u, v, r] of [[-9, 31, 1.4], [-4, 27, 1.4], [-6, 35, 1]]) { p.ellisse(a + u, v + g, r, r, L); p.punto(a + u + 1, v + g + 1, O); }
      });
      if (!via) t.pezzo(NERO, p => { p.ellisse(a + 11, 36 + giu - gira, 6 + gira * 2, 4 + gira * 2, P); p.linea(a + 8, 34 + giu - gira, a + 14, 34 + giu - gira, '#fff8d8'); });   // la gola che si gonfia
      const h = apre * 2, X = a + 9, Y = 26 + g - (apre ? 1 : 0);
      if (apre) t.pezzo(NERO, p => p.poligono([[X - 8, Y + 3], [X + 11, Y + 2], [X + 8, Y + 6 + h], [X - 5, Y + 6 + h]], '#8e2c48'));
      t.pezzo(NERO, p => {
        p.poligono([[X - 11, Y + 3], [X - 9, Y - 4], [X - 2, Y - 7], [X + 6, Y - 6], [X + 12, Y], [X + 12, Y + 3], [X + 4, Y + 5], [X - 6, Y + 5]], V); p.linea(X - 9, Y - 3, X - 10, Y + 2, O, 2); p.linea(X - 1, Y - 6, X + 6, Y - 5, L); p.linea(X + 8, Y - 2, X + 11, Y + 1, L);
        p.linea(X - 8, Y + 4, X + 3, Y + 4, '#33481f'); p.linea(X + 3, Y + 4, X + 11, Y + 2, '#33481f'); p.punto(X + 10, Y - 1, NERO); p.punto(X - 5, Y, L);
      });
      for (const d of [-5, 5]) t.pezzo(NERO, p => {
        p.ellisse(X + d, Y - 7, 4, 4, d < 0 ? O : V); if (chiusi) p.rett(X + d - 2, Y - 7, 5, 1, NERO); else { p.ellisse(X + d + 0.5, Y - 7, 3, 2.6, '#ffd24a'); p.rett(X + d - 1, Y - 8, 4, 2, NERO); p.punto(X + d - 1, Y - 9, '#fff6d0'); }
      });
      t.pezzo('#7a4a14', p => { p.rett(X - 4, Y - 13, 9, 2, '#ffd24a'); p.rett(X - 3, Y - 14, 7, 1, '#ffe89a'); p.rett(X - 4, Y - 12, 9, 1, '#c8861c'); });
      t.pezzo(NERO, p => { p.linea(a + 5, 38 + g * 0.4, a + 8, 43, V, 4); p.rett(a + 5, 43, 9, 2, V); p.rett(a + 6, 43, 7, 1, L); for (const d of [7, 10, 13]) p.punto(a + d, 45, O); });
      if (apre > 1) t.pezzo('#7a1f3c', p => { p.linea(X + 5, Y + 5, X + 14, Y + 4, R, 3); p.linea(X + 14, Y + 4, X + 25, Y + 2, R, 3); p.linea(X + 5, Y + 4, X + 20, Y + 2, '#ffa8b8'); });
      if (via > 0.5) t.pezzo('#7a1f3c', p => { p.linea(X + 8, Y + 6, X + 11, 43, R, 3); p.linea(X + 11, 44, X + 16, 44, R, 2); });
    } },
  // Il fondo: un vecchio desiderio che ha preso la forma di chi l'aveva espresso. Dentro c'è ancora la moneta. via: quanto si è sciolto
  annegato: { morte: [{ x: -2, chiusi: true }, { x: -1, chiusi: true, via: 0.25 }, { chiusi: true, via: 0.55 }, { chiusi: true, via: 0.8 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const a = 21 + x, C = '#3f86a4', O = '#275a78', S = '#183c56', L = '#8fd4e4', B = '#1a3a54', y = v => 44 - (44 - v - giu) * (1 - via), l = 1 + via * 0.5, onda = gira ? 1 : -1;
      t.pezzo(B, p => { p.ellisse(20, 44, 15 + via * 4, 2.4, O); p.linea(9 - via * 3, 43, 16, 43, L); p.linea(25, 45, 31 + via * 3, 45, C); });
      if (via < 0.95) {
        t.pezzo(B, p => { const [u, v] = [[a - 14, 33], [a - 12, 10], [a - 12, 24]][apre]; p.linea(a - 7, y(22), a - 12, y((v + 22) / 2), O, 4); p.linea(a - 12, y((v + 22) / 2), u, y(v), O, 3); if (!apre) p.rett(u, y(36 + gira), 2, 3, C); });
        t.pezzo(B, p => {                       // la veste d'acqua, che scende e si allarga
          p.poligono([[a - 8 * l, y(20)], [a + 7 * l, y(20)], [a + 8 * l, y(29)], [a + 12 * l + onda, 44], [a + 5, 42], [a, 45], [a - 6, 42], [a - 13 * l + onda, 44], [a - 9 * l, y(30)]], C);
          p.poligono([[a - 8 * l, y(20)], [a - 4, y(20)], [a - 5, y(31)], [a - 6, 42], [a - 13 * l + onda, 44], [a - 9 * l, y(30)]], O);
          for (const [u, v, q] of [[6, 24, 36], [-1, 36, 41], [9, 38, 43]]) p.linea(a + u, y(v), a + u + 1, Math.min(43, y(q)), L);
        });
        if (via < 0.6) t.pezzo('#7a4a14', p => { p.ellisse(a + 2, y(28), 3.6, 3.6, '#ffd24a'); p.ellisse(a + 2, y(28), 1.6, 1.6, '#c8861c'); p.rett(a, y(28) - 3, 2, 1, '#fff6d0'); });   // il soldo
        t.pezzo(B, p => {                       // la testa, china, con i capelli che ondeggiano come alghe
          const Y = y(13);
          p.poligono([[a - 7, Y + 8], [a - 9 + onda, Y + 12], [a - 9, Y], [a - 6, Y - 6], [a, Y - 9], [a + 6, Y - 6], [a + 9, Y], [a + 7, Y + 7], [a + 2, Y + 9]], C); p.poligono([[a - 9 + onda, Y + 12], [a - 9, Y], [a - 6, Y - 6], [a - 3, Y - 7], [a - 4, Y + 3], [a - 6, Y + 8]], O);
          p.linea(a - 1, Y - 7, a + 5, Y - 5, L); p.poligono([[a - 2, Y - 4], [a + 6, Y - 4], [a + 7, Y + 3], [a + 3, Y + 6], [a - 1, Y + 4]], S);
          if (chiusi) { p.rett(a, Y + 1, 2, 1, L); p.rett(a + 4, Y + 1, 2, 1, L); } else { for (const d of [0, 4]) { p.rett(a + d, Y - 1, 2, 3, '#e4fbff'); p.punto(a + d + (d ? 1 : 0), Y - 1, S); } }
        });
        t.pezzo(B, p => { const [u, v] = [[a + 14, 34], [a + 11, 6], [a + 19, 31]][apre]; p.linea(a + 6, y(22), a + 12, y((v + 21) / 2), C, 4); p.linea(a + 12, y((v + 21) / 2), u, y(v), C, 3); p.linea(a + 7, y(21), a + 12, y((v + 21) / 2) - 1, L); if (!apre) p.rett(u, y(37 - gira), 2, 3, L); });
      } else t.pezzo('#7a4a14', p => { p.ellisse(a + 2, 42, 4, 2, '#ffd24a'); p.rett(a, 41, 3, 1, '#fff6d0'); });      // resta la moneta
      if (apre > 1) t.pezzo(B, p => { p.poligono([[a + 11, 44], [a + 14, 33], [a + 17, 38], [a + 19, 27], [a + 20, 36], [a + 23, 33], [a + 22, 44]], C); p.poligono([[a + 15, 43], [a + 18, 33], [a + 19, 41], [a + 21, 39], [a + 20, 44]], L); });
      if (!via) t.pezzo(null, p => { for (const [u, v] of [[-13, 18], [13, 12]]) { p.rett(a + u, v - gira * 3, 2, 2, L); p.rett(a + u + (u < 0 ? -2 : 3), v + 5 - gira * 2, 1, 1, C); }; });
    } },
  // Uno sciame di spiccioli rimasti sul fondo troppo a lungo: scottano. via: quanti sono già caduti
  monetine: { vola: true, morte: [{ x: -2, chiusi: true }, { x: -1, chiusi: true, via: 0.35 }, { chiusi: true, via: 0.7 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1, spento: true }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0, spento }) {
      const a = 21 + x, b = 24 + giu, cade = via * via, soldo = (u, v, r, giro, faccia) => t.pezzo(spento ? '#5a3a14' : '#8e2f14', p => {
        const rx = Math.max(1, r * Math.abs(Math.cos(giro)));
        p.ellisse(u + (rx < r * 0.8 ? 1 : 0), v, rx, r, '#c86a1c'); p.ellisse(u, v, rx, r, '#ffc83c'); if (rx > 2) { p.ellisse(u, v, rx - 1.4, r - 1.4, faccia ? '#ffd85c' : '#f0a02c'); p.rett(u - rx * 0.5, v - r + 1, Math.max(1, rx * 0.7), 1, '#fff6c8'); }
      });
      const brace = (u, v, c) => { if (!spento && via < 1) { t.rett(u, v, 2, 2, c); } };
      [[-17, -6, 2.6, 0.4], [-9, -12, 4.4, 0.9], [-14, 6, 4.2, 0.2], [2, -17, 2.8, 0.7], [-6, 14, 3.4, 1.1], [11, -10, 4.4, 0.3], [6, 15, 4.4, 0.6], [17, 5, 3, 1], [-7, -1, 4.8, 0.7], [13, -18, 2.2, 0.2], [-17, 15, 2.2, 0.6]].forEach(([u, v, r, g], i) => {
        const punta = apre === 2 ? 0.75 : apre ? 0.25 : 0, ruota = (gira ? 0.24 : 0) * (i % 2 ? 1 : -1), U = u * Math.cos(ruota) - v * Math.sin(ruota) * 0.6, W = v * Math.cos(ruota) + u * Math.sin(ruota) * 0.6;   // nell'attacco si stringono a punta
        soldo(a + U * (1 - punta * 0.45) + punta * (6 - Math.abs(v) * 0.7) + (i % 3 - 1) * cade * 4, Math.min(43.5 - i % 3, (b + W * (1 - punta * 0.6)) * (1 - cade) + (44 - i % 3) * cade), via > 0.9 ? 1.8 : r, via > 0.9 ? 0 : g + gira * 0.7);
      });
      const X = a + 3 + (apre === 2 ? 8 : 0), Y = Math.min(39, b * (1 - cade) + 39 * cade);
      if (via > 0.9) { t.pezzo(spento ? '#5a3a14' : '#8e2f14', p => { p.ellisse(X, 43, 9, 2.4, '#c86a1c'); p.ellisse(X, 42, 9, 2.4, '#ffc83c'); p.rett(X - 5, 41, 8, 1, '#fff6c8'); p.rett(X - 3, 42, 7, 1, '#f0a02c'); }); return; }
      t.pezzo('#8e2f14', p => { p.ellisse(X + 2, Y, 8.4, 8.6, '#c86a1c'); p.ellisse(X, Y, 8.4, 8.6, '#ffc83c'); for (let g = 0; g < 360; g += 30) p.punto(X + Math.cos(g * Math.PI / 180) * 7.6, Y + Math.sin(g * Math.PI / 180) * 7.6, '#d9862c'); p.rett(X - 4, Y - 7, 6, 1, '#fff6c8'); });
      t.pezzo(null, p => {
        p.ellisse(X, Y, 6, 6, '#e08a24'); p.ellisse(X + 0.5, Y + 0.5, 5.4, 5.4, '#ffd85c');
        if (chiusi) { p.linea(X - 1, Y - 1, X + 1, Y - 1, '#6a2410'); p.linea(X + 3, Y - 1, X + 5, Y - 1, '#6a2410'); }
        else { p.poligono([[X - 2, Y - 3], [X + 1, Y - 2], [X + 1, Y + 1], [X - 1, Y + 1]], '#6a2410'); p.poligono([[X + 6, Y - 3], [X + 3, Y - 2], [X + 3, Y + 1], [X + 5, Y + 1]], '#6a2410'); p.punto(X, Y, '#fff6c8'); p.punto(X + 4, Y, '#fff6c8'); }
        if (apre) p.rett(X, Y + 3, 4, 2, '#6a2410'); else p.linea(X, Y + 4, X + 4, Y + 3, '#6a2410');
      });
      [[-14, -4], [-6, 9], [3, -19], [13, 5], [-9, -15], [5, 11]].forEach(([u, v], i) => brace(a + u - apre * 3, b + v - (gira + i) % 3 * 2 + via * 12, i % 2 ? '#ffe08a' : '#ff7a2c'));
    } },
  // Un'anguilla senza occhi buoni: morde quello che si muove, e poi quello dopo. Il corpo è una curva che passa per questi punti
  anguilla: { vola: true, morte: [{ x: -2, chiusi: true }, { x: -1, chiusi: true, via: 0.4 }, { chiusi: true, via: 0.8 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const C = '#3f74ac', O = '#26487a', L = '#8ccbe8', V = '#dcebc8', G = '#ffe08a', s = gira ? 1.5 : 0;
      const pose = { fermo: [[5, 35 - s], [8, 41], [17, 42 + s / 2], [24, 36], [21, 27 + s], [14, 20], [18, 11 - s / 2], [29, 11]], dietro: [[8, 32], [7, 39], [14, 43], [22, 39], [21, 29], [11, 23], [9, 13], [19, 10]], scatto: [[2, 29], [5, 35], [11, 35], [15, 28], [19, 21], [24, 19], [28, 20], [31, 21]], giu: [[4, 41], [9, 43], [14, 41], [19, 43], [24, 41], [28, 43], [32, 42], [36, 42]] };
      const scelta = pose[['fermo', 'dietro', 'scatto'][apre]].map(([u, v], i) => [(u + x) * (1 - via) + pose.giu[i][0] * via, (v + giu) * (1 - via) + pose.giu[i][1] * via]);
      const curva = []; for (let i = 0; i + 1 < scelta.length; i++) { const [p0, p1, p2, p3] = [scelta[i - 1] || scelta[i], scelta[i], scelta[i + 1], scelta[i + 2] || scelta[i + 1]]; for (let k = 0; k < 1; k += 0.1) curva.push([0, 1].map(n => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * k + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * k * k + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * k ** 3))); }
      const n = curva.length, lato = i => { const [x0, y0] = curva[Math.max(0, i - 1)], [x1, y1] = curva[Math.min(n - 1, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1; return [(y1 - y0) / d, -(x1 - x0) / d]; }, grosso = i => 1.2 + Math.min(1, i / n * 1.9) * 3.4;
      t.pezzo(NERO, p => {                      // la pinna corre lungo tutta la schiena
        curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i) + (i < n - 8 ? 2.4 + (i % 4 < 2 ? 1 : 0) : 0); p.linea(X, Y, X + u * r, Y + v * r, i % 4 < 2 ? L : '#5a9ccc', 2); });
        curva.forEach(([X, Y], i) => p.ellisse(X, Y, grosso(i), grosso(i), C));
        curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i) * 0.6; if (i > 6) p.rett(X - u * r, Y - v * r, 2, 2, V); if (i % 9 === 5) p.rett(X + u, Y + v, 2, 2, G); if (i % 3 === 0 && i < 20) p.punto(X + u * r, Y + v * r, O); });
      });
      const [X, Y] = curva[n - 1], b = apre ? (apre > 1 ? 4 : 2) : 0;
      t.pezzo(NERO, p => {
        if (b) p.poligono([[X - 1, Y], [X + 9, Y - b], [X + 9, Y + b], [X, Y + 3]], '#8e2c48');
        p.poligono([[X - 4, Y + 2], [X + 3, Y + 2 + b / 2], [X + 9, Y + 2 + b], [X + 7, Y + 5 + b], [X, Y + 5 + b / 2], [X - 5, Y + 4]], V); p.linea(X + 1, Y + 5 + b / 2, X + 7, Y + 4 + b, '#a8c0a0');
        p.poligono([[X - 6, Y + 3], [X - 5, Y - 4], [X, Y - 7], [X + 5, Y - 5 - b / 2], [X + 11, Y - b], [X + 11, Y + 2 - b], [X + 2, Y + 2]], C); p.linea(X - 1, Y - 6, X + 5, Y - 4 - b / 2, L); p.poligono([[X - 6, Y + 3], [X - 5, Y - 3], [X - 3, Y - 2], [X - 3, Y + 3]], O);
        if (b) for (const d of [4, 7, 10]) { p.rett(X + d, Y + 2 - b * (d - 1) / 9, 1, 2, '#ffffff'); if (d < 9) p.rett(X + d, Y + 1 + b * 0.8, 1, 2, '#ffffff'); } else p.linea(X + 1, Y + 2, X + 10, Y + 2, O);
        if (chiusi) p.rett(X + 1, Y - 2, 3, 1, NERO); else { p.ellisse(X + 2.5, Y - 2 - b / 4, 2, 2, '#f4fbff'); p.punto(X + 3, Y - 2 - b / 4, '#9ab8c8'); }
      });
      if (!via) t.pezzo(null, p => { for (const [u, v] of [[37, 6], [41, 11]]) p.rett(u + x, v - gira * 2, 2, 2, '#bfeaf6'); });
    } },
  // Il guardiano dell'orlo: l'argano del pozzo, che tira su da solo. Il tamburo con la catena, il braccio, il gancio. via: quanto è crollato
  verricello: { k: 1.75, lato: 98, dx: 7, morte: [{ x: -2, chiusi: true }, { x: -2, giu: 1, chiusi: true, via: 0.35 }, { x: -1, chiusi: true, via: 0.7 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const a = 19 + x, L = '#c89a62', M = '#94683c', S = '#5c3c28', F = '#6c7690', FL = '#c4d0e4', FS = '#3e465e', P = '#8a94a4', PL = '#bcc8d4', PS = '#5a6476', V = '#7a9c42';
      const g = Math.round(via * 7), storto = via * 9, D = [a, 25 + g];                    // il centro del tamburo
      const catena = (x0, y0, x1, y1, molla = 0) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3)); t.pezzo(NERO, p => { for (let i = 0; i <= n; i++) { const X = x0 + (x1 - x0) * i / n, Y = y0 + (y1 - y0) * i / n + Math.sin(i / n * Math.PI) * molla; if (i % 2) p.rett(X - 0.5, Y - 1, 2, 3, F); else p.rett(X - 1, Y - 1, 3, 2, FL); } }); };
      // la pietra della vera, su cui poggia
      t.pezzo(NERO, p => { p.rett(a - 17, 38, 33, 8, P); p.rett(a - 17, 38, 33, 1, PL); p.rett(a - 17, 43, 33, 3, PS); for (const [u, v] of [[-9, 38], [1, 38], [10, 38], [-13, 42], [-4, 42], [6, 42]]) p.rett(a + u, v, 1, 4, PS); p.rett(a - 17, 42, 33, 1, PS); p.rett(a - 17, 38, 7, 2, V); p.rett(a - 15, 40, 3, 2, V); p.rett(a + 11, 38, 5, 1, V); });
      const [bx, by] = [[a + 20, 9 + gira], [a + 14, 3], [a + 22, 13]][apre], cima = [a + 1 - storto, 6 + g * 1.4];
      t.pezzo(NERO, p => { p.linea(a - 13, 38, cima[0] - 2, cima[1], S, 4); p.linea(a + 13, 38, cima[0] + 2, cima[1], S, 4); });                // le due gambe dietro
      if (via < 0.6) {
        t.pezzo(NERO, p => { p.linea(cima[0] - 7, cima[1] + 4, bx, by + storto * 2, M, 4); p.linea(cima[0] - 6, cima[1] + 3, bx - 1, by - 1 + storto * 2, L); });           // il braccio
        t.pezzo(NERO, p => { p.ellisse(bx, by + storto * 2, 3.4, 3.4, F); p.ellisse(bx, by + storto * 2, 1.4, 1.4, FL); });
      }
      t.pezzo(NERO, p => { p.ellisse(...D, 13, 12.5, M); p.ellisse(D[0] - 1, D[1] + 1, 12, 11.5, S); p.ellisse(D[0] + 0.5, D[1] - 0.5, 11, 10.5, M); for (const r of [11.6]) for (let i = 0; i < 10; i++) { const q = (i * 36 + gira * 18 + apre * 24) * Math.PI / 180; p.rett(D[0] + Math.cos(q) * r - 0.5, D[1] + Math.sin(q) * r - 0.5, 1.6, 1.6, FL); } });
      t.pezzo(NERO, p => {                      // la catena avvolta, tre giri
        for (const [r, c] of [[9.4, FS], [8.6, F], [7.4, FS], [6.8, '#241a28']]) p.ellisse(...D, r, r, c);
        for (let i = 0; i < 14; i++) { const q = (i * 360 / 14 + gira * 12) * Math.PI / 180; p.rett(D[0] + Math.cos(q) * 8.4 - 0.5, D[1] + Math.sin(q) * 8.4 - 0.5, 1.6, 1.4, FL); }
      });
      t.pezzo(null, p => {                      // e in fondo al mozzo, due lanterne che guardano
        if (chiusi) { p.rett(D[0] - 3, D[1], 4, 1, F); p.rett(D[0] + 3, D[1], 3, 1, F); }
        else { p.poligono([[D[0] - 4, D[1] - 3], [D[0], D[1] - 1], [D[0], D[1] + 2], [D[0] - 3, D[1] + 2]], '#ffb347'); p.poligono([[D[0] + 6, D[1] - 3], [D[0] + 2, D[1] - 1], [D[0] + 2, D[1] + 2], [D[0] + 5, D[1] + 2]], '#ffb347'); p.rett(D[0] - 2, D[1] - 0.5, 1.6, 1.6, '#fff6d0'); p.rett(D[0] + 3, D[1] - 0.5, 1.6, 1.6, '#fff6d0'); }
        if (apre) p.rett(D[0] - 2, D[1] + 4, 6, 1, '#ffb347');
      });
      const q = [0.9 + gira * 0.35, 2.4, -0.5][apre] + via, man = [D[0] - 13 + Math.cos(q) * 7, D[1] + Math.sin(q) * 7];       // la manovella
      t.pezzo(NERO, p => { p.linea(D[0] - 13, D[1], ...man, F, 2); p.ellisse(D[0] - 13, D[1], 2, 2, FL); }); t.pezzo(NERO, p => { p.rett(man[0] - 5, man[1] - 1.5, 6, 3, L); p.rett(man[0] - 5, man[1] + 0.5, 6, 1, M); });
      t.pezzo(NERO, p => { p.linea(a - 16, 45, cima[0] - 5, cima[1] + 2, M, 3); p.linea(a - 15, 43, cima[0] - 5, cima[1] + 3, L); p.linea(a - 9, 32 + g / 3, a - 12, 40, S); });   // la gamba davanti
      if (via < 0.6) {
        const [gx, gy] = [[bx + gira * 0.8, 25 + gira], [bx - 6, 14], [a + 26, 27]][apre];
        catena(D[0] + 6, D[1] - 8 , bx - 1, by - 3 + storto * 2); catena(bx + 1, by + 3 + storto * 2, gx, gy + storto * 2, apre > 1 ? 2 : 0);
        t.pezzo(NERO, p => { const Y = gy + storto * 2; p.rett(gx - 1.5, Y, 4, 3, F); p.linea(gx, Y + 3, gx, Y + 6, FL, 2); p.linea(gx, Y + 6, gx + 3, Y + 9, FL, 2); p.linea(gx + 3, Y + 9, gx, Y + 12, FL, 2); p.linea(gx, Y + 12, gx - 4, Y + 11, F, 2); p.linea(gx - 4, Y + 11, gx - 5, Y + 7, FL, 1.5); });
      } else {                                  // la catena si srotola per terra, con il gancio in fondo
        t.pezzo(NERO, p => { p.linea(a - 16, 36, a + 17, 41, M, 4); p.linea(a - 15, 35, a + 16, 40, L); });
        catena(D[0] + 10, 42, a + 22, 44); t.pezzo(NERO, p => { p.linea(a + 23, 43, a + 27, 40, FL, 2); p.linea(a + 27, 40, a + 29, 44, F, 2); });
      }
    } },
};
/* La leonessa, a quattro zampe. passo: quanto si aprono le zampe. salto: quanto si alza da terra. bocca: da 0 a 2 */
// La cometa è fatta come lei, con un altro pelo, una stella in fronte e la coda di luce
const PELO = { leonessa: ['#d9a05a', '#a06c38', '#f2c684', '#8a5428'], cometa: ['#5a64c0', '#373f8c', '#a4b0f4', '#ffe08a'] };
function leonessa(t, { x = 0, giu = 0, passo = 0, salto = 0, bocca = 0, coda = 0, chiusi, testa: [tx, ty] = [0, 0] }, chi = 'leonessa') {
  const [P, O, L, C] = PELO[chi], stella = chi === 'cometa', a = 20 + x, b = 32 + giu - salto, terra = TERRA - salto;
  if (stella) t.pezzo('#b0561c', p => {        // tre lingue di luce, una dentro all'altra
    for (const [c, k] of [['#ff9a3c', 1], [C, 0.72], ['#ffffff', 0.4]]) p.poligono([[a - 5, b - 5], [a - 9 - 5 * k, b - 4 - 17 * k - coda], [a - 9 - 4 * k, b - 4 - 9 * k - coda / 2], [a - 9 - 10 * k, b - 4 - 11 * k - coda / 2], [a - 9 - 6 * k, b - 4 - 3 * k], [a - 9 - 10 * k, b - 2], [a - 9, b + 3]], c);
  });
  else t.pezzo(NERO, p => { p.linea(a - 11, b - 3, a - 16, b - 6 - coda, O, 2); p.linea(a - 16, b - 6 - coda, a - 17, b - 12 - coda, O, 2); p.rett(a - 19, b - 15 - coda, 4, 4, C); });
  for (const [d, q, c] of [[-8, -passo, O], [8, passo, O]]) t.pezzo(NERO, p => { p.linea(a + d + 3, b + 2, a + d + 3 + q, terra - 2, c, 3); p.rett(a + d + 2 + q, terra - 1, 5, 2, c); });
  t.pezzo(NERO, p => {
    p.ellisse(a - 7, b, 7, 7, P); p.ellisse(a + 6, b - 1, 7, 7, P); p.rett(a - 8, b - 6, 15, 11, P);
    p.rett(a - 9, b + 3, 17, 3, L); p.rett(a - 9, b - 6, 15, 2, L); p.linea(a - 12, b - 1, a - 9, b + 5, O, 2);
  });
  for (const [d, q] of [[-10, passo], [6, -passo]]) t.pezzo(NERO, p => { p.linea(a + d, b + 3, a + d + q, terra - 2, P, 4); p.rett(a + d - 1 + q, terra - 1, 6, 2, L); });
  const X = a + 14 + tx, Y = b - 9 + ty;
  t.pezzo(NERO, p => { p.linea(a + 7, b - 5, X - 2, Y + 3, P, 7); });
  t.pezzo(NERO, p => {
    p.ellisse(X - 4, Y - 5, 2, 2, O); p.ellisse(X + 2, Y - 6, 2, 2, P);
    p.ellisse(X, Y, 6, 6, P); p.rett(X + 2, Y, 7, 4, L); p.rett(X + 7, Y - 1, 3, 2, '#3a2420');
    if (bocca) { p.poligono([[X + 2, Y + 4], [X + 9, Y + 4], [X + 7, Y + 4 + bocca * 2], [X + 2, Y + 3 + bocca * 2]], '#a8323a'); p.rett(X + 7, Y + 4, 1, 2, '#ffffff'); p.rett(X + 4, Y + 4, 1, 2, '#ffffff'); }
    else p.rett(X + 3, Y + 4, 5, 1, O);
    if (chiusi) p.rett(X + 1, Y - 1, 3, 1, NERO); else { p.rett(X + 1, Y - 2, 3, 2, '#fff0a8'); p.rett(X + 2, Y - 2, 1, 2, NERO); }
    if (stella) { p.rett(X - 1, Y - 6, 1, 5, C); p.rett(X - 3, Y - 4, 5, 1, C); p.punto(X - 1, Y - 4, '#ffffff'); }
  });
  if (passo === 0 && bocca === 2) for (let i = 0; i < 3; i++) t.linea(a + 20 + i * 2, b - 2 + i * 3, a + 25, b + 2 + i * 4, '#ffffff');
  return t;
}
// A terra, distesa su un fianco
function leonessaDistesa(chi) {
  const t = new Tela(LATO, LATO), [P, O, L, C] = PELO[chi], y = TERRA - 6;
  t.pezzo(NERO, p => { p.linea(9, y + 2, 3, y + 5, O, 2); p.rett(1, y + 4, 4, 3, C); });
  t.pezzo(NERO, p => { for (const [a, b] of [[12, 16], [17, 22], [29, 32], [33, 38]]) { p.linea(a, y + 2, b, y + 5, P, 3); p.rett(b, y + 5, 4, 2, L); } });
  t.pezzo(NERO, p => { p.ellisse(14, y, 7, 6, P); p.ellisse(28, y, 7, 6, P); p.rett(13, y - 5, 16, 11, P); p.rett(13, y + 3, 17, 2, L); p.rett(12, y - 5, 16, 1, L); });
  t.pezzo(NERO, p => { p.ellisse(36, y - 5, 2, 2, O); p.ellisse(39, y + 1, 5, 5, P); p.rett(41, y + 2, 6, 3, L); p.rett(45, y + 1, 2, 2, '#3a2420'); p.rett(39, y, 3, 1, NERO); });
  return t;
}
const conZampe = chi => {
  const f = posa => leonessa(new Tela(LATO, LATO), posa, chi), giu = f({ giu: 5, chiusi: true, testa: [1, 6], coda: -4 });
  return {
    fermo: [f({}), f({ giu: 1, coda: 1 }), f({ giu: 1, coda: 3, testa: [0, 1] }), f({ coda: 1 })],
    attacco: [f({ x: -3, giu: 3, coda: 3, testa: [-1, 2] }), f({ x: -5, giu: 5, coda: 5, testa: [-2, 2], bocca: 1 }), f({ x: 1, salto: 8, passo: 6, bocca: 2, coda: -2 }), f({ x: 5, salto: 3, passo: 5, bocca: 2, coda: -2 }), f({ x: 4, giu: 2, bocca: 1 }), f({ x: 1, giu: 1 })],
    colpito: [f({ x: -4, giu: 2, chiusi: true, testa: [-3, 2] }), f({ x: -2, giu: 1, chiusi: true, testa: [-1, 1] })],
    morte: [f({ x: -3, giu: 2, chiusi: true, testa: [-2, 3] }), f({ x: -2, giu: 4, chiusi: true, testa: [0, 5], coda: -3 }), giu, leonessaDistesa(chi), leonessaDistesa(chi), leonessaDistesa(chi)],
  };
};

/* Il branco dei Sotterranei: tre animali con le stesse pose della leonessa. passo, salto, giu, bocca, coda e testa valgono come per lei */
function randagio(t, { x = 0, giu = 0, passo = 0, salto = 0, bocca = 0, coda = 0, chiusi, testa: [tx, ty] = [0, 0] }) {
  const P = '#8f8a86', O = '#5c5660', L = '#d8d0c4', M = '#4a3a34', a = 19 + x, b = 33 + giu - salto, terra = TERRA - salto;
  t.pezzo(NERO, p => { p.linea(a - 11, b - 4, a - 15, b - 9 - coda, P, 3); p.linea(a - 15, b - 9 - coda, a - 12, b - 13 - coda, P, 3); p.rett(a - 12, b - 14 - coda, 2, 2, L); });   // la coda arricciata
  for (const [d, q] of [[-7, -passo], [7, passo]]) t.pezzo(NERO, p => { p.linea(a + d + 3, b + 2, a + d + 3 + q, terra - 2, O, 2); p.rett(a + d + 2 + q, terra - 1, 4, 2, O); });
  t.pezzo(NERO, p => {
    p.ellisse(a - 7, b - 1, 5, 5, P); p.ellisse(a + 5, b - 2, 6, 6, P); p.rett(a - 8, b - 6, 13, 9, P);
    p.ellisse(a - 4, b - 4, 4, 2, M); p.rett(a - 5, b + 2, 12, 1, L);
    for (let i = 0; i < 4; i++) p.rett(a - 9 + i * 4, b - 7 + i % 2, 2, 1, P);          // il pelo dritto sulla schiena
    for (let i = 0; i < 3; i++) p.linea(a - 2 + i * 2, b - 1, a - 3 + i * 2, b + 1, O);   // si vedono le costole
  });
  for (const [d, q] of [[-10, passo], [5, -passo]]) t.pezzo(NERO, p => { p.linea(a + d, b + 2, a + d + q, terra - 2, P, 3); p.rett(a + d - 1 + q, terra - 1, 5, 2, L); });
  const X = a + 13 + tx, Y = b - 10 + ty;
  t.pezzo(NERO, p => { p.linea(a + 7, b - 5, X - 2, Y + 2, P, 6); p.linea(a + 7, b - 8, a + 11, b - 3, '#a8323a', 2); p.rett(a + 10, b - 2, 2, 2, '#ffe08a'); });   // un collare: di qualcuno è stato
  t.pezzo(NERO, p => {
    p.poligono([[X - 5, Y - 3], [X - 5, Y - 11], [X - 1, Y - 5]], M); p.poligono([[X, Y - 5], [X + 4, Y - 10], [X + 5, Y - 4]], P); p.rett(X + 4, Y - 10, 3, 3, P);   // un orecchio dritto e uno piegato
    p.ellisse(X, Y, 5, 5, P); p.ellisse(X + 1, Y - 2, 2, 2, M); p.rett(X + 3, Y, 8, 4, L); p.rett(X + 10, Y - 1, 3, 2, '#1e1a20');
    if (bocca) { p.poligono([[X + 3, Y + 4], [X + 11, Y + 4], [X + 8, Y + 4 + bocca * 2], [X + 3, Y + 3 + bocca * 2]], '#a8323a'); p.rett(X + 9, Y + 4, 1, 2, '#ffffff'); p.rett(X + 5, Y + 4, 1, 2, '#ffffff'); }
    else { p.rett(X + 4, Y + 3, 6, 1, O); p.rett(X + 7, Y + 4, 2, 2, '#e07a86'); }           // la lingua di fuori
    if (chiusi) p.rett(X + 1, Y - 2, 3, 1, NERO); else { p.rett(X + 1, Y - 3, 3, 2, '#ffffff'); p.rett(X + 2, Y - 2, 1, 1, NERO); }
  });
}
function caprone(t, { x = 0, giu = 0, passo = 0, salto = 0, bocca = 0, coda = 0, chiusi, testa: [tx, ty] = [0, 0] }) {
  const P = '#e0d8c8', O = '#a89c8c', L = '#f8f4e8', Z = '#4a4048', C = '#b08a58', a = 19 + x, b = 30 + giu - salto, terra = TERRA - salto;
  t.pezzo(NERO, p => { p.linea(a - 11, b - 4, a - 14, b - 7 - coda / 2, P, 3); });
  for (const [d, q] of [[-7, -passo], [7, passo]]) t.pezzo(NERO, p => { p.linea(a + d + 3, b + 3, a + d + 3 + q, terra - 3, O, 3); p.rett(a + d + 2 + q, terra - 2, 4, 3, Z); });
  t.pezzo(NERO, p => {
    p.ellisse(a - 6, b, 7, 7, P); p.ellisse(a + 5, b - 1, 7, 7, P); p.rett(a - 7, b - 7, 13, 13, P); p.rett(a - 8, b - 7, 14, 2, L);
    for (let i = 0; i < 5; i++) p.linea(a - 10 + i * 4, b + 4, a - 11 + i * 4, b + 8, i % 2 ? O : P, 2);   // il pelo lungo sotto alla pancia
    for (const [u, v] of [[-7, -1], [-2, 1], [3, -2]]) p.linea(a + u, b + v, a + u - 1, b + v + 3, O);
  });
  for (const [d, q] of [[-10, passo], [5, -passo]]) t.pezzo(NERO, p => { p.linea(a + d, b + 4, a + d + q, terra - 3, P, 3); p.rett(a + d - 1 + q, terra - 2, 5, 3, Z); });
  const X = a + 14 + tx, Y = b - 9 + ty;
  t.pezzo(NERO, p => { p.linea(a + 7, b - 3, X - 2, Y + 3, P, 8); });
  t.pezzo(NERO, p => { p.linea(X - 1, Y - 4, X - 4, Y - 11, C, 3); p.linea(X - 4, Y - 11, X - 10, Y - 12, C, 3); p.linea(X - 10, Y - 12, X - 13, Y - 8, C, 2); for (const [u, v] of [[-3, -8], [-6, -12], [-10, -12]]) p.rett(X + u, Y + v, 1, 3, '#7a5a34'); });   // il corno
  t.pezzo(NERO, p => {
    p.linea(X - 4, Y - 1, X - 9, Y + 1, O, 3);                                              // l'orecchio
    p.poligono([[X - 4, Y - 5], [X + 3, Y - 5], [X + 9, Y + 3], [X + 7, Y + 6], [X + 1, Y + 6], [X - 4, Y + 2]], P); p.linea(X + 1, Y - 4, X + 7, Y + 2, L, 2);
    p.rett(X + 7, Y + 2, 2, 1, Z); p.poligono([[X + 1, Y + 6], [X + 5, Y + 6], [X + 2, Y + 12]], O);   // la barba
    if (bocca) p.rett(X + 4, Y + 5, 4, bocca, '#a8323a'); else p.rett(X + 5, Y + 4, 4, 1, O);
    if (chiusi) p.rett(X, Y - 1, 3, 1, NERO); else { p.rett(X, Y - 2, 4, 3, '#ffd84a'); p.rett(X + 1, Y - 1, 2, 1, NERO); }   // la pupilla di traverso
  });
}
// La gazza sta in volo: salto e giu la alzano e la abbassano, passo apre le ali
function gazza(t, { x = 0, giu = 0, passo = 0, salto = 0, bocca = 0, chiusi, coda = 0, testa: [tx, ty] = [0, 0] }) {
  const N = '#2a2c3c', B = '#3f6f9a', L = '#6ab0c8', W = '#f4f0ea', a = 21 + x, b = 26 + giu - salto, ala = passo ? -10 : coda * 5 - 8;
  t.pezzo('#5a6078', p => { p.poligono([[a - 6, b + 1], [a - 21, b + 7 + coda], [a - 20, b + 10 + coda], [a - 5, b + 5]], N); p.linea(a - 7, b + 3, a - 19, b + 8 + coda, B, 2); });   // la coda lunga
  t.pezzo('#5a6078', p => { p.poligono([[a - 4, b - 2], [a + 4, b - 2], [a + 2, b + ala - 2], [a - 8, b + ala]], B); });                      // l'ala dietro
  t.pezzo('#5a6078', p => { p.ellisse(a, b + 1, 9, 6, N); p.ellisse(a + 1, b + 4, 7, 4, W); p.linea(a + 1, b + 8, a - 1, b + 12, '#4a4048', 1); p.linea(a + 4, b + 8, a + 2, b + 12, '#4a4048', 1); });
  t.pezzo('#5a6078', p => { p.poligono([[a - 5, b], [a + 5, b], [a - 1, b + ala - 5], [a - 13, b + ala - 2]], N); p.poligono([[a - 4, b - 1], [a + 1, b - 1], [a - 4, b + ala - 1], [a - 9, b + ala]], W); p.linea(a + 4, b - 1, a - 1, b + ala - 3, L, 1); });   // e quella davanti
  const X = a + 9 + tx, Y = b - 4 + ty;
  t.pezzo('#5a6078', p => {
    p.ellisse(X, Y, 5, 5, N); p.linea(X - 2, Y - 4, X + 1, Y - 4, B);
    p.poligono([[X + 4, Y - 2 - bocca / 2], [X + 12, Y - bocca], [X + 4, Y + 1 - bocca / 2]], '#5a5048'); p.poligono([[X + 4, Y + 1], [X + 11, Y + 1 + bocca], [X + 4, Y + 3]], '#4a4048');
    if (chiusi) p.rett(X + 1, Y - 1, 3, 1, '#8a90a8'); else { p.rett(X + 1, Y - 2, 3, 3, W); p.rett(X + 2, Y - 1, 1, 1, NERO); }
  });
  if (!chiusi && !bocca) t.pezzo('#7a4a14', p => { p.ellisse(X + 12, Y + 3, 2, 2, '#ffd84a'); p.punto(X + 11, Y + 2, '#ffffff'); });   // qualcosa di vostro
}
// Il lupo di brina, nel Giardino: collo grosso, coda bassa e il fiato che gela
function lupo(t, { x = 0, giu = 0, passo = 0, salto = 0, bocca = 0, coda = 0, chiusi, testa: [tx, ty] = [0, 0] }) {
  const P = '#8a9cc0', O = '#54648c', L = '#e4eefa', G = '#bfe8fa', a = 19 + x, b = 31 + giu - salto, terra = TERRA - salto;
  t.pezzo(NERO, p => { p.poligono([[a - 9, b - 5], [a - 13, b - 7 - coda], [a - 20, b + 1 - coda], [a - 18, b + 6 - coda], [a - 9, b + 1]], P); p.poligono([[a - 17, b - 1 - coda], [a - 20, b + 1 - coda], [a - 18, b + 6 - coda], [a - 14, b + 2 - coda]], L); });
  for (const [d, q] of [[-7, -passo], [7, passo]]) t.pezzo(NERO, p => { p.linea(a + d + 3, b + 2, a + d + 3 + q, terra - 2, O, 3); p.rett(a + d + 2 + q, terra - 1, 5, 2, O); });
  t.pezzo(NERO, p => {
    p.ellisse(a - 6, b - 1, 6, 6, P); p.ellisse(a + 6, b - 2, 8, 8, P); p.rett(a - 7, b - 7, 14, 11, P); p.rett(a - 7, b + 3, 14, 2, L);
    p.poligono([[a + 2, b + 5], [a + 13, b + 2], [a + 11, b - 6], [a + 6, b - 2]], L);
    for (let i = 0; i < 5; i++) p.poligono([[a - 10 + i * 4, b - 6], [a - 10 + i * 4, b - 10 - i % 2 * 2], [a - 7 + i * 4, b - 6]], i % 2 ? G : P);   // la brina dritta sulla schiena
    p.linea(a - 11, b, a - 8, b + 5, O, 2);
  });
  for (const [d, q] of [[-10, passo], [6, -passo]]) t.pezzo(NERO, p => { p.linea(a + d, b + 3, a + d + q, terra - 2, P, 4); p.rett(a + d - 1 + q, terra - 1, 6, 2, L); });
  const X = a + 15 + tx, Y = b - 10 + ty;
  t.pezzo(NERO, p => { p.linea(a + 8, b - 5, X - 2, Y + 3, P, 9); p.linea(a + 11, b - 1, X, Y + 5, L, 3); });
  t.pezzo(NERO, p => {
    p.poligono([[X - 6, Y - 3], [X - 6, Y - 12], [X - 1, Y - 5]], O); p.poligono([[X - 1, Y - 5], [X + 2, Y - 12], [X + 5, Y - 4]], P); p.linea(X + 2, Y - 9, X + 2, Y - 6, L);
    p.ellisse(X, Y, 6, 5, P); p.poligono([[X - 6, Y + 1], [X - 1, Y + 6], [X + 4, Y + 5], [X, Y + 1]], L); p.poligono([[X + 3, Y - 2], [X + 11, Y], [X + 11, Y + 3], [X + 3, Y + 4]], P); p.rett(X + 4, Y + 2, 7, 2, L); p.rett(X + 10, Y - 1, 3, 2, '#1a2238');
    if (bocca) { p.poligono([[X + 3, Y + 4], [X + 11, Y + 4], [X + 8, Y + 4 + bocca * 2], [X + 3, Y + 3 + bocca * 2]], '#a8323a'); for (const d of [5, 9]) p.rett(X + d, Y + 4, 1, 2, '#ffffff'); } else p.rett(X + 4, Y + 4, 6, 1, O);
    if (chiusi) p.rett(X + 1, Y - 2, 3, 1, NERO); else { p.rett(X + 1, Y - 3, 3, 2, '#7ae0ff'); p.rett(X + 2, Y - 3, 1, 2, NERO); }
  });
  if (bocca) for (const [d, e, m] of [[15, 2, 2], [18, 5, 3], [16, 8, 2]].slice(0, bocca + 1)) t.rett(X + d, Y + e, m, m, G);
}
const BRANCO = { randagio, caprone, gazza, lupo };
const inBranco = chi => {
  const f = posa => { const t = new Tela(LATO, LATO); BRANCO[chi](t, posa); return t; }, vola = chi === 'gazza', giu = f({ giu: 5, chiusi: true, testa: [1, 5] });
  // A pancia all'aria, con la schiena che tocca terra
  const steso = (gradi, terra = TERRA) => {
    const r = giu.ruotata(gradi, 22, 30), basso = r.px.findLastIndex(c => c), posato = new Tela(LATO, LATO);
    posato.incolla(r, 0, terra + 1 - Math.floor(basso / LATO));
    return posato;
  };
  const attacco = { randagio: [f({ x: -3, giu: 3, testa: [-1, 2] }), f({ x: -4, giu: 4, testa: [-2, 1], bocca: 1 }), f({ x: 1, salto: 8, passo: 6, bocca: 2 }), f({ x: 4, salto: 3, passo: 5, bocca: 2 }), f({ x: 3, giu: 2, bocca: 1 }), f({ x: 1, giu: 1 })],
    caprone: [f({ x: -3, testa: [-2, -2] }), f({ x: -5, giu: 1, testa: [-3, 4] }), f({ x: 1, passo: 6, testa: [0, 8] }), f({ x: 5, passo: 5, testa: [0, 8] }), f({ x: 3, testa: [0, 5] }), f({ x: 1, testa: [0, 2] })],
    gazza: [f({ x: -2, salto: 4, passo: 1 }), f({ x: -4, salto: 8, passo: 1 }), f({ x: 1, giu: 4, coda: 1, bocca: 2 }), f({ x: 3, giu: 6, coda: -1, bocca: 2 }), f({ x: 2, giu: 2, passo: 1, bocca: 1 }), f({ x: 1, passo: 1 })] }[chi === 'lupo' ? 'randagio' : chi];
  return {
    fermo: vola ? [f({ coda: 0 }), f({ giu: 1, coda: 1 }), f({ giu: 2, coda: 3 }), f({ giu: 1, coda: 1 })] : [f({}), f({ giu: 1, coda: 1 }), f({ giu: 1, coda: 3, testa: [0, 1] }), f({ coda: 1 })],
    attacco,
    colpito: [f({ x: -4, giu: 2, chiusi: true, testa: [-2, 1] }), f({ x: -2, giu: 1, chiusi: true })],
    morte: [f({ x: -3, giu: 2, chiusi: true }), giu, steso(vola ? 100 : -50, vola ? TERRA - 6 : TERRA), steso(180), steso(180), steso(180)],
  };
};

const sbuffa = nome => {
  const m = MACCHINE[nome], f = posa => { const t = new Tela(m.lato || LATO, m.lato || LATO); m.disegna(m.k ? new Scala(t, m.k, m.dx) : t, posa); return t; }, vola = !!m.vola;
  const sfascio = m.morte ? [] : [[0, 0], [-20, 3], [-55, 6], [-80, 9]].map(([g, giu], i) => f({ x: -i, chiusi: i > 0, giu: vola ? giu + i * 2 : 0 }).ruotata(g, 22 * (m.k || 1) + (m.dx || 0), 42 * (m.k || 1), i * (vola ? 1 : 3), vola ? 0 : -i));
  // alla fine resta un mucchio di rottami
  const rottami = brace => { const t = new Tela(m.lato || LATO, m.lato || LATO), k = m.k || 1, q = m.k ? new Scala(t, k, m.dx) : t;
    q.pezzo(NERO, p => { const [massa, chiaro, pezzo] = m.rottami || ['#5a4f5c', '#8a7c88', '#8c3a26']; p.poligono([[8, 45], [11, 39], [18, 41], [22, 36], [28, 40], [34, 41], [37, 45]], massa); p.linea(12, 40, 20, 44, chiaro, 2); p.linea(24, 38, 33, 43, pezzo, 3); if (brace) { p.rett(17, 42, 3, 2, '#ff8a3c'); p.rett(27, 43, 3, 1, '#ffb347'); } });
    return t; };
  const disteso = m.steso && (() => {         // chi ha un corpo resta a terra intero, su un fianco
    const r = f({ giu: 2, chiusi: true }).ruotata(-88, 22 * m.k + m.dx, 34 * m.k), basso = Math.floor(r.px.findLastIndex(c => c) / m.lato), posato = new Tela(m.lato, m.lato);
    posato.incolla(r, 4, Math.round((TERRA + 1) * m.k) - basso);
    return posato;
  })();
  return {
    fermo: [0, 1, 2, 1].map((g, i) => f({ giu: vola ? g : 0, gira: vola ? i % 2 : g > 0 ? 1 : 0 })),
    attacco: m.attacco ? m.attacco.map(f) : [f({ x: -2, gira: 1 }), f({ x: -4, giu: vola ? -2 : 0 }), f({ x: 0, apre: 1, gira: 1 }), f({ x: 3, apre: 2 }), f({ x: 2, apre: 2, gira: 1 }), f({ x: 1, apre: 1 })],
    colpito: [f({ x: -3, chiusi: true }), f({ x: -1, chiusi: true, gira: 1 })],
    morte: m.morte ? m.morte.map(f) : disteso ? [...sfascio.slice(0, 2), disteso, disteso, disteso, disteso] : [...sfascio, rottami(!m.rottami || nome === 'astrolabio'), rottami(false)],
  };
};

/* L'Astronoma sul suo trono: guarda gli altri combattere, con il pugno sotto al mento. piede: quanto lo batte per terra */
function seduta({ giu = 0, piede = 0, chiusi, vuoto }) {
  const s = STILI.astronoma, t = new Scala(new Tela(s.lato, s.lato), s.k, s.dx), O = '#f0c45a', S = '#b07c30';
  t.pezzo(NERO, p => {                        // lo schienale, con il sole che tramonta in cima
    p.ellisse(16, 7, 6, 6, O); p.ellisse(16, 7, 4, 4, '#fff6d0');
    for (const [a, b] of [[-9, 0], [-7, -5], [7, -5], [9, 0]]) p.linea(16 + a * 0.7, 7 + b * 0.8, 16 + a, 7 + b * 1.1, O);
    p.poligono([[5, 11], [16, 7], [27, 11], [27, 38], [5, 38]], O); p.poligono([[7, 13], [16, 10], [25, 13], [25, 38], [7, 38]], '#7a2f4c'); p.rett(7, 13, 3, 25, '#54203a');
    for (const [a, b] of [[12, 17], [20, 15], [22, 24], [13, 28]]) p.punto(a, b, O);
  });
  t.pezzo(NERO, p => { p.rett(5, 37, 24, 5, S); p.rett(5, 37, 24, 1, O); for (const a of [6, 25]) p.rett(a, 41, 3, 5, S); });
  if (!vuoto) {
    const sx = 16, sy = 22 + giu;
    t.pezzo(NERO, p => { p.poligono([[10, sy - 3], [21, sy - 3], [18, 38], [4, 45]], s.manto); p.linea(10, sy, 6, 42, s.mantoOmbra, 2); p.rett(10, sy - 3, 11, 2, O); p.punto(9, sy + 9, s.stelle); p.punto(8, sy + 15, s.stelle); });
    t.pezzo(NERO, p => { p.rett(30, 43 - piede, 6, 3, '#4a3448'); });
    t.pezzo(NERO, p => { p.poligono([[11, 31 + giu], [21, 31 + giu], [31, 34], [35, 43], [25, 45], [22, 39], [11, 39]], s.veste); p.linea(12, 38, 22, 38, s.vesteOmbra, 2); p.linea(23, 39, 26, 44, s.vesteOmbra, 2); p.linea(22, 32 + giu, 30, 34, s.vesteLuce); for (const [a, b] of [[17, 35], [25, 36], [30, 40]]) p.punto(a, b, s.stelle); p.linea(26, 45, 35, 43, O); });
    t.pezzo(NERO, p => { p.poligono([[sx - 6, sy - 2], [sx + 5, sy - 2], [sx + 4, 32 + giu], [sx - 5, 32 + giu]], s.veste); p.linea(sx - 5, sy, sx - 4, 31 + giu, s.vesteOmbra, 3); p.linea(sx + 4, sy - 1, sx + 3, 30 + giu, s.vesteLuce); p.rett(sx - 4, 30 + giu, 9, 2, O); });
    testa(t, sx + 2, sy - 9, s, chiusi);
  }
  t.pezzo(NERO, p => { p.rett(18, 31, 12, 3, O); p.rett(18, 33, 12, 1, S); p.rett(27, 34, 3, 6, S); });   // il bracciolo
  if (!vuoto) t.pezzo(NERO, p => { p.linea(20, 23 + giu, 26, 30, s.veste, 4); p.linea(26, 30, 24, 19 + giu, s.bracci, 3); p.rett(22, 16 + giu, 4, 4, s.pelle); });
  return t;
}
const conTrono = () => {
  const f = [{}, { piede: 1 }, { giu: 1 }, { giu: 1, piede: 2 }].map(seduta), vuoto = seduta({ vuoto: true });
  return { fermo: f, attacco: [f[0], f[2], f[2], f[0], f[0], f[0]], colpito: [f[2], f[0]], morte: [f[2], vuoto, vuoto, vuoto, vuoto, vuoto] };
};

// Casa: la gente del borgo, copiata troppo bene. sorriso: gli occhi strizzati e i denti; crocchia: i capelli raccolti con uno spillone; borsa: due, piene di lettere; chiavi: appese alla cinta; lacrima: una sola
Object.assign(STILI, {
  vicino: {
    largo: 6, braccia: 5, pelle: '#c98a5e', pelleOmbra: '#8c5a3c', capelli: '#6a4a2e', capelliLuce: '#8a6540', veste: '#7a8fb4', vesteOmbra: '#52658a', vesteLuce: '#a8bcd8', gambe: '#5a4636', stivali: '#33291f', bracci: '#7a8fb4', cinta: '#5a4636', bretelle: '#5a4636',
    falda: ['#e0c070', '#a88840', '#a8323a', '#fff0a0'], sorriso: '#7a3c30', arma: 'torta', legno: '#5a4636', ferro: '#e8e8f4', torta: ['#d89a4c', '#a0622c', '#fff4dc', '#d83a48'], scia: '#fff4dc',
  },
  lampionaio: {
    largo: 5, pelle: '#dba884', pelleOmbra: '#a07458', capelli: '#8a8d9e', capelliLuce: '#b3b8c8', veste: '#3f4a6c', vesteOmbra: '#283048', vesteLuce: '#6c7ca4', gambe: '#33303f', stivali: '#1f1c2a', bracci: '#3f4a6c', cinta: '#d8a848', alamari: '#d8a848',
    tuba: ['#2c3048', '#1a1c2c', '#d8a848'], sorriso: '#7a3c30', arma: 'lampione', legno: '#4c5064', ferro: '#5c6278', ferroLuce: '#a8b0c4', globo: '#ffd45a', globoLuce: '#ffffff', scia: '#ffe08a',
  },
  fornaia: {
    largo: 6, braccia: 5, pelle: '#edbb92', pelleOmbra: '#b4825c', capelli: '#a85c28', capelliLuce: '#cf8444', veste: '#c87a5c', vesteOmbra: '#8c4c38', vesteLuce: '#e8a888', bracci: '#edbb92', cinta: '#f0e6cc', tunica: true, lunghi: true, grembiule: ['#f0e6cc', '#ffffff'], fascia: '#f0e6cc',
    sorriso: '#8c3a34', guancia: '#f0907c', arma: 'pala', legno: '#8a5e3c', ferro: '#b8844c', ferroLuce: '#e0b47c', pane: ['#e8b060', '#a8682c', '#fff0c0'], scia: '#ffe4b0',
  },
  oste: {
    k: 1.25, lato: 72, dx: 6, largo: 8, braccia: 6, pelle: '#d99e74', pelleOmbra: '#9c6a4c', capelli: '#3a2c2a', capelliLuce: '#5a4640', veste: '#8a4a3a', vesteOmbra: '#5c2c28', vesteLuce: '#b87860', gambe: '#4a3a30', stivali: '#2a2024', bracci: '#f0e6cc', cinta: '#d8a848', grembiule: ['#e4dcc4', '#ffffff'],
    calvo: true, sorriso: '#7a3c30', arma: 'boccale', legno: '#6e4630', ferro: '#a8aebe', ferroLuce: '#ffffff', boccale: ['#a8682c', '#d89a4c', '#fff8e4'], scia: '#fff0c0',
  },
  sarta: {
    pelle: '#f0c8a8', pelleOmbra: '#b88a70', capelli: '#5a3a6c', capelliLuce: '#9a6cb0', veste: '#7a5a8a', vesteOmbra: '#4e365c', vesteLuce: '#a888b8', bracci: '#7a5a8a', cinta: '#f4a05a', tunica: true, snella: true, balza: ['#f4e4d0', '#f4a05a'], tracolla: ['#ffd45a', '#fff0a8'],
    crocchia: '#d8dce8', sorriso: '#7a3448', arma: 'ago', legno: '#c4c8d4', ferro: '#c4c8d4', ferroLuce: '#ffffff', globo: '#e8485c', scia: '#ff9aa4',
  },
  postino: {
    k: 1.75, lato: 98, dx: 7, dy: 4, largo: 6, braccia: 5, pelle: '#d8c4b4', pelleOmbra: '#9c8478', capelli: '#4a4660', capelliLuce: '#6c6888', veste: '#4a5f8a', vesteOmbra: '#2c3a5c', vesteLuce: '#8094bc', gambe: '#2c3450', stivali: '#1c1a28', bracci: '#4a5f8a', cinta: '#d8a848', alamari: '#d8a848',
    coppola: ['#4a5f8a', '#2c3a5c', '#d8a848'], tracolla: ['#7a4a2c', '#b07c4c'], borsa: ['#8a5a34', '#5c3a24', '#fbf4e4'], sorriso: '#5c3a44', manto: '#2c3450', mantoOmbra: '#1a2036', bordoManto: '#d8a848', orloManto: '#d8a848', arma: 'buste', legno: '#fbf4e4', ferro: '#a8323a', ferroLuce: '#ffffff', scia: '#fbf4e4',
  },
  padrona: {
    k: 2, lato: 132, dx: 10, dy: 10, largo: 6, braccia: 5, pelle: '#f0ccb0', pelleOmbra: '#b48470', capelli: '#c8c0cc', capelliLuce: '#ffffff', veste: '#8a4a5a', vesteOmbra: '#5a2a3c', vesteLuce: '#c07c8c', bracci: '#8a4a5a', cinta: '#d8a848', tunica: true, balza: ['#f4e8d8', '#d8a848'], grembiule: ['#f4e8d8', '#ffffff'],
    scialle: ['#3c3658', '#262040', '#6c6490', '#d8a848'], crocchia: '#d8a848', chiavi: '#e8c060', lacrima: '#9fe6f6', arma: 'mestolo', legno: '#7a4a2c', ferro: '#a8aebe', ferroLuce: '#ffffff', globo: '#d8583f', globoLuce: '#fff4dc', scia: '#ffd8b0',
  },
});

// Gli otto che si comprano dopo il Giardino d'inverno: quattro per la storia e quattro per la gilda. Come i primi sei della gilda arrivano già ben vestiti, e non cambiano con il gear.
// guanti: il colore delle mani; sciallone [colore, ombra, luce, frangia, stelle]; grembiulone [colore, ombra, luce, macchie]: scende fino alle ginocchia; falde: la giacca lunga, aperta davanti; onda: a che punto è ciò che si muove da solo
Object.assign(STILI, {
  carceriere: {
    k: 1.25, lato: 92, dx: 12, dy: 8, largo: 7, braccia: 6, pelle: '#c08a68', pelleOmbra: '#84583f', capelli: '#4a4048', capelliLuce: '#6c6068', veste: '#4c5064', vesteOmbra: '#2f3244', vesteLuce: '#8a90a8', gambe: '#3a3038', stivali: '#5c4a44', bracci: '#787e94', cinta: '#a8502c',
    tracolla: ['#8a3f24', '#c8703c'], spalla: ['#a8502c', '#6e3020', '#e89058', 4.5], elmetto: ['#7c8298', '#4c5064', '#c8cedc', '#b0582e'], mazzo: ['#d8a04c', '#8a5a24', '#ffe0a0'], ceppo: ['#a8aec0', '#5c6278'], arma: 'chiave', legno: '#b0582e', ferro: '#989eb2', ferroLuce: '#eef2fa', scia: '#e89058',
  },
  cerusico: {
    k: 1, lato: 64, dx: 8, pelle: '#d8b498', pelleOmbra: '#9c7864', guanti: '#8e2c34', capelli: '#7a7480', capelliLuce: '#a8a2ae', veste: '#d8d0bc', vesteOmbra: '#948a7c', vesteLuce: '#fbf6e8', bracci: '#d8d0bc', cinta: '#5c4238',
    snella: true, tunica: true, becco: ['#e8dcbc', '#a89878', '#c23a3c', '#4a3630'], calotta: ['#8e2c34', '#5c1a26', '#c85450'], chiazze: '#a83038', sciarpa: ['#b8343c', '#fbf6e8'], borsello: ['#6e4630', '#452a20', '#a87850', '#d8dee8'], arma: 'bisturi', legno: '#8e2c34', ferro: '#b8c0d0', ferroLuce: '#ffffff', scia: '#f0b0a8',
  },
  macellaio: {
    k: 1.2, lato: 80, dx: 9, dy: 3, largo: 7, braccia: 6, pelle: '#d89a78', pelleOmbra: '#a06850', capelli: '#2c2226', capelliLuce: '#5a4648', pelata: true, veste: '#d8c8ac', vesteOmbra: '#9c8a74', vesteLuce: '#f4ead4', gambe: '#3c3440', stivali: '#2a2028', bracci: '#d89a78', cinta: '#4a1820',
    grembiulone: ['#8a2430', '#5c1622', '#b8404a', '#d85a50'], mustacchi: ['#2c2226', '#6a5254'], salsicce: ['#c85a48', '#f09a78'], arma: 'mannaia', legno: '#6e4630', ferro: '#a8b0c4', ferroLuce: '#ffffff', scia: '#f0a098',
  },
  cartomante: {
    k: 1, lato: 64, dx: 8, pelle: '#b87a58', pelleOmbra: '#7e4e3a', capelli: '#2a1c2c', capelliLuce: '#5c3c58', veste: '#3a2a5c', vesteOmbra: '#241a40', vesteLuce: '#6c50a0', bracci: '#b87a58', cinta: '#f0b83c',
    lunghi: true, snella: true, tunica: true, balza: ['#c08a2c', '#ffe08a'], sciallone: ['#2c44a0', '#1a2868', '#6c8ae8', '#f0b83c', '#ffe08a'], turbante: ['#2c44a0', '#1a2868', '#f0b83c', '#ff6a5c'], orecchino: '#ffd45a', ventaglio: ['#c23a4a', '#2c44a0', '#f0b83c', '#7a3a9c', '#c23a4a'], arma: 'ventaglio', legno: '#fbf0d4', ferro: '#2c44a0', ferroLuce: '#f0b83c', scia: '#ffe08a',
  },
  cesira: {
    k: 1.1, lato: 94, dx: 15, dy: 14, largo: 6, braccia: 6, pelle: '#e8b08a', pelleOmbra: '#b07858', capelli: '#8a4422', capelliLuce: '#c87038', veste: '#c8602c', vesteOmbra: '#8a3a1c', vesteLuce: '#f09050', gambe: '#5a3a30', stivali: '#3c2a28', bracci: '#e8b08a', cinta: '#f4e8d0',
    guance: '#f0583c', cuffione: ['#f4e8d0', '#b8a48c', '#ffffff'], grembiulone: ['#f0e2c8', '#b8a088', '#ffffff', '#ffffff'], forno: ['#8a5a4a', '#553430', '#b88468', '#2a1618', '#ff8a2c', '#ffe08a'], arma: 'palaForno', legno: '#b8804c', ferro: '#d8a468', ferroLuce: '#f8d8a0', pane: ['#e8a850', '#a05c24', '#fff0c0'], scia: '#ffc890',
  },
  linda: {
    k: 1, lato: 88, dx: 18, dy: 8, pelle: '#ecbc98', pelleOmbra: '#b48060', capelli: '#7a4a30', capelliLuce: '#b07848', veste: '#7ea4c0', vesteOmbra: '#4c708e', vesteLuce: '#c4e0ee', bracci: '#ecbc98', cinta: '#4c708e',
    tunica: true, lunghi: true, grembiule: ['#e4ecee', '#ffffff'], balza: ['#5c86a8', '#c4e0ee'], fazzoletto: ['#e8f0f4', '#94acbc', '#4c84b4'], panni: [['#f4f8fa', '#a8bccc'], ['#e8a0a0', '#b06870']], asse: ['#b8804c', '#7c5030', '#c8d4e0', '#7c8ca4'], arma: 'secchio', legno: '#a87444', ferro: '#7c8ca4', ferroLuce: '#e4ecf4', acqua: ['#4fb4dc', '#b4ecfa', '#ffffff'], scia: '#b4ecfa',
  },
  nilo: {
    k: 1, lato: 86, dx: 12, dy: 11, pelle: '#b88460', pelleOmbra: '#7c543e', capelli: '#5c5450', capelliLuce: '#8c827a', veste: '#2f6a5c', vesteOmbra: '#1c443c', vesteLuce: '#6cb098', gambe: '#2a3a3c', stivali: '#4a3a34', bracci: '#2f6a5c', cinta: '#c8a468',
    falde: ['#2f6a5c', '#1c443c', '#6cb098'], alamari: '#d8b878', suovest: ['#2f6a5c', '#1c443c', '#7cc4a8'], ispida: '#5c5450', pipa: ['#6e4028', '#ff9a3c'], cima: ['#d8b878', '#8c6a3c', '#f8e4b0'], arma: 'fiocina', legno: '#8a5c3c', ferro: '#a8b8c4', ferroLuce: '#ffffff', scia: '#9fe6dc',
  },
  zeno: {
    k: 1, lato: 82, dx: 12, dy: 10, pelle: '#e4b494', pelleOmbra: '#a87860', capelli: '#3a2a48', capelliLuce: '#7a5c98', veste: '#c0343c', vesteOmbra: '#6a2c88', vesteLuce: '#f0685c', gambe: '#4a2c64', stivali: '#241c2c', bracci: '#7a3c9c', cinta: '#ffc84a',
    snella: true, code: ['#6a2c88', '#42205c', '#ffc84a'], fuliggine: '#6e5450', baffetti: '#3a2a48', cilindro: null, cilindrone: ['#3c3048', '#241c2e', '#6c5880', '#c0343c', '#ff9a3c'], razzi: [['#e8483c', '#ffe08a'], ['#8a4cc8', '#ffffff'], ['#f0a83c', '#e8483c']], micce: ['#e8483c', '#ffe08a'],
    arma: 'girandola', legno: '#a87850', ferro: '#ffc84a', ferroLuce: '#ffffff', tinte: ['#ff5a4a', '#ffc84a', '#b070f0', '#ffffff'], scia: '#ffc84a',
  },
});

// Le loro armi. d: quanto avanti lungo l'arma, f: di lato; p: la posa intera
const ARMI = {
  chiave(t, P, s) {                            // una chiave da portone usata come mazza: l'anello in mano, i denti in fondo
    t.pezzo(NERO, q => {
      q.ellisse(...P(-5), 4.6, 4.6, s.ferro); q.ellisse(...P(-5), 2.2, 2.2, null);
      q.linea(...P(-1), ...P(21), s.ferro, 3); q.linea(...P(0, -1), ...P(21, -1), s.ferroLuce);
      for (const [d, l] of [[12, 6.5], [18.4, 8]]) { q.poligono([P(d, 1), P(d + 2.4, 1), P(d + 2.4, l), P(d, l)], s.ferro); q.linea(...P(d + 2.2, 2), ...P(d + 2.2, l), s.ferroLuce); }
      q.linea(...P(1, -2), ...P(1, 2), s.legno, 2); q.linea(...P(8, -2), ...P(8, 2), s.legno, 2);
    });
  },
  bisturi(t, P, s) {                           // troppo lungo per la chirurgia, giusto per il resto
    t.pezzo(NERO, q => {
      q.linea(...P(-5), ...P(6), s.ferro, 2); q.linea(...P(-3), ...P(-1), s.legno, 2); q.linea(...P(3), ...P(5), s.legno, 2); q.linea(...P(6, -1), ...P(6, 2), '#7c8498', 1);
      q.poligono([P(7, -1.4), P(17, -2), P(20, -1), P(16, 2.4), P(11, 3), P(7, 1.6)], s.ferro); q.linea(...P(8, 2), ...P(12, 3), s.ferroLuce); q.linea(...P(12, 3), ...P(19, -0.5), s.ferroLuce, 1); q.linea(...P(9, 0), ...P(15, 0), '#ffffff');
    });
  },
  ventaglio(t, P, s, p) {                          // non le tocca: stanno aperte a ventaglio davanti alla sua mano. acceso: partono
    const r = p.acceso ? 17 : p.raccolte ? 7 : 14, apre = p.raccolte ? 9 : 27, segni = s.ventaglio;
    if (!segni) return;
    [-2, -1, 0, 1, 2].forEach(i => {
      const g = i * apre * Math.PI / 180, su = Math.sin((p.onda || 0) * 1.6 + i * 1.3) * 0.8, [c0, c1] = [Math.cos(g), Math.sin(g)], z = (d, f) => P((r + su) * c0 + d * c0 - f * c1, (r + su) * c1 + d * c1 + f * c0);
      t.pezzo(NERO, q => {
        q.poligono([z(-3.6, -2), z(3.6, -2), z(3.6, 2), z(-3.6, 2)], s.legno); q.linea(...z(-3.6, -2), ...z(-3.6, 2), s.ferroLuce); q.linea(...z(3.6, -2), ...z(3.6, 2), s.ferroLuce);
        const [a, b] = z(0, 0); q.rett(a - 1, b - 1, 2, 2, segni[i + 2]);
      });
    });
    if (p.acceso) t.pezzo(NERO, q => { for (const [d, f] of [[23, -6], [26, 3], [21, 10], [19, -13]]) { const [a, b] = P(d, f); q.rett(a - 1, b, 3, 1, '#ffe08a'); q.rett(a, b - 1, 1, 3, '#ffe08a'); } });
  },
  palaForno(t, P, s, p) {                      // lunga come una lancia: il manico, la paletta larga e il pane che non cade mai
    t.pezzo(NERO, q => {
      q.linea(...P(-12), ...P(15), s.legno, 2); q.linea(...P(-11, -0.5), ...P(14, -0.5), '#d8a468'); q.linea(...P(-3), ...P(3), '#8a4c2c', 2);
      q.poligono([P(14, -1.5), P(17, -5), P(26, -5), P(28, -3), P(28, 3), P(26, 5), P(17, 5), P(14, 1.5)], s.ferro); q.linea(...P(17, -5), ...P(26, -5), s.ferroLuce); q.linea(...P(28, -3), ...P(28, 3), s.ferroLuce, p.acceso ? 2 : 1); q.linea(...P(18, 4), ...P(26, 4), '#a06c38');
    });
    if (p.acceso !== false) t.pezzo(NERO, q => { const [c, ombra, luce] = s.pane; q.ellisse(...P(21.5), 4.2, 3.4, ombra); q.ellisse(...P(22, -0.6), 3.4, 2.4, c); for (const d of [20, 23]) q.linea(...P(d, -2), ...P(d + 1, 1), luce); });
  },
  secchio(t, P, s, p) {                        // pende dal manico; versa: capovolto in avanti, con l'acqua che parte
    const v = p.versa, z = v ? (d, f) => P(17 - d, f) : P, [scuro, chiaro, spuma] = s.acqua;
    if (v && p.acceso) t.pezzo(NERO, q => {
      const l = p.acceso === 1 ? 0 : 1;
      q.poligono([P(11, -4), P(18, -8 - l), P(25, -7), P(23, -3), P(28, -1), P(23, 2), P(26, 7), P(19, 7), P(11, 4)], scuro); q.poligono([P(11, -2), P(19, -5), P(23, -4), P(20, 0), P(22, 4), P(17, 4), P(11, 2)], chiaro);
      for (const [d, f] of [[27, -7], [30, 2], [28, 7], [24, -11]]) q.rett(...P(d, f), 2, 2, chiaro); q.linea(...P(14, -3), ...P(20, -4), spuma); q.linea(...P(15, 1), ...P(20, 2), spuma);
    });
    t.pezzo(NERO, q => {
      if (!v) { q.linea(...z(0, -1), ...z(5, -5), s.ferro); q.linea(...z(0, 1), ...z(5, 5), s.ferro); }
      q.poligono([z(5, -6), z(5, 6), z(15, 4.4), z(15, -4.4)], s.legno); for (const f of [-3, 0, 3]) q.linea(...z(6, f), ...z(14, f * 0.8), '#7c5030');
      q.linea(...z(7, -5.5), ...z(7, 5.5), s.ferro, 1); q.linea(...z(13, -4.6), ...z(13, 4.6), s.ferro, 1); q.linea(...z(5, -6), ...z(5, 6), v ? '#3c2a20' : chiaro, 2); if (!v) q.linea(...z(4, -3), ...z(4, 2), spuma);
    });
  },
  fiocina(t, P, s, p) {                        // il ferro lungo con due barbe, e la cima legata dietro alla punta
    t.pezzo(NERO, q => { const [a, b] = P(15), [c, d] = P(-2), giu = p.acceso ? 1 : 6; q.linea(a, b, (a + c) / 2 + 2, (b + d) / 2 + giu, s.cima[0]); q.linea((a + c) / 2 + 2, (b + d) / 2 + giu, c, d, s.cima[0]); });
    t.pezzo(NERO, q => {
      q.linea(...P(-12), ...P(15), s.legno, 2); q.linea(...P(12, -2), ...P(12, 2), s.cima[0], 2); q.linea(...P(14, -2), ...P(14, 2), s.cima[2], 1);
      q.linea(...P(15), ...P(24), s.ferro, 2); q.poligono([P(23, -2.4), P(31, 0), P(23, 2.4)], s.ferro); for (const f of [-1, 1]) q.linea(...P(24, f * 1.6), ...P(18.5, f * 5), s.ferro, 2); q.linea(...P(18), ...P(30), s.ferroLuce); q.linea(...P(24, -2), ...P(19, -5), s.ferroLuce);
    });
  },
  girandola(t, P, s, p) {                      // una girandola su un bastone: da ferma scintilla, quando lancia è una ruota di fuoco
    const [a, b] = P(16), gira = (p.onda || 0) * 0.5 + (p.acceso ? 0.35 : 0), r = p.acceso ? 8 : 6;
    t.pezzo(NERO, q => { q.linea(...P(-9), ...P(15), s.legno, 2); });
    if (p.acceso) t.pezzo(NERO, q => { for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + 0.2 + gira, l = i % 2 ? 12 : 14; q.linea(a + Math.cos(g) * 7, b + Math.sin(g) * 7, a + Math.cos(g) * l, b + Math.sin(g) * l, s.tinte[i % 3], 2); q.rett(a + Math.cos(g) * l, b + Math.sin(g) * l, 2, 2, '#ffffff'); } });
    t.pezzo(NERO, q => {
      for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + gira, u = Math.cos(g), v = Math.sin(g); q.poligono([[a, b], [a + u * r, b + v * r], [a + (u * 0.75 - v * 0.75) * r, b + (v * 0.75 + u * 0.75) * r]], s.tinte[i]); }
      q.rett(a - 1, b - 1, 3, 3, '#ffffff');
    });
    if (!p.acceso && p.acceso !== false) t.pezzo(null, q => { for (const [u, v] of [[[7, -6], [-8, -3], [3, -9]], [[8, 2], [-5, -8], [6, -8]], [[-7, 5], [9, -3], [-2, -9]], [[6, 7], [-8, -5], [7, -7]]][p.onda || 0]) q.rett(a + u, b + v, 1, 1, '#ffe08a'); });
  },
};

function impugna(t, [x, y], gradi, s, p) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r);
  ARMI[s.arma](t, (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f], s, p);
}

// Ciò che portano addosso. Ognuno riceve dove sono spalle (sx, sy), vita (bx, by), mezza larghezza (m) e posa (p). Prima chi sta dietro al corpo, poi nella mano dietro, poi davanti, poi in testa
const ADDOSSO = {
  dietro: {
    sciallone(t, { sx, sy, m, p }, [c, ombra, luce, frangia, stella]) {   // la punta dello scialle, dietro alla schiena
      const v = p.busto * 0.6 + [0, 1, 1, 0][p.onda || 0];
      t.pezzo(NERO, q => { for (let i = 0; i < 7; i++) q.linea(sx - m - 10 - v + i * 2.4, sy + 11 + i * 1, sx - m - 11 - v + i * 2.4, sy + 14 + i * 1, frangia); });
      t.pezzo(NERO, q => {
        q.poligono([[sx + 1, sy - 3], [sx - m - 1, sy - 3], [sx - m - 7 - v / 2, sy + 4], [sx - m - 11 - v, sy + 12], [sx + 1, sy + 18]], c); q.poligono([[sx - m - 7 - v / 2, sy + 4], [sx - m - 11 - v, sy + 12], [sx - m - 5 - v, sy + 14], [sx - m - 4, sy + 5]], ombra);
        q.linea(sx - m - 11 - v, sy + 12, sx + 1, sy + 18, frangia); for (const [a, h] of [[-6, 7], [-4, 11], [-8, 11]]) q.punto(sx - m + a + 2 - v / 2, sy + h, stella);
      });
    },
    forno(t, { sx, sy, m, p }, [c, ombra, luce, buio, brace, viva]) {     // il forno se lo porta sulla schiena, acceso, con il suo comignolo
      const a = sx - m - 9, b = sy + 5, f = p.onda || 0;
      if (!p.chiusi) t.pezzo(null, q => { for (const [u, v, l] of [[[0, 0, 3], [-2, -5, 2]], [[-1, -2, 3], [-3, -7, 2]], [[-2, -4, 3], [0, 0, 2]], [[-1, -1, 2], [-3, -6, 3]]][f]) q.rett(a - 4 + u, b - 21 + v, l, l, '#8c8496'); });
      t.pezzo(NERO, q => { q.rett(a - 4, b - 17, 4, 9, ombra); q.rett(a - 4, b - 17, 1, 9, c); q.rett(a - 5, b - 18, 6, 2, luce); });
      t.pezzo(NERO, q => {
        q.ellisse(a, b - 2, 9, 9, c); q.rett(a - 9, b - 2, 18, 11, c); q.rett(a + 3, b - 3, 6, 12, ombra); q.linea(a - 6, b - 8, a + 1, b - 10, luce);
        for (const [u, v] of [[-8, 1], [-8, 5], [-3, -8]]) q.rett(a + u, b + v, 2, 1, ombra); q.rett(a - 10, b + 8, 20, 2, luce);
        q.ellisse(a - 3, b + 2, 4.4, 4.4, buio); q.rett(a - 7, b + 2, 9, 5, buio); const h = f % 2;
        q.poligono([[a - 7, b + 7], [a - 6, b + 3 - h], [a - 4, b + 5], [a - 3, b + 1 + h], [a - 1, b + 5], [a + 1, b + 3 - h], [a + 1, b + 7]], brace); q.rett(a - 5, b + 5, 4, 2, viva);
      });
    },
    panni(t, { sx, sy, m, p }, tele) {         // il bucato ancora bagnato, che il vento le tira indietro
      const f = p.onda || 0;
      tele.forEach(([c, ombra], n) => {
        const da = sx - m + 1, l = n ? 19 : 23, y0 = sy - 7 + n * 9, onda = i => Math.sin(i * 0.55 + f * 1.55 + n * 2) * (0.4 + i / 8);
        t.pezzo(NERO, q => {
          for (let i = 0; i < l; i++) { const Y = y0 + onda(i) - i * (0.25 - n * 0.2); q.rett(da - i, Y, 1, 9, Math.sin(i * 0.55 + f * 1.55 + n * 2) > 0.45 ? ombra : c); q.rett(da - i, Y + 7, 1, 1, n ? '#f8d0c8' : '#7cacd0'); }
        });
      });
      t.pezzo(null, q => { for (const [i, h] of [[6, 10], [13, 14], [10, 19]]) if (sy + h + 6 < TERRA) q.rett(sx - m - i, sy + h + 5 + (f + i) % 3, 1, 2, '#8fd4f0'); });
    },
    code(t, { sx, bx, by, m, p }, [c, ombra, orlo]) {    // le due code della giacca
      const v = [0, 1, 1, 0][p.onda || 0] + p.busto * 0.5;
      t.pezzo(NERO, q => { q.poligono([[bx - m - 1, by - 2], [bx + 1, by], [bx - 2, by + 8], [bx - 7 - v, by + 9]], ombra); q.poligono([[bx - m - 2, by - 3], [bx - 1, by - 1], [bx - 6 - v, by + 7], [bx - 11 - v, by + 6]], c); q.linea(bx - 6 - v, by + 7, bx - 11 - v, by + 6, orlo); });
    },
    razzi(t, { sx, sy, m, p }, tre) {          // tre razzi infilati nella tracolla: i coni colorati spuntano dietro alla spalla
      if (p.lanciati) tre = tre.slice(1);
      tre.forEach(([c, punta], i) => {
        const g = (160 - i * 24) * Math.PI / 180, u = Math.cos(g), v = -Math.sin(g), x = sx - 5 + i, y = sy + 4 - i, P = (d, f = 0) => [x + u * d - v * f, y + v * d + u * f];
        t.pezzo(NERO, q => { q.linea(...P(-7), ...P(8), '#c89a68', 1); q.poligono([P(7, -2), P(16, -2), P(16, 2), P(7, 2)], c); q.linea(...P(10, -2), ...P(10, 2), punta, 1); q.poligono([P(16, -3), P(21, 0), P(16, 3)], punta); });
      });
    },
  },
  // Ciò che cadendo si perde: resta per terra lì accanto, dritto
  terra: {
    forno(t, colori, s) { ADDOSSO.dietro.forno(t, { sx: 11, sy: 30, m: 5, p: { chiusi: true } }, colori); },
    panni(t, [[a, b], [c, d]]) { t.pezzo(NERO, q => { q.poligono([[-13, 45], [-10, 40], [-4, 41], [1, 39], [6, 42], [9, 45]], a); q.linea(-9, 43, 3, 42, b); q.poligono([[2, 45], [5, 41], [11, 42], [15, 45]], c); q.linea(5, 43, 11, 44, d); }); },
    asse(t, [legno, ombra, latta, solco]) { t.pezzo(NERO, q => { q.rett(-14, 43, 18, 3, legno); q.rett(-14, 45, 18, 1, ombra); }); },
    suovest(t, colori) { ADDOSSO.testa.suovest(t, 4, 41, colori); },
    razzi(t, tre) { t.pezzo(NERO, q => tre.forEach(([c, punta], i) => { q.rett(-6 + i * 9, 43 - i % 2 * 3, 7, 3, c); q.poligono([[1 + i * 9, 42 - i % 2 * 3], [5 + i * 9, 44 - i % 2 * 3], [1 + i * 9, 46 - i % 2 * 3]], punta); })); },
    ventaglio(t, segni, s) { [[-9, 44], [-3, 42], [6, 45], [30, 43], [37, 45]].forEach(([a, b], i) => t.pezzo(NERO, q => { q.poligono([[a, b - 2], [a + 6, b - 3 + i % 2], [a + 7, b], [a + 1, b + 1]], s.legno); q.rett(a + 3, b - 2, 2, 2, segni[i]); })); },
  },
  mano: {
    ceppo(t, { p }, [c, ombra]) {             // avvolta al braccio, e l'ultimo ceppo che pende aperto
      const [a, b] = p.dietro; if (p.cade) return;
      t.pezzo(NERO, q => { for (const h of [-6, -3]) { q.rett(a - 2, b + h, 6, 2, c); q.rett(a, b + h + 1, 2, 1, ombra); } });
      t.pezzo(NERO, q => { for (let i = 0; i < 3; i++) { const x = a - 1 - i * 0.4, y = b + 2 + i * 3; if (i % 2) q.rett(x, y, 2, 3, c); else { q.rett(x - 1, y, 4, 3, c); q.rett(x, y + 1, 2, 1, NERO); } } });
      t.pezzo(NERO, q => { const x = a - 1.6, y = Math.min(b + 13, TERRA - 3); q.ellisse(x, y, 3.6, 3.2, c); q.ellisse(x + 0.4, y + 0.6, 1.8, 1.6, null); q.rett(x - 3, y - 3, 6, 1, '#eef2fa'); });
    },
    asse(t, { p }, [legno, ombra, latta, solco]) {       // l'asse da lavare, tenuta come uno scudo
      const [a, b] = p.dietro;
      t.pezzo(NERO, q => { q.rett(a - 6, b - 10, 10, 18, legno); q.rett(a - 6, b - 10, 2, 20, ombra); q.rett(a + 2, b - 10, 2, 20, legno); q.rett(a - 4, b - 6, 6, 12, latta); for (let h = -5; h < 6; h += 2) q.rett(a - 4, b + h, 6, 1, solco); q.rett(a - 6, b - 10, 10, 1, '#e0b078'); });
      t.pezzo(NERO, q => q.rett(a + 1, b - 1, 3, 3, '#ecbc98'));
    },
  },
  davanti: {
    falde(t, { bx, by, m, p }, [c, ombra, luce]) {
      const [d, a] = p.piedi;
      t.pezzo(NERO, q => { q.poligono([[bx - m, by + 1], [bx + m, by + 1], [a + 2, by + 8], [bx + 2, by + 7], [d - 5, by + 9]], c); q.linea(bx - m + 1, by + 2, d - 3, by + 7, ombra, 3); q.linea(bx + 1, by + 3, bx + 2, by + 7, ombra); q.linea(d - 5, by + 8, bx + 1, by + 7, luce); });
    },
    grembiulone(t, { sx, sy, bx, by, m, p }, [c, ombra, luce, macchia]) {
      const [d, a] = p.piedi;
      t.pezzo(NERO, q => {
        q.poligono([[sx - 2, sy + 1], [sx + m - 1, sy + 1], [bx + m, by], [bx + m + 1, by + 7], [a - 1, by + 8], [d + 1, by + 8], [bx - 4, by + 6], [bx - 4, by]], c); q.linea(bx - 3, by, bx - 2, by + 7, ombra, 2); q.linea(sx - 1, sy + 1, sx + m - 2, sy + 1, luce); q.linea(sx - 2, sy, sx - 3, sy - 2, c, 2);
        q.rett(bx - 4, by - 1, m + 4, 1, ombra); for (const [u, v, l] of [[1, 4, 2], [3, 9, 3], [0, 14, 2], [4, 15, 1]]) q.rett(sx + u, sy + v, l, l > 2 ? 2 : l, macchia); q.rett(bx + 1, by + 7, m - 1, 1, luce);
      });
    },
    chiazze(t, { sx, sy, bx, by, p }, c) { t.pezzo(null, q => { for (const [u, v, l, h] of [[2, 4, 2, 3], [1, 6, 2, 2], [3, 11, 1, 1]]) q.rett(sx + u, sy + v, l, h, c); for (const [u, v, l, h] of [[2, 5, 3, 2], [0, 7, 2, 2], [4, 8, 1, 1]]) q.rett(bx + u, by + v, l, h, c); }); },
    sciarpa(t, { sx, sy, m, p }, [c, d]) {     // a strisce come l'insegna di un barbiere
      const v = [0, 1, 1, 0][p.onda || 0];
      t.pezzo(NERO, q => { for (let i = 0; i < 9; i++) q.rett(sx - m - 1 - i, sy + 1 + i * 0.7 - (i > 4 ? v : 0), 1, 3, (i >> 1) % 2 ? d : c); });
      t.pezzo(NERO, q => { for (let i = -m - 1; i <= m; i++) q.rett(sx + i, sy - 3 + (i > 0 ? 1 : 0), 1, 3, (i + 20 >> 1) % 2 ? d : c); });
    },
    borsello(t, { bx, by, sx, sy, m }, [c, ombra, luce, ferri]) {
      t.pezzo(NERO, q => q.linea(sx + m - 1, sy, bx - m - 1, by, ombra, 1));
      t.pezzo(NERO, q => { const a = bx - m - 6, b = by - 1; q.linea(a + 1, b - 4, a + 2, b, ferri); q.linea(a + 4, b - 5, a + 4, b, ferri); q.rett(a + 3, b - 5, 3, 1, ferri); q.linea(a + 7, b - 3, a + 6, b, ferri); q.rett(a, b, 9, 8, c); q.rett(a, b, 9, 3, ombra); q.rett(a, b, 9, 1, luce); q.rett(a + 4, b + 2, 1, 2, '#e8c060'); });
    },
    salsicce(t, { bx, by, m }, [c, luce]) {    // appese alla cinta, una dietro l'altra
      t.pezzo(NERO, q => { for (const [u, v] of [[-m - 2, 1], [-m - 3, 5], [-m - 1, 9]]) { const y = Math.min(by + v, TERRA - 1); q.ellisse(bx + u, y, 2.2, 1.8, c); q.rett(bx + u - 1, y - 1, 2, 1, luce); } });
    },
    mazzo(t, { bx, by, m }, [c, ombra, luce]) {          // un cerchio di ferro grande come un piatto, con dentro le chiavi di tutti
      const a = bx - 1, b = by + 1;
      t.pezzo(NERO, q => { for (const [u, l, k] of [[-5, 5, 0], [-1, 6, 1], [3, 5, 0]]) { q.rett(a + u, b + 3, 2, l, k ? c : '#a8aec0'); q.rett(a + u + 2, b + l, 2, 1, k ? c : '#a8aec0'); q.rett(a + u + 2, b + l + 2, 2, 1, k ? c : '#a8aec0'); q.rett(a + u, b + 3, 1, l, k ? luce : '#eef2fa'); } });
      t.pezzo(NERO, q => { q.ellisse(a, b, 5, 4.4, c); q.ellisse(a, b, 3.2, 2.6, null); q.rett(a - 3, b - 4, 5, 1, luce); q.rett(a - 2, b + 3, 5, 1, ombra); });
    },
    sciallone(t, { sx, sy, m }, [c, ombra, luce, frangia, stella]) {
      t.pezzo(NERO, q => { for (let i = -m - 1; i <= m + 1; i += 2) q.rett(sx + i, sy + 5 - Math.abs(i - 1) / 3, 1, 4 - Math.abs(i - 1) / 3, frangia); });
      t.pezzo(NERO, q => { q.poligono([[sx - m - 3, sy + 1], [sx - m, sy - 4], [sx + m, sy - 4], [sx + m + 2, sy], [sx + m, sy + 4], [sx + 1, sy + 7], [sx - m - 2, sy + 5]], c); q.poligono([[sx - m - 3, sy + 1], [sx - m, sy - 4], [sx - 2, sy - 4], [sx - 3, sy + 6], [sx - m - 2, sy + 5]], ombra); q.linea(sx + m - 1, sy - 3, sx + 1, sy + 5, luce);
        for (const [u, v] of [[-3, 1], [3, 1], [0, 3]]) q.punto(sx + u, sy + v, stella); q.ellisse(sx + m - 2, sy - 1, 1.4, 1.4, frangia); });
    },
    cima(t, { sx, sy, p }, [c, ombra, luce]) {           // la corda arrotolata, a tracolla
      t.pezzo(NERO, q => {
        for (const [rx, ry, k] of [[6.5, 8.5, c], [5, 6.8, ombra]]) for (let g = 0; g < 360; g += 7) q.rett(sx - 2.5 + Math.cos(g * Math.PI / 180) * rx, sy + 5 + Math.sin(g * Math.PI / 180) * ry, 2, 2, k);
        for (let g = 10; g < 360; g += 24) q.linea(sx - 2 + Math.cos(g * Math.PI / 180) * 6.4, sy + 5.5 + Math.sin(g * Math.PI / 180) * 8.4, sx - 2 + Math.cos((g + 10) * Math.PI / 180) * 5, sy + 5.5 + Math.sin((g + 10) * Math.PI / 180) * 7, luce);
      });
    },
    micce(t, { sx, sy, bx, by, m }, [c, punta]) {        // la tracolla dei petardi
      t.pezzo(NERO, q => q.linea(sx - m + 1, sy, bx + m - 1, by - 3, '#3c2a30', 3));
      t.pezzo(null, q => { for (const k of [0.12, 0.42, 0.72]) { const x = sx - m + 1 + (bx + 2 * m - 2 - sx) * k, y = sy + (by - 3 - sy) * k; q.rett(x, y - 1, 2, 4, c); q.rett(x, y - 2, 1, 1, punta); } });
    },
  },
  testa: {
    elmetto(t, x, y, [c, ombra, luce, ruggine], chiusi, s) {   // calato fino agli occhi, con la cotta che scende sul collo
      t.pezzo(NERO, q => { q.poligono([[x - 8, y - 2], [x - 2, y - 2], [x - 2, y + 5], [x + 1, y + 8], [x - 1, y + 10], [x - 9, y + 9]], ombra); for (let h = 0; h < 10; h += 2) for (let i = 0; i < 6; i += 2) q.punto(x - 8 + i + h / 2 % 2, y - 1 + h, c); });
      t.pezzo(NERO, q => {
        q.poligono([[x - 8, y - 1], [x - 7, y - 6], [x - 3, y - 9], [x + 3, y - 9], [x + 7, y - 6], [x + 8, y - 1]], c); q.poligono([[x - 8, y - 1], [x - 7, y - 6], [x - 3, y - 9], [x - 3, y - 1]], ombra); q.linea(x, y - 8, x + 4, y - 7, luce);
        q.rett(x - 9, y - 2, 19, 2, luce); q.rett(x - 9, y - 1, 19, 1, c); for (const d of [-6, -1, 4]) q.punto(x + d, y - 2, NERO); q.rett(x + 1, y - 6, 3, 2, ruggine); q.rett(x - 4, y - 4, 2, 2, ruggine); q.rett(x + 6, y, 2, 3, c);
      });
      t.pezzo(null, q => { q.rett(x - 1, y, 7, 1, '#3c2a28'); q.rett(x - 1, y + 4, 7, 2, s.pelleOmbra); });
    },
    becco(t, x, y, [c, ombra, lente, cinghia], chiusi) {
      t.pezzo(NERO, q => { q.poligono([[x - 3, y - 3], [x + 6, y - 3], [x + 9, y], [x + 15, y + 6], [x + 14, y + 8], [x + 8, y + 6], [x + 3, y + 7], [x - 2, y + 6]], c); q.poligono([[x - 2, y + 4], [x + 8, y + 4], [x + 15, y + 7], [x + 14, y + 8], [x + 8, y + 6], [x + 3, y + 7], [x - 2, y + 6]], ombra); q.linea(x + 9, y + 1, x + 13, y + 5, '#fffaf0'); q.punto(x + 9, y + 3, cinghia); });
      t.pezzo(null, q => { q.rett(x - 7, y, 5, 1, cinghia); q.ellisse(x + 3, y, 2.6, 2.6, cinghia); q.rett(x + 2, y - 1, 3, 3, chiusi ? ombra : lente); if (!chiusi) q.punto(x + 2, y - 1, '#ffffff'); });
    },
    calotta(t, x, y, [c, ombra, luce]) { t.pezzo(NERO, q => { q.poligono([[x - 7, y - 3], [x - 6, y - 7], [x - 2, y - 9], [x + 3, y - 9], [x + 6, y - 6], [x + 6, y - 4]], c); q.linea(x - 6, y - 4, x - 5, y - 7, ombra, 2); q.linea(x - 1, y - 8, x + 3, y - 8, luce); q.rett(x - 7, y - 4, 13, 1, ombra); }); },
    pelata(t, x, y, _, chiusi, s) {            // tutti i capelli gli sono scesi sotto al naso
      t.pezzo(NERO, q => { q.ellisse(x, y, 6.6, 7, s.pelle); q.rett(x - 6, y - 1, 2, 6, s.capelli); q.rett(x - 6, y - 1, 1, 3, s.capelliLuce); q.rett(x - 4, y - 3, 1, 8, s.pelleOmbra); q.rett(x, y - 6, 4, 1, '#ffe4cc'); q.rett(x, y - 2, 6, 1, s.capelli); if (chiusi) q.rett(x + 1, y + 1, 5, 1, NERO); else for (const d of [1, 4]) q.rett(x + d, y, 1, 3, NERO); });
    },
    mustacchi(t, x, y, [c, luce]) { t.pezzo(NERO, q => { q.poligono([[x - 3, y + 6], [x, y + 3], [x + 3, y + 3], [x + 7, y + 4], [x + 9, y + 2], [x + 10, y + 4], [x + 7, y + 7], [x + 3, y + 6], [x, y + 7], [x - 3, y + 8]], c); q.linea(x, y + 4, x + 6, y + 5, luce); q.rett(x + 3, y + 5, 1, 2, NERO); }); },
    turbante(t, x, y, [c, ombra, oro, gemma]) {
      t.pezzo(NERO, q => { q.poligono([[x - 5, y - 4], [x - 9, y - 1], [x - 13, y + 4], [x - 10, y + 5], [x - 6, y + 1]], ombra); q.linea(x - 13, y + 4, x - 10, y + 5, oro); });
      t.pezzo(NERO, q => { q.ellisse(x - 0.5, y - 7, 8, 5.4, c); q.poligono([[x - 8, y - 6], [x - 4, y - 11], [x - 3, y - 3], [x - 7, y - 3]], ombra); q.linea(x - 7, y - 4, x + 2, y - 11, oro); q.linea(x - 2, y - 3, x + 6, y - 9, oro); q.rett(x - 7, y - 3, 13, 1, oro); });
      t.pezzo(NERO, q => { q.rett(x + 3, y - 7, 3, 4, gemma); q.punto(x + 3, y - 7, '#ffffff'); q.linea(x + 4, y - 9, x + 6, y - 13, oro); q.linea(x + 4, y - 9, x + 3, y - 13, oro); });
    },
    orecchino(t, x, y, c) { t.pezzo(NERO, q => { q.rett(x - 3, y + 4, 2, 3, c); }); },
    cuffione(t, x, y, [c, ombra, luce]) { t.pezzo(NERO, q => { q.ellisse(x - 4, y - 9, 5, 4.6, c); q.ellisse(x + 2, y - 10, 5.4, 5, c); q.ellisse(x - 5, y - 8, 3.4, 3.4, ombra); q.linea(x, y - 13, x + 4, y - 13, luce); q.linea(x - 1, y - 9, x - 1, y - 6, ombra); q.linea(x + 3, y - 9, x + 3, y - 6, ombra); q.rett(x - 7, y - 6, 14, 3, luce); q.rett(x - 7, y - 4, 14, 1, ombra); }); },
    guance(t, x, y, c) { t.pezzo(null, q => { q.rett(x - 1, y + 3, 2, 2, c); q.rett(x + 4, y + 3, 2, 2, c); }); },
    fazzoletto(t, x, y, [c, ombra, punti]) {
      t.pezzo(NERO, q => { q.poligono([[x - 6, y - 1], [x - 12, y - 3], [x - 13, y], [x - 8, y + 1], [x - 12, y + 5], [x - 9, y + 6], [x - 5, y + 2]], ombra); });
      t.pezzo(NERO, q => { q.poligono([[x - 7, y + 2], [x - 8, y - 4], [x - 4, y - 9], [x + 3, y - 9], [x + 7, y - 4], [x + 2, y - 5], [x - 3, y - 3], [x - 5, y + 3]], c); q.poligono([[x - 7, y + 2], [x - 8, y - 4], [x - 5, y - 8], [x - 5, y + 2]], ombra); for (const [u, v] of [[-3, -6], [0, -8], [3, -7], [-6, -2], [-3, -4], [1, -6]]) q.punto(x + u, y + v, punti); });
      t.pezzo(NERO, q => q.rett(x - 9, y - 1, 3, 3, c));
    },
    suovest(t, x, y, [c, ombra, luce]) {       // la tesa scende lunga sulla nuca, e davanti è rialzata
      t.pezzo(NERO, q => {
        q.poligono([[x - 6, y - 4], [x - 5, y - 10], [x - 1, y - 12], [x + 4, y - 10], [x + 6, y - 4]], c); q.poligono([[x - 6, y - 4], [x - 5, y - 10], [x - 2, y - 11], [x - 3, y - 4]], ombra); q.linea(x, y - 11, x + 4, y - 9, luce);
        q.poligono([[x + 11, y - 6], [x + 7, y - 3], [x - 4, y - 3], [x - 8, y + 2], [x - 13, y + 6], [x - 14, y + 3], [x - 8, y - 4], [x - 5, y - 6], [x + 6, y - 6]], c); q.linea(x - 13, y + 3, x - 7, y - 4, luce); q.linea(x - 5, y - 6, x + 10, y - 6, luce); q.linea(x - 12, y + 5, x - 6, y, ombra, 2);
      });
    },
    ispida(t, x, y, c) { t.pezzo(null, q => { q.rett(x - 3, y + 4, 8, 2, c); for (const [u, v] of [[-3, 3], [0, 3], [5, 3], [-4, 2]]) q.punto(x + u, y + v, c); }); },
    pipa(t, x, y, [c, brace]) { t.pezzo(NERO, q => { q.linea(x + 5, y + 4, x + 9, y + 5, c); q.rett(x + 9, y + 2, 3, 4, c); q.rett(x + 9, y + 2, 3, 1, brace); }); },
    baffetti(t, x, y, c) { t.pezzo(null, q => { q.linea(x + 1, y + 4, x + 6, y + 3, c); q.punto(x + 7, y + 2, c); q.punto(x, y + 3, c); q.rett(x + 3, y + 6, 2, 2, c); }); },
    cilindrone(t, x, y, [c, ombra, luce, nastro, brace], chiusi, s, onda = 0) {   // il coperchio è saltato: i bordi sono neri, e dentro cova ancora
      if (!chiusi) t.pezzo(null, q => { for (const [u, v, l] of [[[-3, -19, 2], [0, -23, 2]], [[-2, -20, 2], [1, -24, 1]], [[-1, -19, 2], [-3, -23, 2]], [[-3, -21, 2], [0, -18, 1]]][onda]) q.rett(x + u, y + v, l, l, '#8c8496'); });
      t.pezzo(NERO, q => {
        q.poligono([[x - 6, y - 5], [x - 8, y - 15], [x - 5, y - 13], [x - 3, y - 17], [x, y - 14], [x + 3, y - 17], [x + 5, y - 13], [x + 7, y - 15], [x + 5, y - 5]], c); q.poligono([[x - 6, y - 5], [x - 8, y - 15], [x - 5, y - 13], [x - 3, y - 5]], ombra); q.linea(x + 3, y - 12, x + 3, y - 10, luce, 2);
        q.rett(x - 6, y - 9, 11, 3, nastro); q.rett(x - 10, y - 6, 20, 2, c); q.linea(x - 9, y - 6, x + 8, y - 6, luce); for (const [u, v] of [[-7, -14], [-3, -15], [3, -15], [6, -14], [0, -13]]) q.rett(x + u, y + v, 1, 2, brace); q.rett(x + 6, y - 8, 1, 1, brace);
      });
      t.pezzo(NERO, q => { q.rett(x - 9, y - 3, 3, 3, s.capelli); q.rett(x - 10, y, 3, 2, s.capelli); });
    },
  },
};

// Come si muovono. onda: il fotogramma, per ciò che il vento o il fuoco muovono da soli
const alVento = (nome, posa) => [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], onda: i, ...posa(g) }));
// Un'asta lunga, tenuta a due mani: si tira indietro e affonda dritta
const conPertica = nome => ({
  fermo: alVento(nome, g => ({ mano: [35, 32 + g], dietro: [16, 32 + g], arma: 78 - g })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [27, 29], dietro: [18, 31], piedi: [16, 27], arma: 38 }),
    figura(nome, { x: -3, giu: 2, busto: -4, mano: [20, 29], dietro: [12, 31], piedi: [13, 28], arma: 9, onda: 1 }),
    figura(nome, { x: 1, giu: 2, busto: 2, mano: [29, 28], dietro: [17, 31], piedi: [14, 31], arma: 5, onda: 2 }),
    figura(nome, { x: 4, giu: 3, busto: 5, testa: [1, 1], mano: [38, 28], dietro: [24, 31], piedi: [13, 34], arma: 0, onda: 3, acceso: true, affondo: true }),
    figura(nome, { x: 4, giu: 3, busto: 5, testa: [1, 1], mano: [37, 29], dietro: [23, 31], piedi: [13, 34], arma: -3, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 31], piedi: [16, 28], arma: 40, onda: 1 })],
});
// Il secchio dondola, va indietro pieno e torna avanti rovesciato
const conSecchio = nome => ({
  fermo: alVento(nome, g => ({ mano: [35, 27 + g], dietro: [13, 32 + g], arma: -90 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [27, 32], dietro: [14, 31], arma: -104, onda: 1 }),
    figura(nome, { x: -3, giu: 2, busto: -3, mano: [17, 31], dietro: [12, 31], piedi: [14, 27], arma: -142, onda: 2 }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [29, 30], dietro: [13, 30], piedi: [15, 30], arma: -28, onda: 3, scia: [-70, 20, 22] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [33, 27], dietro: [12, 29], piedi: [14, 32], arma: 10, versa: true, acceso: 1 }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [33, 26], dietro: [12, 30], piedi: [14, 32], arma: 14, versa: true, acceso: 2, onda: 1 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 28], dietro: [13, 31], piedi: [16, 28], arma: -64, onda: 2 })],
});
// Raccoglie le carte al petto, le alza e le lancia tutte insieme
const conCarte = nome => ({
  fermo: alVento(nome, g => ({ mano: [31, 31 + g], dietro: [15, 32 + g], arma: 20 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [28, 27], dietro: [27, 29], arma: 80, raccolte: true }),
    figura(nome, { x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [20, 20], dietro: [28, 26], piedi: [15, 27], arma: 105, raccolte: true, onda: 1 }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [31, 21], dietro: [13, 28], piedi: [15, 29], arma: 50, onda: 2, scia: [40, 130, 23] }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [35, 26], dietro: [11, 28], piedi: [14, 31], arma: 4, acceso: true, onda: 3 }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [35, 27], dietro: [11, 29], piedi: [14, 31], arma: -2, acceso: true }),
    figura(nome, { mano: [33, 29], dietro: [14, 31], arma: 34, onda: 1 })],
});
const conGirandola = nome => ({
  fermo: alVento(nome, g => ({ mano: [32, 30 + g], dietro: [14, 32 + g], arma: 64 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [27, 28], dietro: [14, 30], arma: 88, onda: 1 }),
    figura(nome, { x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [21, 24], dietro: [27, 28], piedi: [15, 27], arma: 112, onda: 2 }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [30, 23], dietro: [13, 28], piedi: [15, 29], arma: 62, onda: 3, scia: [50, 130, 23] }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [34, 28], dietro: [11, 27], piedi: [14, 31], arma: 6, acceso: true }),
    figura(nome, { x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [34, 29], dietro: [11, 28], piedi: [14, 31], arma: 2, acceso: true, onda: 1 }),
    figura(nome, { mano: [33, 30], dietro: [14, 31], arma: 40, onda: 2 })],
});
// Un'arma pesante: scende come il martelletto, ma da ferma si tiene bassa
const conPesante = (mano, arma) => nome => ({ ...conMartelletto(nome), fermo: inGuardia(mano, arma)(nome).fermo });
const conBisturi = nome => ({ ...conSpada(nome), fermo: alVento(nome, g => ({ mano: [32, 30 + g], dietro: [15, 32 + g], arma: 46 + g * 4 })) });

// Il becchino del borgo, tornato come ombra: gli stessi colori di disegna-borgo.js. curvo: la schiena piegata; gobba: la giacca che ci sta sopra; coda: le due falde della giacca, strappate; registro: il libro dei morti, legato alla cinta
STILI.becchino = {
  k: 1.75, lato: 112, dx: 10, dy: 18, largo: 6, braccia: 5, curvo: true, gobba: true, pelle: '#d8c4b4', pelleOmbra: '#9c8478', capelli: '#8a8d9e', capelliLuce: '#b3b8c8', veste: '#4a4660', vesteOmbra: '#312e44', vesteLuce: '#6e6a8a', gambe: '#2c2a3a', stivali: '#4a3428', bracci: '#4a4660', cinta: '#a4774a',
  coda: ['#4a4660', '#312e44'], sporco: ['#6e5140', '#8f6d50'], falda: ['#38344a', '#232032', '#b8553a', '#a4774a'], baffoni: '#b3b8c8', registro: ['#8a3a30', '#5c2420', '#f4e8d0', '#d8a848'], segnalibro: '#d8432c',
  arma: 'vanga', legno: '#a4774a', ferro: '#8f97ab', ferroOmbra: '#5a6276', ferroLuce: '#d8deec', terra: ['#6e5140', '#4a3428', '#a07c5c'], scia: '#c4a07c',
};

// I ruoli che mancavano: chi fa da muro, chi cura, chi esplode, chi copre gli altri. scudone: lo scudo tenuto davanti; fascio, bisaccia, imbuto, nodo e hennin sono spiegati sopra a figura
Object.assign(STILI, {
  portabara: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#cdc8ae', pelleOmbra: '#8a8570', veste: '#565069', vesteOmbra: '#363247', vesteLuce: '#827a9a', gambe: '#3a3444', stivali: '#5a4a40', bracci: '#a8a48c', cinta: '#a88a58', occhi: '#8cf07a',
    teschio: true, cappuccio: true, tracolla: ['#a88a58', '#d0b480'], arma: 'scudone', scudone: { bara: ['#4a2f24', '#7e5538', '#5c3b28', '#a87a50', '#d6a94c'] },
  },
  oliatrice: {
    pelle: '#e0c48c', pelleOmbra: '#94743c', veste: '#cfc3a4', vesteOmbra: '#8a7c62', vesteLuce: '#f4ecd4', bracci: '#a89c88', cinta: '#d19a48', occhi: '#ffd45a', brace: '#ffb347', snella: true, braccia: 3, tunica: true, balza: ['#8a7c62', '#d19a48'],
    faccia: 'macchina', imbuto: ['#a4a9bd', '#676c84', '#dfe5ee'], dorso: ['#7a5636', '#f0a030', '#ffe08a'], arma: 'oliatore', legno: '#7a4a28', ferro: '#c8783c', ferroLuce: '#ffc88a', globo: '#ffb02c', globoLuce: '#fff0b0',
  },
  medica: {
    pelle: '#d8a078', pelleOmbra: '#9c6a4a', capelli: '#4a2c28', capelliLuce: '#7a4c3c', veste: '#e4dac0', vesteOmbra: '#a4977c', vesteLuce: '#ffffff', bracci: '#f4eedc', cinta: '#8a5a34', snella: true, tunica: true, lunghi: true, balza: ['#6fae7c', '#b8ecc0'],
    fascia: '#ffffff', nodo: ['#ffffff', '#b8b0a4'], tracolla: ['#8a5a34', '#b8824c'], bisaccia: ['#8a5a34', '#5c3a24', '#f4eedc', '#3f9a5c'], arma: 'bende', bende: ['#ffffff', '#9c9484'], globo: '#8cf0a4', globoLuce: '#ffffff',
  },
  mangiafuoco: {
    largo: 6, pelle: '#c08058', pelleOmbra: '#84503a', capelli: '#2a1e28', capelliLuce: '#54404e', veste: '#b87850', vesteOmbra: '#7c4a34', vesteLuce: '#e0a478', gambe: '#a8323a', stivali: '#a8323a', bracci: '#c08058', cinta: '#e8bd62',
    torso: ['#7c4a34', '#e0a478'], fascia: '#d8463c', nodo: ['#d8463c', '#8e2c34'], barba: '#2a1e28', barbaLuce: '#54404e', fiasca: '#7a4c3c', arma: 'torcia', inclina: 78, legno: '#6b4a34', ferro: '#7d8198', ferroLuce: '#c3c7d6',
  },
  scudiera: {
    pelle: '#e0aa80', pelleOmbra: '#a87450', capelli: '#b4562c', capelliLuce: '#e08a50', veste: '#8a5f42', vesteOmbra: '#5a3c2c', vesteLuce: '#b88a62', gambe: '#5a4a44', stivali: '#6a4630', bracci: '#8f939f', cinta: '#e0b050', gonna: '#a83a34', fascia: '#e8dcc0', snella: true,
    fascio: [['#8f939f', '#4a6a9c', '#d6a94c'], ['#e0b050', '#a83a34', '#f0d8a0'], ['#6e5140', '#c98d5e', '#dfe5ee'], '#e8dcc0'], arma: 'scudone', scudone: { tondo: ['#b9853a', '#4a6a9c', '#e8bd62', '#fff0a8'] },
  },
  coppiera: {
    pelle: '#fbe4ea', pelleOmbra: '#d09cb0', veste: '#e4a4b8', vesteOmbra: '#a86484', vesteLuce: '#fde0e8', bracci: '#fbe4ea', cinta: '#f4d27a', snella: true, tunica: true, faccia: 'vetro', chioma: '#f0dca8', chiomaLuce: '#ffffff', lunga: true, occhi: '#6a2c4c', tracolla: ['#f8f4fa', '#ffffff'],
    vetro: ['#f4d27a', '#fbf4e0', '#a83c60'], arma: 'coppa', legno: '#e0a83c', ferroLuce: '#fff0b0', globo: '#ff9cb8', globoLuce: '#ffffff',
  },
  damigella: {
    pelle: '#f0dce4', pelleOmbra: '#b88ca4', veste: '#9c2c48', vesteOmbra: '#621a34', vesteLuce: '#e07c90', bracci: '#f0dce4', cinta: '#f4d27a', snella: true, tunica: true, faccia: 'vetro', chioma: '#3c2440', chiomaLuce: '#8c6ca0', occhi: '#4a1430',
    hennin: ['#9c2c48', '#621a34', '#e07c90', '#f4f0fa', '#b8a8c8'], vetro: ['#f4d27a', '#f0dce4', '#8c6ca0'], arma: 'spada', lama: '#ffffff', lamaOmbra: '#b8a8c8', larga: 1, lungaLama: 19, guardia: '#f4d27a', scia: '#f4c4d0',
  },
});
Object.assign(MACCHINE, {
  // Un'incudine su due gambe corte, con un ferro ancora rovente sopra. Il corno è davanti: salta e ricade di peso. salto: quanto è alta da terra; botta: le scintille quando arriva; resta: senza braccia, con lo scudo per terra
  incudine: { k: 1.3, lato: 76, dx: 6, attacco: [{ x: -2, giu: 2 }, { x: -4, giu: 5 }, { x: 0, salto: 3, gira: 1 }, { x: 2, giu: 5, botta: 1 }, { x: 2, giu: 4, botta: 2 }, { x: 1, giu: 1 }],
    morte: [{ x: -2, chiusi: true }, { x: -1, giu: 2, chiusi: true, gira: 1 }, { giu: 4, chiusi: true, resta: 1 }, { giu: 7, chiusi: true, resta: 1, botta: 1 }, { giu: 7, chiusi: true, resta: 1, botta: 2 }, { giu: 7, chiusi: true, resta: 1 }],   // le gambe cedono, e torna a essere un'incudine
    disegna(t, { x = 0, giu = 0, chiusi, gira = 0, salto = 0, botta = 0, resta }) {
      const a = 20 + x, b = giu - salto, F = '#646b88', S = '#3f4460', L = '#a4acd0', terra = TERRA - salto;
      for (const [d, c] of [[-9, '#34303c'], [6, '#4c4654']]) t.pezzo(NERO, p => { p.rett(a + d, 34 + b, 6, terra - 36 - b, c); p.rett(a + d - 1, terra - 3, 10, 4, c); p.rett(a + d - 1, terra - 3, 10, 1, '#7d7580'); });
      if (!resta) t.pezzo(NERO, p => { p.linea(a - 11, 23 + b, a - 16, 30 + b, S, 5); p.ellisse(a - 16, 32 + b, 4, 4, '#555a72'); });
      t.pezzo(NERO, p => {                     // il ceppo, stretto in vita
        p.poligono([[a - 15, 38 + b], [a - 14, 34 + b], [a - 10, 31 + b], [a - 10, 18 + b], [a + 11, 18 + b], [a + 11, 31 + b], [a + 15, 34 + b], [a + 16, 38 + b]], F);
        p.poligono([[a - 15, 38 + b], [a - 14, 34 + b], [a - 10, 31 + b], [a - 10, 18 + b], [a - 6, 18 + b], [a - 6, 32 + b], [a - 9, 38 + b]], S); p.rett(a - 13, 34 + b, 27, 1, L); for (const d of [-11, 11]) p.rett(a + d, 36 + b, 2, 1, '#d19a48');
      });
      t.pezzo(NERO, p => {                     // il piano, con il corno a destra
        p.poligono([[a - 17, 8 + b], [a + 13, 8 + b], [a + 30, 9 + b], [a + 24, 14 + b], [a + 13, 19 + b], [a - 11, 19 + b], [a - 17, 15 + b]], F);
        p.poligono([[a - 17, 14 + b], [a + 14, 14 + b], [a + 24, 13 + b], [a + 13, 19 + b], [a - 11, 19 + b]], S); p.rett(a - 17, 8 + b, 30, 2, L); p.linea(a + 13, 9 + b, a + 27, 9 + b, L); p.rett(a + 13, 10 + b, 1, 8, S); p.rett(a - 14, 11 + b, 2, 2, NERO);
      });
      t.pezzo(NERO, p => { p.rett(a - 8, 5 + b, 15, 3, chiusi ? '#6e3a30' : '#d9542b'); if (!chiusi) p.rett(a - 4 + gira, 5 + b, 8, 2, '#ffb347'); });
      t.pezzo(NERO, p => { p.rett(a - 3, 21 + b, 14, 5, '#1c1420'); if (!chiusi) for (const d of [-1, 6]) { p.rett(a + d, 22 + b, 3, 3, '#ff8a3c'); p.rett(a + d + 1, 22 + b, 2, 1, '#ffe08a'); } });
      if (resta) t.pezzo(NERO, p => { p.poligono([[a + 14, 43], [a + 26, 42], [a + 32, 44], [a + 26, 45], [a + 14, 45]], '#d19a48'); p.rett(a + 16, 43, 10, 1, '#8a4a38'); });
      else t.pezzo(NERO, p => {                // il braccio davanti porta uno scudo: la seconda metà del muro
        p.linea(a + 9, 28 + b, a + 16, 30 + b, '#7f86a4', 4); p.poligono([[a + 12, 20 + b], [a + 27, 20 + b], [a + 27, 33 + b], [a + 19, 41 + b], [a + 12, 33 + b]], '#d19a48');
        p.poligono([[a + 14, 22 + b], [a + 25, 22 + b], [a + 25, 32 + b], [a + 19, 38 + b], [a + 14, 32 + b]], '#8a4a38'); p.poligono([[a + 14, 22 + b], [a + 19, 22 + b], [a + 19, 38 + b], [a + 14, 32 + b]], '#5c3032'); p.rett(a + 19, 21 + b, 1, 17, '#d19a48'); p.rett(a + 14, 27 + b, 12, 1, '#d19a48'); p.rett(a + 12, 20 + b, 15, 1, '#ffd98a'); });
      if (botta) for (const [u, v, m] of [[28, 0, 3], [25, -8, 2], [-18, -1, 3], [-20, -7, 2], [31, -5, 2]]) t.rett(a + u, terra - 2 + v - botta * 2, m, m, botta > 1 ? '#ff8a3c' : '#ffe08a');
    } },
  // Un barilotto di polvere che corre su due gambe di ferro, con la miccia già accesa. gonfia: le doghe si aprono; scoppio: da 1 a 4, dalla fiammata al fumo
  polveriera: { attacco: [{ x: -2, passo: 2 }, { x: -4, giu: 2, gira: 1 }, { x: 1, salto: 5, passo: 5 }, { x: 6, salto: 2, passo: 6, gonfia: 1, gira: 1 }, { x: 5, giu: 1, passo: 3, gonfia: 1 }, { x: 2, passo: -2, gira: 1 }],
    morte: [{ x: -2, chiusi: true, gira: 1 }, { x: -1, giu: 2, gonfia: 1 }, { scoppio: 1 }, { scoppio: 2 }, { scoppio: 3 }, { scoppio: 4 }],
    disegna(t, { x = 0, giu = 0, chiusi, gira = 0, passo = 0, salto = 0, gonfia = 0, scoppio = 0 }) {
      const a = 22 + x, b = giu - salto, g = gonfia * 2, FERRO = '#7d8198', BUIO = '#4c5064';
      if (scoppio) {
        t.pezzo(NERO, p => { p.poligono([[10, 45], [13, 42], [21, 43], [28, 41], [35, 45]], '#2c2430'); p.linea(12, 42, 17, 44, FERRO, 2); p.linea(28, 43, 34, 42, '#6e4630', 2); p.rett(21, 43, 3, 1, '#d9542b'); });
        const stella = (r, c, n = 9) => t.poligono(Array.from({ length: n * 2 }, (_, i) => { const u = i * Math.PI / n - 1.4, R = r * (i % 2 ? 0.62 : 1 - i % 3 * 0.08); return [22 + Math.cos(u) * R, 27 + Math.sin(u) * R]; }), c);
        if (scoppio < 3) { const r = [0, 16, 21][scoppio]; stella(r, '#d9542b'); stella(r * 0.75, '#ff9a3c'); stella(r * 0.45, scoppio > 1 ? '#ffd45a' : '#ffffff'); }
        else for (const [u, v, r] of scoppio < 4 ? [[14, 28, 6], [28, 25, 7], [21, 17, 6], [33, 34, 4]] : [[17, 21, 3], [28, 14, 3], [23, 32, 2]]) { t.ellisse(u, v, r, r, '#4a4250'); t.ellisse(u - 1, v - 1, r - 2, r - 2, '#6c6272'); }
        if (scoppio < 4) for (const [u, v] of [[-1, -0.7], [0.9, -0.9], [-0.9, 0.3], [1, 0.1], [0.1, -1.1]]) { const d = 9 + scoppio * 5; t.pezzo(NERO, p => p.linea(22 + u * d, 27 + v * d, 22 + u * d + 4 * v, 27 + v * d - 4 * u, '#a4683a', 2)); }   // le doghe che volano
        return;
      }
      for (const [d, k, c] of [[-5, -passo, BUIO], [4, passo, FERRO]]) t.pezzo(NERO, p => { const f = a + d + k, terra = TERRA - (k > 0 ? salto : salto / 2); p.linea(a + d, 34 + b, a + d + k / 2 + 2, (36 + b + terra) / 2, c, 3); p.linea(a + d + k / 2 + 2, (36 + b + terra) / 2, f, terra - 3, c, 2); p.rett(f - 2, terra - 2, 7, 3, c); });
      t.pezzo(NERO, p => {                     // la miccia
        p.linea(a, 14 + b, a + 1, 10 + b, '#e8dcc0', 2); p.linea(a + 1, 10 + b, a + 6, 7 + b, '#c4b088', 2);
      });
      t.pezzo(NERO, p => {
        p.poligono([[a - 8, 14 + b], [a + 8, 14 + b], [a + 11 + g, 21 + b], [a + 11 + g, 28 + b], [a + 8, 36 + b], [a - 8, 36 + b], [a - 11 - g, 28 + b], [a - 11 - g, 21 + b]], gonfia ? '#ff8a3c' : '#a4683a');
        if (gonfia) for (const d of [-9, -4, 1, 6]) p.poligono([[a + d - (d < 0), 15 + b], [a + d + 3, 15 + b], [a + d * 1.2 + 3, 25 + b], [a + d + 3, 35 + b], [a + d, 35 + b], [a + d * 1.2, 25 + b]], '#a4683a');
        else { p.poligono([[a - 8, 14 + b], [a - 5, 14 + b], [a - 7, 25 + b], [a - 5, 36 + b], [a - 8, 36 + b], [a - 11, 28 + b], [a - 11, 21 + b]], '#6e4228'); for (const d of [-2, 3, 7]) p.linea(a + d, 15 + b, a + d, 35 + b, '#7e4e2c'); p.linea(a + 5, 15 + b, a + 5, 35 + b, '#cc8c54'); }
        for (const [y, l] of [[16, 9], [32, 9]]) { p.rett(a - l - g, y + b, l * 2 + 1 + g * 2, 3, BUIO); p.rett(a - l + 3, y + b, l * 2 - 3, 1, '#a4a9bd'); }
      });
      t.pezzo(NERO, p => { p.rett(a - 2, 21 + b, 12, 5, '#1c1420'); if (!chiusi) for (const d of [0, 6]) p.rett(a + d, 22 + b, 3, 2 + (gonfia ? 1 : 0), '#ffd45a'); });
      t.pezzo(null, p => { p.poligono([[a + 3, 27 + b], [a + 6, 31 + b], [a, 31 + b]], '#d8463c'); p.punto(a + 3, 29 + b, '#ffffff'); });   // il segno che dice di starne lontani
      if (!chiusi) { const [u, v] = [a + 8, 6 + b], l = gira || gonfia ? 5 : 3; for (const [c, m] of [['#d9542b', l], ['#ffb347', l - 1], ['#ffffff', 1]]) { t.linea(u - m, v, u + m, v, c); t.linea(u, v - m, u, v + m, c); if (m > 2) t.rett(u - 1, v - 1, 3, 3, c); } if (gira) { t.rett(u + 4, v - 5, 1, 1, '#ffe08a'); t.rett(u - 5, v - 3, 1, 1, '#ffe08a'); } }
    } },
});

const MODI = { chiave: conPesante([35, 32], 70), bisturi: conBisturi, ventaglio: conCarte, palaForno: conPertica, fiocina: conPertica, secchio: conSecchio, girandola: conGirandola, vanga: conVanga, oliatore: conRimedio(42, 80, 52), bende: conRimedio(40, 40, 40), coppa: conRimedio(40, 40, 40, 3), campanella: conCampana, torta: conSpada, boccale: conSpada, buste: inGuardia([33, 34], 4), ago: inGuardia([34, 32], 40), mestolo: inGuardia([34, 32], 62), lampione: conSpada, giostra: inCarica, torcia: conBastone, falcetto: conBastone, diapason: conBastone, alambicco: conBastone, paletta: conSpada, alabarda: inGuardia([35, 33], 76), mannaia: nome => (nome === 'macellaio' ? conPesante : inGuardia)([34, 33], 58)(nome), rotolo: inGuardia([33, 32], 46), cesoie: inGuardia([33, 32], 58), retino: conRetino, martelletto: conMartelletto, dito: conDito, sacco: conSpada, penna: conSpada, piumino: conBastone, pendolo: conSpada, cannocchiale: conSpada, lancia: conSpada, canna: conSpada, soffio: conTromba, specchio: conBastone, tridente: conSpada, tromba: conTromba, spada: conSpada, mazza: conSpada, arco: conArco, bastone: conBastone, artigli: conArtigli, pugni: conPugni, gemelle: conGemelle, pala: conPala };

/* Chi cura e chi fa da muro, in ogni zona: i nemici arrivati dopo gli altri. Qui ci sono solo le loro cose.
   ATTREZZI: ciò che tengono in mano, disegnato da asta(). P(d, f): il punto a d dalla mano lungo l'attrezzo, spostato di f di lato.
   sotto e sopra: disegni in più, dietro al corpo e davanti a tutto. impugna: come si muovono, se non come vuole MODI */
const soldino = (p, x, y, c, luce) => { p.rett(x - 1, y - 2, 2, 4, c); p.rett(x - 2, y - 1, 4, 2, c); p.rett(x - 1, y - 1, 1, 1, luce); };
const ATTREZZI = {
  // Un bastone con la mezzaluna in cima, le punte in su: quando cura, la luna piena sale in mezzo
  mezzaluna(p, P, s, acceso) {
    p.linea(...P(-13), ...P(11), s.legno, 2); for (const d of [-6, 8]) p.linea(...P(d, -1), ...P(d, 1), s.ferro, 2);
    const [a, b] = P(17); p.ellisse(a, b, 7, 7, s.ferro); p.poligono([[a - 7, b], [a - 4, b + 3], [a, b + 5], [a, b + 7], [a - 5, b + 5]], s.ferroOmbra);
    p.ellisse(a, b - 4, 5, 6, null); p.linea(a + 3, b + 5, a + 6, b + 1, s.ferroLuce);
    if (acceso) { p.ellisse(a, b - 3, 4, 4, s.globo); p.ellisse(a, b - 3, 2, 2, s.globoLuce); }
  },
  // Un ago da sipario, alto quanto lei e con la cruna in cima: il filo rosso ci passa dentro
  agone(p, P, s, acceso) {
    p.linea(...P(-13), ...P(10), s.ferro, 2); p.linea(...P(-17), ...P(-13), s.ferroLuce); p.linea(...P(-10, -1), ...P(9, -1), s.ferroLuce);
    p.poligono([P(9, -1), P(12, -3), P(19, -3), P(22, 0), P(19, 3), P(12, 3), P(9, 1)], s.ferro); p.linea(...P(12, -2), ...P(19, -2), s.ferroLuce); p.linea(...P(13), ...P(18), NERO, 2);
    if (acceso) { const [a, b] = P(16); p.ellisse(a, b, 5, 5, s.globo); p.ellisse(a, b, 3, 3, s.globoLuce); }
  },
  // Un ventaglio di carte. Quando mescola si apre, e due scappano via
  carte(p, P, s, acceso) {
    const [x, y] = P(0), [u, v] = P(1), r = acceso ? 0.45 : Math.atan2(y - v, u - x), apri = acceso ? 1.35 : 1;
    [[-52, 1], [-26, 0], [0, 1], [26, 0], [52, 1]].forEach(([g, rosso]) => {
      const q = r - g * apri * Math.PI / 180, X = Math.cos(q), Y = -Math.sin(q), z = (d, f) => [x + X * d - Y * f, y + Y * d + X * f];
      p.poligono([z(2, -2), z(14, -4), z(14, 3), z(2, 2)], '#fbf4e4'); p.linea(...z(3, 2), ...z(13, 3), '#5c5068'); p.linea(...z(3, -2), ...z(13, -4), '#5c5068'); p.linea(...z(14, -3), ...z(14, 2), '#c8bcc4'); p.rett(z(10, -1)[0] - 1, z(10, -1)[1] - 1, 2, 2, rosso ? '#c8323e' : '#241c30');
    });
    if (acceso) for (const [a, b, c] of [[4, -17, '#c8323e'], [10, -14, '#241c30']]) { p.poligono([[x + a - 3, y + b - 2], [x + a + 2, y + b - 4], [x + a + 4, y + b + 2], [x + a - 1, y + b + 4]], '#fbf4e4'); p.rett(x + a, y + b - 1, 2, 2, c); }
  },
  // La borsa della cauzione, sempre dritta comunque la tenga. Quando paga le monete saltano fuori
  borsello(p, P, s, acceso) {
    const [a, b] = P(0), [c, ombra, luce] = s.sacca, [oro, scuro, chiaro] = s.monetine;
    for (const [d, h] of [[-3, -13], [2, -14], [0, -11]]) soldino(p, a + d + 1, b + h, oro, chiaro);
    p.poligono([[a - 2, b - 11], [a + 4, b - 11], [a + 8, b - 4], [a + 8, b + 1], [a + 5, b + 4], [a - 3, b + 4], [a - 6, b + 1], [a - 6, b - 4]], c); p.poligono([[a - 2, b - 11], [a - 6, b - 4], [a - 6, b + 1], [a - 3, b + 4], [a - 2, b]], ombra);
    p.linea(a + 5, b - 7, a + 6, b - 2, luce); p.rett(a - 3, b - 10, 8, 2, '#a8323a');
    p.ellisse(a + 1.5, b - 2, 3, 3, oro); p.rett(a + 1, b - 4, 1, 4, scuro);
    if (acceso) for (const [d, h] of [[14, -6], [0, -20], [7, -19], [12, -13]]) soldino(p, a + d, b + h, oro, chiaro);
  },
  // Un paletto d'ottone, di quelli che tengono il cordone all'ingresso
  paletto(p, P, s) {
    p.linea(...P(-15), ...P(6), s.ferro, 3); p.linea(...P(-14, -1), ...P(5, -1), s.ferroLuce); p.linea(...P(-16, -4), ...P(-16, 4), s.ferro, 2); p.linea(...P(-17, -5), ...P(-17, 5), s.ferroOmbra, 2);
    p.linea(...P(4, -2), ...P(4, 2), s.ferroOmbra, 2); const [a, b] = P(8); p.ellisse(a, b, 3, 3, s.ferro); p.rett(a - 1, b - 2, 2, 1, s.ferroLuce);
  },
  // Una mazza ferrata corta, da ordine pubblico
  manganello(p, P, s) {
    p.linea(...P(-4), ...P(6), s.legno, 3); p.linea(...P(4, -1), ...P(4, 1), s.cinta, 2); p.linea(...P(6), ...P(17), s.ferro, 5); p.linea(...P(7, -2), ...P(16, -2), s.ferroLuce);
    for (const d of [8, 12, 16]) for (const f of [-3, 3]) p.rett(P(d, f)[0] - 0.5, P(d, f)[1] - 0.5, 1.6, 1.6, s.cinta);
  },
};
// Dove finisce ciò che pende tra due mani: molla: di quanto
const penzola = (p, [x0, y0], [x1, y1], molla, c, s) => { let prima = [x0, y0]; for (let i = 1; i <= 10; i++) { const k = i / 10, q = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * molla]; p.linea(...prima, ...q, c, s); prima = q; } };

// Il buttafuori tiene un paletto per mano, piantati a terra: la strada è chiusa. Poi strappa quello davanti e lo cala come una mazza
const conCordone = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [40, 28], dietro: [4, 28], piedi: [16, 28], arma: 90, arma2: 90 })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [33, 22], dietro: [4, 28], piedi: [15, 27], arma: 100, arma2: 90 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [15, 16], dietro: [4, 28], piedi: [14, 27], arma: 140, arma2: 90 }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [34, 16], dietro: [6, 28], piedi: [15, 30], arma: 75, arma2: 90, scia: [40, 130, 25] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [39, 31], dietro: [7, 28], piedi: [14, 32], arma: 5, arma2: 90, scia: [-30, 75, 25] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [39, 33], dietro: [7, 28], piedi: [14, 32], arma: 0, arma2: 90 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [39, 29], dietro: [5, 28], piedi: [16, 28], arma: 60, arma2: 90 })],
});
// Lo scudo resta sempre davanti: la mazza sta nella mano dietro e passa sopra
const conGranScudo = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [35, 32], dietro: [6, 24 + g], arma2: 104 + g * 2 })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [34, 31], dietro: [5, 20], piedi: [15, 26], arma2: 120 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [32, 32], dietro: [6, 14], piedi: [14, 27], arma2: 140 }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [35, 33], dietro: [22, 8], piedi: [15, 29], arma2: 70, alza: 1, scia: [50, 140, 26] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [33, 34], dietro: [38, 20], piedi: [14, 32], arma2: -10, alza: 1, scia: [-20, 80, 26] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [33, 34], dietro: [38, 23], piedi: [14, 32], arma2: -20, alza: 1 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [35, 33], dietro: [9, 22], piedi: [16, 28], arma2: 90 })],
});

Object.assign(STILI, {
  // Osservatorio: la custode della luna, velata d'argento
  lunaria: {
    pelle: '#e4d0cc', pelleOmbra: '#a48c98', capelli: '#8c94b8', capelliLuce: '#c0c8e4', veste: '#b4bedc', vesteOmbra: '#7a84ac', vesteLuce: '#eef2ff', bracci: '#d4dcf0', cinta: '#4a5cb0', snella: true, tunica: true,
    velo: ['#dce4f8', '#98a4cc', '#ffffff', '#7a88c0'], stelle: '#5a6cb8', balza: ['#4a5cb0', '#eef2ff'], inclina: 72, impugna: conBastone, basso: 5, arma: 'mezzaluna', legno: '#4a5cb0', ferro: '#f0d890', ferroOmbra: '#b08c48', ferroLuce: '#fffbe4', globo: '#dce8ff', globoLuce: '#ffffff',
  },
  // Teatro: la sarta di scena, che ricuce chi si strappa
  rammendatrice: {
    pelle: '#e8c0a4', pelleOmbra: '#a87c68', capelli: '#b8b0b4', capelliLuce: '#ece4e4', veste: '#ecdccc', vesteOmbra: '#a89488', vesteLuce: '#fff8ec', bracci: '#ecdccc', cinta: '#a8323a', tunica: true, snella: true, crocchia: '#e0485c', guancia: '#e07c84',
    grembiule: ['#a83a50', '#d86c7c'], balza: ['#a83a50', '#f0a4ac'], inclina: 84, impugna: conBastone, basso: 6, arma: 'agone', legno: '#c4c8d4', ferro: '#c4c8d4', ferroLuce: '#ffffff', globo: '#f0909c', globoLuce: '#ffffff',
    sopra(t, p, { arma: r }) {                 // il filo parte dalla cruna e finisce nel rocchetto che ha nell'altra mano
      const [a, b] = p.dietro, cruna = [p.mano[0] + Math.cos(r) * 13, p.mano[1] - Math.sin(r) * 13], C = '#e0384c';
      if (!p.cade) t.pezzo(null, q => { penzola(q, cruna, [a + 2, b - 1], p.chiusi ? 4 : 10, C, 1); q.linea(...cruna, cruna[0] + 4, cruna[1] + 5, C); q.linea(cruna[0] + 4, cruna[1] + 5, cruna[0] + 2, cruna[1] + 10, C); });
      t.pezzo(NERO, q => { q.rett(a - 3, b - 4, 7, 2, '#c89a64'); q.rett(a - 2, b - 2, 5, 5, C); q.rett(a - 2, b, 5, 1, '#8a1c30'); q.rett(a - 3, b + 3, 7, 2, '#8a5e34'); });
    },
  },
  // Teatro: l'uomo della porta, in una livrea di due taglie più piccola
  buttafuori: {
    k: 1.3, lato: 76, dx: 6, largo: 9, braccia: 7, pelle: '#c08a68', pelleOmbra: '#7c5240', capelli: '#2a1e28', capelliLuce: '#54404e', veste: '#8e2438', vesteOmbra: '#581426', vesteLuce: '#c04a5c', gambe: '#2a2230', stivali: '#17121c', bracci: '#8e2438', cinta: '#e8b64c',
    baffoni: '#2a1e28', alamari: '#e8b64c', polsini: '#e8b64c', impugna: conCordone, arma: 'paletto', legno: '#c89234', ferro: '#d8a440', ferroOmbra: '#8a5e24', ferroLuce: '#fff0b0', scia: '#ff9a8c',
    sotto(t, p, { s, arma2 }) { if (!p.cade) asta(t, p.dietro, arma2 * 180 / Math.PI, s); },
    sopra(t, p, { sx, sy, arma: r, arma2: r2 }) {
      const x = sx + 1 + p.testa[0], y = sy - 9 + p.testa[1], capo = ([a, b], g) => [a - Math.cos(g) * 4, b + Math.sin(g) * 4];
      t.pezzo(NERO, q => { q.rett(x - 5, y - 10, 9, 5, '#8e2438'); q.rett(x - 5, y - 10, 3, 5, '#581426'); q.rett(x - 5, y - 6, 9, 1, '#e8b64c'); q.rett(x - 1, y - 11, 2, 1, '#e8b64c'); });      // un cappellino da fattorino
      if (p.cade) return;
      const [da, a] = [capo(p.dietro, r2), capo(p.mano, r)], lente = Math.max(3, 15 - Math.hypot(a[0] - da[0], a[1] - da[1]) / 4);
      t.pezzo(NERO, q => { penzola(q, da, a, lente, '#7a1428', 4); penzola(q, [da[0], da[1] - 1], [a[0], a[1] - 1], lente, '#d03448', 2); for (const [u, v] of [da, a]) q.rett(u - 1.5, v - 1.5, 4, 4, '#fff0b0'); });
    },
  },
  // Teatro: il prestigiatore. La carta nel nastro del cilindro non è mai la tua
  prestigiatore: {
    pelle: '#e4c0a4', pelleOmbra: '#a07c6c', capelli: '#1f1824', capelliLuce: '#4c3c50', veste: '#ece4e4', vesteOmbra: '#a49cb0', vesteLuce: '#ffffff', gambe: '#2a2440', stivali: '#14101a', bracci: '#4a3478', cinta: '#c8323e', snella: true,
    tuba: ['#2c2444', '#17122a', '#c8323e'], pizzetto: '#1f1824', manto: '#4a3478', mantoOmbra: '#2c1e50', bordoManto: '#c8323e', orloManto: '#c8323e', impugna: conBastone, inclina: 66, arma: 'carte', basso: 4,
    sopra(t, p, { sx, sy }) {
      const x = sx + 1 + p.testa[0], y = sy - 9 + p.testa[1];
      t.pezzo(NERO, q => { q.poligono([[x - 6, y - 12], [x - 2, y - 13], [x - 1, y - 7], [x - 5, y - 6]], '#fbf4e4'); q.rett(x - 4, y - 10, 2, 2, '#c8323e'); });
      t.pezzo(null, q => { q.linea(x + 1, y + 4, x + 6, y + 4, '#1f1824'); q.punto(x, y + 3, '#1f1824'); q.punto(x + 7, y + 3, '#1f1824'); });
      t.pezzo(NERO, q => { q.poligono([[sx - 2, sy - 3], [sx + 1, sy - 1], [sx + 5, sy - 3], [sx + 5, sy + 1], [sx + 1, sy - 1], [sx - 2, sy + 1]], '#c8323e'); });
    },
  },
  // Tribunale: il garante paga la cauzione di chi è caduto, e quello torna in aula
  garante: {
    pelle: '#e4bc98', pelleOmbra: '#a47c60', capelli: '#e8e2d8', capelliLuce: '#ffffff', veste: '#e0cc98', vesteOmbra: '#a08850', vesteLuce: '#fff4cc', bracci: '#e0cc98', cinta: '#7a5a2c', tunica: true, parrucca: ['#f0eae0', '#b4aca8', '#ffffff'],
    tavole: ['#ffffff', '#c4bcc8'], balza: ['#5a4426', '#e8b84c'], polsini: '#e8b84c', baffoni: '#d8d0c8', impugna: conBastone, inclina: 88, basso: 6, arma: 'borsello', sacca: ['#9a6a3c', '#5e3c22', '#cc9a60'], monetine: ['#f0b83c', '#9a6424', '#fff6d0'],
    sopra(t, p) {                              // il ceppo aperto al polso, e la catena spezzata
      const [a, b] = p.dietro, F = '#8c94a8', L = '#dce2ee', giu = p.cade ? 0 : 1;
      t.pezzo(NERO, q => { q.rett(a - 3, b - 3, 7, 3, F); q.rett(a - 3, b - 3, 7, 1, L); });
      if (giu) t.pezzo(NERO, q => { for (let i = 0; i < 4; i++) { const y = b + 1 + i * 3; if (y > 41) break; if (i % 2) q.rett(a, y, 1, 3, L); else { q.rett(a - 1, y, 3, 3, F); q.rett(a, y + 1, 1, 1, NERO); } } if (b < 36) { q.rett(a - 2, b + 12, 1, 3, L); q.rett(a - 1, b + 12, 1, 1, L); q.rett(a + 2, b + 13, 1, 2, F); } });
    },
  },
  // Tribunale: il gendarme, dietro a uno scudo alto quasi quanto lui
  gendarme: {
    k: 1.3, lato: 76, dx: 6, largo: 8, braccia: 6, pelle: '#c89474', pelleOmbra: '#84584a', capelli: '#3a2c2c', capelliLuce: '#64504a', veste: '#343c5c', vesteOmbra: '#1e2338', vesteLuce: '#5c688c', gambe: '#242a40', stivali: '#14121c', bracci: '#343c5c', cinta: '#d0a048',
    coppola: ['#343c5c', '#1a1e30', '#d0a048'], baffoni: '#3a2c2c', alamari: '#d0a048', polsini: '#b8363c', impugna: conGranScudo, arma: 'manganello', legno: '#4a3028', ferro: '#5c6070', ferroLuce: '#b4bccc', scia: '#e8c8bc',
    sotto(t, p, { s, arma2 }) { if (!p.alza) asta(t, p.dietro, arma2 * 180 / Math.PI, s); },
    sopra(t, p, { s, arma2 }) {
      const [a, b] = p.mano, z = Math.min(45, b + 14), C = '#59627e', O = '#363d56', L = '#a4aec8', B = '#d0a048';
      if (!p.cade) t.pezzo(NERO, q => {
        q.poligono([[a - 8, b - 15], [a - 5, b - 17], [a + 6, b - 17], [a + 9, b - 15], [a + 9, z - 2], [a + 6, z], [a - 5, z], [a - 8, z - 2]], L); q.poligono([[a - 6, b - 15], [a + 7, b - 15], [a + 7, z - 2], [a - 6, z - 2]], C); q.rett(a - 6, b - 15, 4, z + 13 - b, O);
        q.rett(a - 3, b - 12, 9, 2, '#10101a'); if (!p.chiusi) { q.rett(a - 1, b - 12, 2, 1, '#ffffff'); q.rett(a + 3, b - 12, 2, 1, '#ffffff'); }
        q.rett(a, b - 6, 1, 11, B); q.rett(a - 4, b - 5, 9, 1, B); q.rett(a - 2, b + 5, 5, 1, B); for (const d of [-4, 4]) { q.rett(a + d, b - 4, 1, 2, B); q.rett(a + d - 1, b - 2, 3, 2, B); }       // la bilancia
        for (const [u, v] of [[-7, b - 14], [7, b - 14], [-7, z - 4], [7, z - 4]]) q.rett(a + u, v, 1, 1, '#ffffff');
      });
      if (p.alza) { braccio(t, [p.dietro[0] - 9, p.dietro[1] + 8], p.dietro, s, true); asta(t, p.dietro, arma2 * 180 / Math.PI, s); }
    },
  },
});

// Una curva morbida che passa per i punti dati
const sinuosa = punti => { const c = []; for (let i = 0; i + 1 < punti.length; i++) { const [p0, p1, p2, p3] = [punti[i - 1] || punti[i], punti[i], punti[i + 1], punti[i + 2] || punti[i + 1]]; for (let k = 0; k < 1; k += 0.08) c.push([0, 1].map(n => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * k + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * k * k + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * k ** 3))); } return c; };

Object.assign(MACCHINE, {
  // Osservatorio: un sistema solare d'ottone, basso e pesante. Gli anelli gli fanno da corazza, e i pianeti da mazze
  planetario: { k: 1.3, lato: 76, dx: 6, rottami: ['#94642a', '#fff0b0', '#4a5cb0'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 28 + giu, O = '#e0a83c', S = '#94642a', L = '#fff0b0', M = '#a8742c', MS = '#6c481e', q = Math.PI / 180;
    const anello = (y, rx, ry, da, a1, s) => t.pezzo(NERO, p => { for (const [dy, h, c] of [[0, s, O], [s - 1, 1, S], [0, 1, null]]) for (let g = da; g <= a1; g += 2) if (c || g % 40 < 14) p.rett(a + Math.cos(g * q) * rx - s / 2, y + Math.sin(g * q) * ry - s / 2 + dy, s, h, c || L); });
    const pianeta = (g, r, [c, ombra, luce], fascia) => { const X = a + Math.cos(g * q) * 22, Y = b + 2 + Math.sin(g * q) * 7; t.pezzo(NERO, p => { p.ellisse(X, Y, r, r, c); p.poligono([[X - r, Y], [X - r * 0.6, Y + r * 0.7], [X, Y + r], [X + r * 0.3, Y + r * 0.7], [X - r * 0.4, Y + r * 0.2]], ombra); if (fascia) p.rett(X - r * 0.8, Y, r * 1.7, 1, fascia); p.rett(X, Y - r + 1, r * 0.6, 1, luce); }); };
    for (const [d, c] of [[-14, S], [9, S]]) t.pezzo(NERO, p => { p.rett(a + d, b + 10, 6, 45 - b - 10, c); p.rett(a + d - 2, 42, 10, 4, c); p.rett(a + d - 2, 42, 10, 1, O); });
    anello(b - 8, 15, 15, 180, 360, 3);      // il meridiano, dietro alla cupola
    const su = gira * 8 + apre * 24;
    anello(b + 2, 22, 7, 180, 360, 3); pianeta(235 + su, 3, ['#a8483a', '#6a2430', '#e8907c']);
    t.pezzo(NERO, p => {                      // la caldaia, larga quanto una botte
      p.poligono([[a - 15, b - 4], [a - 11, b - 8], [a + 12, b - 8], [a + 16, b - 4], [a + 16, b + 8], [a + 11, b + 14], [a - 10, b + 14], [a - 15, b + 8]], M); p.poligono([[a - 15, b - 4], [a - 11, b - 8], [a - 8, b - 8], [a - 10, b], [a - 7, b + 14], [a - 10, b + 14], [a - 15, b + 8]], MS);
      p.linea(a - 5, b - 7, a + 11, b - 7, O); for (const d of [-9, -1, 7]) p.rett(a + d, b + 11, 2, 2, O);
    });
    t.pezzo(NERO, p => {                      // la cupola di cielo, e l'occhio nel mezzo
      p.ellisse(a + 1, b - 9, 10, 10, '#3a4690'); p.poligono([[a - 9, b - 9], [a - 7, b - 3], [a, b + 1], [a + 4, b], [a - 3, b - 4], [a - 6, b - 12]], '#262f68'); p.poligono([[a, b - 18], [a + 6, b - 16], [a + 5, b - 14], [a, b - 15]], '#8090dc');
      for (const [u, v] of [[-5, -13], [-2, -16], [8, -14], [-4, -6]]) p.punto(a + u, b + v, L);
      if (chiusi) p.rett(a + 1, b - 9, 7, 1, NERO); else { p.ellisse(a + 4, b - 9, 4, 4, '#ffb347'); p.ellisse(a + 4, b - 9, 2.4, 2.4, '#fff0a8'); p.rett(a + 4, b - 10, 1.6, 3, NERO); }
    });
    anello(b + 2, 22, 7, 0, 180, 4);
    pianeta(158 - su, 3.6, ['#5a9c94', '#2e5c60', '#a8dcd0']); pianeta(apre ? 60 - apre * 26 : 48 - su, 5, ['#c86a3c', '#7c3424', '#f4b48c'], '#f0d8a0');
  } },
  // Giardino, metà estiva: l'ape nutrice, tonda e chiara, con una goccia di pappa reale tra le zampe
  nutrice: { vola: true, rottami: ['#c89a50', '#fff4d0', '#6a4428'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 20 + x, b = 26 + giu, C = '#f4dc9c', O = '#c09850', L = '#fffae0', N = '#5a3a28', S = '#a0703c';
    for (const [d, c] of [[-4, '#a8c4dc'], [2, '#e4f2fa']]) t.pezzo('#4a5a78', p => p.poligono(gira ? [[a + d, b - 7], [a + d - 9, b - 17], [a + d - 4, b - 21], [a + d + 3, b - 17], [a + d + 4, b - 8]] : [[a + d, b - 7], [a + d - 14, b - 13], [a + d - 14, b - 18], [a + d - 7, b - 19], [a + d + 4, b - 8]], c));
    t.pezzo(NERO, p => {                      // l'addome, grosso e a strisce spente
      p.ellisse(a - 5, b + 4, 11, 10, C); p.poligono([[a - 16, b + 4], [a - 13, b + 11], [a - 5, b + 14], [a + 1, b + 12], [a - 7, b + 9], [a - 12, b + 2]], O);
      for (const d of [-11, -6, -1]) { const h = Math.sqrt(1 - ((d + 5) / 11) ** 2) * 9; p.linea(a + d, b + 4 - h, a + d - 2, b + 4 + h - 0.5, S, 2); } p.rett(a - 6, b - 5, 3, 1, L); p.rett(a - 17, b + 6, 2, 2, N);
    });
    t.pezzo(NERO, p => { p.ellisse(a + 5, b - 1, 6, 6, L); for (const [u, v] of [[1, 2], [3, 4], [6, 4], [0, -2], [4, 1]]) p.punto(a + u, b + v, O); });          // il collare di pelo
    t.pezzo(NERO, p => {
      p.linea(a + 11, b - 9, a + 15, b - 14, N); p.linea(a + 8, b - 10, a + 9, b - 16, N); p.rett(a + 15, b - 15, 2, 2, N); p.rett(a + 8, b - 17, 2, 2, N);
      p.ellisse(a + 10, b - 5, 6, 6, C); p.poligono([[a + 4, b - 4], [a + 6, b], [a + 10, b + 1], [a + 8, b - 1]], O); p.rett(a + 8, b - 10, 4, 1, L);
      if (chiusi) p.rett(a + 10, b - 4, 4, 1, N); else { p.ellisse(a + 12, b - 5, 2, 3, N); p.rett(a + 12, b - 7, 1, 2, '#ffffff'); p.linea(a + 9, b - 9, a + 14, b - 8, S); }
      p.rett(a + 12, b - 1, 3, 1, N);
    });
    const [u, v] = [[a + 14, b + 9 + gira], [a + 9, b + 9], [a + 18, b + 4]][apre], r = apre ? 5 : 4;
    t.pezzo(NERO, p => { p.linea(a + 3, b + 5, a + 7, b + 10, N, 2); p.linea(a + 7, b + 10, u - 3, v + 2, N, 2); });
    t.pezzo(chiusi ? NERO : '#8a5a14', p => { p.poligono([[u - r, v + 1], [u, v - r - 4], [u + r, v + 1]], '#ffeeb4'); p.ellisse(u, v + 1, r, r, '#ffeeb4'); p.poligono([[u - r, v + 1], [u - r * 0.6, v + r * 0.8], [u, v + r + 1], [u - 1, v + 2]], '#e0a83c'); p.rett(u, v - 2, 2, 3, '#ffffff'); });
    t.pezzo(NERO, p => { p.linea(a + 6, b + 3, u - 3, v - 2, N, 2); });
    if (apre) for (const [d, e] of [[-6, -8], [5, -9], [9, -2], [7, 7]].slice(0, apre * 2)) t.pezzo('#8a5a14', p => p.rett(u + d, v + e, 2, 2, '#ffe89a'));
  } },
  // Giardino, metà estiva: una zucca che nessuno ha raccolto. Chi l'ha intagliata non rideva
  zucca: { k: 1.3, lato: 76, dx: 6, rottami: ['#8c3c14', '#e08430', '#3a5e26'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 21 + x, b = 29 + giu, C = '#c4601c', O = '#8c3c14', L = '#e8903c', V = '#5c8a34', S = '#34552a', G = '#8fc04c', N = '#2a1210', F = chiusi ? '#6a2c14' : apre ? '#ffe08a' : '#ffa03c';
    const viticcio = (punti, c, s) => t.pezzo(NERO, p => { const q = sinuosa(punti); q.forEach((z, i) => i && p.linea(...q[i - 1], ...z, c, s)); q.forEach(([X, Y], i) => { if (i % 5 === 0) p.rett(X, Y - 1, 1, 1, G); }); });
    const foglia = (u, v, d) => t.pezzo(NERO, p => { p.poligono([[u, v], [u + 3 * d, v - 6], [u + 6 * d, v - 4], [u + 10 * d, v - 5], [u + 9 * d, v], [u + 11 * d, v + 3], [u + 5 * d, v + 4]], V); p.linea(u, v, u + 8 * d, v - 1, S); });
    viticcio([[a - 13, b + 6], [a - 19, b + 2], [a - 21, b - 9 - gira], [a - 17, b - 17 - gira], [a - 11, b - 16 - gira], [a - 13, b - 12 - gira]], S, 3);
    for (const [d, e] of [[-14, -4], [-6, -2], [6, 2], [14, 5]]) t.pezzo(NERO, p => { p.linea(a + d, b + 11, a + d + e, 44, S, 4); p.rett(a + d + e - 2, 44, 6, 2, S); });
    t.pezzo(NERO, p => {                      // gli spicchi, dai lati verso il centro
      for (const [d, rx, ry, c, l] of [[-13, 8, 12, O, null], [13, 8, 12, O, C], [-7, 9, 14, C, null], [8, 9, 14, C, L], [0, 9, 15, L, '#f8b868']]) { p.ellisse(a + d, b, rx, ry, c); if (l) p.linea(a + d + (d ? 4 : 1), b - ry + 3, a + d + (d ? 6 : 4), b - ry + 5, l, 2); }
      p.ellisse(a + 1, b + 1, 8, 14, C); for (const d of [-10, -4, 5, 12]) p.linea(a + d, b - 11 + Math.abs(d) / 3, a + d * 1.15, b + 11 - Math.abs(d) / 3, O);
      p.linea(a - 14, b + 8, a - 7, b + 13, '#5e2410', 2); p.linea(a - 7, b + 13, a + 10, b + 13, O, 2);
    });
    t.pezzo(NERO, p => { p.poligono([[a - 5, b - 12], [a - 3, b - 17], [a - 7, b - 22], [a - 3, b - 23], [a + 2, b - 17], [a + 5, b - 12]], S); p.linea(a - 2, b - 21, a + 1, b - 15, G); p.poligono([[a - 10, b - 12], [a - 4, b - 15], [a + 5, b - 14], [a + 11, b - 11], [a + 3, b - 12], [a, b - 9], [a - 3, b - 12]], V); });
    t.pezzo(null, p => {                      // la faccia: buio dentro, e una brace in fondo
      p.poligono([[a - 4, b - 7], [a + 4, b - 2], [a + 3, b + 1], [a - 3, b]], N); p.poligono([[a + 16, b - 7], [a + 9, b - 2], [a + 9, b + 1], [a + 15, b]], N);
      if (chiusi) { p.rett(a - 2, b - 1, 4, 1, F); p.rett(a + 11, b - 1, 3, 1, F); } else { p.rett(a, b - 2, 3, 2, F); p.rett(a + 11, b - 2, 3, 2, F); }
      const h = 2 + apre; p.poligono([[a - 5, b + 8], [a - 1, b + 4], [a + 7, b + 3], [a + 14, b + 4], [a + 17, b + 8], [a + 13, b + 8 + h], [a + 6, b + 7 + h], [a, b + 9 + h]], N);
      p.linea(a, b + 7 + h / 2, a + 13, b + 6 + h / 2, F); for (const [d, v] of [[1, 4], [7, 3], [12, 4]]) p.poligono([[a + d - 1, b + v - 1], [a + d + 3, b + v - 1], [a + d + 1, b + v + 3]], C);
    });
    viticcio(apre > 1 ? [[a + 17, b + 9], [a + 21, b + 3], [a + 23, b - 8], [a + 27, b - 10], [a + 28, b - 2], [a + 26, b + 5]] : apre ? [[a + 17, b + 9], [a + 23, b + 2], [a + 23, b - 12], [a + 17, b - 20], [a + 9, b - 20]] : [[a + 17, b + 9], [a + 22, b + 5], [a + 25, b - 5 + gira], [a + 22, b - 13 + gira], [a + 18, b - 11 + gira], [a + 20, b - 7 + gira]], V, 3);
    if (!apre) foglia(a + 17, b + 11, 1);
  } },
  // Giardino, metà invernale: la civetta delle nevi. Al collo porta una fiala di luce fredda
  civetta: { rottami: ['#c4d2e4', '#ffffff', '#8cb8dc'], disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 21 + x, b = 31 + giu, B = '#f0f4fa', O = '#a4b4cc', L = '#ffffff', M = '#66789a', C = '#3a4866', y = b - 16 + gira;
    const ala = (d, c, l) => t.pezzo(C, p => {
      const z = apre > 1 ? [[7, -5], [19, -17], [22, -9], [20, -1], [15, 5], [9, 7]] : apre ? [[6, -6], [14, -20], [19, -16], [19, -6], [15, 3], [8, 7]] : [[6, -6], [11, 0], [12 + gira, 8], [8, 13], [6, 6]];
      p.poligono(z.map(([u, v]) => [a + u * d, b + v]), c); if (apre) for (const i of [2, 3, 4]) p.linea(a + d * 9, b - 2, a + z[i][0] * d * 0.93, b + z[i][1], l); for (const i of [2, 3]) p.rett(a + z[i][0] * d * 0.82, b + z[i][1] * 0.8, 2, 1, M);
    });
    ala(-1, O, M);
    for (const d of [-4, 3]) t.pezzo(NERO, p => { p.rett(a + d, 43, 4, 2, '#4c5670'); for (const e of [-1, 1, 3]) p.rett(a + d + e, 45, 1, 1, '#8c98b0'); });
    t.pezzo(C, p => {
      p.poligono([[a - 4, 38], [a + 5, 38], [a + 2, 44], [a - 3, 44]], O); p.ellisse(a, b + 1, 10, 12, B); p.poligono([[a - 10, b], [a - 8, b + 8], [a - 2, b + 13], [a + 3, b + 12], [a - 3, b + 8], [a - 6, b - 2]], O);
      for (const [u, v] of [[0, 1], [4, 3], [-2, 5], [2, 7], [6, 7], [-4, 1], [5, -1], [0, 10]]) p.rett(a + u, b + v, 2, 1, M);
    });
    ala(1, B, O);
    t.pezzo(C, p => {                         // la testa, larga e senza collo
      p.ellisse(a + 1, y, 11, 9, B); p.poligono([[a - 10, y], [a - 8, y + 6], [a - 3, y + 9], [a - 5, y + 3], [a - 6, y - 4]], O); p.rett(a - 2, y - 8, 7, 1, L); for (const [u, v] of [[-5, -5], [-2, -6], [1, -7], [5, -6], [-7, -2]]) p.rett(a + u, y + v, 2, 1, M);
      p.ellisse(a - 1, y + 1, 5, 5, L); p.ellisse(a + 7, y + 1, 4, 5, L);
    });
    t.pezzo(null, p => {
      if (chiusi) { p.rett(a - 3, y + 1, 4, 1, C); p.rett(a + 6, y + 1, 4, 1, C); }
      else for (const d of [-3, 5]) { p.rett(a + d, y, 4, 3, '#f0c43c'); p.rett(a + d + 2, y, 2, 3, NERO); p.rett(a + d + 2, y, 1, 1, '#ffffff'); }
      if (!chiusi) { p.linea(a - 5, y - 3, a + 1, y - 1, C, 1.5); p.linea(a + 10, y - 3, a + 5, y - 1, C, 1.5); }
      p.poligono([[a + 2, y + 1], [a + 5, y + 1], [a + 4, y + 6]], '#2a3450'); p.rett(a + 3, y + 1, 1, 2, '#66789a');
    });
    t.pezzo('#24406c', p => { p.linea(a - 5, b - 8, a + 2, b - 4, '#4a6a9c'); p.linea(a + 8, b - 8, a + 2, b - 4, '#4a6a9c'); const r = apre ? 4 : 3; p.rett(a + 1, b - 5, 3, 2, '#c8a868'); p.ellisse(a + 2, b + 0.5, r, r + 1, chiusi ? '#5a88b8' : '#7cc8f4'); p.rett(a + 1, b - 1, apre ? 3 : 2, apre ? 3 : 2, '#ffffff'); });
    if (apre) t.pezzo('#24406c', p => { for (const [u, v] of [[-8, -26], [12, -24], [17, 8], [-14, 10]].slice(0, apre * 2)) { p.rett(a + u - 1, b + v, 3, 1, '#bfe8fa'); p.rett(a + u, b + v - 1, 1, 3, '#bfe8fa'); } });
  } },
  // Pozzo: una sanguisuga che si alza a esse, gonfia di quello che ha preso. via: quanto si è svuotata
  sanguisuga: { morte: [{ x: -2, chiusi: true }, { x: -1, chiusi: true, via: 0.35 }, { chiusi: true, via: 0.75 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const C = '#4c2a44', O = '#2c1830', L = '#a4708c', R = '#b02a40', RL = '#f06a70', s = gira ? 1.5 : 0;
      const pose = { fermo: [[8, 42], [16, 42], [24, 38], [24, 30 + s / 2], [15, 24 + s / 2], [13, 15 + s], [20, 9 + s], [29, 13 + s]], dietro: [[9, 42], [17, 42], [23, 38], [20, 30], [11, 25], [7, 17], [11, 9], [20, 9]], scatto: [[4, 42], [10, 42], [15, 39], [17, 32], [16, 25], [20, 18], [27, 17], [34, 22]], giu: [[6, 43], [11, 43], [16, 42], [20, 43], [25, 43], [29, 42], [33, 43], [37, 43]] };
      const punti = pose[['fermo', 'dietro', 'scatto'][apre]].map(([u, v], i) => [(u + x) * (1 - via) + pose.giu[i][0] * via, (v + (i < 2 ? 0 : giu)) * (1 - via) + pose.giu[i][1] * via]);
      const curva = sinuosa(punti), n = curva.length, grosso = i => { const k = i / n; return (2.6 + Math.sin(Math.min(1, k * 1.25) * Math.PI) * 4) * (1 - via * 0.45) + (k > 0.75 ? 0.8 : 0); }, lato = i => { const [x0, y0] = curva[Math.max(0, i - 2)], [x1, y1] = curva[Math.min(n - 1, i + 2)], d = Math.hypot(x1 - x0, y1 - y0) || 1; return [(y1 - y0) / d, -(x1 - x0) / d]; };
      if (!via) t.pezzo('#24506e', p => { p.ellisse(14 + x, 44.5, 12, 1.6, '#2f6f96'); });
      t.pezzo(NERO, p => {
        p.ellisse(punti[0][0] - 1, 43.5, 4, 2.4, O);                                    // la ventosa che la tiene a terra
        curva.forEach(([X, Y], i) => p.ellisse(X, Y, grosso(i), grosso(i), O));
        curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i); p.ellisse(X + u, Y + v, r - 1.2, r - 1.2, C); });
        curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i); if (i % 6 === 0) p.linea(X - u * r * 0.7, Y - v * r * 0.7, X + u * r * 0.8, Y + v * r * 0.8, O); });          // gli anelli del corpo
        if (via < 0.7) curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i) * 0.7; if (i > n * 0.12 && i < n * 0.72) p.rett(X - u * r - 0.5, Y - v * r - 0.5, 2, 2, i % 6 === 0 ? '#701828' : R); });   // il sangue si vede da sotto la pelle
        curva.forEach(([X, Y], i) => { const [u, v] = lato(i), r = grosso(i) * 0.62; if (i % 12 > 2 && i % 12 < 9 && i > 5) p.rett(X + u * r, Y + v * r, i % 12 > 4 && i % 12 < 7 ? 2 : 1, 1, i % 12 === 5 ? '#f0d4e0' : L); });
      });
      const [X, Y] = curva[n - 1], [X0, Y0] = curva[n - 6], g = Math.atan2(Y - Y0, X - X0), P = (d, f) => [X + Math.cos(g) * d - Math.sin(g) * f, Y + Math.sin(g) * d + Math.cos(g) * f], r = chiusi ? 3 : 4.6 + apre * 0.8;
      t.pezzo(NERO, p => {                      // la bocca è una ventosa piena di denti
        const [u, v] = P(3, 0); p.ellisse(u, v, r, r, '#8a4a5c'); p.ellisse(u, v, r - 1.2, r - 1.2, '#5a1024'); if (!chiusi) { for (let i = 0; i < 6; i++) { const q = (i * 60 + 30) * Math.PI / 180; p.rett(u + Math.cos(q) * (r - 1.8) - 0.5, v + Math.sin(q) * (r - 1.8) - 0.5, 1, 1, '#fbf4e4'); } p.rett(u - 0.5, v - 0.5, 2, 2, RL); }
      });
      if (!chiusi) t.pezzo(null, p => { for (const [d, f] of [[-3, -4], [-6, -3.4]]) { const [u, v] = P(d, f); p.rett(u, v, 2, 2, '#ffd24a'); } });
      if (!via) t.pezzo(null, p => { const [u, v] = P(4, 0); if (apre !== 2) p.rett(u, v + r + 1 + gira * 3, 1, 2, RL); else for (const [d, e] of [[4, -5], [6, 1], [4, 6]]) p.rett(u + d, v + e, 2, 2, RL); });
    } },
  // Pozzo: la lanterna di chi era sceso a guardare. L'ha ripescata una mano d'acqua. via: quanto è caduta
  lanterna: { morte: [{ x: -2, chiusi: true }, { x: -1, chiusi: true, via: 0.3 }, { chiusi: true, via: 0.7 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }, { chiusi: true, via: 1 }],
    disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0, via = 0 }) {
      const A = '#3f86a4', AS = '#275a78', AL = '#8fd4e4', B = '#1a3a54', F = '#4c5a58', FS = '#2c3638', FL = '#94a89c', V = '#5a8a48', VS = '#34552a';
      const mano = [[25 + x + gira, 13 + giu], [20 + x, 9], [31 + x, 9]][apre], c = [mano[0] * (1 - via) + 26 * via, mano[1] + (via ? via * 8 : 0)], Y = c[1] + 7, l = c[0];
      const luce = chiusi ? ['#3c7468', '#5a9c88'] : apre ? ['#8cf4d8', '#ffffff'] : ['#5ad4b4', '#d4fff0'];
      t.pezzo(B, p => { p.ellisse(16, 44, 13 + via * 5, 2.2, AS); p.linea(6, 43, 13, 43, AL); p.linea(20, 45, 27, 45, A); });
      if (via < 0.7) {
        const alto = via * 14, br = sinuosa([[13, 45], [11 + gira, 36 + alto / 2], [9 + x / 2, 26 + alto], [11 + x * 0.7, 14 + giu + alto - (apre ? 4 : 0)], [mano[0] - 5, mano[1] - 6 + alto], [mano[0], mano[1] - 2 + alto]]);
        t.pezzo(B, p => { br.forEach(([u, v], i) => p.ellisse(u, v, 5 - i / br.length * 2.4, 5 - i / br.length * 2.4, AS)); br.forEach(([u, v], i) => p.ellisse(u + 1, v - 0.5, 3.8 - i / br.length * 2.2, 3.8 - i / br.length * 2.2, A)); br.forEach(([u, v], i) => { if (i % 9 < 5 && i > 6) p.rett(u + 1, v - 2, 1, 1, AL); }); });
      }
      const h = 17, cade = via > 0.6;
      if (!cade) t.pezzo(NERO, p => { for (let g = 180; g <= 360; g += 10) p.rett(l + Math.cos(g * Math.PI / 180) * 4, Y + Math.sin(g * Math.PI / 180) * 5, 1, 1, FL); });      // l'anello
      const lanterna = q => {
        q.pezzo(NERO, p => { p.poligono([[l - 7, Y + 5], [l - 3, Y], [l + 4, Y], [l + 8, Y + 5]], F); p.poligono([[l - 7, Y + 5], [l - 3, Y], [l - 1, Y], [l - 3, Y + 5]], FS); p.linea(l + 1, Y + 1, l + 5, Y + 4, FL); });
        q.pezzo(NERO, p => {
          p.rett(l - 6, Y + 6, 14, h - 4, luce[0]); p.poligono([[l + 1, Y + 7], [l + 5, Y + 12], [l + 4, Y + 17], [l - 2, Y + 17], [l - 3, Y + 12]], luce[1]);
          if (!chiusi) { p.rett(l - 1, Y + 12, 1, 3, '#174038'); p.rett(l + 3, Y + 12, 1, 3, '#174038'); } else if (!cade) { p.rett(l - 2, Y + 13, 3, 1, '#174038'); p.rett(l + 2, Y + 13, 3, 1, '#174038'); }
          for (const d of [-6, 7]) p.rett(l + d, Y + 6, 1, h - 4, F); for (const d of [-4, 5]) p.rett(l + d, Y + 6, 1, 3, F);
        });
        q.pezzo(NERO, p => { p.rett(l - 8, Y + h + 2, 18, 3, F); p.rett(l - 8, Y + h + 2, 6, 3, FS); p.rett(l, Y + h + 2, 8, 1, FL); });
        q.pezzo(NERO, p => { for (const [d, e, z] of [[-8, 4, 14 + gira], [-6, 4, 6], [-3, 4, 3], [6, 4, 4]]) { p.rett(l + d, Y + e, 2, z, V); p.rett(l + d, Y + e + z - 2, 1, 2, VS); } p.poligono([[l - 8, Y + 5], [l - 4, Y + 1], [l, Y + 1], [l + 1, Y + 3], [l - 3, Y + 5]], V); p.rett(l - 5, Y + 2, 3, 1, '#9cc468'); p.rett(l + 2, Y + h + 1, 6, 1, VS); });       // le alghe
      };
      if (cade) { const z = new Tela(LATO, LATO); lanterna(z); t.incolla(z.ruotata(78, l, Y + 11, 0, 38 - Y - 11)); }
      else lanterna(t);
      if (via < 0.6) t.pezzo(B, p => { for (const [d, e] of [[-3, -2], [0, -3], [3, -2]]) { p.linea(l + d, Y - 7 + e, l + d + 1, Y - 4, A, 2); p.rett(l + d, Y - 7 + e, 1, 2, AL); } });       // le dita
      if (apre) t.pezzo(null, p => { for (const [d, e, w, k] of [[-13, 10, 3, 1], [13, 10, 3, 1], [-11, 2, 2, 2], [12, 2, 2, 2]].slice(0, apre * 2)) p.rett(l + d, Y + e, w, k, '#8cf4d8'); });
      if (!via) t.pezzo(null, p => { p.rett(l + 1, 40 + gira * 2, 1, 2, AL); p.rett(5, 30 - gira * 3, 2, 2, AL); });
    } },
});

function unisci(lato, anim) {
  const foglio = new Tela(lato * 6, lato * 4);
  ['fermo', 'attacco', 'colpito', 'morte'].forEach((a, r) => anim[a].forEach((f, c) => foglio.incolla(f.t || f, c * lato, r * lato)));
  return foglio;
}
const salvaFoglio = (nome, lato, anim) => salva(nome, unisci(lato, anim));
function foglioDi(nome) {
  const s = STILI[nome], modo = nome === 'mangiafuoco' ? conFiato : nome === 'guardastelle' ? conTromba : s.scudone ? conScudo(s.scudone.bara ? 42 : 39) : s.impugna || MODI[s.arma];
  if (nome === 'riflesso') return unisci(s.lato, conSpecchio());
  return unisci(latoDi(nome), { ...modo(nome), colpito: colpito(nome), morte: (s.ossa ? crollo : s.fantasma ? svanisce : s.cavallo ? siAccascia : s.vetro ? frantuma : caduta)(nome) });
}
for (const chi in PELO) salvaFoglio(chi, LATO, conZampe(chi));
for (const chi in BRANCO) salvaFoglio(chi, LATO, inBranco(chi));
for (const nome in MACCHINE) salvaFoglio(nome, MACCHINE[nome].lato || LATO, sbuffa(nome));
salvaFoglio('astronoma-trono', STILI.astronoma.lato, conTrono());
for (const nome in STILI) salva(nome, foglioDi(nome));

// Il gear: per ogni pezzo e livello i suoi tre strati, uno accanto all'altro. Chi lo porta si riconosce dal nome del suo foglio
for (const [id, slot] of Object.entries(ASPETTO.gear)) for (const tipo of ['arma', 'armatura']) for (const [pezzo, fogli] of Object.entries(slot[tipo])) fogli.forEach((foglio, livello) => {
  const nome = path.basename(ASPETTO.unita[id].foglio, '.png'), lato = latoDi(nome), t = new Tela(lato * 18, lato * 4);
  veste = VESTITI[nome][pezzo][livello];
  STRATI[tipo].forEach((n, i) => { strato = n; t.incolla(foglioDi(nome), i * lato * 6, 0); });
  strato = veste = null;
  salva(foglio.replace(/^segnaposto\/|\.png$/g, ''), t);
});

/* ---------------------------------------------------------------------
   Sfondo della Cripta: tre strati, più larghi dello schermo per potersi spostare
   --------------------------------------------------------------------- */
const LARGO = 680, ALTO = 262, PAVIMENTO = 186;
const FONDO = 450;            // il pavimento scende più in basso: in verticale se ne vede di più
/* La stanza continua oltre le misure base, perché sugli schermi più lunghi se ne vede un pezzo in più:
   SOPRA pixel di parete in alto e LATO per parte. Le coordinate dei disegni restano quelle della stanza. */
const SOPRA = 408, LATO_STANZA = 400, SINISTRA = -LATO_STANZA, TUTTA = LARGO + LATO_STANZA * 2;
class Parete extends Tela {
  constructor(l, a, lato = LATO_STANZA) { super(l + lato * 2, a + SOPRA); this.lato = lato; }
  punto(x, y, c) { super.punto(Math.round(x) + this.lato, Math.round(y) + SOPRA, c); }
}
let seme = 7;
const caso = n => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return (seme >> 8) % n; };

function muro(t, x, y, l, a, colori, giunto, alto = 12, largo = 26) {
  t.rett(x, y, l, a, giunto);
  for (let r = 0; r * alto < a; r++)
    for (let i = -1; i * largo < l + largo; i++) {
      const bx = i * largo + (r % 2 ? largo / 2 : 0) + 1, by = r * alto + 1, c = colori[caso(colori.length)];
      const da = Math.max(0, bx), fin = Math.min(l, bx + largo - 2), h = Math.min(alto - 2, a - by);
      if (fin <= da) continue;
      t.rett(x + da, y + by, fin - da, h, c[0]);
      t.rett(x + da, y + by, fin - da, 1, c[1]);
      if (!caso(5)) t.rett(x + da + caso(Math.max(1, fin - da - 4)), y + by + 3, 3, 2, giunto);
    }
}
function arcoVuoto(t, cx, base, r, alto, c) {
  t.rett(cx - r, base - alto, r * 2, alto, c);
  t.ellisse(cx - 0.5, base - alto, r, r, c);
}

{ // 1. Lontano: la parete di fondo, con le navate che si perdono nel buio
  const t = new Parete(LARGO, ALTO);
  muro(t, SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, [['#666a80', '#777c93'], ['#5f6378', '#70758b'], ['#6d7188', '#7e839b']], '#434659');
  for (const cx of [-148, 90, 590, 828]) {
    arcoVuoto(t, cx, PAVIMENTO, 56, 78, '#868ba6');
    arcoVuoto(t, cx, PAVIMENTO, 50, 78, '#20233a');
    arcoVuoto(t, cx, PAVIMENTO, 34, 58, '#2c3050');
    arcoVuoto(t, cx, PAVIMENTO, 30, 58, '#171929');
    for (const dx of [-13, 5]) {              // finestre sbarrate: l'unica luce fredda
      t.rett(cx + dx, PAVIMENTO - 78, 8, 26, '#7f93c4');
      t.rett(cx + dx + 1, PAVIMENTO - 80, 6, 2, '#7f93c4');
      t.rett(cx + dx, PAVIMENTO - 66, 8, 1, '#171929');
      t.rett(cx + dx + 3, PAVIMENTO - 80, 2, 28, '#171929');
    }
  }
  for (const y of [-34, -214, -394]) {        // più in alto: una cornice di pietra e una fila di finestre sbarrate, a ogni piano
    t.rett(SINISTRA, y, TUTTA, 12, '#868ba6'); t.rett(SINISTRA, y, TUTTA, 2, '#a5a9c0'); t.rett(SINISTRA, y + 10, TUTTA, 2, '#434659');
    for (const cx of [-148, -20, 90, 218, 340, 462, 590, 718, 828]) {
      arcoVuoto(t, cx, y - 34, 19, 58, '#868ba6'); arcoVuoto(t, cx, y - 34, 14, 58, '#20233a'); arcoVuoto(t, cx, y - 38, 9, 50, '#7f93c4');
      t.rett(cx - 23, y - 34, 46, 5, '#868ba6');
      for (const dx of [-5, 3]) t.rett(cx + dx, y - 100, 2, 62, '#20233a');
      t.rett(cx - 9, y - 66, 18, 2, '#20233a');
    }
  }
  salva('sfondo-lontano', t);
}

{ // 2. Medio: pilastri, sarcofagi e pavimento, dove stanno i personaggi
  const t = new Parete(LARGO, FONDO);
  const PIETRA = [['#8a8da4', '#a3a7bd'], ['#82859c', '#9b9fb5'], ['#9194ab', '#aaaec4']];
  for (const x of [-48, 196, 440, 684]) {
    muro(t, x + 4, -416, 36, PAVIMENTO + 416, PIETRA, '#565970', 16, 24);
    t.rett(x + 4, -SOPRA, 6, PAVIMENTO + SOPRA, '#666980');
    t.rett(x + 37, -SOPRA, 3, PAVIMENTO + SOPRA, '#b9bdd2');
    for (const [y, m] of [[PAVIMENTO - 10, 4], [PAVIMENTO - 16, 1], [30, 4], [24, 1], [-150, 4], [-156, 1], [-330, 4], [-336, 1]]) {
      t.rett(x + 4 - m, y, 36 + m * 2, 10, '#9699b0');
      t.rett(x + 4 - m, y, 36 + m * 2, 2, '#c0c4d8');
      t.rett(x + 4 - m, y + 8, 36 + m * 2, 2, '#5f6279');
    }
  }
  // Pavimento: file di lastre sempre più alte, con le fughe verso il centro
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#474a5e');
  t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#a5a9be');
  let y = PAVIMENTO + 3;
  [9, 12, 15, 18, 22, 26, 30, 34, 38, 42, 46].forEach((h, r) => {
    const verso = yy => 1 + (yy - PAVIMENTO) / 90;
    for (let i = -18; i < 19; i++) {
      const passo = 48, sf = r % 2 ? passo / 2 : 0, c = [['#7b7d92', '#8f92a8'], ['#737589', '#878a9f'], ['#828499', '#969ab0']][caso(3)];
      const a = i * passo + sf, b = a + passo - 2;
      t.poligono([[340 + a * verso(y), y], [340 + b * verso(y), y], [340 + b * verso(y + h - 1), y + h - 1], [340 + a * verso(y + h - 1), y + h - 1]], c[0]);
      t.rett(Math.round(340 + a * verso(y)), y, Math.floor((b - a) * verso(y)), 1, c[1]);
      if (!caso(4)) t.linea(340 + (a + 14) * verso(y), y + 2, 340 + (a + 20) * verso(y), y + h - 3, '#474a5e');
    }
    y += h;
  });
  for (const x of [22, 556]) {                // sarcofagi
    t.rett(x, PAVIMENTO - 22, 100, 26, '#575c7e');
    t.rett(x + 4, PAVIMENTO - 16, 92, 16, '#484c6b');
    for (let i = 0; i < 5; i++) { t.rett(x + 10 + i * 17, PAVIMENTO - 14, 11, 12, '#5d6285'); t.rett(x + 14 + i * 17, PAVIMENTO - 12, 3, 8, '#3a3d59'); }
    t.rett(x - 4, PAVIMENTO - 30, 108, 9, '#7a80a5');
    t.rett(x - 4, PAVIMENTO - 30, 108, 2, '#9ba1c5');
    t.rett(x - 4, PAVIMENTO - 23, 108, 2, '#41455f');
    t.rett(x, PAVIMENTO + 4, 100, 3, '#2a2c42');
  }
  const osso = { b: '#d6d2bd', o: '#8f8b7c', n: '#1b1928' };
  const cranio = ['.bbbb.', 'bbbbbb', 'bnbbnb', 'bbnbbo', '.bobo.'];
  for (const [x, yy] of [[60, PAVIMENTO - 35], [68, PAVIMENTO - 35], [64, PAVIMENTO - 40], [620, PAVIMENTO - 35], [262, PAVIMENTO + 2]]) t.scritta(x, yy, cranio, osso);
  for (const x of [272, 392]) {               // stendardi strappati
    t.rett(x - 2, 40, 26, 2, '#8a6a46');
    t.poligono([[x, 42], [x + 21, 42], [x + 21, 104], [x + 15, 96], [x + 10, 110], [x + 5, 98], [x, 106]], '#7a3a4c');
    t.rett(x, 42, 3, 58, '#58293c');
    t.poligono([[x + 11, 56], [x + 16, 64], [x + 11, 72], [x + 6, 64]], '#c79a5a');
  }
  t.rett(336, 122, 8, 4, '#a8794a');          // il braccio della torcia
  t.rett(338, 104, 4, 20, '#6e4a30');
  t.rett(335, 102, 10, 4, '#b58a55');
  salva('sfondo-medio', t);
}

{ // 3. Vicino: sagome scure in primo piano, davanti a tutti
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#1b1d2e', L = '#2d3049';
  for (const [x, l] of [[0, 34], [LARGO - 14, 34]]) {
    t.rett(x, -SOPRA, l, ALTO + SOPRA, S);
    t.rett(x === 0 ? l - 3 : x, -SOPRA, 3, ALTO + SOPRA, L);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 48, S);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 2, L);
  }
  for (const [x, a] of [[78, 74], [140, 40], [566, 58], [628, 84]])
    for (let y = -SOPRA; y < a; y += 8) { t.rett(x, y, 5, 7, S); t.rett(x + 2, y + 2, 1, 3, L); t.rett(x + 2, y + 6, 1, 3, S); }
  t.poligono([[34, 262], [40, 246], [54, 240], [66, 250], [78, 252], [88, 262]], S);
  t.poligono([[606, 262], [616, 250], [634, 246], [642, 236], [666, 240], [672, 262]], S);
  t.linea(41, 246, 54, 240, L); t.linea(643, 237, 665, 241, L);
  salva('sfondo-vicino', t);
}

/* ---------------------------------------------------------------------
   Sfondo della Fucina: stessi tre strati, stesse misure, stesso punto per la fiamma (qui è la bocca del forno)
   --------------------------------------------------------------------- */
const LAVA = ['#d9542b', '#f79a3a', '#ffe08a'];
{ // 1. Lontano: mattoni scuri, tubi e due colate di metallo fuso
  const t = new Parete(LARGO, ALTO);
  muro(t, SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, [['#6f5f62', '#807074'], ['#665659', '#776669'], ['#77676a', '#89787c']], '#463a40');
  for (const cx of [-148, 90, 590, 828]) {
    t.rett(cx - 48, 40, 96, PAVIMENTO - 40, '#8a7a80');
    t.rett(cx - 43, 45, 86, PAVIMENTO - 45, '#241a22');
    t.rett(cx - 14, 45, 28, 14, '#7d7580'); t.rett(cx - 18, 56, 36, 6, '#a59aa4');
    t.rett(cx - 9, 62, 18, PAVIMENTO - 62, LAVA[0]); t.rett(cx - 6, 62, 12, PAVIMENTO - 62, LAVA[1]); t.rett(cx - 2, 62, 4, PAVIMENTO - 62, LAVA[2]);
    t.rett(cx - 34, PAVIMENTO - 14, 68, 14, LAVA[0]); t.rett(cx - 28, PAVIMENTO - 14, 56, 4, LAVA[1]);
    for (const dx of [-36, 28]) t.rett(cx + dx, 45, 8, PAVIMENTO - 59, '#3a2c36');
  }
  for (const [y, a] of [[14, 12], [30, 7], [-170, 12], [-350, 12]]) {
    t.rett(SINISTRA, y, TUTTA, a, '#8a6f5c'); t.rett(SINISTRA, y, TUTTA, 2, '#b99b80'); t.rett(SINISTRA, y + a - 2, TUTTA, 2, '#57443c');
    for (let x = 30 + y - 440; x < LARGO + LATO_STANZA; x += 88) { t.rett(x, y - 2, 6, a + 4, '#a58a74'); t.rett(x + 5, y - 2, 1, a + 4, '#57443c'); }
  }
  for (const y of [-60, -240])                // più in alto: grate da cui si vede il fuoco dei piani di sopra
    for (const cx of [-148, 90, 218, 462, 590, 828]) {
      t.rett(cx - 30, y - 46, 60, 46, '#8a7a80'); t.rett(cx - 26, y - 42, 52, 38, '#241a22');
      t.rett(cx - 26, y - 14, 52, 10, LAVA[0]); t.rett(cx - 26, y - 8, 52, 4, LAVA[1]);
      for (let x = cx - 22; x < cx + 24; x += 10) t.rett(x, y - 42, 4, 38, '#5a4f5c');
    }
  salva('sfondo-lontano-fucina', t);
}
{ // 2. Medio: colonne di ferro, il grande forno al centro, incudini, pavimento di piastre
  const t = new Parete(LARGO, FONDO);
  for (const x of [-48, 196, 440, 684]) {
    t.rett(x + 4, -SOPRA, 36, PAVIMENTO + SOPRA, '#77707e'); t.rett(x + 4, -SOPRA, 7, PAVIMENTO + SOPRA, '#544e5c'); t.rett(x + 36, -SOPRA, 4, PAVIMENTO + SOPRA, '#a59eae');
    for (let y = 12 - 34 * 12; y < PAVIMENTO; y += 34) { t.rett(x, y, 44, 7, '#8f8796'); t.rett(x, y, 44, 1, '#b6aebe'); for (const d of [5, 20, 35]) t.rett(x + d, y + 3, 2, 2, '#4a4452'); }
    t.rett(x - 4, PAVIMENTO - 10, 52, 10, '#8f8796'); t.rett(x - 4, PAVIMENTO - 10, 52, 2, '#b6aebe');
  }
  // il forno: la fiamma animata sta dentro alla bocca
  t.poligono([[286, PAVIMENTO], [286, 66], [308, 40], [372, 40], [394, 66], [394, PAVIMENTO]], '#6a4a48');
  t.rett(286, 66, 8, PAVIMENTO - 66, '#4a3236'); t.rett(388, 66, 6, PAVIMENTO - 66, '#97706a');
  t.rett(322, -SOPRA, 36, 40 + SOPRA, '#5a4f5c'); t.rett(322, -SOPRA, 6, 40 + SOPRA, '#443b48'); t.rett(354, -SOPRA, 4, 40 + SOPRA, '#8a7c88');
  for (const y of [-40, -180, -320]) { t.rett(318, y, 44, 7, '#8f8796'); t.rett(318, y, 44, 1, '#b6aebe'); }
  arcoVuoto(t, 340, 126, 27, 22, '#a58a74'); arcoVuoto(t, 340, 126, 23, 22, '#2a1418');
  t.poligono([[319, 126], [323, 116], [329, 120], [334, 112], [341, 118], [348, 111], [353, 119], [358, 115], [361, 126]], LAVA[0]);
  t.poligono([[325, 126], [331, 120], [340, 122], [349, 118], [355, 126]], LAVA[1]);
  for (const y of [66, 126]) { t.rett(282, y, 116, 7, '#8f8796'); t.rett(282, y, 116, 1, '#b6aebe'); for (let x = 288; x < 396; x += 14) t.rett(x, y + 3, 2, 2, '#4a4452'); }
  t.rett(306, 144, 68, 20, '#2a1418'); for (let x = 310; x < 372; x += 8) { t.rett(x, 146, 5, 16, LAVA[0]); t.rett(x, 154, 5, 8, LAVA[1]); }

  const LASTRA = ['#75707c', '#6d6874', '#7e7885'];
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#3f3a46');
  let y = PAVIMENTO + 2, r = 0;
  while (y < FONDO) {                         // piastre di ferro in prospettiva, con i bulloni; alcune fughe sono di metallo fuso
    const h = 8 + r * 4, l = 62 + r * 14, k = r % 2 ? 0.5 : 0;
    for (let i = -13; i <= 13; i++) {
      const g = v => 340 + (v + k) * l, s = v => 340 + (v + k) * (l + 14);
      t.poligono([[g(i) + 1, y], [g(i + 1) - 1, y], [s(i + 1) - 1, y + h - 2], [s(i) + 1, y + h - 2]], LASTRA[caso(3)]);
      t.linea(g(i) + 1, y, g(i + 1) - 1, y, '#938c9a');
      if (r > 1) for (const d of [6, l - 8]) t.rett(g(i) + d, y + 3, 2, 2, '#4a4452');
    }
    if (r === 0 || r === 5) { t.rett(SINISTRA, y + h - 2, TUTTA, 2, LAVA[0]); for (let x = SINISTRA + caso(30); x < LARGO + LATO_STANZA; x += 24 + caso(40)) t.rett(x, y + h - 2, 10 + caso(12), 1, LAVA[2]); }
    y += h; r++;
  }
  for (const x of [40, 566]) {                // incudini su un ceppo
    t.rett(x + 14, PAVIMENTO - 14, 36, 20, '#5a4030'); t.rett(x + 14, PAVIMENTO - 14, 36, 2, '#8a6a4a'); t.rett(x + 14, PAVIMENTO - 3, 36, 2, '#8f8796');
    t.poligono([[x, PAVIMENTO - 32], [x + 60, PAVIMENTO - 32], [x + 60, PAVIMENTO - 25], [x + 42, PAVIMENTO - 23], [x + 46, PAVIMENTO - 14], [x + 18, PAVIMENTO - 14], [x + 22, PAVIMENTO - 23], [x + 12, PAVIMENTO - 25]], '#6a6478');
    t.rett(x + 2, PAVIMENTO - 32, 58, 2, '#a59eae');
    t.rett(x + 26, PAVIMENTO - 35, 18, 3, LAVA[1]);
  }
  for (const x of [262, 404]) {               // catene con il gancio
    for (let q = -406; q < 70; q += 7) { t.rett(x, q, 4, 6, '#8a7c88'); t.rett(x + 1, q + 2, 2, 2, '#3a2c36'); }
    t.poligono([[x - 3, 70], [x + 6, 70], [x + 8, 80], [x + 3, 85], [x - 4, 81], [x, 80], [x + 3, 80], [x + 3, 75], [x - 3, 74]], '#a59eae');
  }
  salva('sfondo-medio-fucina', t);
}
{ // 3. Vicino: sagome di tubi, ingranaggi e catene
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#241a24', L = '#4a3036';
  const ruota = (cx, cy, r) => {
    for (let g = 0; g < 360; g += 30) { const c = Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180); t.linea(cx + c * r, cy + d * r, cx + c * (r + 6), cy + d * (r + 6), S, 8); }
    t.ellisse(cx, cy, r, r, S); t.ellisse(cx, cy, r - 7, r - 7, L); t.ellisse(cx, cy, r - 9, r - 9, S); t.ellisse(cx, cy, 5, 5, L);
  };
  for (const [x, l] of [[0, 30], [LARGO - 10, 30]]) { t.rett(x, -SOPRA, l, ALTO + SOPRA, S); t.rett(x ? x : l - 3, -SOPRA, 3, ALTO + SOPRA, L); for (let y = 200; y > -SOPRA; y -= 80) t.rett(x ? x - 4 : 0, y, l + 4, 10, S); }
  ruota(26, 246, 30); ruota(676, 240, 34); ruota(70, 262, 18); ruota(628, 262, 16);
  for (const [x, a] of [[92, 66], [150, 36], [560, 48], [612, 78]]) for (let y = -SOPRA; y < a; y += 8) { t.rett(x, y, 5, 7, S); t.rett(x + 2, y + 2, 1, 3, L); }
  salva('sfondo-vicino-fucina', t);
}

/* ---------------------------------------------------------------------
   Sfondo dell'Arena: mezzogiorno, il cielo aperto e gli spalti pieni. Il pubblico non ha volto
   --------------------------------------------------------------------- */
const CALCE = ['#d9b98e', '#b98f68', '#f0d8ac', '#8a6248'];       // pietra al sole: piena, in ombra, in luce, giunti
const FOLLA = ['#8f6c74', '#9c7a7e', '#80667a', '#a4827c', '#767086', '#987462'];
// Una persona sugli spalti, solo la sagoma. alza: 0 seduta, 1 un braccio, 2 tutti e due, 3 sventola un fazzoletto
function spettatore(t, x, y, c, alza) {
  t.rett(x - 3, y - 5, 7, 7, c); t.rett(x - 4, y - 3, 9, 5, c);
  t.ellisse(x, y - 9, 3, 3, c);
  if (alza) t.linea(x + 4, y - 4, x + 6, y - 12, c, 2);
  if (alza === 2) t.linea(x - 4, y - 4, x - 6, y - 12, c, 2);
  if (alza === 3) t.rett(x + 6, y - 15, 5, 4, ['#d8574a', '#f4ead0', '#4a86b8'][caso(3)]);
}
{ // 1. Lontano: cielo, nuvole dal bordo netto, l'anello di archi in cima e le gradinate
  const t = new Parete(LARGO, ALTO), [P, O, L, G] = CALCE;
  t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, '#7fc0e4');
  t.rett(SINISTRA, -300, TUTTA, 160, '#9ad2ec');
  for (const [cx, cy, m] of [[-300, -330, 1], [-90, -262, 0.8], [130, -352, 1.1], [330, -270, 0.9], [560, -336, 1], [800, -276, 1.1], [980, -350, 0.8]]) {
    for (const [dx, dy, rx, ry] of [[-34, 4, 26, 9], [0, 0, 32, 15], [34, 5, 28, 9]]) t.ellisse(cx + dx * m, cy + dy * m, rx * m, ry * m, '#d2ecf4');
    for (const [dx, dy, rx, ry] of [[-6, -4, 24, 9], [28, 1, 18, 6]]) t.ellisse(cx + dx * m, cy + dy * m, rx * m, ry * m, '#ffffff');
  }
  t.rett(SINISTRA, -196, TUTTA, 76, P); t.rett(SINISTRA, -200, TUTTA, 6, L); t.rett(SINISTRA, -194, TUTTA, 2, O); t.rett(SINISTRA, -128, TUTTA, 8, O);
  for (let x = SINISTRA + 24; x < LARGO + LATO_STANZA; x += 48) {
    arcoVuoto(t, x, -134, 15, 34, O); arcoVuoto(t, x, -134, 12, 34, '#6a4a48');
    t.rett(x + 21, -190, 6, 60, L); t.rett(x + 21, -190, 1, 60, O);
  }
  for (let x = SINISTRA + 48, i = 0; x < LARGO + LATO_STANZA; x += 96, i++) {   // bandiere in cima
    t.rett(x, -238, 2, 40, '#8a5a3a');
    t.poligono([[x + 2, -238], [x + 30, -231], [x + 2, -222]], ['#c8443c', '#e8b84a', '#3f7aa8'][i % 3]);
  }
  for (let r = 0; r < 19; r++) {              // gradini, e su ogni gradino la gente
    const y = -120 + r * 14;
    t.rett(SINISTRA, y, TUTTA, 14, r % 2 ? P : '#cfae84'); t.rett(SINISTRA, y, TUTTA, 2, L); t.rett(SINISTRA, y + 12, TUTTA, 2, O);
  }
  for (let r = 0; r < 19; r++)
    for (let x = SINISTRA + (r % 2) * 6; x < LARGO + LATO_STANZA; x += 13) {
      if (!caso(9)) continue;
      const k = caso(14);
      spettatore(t, x + caso(4), -108 + r * 14, FOLLA[caso(FOLLA.length)], k > 3 ? 0 : k);
    }
  for (const cx of [-250, 90, 590, 930]) {    // le scale che dividono i settori
    t.rett(cx - 13, -120, 26, 266, P); t.rett(cx - 13, -120, 3, 266, O); t.rett(cx + 10, -120, 3, 266, L);
    for (let y = -116; y < 146; y += 7) t.rett(cx - 10, y, 20, 2, O);
  }
  salva('sfondo-lontano-arena', t);
}
{ // 2. Medio: il muro della pista con la grata, i drappi, le colonne con il tendone, la sabbia
  const t = new Parete(LARGO, FONDO), [P, O, L, G] = CALCE, MURO = [['#c99a70', '#e0b88a'], ['#c0916a', '#d8ae82'], ['#d0a278', '#e8c294']];
  // la prima fila, appena sopra al muro
  for (let x = SINISTRA + 5; x < LARGO + LATO_STANZA; x += 15) if (Math.abs(x - 262) > 13 && Math.abs(x - 340) > 44) { const k = caso(7); spettatore(t, x + caso(4), 110, ['#5a4256', '#66485a', '#54465e'][caso(3)], k > 3 ? 0 : k); }
  t.ellisse(262, 98, 4, 4, '#8a5a34'); t.ellisse(262, 100, 3, 3, '#eec39a'); t.rett(258, 104, 9, 8, '#5fa04a');   // un bambino, l'unico con una faccia: saluta
  t.punto(261, 100, NERO); t.punto(264, 100, NERO); t.linea(267, 104, 271, 95, '#eec39a', 2); t.linea(257, 104, 254, 109, '#eec39a', 2);
  muro(t, SINISTRA, 114, TUTTA, PAVIMENTO - 114, MURO, G, 12, 30);
  t.rett(SINISTRA, 108, TUTTA, 8, L); t.rett(SINISTRA, 114, TUTTA, 2, O); t.rett(SINISTRA, PAVIMENTO - 8, TUTTA, 8, O); t.rett(SINISTRA, PAVIMENTO - 8, TUTTA, 2, P);
  // la porta dei gladiatori, sotto al palco d'onore
  t.rett(290, 84, 100, PAVIMENTO - 84, P); t.rett(290, 84, 6, PAVIMENTO - 84, O); t.rett(385, 84, 5, PAVIMENTO - 84, L);
  t.rett(284, 78, 112, 8, L); t.rett(284, 84, 112, 2, O);
  arcoVuoto(t, 340, PAVIMENTO, 33, 44, L); arcoVuoto(t, 340, PAVIMENTO, 28, 44, '#3a2830');
  for (let x = 316; x < 366; x += 8) t.rett(x, 119, 3, PAVIMENTO - 119, '#7a6a72');
  for (let y = 130; y < PAVIMENTO; y += 12) t.rett(312, y, 56, 3, '#8d7c82');
  t.poligono([[298, 52], [382, 52], [392, 66], [288, 66]], '#b8383c'); for (let x = 288, i = 0; x < 392; x += 13, i++) t.poligono([[x, 66], [x + 13, 66], [x + 7, 74]], i % 2 ? '#f0d8ac' : '#b8383c');
  t.rett(292, 66, 3, 14, '#8a5a3a'); t.rett(385, 66, 3, 14, '#8a5a3a');
  for (const x of [-48, 196, 440, 684]) {     // colonne: in cima reggono il tendone a strisce
    t.rett(x + 8, -150, 24, PAVIMENTO + 150, P); t.rett(x + 8, -150, 5, PAVIMENTO + 150, O); t.rett(x + 27, -150, 5, PAVIMENTO + 150, L);
    for (const dx of [16, 21]) t.rett(x + dx, -140, 1, PAVIMENTO + 120, O);
    for (const [y, a] of [[PAVIMENTO - 12, 12], [-160, 10]]) { t.rett(x + 2, y, 36, a, P); t.rett(x + 2, y, 36, 2, L); t.rett(x + 2, y + a - 2, 36, 2, O); }
  }
  for (const x of [-132, 104, 548, 784]) {    // drappi con la maschera che ride
    t.rett(x - 3, 118, 34, 3, '#8a5a3a');
    t.poligono([[x, 121], [x + 27, 121], [x + 27, 168], [x + 14, 176], [x, 168]], '#b8383c'); t.rett(x, 121, 4, 48, '#862a34');
    t.ellisse(x + 14, 143, 8, 9, '#f0d8ac'); t.rett(x + 10, 140, 2, 3, '#862a34'); t.rett(x + 17, 140, 2, 3, '#862a34'); t.poligono([[x + 9, 146], [x + 19, 146], [x + 14, 151]], '#862a34');
  }
  // La sabbia: strisce larghe, segni di passi e qualche sasso
  const SABBIA = ['#e3bf84', '#dab478', '#ebcb94'];
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, SABBIA[0]);
  t.rett(SINISTRA, PAVIMENTO, TUTTA, 6, '#b98f5c');              // l'ombra corta del muro: il sole è alto
  for (let i = 0; i < 90; i++) { const x = SINISTRA + caso(TUTTA), y = PAVIMENTO + 10 + caso(FONDO - PAVIMENTO - 14), l = 30 + caso(80); t.rett(x, y, l, 2, SABBIA[1 + caso(2)]); t.rett(x + 6, y + 2, l - 14, 1, SABBIA[1 + caso(2)]); }
  for (let i = 0; i < 130; i++) { const x = SINISTRA + caso(TUTTA), y = PAVIMENTO + 9 + caso(FONDO - PAVIMENTO - 12); t.rett(x, y, 3, 2, '#c89c62'); t.rett(x, y + 2, 3, 1, '#f4dcae'); }
  for (let i = 0; i < 34; i++) { const x = SINISTRA + caso(TUTTA), y = PAVIMENTO + 9 + caso(FONDO - PAVIMENTO - 12); t.rett(x, y, 4, 3, '#a07e62'); t.rett(x, y, 3, 1, '#d2b494'); }
  for (let i = 0; i < 40; i++) t.rett(SINISTRA + caso(TUTTA), PAVIMENTO + 8 + caso(FONDO - PAVIMENTO - 10), 3, 2, ['#d8574a', '#f4ead0', '#d8574a'][caso(3)]);   // petali lanciati dagli spalti
  salva('sfondo-medio-arena', t);
}
{ // 3. Vicino: i pali della porta da cui si entra e le teste di chi guarda da vicino
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#4a2c30', L = '#7a4a40';
  for (const [x, l] of [[0, 28], [LARGO - 8, 28]]) { t.rett(x, -SOPRA, l, ALTO + SOPRA, S); t.rett(x ? x : l - 3, -SOPRA, 3, ALTO + SOPRA, L); for (let y = 190; y > -SOPRA; y -= 96) { t.rett(x ? x - 4 : 0, y, l + 4, 9, S); t.rett(x ? x - 4 : 0, y, l + 4, 2, L); } }
  for (const [x, y, r, k] of [[22, 250, 15, 0], [58, 256, 12, 1], [94, 262, 11, 0], [606, 262, 11, 0], [642, 255, 13, 1], [680, 249, 15, 0]]) {
    t.ellisse(x, y - r, r * 0.62, r * 0.66, S); t.ellisse(x, y + r * 0.6, r * 1.15, r, S);
    if (k) { t.linea(x + r, y, x + r + 4, y - r * 2, S, 4); t.rett(x + r + 1, y - r * 2 - 4, 7, 6, S); }
  }
  salva('sfondo-vicino-arena', t);
}

/* ---------------------------------------------------------------------
   Sfondo del Castello di vetro: una sala piena di luce. Nelle vetrate c'è gente qualunque
   --------------------------------------------------------------------- */
const PIOMBO = '#4c5a74', CIELO = ['#dff2ee', '#cfe9ec', '#eef7ea'];
// Chi sta nelle vetrate: nessun re e nessun santo. cosa: ciò che tiene in mano
const GENTE = {
  contadino: { veste: '#8fb060', ombra: '#6c8c48', capo: '#e0b45a', cosa: 'rapa' },
  madre:     { veste: '#d8806c', ombra: '#b05c50', capo: '#7a4a38', gonna: true, cosa: 'bimbo' },
  vecchio:   { veste: '#7c98c0', ombra: '#58749c', capo: '#eeeae0', barba: true, cosa: 'bastone' },
  fornaia:   { veste: '#e8dcc0', ombra: '#c0ae8c', capo: '#c05c48', gonna: true, cosa: 'pane' },
  pescatore: { veste: '#5ca4a0', ombra: '#3f7f80', capo: '#d8a04c', cosa: 'pesce' },
  bambina:   { veste: '#e8b04c', ombra: '#c0883c', capo: '#a4583c', gonna: true, piccola: true, cosa: 'fiore' },
  fratello:  { veste: '#b06c5c', ombra: '#8a4c44', capo: '#c88444', piccola: true, cosa: 'spada' },   // la vetrata al centro, che si vede anche sul telefono
};
function vetrata(t, cx, base, r, alto, chi, fondi) {
  const cima = base - alto, dentro = (x, y) => (y >= cima ? Math.abs(x - cx) < r - 3 : (x - cx) ** 2 + (y - cima) ** 2 < (r - 3) ** 2);
  arcoVuoto(t, cx, base, r + 5, alto, '#a8c4d0'); arcoVuoto(t, cx, base, r + 3, alto, '#f4fbfa'); arcoVuoto(t, cx, base, r, alto, PIOMBO);
  t.rett(cx - r - 7, base, r * 2 + 14, 6, '#f4fbfa'); t.rett(cx - r - 7, base + 4, r * 2 + 14, 2, '#8caebe');
  // tasselli a losanga, con il piombo tra uno e l'altro
  for (let y = cima - r; y < base; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (!dentro(x, y)) continue;
    const u = Math.floor((x - cx + (y - base) * 0.6 + 4000) / 13), v = Math.floor((x - cx - (y - base) * 0.6 + 4000) / 13);
    const lu = Math.floor((x - cx + (y - base) * 0.6 + 4000) % 13), lv = Math.floor((x - cx - (y - base) * 0.6 + 4000) % 13);
    t.punto(x, y, lu === 0 || lv === 0 ? '#8ca4b4' : fondi[(u * 3 + v * 5) % fondi.length]);
  }
  for (let g = 0; g <= 180; g += 2) for (let k = 0; k < 5; k++) { const x = cx - Math.cos(g * Math.PI / 180) * (r - 4 - k), y = cima - Math.sin(g * Math.PI / 180) * (r - 4 - k); t.punto(x, y, g % 24 < 3 || k === 4 ? PIOMBO : ['#d8806c', '#e8c060', '#7cb890'][Math.floor(g / 24) % 3]); }
  if (!chi) { for (let g = 0; g < 360; g += 45) t.linea(cx, cima, cx + Math.cos(g * Math.PI / 180) * (r - 9), cima + Math.sin(g * Math.PI / 180) * (r - 9), PIOMBO); t.ellisse(cx, cima, 5, 5, PIOMBO); t.ellisse(cx, cima, 4, 4, '#e8c060'); return; }
  const p = GENTE[chi], k = p.piccola ? 0.76 : 1, f = new Tela(80, 104), P = (x, y) => [40 + x * k, 98 - y * k], pelle = '#f0c8a0';   // su un foglio a parte: i pezzi non sanno dove comincia la parete
  f.pezzo(PIOMBO, q => {
    if (p.gonna) q.poligono([P(-7, 40), P(7, 40), P(14, 0), P(-14, 0)], p.veste); else { q.poligono([P(-8, 42), P(8, 42), P(9, 14), P(-9, 14)], p.veste); q.poligono([P(-8, 15), P(-1, 15), P(-2, 0), P(-9, 0)], '#6c5c60'); q.poligono([P(1, 15), P(8, 15), P(9, 0), P(2, 0)], '#7c6c70'); }
    q.poligono([P(-7, 40), P(-2, 40), P(-5, p.gonna ? 0 : 14), P(p.gonna ? -14 : -9, p.gonna ? 0 : 14)], p.ombra);
    q.poligono([P(-7, 62), P(7, 62), P(9, 40), P(-9, 40)], p.veste); q.poligono([P(-7, 62), P(-3, 62), P(-4, 40), P(-9, 40)], p.ombra);
    q.linea(...P(-9, 40), ...P(9, 40), PIOMBO);
  });
  f.pezzo(PIOMBO, q => { q.ellisse(...P(0, 71), 7 * k, 8 * k, pelle); q.poligono([P(-8, 71), P(-8, 79), P(-3, 82), P(4, 82), P(8, 78), P(8, 73), P(0, 76)], p.capo); if (p.barba) q.poligono([P(-6, 69), P(6, 69), P(4, 60), P(0, 56), P(-4, 60)], p.capo); if (chi === 'contadino') q.poligono([P(-13, 76), P(13, 76), P(9, 79), P(-9, 79)], p.capo); });
  f.pezzo(PIOMBO, q => { q.linea(...P(8, 59), ...P(12, 48), p.veste, 4); q.linea(...P(12, 48), ...P(6, 44), pelle, 3); });
  f.pezzo(PIOMBO, q => {                      // un viso solo accennato: due tagli di piombo
    if (p.cosa === 'rapa') { q.ellisse(...P(3, 43), 6, 5, '#f8f0f4'); q.rett(P(3, 43)[0] - 5, P(3, 43)[1] - 4, 11, 3, '#c070a0'); }
    if (p.cosa === 'bimbo') { q.ellisse(...P(1, 46), 8, 5, '#f4ecd8'); q.ellisse(...P(6, 49), 4, 4, pelle); }
    if (p.cosa === 'bastone') q.linea(...P(13, 56), ...P(14, 0), '#9c7048', 2);
    if (p.cosa === 'pane') { q.ellisse(...P(2, 44), 10, 4, '#d09048'); for (const d of [-4, 1, 6]) q.linea(...P(d, 46), ...P(d + 2, 42), '#f0c888'); }
    if (p.cosa === 'pesce') { q.poligono([P(-2, 44), P(4, 48), P(11, 44), P(4, 40)], '#b8d8e4'); q.poligono([P(-2, 44), P(-7, 48), P(-7, 40)], '#8cb4c8'); }
    if (p.cosa === 'spada') { q.linea(...P(9, 42), ...P(16, 74), '#c09460', 3); q.linea(...P(5, 50), ...P(15, 47), '#8c6440', 2); }
    if (p.cosa === 'fiore') { q.linea(...P(8, 44), ...P(8, 56), '#6c9c58', 2); q.ellisse(...P(8, 59), 4, 4, '#e8748c'); q.rett(...P(8, 60), 2, 2, '#f8e8a0'); }
  });
  for (const d of [-3, 3]) f.rett(P(d, 73)[0], P(d, 73)[1], 1, 2, PIOMBO);
  t.incolla(f, cx - 40, base - 103);
}
{ // 1. Lontano: oltre la parete di vetro, le torri del castello nel sole del mattino
  const t = new Parete(LARGO, ALTO);
  t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, '#bfe2ec');
  t.rett(SINISTRA, -170, TUTTA, 160, '#d2ecee'); t.rett(SINISTRA, -10, TUTTA, 110, '#e8f4e8'); t.rett(SINISTRA, 100, TUTTA, 120, '#fbf2d8');
  for (const [k, colori] of [[0, ['#b4d8e4', '#c8e6ec', '#a0c8d8']], [1, ['#94c0d4', '#b4dae6', '#7cacc4']]])
    for (let i = 0; i < 17; i++) {            // due file di torri, a punta come schegge
      const x = SINISTRA + i * 92 + k * 44 + caso(20), l = 26 + caso(16) + k * 8, alto = 190 + caso(170) - k * 60, y = PAVIMENTO - alto, [P, L, O] = colori;
      t.poligono([[x, PAVIMENTO], [x, y], [x + l / 2, y - 60 - caso(40)], [x + l, y], [x + l, PAVIMENTO]], P);
      t.poligono([[x + l / 2, PAVIMENTO], [x + l / 2, y - 58], [x + l, y], [x + l, PAVIMENTO]], O); t.rett(x + 3, y + 4, 3, alto - 4, L);
      for (let j = y + 14; j < PAVIMENTO; j += 34) { t.rett(x + 9, j, 5, 10, '#fff4cc'); t.rett(x, j + 20, l, 1, L); }
    }
  for (const x of [-338, -124, 116, 372, 548, 802, 1016]) t.poligono([[x, -SOPRA], [x + 26, -SOPRA], [x - 150, PAVIMENTO], [x - 210, PAVIMENTO]], '#e6f3ea');   // raggi di sole, pieni
  salva('sfondo-lontano-castello', t);
}
{ // 2. Medio: la parete a telaio, le vetrate, le colonne di cristallo, il trono e il pavimento lucido
  const t = new Parete(LARGO, FONDO), B = '#e4f2f4', L = '#ffffff', O = '#a4c4d0', S = '#7c9cb0';
  for (let x = SINISTRA + 4; x < LARGO + LATO_STANZA; x += 61) { t.rett(x, -SOPRA, 3, SOPRA + PAVIMENTO, O); t.rett(x, -SOPRA, 1, SOPRA + PAVIMENTO, L); }
  for (let y = -388; y < PAVIMENTO; y += 90) { t.rett(SINISTRA, y, TUTTA, 4, O); t.rett(SINISTRA, y, TUTTA, 1, L); }
  t.rett(SINISTRA, PAVIMENTO - 14, TUTTA, 14, B); t.rett(SINISTRA, PAVIMENTO - 14, TUTTA, 2, L); t.rett(SINISTRA, PAVIMENTO - 3, TUTTA, 3, S);
  const fondi = [['#cfe8f0', '#b4d8e8', '#dcf0e8', '#a8cce0'], ['#f4e4b8', '#e8d4a0', '#f8ecd0', '#dcc890'], ['#d8e8c8', '#c0dab4', '#e8f0d8', '#acccA4'.toLowerCase()], ['#e8d4e4', '#d4b8d4', '#f0e4ec', '#c4a8cc']];
  // Al piano terra le figure intere, più in alto rosoni e altre figure
  [[-300, 'pescatore', 0], [-170, 'madre', 1], [96, 'contadino', 0], [584, 'vecchio', 2], [850, 'fornaia', 3], [980, 'bambina', 1]].forEach(([x, chi, f]) => vetrata(t, x, PAVIMENTO - 24, 34, 82, chi, fondi[f]));
  [[-170, 3], [96, 1], [584, 0], [850, 2]].forEach(([x, f]) => vetrata(t, x, -14, 38, 44, null, fondi[f]));
  vetrata(t, 340, -14, 34, 82, 'fratello', fondi[0]);
  [[-300, 'bambina', 2], [-170, 'vecchio', 0], [96, 'fornaia', 2], [340, 'madre', 0], [584, 'bambina', 3], [850, 'pescatore', 1], [980, 'contadino', 0]].forEach(([x, chi, f]) => vetrata(t, x, -150, 34, 84, chi, fondi[f]));
  [[-170, 1], [96, 3], [340, 2], [584, 1], [850, 0]].forEach(([x, f]) => vetrata(t, x, -316, 38, 40, null, fondi[f]));
  // il trono: uno schienale di schegge, e nessuno si è mai seduto accanto
  t.rett(282, PAVIMENTO - 12, 116, 12, B); t.rett(282, PAVIMENTO - 12, 116, 2, L); t.rett(294, PAVIMENTO - 22, 92, 10, '#d0e6ec'); t.rett(294, PAVIMENTO - 22, 92, 2, L); t.rett(282, PAVIMENTO - 2, 116, 2, S);
  t.rett(326, PAVIMENTO - 24, 28, 24, '#c8708c'); t.rett(326, PAVIMENTO - 24, 3, 24, '#8c4464'); t.rett(351, PAVIMENTO - 24, 3, 24, '#e09cb0');
  t.pezzo(PIOMBO, q => {
    for (const [a, h, l, c] of [[-26, 52, 12, '#94c0d4'], [26, 56, 12, '#94c0d4'], [-15, 74, 14, '#b4dae6'], [15, 70, 14, '#b4dae6'], [0, 96, 18, '#dcf4f8']]) {
      q.poligono([[340 + a - l / 2, PAVIMENTO - 24], [340 + a - l / 2, PAVIMENTO - h], [340 + a, PAVIMENTO - h - 20], [340 + a + l / 2, PAVIMENTO - h], [340 + a + l / 2, PAVIMENTO - 24]], c);
      q.poligono([[340 + a, PAVIMENTO - 24], [340 + a, PAVIMENTO - h - 18], [340 + a + l / 2, PAVIMENTO - h], [340 + a + l / 2, PAVIMENTO - 24]], '#7cacc4');
    }
  });
  t.pezzo(PIOMBO, q => { q.rett(320, PAVIMENTO - 46, 40, 10, '#c8708c'); q.rett(320, PAVIMENTO - 46, 40, 2, '#e09cb0'); q.rett(322, PAVIMENTO - 36, 36, 12, '#b4dae6'); q.rett(314, PAVIMENTO - 58, 7, 34, '#dcf4f8'); q.rett(359, PAVIMENTO - 58, 7, 34, '#7cacc4'); });
  for (const x of [-48, 196, 440, 684]) {     // colonne di cristallo: tre facce piatte
    t.rett(x + 6, -SOPRA, 32, PAVIMENTO + SOPRA, '#b4d8e4'); t.rett(x + 6, -SOPRA, 9, PAVIMENTO + SOPRA, '#8cb4c8'); t.rett(x + 26, -SOPRA, 12, PAVIMENTO + SOPRA, '#dcf0f4'); t.rett(x + 31, -SOPRA, 2, PAVIMENTO + SOPRA, L);
    for (let y = 150; y > -SOPRA; y -= 58) { t.linea(x + 7, y, x + 15, y - 12, '#b4d8e4', 2); t.linea(x + 26, y - 20, x + 37, y - 34, L, 2); }
    for (const [y, a] of [[PAVIMENTO - 16, 16], [-30, 12], [-160, 12], [-330, 12]]) { t.rett(x, y, 44, a, '#e8c878'); t.rett(x, y, 44, 2, '#fbecb8'); t.rett(x, y + a - 3, 44, 3, '#b08c4c'); }
  }
  // Il pavimento: lastre chiare e, sopra, i colori delle vetrate
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#a8c4cc'); t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#7c9cb0');
  let y = PAVIMENTO + 2;
  [10, 13, 16, 20, 24, 28, 33, 38, 43, 48].forEach((h, r) => {
    const v = yy => 1 + (yy - PAVIMENTO) / 90;
    for (let i = -18; i < 19; i++) {
      const a = i * 52, b = a + 50, c = (i + r) % 2 ? ['#d4e6e6', '#e8f4f0'] : ['#bcd6dc', '#d0e6e8'];
      t.poligono([[340 + a * v(y), y], [340 + b * v(y), y], [340 + b * v(y + h - 2), y + h - 2], [340 + a * v(y + h - 2), y + h - 2]], c[0]);
      t.rett(Math.round(340 + a * v(y)), y, Math.floor((b - a) * v(y)), 1, c[1]);
      if (!caso(3)) t.linea(340 + (a + 12) * v(y), y + h - 3, 340 + (a + 20) * v(y), y + 2, c[1], 2);
    }
    y += h;
  });
  for (const [x, colori] of [[-170, ['#e8b4a4', '#f0d49c', '#b4d4b8']], [96, ['#c4dca4', '#f0d49c', '#e0b0c4']], [584, ['#a8c4e4', '#f0d49c', '#c4dca4']], [850, ['#e0b8d4', '#e8b4a4', '#a8d4d0']]])
    for (let i = 0; i < 9; i++) {             // la luce colorata, spostata di lato e in losanghe nette
      const X = x - 60 + (i % 3) * 30 - Math.floor(i / 3) * 14, Y = PAVIMENTO + 20 + Math.floor(i / 3) * 20 + (i % 3) * 3;
      t.poligono([[X, Y], [X + 22, Y + 3], [X + 14, Y + 15], [X - 8, Y + 12]], colori[(i * 2 + Math.floor(i / 3)) % 3]);
    }
  t.poligono([[322, PAVIMENTO], [358, PAVIMENTO], [430, FONDO], [250, FONDO]], '#c8708c'); t.poligono([[322, PAVIMENTO], [325, PAVIMENTO], [268, FONDO], [250, FONDO]], '#f4d27a'); t.poligono([[355, PAVIMENTO], [358, PAVIMENTO], [430, FONDO], [412, FONDO]], '#f4d27a');   // la guida rossa
  salva('sfondo-medio-castello', t);
}
{ // 3. Vicino: schegge alte ai due lati e un lampadario di gocce
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#50708c', L = '#7ca0b8', C = '#a8ccdc';
  for (const [x, verso] of [[0, 1], [LARGO + 19, -1]]) {
    for (const [d, l, a] of [[0, 22, 190], [18, 16, 74], [32, 12, 34]]) {
      const X = x + d * verso, F = x + (d + l) * verso;
      t.poligono([[X, ALTO], [X, ALTO - a - (d ? 0 : 480)], [(X + F) / 2, ALTO - a - (d ? 24 : 480)], [F, ALTO - a + 14], [F, ALTO]], S);
      t.linea(F - 2 * verso, ALTO, F - 2 * verso, ALTO - a + 16, L, 2);
    }
  }
  for (const [x, a] of [[84, 58], [150, 26], [560, 40], [630, 70]]) {
    t.rett(x, -SOPRA, 1, a + SOPRA, S);
    for (let y = -SOPRA + 20; y < a - 10; y += 34) t.poligono([[x, y], [x + 3, y + 4], [x, y + 9], [x - 3, y + 4]], L);
    t.poligono([[x, a - 6], [x + 6, a + 5], [x, a + 17], [x - 6, a + 5]], S); t.poligono([[x, a - 3], [x + 3, a + 5], [x, a + 12]], C);
  }
  salva('sfondo-vicino-castello', t);
}

/* ---------------------------------------------------------------------
   Sfondo dell'Osservatorio: una terrazza sopra alle nuvole, con il sole fermo sul tramonto
   --------------------------------------------------------------------- */
{ // 1. Lontano: il cielo a fasce, il sole basso e un mare di nuvole
  const t = new Parete(LARGO, ALTO);
  [[-SOPRA, '#d8785c'], [-300, '#e48a60'], [-210, '#eea068'], [-130, '#f5b672'], [-60, '#fac982'], [10, '#fdda98'], [70, '#feeab8']].forEach(([y, c]) => t.rett(SINISTRA, y, TUTTA, ALTO + SOPRA, c));
  for (let i = 0; i < 26; i++) { const x = SINISTRA + caso(TUTTA), y = -SOPRA + caso(190); t.rett(x, y, 2, 2, '#f8c8a0'); }     // le stelle ci sono, ma non si vedono quasi
  t.ellisse(250, 92, 92, 92, '#fee6ac'); t.ellisse(250, 92, 74, 74, '#fff2cc'); t.ellisse(250, 92, 58, 58, '#fffdf2');
  for (const [y, l] of [[60, 150], [84, 210], [104, 120]]) t.rett(250 - l / 2 + (y % 7) * 6, y, l, 4, '#feeab8');              // strisce di nuvola davanti al sole
  for (const [cx, cy, m] of [[-310, -120, 1.2], [-60, -70, 0.9], [120, -210, 1.1], [420, -90, 1], [610, -190, 1.2], [800, -60, 1], [980, -160, 1.1], [-220, -300, 1], [520, -330, 0.9]]) {
    for (const [dx, dy, rx, ry] of [[-42, 5, 36, 7], [0, 0, 46, 11], [46, 5, 38, 7]]) t.ellisse(cx + dx * m, cy + dy * m, rx * m, ry * m, '#f0a47c');
    for (const [dx, dy, rx, ry] of [[-10, 4, 40, 6], [36, 7, 26, 4]]) t.ellisse(cx + dx * m, cy + dy * m, rx * m, ry * m, '#ffe8bc');
  }
  for (const [x, l, a] of [[-330, 150, 74], [-120, 110, 46], [470, 170, 84], [690, 120, 54], [930, 170, 78]]) {                   // cime che spuntano dalle nuvole
    t.poligono([[x - l / 2, 170], [x, 150 - a], [x + l / 2, 170]], '#c88a74'); t.poligono([[x - l / 2, 170], [x, 150 - a], [x - l / 8, 170]], '#e0a884');
  }
  for (const [y, r, c, l] of [[142, 22, '#f0b088', '#ffe0b0'], [164, 26, '#e8a080', '#fbd0a0'], [190, 30, '#dc9078', '#f2bc94']])
    for (let x = SINISTRA + (y % 3) * 14; x < LARGO + LATO_STANZA + 40; x += 38) { const k = r - caso(10); t.ellisse(x, y + 12, 30, k * 0.8, c); t.ellisse(x + 4, y + 6, 22, k * 0.42, l); t.rett(x - 24, y + 14, 50, 90, c); }
  salva('sfondo-lontano-osservatorio', t);
}
{ // 2. Medio: colonne chiare, archi aperti sul cielo, il grande telescopio e il quadrante intarsiato nel pavimento
  const t = new Parete(LARGO, FONDO), B = '#f4e2c0', L = '#fff6e0', O = '#d8b488', S = '#a87c5c', ORO = '#e8b04c', OROL = '#fff0b0', OROS = '#a87430', BLU = '#3a4690', BLUS = '#262f68';
  // la cupola: costole d'ottone, e tra una e l'altra niente
  for (let x = SINISTRA + 20; x < LARGO + LATO_STANZA; x += 80) { t.rett(x, -SOPRA, 6, 260, ORO); t.rett(x, -SOPRA, 2, 260, OROL); t.rett(x + 5, -SOPRA, 1, 260, OROS); }
  for (const y of [-370, -290, -210]) { t.rett(SINISTRA, y, TUTTA, 5, ORO); t.rett(SINISTRA, y, TUTTA, 1, OROL); t.rett(SINISTRA, y + 4, TUTTA, 1, OROS); }
  // il fregio blu con le costellazioni
  t.rett(SINISTRA, -150, TUTTA, 66, BLU); t.rett(SINISTRA, -150, TUTTA, 6, ORO); t.rett(SINISTRA, -150, TUTTA, 2, OROL); t.rett(SINISTRA, -90, TUTTA, 6, ORO); t.rett(SINISTRA, -85, TUTTA, 1, OROS);
  for (let x = SINISTRA + 12; x < LARGO + LATO_STANZA - 60; x += 74) {
    const punti = Array.from({ length: 5 }, (_, i) => [x + i * 13 + caso(6), -138 + caso(40)]);
    punti.forEach(([a, b], i) => { if (i) t.linea(punti[i - 1][0], punti[i - 1][1], a, b, '#6a78c4'); });
    for (const [a, b] of punti) { t.rett(a - 1, b, 3, 1, OROL); t.rett(a, b - 1, 1, 3, OROL); }
  }
  // archi tra una colonna e l'altra: si riempie la parete e si tolgono i vani
  const vano = (cx, r, base, alto) => { for (let y = base - alto - r; y < base; y++) for (let x = cx - r; x <= cx + r; x++) if (y >= base - alto || (x - cx) ** 2 + (y - (base - alto)) ** 2 < r * r) t.punto(x, y, null); };
  t.rett(SINISTRA, -84, TUTTA, 230, B);
  for (let y = -80; y < 146; y += 16) for (let x = SINISTRA + (y / 16 & 1) * 20; x < LARGO + LATO_STANZA; x += 40) { t.rett(x, y, 1, 16, O); t.rett(x - 40, y, 40, 1, L); }
  const CAMPATE = [-292, -170, -48, 74, 196, 318, 440, 562, 684, 806, 928, 1050];
  for (const x of CAMPATE) { arcoVuoto(t, x + 81, 150, 50, 120, ORO); arcoVuoto(t, x + 81, 150, 48, 120, OROL); arcoVuoto(t, x + 81, 150, 46, 120, S); vano(x + 81, 44, 150, 120); }
  arcoVuoto(t, CAMPATE[0] - 41, 150, 46, 120, S); vano(CAMPATE[0] - 41, 44, 150, 120);
  for (const x of CAMPATE) {                  // colonne lisce, con la base e il capitello d'ottone
    t.rett(x + 8, -84, 26, PAVIMENTO + 84, B); t.rett(x + 8, -84, 6, PAVIMENTO + 84, O); t.rett(x + 27, -84, 5, PAVIMENTO + 84, L);
    for (const [y, a] of [[PAVIMENTO - 12, 12], [-84, 14], [-26, 5]]) { t.rett(x + 3, y, 36, a, ORO); t.rett(x + 3, y, 36, 2, OROL); t.rett(x + 3, y + a - 2, 36, 2, OROS); }
  }
  // la balaustra
  t.rett(SINISTRA, 146, TUTTA, 7, B); t.rett(SINISTRA, 146, TUTTA, 2, L); t.rett(SINISTRA, 152, TUTTA, 1, S); t.rett(SINISTRA, PAVIMENTO - 8, TUTTA, 8, B); t.rett(SINISTRA, PAVIMENTO - 8, TUTTA, 1, L); t.rett(SINISTRA, PAVIMENTO - 2, TUTTA, 2, S);
  for (let x = SINISTRA + 6; x < LARGO + LATO_STANZA; x += 14) { t.rett(x + 2, 153, 5, 25, O); t.ellisse(x + 4, 167, 4, 6, B); t.rett(x + 2, 153, 5, 2, L); t.rett(x + 1, 163, 2, 6, L); }
  for (const x of CAMPATE) { t.rett(x + 8, 140, 26, 40, B); t.rett(x + 8, 140, 6, 40, O); t.rett(x + 27, 140, 5, 40, L); t.rett(x + 3, PAVIMENTO - 12, 36, 12, ORO); t.rett(x + 3, PAVIMENTO - 12, 36, 2, OROL); t.rett(x + 3, PAVIMENTO - 2, 36, 2, OROS); }
  // il grande telescopio, puntato su un cielo in cui non si vede niente
  t.pezzo(NERO, q => {
    for (const [y, l] of [[PAVIMENTO - 8, 124], [PAVIMENTO - 16, 100], [PAVIMENTO - 24, 76]]) { q.rett(340 - l / 2, y, l, 8, B); q.rett(340 - l / 2, y, l, 2, L); q.rett(340 - l / 2, y + 7, l, 1, S); }
  });
  t.pezzo(NERO, q => { q.poligono([[326, PAVIMENTO - 24], [332, 108], [348, 108], [354, PAVIMENTO - 24]], OROS); q.poligono([[332, PAVIMENTO - 24], [336, 108], [342, 108], [343, PAVIMENTO - 24]], ORO); q.ellisse(340, 104, 17, 17, ORO); q.ellisse(340, 104, 13, 13, OROS); q.ellisse(340, 104, 6, 6, OROL); });
  const g = -52 * Math.PI / 180, T = (d, f) => [340 + Math.cos(g) * d - Math.sin(g) * f, 96 + Math.sin(g) * d + Math.cos(g) * f], tubo = (q, da, a, r0, r1) => {
    q.poligono([T(da, -r0), T(a, -r1), T(a, r1), T(da, r0)], BLU); q.poligono([T(da, r0 * 0.3), T(a, r1 * 0.3), T(a, r1), T(da, r0)], BLUS); q.poligono([T(da, -r0 * 0.8), T(a, -r1 * 0.8), T(a, -r1 * 0.55), T(da, -r0 * 0.55)], '#8090dc');
  }, fascia = (q, d, r) => { q.poligono([T(d - 4, -r), T(d + 4, -r), T(d + 4, r), T(d - 4, r)], ORO); q.poligono([T(d - 4, -r), T(d + 4, -r), T(d + 4, -r + 4), T(d - 4, -r + 4)], OROL); };
  t.pezzo(NERO, q => { tubo(q, -82, -46, 7, 7); tubo(q, -46, 20, 13, 14); tubo(q, 20, 118, 18, 22); for (const [d, r] of [[-82, 9], [-46, 15], [20, 21], [70, 23], [116, 26]]) fascia(q, d, r); });
  t.pezzo(NERO, q => { q.ellisse(340, 100, 9, 9, ORO); q.ellisse(339, 99, 5, 5, OROL); });
  // tavoli con carte e mappamondi, tra le colonne
  for (const [x, globo] of [[146, true], [-108, false], [500, false], [640, true], [886, true]]) {
    t.pezzo(NERO, q => { q.rett(x - 22, 158, 44, 5, '#a4623c'); q.rett(x - 22, 158, 44, 1, '#d8925c'); for (const d of [-19, 15]) q.rett(x + d, 163, 4, 23, '#7c4630'); });
    if (globo) t.pezzo(NERO, q => { q.ellisse(x - 5, 144, 11, 11, '#5c9cb0'); q.poligono([[x - 12, 140], [x - 4, 136], [x, 143], [x - 8, 148]], '#a8c87c'); q.rett(x - 7, 155, 5, 3, ORO); q.linea(x + 6, 136, x + 4, 153, ORO, 2); });
    t.pezzo(NERO, q => { q.poligono([[x + 6, 157], [x + 9, 148], [x + 21, 150], [x + 19, 157]], L); q.linea(x + 11, 151, x + 17, 154, BLU); });
  }
  // Il pavimento: marmo color miele e, al centro, un cielo intarsiato con le sue dodici tacche
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#d0a070'); t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, S);
  let y = PAVIMENTO + 2;
  [10, 13, 16, 20, 24, 28, 33, 38, 43, 48].forEach((h, r) => {
    const v = yy => 1 + (yy - PAVIMENTO) / 90;
    for (let i = -18; i < 19; i++) {
      const a = i * 52, b = a + 50, c = (i + r) % 2 ? ['#f0d4a4', '#fbe6c0'] : ['#e4c090', '#f0d2a4'];
      t.poligono([[340 + a * v(y), y], [340 + b * v(y), y], [340 + b * v(y + h - 2), y + h - 2], [340 + a * v(y + h - 2), y + h - 2]], c[0]);
      t.rett(Math.round(340 + a * v(y)), y, Math.floor((b - a) * v(y)), 1, c[1]);
    }
    y += h;
  });
  const cy = 262, disco = (rx, c) => t.ellisse(340, cy, rx, rx * 0.24, c);
  disco(258, OROS); disco(254, ORO); disco(238, BLU); disco(236, '#4a5cb0'); disco(176, ORO); disco(172, BLU); disco(70, ORO); disco(66, '#fbe6c0');
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, c = Math.cos(a), d = Math.sin(a) * 0.24, da = k % 2 ? 214 : 184; t.linea(340 + c * da, cy + d * da, 340 + c * 232, cy + d * 232, k % 2 ? '#8090dc' : OROL, k % 2 ? 1 : 2); }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.26, c = Math.cos(a), d = Math.sin(a) * 0.24; t.poligono([[340 + c * 72, cy + d * 72], [340 + Math.cos(a + 0.1) * 100, cy + Math.sin(a + 0.1) * 24], [340 + c * 160, cy + d * 160], [340 + Math.cos(a - 0.1) * 100, cy + Math.sin(a - 0.1) * 24]], k % 3 ? ORO : OROL); }
  t.linea(340, cy, 390, cy - 6, BLUS, 3); t.linea(340, cy, 322, cy + 10, BLUS, 3); t.ellisse(340, cy, 6, 3, OROS);   // le lancette, ferme sulla stessa ora
  salva('sfondo-medio-osservatorio', t);
}
{ // 3. Vicino: due colonne in ombra e i pianeti appesi al soffitto
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#7a4a3c', L = '#a86c50', O = '#d89c5c';
  for (const [x, l] of [[0, 26], [LARGO - 6, 26]]) { t.rett(x, -SOPRA, l, ALTO + SOPRA, S); t.rett(x ? x : l - 4, -SOPRA, 4, ALTO + SOPRA, L); for (const y of [236, 40, -160]) { t.rett(x ? x - 5 : 0, y, l + 5, 10, S); t.rett(x ? x - 5 : 0, y, l + 5, 2, O); } }
  for (const [x, a, r, anello] of [[78, 50, 11, true], [132, 18, 6], [566, 30, 8], [626, 62, 13, true]]) {
    t.rett(x, -SOPRA, 1, a + SOPRA, S); t.ellisse(x, a, r, r, S); t.ellisse(x - r * 0.3, a - r * 0.3, r * 0.5, r * 0.5, L);
    if (anello) for (let g = 0; g < 360; g += 2) { const c = Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180); if (d > -0.2) t.rett(x + c * r * 1.8, a + d * r * 0.5, 2, 2, O); }
  }
  salva('sfondo-vicino-osservatorio', t);
}

/* ---------------------------------------------------------------------
   Effetti
   --------------------------------------------------------------------- */
function striscia(nome, l, a, disegni) {
  const t = new Tela(l * disegni.length, a);
  disegni.forEach((f, i) => { const q = new Tela(l, a); f(q, i); t.incolla(q, i * l, 0); });
  salva(nome, t);
}
striscia('fiamma', 16, 24, [[0, 0], [1, -2], [-1, 1], [1, 1]].map(([dx, dy]) => t => {
  t.poligono([[3, 18], [2, 12], [6 + dx, 6], [8 + dx, 2 + dy + 2], [11 + dx, 8], [13, 13], [12, 18], [9, 22], [6, 22]], '#d9542b');
  t.poligono([[5, 18], [5, 13], [8 + dx, 8 + dy], [11, 14], [10, 18], [8, 21]], '#f79a3a');
  t.poligono([[7, 19], [6, 15], [8, 12 - dy], [9, 15], [9, 19]], '#fff0a8');
}));
striscia('freccia', 18, 5, [t => { t.rett(2, 2, 13, 1, '#f2e6c4'); t.rett(0, 1, 3, 1, '#e8e4d8'); t.rett(0, 3, 3, 1, '#e8e4d8'); t.poligono([[13, 0], [17, 2], [13, 5]], '#ffffff'); }]);
striscia('globo', 14, 14, [3, 4].map(r => t => { t.ellisse(6.5, 6.5, r + 2, r + 2, '#8c93b8'); t.ellisse(6.5, 6.5, r + 1, r + 1, '#d6dcf4'); t.ellisse(6.5, 6.5, r - 1, r - 1, '#ffffff'); }));
// Cura e scudo: segni che salgono attorno a chi li riceve
const salgono = (nome, disegna) => striscia(nome, 48, 56, [0, 1, 2, 3, 4].map(i => t => {
  for (const [x, y, da] of [[10, 48, 0], [36, 44, 0], [22, 52, 1], [30, 30, 1], [14, 26, 2]]) if (i >= da && i < da + 4) disegna(t, x, y - (i - da) * 7, i - da);
}));
salgono('cura', (t, x, y, i) => { const m = i === 3 ? 1 : 2; t.rett(x - m - 1, y - 1, m * 2 + 3, 3, '#3f9a5a'); t.rett(x - 1, y - m - 1, 3, m * 2 + 3, '#3f9a5a'); t.rett(x - m, y, m * 2 + 1, 1, '#d6ffd0'); t.rett(x, y - m, 1, m * 2 + 1, '#d6ffd0'); });
salgono('scudo', (t, x, y, i) => { const r = i === 3 ? 2 : 3; t.poligono([[x, y - r - 1], [x + r + 1, y], [x, y + r + 2], [x - r - 1, y]], '#3a6fd0'); t.poligono([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#bfe4ff'); });
salgono('maledizione', (t, x, y, i) => { const r = i === 3 ? 1 : 2; t.poligono([[x, y - r - 3], [x + r + 1, y], [x + r, y + r + 1], [x - r, y + r + 1], [x - r - 1, y]], '#4a2a78'); t.poligono([[x, y - r - 1], [x + r, y], [x, y + r], [x - r, y]], '#b88cf0'); });
// Agguato: quattro lampi di lama che si stringono su chi si prepara
striscia('agguato', 48, 56, [15, 12, 9, 6, 3].map((r, i) => t => {
  const l = [6, 9, 11, 8, 4][i];
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    t.linea(24 + dx * r, 28 + dy * r, 24 + dx * (r + l), 28 + dy * (r + l), '#7a5fe0', 3);
    t.linea(24 + dx * r, 28 + dy * r, 24 + dx * (r + l - 2), 28 + dy * (r + l - 2), '#ffffff', 1);
  }
}));
// Vampata: una colonna di fuoco che sale sotto a ogni bersaglio
striscia('vampata', 48, 64, [18, 38, 56, 50, 30].map((h, i) => t => {
  for (const [c, r, k] of [['#d9542b', 18, 1], ['#f79a3a', 13, 0.8], ['#fff0a8', 7, 0.55]]) {
    const a = h * k, s = i % 2 ? 3 : -3, base = i === 4 ? 40 : 62;
    t.poligono([[24 - r, base], [24 - r - 1, base - a * 0.45], [24 - r * 0.5 + s, base - a * 0.6], [24 - r * 0.3, base - a * 0.95], [24 + s * 0.6, base - a * 0.7], [24 + r * 0.45, base - a], [24 + r * 0.6 + s, base - a * 0.5], [24 + r, base - a * 0.55], [24 + r, base]], c);
  }
}));
// Rete: si apre a ventaglio e ricade su chi colpisce
striscia('rete', 56, 48, [0.45, 0.8, 1, 1, 1].map((k, i) => t => {
  const giu = [0, 2, 5, 9, 10][i], l = 25 * k, a = 14 * k, c = i > 3 ? '#a89a78' : '#e6dcc0', P = (u, v) => [28 + u * l * (0.55 + 0.45 * v), 6 + giu + (v * 2 - Math.abs(u) * v * 0.3) * a];
  for (let u = -1; u <= 1.01; u += 0.4) t.linea(...P(u * 0.5, 0), ...P(u, 1), c);
  for (const v of [0, 0.34, 0.67, 1]) for (let u = -1; u < 0.99; u += 0.2) t.linea(...P(u * (0.5 + v / 2), v), ...P((u + 0.2) * (0.5 + v / 2), v), c);
  for (let u = -1; u <= 1.01; u += 0.4) { const [x, y] = P(u, 1); t.rett(x - 1, y - 1, 3, 3, '#7a6a72'); }
}));
// Schegge: cadono dall'alto e si piantano a terra. Frantumi: un vetro che si rompe, i pezzi volano via
const VETRI = ['#ffffff', '#bfeaf6', '#7fc8e0', '#f4a6b8', '#ffe08a'];
striscia('schegge', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  [[8, 0, 12], [19, 2, 16], [30, 1, 13], [40, 3, 11], [25, 0, 18]].forEach(([x, dopo, l], k) => {
    const y = Math.min(61, 6 + (i * 1.7 - dopo * 0.5) * 20), c = VETRI[k];
    if (y < 7) return;
    if (i === 4) { for (const [dx, dy] of [[-4, -3], [3, -5], [0, -8]]) t.rett(x + dx, y + dy, 2, 2, c); return; }
    t.poligono([[x, y], [x - 3, y - l * 0.6], [x, y - l], [x + 3, y - l * 0.6]], '#3f88a8');
    t.poligono([[x, y - 2], [x - 2, y - l * 0.6], [x, y - l + 2], [x + 1, y - l * 0.6]], c);
  });
}));
striscia('frantumi', 64, 64, [7, 15, 22, 27, 30].map((r, i) => t => {
  for (let k = 0; k < 10; k++) {
    const g = k * Math.PI / 5 + (k % 2) * 0.3, d = r * (k % 3 ? 1 : 0.7), x = 32 + Math.cos(g) * d, y = 32 + Math.sin(g) * d * 0.9 + i * i * 0.7, m = [5, 5, 4, 3, 2][i] - (k % 2);
    t.poligono([[x - m, y + m * 0.4], [x + m * 0.3, y - m], [x + m, y + m * 0.8]], VETRI[k % 5]);
  }
  if (i < 2) t.ellisse(32, 32, 9 - i * 4, 9 - i * 4, '#ffffff');
}));
striscia('impatto', 40, 40, [6, 14, 18, 19].map((r, i) => t => {
  for (let k = 0; k < 8; k++) {
    const g = k * Math.PI / 4 + 0.2, lungo = k % 2 ? r * 0.7 : r, da = [0, 3, 9, 15][i];
    if (da < lungo) t.linea(20 + Math.cos(g) * da, 20 + Math.sin(g) * da, 20 + Math.cos(g) * lungo, 20 + Math.sin(g) * lungo, i < 2 ? '#ffffff' : '#ffd27a', i < 3 ? 2 : 1);
  }
  if (i < 2) t.ellisse(20, 20, 5 - i, 5 - i, '#ffffff');
}));
// Spazzata: un grande arco basso che attraversa i nemici
striscia('spazzata', 160, 56, [0.35, 0.7, 1, 1].map((k, i) => t => {
  for (let g = 0; g <= 180 * k; g += 0.4) {
    const c = -Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180), s = Math.round((i === 3 ? 4 : 11) * d);
    for (let j = 0; j < s; j++) t.punto(80 + c * (78 - j), 6 + d * (46 - j), j < 3 ? '#ffffff' : j < 7 ? '#ffd98a' : '#e07a3c');
  }
}));
// Fuoco incrociato: due tagli pieni che si incontrano, poi si aprono
striscia('incrocio', 160, 120, [[0, 0.5, 5], [0, 1, 9], [0, 1, 13], [0.1, 1, 9], [0.45, 1, 4]].map(([da, a, s], i) => t => {
  const taglio = (x0, y0, x1, y1, colori) => {
    const nx = -(y1 - y0) / 200, ny = (x1 - x0) / 200, P = (k, w) => [x0 + (x1 - x0) * k + nx * w, y0 + (y1 - y0) * k + ny * w];
    colori.forEach((c, n) => {
      const w = s - n * Math.max(2, s / 3);
      if (w <= 0) return;
      const m = (da + a) / 2;
      t.poligono([P(da, 0), P(m, w), P(a, 0), P(m, -w)], c);
    });
  };
  taglio(6, 8, 154, 112, ['#e0482a', '#ff9a3c', '#ffffff']);
  taglio(154, 8, 6, 112, ['#3a6fd0', '#7fc4ff', '#ffffff']);
  if (i > 0 && i < 4) t.ellisse(80, 60, [0, 12, 17, 8][i], [0, 12, 17, 8][i], '#ffffff');
}));
striscia('onda', 160, 60, [30, 48, 64, 76].map((r, i) => t => {
  const s = [8, 6, 4, 2][i];
  t.ellisse(80, 30, r, r * 0.36, i < 2 ? '#ffffff' : '#ffd27a');
  for (let y = 0; y < 60; y++) for (let x = 0; x < 160; x++)
    if (((x - 80) / (r - s)) ** 2 + ((y - 30) / (r * 0.36 - s * 0.45)) ** 2 <= 1) t.px[y * 160 + x] = null;
}));

/* ---------------------------------------------------------------------
   Sfondo del Teatro: si sta sul palco, e davanti c'è una sala con tutte le poltrone vuote
   --------------------------------------------------------------------- */
// Una parete su cui anche i pezzi con il contorno possono stare fuori dalle misure base della stanza
class Scena extends Parete {
  pezzo(contorno, disegna) {
    const q = Object.assign(Object.create(this), { px: new Array(this.px.length).fill(null) }), { l } = this;
    disegna(q);
    q.px.forEach((c, i) => {
      if (c) this.px[i] = c;
      else if ((i % l && q.px[i - 1]) || ((i + 1) % l && q.px[i + 1]) || q.px[i - l] || q.px[i + l]) this.px[i] = contorno;
    });
  }
}
{ // 1. Lontano: la sala. File di palchi d'oro fino in cima, il lampadario, e la platea rossa
  const t = new Scena(LARGO, ALTO), ORO = '#e8b04c', OROL = '#fff0b0', OROS = '#a86c28', MURO = '#a83c40', MUROL = '#c4545a', MUROS = '#7c2430';
  t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, MURO);
  for (let x = SINISTRA + 8; x < LARGO + LATO_STANZA; x += 28) for (let y = -SOPRA + 8; y < 100; y += 24) {      // la stoffa delle pareti
    const a = x + (y / 24 & 1) * 14; t.poligono([[a, y - 4], [a + 4, y], [a, y + 4], [a - 4, y]], MUROL); t.punto(a, y, OROS);
  }
  const palchi = y => {                       // un ordine di palchi: archi, tendine, e nessuno affacciato
    for (let x = SINISTRA + 6; x < LARGO + LATO_STANZA; x += 86) {
      arcoVuoto(t, x + 40, y, 34, 34, OROS); arcoVuoto(t, x + 40, y, 32, 34, ORO); arcoVuoto(t, x + 40, y, 28, 34, '#4c1424');
      t.rett(x + 22, y - 26, 36, 26, '#64202e'); for (const d of [26, 44]) { t.rett(x + d, y - 17, 11, 14, MUROS); t.rett(x + d, y - 17, 11, 2, ORO); }   // due sedie
      t.poligono([[x + 12, y - 46], [x + 34, y - 60], [x + 22, y - 24], [x + 12, y - 4]], '#d04a50'); t.poligono([[x + 68, y - 46], [x + 46, y - 60], [x + 58, y - 24], [x + 68, y - 4]], '#d04a50');
      t.linea(x + 14, y - 40, x + 16, y - 8, '#f07870'); t.linea(x + 65, y - 40, x + 64, y - 8, '#8e2834');
      t.rett(x + 15, y - 24, 7, 3, OROL); t.rett(x + 59, y - 24, 7, 3, OROL);
      t.rett(x + 78, y - 70, 12, 70, '#f4dcac'); t.rett(x + 78, y - 70, 3, 70, '#c8a470'); t.rett(x + 87, y - 70, 2, 70, '#fff6e0'); t.rett(x + 75, y - 72, 18, 6, ORO); t.rett(x + 75, y - 72, 18, 1, OROL);
      t.rett(x + 82, y - 44, 4, 8, ORO); t.ellisse(x + 84, y - 48, 4, 4, '#ffffff'); t.ellisse(x + 84, y - 48, 6, 1, OROL);    // il lume sulla colonna
    }
    t.rett(SINISTRA, y, TUTTA, 24, '#f4dcac'); t.rett(SINISTRA, y, TUTTA, 4, ORO); t.rett(SINISTRA, y, TUTTA, 1, OROL); t.rett(SINISTRA, y + 20, TUTTA, 4, ORO); t.rett(SINISTRA, y + 23, TUTTA, 1, OROS);
    for (let x = SINISTRA + 24; x < LARGO + LATO_STANZA; x += 43) { t.linea(x - 14, y + 7, x, y + 15, ORO, 2); t.linea(x, y + 15, x + 14, y + 7, ORO, 2); t.ellisse(x, y + 12, 4, 4, ORO); t.ellisse(x, y + 12, 2, 2, OROL); }
  };
  for (const y of [-294, -186, -78, 30]) palchi(y);
  t.rett(SINISTRA, 54, TUTTA, ALTO, MUROS); t.rett(SINISTRA, 54, TUTTA, 3, '#5c1826');
  // la platea: una fila dietro all'altra, sempre più grandi
  let y = 70;
  [[20, 13], [25, 16], [31, 20], [38, 25], [46, 31], [56, 38]].forEach(([passo, h], r) => {
    for (let x = SINISTRA - (r % 2) * passo / 2; x < LARGO + LATO_STANZA + passo; x += passo) {
      const l = passo - 3;
      t.poligono([[x, y + h], [x, y + 4], [x + l * 0.3, y], [x + l * 0.7, y], [x + l, y + 4], [x + l, y + h]], '#7c1c30');
      t.poligono([[x + 2, y + h], [x + 2, y + 5], [x + l * 0.33, y + 2], [x + l * 0.67, y + 2], [x + l - 2, y + 5], [x + l - 2, y + h]], r < 2 ? '#b03444' : '#cc4450');
      t.rett(x + l * 0.3, y, l * 0.4, 1, OROL); t.rett(x + 3, y + 6, 2, h - 6, '#ec7470');
      t.rett(x + l / 2 - 1, y + h * 0.4, 3, 2, ORO);
    }
    t.rett(SINISTRA, y + h, TUTTA, 6, '#5c1826'); y += h + 1;
  });
  // il lampadario
  t.rett(338, -SOPRA, 4, 280, OROS); t.rett(338, -SOPRA, 1, 280, OROL);
  for (const [cy, rx, n] of [[-128, 40, 5], [-104, 72, 9], [-78, 50, 7]]) {
    t.ellisse(340, cy, rx, 6, OROS); t.ellisse(340, cy - 1, rx, 4, ORO);
    for (let i = 0; i < n; i++) { const a = 340 - rx + i * rx * 2 / (n - 1); t.rett(a - 1, cy - 12, 3, 9, '#fff6e0'); t.ellisse(a, cy - 16, 3, 4, '#ffffff'); t.poligono([[a - 2, cy + 4], [a + 3, cy + 4], [a, cy + 14]], '#ffe8b8'); t.punto(a, cy + 8, '#ffffff'); }
  }
  t.poligono([[318, -72], [362, -72], [340, -44]], '#ffe8b8'); t.poligono([[328, -72], [340, -72], [340, -48]], '#ffffff');
  salva('sfondo-lontano-teatro', t);
}
{ // 2. Medio: le scene appese alle corde, le porte dei camerini, le luci della ribalta e le assi del palco
  const t = new Scena(LARGO, FONDO), L = '#d89c60', LL = '#f0c088', LS = '#8c5430', ORO = '#e8b04c', OROL = '#fff0b0', OROS = '#a86c28', R = '#c43440', RL = '#ec6c68', RS = '#8a1c30';
  // le travi in alto, con i drappi rossi uno accanto all'altro
  for (const y of [-330, -190]) { t.rett(SINISTRA, y, TUTTA, 8, LS); t.rett(SINISTRA, y, TUTTA, 2, LL); for (let x = SINISTRA + 30; x < LARGO + LATO_STANZA; x += 62) { t.rett(x, y - 90, 2, 90, '#e8d0a0'); t.rett(x - 2, y - 2, 6, 12, '#fff0cc'); } }
  t.rett(SINISTRA, -112, TUTTA, 6, ORO); t.rett(SINISTRA, -112, TUTTA, 1, OROL);
  for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 74) {
    for (let d = 0; d < 74; d++) {
      const k = d / 74, fondo = -66 + Math.round(Math.sin(k * Math.PI) * 24), piega = d % 13;
      t.rett(x + d, -106, 1, fondo + 106, piega < 3 ? RS : piega > 9 ? RL : R); t.rett(x + d, fondo, 1, 5, piega < 3 ? OROS : ORO); if (d % 3 === 0) t.rett(x + d, fondo + 5, 1, 4, ORO);
    }
    t.pezzo(NERO, q => { q.rett(x - 3, -108, 7, 34, ORO); q.rett(x - 3, -108, 2, 34, OROL); q.poligono([[x - 5, -74], [x + 6, -74], [x + 3, -60], [x - 2, -60]], OROS); });
  }
  const corda = (x, da) => { t.rett(x, -112, 1, da + 112, '#f4e0b4'); };
  const appeso = (x, y, disegna) => { corda(x - 14, y); corda(x + 14, y); t.pezzo(NERO, q => disegna(q, x, y)); };
  const nuvola = (q, x, y) => { for (const [a, b, r] of [[-22, 6, 10], [-6, 0, 14], [12, 3, 12], [26, 8, 8]]) q.ellisse(x + a, y + b, r, r * 0.8, '#e8f0f8'); q.rett(x - 30, y + 7, 62, 7, '#b8cce0'); for (const [a, b, r] of [[-20, 4, 6], [-4, -3, 9], [14, 1, 7]]) q.ellisse(x + a, y + b, r, r * 0.6, '#ffffff'); };
  const sole = (q, x, y) => { for (let g = 0; g < 360; g += 30) { const c = Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180); q.poligono([[x + c * 16 - d * 5, y + d * 16 + c * 5], [x + c * 30, y + d * 30], [x + c * 16 + d * 5, y + d * 16 - c * 5]], g % 60 ? '#f0903c' : ORO); } q.ellisse(x, y, 19, 19, OROS); q.ellisse(x, y, 17, 17, '#ffd45a'); q.rett(x - 7, y - 4, 3, 5, OROS); q.rett(x + 5, y - 4, 3, 5, OROS); q.linea(x - 7, y + 6, x, y + 9, OROS, 2); q.linea(x, y + 9, x + 8, y + 6, OROS, 2); };
  const luna = (q, x, y) => { q.ellisse(x, y, 17, 17, '#d8dcf4'); q.ellisse(x + 8, y - 4, 13, 14, null); q.rett(x - 10, y - 2, 3, 3, '#8088b8'); };
  for (const [x, y, f] of [[-300, 14, nuvola], [-150, 20, sole], [180, 12, nuvola], [352, 18, sole], [470, 24, luna], [742, 10, nuvola], [900, -6, luna], [1020, 14, nuvola]]) appeso(x, y, f);
  for (const [x, y] of [[-222, 40], [92, 30], [262, 52], [560, 46], [822, 36]]) { corda(x, y); t.pezzo(NERO, q => { q.poligono([[x - 3, y], [x + 4, y], [x + 8, y + 8], [x + 7, y + 22], [x - 6, y + 22], [x - 7, y + 8]], '#c8a878'); q.linea(x - 4, y + 8, x - 3, y + 18, '#ecd4a4', 2); q.rett(x - 3, y - 1, 8, 3, R); }); }
  // le quinte con le porte dei camerini. I nomi sulle targhette sono stati grattati via, tranne uno, scritto da poco
  const camerino = (x, nome) => {
    t.pezzo(NERO, q => { q.rett(x, 58, 62, PAVIMENTO - 58, '#7c94a8'); q.rett(x, 58, 62, 4, '#b8ccd8'); q.rett(x, 58, 3, PAVIMENTO - 58, '#a0b4c4'); q.rett(x + 58, 58, 4, PAVIMENTO - 58, '#566c80'); });
    t.pezzo(NERO, q => { q.rett(x + 12, 82, 38, PAVIMENTO - 82, '#a85c3c'); q.rett(x + 12, 82, 5, PAVIMENTO - 82, '#7c3c28'); q.rett(x + 46, 82, 4, PAVIMENTO - 82, '#cc7c54'); for (const [a, h] of [[128, 18], [152, 26]]) { q.rett(x + 21, a, 21, h, '#8a4830'); q.rett(x + 21, a + h - 1, 21, 1, '#cc7c54'); } q.ellisse(x + 45, 148, 2, 2, OROL); });
    t.poligono([[x + 31, 86], [x + 33, 92], [x + 39, 92], [x + 34, 96], [x + 36, 102], [x + 31, 98], [x + 26, 102], [x + 28, 96], [x + 23, 92], [x + 29, 92]], ORO);
    t.pezzo(NERO, q => { q.rett(x + 19, 107, 25, 12, nome ? '#fff6e0' : '#c8b898'); });
    if (nome) { for (const [a, l] of [[22, 4], [28, 3], [33, 5], [40, 2]]) t.rett(x + a, 111, l, 4, R); t.rett(x + 34, 115, 1, 6, R); t.rett(x + 23, 115, 1, 3, R); }   // la vernice cola ancora
    else for (const [a, b, c, d] of [[21, 110, 41, 113], [22, 115, 40, 111], [24, 117, 42, 116], [23, 112, 33, 117]]) t.linea(x + a, b, x + c, d, '#8a765c');
  };
  for (const [x, nome] of [[-372, false], [-296, false], [-110, false], [-34, false], [42, false], [598, true], [674, false], [860, false], [936, false]]) camerino(x, nome);
  // il bordo del palco e la fila di luci della ribalta, viste da dietro
  t.rett(SINISTRA, PAVIMENTO - 14, TUTTA, 14, LS); t.rett(SINISTRA, PAVIMENTO - 14, TUTTA, 3, ORO); t.rett(SINISTRA, PAVIMENTO - 14, TUTTA, 1, OROL);
  for (let x = SINISTRA + 14; x < LARGO + LATO_STANZA; x += 34) { t.ellisse(x, PAVIMENTO - 16, 11, 11, '#fff0c0'); t.pezzo(NERO, q => { q.ellisse(x, PAVIMENTO - 12, 9, 9, ORO); q.rett(x - 10, PAVIMENTO - 12, 20, 11, ORO); q.linea(x - 7, PAVIMENTO - 14, x - 7, PAVIMENTO - 3, OROL, 2); q.linea(x + 6, PAVIMENTO - 14, x + 6, PAVIMENTO - 3, OROS, 2); }); }
  t.rett(SINISTRA, PAVIMENTO - 2, TUTTA, 2, '#5c3420');
  // le assi, e in mezzo la botola con la stella
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, LS);
  const v = yy => 1 + (yy - PAVIMENTO) / 90, LEGNO = [[L, LL], ['#cc8e54', '#e4b078'], ['#e0a86c', '#f6cc98']];
  for (let i = -34; i < 35; i++) {
    const a = i * 28, b = a + 27, c = LEGNO[((i * 7) % 3 + 3) % 3];
    t.poligono([[340 + a * v(PAVIMENTO), PAVIMENTO + 1], [340 + b * v(PAVIMENTO), PAVIMENTO + 1], [340 + b * v(FONDO), FONDO], [340 + a * v(FONDO), FONDO]], c[0]);
    t.linea(340 + (a + 2) * v(PAVIMENTO), PAVIMENTO + 1, 340 + (a + 2) * v(FONDO), FONDO, c[1]);
    for (let y = PAVIMENTO + 16 + ((i * 37) % 60 + 60) % 60; y < FONDO; y += 74) { t.rett(340 + a * v(y), y, 27 * v(y), 1, LS); for (const d of [4, 21]) t.rett(340 + (a + d) * v(y), y + 3, 2, 2, LS); }
  }
  const cy = 262, disco = (rx, c) => t.ellisse(340, cy, rx, rx * 0.24, c);
  disco(236, LS); disco(233, ORO); disco(226, '#b02c3c'); disco(222, R); disco(150, ORO); disco(146, '#f6cc98'); disco(142, '#e0a86c');
  for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, c = Math.cos(a), d = Math.sin(a) * 0.24; t.ellisse(340 + c * 186, cy + d * 186, k % 2 ? 4 : 7, k % 2 ? 2 : 3, k % 2 ? RL : OROL); }
  const punta = (k, r) => [340 + Math.cos(k * Math.PI / 5 - Math.PI / 2) * r, cy + Math.sin(k * Math.PI / 5 - Math.PI / 2) * r * 0.24];
  t.poligono(Array.from({ length: 10 }, (_, k) => punta(k, k % 2 ? 56 : 132)), OROS); t.poligono(Array.from({ length: 10 }, (_, k) => punta(k, k % 2 ? 53 : 126)), ORO); t.poligono(Array.from({ length: 10 }, (_, k) => punta(k, k % 2 ? 34 : 84)), OROL);
  salva('sfondo-medio-teatro', t);
}
{ // 3. Vicino: il sipario aperto, ai due lati, e due riflettori appesi
  const t = new Scena(LARGO + 20, ALTO, 0), S = '#6c1428', L = '#a02c3c', O = '#c88a3c';
  for (const [x, verso] of [[0, 1], [LARGO + 20, -1]]) for (let d = 0; d < 46; d++) {
    const X = verso > 0 ? x + d : x - 1 - d;
    for (let y = -SOPRA; y < ALTO; y++) { const largo = y < 150 ? 44 - Math.max(0, (y + 40) / 190) * 24 : 20 + (y - 150) / 9; if (d < largo) t.punto(X, y, d > largo - 3 ? O : (d + Math.round(y / 60)) % 11 < 4 ? L : S); }
  }
  for (const x of [0, LARGO - 6]) { t.rett(x, 146, 26, 8, O); t.rett(x, 146, 26, 2, '#f0c070'); }
  for (const [x, a, verso] of [[150, 22, 1], [548, 22, -1]]) { t.rett(x, -SOPRA, 2, a + SOPRA, S); t.poligono([[x - 11 * verso, a - 5], [x + 10 * verso, a + 1], [x + 7 * verso, a + 15], [x - 14 * verso, a + 9]], S); t.linea(x + 11 * verso, a + 1, x + 8 * verso, a + 15, '#f0c070', 3); }
  salva('sfondo-vicino-teatro', t);
}

/* ---------------------------------------------------------------------
   Sfondo del Tribunale: un'aula di pietra e legno scuro, con la giuria sempre al completo. La luce entra dalle finestre,
   ma ogni ombra va verso di loro invece che dalla parte opposta. Qui non si usa "caso": i disegni che seguono non cambiano
   --------------------------------------------------------------------- */
// Ridipinge ciò che c'è già dentro a un poligono: ogni colore con il suo, scritto nella tabella. Così ombre e luce restano piatte e la pietra sotto si legge
function ridipingi(t, tabella, disegna) {
  const q = Object.assign(Object.create(t), { px: new Array(t.px.length).fill(null) });
  disegna(q);
  q.px.forEach((c, i) => { if (c && tabella[t.px[i]]) t.px[i] = tabella[t.px[i]]; });
}
const sorte = (a, b) => ((a * 73 + b * 151 + 9973) % 97 + 97) % 97;    // un numero fisso per ogni pietra
{ // 1. Lontano: le finestre alte e, sotto, tre file di giurati che non si muovono
  const t = new Scena(LARGO, ALTO), P = '#8290ac', PL = '#96a4be', PS = '#6a7694', G = '#e6f0fc', GL = '#ffffff', F = '#c4d0e2', FS = '#94a2bc', L = '#7c5040', LL = '#a87454', LS = '#4c3030', O = '#d8a848', OL = '#ffe8a8', R = '#9c2c38', RS = '#6c1a2a';
  t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, P);
  for (let r = 0; r < 34; r++) for (let k = -1; k < 48; k++) {
    const x = SINISTRA + k * 32 + (r % 2) * 16, y = -SOPRA + r * 16, n = sorte(r, k);
    t.rett(x, y, 1, 16, PS); t.rett(x, y + 15, 32, 1, PS); if (n < 22) t.rett(x + 1, y, 31, 15, PL);
  }
  // il soffitto a cassettoni
  t.rett(SINISTRA, -SOPRA, TUTTA, 62, LS);
  for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 36) for (let r = 0; r < 2; r++) { t.rett(x + 3, -SOPRA + r * 28 + 2, 30, 23, L); t.rett(x + 6, -SOPRA + r * 28 + 5, 24, 17, LS); t.rett(x + 16, -SOPRA + r * 28 + 12, 4, 4, O); }
  t.rett(SINISTRA, -SOPRA + 58, TUTTA, 6, LL); t.rett(SINISTRA, -SOPRA + 64, TUTTA, 2, O);
  // chi siede: una sagoma con la parrucca, tutta d'un colore
  const giurato = (q, x, y, m, c, parrucca) => {
    q.poligono([[x - m, y + m * 2.2], [x - m * 0.9, y + m * 0.9], [x - m * 0.3, y + m * 0.5], [x + m * 0.3, y + m * 0.5], [x + m * 0.9, y + m * 0.9], [x + m, y + m * 2.2]], c);
    if (parrucca) { q.ellisse(x, y - m * 0.22, m * 0.62, m * 0.55, parrucca); for (const d of [-1, 1]) q.rett(x + d * m * 0.5 - m * 0.16, y - m * 0.1, m * 0.34, m * 0.62, parrucca); }
    q.ellisse(x, y + m * 0.08, m * 0.4, m * 0.5, c);
  };
  // una tribuna in alto, piena anche quella
  const banco = (y, h, c, luce, scuro) => { t.rett(SINISTRA, y, TUTTA, h, c); t.rett(SINISTRA, y, TUTTA, 2, luce); t.rett(SINISTRA, y + h - 2, TUTTA, 2, scuro); };
  for (let x = SINISTRA + 8; x < LARGO + LATO_STANZA; x += 19) giurato(t, x, -304, 9, '#4c5470', '#8c98b4');
  banco(-292, 26, L, LL, LS); for (let x = SINISTRA + 4; x < LARGO + LATO_STANZA; x += 24) { t.rett(x, -287, 19, 15, LS); t.rett(x + 2, -285, 15, 11, '#6a4236'); } t.rett(SINISTRA, -266, TUTTA, 5, F); t.rett(SINISTRA, -261, TUTTA, 2, FS);
  // le finestre
  const passo = 108, finestre = Array.from({ length: 15 }, (_, k) => 340 + (k - 7) * passo);
  for (const cx of finestre) {
    arcoVuoto(t, cx, 70, 36, 262, FS); arcoVuoto(t, cx, 70, 34, 262, F); arcoVuoto(t, cx, 66, 28, 256, PS); arcoVuoto(t, cx, 66, 26, 256, G);
    for (let r = 0; r < 12; r++) for (const d of [-26, -8, 10]) if (sorte(r + cx, d) < 40) t.rett(cx + d, 66 - (r + 1) * 21, 16, 19, GL);
    for (const d of [-9, 8]) t.rett(cx + d, -214, 2, 280, PS); for (let y = 45; y > -200; y -= 21) t.rett(cx - 26, y, 52, 2, PS); t.rett(cx - 26, -96, 52, 4, PS);
    t.rett(cx - 40, 66, 80, 6, F); t.rett(cx - 40, 66, 80, 1, GL); t.rett(cx - 40, 72, 80, 2, PS);
    // tra una finestra e l'altra, un drappo con la bilancia
    const x = cx + passo / 2;
    t.rett(x - 12, -262, 24, 340, F); t.rett(x - 12, -262, 3, 340, GL); t.rett(x + 8, -262, 4, 340, FS); t.rett(x - 16, -262, 32, 8, O); t.rett(x - 16, -262, 32, 2, OL);
    t.rett(x - 14, -70, 28, 4, O); t.poligono([[x - 12, -66], [x + 12, -66], [x + 12, 40], [x, 52], [x - 12, 40]], R); t.rett(x - 12, -66, 3, 106, RS); t.linea(x - 12, 39, x, 51, O, 2); t.linea(x, 51, x + 11, 39, O, 2);
    for (const y of [-34, 14]) { t.rett(x, y - 9, 1, 18, O); t.rett(x - 7, y - 7, 15, 1, O); for (const d of [-7, 7]) { t.linea(x + d, y - 6, x + d - 2, y, O); t.linea(x + d, y - 6, x + d + 2, y, O); t.rett(x + d - 3, y, 7, 2, OL); } t.rett(x - 3, y + 8, 7, 2, O); }
  }
  // le ombre della prima fila: dalle teste salgono sul muro e poi sul vetro, tutte verso la finestra più vicina
  const SCURI = { [P]: '#56617e', [PL]: '#5f6b8a', [PS]: '#4a546e', [F]: '#7e8ca8', [FS]: '#6a7894', [G]: '#a6b6d2', [GL]: '#b4c4de', [R]: '#74202e', [RS]: '#521422', [O]: '#a07830', [OL]: '#c09a54' };
  ridipingi(t, SCURI, q => {
    for (let x = SINISTRA + 6; x < LARGO + LATO_STANZA; x += 18) {
      const cx = finestre.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)), X = cx + (x - cx) * 0.42, y = 26 + Math.abs(x - cx) * 0.5;
      if (Math.abs(x - cx) > 40) continue;
      q.poligono([[x - 5, 96], [X - 3, y + 8], [X + 3, y + 8], [x + 5, 96]], NERO); q.ellisse(X, y + 2, 4, 6, NERO);
    }
  });
  // tre file di banchi, sempre più vicine
  for (const [y, m, passoFila, h, c, parrucca] of [[86, 9, 18, 9, '#4a516c', '#a0acc4'], [103, 11, 23, 10, '#3a405a', '#8e9ab4'], [122, 14, 30, 40, '#2a2e46', '#7e8aa6']]) {
    for (let x = SINISTRA + 6 + (m === 11 ? 9 : 0); x < LARGO + LATO_STANZA + 20; x += passoFila) giurato(t, x, y, m, c, parrucca);
    banco(y + m, h, L, LL, LS); for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += passoFila) t.rett(x + 2, y + m + 4, 1, h - 6, LS);
  }
  t.rett(SINISTRA, 180, TUTTA, 90, LS);
  salva('sfondo-lontano-tribunale', t);
}
{ // 2. Medio: le colonne, gli stalli con le targhette, lo scranno vuoto del Giudice e il pavimento con la luce delle finestre
  const t = new Scena(LARGO, FONDO), P = '#a4b0c6', PL = '#ccd6e6', PS = '#74809c', M = '#5c667e', L = '#8a5842', LL = '#b87e58', LS = '#5a3632', LN = '#3c2428', O = '#d8a848', OL = '#ffe8a8', OS = '#946824', R = '#a83040', RL = '#d4585c', RS = '#701c2c';
  // le travi in alto, con i lampadari a ruota spenti
  for (const y of [-352, -206]) { t.rett(SINISTRA, y, TUTTA, 18, L); t.rett(SINISTRA, y, TUTTA, 3, LL); t.rett(SINISTRA, y + 14, TUTTA, 4, LN); for (let x = SINISTRA + 10; x < LARGO + LATO_STANZA; x += 26) { t.rett(x, y + 6, 14, 5, LS); t.rett(x + 6, y + 7, 2, 2, O); } }
  for (const [x, y] of [[-245, -96], [-73, -120], [170, -110], [510, -110], [753, -120], [925, -96]]) {
    for (let j = -188; j < y; j += 6) { t.rett(x - 1, j, 3, 4, OS); t.rett(x, j + 1, 1, 2, O); }
    t.linea(x, y - 2, x - 38, y + 14, OS, 2); t.linea(x, y - 2, x + 38, y + 14, OS, 2);
    t.pezzo(NERO, q => { q.ellisse(x, y + 18, 42, 8, OS); q.ellisse(x, y + 16, 42, 6, O); q.ellisse(x, y + 15, 34, 3, LN); for (let k = -3; k < 4; k++) { q.rett(x + k * 12 - 2, y + 6 - (3 - Math.abs(k)), 5, 11, '#f0ead8'); q.rett(x + k * 12 + 1, y + 6 - (3 - Math.abs(k)), 2, 11, '#c4bcac'); } });
  }
  // gli stalli lungo la parete: su ogni schienale c'è il nome di chi ci siede. Su uno la targhetta è vuota
  t.rett(SINISTRA, 150, TUTTA, 36, LS);
  const stallo = (x, vuoto) => t.pezzo(NERO, q => {
    q.rett(x, 145, 33, 41, L); q.ellisse(x + 16, 145, 16, 8, L); q.linea(x + 5, 140, x + 27, 140, LL); q.rett(x, 145, 2, 41, LL); q.rett(x + 30, 145, 3, 41, LS);
    q.rett(x + 5, 158, 23, 15, LN); q.rett(x + 6, 159, 21, 13, vuoto ? '#7a4a3c' : '#6c4036'); q.rett(x + 6, 159, 21, 2, vuoto ? '#94604a' : '#80503f');
    q.rett(x + 7, 146, 19, 9, OS); q.rett(x + 7, 146, 19, 8, vuoto ? OL : O); if (vuoto) q.rett(x + 8, 147, 17, 1, '#ffffff'); else { const n = sorte(x, 5) % 4; q.rett(x + 9, 148, 8 + n, 1, LN); q.rett(x + 9, 151, 13 - n, 1, LN); q.rett(x + 23, 148, 1, 1, LN); }
    q.rett(x - 1, 172, 35, 5, LL); q.rett(x - 1, 176, 35, 2, LS); q.rett(x + 4, 178, 25, 8, LS);
  });
  for (let k = -21; k < 21; k++) stallo(340 + k * 35 + (k < 0 ? -41 : 43), k === -3);
  // lo scranno: più alto di tutti, e non c'è nessuno
  t.pezzo(NERO, q => { q.poligono([[318, 128], [318, 56], [326, 46], [340, 40], [354, 46], [362, 56], [362, 128]], L); q.rett(318, 56, 3, 72, LL); q.rett(358, 56, 4, 72, LS); q.poligono([[324, 124], [324, 60], [340, 52], [356, 60], [356, 124]], RS); q.poligono([[327, 124], [327, 62], [340, 55], [353, 62], [353, 124]], R); q.linea(330, 64, 330, 120, RL, 2); for (const [a, b] of [[335, 72], [345, 72], [340, 82], [335, 92], [345, 92]]) q.rett(a, b, 2, 2, O); q.ellisse(340, 40, 5, 5, O); q.rett(338, 38, 2, 2, OL); });
  t.pezzo(NERO, q => { q.rett(290, 108, 100, 78, L); q.rett(284, 104, 112, 8, LL); q.rett(284, 104, 112, 2, '#dca474'); q.rett(284, 110, 112, 2, LN); q.rett(290, 112, 4, 74, LL); q.rett(385, 112, 5, 74, LS); q.rett(300, 120, 80, 58, LS); q.rett(302, 122, 76, 54, '#7a4a3c'); });
  { const x = 340, y = 146; t.pezzo(LN, q => { q.rett(x - 1, y - 20, 3, 42, O); q.linea(x - 24, y - 14, x + 24, y - 14, O, 2); q.ellisse(x, y - 20, 3, 3, OL); q.poligono([[x - 10, y + 24], [x + 11, y + 24], [x + 5, y + 18], [x - 4, y + 18]], O); for (const d of [-23, 23]) { q.linea(x + d, y - 13, x + d - 8, y + 2, OS); q.linea(x + d, y - 13, x + d + 8, y + 2, OS); q.poligono([[x + d - 10, y + 2], [x + d + 11, y + 2], [x + d + 6, y + 8], [x + d - 5, y + 8]], O); q.rett(x + d - 10, y + 2, 21, 1, OL); } }); }
  for (const x of [296, 378]) t.pezzo(NERO, q => { q.rett(x, 94, 6, 10, '#f0ead8'); q.rett(x + 4, 94, 2, 10, '#c4bcac'); q.rett(x - 2, 101, 10, 3, O); });
  t.pezzo(NERO, q => { q.rett(328, 98, 22, 6, '#fbf4e4'); q.rett(328, 98, 11, 6, '#e0d4bc'); q.rett(352, 99, 8, 5, R); });
  t.rett(SINISTRA, PAVIMENTO - 3, TUTTA, 3, LN);
  // il pavimento: lastre chiare e scure in fila
  const A = '#b8c2d4', AL = '#cad4e2', B = '#8c98b0', BL = '#9aa6bc', J = '#6c7890', v = yy => 1 + (yy - PAVIMENTO) / 90, righe = [0, 9, 21, 37, 58, 85, 120, 165, 222, 290].map(y => y + PAVIMENTO);
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, J);
  for (let r = 0; r + 1 < righe.length; r++) for (let i = -24; i < 24; i++) {
    const y0 = righe[r], y1 = Math.min(FONDO, righe[r + 1]), a = i * 40, X = (d, y) => 340 + (a + d) * v(y), scura = (i + r) & 1;
    if (y0 >= FONDO) continue;
    t.poligono([[X(1, y0), y0 + 1], [X(39, y0), y0 + 1], [X(39, y1), y1 - 1], [X(1, y1), y1 - 1]], scura ? B : A);
    t.linea(X(1, y0) + 1, y0 + 1, X(39, y0) - 1, y0 + 1, scura ? BL : AL);
    if (sorte(i, r) < 14) { const m = (y0 + y1) / 2; t.linea(X(10, m), m - 2, X(20, m), m + 2, J); t.linea(X(20, m), m + 2, X(24, m), m - 1, J); }
  }
  // il medaglione: una bilancia, e uno dei due piatti pesa di più
  const cy = 262, disco = (rx, c) => t.ellisse(340, cy, rx, rx * 0.24, c);
  disco(214, M); disco(211, O); disco(204, RS); disco(200, R); disco(150, O); disco(146, A);
  for (let k = 0; k < 28; k++) { const a = k * Math.PI / 14, c = Math.cos(a), d = Math.sin(a) * 0.24; t.ellisse(340 + c * 175, cy + d * 175, k % 2 ? 3 : 6, k % 2 ? 1.5 : 2.5, k % 2 ? RL : OL); }
  t.poligono([[336, 238], [345, 238], [347, 280], [334, 280]], OS); t.poligono([[318, 288], [363, 288], [350, 279], [331, 279]], OS); t.poligono([[236, 244], [340, 239], [446, 250], [446, 253], [340, 243], [236, 247]], OS);
  for (const [x, y, l] of [[238, 247, 14], [444, 253, 22]]) { t.linea(x, y, x - 26, y + l, OS); t.linea(x, y, x + 26, y + l, OS); t.poligono([[x - 32, y + l], [x + 32, y + l], [x + 18, y + l + 7], [x - 18, y + l + 7]], OS); t.linea(x - 30, y + l, x + 30, y + l, O, 2); }
  // la luce entra dalle finestre e si allunga sul pavimento
  const CHIARI = { [A]: '#dce6f4', [AL]: '#f0f6ff', [B]: '#b0bcd2', [BL]: '#c0cce0', [J]: '#8c98b0', [R]: '#cc4c54', [RS]: '#94303c', [RL]: '#f08a84', [O]: '#f4cc70', [OL]: '#fff8d8', [OS]: '#b88c3c', [M]: '#7c88a2' };
  ridipingi(t, CHIARI, q => { for (let k = -7; k < 8; k++) for (const [da, a] of [[-27, -9], [-6, 6], [9, 27]]) { const x = 340 + k * 108, X = (d, y) => 340 + (x + d - 340) * v(y); q.poligono([[X(da, PAVIMENTO), PAVIMENTO], [X(a, PAVIMENTO), PAVIMENTO], [X(a, FONDO), FONDO], [X(da, FONDO), FONDO]], NERO); } });
  // le colonne, i paletti con il cordone e le loro ombre: partono dai piedi e risalgono verso le finestre
  const OMBRE = { [A]: '#76829c', [AL]: '#7e8aa4', [B]: '#5e6a84', [BL]: '#66728c', [J]: '#4c5670', '#dce6f4': '#76829c', '#f0f6ff': '#7e8aa4', '#b0bcd2': '#5e6a84', '#c0cce0': '#66728c', '#8c98b0': '#4c5670', [L]: '#5e3a32', [LL]: '#80543f', [LS]: '#402628', '#7a4a3c': '#50302c', '#94604a': '#5e3a32', '#6c4036': '#482a2a', '#80503f': '#54342e', '#dca474': '#946450', [O]: '#94702f', [OL]: '#b89a5c', '#ffffff': '#c0a874', [OS]: '#684a1c' };
  const colonne = [-330, -150, 8, 672, 830, 1010], paletti = [72, 118, 164, 210, 256, 424, 470, 516, 562, 608, ...[-306, -260, -214, -110, -64, 736, 782, 890, 936, 982]];
  ridipingi(t, OMBRE, q => {
    for (const x of colonne) { const verso = x < 340 ? 26 : -26; q.poligono([[x - 24, 206], [x + 24, 206], [x + 15 + verso, PAVIMENTO], [x - 15 + verso, PAVIMENTO]], NERO); q.poligono([[x - 15 + verso, PAVIMENTO], [x + 15 + verso, PAVIMENTO], [x + 11 + verso * 1.5, 132], [x - 11 + verso * 1.5, 132]], NERO); }
    for (const x of paletti) { const cx = 340 + Math.round((x - 340) / 108) * 108, d = Math.max(-16, Math.min(16, cx - x)); q.poligono([[x - 3, 199], [x + 3, 199], [x + 3 + d * 0.5, PAVIMENTO], [x - 2 + d * 0.5, PAVIMENTO]], NERO); q.poligono([[x - 2 + d * 0.5, PAVIMENTO], [x + 3 + d * 0.5, PAVIMENTO], [x + 2 + d, 148], [x - 2 + d, 148]], NERO); q.ellisse(x + d, 146, 4, 5, NERO); }
  });
  for (const x of colonne) t.pezzo(NERO, q => {
    q.rett(x - 20, -SOPRA, 40, 600, P); q.rett(x - 20, -SOPRA, 5, 600, PL); q.rett(x + 12, -SOPRA, 8, 600, PS); for (const d of [-9, -1, 7]) q.rett(x + d, -SOPRA, 2, 600, PS);
    q.rett(x - 25, 180, 50, 12, P); q.rett(x - 25, 180, 50, 2, PL); q.rett(x - 28, 192, 56, 14, P); q.rett(x - 28, 192, 56, 2, PL); q.rett(x - 28, 203, 56, 3, PS); q.rett(x + 18, 182, 7, 10, PS);
    q.rett(x - 27, -188, 54, 12, O); q.rett(x - 27, -188, 54, 3, OL); q.rett(x - 27, -179, 54, 3, OS); q.rett(x - 23, -176, 46, 6, P);
    q.rett(x - 22, 40, 44, 5, O); q.rett(x - 22, 40, 44, 1, OL); q.rett(x - 22, 44, 44, 1, OS);
  });
  for (let k = 0; k < paletti.length; k++) { const x = paletti[k], dopo = paletti[k + 1]; if (dopo - x === 46) t.pezzo(NERO, q => { for (let d = 0; d <= 46; d++) q.rett(x + d, 180 + Math.round(Math.sin(d / 46 * Math.PI) * 7), 1, 3, d % 6 < 3 ? R : RL); }); }
  for (const x of paletti) t.pezzo(NERO, q => { q.rett(x - 1, 178, 3, 20, O); q.rett(x - 1, 178, 1, 20, OL); q.ellisse(x, 176, 3, 3, O); q.rett(x - 1, 174, 1, 1, OL); q.rett(x - 5, 197, 11, 3, OS); q.rett(x - 5, 197, 11, 1, O); });
  salva('sfondo-medio-tribunale', t);
}
{ // 3. Vicino: due pilastri di legno scuro con il drappo rosso, e i piatti di una bilancia che pende da una parte
  const t = new Scena(LARGO + 20, ALTO, 0), S = '#2c1c24', L = '#442c30', C = '#5e3e3c', O = '#a87c34', R = '#701c2c', RL = '#943040';
  for (const [x, verso] of [[0, 1], [LARGO + 19, -1]]) {
    const r = (da, y, l, a, c) => t.rett(verso > 0 ? x + da : x - da - l + 1, y, l, a, c);
    r(0, -SOPRA, 22, ALTO + SOPRA, L); r(19, -SOPRA, 3, ALTO + SOPRA, C); r(6, -SOPRA, 2, ALTO + SOPRA, S); r(13, -SOPRA, 2, ALTO + SOPRA, S);
    r(0, 210, 27, 60, S); r(0, 210, 27, 3, C); r(0, -30, 26, 5, O);
    for (let d = 0; d < 34; d++) r(d, -SOPRA, 1, 330 + Math.round((34 - d) * 3.2), d % 9 < 4 ? R : RL);
    for (let d = 0; d < 34; d++) r(d, -SOPRA + 330 + Math.round((34 - d) * 3.2), 1, 4, O);
  }
  t.rett(148, -SOPRA, 2, SOPRA - 12, S); t.rett(550, -SOPRA, 2, SOPRA + 4, S);
  for (const [x, y] of [[149, -12], [551, 4]]) { t.linea(x, y, x - 17, y + 20, O); t.linea(x, y, x + 17, y + 20, O); t.poligono([[x - 21, y + 20], [x + 21, y + 20], [x + 12, y + 28], [x - 12, y + 28]], S); t.rett(x - 21, y + 20, 43, 2, O); }
  salva('sfondo-vicino-tribunale', t);
}

/* ---------------------------------------------------------------------
   Sfondi del Giardino d'inverno: la stessa serra di ferro e vetro, spezzata in due. Da una parte l'estate brucia, dall'altra gela, e in ognuna
   c'è una vetrata da cui si vede la stagione dell'altra metà. Le misure sono le stesse, cambiano i colori e ciò che ci cresce
   --------------------------------------------------------------------- */
const SERRE = {
  '': { estate: true, cielo: ['#f8c878', '#fbdc9c', '#fff0c4'], colli: ['#d89a5c', '#b87a48', '#8a9a4c', '#5f7a3a'], ferro: ['#f4ead4', '#c4a884', '#ffffff'], altro: { cielo: '#b4d4ec', collo: '#e8f2fa', punto: '#ffffff' },
    muro: ['#c87a50', '#e09a68', '#8a4c38'], piastra: ['#d89c6c', '#c88858', '#a8683f', '#ecbc8c'], legno: ['#8a5a38', '#b88452', '#5a3826'], foglia: ['#5c8a34', '#8fc04c', '#38602c'], fiori: ['#ff8468', '#ffd24a', '#ffffff'], buio: '#3a2a28', quinta: ['#2c4a2a', '#416a34', '#1e3424'] },
  Inverno: { cielo: ['#8fb4d8', '#a8c8e4', '#c4dcf0'], colli: ['#dce8f4', '#b8cce4', '#8ca8cc', '#6888b4'], ferro: ['#dfe8f4', '#8a9cc0', '#ffffff'], altro: { cielo: '#f8c878', collo: '#b87a48', punto: '#fff0c4' },
    muro: ['#6878a0', '#8c9cc4', '#48547c'], piastra: ['#a4b8d8', '#92a8cc', '#7088b0', '#c8d8ec'], legno: ['#5c5878', '#847ea4', '#3c3854'], foglia: ['#5a7a94', '#c4dcec', '#3f5670'], fiori: ['#ffffff', '#dff4ff', '#bfe8fa'], buio: '#24304e', quinta: ['#2c3c60', '#4a6490', '#1e2a48'] },
};
for (const [nome, Z] of Object.entries(SERRE)) {
  const { estate } = Z, [F, FS, FL] = Z.ferro, [V, VL, VS] = Z.foglia, passo = 136, finestre = Array.from({ length: 13 }, (_, k) => 340 + (k - 6) * passo), crepata = 340 + passo * 2;
  { // 1. Lontano: il cielo, le colline e gli alberi dietro alle vetrate, e la volta di vetro
    const t = new Scena(LARGO, ALTO);
    t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, Z.cielo[0]); t.rett(SINISTRA, -190, TUTTA, 160, Z.cielo[1]); t.rett(SINISTRA, -30, TUTTA, 220, Z.cielo[2]);
    if (estate) { t.ellisse(170, -20, 62, 62, '#ffe08a'); t.ellisse(170, -20, 48, 48, '#fff6d0'); for (let g = 0; g < 360; g += 24) t.linea(170 + Math.cos(g * Math.PI / 180) * 70, -20 + Math.sin(g * Math.PI / 180) * 70, 170 + Math.cos(g * Math.PI / 180) * 92, -20 + Math.sin(g * Math.PI / 180) * 92, '#ffe08a', 4); }
    else { t.ellisse(170, -30, 34, 34, '#eef6fc'); t.ellisse(170, -30, 26, 26, '#ffffff'); for (let k = 0; k < 230; k++) { const x = SINISTRA + (k * k * 37 + k * 611) % TUTTA, y = -SOPRA + (k * k * 53 + k * 197) % 560; if (y < 120) t.rett(x, y, 2 + k % 2, 2 + k % 2, '#ffffff'); } }
    const collina = (y, ampia, alta, da, c) => { for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) t.rett(x, Math.round(y - Math.sin((x + da) / ampia) * alta - Math.sin((x + da) / (ampia * 0.37)) * alta * 0.3), 1, 300, c); };
    collina(74, 90, 16, 40, Z.colli[0]); collina(98, 64, 11, 170, Z.colli[1]);
    for (let x = SINISTRA + 14; x < LARGO + LATO_STANZA; x += 44) {     // gli alberi là fuori: tondi d'estate, spogli o carichi di neve d'inverno
      const n = sorte(x, 2), y = 118 + n % 12, r = 13 + n % 7;
      t.rett(x - 2, y - 6, 4, 60, Z.legno[2]);
      if (estate) { t.ellisse(x, y - 14, r, r * 0.95, Z.colli[3]); t.ellisse(x - 3, y - 18, r * 0.62, r * 0.55, Z.colli[2]); }
      else for (let k = 0; k < 3; k++) { t.poligono([[x, y - 44 + k * 11], [x - 8 - k * 4, y - 26 + k * 12], [x + 8 + k * 4, y - 26 + k * 12]], Z.colli[3]); t.poligono([[x, y - 44 + k * 11], [x - 6 - k * 3, y - 32 + k * 12], [x + 3 + k, y - 34 + k * 12]], Z.colli[0]); }
    }
    collina(142, 70, 6, 10, Z.colli[2]);
    // la vetrata da cui si vede l'altra stagione
    t.rett(crepata - 50, -150, 100, 330, Z.altro.cielo); t.poligono([[crepata - 50, 92], [crepata - 14, 78], [crepata + 20, 96], [crepata + 50, 84], [crepata + 50, 190], [crepata - 50, 190]], Z.altro.collo);
    for (let k = 0; k < 26; k++) t.rett(crepata - 48 + sorte(k, 7), -140 + sorte(k, 13) * 2, 2, 2, Z.altro.punto);
    // riflessi: righe chiare di traverso, piatte
    ridipingi(t, Object.fromEntries([[Z.cielo[0], Z.cielo[1]], [Z.cielo[1], Z.cielo[2]], [Z.cielo[2], estate ? '#fff8e0' : '#dcebf8']]), q => { for (const cx of finestre) { q.poligono([[cx - 40, 60], [cx + 10, -150], [cx + 26, -150], [cx - 24, 60]], NERO); q.poligono([[cx - 14, 60], [cx + 36, -150], [cx + 42, -150], [cx - 8, 60]], NERO); } });
    // il ferro delle vetrate: archi, montanti e traverse
    for (const cx of finestre) {
      for (const d of [-34, 0, 34]) { t.rett(cx + d - 1, -150, 3, 330, F); t.rett(cx + d + 1, -150, 1, 330, FS); }
      for (const y of [-90, -30, 30, 90, 150]) { t.rett(cx - 62, y, 124, 3, F); t.rett(cx - 62, y + 2, 124, 1, FS); }
      for (let g = 0; g <= 180; g += 1) for (const [r, c, s] of [[62, F, 4], [57, FS, 1], [30, F, 3]]) t.rett(cx + Math.cos(g * Math.PI / 180) * r, -150 - Math.sin(g * Math.PI / 180) * r, s, s, c);
      for (const g of [36, 72, 108, 144]) t.linea(cx + Math.cos(g * Math.PI / 180) * 30, -150 - Math.sin(g * Math.PI / 180) * 30, cx + Math.cos(g * Math.PI / 180) * 60, -150 - Math.sin(g * Math.PI / 180) * 60, F, 2);
      t.rett(cx + passo / 2 - 7, -SOPRA, 14, ALTO + SOPRA, F); t.rett(cx + passo / 2 - 7, -SOPRA, 3, ALTO + SOPRA, FL); t.rett(cx + passo / 2 + 3, -SOPRA, 4, ALTO + SOPRA, FS);
    }
    // la volta: costole che si incrociano, sempre dello stesso ferro
    t.rett(SINISTRA, -222, TUTTA, 8, F); t.rett(SINISTRA, -222, TUTTA, 2, FL); t.rett(SINISTRA, -216, TUTTA, 2, FS);
    for (const cx of finestre) for (const d of [-1, 1]) { t.linea(cx + d * passo / 2, -222, cx, -SOPRA + 60, F, 4); t.linea(cx, -222, cx + d * passo / 2, -SOPRA + 60, F, 3); }
    t.rett(SINISTRA, -SOPRA + 54, TUTTA, 8, F); t.rett(SINISTRA, -SOPRA + 60, TUTTA, 2, FS);
    if (!estate) for (const cx of finestre) { for (const d of [-34, 0, 34]) t.rett(cx + d - 3, 84, 8, 6, FL); for (const y of [-90, -30, 30, 90]) t.poligono([[cx - 62, y], [cx - 40, y], [cx - 62, y - 14]], FL); }   // la neve negli angoli dei vetri
    if (!estate) for (let y = -148; y < 170; y += 9) t.rett(crepata + 3 + sorte(y, 4) % 9, y, 3, 9, '#ffd98a'); else for (let y = -148; y < 170; y += 9) t.rett(crepata + 3 + sorte(y, 4) % 9, y, 3, 9, '#e4f4ff');       // la crepa
    t.rett(SINISTRA, 178, TUTTA, 100, Z.muro[2]);
    salva('sfondo-lontano-giardino' + (nome && '-inverno'), t);
  }
  { // 2. Medio: le colonne con i rampicanti, le aiuole lungo il muretto e il pavimento a scacchi
    const t = new Scena(LARGO, FONDO), [M, ML, MS] = Z.muro, [L, LL, LS] = Z.legno, foglie = (q, x, y, r, n) => { for (let k = 0; k < n; k++) { const g = sorte(x + k, y) * 3.7, d = r * (0.3 + (sorte(k, x) % 70) / 100), X = x + Math.cos(g) * d, Y = y + Math.sin(g) * d * 0.7; q.ellisse(X, Y, 4, 3, [V, V, VL, VS][k % 4]); } };
    for (const x of [-136, 136, 544, 816]) {
      t.pezzo(NERO, q => { q.rett(x - 7, -SOPRA, 14, 594, F); q.rett(x - 7, -SOPRA, 3, 594, FL); q.rett(x + 3, -SOPRA, 4, 594, FS); for (const y of [-150, 10, 160]) { q.rett(x - 11, y, 22, 9, F); q.rett(x - 11, y, 22, 2, FL); q.rett(x - 11, y + 7, 22, 2, FS); } q.rett(x - 14, 174, 28, 14, F); q.rett(x - 14, 174, 28, 3, FL); q.rett(x - 14, 184, 28, 4, FS); });
      t.pezzo(NERO, q => { let p = null; for (let y = 176; y > -SOPRA; y -= 5) { const X = x + Math.sin(y / 17) * 11; if (p) q.linea(...p, X, y, L, 3); p = [X, y]; } });      // il rampicante
      for (let y = 164; y > -SOPRA; y -= 13) { const X = x + Math.sin(y / 17) * 11, lato = sorte(y, x) % 2 ? 1 : -1; t.pezzo(estate ? NERO : '#3a4866', q => { q.poligono([[X, y], [X + lato * 8, y - 6], [X + lato * 13, y - 1], [X + lato * 7, y + 4]], sorte(y, 1) % 3 ? V : VL); q.linea(X, y, X + lato * 11, y - 1, estate ? VS : VL); }); if (sorte(y, x + 5) % 4 === 0) t.pezzo(NERO, q => { q.ellisse(X - lato * 5, y, 3, 3, Z.fiori[sorte(y, 8) % 3]); q.punto(X - lato * 5, y, '#ffd24a'); }); }
    }
    if (!estate) for (const y of [-214, -150, 10]) for (let x = SINISTRA + 4; x < LARGO + LATO_STANZA; x += 11) { const n = sorte(x, y); if (n < 34 && (y < -100 || Math.min(...[-136, 136, 544, 816].map(c => Math.abs(c - x))) < 12)) t.poligono([[x - 3, y + 8], [x + 3, y + 8], [x, y + 16 + n % 18]], n % 2 ? '#e4f8ff' : '#9cd0f0'); }
    // cesti appesi
    for (const x of [-204, -68, 204, 340, 476, 748, 884]) { const giu = -70 + sorte(x, 6) % 40; t.linea(x, -SOPRA, x, giu, FS, 1); t.linea(x, giu - 16, x - 15, giu, FS); t.linea(x, giu - 16, x + 15, giu, FS); t.pezzo(NERO, q => { foglie(q, x, giu, 22, 22); q.poligono([[x - 16, giu], [x + 16, giu], [x + 9, giu + 13], [x - 9, giu + 13]], L); q.rett(x - 16, giu, 32, 3, LL); }); for (const d of [-12, 1, 11]) t.pezzo(NERO, q => { q.ellisse(x + d, giu - 6 + d % 3, 3, 3, Z.fiori[(d + 12) % 3]); }); }
    // il muretto e le aiuole
    t.rett(SINISTRA, 158, TUTTA, 28, M); t.rett(SINISTRA, 158, TUTTA, 3, ML); t.rett(SINISTRA, 183, TUTTA, 3, MS);
    for (let r = 0; r < 3; r++) for (let x = SINISTRA + r % 2 * 13; x < LARGO + LATO_STANZA; x += 26) { t.rett(x, 162 + r * 7, 1, 7, MS); t.rett(x, 168 + r * 7, 26, 1, MS); }
    for (let x = SINISTRA + 20, k = 0; x < LARGO + LATO_STANZA; x += 62, k++) {
      const n = sorte(k, 17), y = 157;
      if (estate) {
        if (n % 3 === 0) { t.pezzo(NERO, q => { q.rett(x - 2, y - 34, 4, 34, L); q.ellisse(x, y - 44, 17, 15, V); q.ellisse(x - 4, y - 49, 9, 7, VL); }); for (const [a, b] of [[-8, -40], [6, -36], [3, -50], [11, -46]]) t.pezzo(NERO, q => { q.ellisse(x + a, y + b, 3, 3, '#ffb347'); q.punto(x + a - 1, y + b - 1, '#fff0b0'); }); t.pezzo(NERO, q => { q.poligono([[x - 13, y - 11], [x + 13, y - 11], [x + 10, y + 4], [x - 10, y + 4]], '#c8643c'); q.rett(x - 14, y - 12, 28, 4, '#e88a58'); }); }   // un arancio nel vaso
        else for (let d = -22; d < 24; d += 9) { const h = 14 + sorte(x + d, 4) % 16; t.pezzo(NERO, q => { q.linea(x + d, y, x + d + sorte(d, x) % 5 - 2, y - h, VS, 2); q.poligono([[x + d, y - 3], [x + d - 7, y - 10], [x + d - 1, y - 9]], V); q.ellisse(x + d + sorte(d, x) % 5 - 2, y - h, 4, 4, Z.fiori[sorte(d, k) % 3]); q.rett(x + d + sorte(d, x) % 5 - 2, y - h, 2, 2, '#b8641c'); }); }
      } else {
        if (n % 3 === 0) { t.pezzo('#3a4866', q => { q.rett(x - 2, y - 40, 4, 40, L); for (const [a, b, c, d] of [[0, -20, -14, -36], [0, -26, 13, -42], [0, -36, -6, -54], [0, -38, 7, -56], [-9, -31, -18, -32]]) { q.linea(x + a, y + b, x + c, y + d, L, 2); q.linea(x + a, y + b - 1, x + c, y + d - 1, '#ffffff'); } }); t.pezzo('#3a4866', q => { q.poligono([[x - 13, y - 11], [x + 13, y - 11], [x + 10, y + 4], [x - 10, y + 4]], '#8a5a64'); q.rett(x - 15, y - 14, 30, 6, '#ffffff'); }); }          // l'arancio dell'altra metà, spoglio
        else t.pezzo('#3a4866', q => { q.poligono([[x - 27, y], [x - 18, y - 10 - n % 7], [x - 4, y - 14 - n % 9], [x + 12, y - 11], [x + 26, y]], '#ffffff'); q.poligono([[x - 27, y], [x - 18, y - 6], [x - 2, y - 5], [x + 20, y - 3], [x + 26, y]], '#c8d8ec'); });
      }
    }
    if (!estate) for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 7) t.rett(x, 156, 7, 4 + sorte(x, 2) % 4, '#ffffff');
    // il pavimento: rombi in prospettiva
    const [A, B, C, D0] = Z.piastra; t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, A);
    let y = PAVIMENTO;
    for (let r = 0; y < FONDO; r++) { const h = 7 + r * 3, l = 30 + r * 9; for (let k = -20; k < 21; k++) if ((k + r) % 2) { const x0 = 340 + k * l, x1 = 340 + k * (l + 9); t.poligono([[x0, y], [x0 + l, y], [x1 + l + 9, y + h - 1], [x1, y + h - 1]], B); } t.rett(SINISTRA, y, TUTTA, 1, C); y += h; }
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, Z.buio);
    for (let k = 0; k < 150; k++) {                 // d'estate petali e ciuffi d'erba tra le piastre, d'inverno neve portata dal vento
      const x = SINISTRA + (k * k * 37 + k * 611) % TUTTA, Y = PAVIMENTO + 5 + (k * k * 29 + k * 83) % (FONDO - PAVIMENTO - 12);
      if (estate) { if (k % 4) t.rett(x, Y, 3, 1, Z.fiori[k % 3]); else { t.linea(x, Y, x - 2, Y - 4, VS); t.linea(x, Y, x + 1, Y - 6, V); t.linea(x, Y, x + 4, Y - 3, VL); } } else if (k % 5 === 0) { t.ellisse(x, Y + 2, 16 + k % 13, 3 + k % 3, '#c8d8ec'); t.ellisse(x, Y, 16 + k % 13, 3 + k % 3, '#ffffff'); } else t.rett(x, Y, 2, 1, D0);
    }
    salva('sfondo-medio-giardino' + (nome && '-inverno'), t);
  }
  { // 3. Vicino: le quinte. Foglie grandi e scure d'estate, rami carichi di neve e ghiaccioli d'inverno
    const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = Z.quinta;
    for (const [x, verso] of [[0, 1], [LARGO + 19, -1]]) {
      const X = d => x + verso * d;
      if (estate) for (const [y, l, su] of [[262, 58, -64], [246, 44, -96], [262, 36, -110], [40, 46, 38], [-20, 58, 26], [-90, 40, 34], [-170, 56, 30], [-250, 44, 36], [-330, 54, 28]]) {
        t.poligono([[X(-4), y], [X(l * 0.35), y + su * 0.35 - 13], [X(l), y + su], [X(l * 0.55), y + su * 0.45 + 11], [X(-4), y + 16]], y % 4 ? Q : QS);
        t.linea(X(0), y + 6, X(l - 4), y + su + 2, QL, 2); for (const k of [0.35, 0.6]) t.linea(X(l * k), y + su * k + 5, X(l * k + 9), y + su * k - 8, QL);
      } else {
        t.rett(verso > 0 ? x : x - 9, -SOPRA, 10, ALTO + SOPRA, QS); for (const [y, l, su] of [[180, 44, -36], [110, 34, -30], [20, 52, -32], [-60, 38, -34], [-150, 50, -30], [-240, 40, -32], [-330, 48, -28]]) {
          t.linea(X(4), y, X(l), y + su, Q, 5); t.linea(X(l * 0.5), y + su * 0.5, X(l * 0.8), y + su * 0.5 + 12, Q, 3); t.linea(X(6), y - 4, X(l), y + su - 4, '#e8f2fa', 3); t.linea(X(l * 0.5), y + su * 0.5 - 2, X(l * 0.8), y + su * 0.5 + 9, '#e8f2fa', 1);
          for (const k of [0.3, 0.6, 0.85]) t.poligono([[X(l * k) - 3, y + su * k + 2], [X(l * k) + 3, y + su * k + 2], [X(l * k), y + su * k + 14 + k * 10]], QL);
        }
        t.poligono([[X(-2), 262], [X(-2), 214], [X(24), 226], [X(52), 246], [X(66), 262]], '#e8f2fa'); t.poligono([[X(-2), 262], [X(-2), 236], [X(22), 244], [X(46), 256], [X(54), 262]], '#a8bcd8');
      }
    }
    salva('sfondo-vicino-giardino' + (nome && '-inverno'), t);
  }
}

/* ---------------------------------------------------------------------
   Sfondi del Pozzo. L'orlo: il parapetto di pietra bagnata, l'argano con i secchi, e il giorno che scende dall'alto. Il fondo: la stessa
   pietra vista da sotto, acqua scura, mucchi di monete, e dell'orlo resta solo una colonna di luce
   --------------------------------------------------------------------- */
const dado = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 100; };   // un numero fisso da 0 a 99
// La parete di un pozzo vista da dentro: i corsi si incurvano, e verso i lati le pietre si stringono. toni: [colore, luce], uno a caso per ogni pietra
function conca(t, da, fino, toni, giunto, { alto = 17, quante = 30, occhio = 120, curva = 0.42, fianchi = 0.46, scuri = toni } = {}) {
  for (let y = da; y < fino; y++) for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) {
    const u = (x - 340) / 760, k = curva * u * u, y0 = (y + occhio * k) / (1 + k), r = Math.floor(y0 / alto), giu = y0 - r * alto;
    const g = Math.asin(u) * quante / 1.6 + (r & 1) / 2 + 200, c = Math.floor(g), [tono, luce] = (Math.abs(u) > fianchi + dado(r, 3) / 900 ? scuri : toni)[dado(r, c) % toni.length];
    t.punto(x, y, giu < 1.2 || (g - c) * 1520 / quante / 1.05 < 1.6 ? giunto : giu < 2.6 ? luce : tono);
  }
}
const curvo = (x, y, occhio = 120, curva = 0.42) => { const u = (x - 340) / 760; return y + (y - occhio) * curva * u * u; };   // dove passa, in x, un corso che al centro sta a quell'altezza
const SOLDI = ['#e8b23c', '#ffe08a', '#9a6424', '#c48a2c'], SPENTI = ['#a88a48', '#d0b468', '#5c5038', '#8a7440'];
const soldo = (q, x, y, n, ORO = SOLDI) => { if (n % 4 === 3) { q.rett(x - 1, y - 3, 3, 6, ORO[3]); q.rett(x - 1, y - 3, 1, 6, ORO[1]); } else { q.ellisse(x, y + 1, 4, 2, ORO[2]); q.ellisse(x, y, 4, 2, n % 4 ? ORO[0] : ORO[3]); q.rett(x - 2, y - 1, 3, 1, ORO[1]); } };
const mucchio = (t, x, base, l, h, seme, ORO = SOLDI, contorno = NERO) => t.pezzo(contorno, q => {       // un mucchio di monete, con la cima storta
  const cima = d => h * Math.pow(Math.max(0, 1 - Math.abs(d) / l), 0.72) * (0.86 + dado(Math.round(d / 7), seme) / 500);
  for (let d = -l; d <= l; d++) q.rett(x + d, base - cima(d), 1, cima(d) + 1, ORO[3]);
  for (let k = 0; k < l * h / 13; k++) { const d = (dado(k, seme) / 50 - 1) * l * 0.95 + dado(k, seme + 9) % 5, a = cima(d); if (a > 4) soldo(q, Math.round(x + d), Math.round(base - 2 - dado(k, seme + 5) / 100 * (a - 3)), dado(k, seme + 7), ORO); }
});
const secchio = (q, x, y, s, W) => {                                   // appeso: il manico è già teso dalla corda
  q.linea(x, y - 15 * s, x - 9 * s, y, W[4]); q.linea(x, y - 15 * s, x + 9 * s, y, W[4]);
  q.poligono([[x - 10 * s, y], [x + 10 * s, y], [x + 7 * s, y + 17 * s], [x - 7 * s, y + 17 * s]], W[0]); q.poligono([[x - 10 * s, y], [x - 4 * s, y], [x - 3 * s, y + 17 * s], [x - 7 * s, y + 17 * s]], W[1]); q.poligono([[x + 5 * s, y], [x + 10 * s, y], [x + 7 * s, y + 17 * s], [x + 3 * s, y + 17 * s]], W[2]);
  q.rett(x - 10 * s, y + 3 * s, 20 * s, 2, W[3]); q.rett(x - 8 * s, y + 12 * s, 16 * s, 2, W[3]); q.ellisse(x, y, 10 * s, 2 * s, W[2]);
};
const corda = (q, x, da, a, [c, s]) => { for (let y = da; y < a; y++) { q.rett(x - 1, y, 3, 1, c); q.punto(x - 1 + ((y >> 1) % 3 + 3) % 3, y, s); } };

{ // L'orlo
  const MURO = [['#6f8a8c', '#8ba6a4'], ['#678284', '#829d9c'], ['#78948f', '#96b0a8'], ['#6c8784', '#88a39c']], FIANCO = [['#587276', '#6d888a'], ['#526b70', '#678184'], ['#5e787a', '#748e8e'], ['#566f70', '#6b8584']], GIUNTO = '#465e64';
  const BUIO = [['#2c5068', '#3a6480'], ['#284a62', '#365e78'], ['#305670', '#406a86']], M = ['#5f8c46', '#90bc58', '#3c6238'], LEGNO = ['#8a5e3c', '#b48452', '#5c3c28', '#8c98a4', '#5a6470'], FUNE = ['#d8bc7c', '#94744a'];
  const muschio = (q, x, y, l, h, n) => { for (let d = 0; d < l; d++) { const pieno = Math.min(1, (Math.min(d, l - 1 - d) + 1.5) / 6), a = Math.max(2, h * pieno * (0.4 + dado(Math.floor((x + d) / 3), n) / 160)), su = pieno > 0.7 && dado(Math.floor((x + d) / 4), n + 3) < 60 ? 2 : pieno > 0.4 ? 1 : 0; q.rett(x + d, y - su, 1, a + su, M[0]); q.rett(x + d, y - su, 1, 2, M[1]); q.rett(x + d, y + a - 1, 1, 1, M[2]); if (pieno > 0.6 && dado(Math.floor((x + d) / 2), n + 1) < 24) q.rett(x + d, y + a, 1, 3 + dado(Math.floor((x + d) / 2), n + 2) % 7, M[2]); } };
  { // 1. Lontano: la parete tonda con le nicchie, il bordo dall'altra parte del pozzo e, sotto, il buio
    const t = new Scena(LARGO, ALTO);
    conca(t, -SOPRA, ALTO, MURO, GIUNTO, { scuri: FIANCO });
    // in cima la bocca: un cielo tondo e chiaro, con le erbe sul bordo
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) { const y = curvo(x, -176); t.rett(x, -SOPRA, 1, y + SOPRA, '#eef4d8'); t.rett(x, -SOPRA, 1, Math.max(0, y - 74 + SOPRA), '#cfe6ea'); t.rett(x, y, 1, 11, '#a9bfae'); t.rett(x, y, 1, 3, '#dfe8cc'); t.rett(x, y + 11, 1, 3, GIUNTO); }
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 5) { const y = curvo(x, -176), n = dado(x, 31); if (n < 62) { t.linea(x, y, x + n % 7 - 3, y - 5 - n % 11, M[n % 2]); t.linea(x + 1, y, x + 4 + n % 4, y - 4 - n % 6, M[2]); } }
    // le nicchie: in ognuna un lumino e i biglietti di chi aveva finito le monete
    for (const [k, X] of [-268, -82, 104, 576, 762, 948].entries()) {
      const y = Math.round(curvo(X, 84)), u = Math.abs(X - 340) / 760, r = Math.round(24 - u * 10);
      arcoVuoto(t, X, y, r + 6, 26, '#93aaa4'); arcoVuoto(t, X, y, r + 4, 26, '#a9bfb4'); arcoVuoto(t, X, y, r, 26, '#24424e'); arcoVuoto(t, X + 3, y, r - 4, 24, '#1c3440');
      for (let g = 15; g < 180; g += 25) t.linea(X + Math.cos(g * Math.PI / 180) * (r + 1), y - 26 - Math.sin(g * Math.PI / 180) * (r + 1), X + Math.cos(g * Math.PI / 180) * (r + 6), y - 26 - Math.sin(g * Math.PI / 180) * (r + 6), GIUNTO);
      t.rett(X - r - 8, y, r * 2 + 16, 5, '#a9bfb4'); t.rett(X - r - 8, y, r * 2 + 16, 2, '#cddccc'); t.rett(X - r - 8, y + 5, r * 2 + 16, 2, GIUNTO);
      for (const [d, h] of k % 2 ? [[-9, 9], [2, 13], [10, 7]] : [[-6, 12], [7, 8]]) { t.rett(X + d - 2, y - h, 5, h, '#e8e0cc'); t.rett(X + d + 1, y - h, 2, h, '#b4ac9c'); t.rett(X + d - 1, y - h - 5, 3, 4, '#ffb347'); t.rett(X + d, y - h - 6, 1, 4, '#fff0b0'); }
      muschio(t, X - r - 8, y + 6, r + 4, 9, 40 + k);
    }
    // l'acqua che cola dai giunti, e il muschio che le va dietro
    for (const X of [-340, -196, -6, 38, 196, 262, 430, 494, 660, 700, 846, 1010]) {
      const y = Math.round(curvo(X, -110 + dado(X, 5))), a = 90 + dado(X, 7);
      for (let d = 0; d < a; d++) { const l = 9 - d / a * 6 + dado(d >> 3, X) % 3; t.rett(X - l / 2, y + d, l, 1, '#4f6c74'); if (dado(d >> 3, X + 1) < 55) t.rett(X, y + d, 1, 1, '#a4c4cc'); }
      const l = 13 + dado(X, 9) % 12; muschio(t, X - 5 - dado(X, 10) % 12, y - 2, l, 9, X & 63); muschio(t, X - 2 - dado(X, 11) % 14, y + 17, l * 0.8, 7, X & 31);
    }
    // il giorno scende di traverso: due lame larghe e una sottile, piatte
    const chiari = {}; for (const [scuro, luce] of [['#6f8a8c', '#a5bba6'], ['#678284', '#9cb39f'], ['#78948f', '#b0c4aa'], ['#6c8784', '#a1b8a1'], ['#8ba6a4', '#c4d4b6'], ['#829d9c', '#bbccb0'], ['#96b0a8', '#cedcba'], ['#88a39c', '#c0d0b2'], [GIUNTO, '#748c80'], ['#587276', '#86a092'], ['#526b70', '#7e988c'], ['#5e787a', '#8ea698'], ['#566f70', '#839c8e'], ['#6d888a', '#a0b6a2'], ['#678184', '#98b09e'], ['#748e8e', '#a8bca6'], ['#6b8584', '#9cb2a0'],
      [M[0], '#8cb45a'], [M[1], '#bcd878'], [M[2], '#66904a'], ['#4f6c74', '#86a49c'], ['#a4c4cc', '#e4f0e0'], ['#93aaa4', '#c4d2b8'], ['#a9bfb4', '#dce6c8'], ['#24424e', '#38585c'], ['#1c3440', '#2c4a50']]) chiari[scuro] = luce;
    ridipingi(t, chiari, q => { for (const [x, l] of [[286, 62], [366, 18], [566, 74], [42, 44], [-150, 60], [862, 40]]) q.poligono([[x + 88, -176], [x + 88 + l, -176], [x + l * 1.12, 118], [x - 4, 118]], NERO); });
    // il bordo dall'altra parte, e dentro il pozzo che scende
    const sotto = new Scena(LARGO, ALTO); conca(sotto, 100, ALTO, BUIO, '#1a3448', { alto: 13, quante: 38 });
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) {
      const y = Math.round(118 - 0.00006 * (x - 340) ** 2);
      for (let Y = y; Y < ALTO; Y++) t.punto(x, Y, sotto.leggi(x + LATO_STANZA, Y + SOPRA));
      t.rett(x, y, 1, 13, '#9cb2a6'); t.rett(x, y, 1, 4, '#d4e0c8'); t.rett(x, y + 13, 1, 5, '#16303f'); if (((x % 34) + 34) % 34 === 0) t.rett(x, y + 1, 1, 12, '#5c7674');
      if (dado(Math.floor(x / 9), 12) < 34) { t.rett(x, y - 1, 1, 5 + dado(Math.floor(x / 2), 14) % 5, M[0]); t.rett(x, y - 2, 1, 2, M[1]); }
    }
    for (let k = 0; k < 90; k++) { const x = SINISTRA + dado(k, 1) * 15 + dado(k, 2) % 15, y = 142 + dado(k, 3) % 40; t.rett(x, y, 2 + k % 3, 1, k % 3 ? '#5c94b0' : '#e8c060'); }      // giù, l'acqua e qualche moneta che brilla
    salva('sfondo-lontano-pozzo', t);
  }
  { // 2. Medio: l'argano sopra al vuoto, le corde con i secchi, il parapetto e le lastre bagnate
    const t = new Scena(LARGO, FONDO), P = '#90a6a2', PL = '#c4d4c4', PS = '#647c80', PN = '#40565e';
    // corde tese da una parte all'altra, con i biglietti dei desideri appesi
    for (const [x0, y0, x1, y1, giu] of [[-400, -40, 222, -62, 40], [458, -62, 1080, -40, 40], [-400, -190, 1080, -190, 46]]) {
      let p = null; const passi = Math.round((x1 - x0) / 6), punti = []; for (let k = 0; k <= passi; k++) { const q = k / passi, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * giu; if (p) t.linea(...p, x, y, FUNE[1], 2); p = [x, y]; if (k % 5 === 3) punti.push(p); }
      t.pezzo(NERO, q => { for (const [k, [x, y]] of punti.entries()) { const n = dado(k, 60), c = ['#f0ead8', '#e8c8a8', '#c4dce0', '#f0ead8'][n % 4], h = 11 + n % 6; q.poligono([[x - 4, y + 1], [x + 4, y + 1], [x + 4 + n % 3 - 1, y + h], [x - 4 + n % 3 - 1, y + h]], c); q.rett(x - 2, y + 4, 4, 1, '#8c8478'); q.rett(x - 2, y + 7, 3, 1, '#8c8478'); } });
    }
    // i secchi: qualcuno è fermo a metà strada da anni
    for (const [x, y, s] of [[-262, 60, 1.2], [-96, 6, 1], [70, 84, 1.25], [604, 58, 1.25], [762, 10, 1], [930, 74, 1.2]]) { corda(t, x, -SOPRA, y - 14 * s, FUNE); t.pezzo(NERO, q => secchio(q, x, y, s, LEGNO)); }
    // l'argano: due pali, il tamburo con la corda avvolta, il tettuccio di scandole
    for (const x of [236, 444]) t.pezzo(NERO, q => { q.rett(x - 7, 26, 14, 150, LEGNO[0]); q.rett(x - 7, 26, 4, 150, LEGNO[1]); q.rett(x + 3, 26, 4, 150, LEGNO[2]); for (const y of [50, 92, 131]) q.rett(x - 1, y, 1, 14, LEGNO[2]); q.rett(x - 9, 146, 18, 5, LEGNO[3]); q.rett(x - 9, 146, 18, 1, '#c8d4dc'); q.rett(x - 9, 72, 18, 14, LEGNO[4]); q.rett(x - 9, 72, 18, 2, LEGNO[3]); });
    for (const d of [-1, 1]) t.pezzo(NERO, q => q.linea(340 + d * 98, 56, 340 + d * 74, 32, LEGNO[0], 6));
    t.pezzo(NERO, q => { q.rett(222, 75, 238, 8, LEGNO[4]); q.rett(222, 75, 238, 2, LEGNO[3]); q.rett(268, 68, 144, 22, LEGNO[0]); q.rett(268, 68, 144, 5, LEGNO[1]); q.rett(268, 84, 144, 6, LEGNO[2]); for (const x of [264, 408]) { q.rett(x, 63, 8, 32, LEGNO[0]); q.rett(x, 63, 8, 4, LEGNO[1]); } });
    t.pezzo(NERO, q => { for (let x = 300; x < 378; x += 5) { q.rett(x, 66, 4, 26, FUNE[0]); q.rett(x + 4, 66, 1, 26, FUNE[1]); q.rett(x, 87, 4, 5, FUNE[1]); } });
    t.pezzo(NERO, q => { q.linea(462, 79, 470, 100, LEGNO[4], 4); q.rett(466, 98, 18, 6, LEGNO[1]); q.rett(466, 102, 18, 2, LEGNO[2]); });       // la manovella
    t.pezzo(NERO, q => { secchio(q, 340, 113, 1.3, LEGNO); });
    for (const [x, y] of [[334, 137], [346, 140]]) t.rett(x, y, 1, 5, '#c4e6f4');     // perde
    t.pezzo(NERO, q => { q.poligono([[196, 32], [484, 32], [440, -14], [240, -14]], LEGNO[2]); for (let r = 0; r < 4; r++) for (let k = 0; k < 24; k++) { const y = -14 + r * 11.5, da = 240 - r * 11, a = 440 + r * 11, l = (a - da) / 18, x = da + (k - (r & 1) / 2) * l, n = dado(r, k); if (x + l < da + 2 || x > a - 2) continue; const X0 = Math.max(da - 2, x), X1 = Math.min(a + 2, x + l - 1); q.rett(X0, y, X1 - X0, 11 + n % 3, n < 22 ? M[0] : n < 50 ? '#7c5a44' : '#92694a'); q.rett(X0, y, X1 - X0, 2, n < 22 ? M[1] : '#b48a62'); } q.rett(232, -20, 216, 8, LEGNO[0]); q.rett(232, -20, 216, 2, LEGNO[1]); });
    // il parapetto: pietre grosse sotto a un bordo levigato dalle corde
    t.rett(SINISTRA, 148, TUTTA, 38, PN);
    for (let r = 0; r < 2; r++) for (let k = -1; k < 38; k++) { const x = SINISTRA + k * 42 + r * 21, n = dado(k, r + 80), y = 159 + r * 13, c = [['#7c9294', '#98aca8'], ['#738a8c', '#8ea4a2'], ['#869c98', '#a4b8ae']][n % 3]; t.rett(x + 1, y, 40, 12, c[0]); t.rett(x + 1, y, 40, 2, c[1]); t.rett(x + 1, y + 10, 40, 2, PS); if (n < 25) { t.linea(x + 10, y + 2, x + 14, y + 7, PN); t.linea(x + 14, y + 7, x + 13, y + 11, PN); } }
    t.pezzo(NERO, q => { q.rett(SINISTRA, 146, TUTTA, 12, P); q.rett(SINISTRA, 146, TUTTA, 4, PL); q.rett(SINISTRA, 155, TUTTA, 3, PS); });
    for (let x = SINISTRA + 24; x < LARGO + LATO_STANZA; x += 58) t.rett(x, 147, 1, 11, PS);
    for (const x of [-262, 70, 604, 930]) { t.rett(x - 3, 146, 6, 3, PS); t.rett(x - 3, 149, 6, 1, PL); }        // i solchi delle corde
    for (let k = 0; k < 17; k++) { const x = SINISTRA + 20 + k * 88 + dado(k, 90) % 40, l = 22 + dado(k, 91) % 34; if (Math.abs(x + l / 2 - 340) > 54) muschio(t, x, 145, l, 13, k + 92); }
    // una fila di monete lasciate lì, una corda arrotolata e un secchio rovesciato
    for (const [x, n] of [[166, 3], [180, 1], [505, 4], [522, 2], [-190, 3], [838, 4]]) t.pezzo(NERO, q => { for (let k = 0; k < n; k++) { q.ellisse(x, 145 - k * 3, 5, 2, k % 2 ? SOLDI[0] : SOLDI[3]); q.rett(x - 3, 144 - k * 3, 4, 1, SOLDI[1]); } });
    // le lastre
    const v = yy => 1 + (yy - PAVIMENTO) / 90, A = [['#8ea19f', '#a8bab2'], ['#869998', '#9fb2ab'], ['#97aaa5', '#b2c3b8']], J = '#566c72';
    t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, J);
    let y = PAVIMENTO + 2;
    [8, 11, 14, 18, 22, 27, 32, 38, 44, 50].forEach((h, r) => { for (let i = -19; i < 19; i++) { const X = (d, yy) => 340 + ((i + (r % 2) / 2) * 44 + d) * v(yy), c = A[dado(i, r + 200) % 3], b = y + h - 2; t.poligono([[X(0, y), y], [X(42.6, y), y], [X(42.6, b), b], [X(0, b), b]], c[0]); t.linea(X(0, y), y, X(42.6, y), y, c[1]); if (dado(i, r + 220) < 16) { t.linea(X(12, y), y + 1, X(18, b), y + h * 0.6, J); t.linea(X(18, b), y + h * 0.6, X(17, b), b, J); } if (dado(i, r + 240) < 13) for (let d = 0; d < 26; d += 1) t.rett(X(d, b), b - dado(d, i) % 3, 2, 3, M[d % 5 ? 0 : 1]); } y += h; });
    ridipingi(t, { [A[0][0]]: '#b8c8b4', [A[0][1]]: '#d2dec4', [A[1][0]]: '#b0c0ae', [A[1][1]]: '#cad8be', [A[2][0]]: '#c2d0ba', [A[2][1]]: '#dce6cc', [J]: '#7c9088', [M[0]]: '#8cb45a', [M[1]]: '#bcd878' }, q => { for (const [x, l] of [[212, 86], [322, 24], [520, 96], [20, 64], [-190, 80], [820, 60]]) q.poligono([[x, PAVIMENTO], [x + l, PAVIMENTO], [x + l * 1.5 - 130, FONDO], [x - 190, FONDO]], NERO); });     // la luce arriva fin qui
    for (const [x, yy, l] of [[112, 232, 40], [418, 206, 30], [566, 246, 46], [286, 292, 58], [-120, 214, 44], [806, 224, 48], [-262, 262, 50], [500, 348, 70], [180, 388, 76], [962, 280, 52]]) {      // pozzanghere
      const a = Math.max(3, l * 0.13); t.ellisse(x, yy, l, a, '#4c6a76'); t.ellisse(x + l * 0.5, yy + a * 0.5, l * 0.6, a * 0.8, '#4c6a76'); t.ellisse(x, yy + 1, l - 3, a - 1, '#7ba6b6'); t.ellisse(x + l * 0.5, yy + a * 0.5 + 1, l * 0.6 - 3, a * 0.8 - 1, '#7ba6b6'); t.rett(x - l * 0.5, yy - a * 0.3, l * 0.6, 1, '#dcf0ec'); t.rett(x + l * 0.2, yy + a * 0.6, l * 0.4, 1, '#b4d6dc');
    }
    for (const [x, yy, n] of [[150, 214, 0], [262, 240, 1], [470, 236, 2], [610, 216, 4], [386, 262, 1], [40, 256, 2], [330, 318, 0], [230, 344, 4], [446, 384, 1], [-60, 246, 2], [740, 250, 0]]) t.pezzo('#46585c', q => soldo(q, x, yy, n));
    t.pezzo(NERO, q => { for (const [k, r] of [[0, 17], [1, 16], [2, 14]]) { q.ellisse(554, 188 - k * 4, r, 5, FUNE[1]); q.ellisse(554, 187 - k * 4, r, 4, FUNE[0]); } q.ellisse(554, 179, 7, 2, LEGNO[2]); q.linea(568, 189, 586, 195, FUNE[0], 2); });
    t.pezzo(NERO, q => { q.poligono([[96, 174], [118, 170], [119, 193], [97, 189]], LEGNO[0]); q.poligono([[96, 174], [118, 170], [118, 176], [96, 179]], LEGNO[1]); q.ellisse(118, 181, 5, 12, LEGNO[2]); q.ellisse(118, 181, 3, 9, '#2c2028'); q.rett(101, 173, 2, 17, LEGNO[3]); });
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#2c3c44');
    salva('sfondo-medio-pozzo', t);
  }
  { // 3. Vicino: due pilastri di pietra bagnata con il muschio, e le corde che passano davanti
    const t = new Scena(LARGO + 20, ALTO, 0), S = '#25363c', L = '#38504e', C = '#54706a', V = '#30502e', VL = '#4c7440';
    for (const [x, verso] of [[0, 1], [LARGO + 19, -1]]) {
      const r = (da, y, l, a, c) => t.rett(verso > 0 ? x + da : x - da - l + 1, y, l, a, c);
      for (let k = 0; k < 24; k++) { const y = -SOPRA + k * 29, l = 15 + dado(k, 300) % 9; r(0, y, l, 28, k % 2 ? S : '#2a3e42'); r(0, y, l, 2, L); r(l - 2, y, 2, 28, L); if (dado(k, 301) < 55) for (let d = 0; d < l + 3; d++) { r(d, y - 2, 1, 5 + dado(d, k) % 8, V); r(d, y - 2, 1, 2, VL); } }
      r(0, 222, 34, 40, S); r(0, 222, 34, 3, C); r(0, 244, 46, 18, '#2a3e42'); r(0, 244, 46, 2, L); for (let d = 0; d < 46; d++) { const y = d < 34 ? 220 : 242; r(d, y, 1, 4 + dado(d, 310 + verso) % 7, V); r(d, y, 1, 2, VL); }
      for (const [k, d] of [[0, 40], [1, 60]]) { const X = x + verso * d, giu = [118, -14][k]; corda(t, X, -SOPRA, giu, ['#7a6444', '#4c3c30']); if (k) { t.rett(X - 3, giu, 7, 6, '#4c3c30'); t.rett(X - 2, giu + 6, 5, 7, '#7a6444'); } }
      const X = x + verso * 40; t.poligono([[X - 1, 118], [X + 2, 118], [X + 2, 130], [X + 7, 136], [X + 7, 144], [X + 1, 149], [X - 5, 146], [X - 6, 140], [X - 3, 140], [X - 2, 144], [X + 1, 145], [X + 4, 142], [X + 4, 138], [X - 1, 132]], '#1e2a30');     // un gancio vuoto
    }
    salva('sfondo-vicino-pozzo', t);
  }
}
{ // Il fondo
  const MURO = [['#2f5a76', '#457892'], ['#2a526e', '#3f708a'], ['#34627e', '#4c809a']], FIANCO = [['#24465e', '#335c74'], ['#204058', '#2e566e'], ['#294d66', '#38637c']], GIUNTO = '#183248', ACQUA = ['#1f4a66', '#2a5c7a', '#173a54'], LUCE = ['#5f9cb4', '#a8dcec', '#e4fbff'], CATENA = ['#7c8ea0', '#4a5a70'];
  const maglie = (q, x, da, a, c = CATENA) => { for (let y = da; y < a; y += 9) { q.rett(x - 2, y, 5, 1, c[0]); q.rett(x - 2, y, 1, 7, c[0]); q.rett(x + 2, y, 1, 7, c[1]); q.rett(x - 2, y + 6, 5, 1, c[1]); q.rett(x, y + 6, 1, 4, c[0]); } };
  const archi = [-300, -140, 20, 660, 820, 980];
  { // 1. Lontano: la parete che sale, gli scoli da cui cade l'acqua e la luce dell'orlo, lontanissima
    const t = new Scena(LARGO, ALTO);
    conca(t, -SOPRA, ALTO, MURO, GIUNTO, { scuri: FIANCO });
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) { const y = curvo(x, 62), h = 3 + dado(Math.floor(x / 5), 400) % 6; for (let Y = Math.round(y); Y < y + h; Y++) t.punto(x, Y, '#6fa0a4'); t.rett(x, y + h, 1, 1, '#456f78'); if (dado(Math.floor(x / 4), 401) < 26) t.rett(x, y + h, 1, 3 + dado(Math.floor(x / 4), 402) % 13, '#3c6a6c'); }       // fin dove arrivava l'acqua
    for (const [k, X] of archi.entries()) {
      const y = 150, r = 34 - Math.abs(X - 340) / 60;
      arcoVuoto(t, X, y, r + 7, 62, GIUNTO); arcoVuoto(t, X, y, r + 6, 62, '#4c7e96'); arcoVuoto(t, X, y, r + 1, 62, GIUNTO); arcoVuoto(t, X, y, r, 62, '#10263a'); arcoVuoto(t, X + (X < 340 ? 6 : -6), y, r - 9, 56, '#0c1c2e');
      for (let g = 12; g < 180; g += 22) t.linea(X + Math.cos(g * Math.PI / 180) * (r + 1), y - 62 - Math.sin(g * Math.PI / 180) * (r + 1), X + Math.cos(g * Math.PI / 180) * (r + 6), y - 62 - Math.sin(g * Math.PI / 180) * (r + 6), GIUNTO, 2);
      if (k % 2) for (const d of [-r * 0.6, -r * 0.2, r * 0.2, r * 0.6]) { t.rett(X + d - 1, y - 62 - Math.sqrt(r * r - d * d), 3, 100, '#3a5068'); t.rett(X + d - 1, y - 62 - Math.sqrt(r * r - d * d), 1, 100, '#5c7890'); }
      else for (const [d, l] of [[-9, 5], [-1, 8], [10, 4]]) { t.rett(X + d, y - 58 + Math.abs(d), l, 90, '#3f7c98'); t.rett(X + d, y - 58 + Math.abs(d), 1, 90, LUCE[1]); t.rett(X + d + 3, y - 40, 1, 60, LUCE[0]); }
    }
    for (const X of [-222, -60, 104, 196, 470, 580, 742, 906]) { const y = curvo(X, -230 + dado(X, 5) * 2), l = 3 + dado(X, 6) % 3; t.rett(X, y, l, 180 - y, '#2c607c'); t.rett(X + 1, y, 1, 180 - y, LUCE[0]); }
    // la colonna di luce: due strisce piatte, una dentro l'altra. In cima l'orlo è una moneta chiara
    const [M1, M2] = [{}, {}]; for (const [c, uno, due] of [['#2f5a76', '#47809a', '#74aebe'], ['#2a526e', '#407792', '#6ca6b8'], ['#34627e', '#4e8aa2', '#7eb8c4'], ['#457892', '#62a0b4', '#9cd0d4'], ['#3f708a', '#5a96ac', '#92c8ce'], ['#4c809a', '#6ca8ba', '#a8d8d8'], [GIUNTO, '#2c5a74', '#528ca2'], ['#6fa0a4', '#90c0bc', '#bce0d0'], ['#456f78', '#5c929c', '#88bcbe'], ['#3c6a6c', '#588e92', '#84b8b8'], ['#2c607c', '#4886a0', '#7ab4c4'], [LUCE[0], '#8cc8d8', '#c0ecec']]) { M1[c] = uno; M2[uno] = due; }
    ridipingi(t, M1, q => q.poligono([[284, -200], [396, -200], [470, 190], [210, 190]], NERO));
    ridipingi(t, M2, q => q.poligono([[310, -200], [370, -200], [408, 190], [272, 190]], NERO));
    // più su la canna si perde nel buio: gli ultimi corsi visti da sotto, uno dentro l'altro, e in mezzo l'orlo
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) { const y = curvo(x, -196); t.rett(x, -SOPRA, 1, y + SOPRA, '#12283c'); t.rett(x, y, 1, 5, '#4c7e96'); t.rett(x, y + 5, 1, 3, GIUNTO); }
    for (const [rx, ry, c] of [[330, 92, '#1a3850'], [322, 88, '#1e4058'], [230, 66, '#2a526e'], [222, 62, '#2f5a76'], [146, 44, '#47809a'], [138, 40, '#4e8aa2'], [84, 27, '#a8dcec'], [76, 23, '#eef4d8']]) t.ellisse(340, -322, rx, ry, c);
    ridipingi(t, { '#12283c': '#24506a', '#1a3850': '#2f6480', '#1e4058': '#34708a', '#2a526e': '#407792', '#2f5a76': '#47809a', '#47809a': '#6ca6b8', '#4e8aa2': '#74aebe', '#4c7e96': '#7ab4c4', [GIUNTO]: '#2c5a74' }, q => q.poligono([[300, -312], [380, -312], [404, -190], [276, -190]], NERO));
    t.rett(300, -324, 80, 2, '#5c6a5c'); for (const d of [-40, 38]) t.rett(340 + d, -330, 2, 18, '#5c6a5c'); t.poligono([[292, -330], [388, -330], [374, -340], [306, -340]], '#5c6a5c');     // il tettuccio dell'argano, da quaggiù
    // mucchi di monete là dietro, tutti dello stesso oro spento
    for (const [x, l, h] of [[560, 90, 32], [130, 84, 30], [-60, 110, 40], [760, 120, 46], [-250, 90, 36], [920, 100, 38], [340, 150, 50]]) mucchio(t, x, 172, l, h, 600 + l, SPENTI, '#2c3c44');
    t.rett(SINISTRA, 168, TUTTA, 100, ACQUA[2]);
    salva('sfondo-lontano-pozzo-fondo', t);
  }
  { // 2. Medio: le catene, i mucchi d'oro con ciò che la gente ha perso, e l'acqua bassa piena di monete
    const t = new Scena(LARGO, FONDO), LEGNO = ['#5c5a58', '#80807a', '#3c3c44', '#7c8ea0', '#4a5a70'];
    for (const [x, y] of [[-330, 96], [-190, 20], [-30, 70], [150, 46], [526, 66], [706, 30], [870, 84], [1020, 10]]) { maglie(t, x, -SOPRA, y); t.pezzo(NERO, q => q.scritta(x - 4, y, ['...aa...', '...aa...', '...ab...', '...aab..', '....aab.', '.....ab.', 'a....ab.', 'ab..aab.', '.aaaab..', '..bbb...'], { a: CATENA[0], b: CATENA[1] })); }
    corda(t, 340, -SOPRA, 92, ['#b4b494', '#6c7468']); t.pezzo(NERO, q => secchio(q, 340, 108, 1.35, ['#7a6a54', '#a89878', '#4c463e', '#9cb0bc', '#5a6a7c']));     // lo stesso secchio, dall'altra parte
    for (const [x, y] of [[332, 134], [347, 139]]) t.rett(x, y, 1, 6, LUCE[2]);
    // un gradino di pietra sommerso, poi i mucchi
    for (let k = -1; k < 38; k++) { const x = SINISTRA + k * 42, n = dado(k, 430); t.rett(x, 170, 42, 16, GIUNTO); t.rett(x + 1, 170, 40, 14, ['#3a6680', '#34607a', '#406e88'][n % 3]); t.rett(x + 1, 170, 40, 2, '#6c9eb2'); }
    for (const [x, l, h, n] of [[-300, 74, 40, 1], [-160, 50, 24, 2], [-10, 80, 46, 3], [118, 58, 30, 4], [560, 66, 34, 5], [690, 84, 48, 6], [838, 52, 24, 7], [980, 78, 42, 8]]) mucchio(t, x, 187, l, h, n + 440);
    const su = (x, y, f) => t.pezzo(NERO, q => f(q, x, y));
    su(118, 160, (q, x, y) => { for (const d of [-15, 1]) q.scritta(x + d, y - 19, ['.ooooooo....', '.ollooos....', '.abaaaac....', '.abaaaac....', '..baaac.....', '..baaac.....', '..baaac.....', '..baaac.....', '..baaaac....', '..baaaaaac..', '..baaaaaaac.', '..aaaaaaaac.', '..kkkkkkkkk.', '..kk..kkkkk.'].flatMap((r, i) => (i > 3 && i < 9 ? [r, r] : [r])).slice(0, 19), { o: '#d8a868', l: '#f0cc90', s: '#a87848', a: '#9a5a38', b: '#c88452', c: '#6c3c28', k: '#3c2a28' }); });       // un paio di stivali, quasi nuovi
    su(560, 154, (q, x, y) => { q.poligono([[x - 12, y], [x - 14, y - 13], [x - 7, y - 7], [x, y - 16], [x + 7, y - 7], [x + 14, y - 13], [x + 12, y]], SOLDI[0]); q.rett(x - 12, y - 4, 25, 4, SOLDI[3]); q.rett(x - 12, y - 4, 25, 1, SOLDI[1]); for (const d of [-7, 0, 7]) q.rett(x + d - 1, y - 3, 2, 2, '#e05a5a'); });      // una corona, non si sa di chi
    su(16, 144, (q, x, y) => { q.linea(x - 14, y + 10, x + 12, y - 16, '#9cb0bc', 3); q.ellisse(x + 15, y - 19, 7, 7, '#9cb0bc'); q.ellisse(x + 15, y - 19, 4, 4, '#24465e'); q.linea(x - 12, y + 8, x - 6, y + 13, '#9cb0bc', 3); q.linea(x - 6, y + 2, x, y + 7, '#9cb0bc', 3); });      // una chiave grande
    su(704, 142, (q, x, y) => { q.ellisse(x, y - 8, 11, 11, '#e8e0cc'); q.ellisse(x, y - 8, 9, 9, '#c4d4d8'); q.linea(x, y - 8, x, y - 14, NERO); q.linea(x, y - 8, x + 4, y - 6, NERO); q.rett(x - 2, y - 22, 5, 4, '#e8e0cc'); });     // un orologio fermo
    su(-170, 166, (q, x, y) => { q.poligono([[x - 16, y - 8], [x + 16, y - 8], [x + 9, y + 2], [x - 9, y + 2]], '#a85a4c'); q.rett(x - 16, y - 8, 33, 2, '#d08a70'); q.rett(x - 1, y - 26, 2, 18, LEGNO[1]); q.poligono([[x + 2, y - 25], [x + 14, y - 12], [x + 2, y - 11]], '#e8e0cc'); });    // una barchetta
    // l'acqua: fasce scure sempre più larghe, e sotto il fondo di monete
    t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, ACQUA[0]);
    let y = PAVIMENTO; for (let r = 0; y < FONDO; r++) { const h = 4 + r * 2.4; for (let k = 0; k < 34; k++) { const l = 30 + r * 9 + dado(k, r) , x = SINISTRA + (dado(k, r + 460) * 15 + k * 7) % TUTTA; t.ellisse(x, y + h / 2, l, Math.max(1, h * 0.36), k % 3 ? ACQUA[1] : ACQUA[2]); } y += h; }
    // riflessi: gli archi al rovescio e l'oro dei mucchi, tagliati a strisce
    for (const X of archi) for (let r = 0; r < 14; r++) { const Y = PAVIMENTO + 4 + r * 5, l = 26 - r + dado(r, X) % 8; t.rett(340 + (X - 340) * (1 + r * 0.035) - l, Y, l * 2, 2, '#12304a'); }
    for (const [x, l] of [[-300, 60], [-10, 66], [118, 46], [560, 52], [690, 68], [980, 62]]) for (let r = 0; r < 7; r++) { const Y = PAVIMENTO + 3 + r * 4, m = l * (1 - r / 8) - dado(r, x) % 9; if (m > 2) t.rett(x - m + dado(r, x + 1) % 7, Y, m * 2, 1, r % 2 ? '#a88a48' : '#7c7a50'); }
    const vero = yy => 1 + (yy - PAVIMENTO) / 90;
    // la luce sull'acqua: una pozza chiara, con il bordo a scatti
    const CHIARA = { [ACQUA[0]]: '#3f7e98', [ACQUA[1]]: '#4c90a8', [ACQUA[2]]: '#34708a' }, VIVA = { '#3f7e98': '#6cb0c0', '#4c90a8': '#80c4ce', '#34708a': '#5ca0b4' };
    for (const [tabella, l, a] of [[CHIARA, 190, 36], [VIVA, 104, 19]]) ridipingi(t, tabella, q => { for (let d = -a; d <= a; d++) { const m = l * Math.sqrt(1 - (d / a) ** 2) + (d & 2 ? 9 : -5) + dado(d >> 1, l) % 9; q.rett(340 - m, 224 + d, m * 2, 1, NERO); } });
    for (let k = 0; k < 420; k++) {               // le monete sul fondo: poche brillano davvero
      const Y = PAVIMENTO + 7 + Math.pow(dado(k, 470) / 100 + dado(k, 471) / 10000, 1.3) * (FONDO - PAVIMENTO - 12), x = SINISTRA + dado(k, 472) * 15 + dado(k, 473) % 15, s = Math.min(2.2, 0.55 + vero(Y) * 0.32), n = dado(k, 474), vivo = Math.hypot(x - 340, (Y - 224) * 4) < 170;
      t.ellisse(x, Y + 1, 3.2 * s, 1.3 * s, '#143248'); t.ellisse(x, Y, 3.2 * s, 1.3 * s, n < 30 || vivo ? SOLDI[0] : n < 65 ? '#8c8450' : '#5c7058'); if (n < 30 || vivo) t.rett(x - 2, Y - 1, 3, 1, SOLDI[1]); if (n < 7) { t.rett(x + 2, Y - 5, 1, 5, '#fff6d0'); t.rett(x, Y - 3, 5, 1, '#fff6d0'); }
    }
    for (const [x, Y, r] of [[340, 224, 26], [340, 224, 48], [96, 246, 30], [574, 236, 34], [214, 296, 44], [470, 330, 52], [-120, 232, 34], [812, 240, 36], [318, 402, 60]]) for (let g = 0; g < 360; g += 1.2) if (Math.floor(g / 40) % 3) t.rett(340 + (x - 340) + Math.cos(g * Math.PI / 180) * r, Y + Math.sin(g * Math.PI / 180) * r * 0.2, 2, 1, Math.abs(x - 340) < 5 && Y < 300 ? LUCE[2] : LUCE[0]);     // cerchi, dove è appena caduta una goccia
    for (let k = 0; k < 110; k++) { const Y = PAVIMENTO + 5 + dado(k, 480) * 2.5, x = SINISTRA + dado(k, 481) * 15 + dado(k, 482) % 15, l = 6 + dado(k, 483) % 18; t.rett(x, Y, l, 1, k % 4 ? LUCE[0] : LUCE[1]); }
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 1, LUCE[0]); for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 9) if (dado(x, 490) < 45) t.rett(x, PAVIMENTO, 7, 2, LUCE[1]);
    salva('sfondo-medio-pozzo-fondo', t);
  }
  { // 3. Vicino: rocce scure con qualche moneta sopra, e due catene
    const t = new Scena(LARGO + 20, ALTO, 0), S = '#0f2234', L = '#1c3a52', C = '#3c6a84';
    for (const [x, verso] of [[0, 1], [LARGO + 19, -1]]) {
      const X = d => x + verso * d, r = (da, y, l, a, c) => t.rett(verso > 0 ? x + da : x - da - l + 1, y, l, a, c);
      for (let k = 0; k < 24; k++) { const y = -SOPRA + k * 29, l = 13 + dado(k, 500) % 9; r(0, y, l, 28, S); r(0, y, l, 1, L); r(l - 2, y, 2, 28, L); }
      t.poligono([[X(-2), 262], [X(-2), 196], [X(16), 204], [X(26), 222], [X(48), 232], [X(66), 262]], S); t.linea(X(0), 197, X(16), 204, C, 2); t.linea(X(16), 204, X(26), 222, L, 2); t.linea(X(27), 222, X(48), 232, C, 2); t.linea(X(48), 232, X(64), 260, L, 2);
      for (const [d, y, n] of [[8, 198, 0], [36, 226, 1], [43, 229, 4], [41, 225, 0]]) soldo(t, X(d), y, n);
      maglie(t, X(38), -SOPRA, 40, ['#33506a', '#1c3048']); maglie(t, X(58), -SOPRA, -60, ['#33506a', '#1c3048']);
      for (let k = 0; k < 6; k++) t.rett(X(26) + verso * k * 0, 226 + k * 0, 1, 1, L);
    }
    salva('sfondo-vicino-pozzo-fondo', t);
  }
}

/* ---------------------------------------------------------------------
   Sfondi di Casa: il borgo di notte, identico e vuoto. Le stelle stanno in fila, tutte le finestre sono accese e dietro non si muove nessuno.
   Sulla piazza una tavola apparecchiata per il paese intero. spente: quante cose si sono dimenticate, a ognuna si spegne una casa su quattro
   --------------------------------------------------------------------- */
for (const spente of [0, 1, 2, 3]) {
  const CIELO = '#232a5c', LUCE = ['#ffc020', '#ffee88', '#c87818'], BUIA = ['#1c2140', '#2c3258', '#141830'], nome = spente ? `-${spente}` : '';
  const accesa = k => (((k % 4) + 4) % 4) >= spente;
  // Una finestra a quattro vetri. Con la luce accesa si vede la tenda tirata, e nessuna ombra
  const vetro = (q, x, y, l, h, luce, cornice) => {
    const [c, su, giu] = luce ? LUCE : BUIA;
    q.rett(x - 2, y - 2, l + 4, h + 4, cornice); q.rett(x, y, l, h, c); q.rett(x, y, 3, h, su); q.rett(x + l - 3, y, 3, h, su); q.rett(x, y + h - 2, l, 2, giu);
    q.rett(x + (l >> 1) - 1, y, 2, h, cornice); q.rett(x, y + (h >> 1) - 1, l, 2, cornice); q.rett(x - 3, y + h + 2, l + 6, 2, cornice);
  };
  { // 1. Lontano: il cielo con le stelle in fila, la luna, le colline e le case in fondo
    const t = new Scena(LARGO, ALTO);
    t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, CIELO);
    for (let r = 0, y = -396; y < 40; y += 26, r++) for (let x = SINISTRA + 10 + r % 2 * 17; x < LARGO + LATO_STANZA; x += 34) { t.rett(x, y, 2, 2, r % 3 ? '#8c98d0' : '#e8ecff'); }     // troppo ordinate per essere vere
    t.ellisse(500, -96, 40, 40, '#4c5490'); t.ellisse(500, -96, 34, 34, '#f4ecd0'); for (const [a, b, r] of [[-12, -8, 7], [9, 5, 9], [-6, 14, 5], [14, -14, 4]]) t.ellisse(500 + a, -96 + b, r, r, '#d8ccac');
    const colle = (c, base, alto, passo, n) => { for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) { const y = base - alto * (0.5 + 0.5 * Math.sin(x / passo + n)) - alto * 0.3 * Math.sin(x / passo * 2.3 + n * 2); t.rett(x, Math.round(y), 1, ALTO - y, c); } };
    colle('#1c2250', 74, 34, 96, 1); colle('#181d44', 100, 22, 60, 4);
    for (let k = -8; k < 21; k++) {            // le case in fondo, una uguale all'altra
      const x = k * 54 + 8, y = 88 + ((k * 7) % 3 + 3) % 3 * 5;
      t.pezzo('#10142f', q => { q.rett(x, y, 40, ALTO - y, '#2e3568'); q.rett(x, y, 6, ALTO - y, '#242a56'); q.poligono([[x - 4, y], [x + 20, y - 19], [x + 44, y]], '#232850'); q.rett(x + 28, y - 18, 5, 12, '#232850'); });
      for (const [a, b] of [[8, 8], [24, 8], [8, 26], [24, 26]]) { const s = accesa(k + (a > 8)); t.rett(x + a, y + b, 8, 9, s ? LUCE[0] : BUIA[0]); t.rett(x + a, y + b, 8, 2, s ? LUCE[1] : BUIA[1]); t.rett(x + a + 3, y + b, 1, 9, '#232850'); }
    }
    salva('sfondo-lontano-casa' + nome, t);
  }
  { // 2. Medio: le facciate attorno alla piazza, i lampioni, la tavola e l'acciottolato
    const t = new Scena(LARGO, FONDO), MURI = [['#8a7a9c', '#a898b8', '#645678'], ['#9c8478', '#bca498', '#705c5c'], ['#6c84a0', '#90a8c0', '#4c6080'], ['#8c8a70', '#aca88c', '#646050']], TETTI = [['#8a3c48', '#b05c60', '#5c2838'], ['#4c4a7c', '#6c6aa0', '#343258'], ['#7a5038', '#9c6e50', '#543428']], TRAVE = '#3c2c38';
    for (let k = -4; k < 11; k++) {
      const x = k * 104 - 20, l = 96, su = 34 + ((k * 5) % 4 + 4) % 4 * 9, [M, ML, MS] = MURI[((k * 3) % 4 + 4) % 4], [T, TL, TS] = TETTI[((k * 2) % 3 + 3) % 3], s = accesa(k), cx = x + l / 2;
      t.pezzo(NERO, q => {
        q.rett(x, su, l, 152 + 26 - su, M); q.rett(x, su, 8, 178 - su, MS); q.rett(x + l - 4, su, 4, 178 - su, ML);
        for (let n = 0; n < 9; n++) { const a = x + 12 + dado(n, k + 40) % (l - 28), b = su + 8 + dado(n, k + 60) % (160 - su); q.rett(a, b, 8, 1, n % 2 ? MS : ML); q.rett(a + 3, b + 3, 7, 1, n % 2 ? MS : ML); }
        q.rett(x, su + 48, l, 5, TRAVE); q.rett(x, su + 48, l, 1, '#5c4654'); for (const a of [0, l - 5]) q.rett(x + a, su, 5, 178 - su, TRAVE);
        q.rett(x, 170, l, 8, '#5c5870'); q.rett(x, 170, l, 2, '#7c7890');
      });
      t.pezzo(NERO, q => {                      // il tetto a scaglie e il camino che fuma solo dove è acceso
        q.rett(x + l - 26, su - 46, 12, 30, '#645678'); q.rett(x + l - 28, su - 48, 16, 5, '#8a7a9c');
        q.poligono([[x - 8, su + 3], [x + 12, su - 34], [x + l - 12, su - 34], [x + l + 8, su + 3]], T);
        for (let r = 0; r < 4; r++) for (let a = x - 2 - r * 0 + r % 2 * 5; a < x + l; a += 10) { const Y = su - 31 + r * 9, m = (Y - su + 34) * 20 / 37; if (a > x + 12 - m && a + 7 < x + l - 12 + m) { q.rett(a, Y, 8, 1, TL); q.rett(a, Y + 1, 1, 5, TS); } }
        q.rett(x - 8, su, l + 16, 3, TS);
      });
      if (s) for (const [a, b, r] of [[0, -58, 5], [6, -68, 7], [2, -82, 6]]) t.ellisse(x + l - 20 + a, su + b, r, r * 0.8, '#4c5490');
      vetro(t, x + 16, su + 14, 22, 24, s, TRAVE); vetro(t, x + l - 38, su + 14, 22, 24, s, TRAVE);
      const px = k % 2 ? x + 16 : x + l - 40, fx = k % 2 ? x + l - 44 : x + 16;
      vetro(t, fx, su + 68, 28, 178 - su - 68 - 34, s, TRAVE);
      t.pezzo(NERO, q => { q.rett(fx - 4, 178 - 26, 36, 7, '#6e4a34'); for (let i = 0; i < 5; i++) { q.ellisse(fx + i * 7, 150 - i % 2 * 2, 4, 4, '#3c6238'); q.rett(fx + i * 7 - 1, 147 - i % 2 * 2, 3, 3, ['#d8586c', '#ffd45a', '#ffffff'][(i + k + 9) % 3]); } });
      t.pezzo(NERO, q => { q.rett(px, 178 - 50, 24, 50, '#5c3c30'); q.rett(px + 2, 130, 20, 46, '#7a5240'); q.rett(px + 11, 130, 1, 46, '#5c3c30'); q.rett(px + 17, 154, 3, 3, '#ffd45a'); q.rett(px - 3, 176, 30, 3, '#7c7890'); });
    }
    // lampioni accesi, anche quando le case si spengono
    for (const x of [-250, 32, 236, 444, 648, 910]) t.pezzo(NERO, q => { q.rett(x - 2, 96, 4, 84, '#343c5c'); q.rett(x - 2, 96, 1, 84, '#6c7ca4'); q.rett(x - 6, 174, 12, 6, '#343c5c'); q.poligono([[x - 6, 96], [x - 9, 76], [x + 9, 76], [x + 6, 96]], LUCE[0]); q.rett(x - 2, 80, 4, 13, LUCE[1]); q.poligono([[x - 11, 76], [x, 66], [x + 11, 76]], '#343c5c'); });
    // la piazza
    const [A, B, C, D] = ['#4c4a68', '#5e5c7c', '#36344e', '#6e6c90']; t.rett(SINISTRA, 180, TUTTA, FONDO - 180, A);
    let y = PAVIMENTO; for (let r = 0; y < FONDO; r++) { const h = 6 + r * 2, l = 17 + r * 5; for (let x = SINISTRA - l + r % 2 * l / 2; x < LARGO + LATO_STANZA; x += l) { const n = dado(Math.round(x / l), r + 90); t.rett(x + 1, y + 1, l - 3, h - 2, n < 30 ? B : n < 38 ? D : A); t.rett(x + 1, y + h - 1, l - 3, 1, C); t.rett(x + l - 2, y + 1, 1, h - 2, C); } t.rett(SINISTRA, y, TUTTA, 1, C); y += h; }
    t.rett(SINISTRA, 180, TUTTA, 6, '#6e6c90'); t.rett(SINISTRA, 184, TUTTA, 2, C);
    // la tavola: un posto per ognuno, e le sedie tutte vuote
    for (let x = 92; x < 600; x += 34) t.pezzo(NERO, q => { q.rett(x, 138, 16, 3, '#8a5e3c'); q.rett(x, 138, 3, 30, '#6e4a34'); q.rett(x + 13, 138, 3, 30, '#6e4a34'); q.rett(x + 3, 146, 10, 3, '#8a5e3c'); });
    t.pezzo(NERO, q => { q.rett(76, 158, 536, 6, '#fbf4e4'); q.rett(76, 158, 536, 1, '#ffffff'); q.rett(76, 164, 536, 14, '#d4c8c4'); for (let x = 76; x < 612; x += 16) { q.rett(x, 164, 2, 14, '#b0a4ac'); q.poligono([[x, 178], [x + 16, 178], [x + 8, 184]], '#d4c8c4'); } q.rett(76, 170, 536, 1, '#d8586c'); });
    for (let x = 100, k = 0; x < 600; x += 34, k++) {
      t.rett(x - 8, 157, 16, 2, '#a8aebe'); t.rett(x - 6, 156, 12, 1, '#ffffff'); t.rett(x + 10, 151, 4, 6, '#9fc8e0'); t.rett(x + 10, 151, 1, 6, '#ffffff');
      if (k % 3 === 1) t.pezzo(NERO, q => { q.rett(x + 17, 146, 3, 12, '#fbf4e4'); q.rett(x + 17, 142, 3, 4, '#ffb347'); q.rett(x + 18, 141, 1, 4, '#fff0b0'); });
    }
    salva('sfondo-medio-casa' + nome, t);
  }
  if (!spente) { // 3. Vicino: a sinistra un panno steso con i vestiti di cinque persone, a destra lo spigolo di una casa con l'insegna
    const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = ['#1f1d38', '#34315a', '#14122a'], F = LARGO + 19;
    t.rett(0, -SOPRA, 16, ALTO + SOPRA, Q); t.rett(14, -SOPRA, 2, ALTO + SOPRA, QL); for (let y = -SOPRA; y < ALTO; y += 13) t.rett(0, y, 14, 1, QS);
    t.linea(15, -52, 74, -40, QL); for (const [x, l, h] of [[20, 13, 24], [36, 9, 16], [48, 12, 28], [63, 7, 12]]) { const y = -52 + (x - 15) * 12 / 59; t.rett(x, y, l, h, Q); t.rett(x, y, l, 2, QL); t.rett(x - 3, y, 3, 8, Q); t.rett(x + l, y, 3, 8, Q); }
    t.poligono([[0, 262], [0, 210], [18, 214], [32, 232], [40, 262]], Q); for (const [a, b] of [[8, 214], [18, 220], [28, 234], [12, 236]]) { t.rett(a, b, 4, 4, QL); t.rett(a + 1, b + 1, 2, 2, '#8c4c68'); }
    t.rett(F - 20, -SOPRA, 21, ALTO + SOPRA, Q); t.rett(F - 21, -SOPRA, 2, ALTO + SOPRA, QL); for (let y = -SOPRA; y < ALTO; y += 13) t.rett(F - 19, y, 20, 1, QS);
    t.rett(F - 62, 6, 42, 3, QL); for (const d of [54, 30]) t.rett(F - d, 9, 1, 8, QL); t.rett(F - 60, 17, 36, 22, Q); t.rett(F - 60, 17, 36, 2, QL); t.rett(F - 50, 25, 16, 2, '#c8862c'); t.rett(F - 46, 30, 8, 2, '#c8862c');
    salva('sfondo-vicino-casa', t);
  }
}

/* ------------------------------------------------------------------------
   Sfondi della Stampede: il cimitero di notte, dopo che le tombe si sono aperte. La luna è rossa, il cancello è sfondato e in fondo c'è la torre
   --------------------------------------------------------------------- */
{
  const CIELO = '#1a1c3c', PIETRA = ['#6a7090', '#8c94b4', '#484c6a'], TERRA_MOSSA = ['#4a3a3c', '#6a5450', '#2e2430'], SPETTRO = ['#8fb4ff', '#d4e4ff'];
  // Un abete, solo la sagoma
  const abete = (t, x, y, h, c) => { for (let k = 0; k < 4; k++) { const Y = y - h + k * h / 4.6, l = h * (0.12 + k * 0.075); t.poligono([[x, Y - 6], [x + l, Y + h / 3.6], [x - l, Y + h / 3.6]], c); } t.rett(x - 2, y - h * 0.1, 4, h * 0.1 + 2, c); };
  { // 1. Lontano: la luna rossa dietro alla torre, le nubi e la linea degli abeti
    const t = new Scena(LARGO, ALTO);
    t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, CIELO);
    for (let k = 0; k < 90; k++) t.rett(SINISTRA + dado(k, 3) / 100 * TUTTA + dado(k, 4) / 9, -SOPRA + dado(k, 5) / 100 * (SOPRA + 40), 1 + k % 5 % 2, 1 + k % 5 % 2, k % 3 ? '#5c6494' : '#a8b0d8');
    const LX = 210, LY = -40;
    t.ellisse(LX, LY, 62, 62, '#3a2140'); t.ellisse(LX, LY, 52, 52, '#c8483c'); for (const [a, b, r] of [[-20, -12, 11], [16, 8, 15], [-8, 24, 8], [22, -22, 7], [-30, 14, 5]]) t.ellisse(LX + a, LY + b, r, r * 0.9, '#9c3438');
    for (const [x, y, l] of [[-120, -90, 120], [150, -58, 150], [270, -20, 110], [470, -110, 140], [640, -60, 160], [20, -150, 110], [820, -130, 130], [-240, -30, 120]]) { t.rett(x, y, l, 5, '#2a2a52'); t.rett(x + 14, y - 5, l - 40, 5, '#2a2a52'); t.rett(x + 8, y + 5, l - 26, 3, '#2a2a52'); }
    // la torre, che arriva più in alto di dove si vede
    t.pezzo('#0e1026', q => { q.rett(440, -SOPRA, 74, SOPRA + 130, '#20234a'); q.rett(440, -SOPRA, 12, SOPRA + 130, '#181a3a'); for (let y = -SOPRA + 8; y < 120; y += 44) { q.rett(434, y, 86, 7, '#2a2e5c'); q.rett(434, y + 6, 86, 1, '#14163a'); } });
    for (let y = -SOPRA + 24, k = 0; y < 100; y += 44, k++) for (const a of [18, 46]) { t.rett(440 + a, y, 9, 15, '#0e1026'); if (dado(k, a) < 30) { t.rett(441 + a, y + 1, 7, 13, '#c8862c'); t.rett(444 + a, y + 1, 1, 13, '#0e1026'); } }
    const colle = (c, base, alto, passo, n) => { for (let x = SINISTRA; x < LARGO + LATO_STANZA; x++) { const y = base - alto * (0.5 + 0.5 * Math.sin(x / passo + n)); t.rett(x, Math.round(y), 1, ALTO - y, c); } };
    colle('#171935', 112, 24, 88, 2);
    for (let x = SINISTRA, k = 0; x < LARGO + LATO_STANZA; x += 19, k++) abete(t, x, 150, 52 + dado(k, 8) / 3, '#12142c');
    colle('#0f1126', 158, 8, 50, 1);
    salva('sfondo-lontano-cimitero', t);
  }
  { // 2. Medio: la cancellata, le lapidi dei boss spaccate e le fosse da cui sono usciti
    const t = new Scena(LARGO, FONDO), [E1, E2, E3, E4] = ['#33453f', '#425850', '#263531', '#1d2826'];
    for (let x = SINISTRA; x < LARGO + LATO_STANZA; x += 13) {       // le punte della cancellata: qualcuna è piegata, qualcuna manca
      const k = Math.round((x - SINISTRA) / 13), n = dado(k, 31), storta = n < 12 ? 7 : n < 20 ? -6 : 0;
      if (n > 92) continue;
      t.pezzo(NERO, q => { q.linea(x + storta, 98, x, 182, '#2c3150', 3); q.poligono([[x + storta - 4, 98], [x + storta, 88], [x + storta + 4, 98]], '#3c4268'); });
    }
    for (const y of [112, 164]) { t.rett(SINISTRA, y, TUTTA, 4, '#3c4268'); t.rett(SINISTRA, y + 3, TUTTA, 1, NERO); }
    for (const x of [-300, -96, 108, 380, 640, 872]) t.pezzo(NERO, q => { const [P, L, S] = PIETRA; q.rett(x, 92, 26, 90, P); q.rett(x, 92, 5, 90, S); q.rett(x + 22, 92, 4, 90, L); q.rett(x - 4, 86, 34, 8, L); q.rett(x - 4, 92, 34, 2, S); for (const y of [112, 134, 158]) q.rett(x, y, 26, 1, S); q.ellisse(x + 13, 78, 8, 8, P); q.ellisse(x + 11, 76, 4, 4, L); });
    t.rett(SINISTRA, 180, TUTTA, FONDO - 180, E1); t.rett(SINISTRA, 180, TUTTA, 3, E2);
    for (let k = 0; k < 620; k++) { const x = SINISTRA + dado(k, 11) / 100 * TUTTA + dado(k, 12) / 7, d = dado(k, 13), y = 185 + (d + dado(k, 14) / 100) / 100 * (FONDO - 190), g = 1 + (y - 180) / 70; t.rett(x, y, Math.round(3 * g), 1, k % 3 ? E3 : E2); if (k % 4 === 0) { t.rett(x, y - 2 * g, 1, Math.round(2 * g), E2); t.rett(x + 3, y - 3 * g, 1, Math.round(3 * g), E2); } }
    // Una lapide grande: intera, spaccata a metà o rovesciata, con davanti la fossa aperta. Sulla pietra resta un segno di luce fredda
    const lapide = (x, y, g, rotta) => {
      const [P, L, S] = PIETRA, l = 17 * g, h = 50 * g;
      t.pezzo(NERO, q => {
        if (rotta) q.poligono([[x - l, y], [x - l, y - h * 0.62], [x - l * 0.3, y - h * 0.44], [x + l * 0.2, y - h * 0.66], [x + l, y - h * 0.38], [x + l, y]], P);
        else { q.rett(x - l, y - h * 0.78, l * 2, h * 0.78, P); q.ellisse(x, y - h * 0.78, l, l * 0.8, P); }
        q.rett(x - l, y - h * (rotta ? 0.6 : 0.78), 4 * g, h * (rotta ? 0.6 : 0.78), S); if (!rotta) q.rett(x + l - 3 * g, y - h * 0.7, 2 * g, h * 0.7, L);
        q.rett(x - l - 4 * g, y - 6 * g, l * 2 + 8 * g, 6 * g, L); q.rett(x - l - 4 * g, y - 2 * g, l * 2 + 8 * g, 2 * g, S);
      });
      if (rotta) t.pezzo(NERO, q => { q.poligono([[x + l + 7 * g, y + 1], [x + l + 12 * g, y - 13 * g], [x + l + 30 * g, y - 7 * g], [x + l + 28 * g, y + 2]], P); q.linea(x + l + 13 * g, y - 12 * g, x + l + 29 * g, y - 7 * g, L); });
      else { t.rett(x - 1.5 * g, y - h * 0.8, 3 * g, 18 * g, S); t.rett(x - 6 * g, y - h * 0.68, 12 * g, 3 * g, S); }
      t.linea(x - l * 0.5, y - h * 0.4, x + 2, y - h * 0.24, S); t.linea(x + 2, y - h * 0.24, x - 4, y - 7 * g, S);
    };
    const fossa = (x, y, l, h) => {
      const [T, TL, TS] = TERRA_MOSSA;
      t.pezzo(NERO, q => { q.ellisse(x, y, l + 9, h + 5, T); for (let k = 0; k < 16; k++) { const a = k * 0.4, X = x + Math.cos(a) * (l + 6), Y = y + Math.sin(a) * (h + 3); q.ellisse(X, Y, 5 + dado(k, x) / 25, 3 + dado(k, y) / 40, k % 3 ? T : TL); } });
      t.ellisse(x, y, l, h, TS); t.ellisse(x, y + 2, l - 4, h - 2, '#120f1c');
      for (let k = 0; k < 5; k++) { const X = x - l * 0.6 + k * l * 0.3; t.rett(X, y - h * 0.2 + k % 2 * 2, 3, 2, SPETTRO[k % 2]); }
    };
    for (const [x, y, g, r] of [[-262, 194, 1, 1], [-150, 190, 0.9, 0], [-24, 196, 1, 0], [62, 192, 0.8, 1], [196, 194, 1, 1], [300, 190, 0.8, 0], [470, 192, 1.05, 0], [570, 196, 0.9, 1], [716, 192, 1, 0], [806, 196, 0.9, 1], [934, 192, 1, 0]]) { fossa(x, y + 13 * g, 25 * g, 7 * g); lapide(x, y, g, r); }
    // la vanga del becchino, piantata lì
    t.pezzo(NERO, q => { q.linea(388, 146, 394, 196, '#8a6444', 3); q.rett(380, 143, 16, 4, '#a87c54'); q.poligono([[386, 192], [402, 190], [402, 206], [395, 212], [388, 207]], '#8c94b4'); });
    t.rett(390, 196, 8, 3, '#8c2430'); t.rett(393, 199, 3, 6, '#8c2430');
    // due lampade fredde ancora accese
    for (const x of [-66, 416, 660]) t.pezzo(NERO, q => { q.rett(x - 2, 128, 4, 66, '#343c5c'); q.rett(x - 2, 128, 1, 66, '#6c7ca4'); q.rett(x - 6, 189, 12, 5, '#343c5c'); q.rett(x - 7, 110, 14, 18, SPETTRO[0]); q.rett(x - 3, 113, 6, 11, SPETTRO[1]); q.rett(x - 9, 106, 18, 4, '#343c5c'); q.rett(x - 8, 127, 16, 3, '#343c5c'); });
    // terra smossa e impronte grandi che vengono avanti
    for (const [x, y, l] of [[60, 236, 44], [250, 262, 60], [500, 246, 52], [700, 274, 70], [-160, 256, 60], [400, 330, 80], [120, 350, 90], [620, 372, 90]]) { t.ellisse(x, y, l, l / 7, E4); for (let k = 0; k < 9; k++) t.rett(x - l * 0.8 + k * l * 0.19, y - 2 + dado(k, x) / 30, 5, 2, TERRA_MOSSA[k % 2]); }
    salva('sfondo-medio-cimitero', t);
  }
  { // 3. Vicino: due lapidi storte e i rami secchi
    const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL] = ['#15162e', '#2a2c50'], F = LARGO + 19;
    t.poligono([[0, 262], [0, 196], [12, 188], [30, 192], [36, 262]], Q); t.linea(12, 188, 30, 192, QL, 2); t.linea(30, 193, 36, 262, QL); t.rett(10, 208, 16, 2, QL); t.rett(12, 214, 12, 2, QL);
    t.poligono([[F, 262], [F, 206], [F - 20, 200], [F - 36, 208], [F - 40, 262]], Q); t.linea(F - 36, 208, F - 20, 200, QL, 2); t.linea(F, 206, F - 20, 200, QL, 2); t.rett(F - 28, 220, 18, 2, QL);
    const ramo = (x, y, a, l, s) => { if (l < 8) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; t.linea(x, y, X, Y, Q, s); ramo(X, Y, a - 0.5, l * 0.68, Math.max(1, s - 2)); ramo(X, Y, a + 0.42, l * 0.72, Math.max(1, s - 2)); };
    ramo(0, 26, -0.35, 44, 7); ramo(0, -60, 0.1, 38, 6); ramo(F, 10, Math.PI + 0.3, 46, 7); ramo(F, -80, Math.PI - 0.1, 40, 6);
    salva('sfondo-vicino-cimitero', t);
  }
}

// Uno scudo di luce che va in pezzi, e uno che si richiude. Stelle: cadono sui bersagli
const ORO = ['#ffffff', '#fff0b0', '#ffd45a', '#f0a83c'];
striscia('scudoRotto', 96, 96, [16, 28, 38, 44, 47].map((r, i) => t => {
  for (let k = 0; k < 14; k++) {
    const g = k * Math.PI / 7 + (k % 2) * 0.2, d = r * (k % 3 ? 1 : 0.76), x = 48 + Math.cos(g) * d, y = 48 + Math.sin(g) * d, m = [9, 8, 6, 4, 2][i] - (k % 2);
    t.poligono([[x - m, y + m * 0.4], [x + m * 0.3, y - m], [x + m, y + m * 0.8]], ORO[k % 4]);
  }
  if (i < 2) t.ellisse(48, 48, 15 - i * 7, 15 - i * 7, '#ffffff');
}));
striscia('scudoSu', 96, 96, [47, 40, 33, 36].map((r, i) => t => {
  for (let g = 0; g < 360; g += 1) { const a = g * Math.PI / 180, rotto = i < 2 && g % 60 < 22 - i * 8; if (!rotto) for (let j = 0; j < 4 - (i === 3); j++) t.punto(48 + Math.cos(a) * (r - j), 48 + Math.sin(a) * (r - j), j < 1 ? '#ffffff' : '#ffd45a'); }
}));
striscia('stelle', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  [[9, 0, 4], [21, 2, 3], [31, 1, 4], [41, 3, 3], [25, 0, 5]].forEach(([x, dopo, m], k) => {
    const y = Math.min(58, 6 + (i * 1.7 - dopo * 0.5) * 20);
    if (y < 7) return;
    if (y < 56) { t.linea(x + m * 2, y - 16, x + 1, y - 2, '#f0a83c', 2); t.linea(x + m, y - 9, x, y, '#ffffff'); }
    t.poligono([[x, y - m], [x + m, y], [x, y + m], [x - m, y]], k % 2 ? '#ffd45a' : '#fff0b0'); t.rett(x - 1, y - 1, 2, 2, '#ffffff');
  });
}));

// Tizzoni: piovono sui bersagli e restano accesi a terra. Fiammella: quando le braci bruciano
striscia('tizzoni', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  [[7, 1, 4], [16, 0, 5], [25, 2, 4], [33, 0, 4], [41, 1, 5], [21, 3, 4]].forEach(([x, dopo, m], k) => {
    const y = Math.min(59 - k % 3 * 2, 4 + (i * 1.7 - dopo * 0.5) * 20);
    if (y < 5) return;
    if (y < 52) t.rett(x + m / 2 - 1, y - 9, 2, 7, '#d9542b');
    t.rett(x, y - m / 2, m, m, '#d9542b'); t.rett(x, y - m / 2, m - 1, m - 1, '#ff9a3c'); t.rett(x + 1, y - m / 2 + 1, 2, 2, i === 4 ? '#ff9a3c' : '#fff0a8');
  });
}));
// Spine: i rovi escono da terra sotto ai bersagli, e poi rientrano
striscia('spine', 48, 64, [0.35, 0.8, 1, 1, 0.45].map((q, i) => t => {
  for (const [x, h, piega] of [[6, 22, -5], [15, 38, -3], [24, 50, 2], [33, 36, 4], [42, 20, 6]]) {
    const a = Math.round(h * q), X = x + Math.round(piega * q), y = 60;
    t.pezzo(NERO, g => { g.poligono([[x - 3, y], [X, y - a], [x + 3, y]], '#4f7a3a'); });
    t.linea(x + 1, y - 2, X, y - a + 3, '#a8d070');
    if (q > 0.7) for (const [k, s] of [[0.35, -1], [0.6, 1]]) { const Y = Math.round(y - a * k), c = Math.round(x + (X - x) * k); t.linea(c, Y, c + s * 4, Y - 3, '#ffe0b8'); }
  }
  if (i > 0 && i < 4) for (const [x, y] of [[4, 34], [40, 30], [11, 16], [36, 12]]) t.rett(x + i, y - i * 3, 2, 2, '#ff8468');
}));
striscia('fiammella', 32, 40, [9, 17, 24, 19, 10].map((h, i) => t => {
  for (const [x, k] of [[8, 0.7], [16, 1], [24, 0.6]]) for (const [c, r, q] of [['#d9542b', 5, 1], ['#ff9a3c', 3, 0.7], ['#fff0a8', 1, 0.4]]) {
    const a = h * k * q, s = (i + x / 8) % 2 ? 1 : -1, y = 38 - (i > 2 ? (i - 2) * 6 : 0);
    t.poligono([[x - r, y], [x - r * 0.7, y - a * 0.5], [x + s * 2, y - a], [x + r * 0.7, y - a * 0.45], [x + r, y]], c);
  }
}));

/* ---------------------------------------------------------------------
   Icone 13x13 dell'interfaccia, nell'ordine usato in grafica/aspetto.js
   --------------------------------------------------------------------- */
const COLORI = { w: '#ffffff', g: '#b4bbcb', d: '#6a708a', r: '#f0603c', o: '#ffb347', y: '#ffe08a', b: '#7fc4ff', c: '#3a6fd0', m: '#a4683a', v: '#8fe08a', k: NERO };
// Gli elementi della gilda, ognuno due volte: barrato se il nemico gli resiste, con il punto esclamativo se lo teme
const GLIFI = {
  acqua: ['......b......', '.....bbb.....', '.....bbb.....', '....bbbbb....', '...bbbbbbb...', '..bbwbbbbbb..', '..bwbbbbbbb..', '.bbwbbbbbbbb.', '.bbwbbbbbbbb.', '.bbbwbbbbbbb.', '..bbbbbbbbb..', '...bbbbbbb...', '.....bbb.....'],
  fulmine: ['.....yyyyy...', '.....yyyy....', '....yyyy.....', '....yyyy.....', '...yyyyyyyy..', '...yyyyyyy...', '......yyy....', '.....yyy.....', '.....yy......', '....yy.......', '....y........', '...y.........', '.............'],
  natura: ['.........vvv.', '.....vvvvvvv.', '...vvvvvvwvv.', '..vvvvvvwvvv.', '..vvvvvwvvv..', '.vvvvvwvvvv..', '.vvvvwvvvvv..', '.vvvwvvvvv...', '.vvwvvvvv....', '..wvvvvv.....', '.w.vvv.......', 'w............', '.............'],
};
const TIPI = { ...GLIFI,
  fisico: ['.............', '.........www.', '........wwgw.', '.......wwgw..', '......wwgw...', '.....wwgw....', '..m.wwgw.....', '..mmwgw......', '...mmw.......', '...mmmm......', '..mm..m......', '.mm..........', '.............'],
  fuoco: ['......r......', '.....rr......', '.....rrr.....', '....rrorr....', '...rroorr....', '...roooorr...', '..rrooyoorr..', '..rooyyyoor..', '..rooywyoor..', '..rroywyorr..', '...rooyoor...', '....rrrrr....', '.............'],
};
// Chi è immune: un cerchio attorno al segno, tagliato da una sbarra
const vietato = (x, y) => { const d = Math.hypot(x - 6, y - 6); return d > 6.7 ? '.' : d > 5.4 ? 'w' : Math.abs(x + y - 12) < 1 ? 'w' : Math.abs(x + y - 12) < 2 ? 'k' : ''; };
const sopra = (righe, segno) => righe.map((r, y) => [...r].map((c, x) => segno(x, y) || c).join(''));
const barrato = (x, y) => (Math.abs(x + y - 12) < 1 ? 'r' : Math.abs(x + y - 12) < 2 ? 'k' : ''), esclama = (x, y) => (x > 8 && y > 3 ? (x > 9 && x < 12 && y > 4 && y !== 10 && y < 13 ? 'r' : 'k') : '');
const ICONE = [
  /* spada */ ['...........ww', '..........wwg', '.........wwg.', '........wwg..', '.......wwg...', '......wwg....', '.o...wwg.....', '.oo.wwg......', '..oowg.......', '...oo........', '..mooo.......', '.mm..oo......', 'mm...........'],
  /* arco */ ['....mmm......', '...w..mm.....', '...w...mm....', '...w....m....', '...w....mm...', '...w.....m.w.', 'yyyyyyyyyyyww', '...w.....m.w.', '...w....mm...', '...w....m....', '...w...mm....', '...w..mm.....', '....mmm......'],
  /* carica */ ['......r......', '.....rr......', '.....rrr.....', '..r.rrrr..r..', '..rrroorrrr..', '.rrrooorrrr..', '.rroooooorr..', '.rrooyyoorr..', '.rrooyyyorr..', '.rrooyyyorr..', '..rrooyorr...', '...rrrrrr....', '.............'],
  /* altro */ ['.....www.....', '...wwwwwww...', '..www...www..', '..ww.....ww..', '.........ww..', '.......www...', '......www....', '......ww.....', '......ww.....', '.............', '......ww.....', '......ww.....', '.............'],
  /* scudo */ ['.............', '.ggggwwwwwww.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '..gcccbbbbw..', '..gcccbbbbw..', '...gccbbbw...', '....gcbbw....', '.....gbw.....', '......g......'],
  /* marchio */ ['......r......', '......r......', '...rrrrrrr...', '..rr..r..rr..', '..r...r...r..', '..r.......r..', 'rrrrr.o.rrrrr', '..r.......r..', '..r...r...r..', '..rr..r..rr..', '...rrrrrrr...', '......r......', '......r......'],
  /* punto pieno */ ['.............', '......y......', '.....yyy.....', '....yyyyy....', '...ywwyyyy...', '..ywwyyyyyo..', '.yyyyyyyyyoo.', '..yyyyyyyoo..', '...yyyyyoo...', '....yyyoo....', '.....yoo.....', '......o......', '.............'],
  /* punto vuoto */ ['.............', '......d......', '.....d.d.....', '....d...d....', '...d.....d...', '..d.......d..', '.d.........d.', '..d.......d..', '...d.....d...', '....d...d....', '.....d.d.....', '......d......', '.............'],
  /* freccia a destra */ ['.............', '....w........', '....ww.......', '....www......', '....wwww.....', '....wwwww....', '....wwwwww...', '....wwwww....', '....wwww.....', '....www......', '....ww.......', '....w........', '.............'],
  /* schermo intero */ ['.............', '.wwww...wwww.', '.w.........w.', '.w.........w.', '.w.........w.', '.............', '.............', '.............', '.w.........w.', '.w.........w.', '.w.........w.', '.wwww...wwww.', '.............'],
  /* moneta */ ['.............', '....yyyyy....', '...yywwyyo...', '..yywyyyyoo..', '..ywyyoyyoo..', '..yyyoyyyoo..', '..yyyoyyyoo..', '..yyyoyyyoo..', '..yyyyoyyoo..', '..yyyyyyyoo..', '...yyyyyoo...', '....ooooo....', '.............'],
  /* essenza */ ['......l......', '.....lpp.....', '.....lpp.....', '....lwppp....', '....lwppp....', '...lwppppp...', '...lwppppp...', '...llppppp...', '....lpppp....', '....lpppp....', '.....ppp.....', '......p......', '.............'],
  /* cura */ ['.............', '....vvvv.....', '....vwwv.....', '....vwwv.....', '.vvvvwwvvvv..', '.vwwwwwwwwv..', '.vwwwwwwwwv..', '.vvvvwwvvvv..', '....vwwv.....', '....vwwv.....', '....vvvv.....', '.............', '.............'],
  /* benedizione */ ['......y......', '......y......', '..y...w...y..', '...y..w..y...', '....ywwwy....', '.....www.....', 'yywwwwwwwwwyy', '.....www.....', '....ywwwy....', '...y..w..y...', '..y...w...y..', '......y......', '......y......'],
  /* stella dei buff */ ['.............', '......y......', '.....yyy.....', '.....yyy.....', '.yyyyyyyyyyy.', '..yyywwyyyo..', '...yywyyyo...', '...yyyyyyo...', '..yyyyoyyyo..', '..yyoo.oyyo..', '..oo.....oo..', '.............', '.............'],
  /* calore */ ['.....www.....', '....w...w....', '....w...w.dd.', '....w.r.w....', '....w.r.w.dd.', '....w.r.w....', '....w.r.w.dd.', '...ww.r.ww...', '..w..rrr..w..', '..w.rrorr.w..', '..w..rrr..w..', '...ww...ww...', '.....www.....'],
  /* matita */ ['.............', '.........rr..', '........oorr.', '.......yyoor.', '......yywyo..', '.....yywyo...', '....yywyo....', '...yywyo.....', '..myyyo......', '..mmyo.......', '..kmm........', '.............', '.............'],
  /* provoca: guardate me */ ['.............', '.r...rrr...r.', '..r..rrr..r..', '.....rrr.....', '.....rrr.....', '.rr..rrr..rr.', '.....rrr.....', '......r......', '..r.......r..', '.r...rrr...r.', '.....rrr.....', '.....rrr.....', '.............'],
  /* granito: un masso */ ['.............', '.............', '....wwwww....', '...wgggggd...', '..wggggdggd..', '.wgggggdgggd.', '.wggggdggggd.', '.gggggdggggd.', '.ggdggggggdd.', '.gggdgggggdd.', '..ddddddddd..', '.............', '.............'],
  /* pubblico: il pollice in su */ ['......yy.....', '.....yyyo....', '.....yyyo....', '....yyyyo....', '...yyyyyyyyy.', 'bb.yyyyyyyyyo', 'bb.yywyyyyyo.', 'bb.yywyyyyyyo', 'bb.yywyyyyyo.', 'bb.yyyyyyyyo.', 'bb..yyyyyyo..', '.....ooooo...', '.............'],
  /* sfida: due lame incrociate */ ['ww.........ww', 'wgw.......wgw', '.wgw.....wgw.', '..wgw...wgw..', '...wgw.wgw...', '....wgwgw....', '.....wgw.....', '....wgwgw....', '.r.wgw.wgw.r.', '.rrgw...wgrr.', '..rr.....rr..', '.mmrr...rrmm.', 'mm.........mm'],
  /* schiena: due frecce che si voltano le spalle, con i colori di John e Jane */ ['.............', '.....r.y.....', '....rr.yy....', '...rrr.yyy...', '..rrrr.yyyy..', '.rrrrr.yyyyy.', 'rrrrrr.yyyyyy', '.rrrrr.yyyyy.', '..rrrr.yyyy..', '...rrr.yyy...', '....rr.yy....', '.....r.y.....', '.............'],
  /* vetro: una lastra incrinata */ ['.............', '..ccccccccc..', '..cbbwbbkbc..', '..cbwbbkbbc..', '..cwbbkkbbc..', '..cbbbbkbbc..', '..cbbbkbkbc..', '..cbbkbbbkc..', '..cbbbkbbwc..', '..cbbbkbwbc..', '..cbbbbkbbc..', '..ccccccccc..', '.............'],
  /* lame gemelle, una accanto all'altra */ ['.....ww....ww', '....wwg...wwg', '...wwg...wwg.', '..wwg...wwg..', '.wwg...wwg...', '.wg...wwg....', '......wg.....', 'oo..oo.......', '.oo..oo......', 'mooo.moo.....', 'm.ommm.oo....', '..mm.........', '.............'],
  /* agguato: due occhi sotto a un cappuccio */ ['.............', '.....ppp.....', '...ppplppp...', '..pplllpppp..', '..plkkkkkpp..', '.pplkkkkkkpp.', '.plkykkkykpp.', '.plkyykyykpp.', '.plkkkkkkkpp.', '.pplkkkkkppp.', '..pplkkkppp..', '..ppppppppp..', '.............'],
  /* raffica: tre tagli */ ['.........w...', '........ww...', '.......wb..w.', '......wb..ww.', '..w..wb..wb..', '.ww.wb..wb...', '.wbwb..wb..w.', '..wb..wb..ww.', '.wb..wb..wb..', '.b..wb..wb...', '...wb..wb....', '...b..wb.....', '......b......'],
  /* braci: tre tizzoni e una fiamma */ ['......r......', '......rr.....', '.....rrr.....', '.....roor....', '....rrooor...', '....rooyor...', '....royyor...', '.....ryyr....', '.rrr.....rrr.', 'royor...royor', 'rooorrrrrooor', '.rrrrooyrrrr.', '....rrrrr....'],
  /* pala */ ['.........m...', '........mmm..', '.......mm.mm.', '......mm.....', '.....mm......', '....mm.......', '.ggmm........', 'gwggm........', 'gwggg........', 'gwgggg.......', 'ggggg..r.o...', '.ggg..ryroor.', '......rrrrrr.'],
  /* cupola: uno scudo di luce */ ['.............', '...yyyyyyy...', '..ywwwwwwoy..', '.yww.....woy.', '.yw.......oy.', 'yww...w...ooy', 'yw...www...oy', 'yw....w....oy', 'yw.........oy', '.yw.......oy.', '.yooooooooo..', '..yyyyyyyyy..', '.............'],
  /* stella che cade */ ['..........w..', '.........ww..', '........ww...', '.......wy....', '...y..wy.....', '...y.yy......', '..yyyy.......', 'yyywyyy......', '.yywwyy......', '..yyyy.......', '..yy.yy......', '.yy...y......', '.............'],
  /* parata: la livella con il segno in mezzo alle due barrette */ ['.....www.....', '..y..www..y..', '..y..www..y..', 'ggyggwwwggygg', 'gcyvvwwwvvycg', 'gcyvvwwwvvycg', 'gcyvvwwwvvycg', 'gcyvvwwwvvycg', 'gcyvvwwwvvycg', 'ggyggwwwggygg', '..y..www..y..', '..y..www..y..', '.....www.....'],
  /* filo: uno stiletto con la punta in su */ ['......w......', '......w......', '.....wwb.....', '.....wwb.....', '.....wwb.....', '.....wwb.....', '.....wwb.....', '.....wwb.....', '..ooowwbooo..', '..o..mm...o..', '.....mm......', '.....mm......', '.....oo......'],
  /* conto: un foglio strappato, con l'ultima riga in rosso */ ['.wwwwwwwwww..', '.wddddddddw..', '.wwwwwwwwww..', '.wdddddwddw..', '.wwwwwwwwww..', '.wddddwwddw..', '.wwwwwwwwww..', '.wrrrrrrrrw..', '.wrrrrrrrrw..', '.wwwwwwwwww..', '.wwwwwwwwww..', '.w.ww.ww.ww..', '.............'],
  /* musica */ ['.............', '....wwwwwwww.', '....wwwwwwww.', '....ww....ww.', '....ww....ww.', '....ww....ww.', '....ww....ww.', '....ww....ww.', '..wwww..wwww.', '.wwwww.wwwww.', '.wwwww.wwwww.', '..www...www..', '.............'],
  /* muto */ ['r............', '.r..dddddddd.', '..r.dddddddd.', '...rdd....dd.', '....rd....dd.', '....dr....dd.', '....ddr...dd.', '....dd.r..dd.', '..dddd..rddd.', '.ddddd.ddrdd.', '.ddddd.dddrd.', '..ddd...ddrr.', '............r'],
  /* cerone: un vasetto di trucco con il piumino */ ['......rr.....', '.....rrrr....', '....rwwrrr...', '....rrrrrr...', '.....yyyy....', '......yy.....', '.wwwwwwwwwww.', '.wmmmmmmmmmw.', '.wwwwwwwwwww.', '..rrrrrrrrr..', '..ryyyyyyyr..', '..rrrrrrrrr..', '.............'],
  /* posa: una maschera che ride */ ['.............', '.wwwwwwwwwww.', '.wwwwwwwwwwg.', '.wwkkwwwkkwg.', '.wkkkkwkkkkg.', '.wwwwwwwwwwg.', '.wrwwwwwwwrg.', '.wrkwwwwwkrg.', '..wkkkkkkkg..', '..wwkrrrkwg..', '...wwkkkwg...', '....wwwgg....', '.............'],
  /* ferita: tre gocce */ ['......r......', '......r......', '.....rrr.....', '.....rrr.....', '....rwrrr....', '....rwrrr....', '....rrrrr....', '.r...rrr...r.', '.r.........r.', 'rrr.......rrr', 'rwr.......rwr', 'rrr.......rrr', '.............'],
  /* eco: un colpo e il suo ripetersi */ ['.............', '...b.....b...', '..b..w.w..b..', '..b.w...w.b..', '.b..w.y.w..b.', '.b.w.yyy.w.b.', '.b.w.yyy.w.b.', '.b..w.y.w..b.', '..b.w...w.b..', '..b..w.w..b..', '...b.....b...', '.............', '.............'],
  /* struccante: un panno che pulisce */ ['.............', '..y.......y..', '.yyy.....yyy.', '..y..www..y..', '....wwwwww...', '..wwwwwwwbw..', '.wwwbwwwwbww.', '.wwwwbwwbwww.', '.wwwwwbbwwwg.', '..wwwwwwwwg..', '...gwwwwgg...', '.....ggg.....', '.............'],
  /* sbilanciato: un vortice di stelline sopra a chi barcolla */ ['.............', '..bbbbbbbbb..', '.bb.......bb.', 'yb.........b.', 'yy..wwww...bb', 'y..ww..ww..bb', '...w.ww.w..bb', '..bw.w..w..b.', '..b..www..bb.', '..bb.....bb.y', '...bbbbbbb.yy', '...........y.', '.............'],
  /* rovente: il termometro che scoppia */ ['r.....r.....r', '.r...rrr...r.', '..r..rwr..r..', '.....rwr.....', '.....rwr.....', 'rrr..ryr..rrr', '.....ryr.....', '....rryrr....', '..r.ryoyr.r..', '.r..royor..r.', 'r...ryoyr...r', '....rrrrr....', '.............'],
  /* esposto: uno scudo spaccato in due */ ['.............', '.gggg...wwww.', '.gccc..bbbbw.', '.gcccc..bbbw.', '.gccc..bbbbw.', '.gcccc..bbbw.', '.gccc..bbbbw.', '..gccc..bbw..', '..gcc..bbbw..', '...gcc..bw...', '....g..bw....', '.......w.....', '.............'],
  /* maledetto: un teschio viola */ ['.............', '...lllllll...', '..lllllllll..', '.lllllllllll.', '.llkkklkkkll.', '.llkrklkrkll.', '.llkkklkkkll.', '.lllllklllll.', '..llllklllp..', '...lllllpp...', '...lklklkp...', '...lklklkp...', '.............'],
  /* carico: due frecce in su, il prossimo colpo è più forte */ ['......r......', '.....rrr.....', '....rrorr....', '...rrooorr...', '..rrooyoorr..', '.rrooo.ooorr.', '.rro..r..orr.', '.....rrr.....', '....rrorr....', '...rrooorr...', '..rrooyoorr..', '.rrooo.ooorr.', '.rro.....orr.'],
  /* barre di vita: una sopra all'altra */ ['.............', '.wwwwwwwwwww.', '.wvvvvvvvvvw.', '.wwwwwwwwwww.', '.............', '.wwwwwwwwwww.', '.wvvvvvvvvvw.', '.wwwwwwwwwww.', '.............', '.wwwwwwwwwww.', '.wrrrrkkkkkw.', '.wwwwwwwwwww.', '.............'],
  /* fase due: una corona sopra a due tacche */ ['.............', '.y....y....y.', '.yy..yyy..yy.', '.yyyyyyyyyyy.', '.yoyyoyoyyoy.', '.ooooooooooo.', '.............', '..rrrrrrrrr..', '....rr.rr....', '....rr.rr....', '....rr.rr....', '..rrrrrrrrr..', '.............'],
  /* rinasce: una clessidra */ ['.............', '.mmmmmmmmmmm.', '..w.......w..', '..wyyyyyyyw..', '...wyyyyyw...', '....wyyyw....', '.....wyw.....', '....w.y.w....', '...w..y..w...', '..w..yyy..w..', '..wyyyyyyyw..', '.mmmmmmmmmmm.', '.............'],
  /* dirige: la bacchetta del direttore */ ['..........ww.', '.........www.', '........ww...', '.......ww....', '..y...ww..y..', '.y...ww....y.', 'y...ww......y', 'y..ww.......y', '.yrr.......y.', '.rrrr.....y..', '.rrrr........', '..rr.........', '.............'],
  /* legenda: un elenco */ ['.............', '.rr..........', '.rr.wwwwwwww.', '.............', '.............', '.yy..........', '.yy.wwwwwwww.', '.............', '.............', '.bb..........', '.bb.wwwwwwww.', '.............', '.............'],
  /* lacrima: di qualcun altro */ ['.............', '......t......', '......t......', '.....ttt.....', '.....ttt.....', '....twtta....', '...twttta....', '...twtttta...', '...ttttttta..', '...ttttttaa..', '....ttttaa...', '.....aaaa....', '.............'],
  /* rialzato: un sole già sorto, barrato: Alba non lo rialza più */ ['.............', '......g....rr', '.g....g...rr.', '..g......rr..', '.....www.rr..', '...wwwwwrr...', '..wwwwwrrgg..', '..wwwwrrggg..', 'g.wwwrrgggg.g', '..wwrrggggg..', '...rr........', 'dddrddddddddd', '..rr.........'],
  /* corazza: una difesa */ ['.............', '.bb.......bb.', '.bwb.....bwb.', '.bwwbbbbbwwb.', '.bwwwwbwwwwb.', '..bwwwbwwwb..', '..bwwwbwwwb..', '..bbbbbbbbb..', '...bwwbwwb...', '...bwwbwwb...', '...bwwbwwb...', '....bbbbb....', '.............'],
  /* ignifugo: una fiamma spenta e barrata */ ['......d....bb', '.....dd...bb.', '.....ddd.bb..', '...d.dddbbd..', '..dd.dgbbdd..', '..dddgbbddd..', '.dddgbbggdd..', '.ddgbbwgggdd.', '.ddbbwwwggdd.', '.dbbgwwwggdd.', '.bbdgwwwgdd..', 'bb.ddgggdd...', 'b............'],
  /* infiammabile: una fiamma accesa */ ['......o......', '.....oo......', '.....ooo..o..', '...o.oooo.o..', '..oo.oyoooo..', '..oooyyyooo..', '.oooyyyyyoo..', '.ooyyywyyyoo.', '.ooyywwwyyoo.', '.ooyywwwyyoo.', '..ooywwwyoo..', '...ooyyyoo...', '.............'],
  /* tenace: un'ancora, chi non si sposta */ ['.....www.....', '.....w.w.....', '.....www.....', '...wwwwwww...', '......w......', '......w......', '......w......', '.w....w....w.', 'www...w...www', '.w....w....w.', '.ww...w...ww.', '..wwwwwwwww..', '....wwwww....'],
  /* sconforto: una faccia triste */ ['.............', '...yyyyyyy...', '..yyyyyyyyo..', '.yyyyyyyyyyo.', '.yykkyyykkyo.', '.yykkyyykkyo.', '.yybyyyyyyyo.', '.ybbbykkkyyo.', '.ybwbkyyykyo.', '.yybykyyykyo.', '..yyyyyyyoo..', '...ooooooo...', '.............'],
  /* reato: un cartellino rosso con il punto esclamativo */ ['.....rrrr....', '....rrrrrr...', '...rrrkkrrr..', '..rrrrkkrrrr.', '..rrrrrrrrrr.', '..rrrrwwrrrr.', '..rrrrwwrrrr.', '..rrrrwwrrrr.', '..rrrrwwrrrr.', '..rrrrrrrrrr.', '..rrrrwwrrrr.', '..rrrrwwrrrr.', '..rrrrrrrrrr.'],
  /* assolto: la bilancia in pari, verde */ ['......v......', '.....vvv.....', '.vvvvvvvvvvv.', '..v...v...v..', '.v.v..v..v.v.', '.v.v..v..v.v.', 'v...v.v.v...v', 'wwwww.v.wwwww', '.www..v..www.', '......v......', '.....vvv.....', '...vvvvvvv...', '.............'],
  /* legge: il martelletto del Giudice, sul suo ceppo */ ['.....oo......', '....oyyo.....', '...omyyyo....', '..ommmyyyo...', '..ommmmyyo...', '...ommmmoom..', '....ommo..mm.', '.....oo....mm', '............m', '.............', '.yyyyyyyyy...', '.mmmmmmmmm...', '.............'],
  /* legge del silenzio: un fumetto barrato */ ['...........rr', '.wwwwwwwwwrr.', 'wwwwwwwwwrrw.', 'wwwwwwwwrrww.', 'wwkwwkwrrwww.', 'wwkwwkrrkwww.', 'wwwwwrrwwwww.', 'wwwwrrwwwwww.', '.wwrrwwwwww..', '..rrww.......', '.rr.w........', 'rr..w........', '.............'],
  /* legge della puntualità: un orologio barrato */ ['....bbbbb..rr', '..bbwwwwbbrr.', '.bwwwkwwwrrb.', '.bwwwkwwrrwb.', 'bwwwwkwrrwwwb', 'bwwwwkrrwwwwb', 'bwwwwrrkkwwwb', 'bwwwrrwwwwwwb', 'bwwrrwwwwwwwb', '.brrwwwwwwwb.', '.rrwwwwwwwwb.', 'rrbbwwwwwbb..', 'r...bbbbb....'],
  /* legge della parità: due bersagli uguali */ ['.............', '..rrr...rrr..', '.rwwwr.rwwwr.', 'rwrrrwrwrrrwr', 'rwrwrwrwrwrwr', 'rwrrrwrwrrrwr', '.rwwwr.rwwwr.', '..rrr...rrr..', '.............', '...yyyyyyy...', '.............', '...yyyyyyy...', '.............'],
  /* legge dell'omertà: una bocca cucita */ ['...yyyyyyy...', '..yyyyyyyyy..', '.yyyyyyyyyyy.', 'yyykkyyykkyyy', 'yyykkyyykkyyy', 'yyyyyyyyyyyyo', 'yyyyyyyyyyyyo', 'yykyykykyykyo', 'yrrrrrrrrrrro', '.ykyykykyyko.', '..yyyyyyyoo..', '...ooooooo...', '.............'],
  /* legge dell'ozio: una spada barrata */ ['r..........ww', 'rr........wwg', '.rr......wwg.', '..rr....wwg..', '...rr..wwg...', '....rrwwg....', '.o...rrg.....', '.oo.wwrr.....', '..oowg.rr....', '...oo...rr...', '..mooo...rr..', '.mm..oo...rr.', 'mm.........rr'],
  /* legge dell'austerità: un punto barrato */ ['......y....rr', '.....yyy.krrk', '....ywwykrrk.', '...ywwykrrk..', '..ywwykrrkyo.', '.yyyykrrkyyo.', 'yyyykrrkyyyoo', '.yyykrrkyyyo.', '..ykrrkyyyo..', '..krrkyyyo...', '.krrkyyoo....', 'krrk.ooo.....', 'rrk...o......'],
  /* clausola: una pergamena con il sigillo */ ['.mmmmmmmmm...', 'myyyyyyyyym..', 'mmyyyyyyyym..', '..yddddddy...', '..yyyyyyyy...', '..yddddddy...', '..yyyyyyyy...', '..ydddyyrrr..', '..yyyyyrrorr.', '.myyyyyrorrr.', 'myyyyyyrrrrr.', 'mmmmmmmmrrr..', '.......rr.rr.'],
  /* una traccia di Fuoco: ogni traccia è un cerchio del colore del suo elemento */ ['....rrrrr....', '..rrkkkkkrr..', '.rkkkkokkkkr.', '.rkkkookkkkr.', 'rkkkooookkkkr', 'rkkoooyookkkr', 'rkkooyyyookkr', 'rkkooyyyookkr', 'rkkkooyookkkr', '.rkkkoookkkr.', '.rkkkkkkkkkr.', '..rrkkkkkrr..', '....rrrrr....'],
  /* una traccia di Acqua */ ['....ccccc....', '..cckkkkkcc..', '.ckkkkbkkkkc.', '.ckkkkbkkkkc.', 'ckkkkbbbkkkkc', 'ckkkbbbbbkkkc', 'ckkkbwbbbkkkc', 'ckkkbwbbbkkkc', 'ckkkbbwbbkkkc', '.ckkkbbbkkkc.', '.ckkkkkkkkkc.', '..cckkkkkcc..', '....ccccc....'],
  /* una traccia di Fulmine */ ['....yyyyy....', '..yykkkkkyy..', '.ykkkkkyykky.', '.ykkkkyykkky.', 'ykkkkyykkkkky', 'ykkkyyyyykkky', 'ykkkkkyyykkky', 'ykkkkyykkkkky', 'ykkkyykkkkkky', '.ykkykkkkkky.', '.ykkkkkkkkky.', '..yykkkkkyy..', '....yyyyy....'],
  /* una traccia di Natura */ ['....vvvvv....', '..vvkkkkkvv..', '.vkkkkkkkkkv.', '.vkkkkvvvvkv.', 'vkkkvvvvwvkkv', 'vkkvvvvwvvkkv', 'vkkvvvwvvvkkv', 'vkkvvwvvvkkkv', 'vkkkwvvvkkkkv', '.vkwkkkkkkkv.', '.vkkkkkkkkkv.', '..vvkkkkkvv..', '....vvvvv....'],
  /* rogo: un ceppo che brucia */ ['......r......', '...r..rr.....', '...rr.rrr.r..', '..rorrroorr..', '..roororoor..', '.rrooyooyor..', '.roooyyoyoor.', '.rooyywyyoor.', '..royywyyor..', 'm..rooyoor..m', 'mmm.......mmm', '..mmmmmmmmm..', 'mmm.......mmm'],
  /* corroso: uno scudo mangiato dall'acido */ ['.............', '.ggggg..gggg.', '.gdddg.vgddg.', '.gdddd..vddg.', '.gddv..vdddg.', '.gdv.vvddddg.', '.gddv.vdddv..', '..gddvvddv...', '..gdddddv.v..', '...gdddg.....', '....gdg..v...', '.....g..vvv..', '.........v...'],
  /* spore: un fungo e quello che lascia */ ['.............', '....ppppp....', '..pplpppppp..', '.pllppplpppp.', '.plppppppllp.', 'ppppplppppppp', 'pppppppppplpp', '....wwwgg..l.', '.l..wwwgg....', '....wwwgg....', 'l...wwwgg..l.', '...wwwwggg...', '..l.......l..'],
  /* germogli: una piantina con due foglie */ ['.............', '.vvv.....vvv.', 'vvwvv...vvwvv', 'vvvwvv.vvwvvv', '.vvvwvvvwvvv.', '..vvvwvwvvv..', '....vvwvv....', '......v......', '......v......', '......v......', '..mmmmmmmmm..', '.mmmmmmmmmmm.', '.............'],
  /* tuono: un fulmine */ ['.......yyy...', '......yyy....', '.....yyyo....', '....yyyo.....', '...yyyyyyy...', '..yyyyyyyo...', '.....yyyo....', '....yyyo.....', '....yyo......', '...yyo.......', '...yo........', '..yo.........', '..o..........'],
  /* sovraccarico: un fulmine che scoppia */ ['y.....y.....y', '.y....y....y.', '..y..www..y..', '....wwwy.....', '...wwwy......', 'y.wwwwwww..yy', '....wwwyy....', '...wwwy......', '..y.wwy...y..', '.y..wy.....y.', 'y..wy.......y', '...y..y......', '......y......'],
  /* torcia */ ['......r......', '.....rr......', '.....rrr.r...', '...r.rorrr...', '...rrooorr...', '...roooyor...', '...rooyyor...', '...rroyorr...', '..ggggggggg..', '....ggggg....', '.....mmm.....', '.....mmm.....', '......m......'],
  /* onda che si chiude */ ['.............', '....bbbbb....', '..bbwwwwbbb..', '.bbwbbbbwbbb.', '.bwbbccbbwbb.', 'bbwbc...cbwb.', 'bwbbc....cbb.', 'bwbc......c..', 'bwbcc........', 'bwbbcc....bbb', 'bbwbbbbbbbwwb', 'cbbwwwwwwwbbc', '.ccccccccccc.'],
  /* falcetto */ ['....yyyyy....', '..yywwwwyyy..', '.ywy....oyyy.', '.y........oyy', '...........oy', '...........oy', '..........oyy', '.........oyy.', '.....oooyyy..', '....myyyy....', '...mm........', '..mm.........', '.mm..........'],
  /* alambicco */ ['....mmmm.....', '.....ww......', '.....ww......', '.....ww......', '....wggw.....', '...wggggw....', '..wvvvvvvw...', '.wvvwvvvvvw..', '.wvwvvvlvvw..', '.wvvvvvvvvw..', '.wvvvlvvvvw..', '..wvvvvvvw...', '...wwwwww....'],
  /* zoccolo */ ['.............', '..gggg.gggg..', '.ggwwg.gwwgg.', '.gwgg...ggwg.', '.gwg.....gwg.', '.gkg.....gkg.', '.gwg.....gwg.', '.gkg.....gkg.', '.ggwg...gwgg.', '..gkwgggwkg..', '..gggwwwggg..', '...ggggggg...', '.............'],
  /* lancia */ ['...........oo', '..........oyo', '.........wwo.', '........wwc..', '.......wcw...', '......cww....', '..oo.wwc.....', '..oowcw......', '...ooww......', '..c.ooo......', '.cc..oo......', 'cc...........', 'c............'],
  /* raduno */ ['y...........y', 'yy.........yy', '.yyy.....yyy.', '..yy.....yy..', '..yyy...yyy..', '......r......', '.....rrr.....', '......r......', '..yyy...yyy..', '..yy.....yy..', '.yyy.....yyy.', 'yy.........yy', 'y...........y'],
  /* breccia */ ['.............', '.gggg.kwwwww.', '.gcccg.wbbbw.', '.gccccg.wbbw.', '.gcccg.wbbbw.', '.gccg.wbbbbw.', '.gcccg.wbbbw.', '..gccc.wbbw..', '..gccg.wbbw..', '...gcc.wbw...', '....gg.ww....', '.....g.w.....', '.............'],
  /* stendardo */ ['m............', 'mrrrrr.......', 'mrooorrrrrr..', 'mroyyooooorr.', 'mroyyyyoorr..', 'mroyyooooorr.', 'mrooorrrrrr..', 'mrrrrr.......', 'm............', 'm............', 'm............', 'm............', 'm............'],
  ...Object.values(GLIFI).flatMap(g => [sopra(g, barrato), sopra(g, esclama)]),
  /* sole: la metà d'estate */ ['......y......', '.y....y....y.', '..y.......y..', '....ooooo....', '...oyyyyyo...', '...oywyyyo...', 'yy.oyyyyyo.yy', '...oyyyyyo...', '...oyyyyyo...', '....ooooo....', '..y.......y..', '.y....y....y.', '......y......'],
  /* neve: la metà d'inverno */ ['......w......', '....w.w.w....', '.....www.....', '.w....w....w.', '..w...w...w..', '...wwbwbww...', '.....wbw.....', '...wwbwbww...', '..w...w...w..', '.w....w....w.', '.....www.....', '....w.w.w....', '......w......'],
  /* duro: una barra di vita, un colpo ne toglie solo uno spicchio */ ['.............', '....y...y....', '.....y.y.....', '......y......', '.kkkkkkkkkkk.', '.krrrwvvvvvk.', '.krrrwvvvvvk.', '.krrrwvvvvvk.', '.krrrwvvvvvk.', '.kkkkkkkkkkk.', '.............', '.............', '.............'],
  /* rende: una freccia che torna indietro */ ['.............', '...r.........', '..rr.........', '.rrrrrrrr....', '..rr....rr...', '...r.....rr..', '..........rr.', '..........rr.', '.........rr..', '..yyyyyyrr...', '..yyyyyyy....', '.............', '.............'],
  /* votiva: un lumino acceso */ ['......y......', '.....yy......', '.....yoy.....', '....yyoy.....', '....yooy.....', '.....yy......', '......k......', '...wwwwwww...', '...rwwwwwr...', '...rrrrrrr...', '...rrrrrrr...', '....rrrrr....', '.............'],
  /* barraScudo: una barra di vita con quella dello scudo sotto, come nelle schede */ ['.............', '.............', 'kkkkkkkkkkkkk', 'kvvvvvvvvvvvk', 'kvvvvvvvvvvvk', 'kvvvvvvvvvvvk', 'kkkkkkkkkkkkk', 'kbbbbbbbbk...', 'kbbbbbbbbk...', 'kbbbbbbbbk...', 'kkkkkkkkkk...', '.............', '.............'],
  /* carteCoperte: due carte girate */ ['.............', '.yyyyyyy.....', '.yrrrrry.....', '.yryryry.....', '.yrryyyyyyy..', '.yryyrrrrry..', '.yrryryryry..', '.yryyrryrry..', '.yrryryryry..', '.yyyyrryrry..', '....yrrrrry..', '....yyyyyyy..', '.............'],
  /* orlo: il pozzo visto da su, con il tettuccio */ ['......m......', '....mmmmm....', '..mmmmmmmmm..', '.mmmmmmmmmmm.', '..g...y...g..', '..g...y...g..', '..g..ooo..g..', '..g..mmm..g..', '.wwwwwwwwwww.', '.ggdgggdgggd.', '..dgggdgggd..', '..ggdgggdgg..', '..dgggdgggd..'],
  /* fondo: una moneta sotto il pelo dell'acqua */ ['.bb...bb...bb', 'bwwb.bwwb.bww', 'bbbbbbbbbbbbb', 'ccccccccccccc', 'ccccyyyyycccc', 'cccywwyyooccc', 'cccywyyyooccc', 'cccyyyyyooccc', 'ccccyyooocccc', 'ccccccccccccc', 'ccbbbcccccbbc', 'ccccccbbbcccc', 'ccccccccccccc'],
  /* lento: una lumaca, per chi è rallentato */ ['.............', '..........v.v', '...mmmm...v.v', '..mooooom.vvv', '.moommoom.vkv', '.momoomom.vvv', '.momooomm.vv.', '.moommmoovvv.', '..mooooovvvv.', '.vvvvvvvvvvv.', 'vvvvvvvvvvv..', '.............', '.............'],
  /* scotta: la spada di chi attacca, tra le fiamme */ ['......w......', '..r..www..r..', '..rr.wgw.rr..', '.ror.wgw.ror.', '.roorwgwroor.', 'rooorwgwrooor', 'royorwgwroyor', 'royyowgwoyyor', 'rooyowgwoyoor', '.roommmmmoor.', '..rro.m.orr..', '.....rmr.....', '......m......'],
  /* perfora: una punta che passa due bersagli da parte a parte */ ['..rr...rr....', '.roor.roor...', '.roor.roor...', '.roor.roorw..', '.roor.roorww.', '.kkkk.kkkkwww', 'wwwwwwwwwwwww', '.kkkk.kkkkwwg', '.roor.roorwg.', '.roor.roorg..', '.roor.roor...', '.roor.roor...', '..rr...rr....'],
  /* moneta: la moneta di un desiderio, con la stella */ ['....yyyyy....', '..yyoooooyy..', '.yoooowooooy.', '.yooowwwoooy.', 'yoowwwwwwwooy', 'yooowwwwwoooy', 'yooowwwwwoooy', 'yooowwowwoooy', 'yooowooowoooy', '.yooooooooom.', '.yyooooooomm.', '..mmooooomm..', '....mmmmm....'],
  /* immuneFisico, immuneFuoco, immuneAcqua, immuneFulmine, immuneNatura: il segno dentro a un cerchio di ferro, con la sbarra */ ...['fisico', 'fuoco', 'acqua', 'fulmine', 'natura'].map(e => sopra(TIPI[e], vietato)),
  /* legame: due anelli di una catena */ ['.............', '.oooooo......', 'oyyyyyoo.....', 'oy....yo.....', 'oy..wwwwwww..', 'oy..wg.yo.gw.', 'ooyywgyyo..gw', '.ooowgoo...gw', '....wg.....gw', '....gwg...ggw', '.....gwwwwww.', '......ggggg..', '.............'],
  /* guscio: una noce, dura fuori */ ['.............', '.....kkk.....', '...kkmomkk...', '..kmoomoomk..', '.kmoymmmoook.', '.kmoymoommok.', 'kmooymommoomk', 'kmomoomoommok', 'kmmoomommoomk', '.kmoommoomok.', '.kmmoomoommk.', '..kkmmmmmkk..', '....kkkkk....'],
  /* preso: una testa appesa a due fili */ ['..l.......l..', '..l.......l..', '..l.......l..', '..l.wwwww.l..', '..lwwwwwwwl..', '..wwwwwwwww..', '..wppwwwppw..', '..wpkwwwpkw..', '..wwwwwwwww..', '..wwpppppww..', '...wwwwwww...', '....wwwww....', '.............'],
  /* promessa: un cuore in due colori, quelli di John e Jane */ ['.............', '.kkkk...kkkk.', 'krrrrk.kbbbbk', 'krwrrrkbbbbbk', 'krwrrrkbbbbbk', 'krrrrkbbbbbbk', '.krrrrkbbbbk.', '..krrkbbbbk..', '...krrkbbk...', '....krkbk....', '.....kbk.....', '......k......', '.............'],
  /* luna: il vespro */ ['.............', '.....yyyy....', '...yyyy......', '..yyyo....w..', '..yyo........', '.yyyo........', '.yyyo..w.....', '.yyyo........', '..yyyo....y..', '..yyyyo..yy..', '...yyyyyyy...', '.....yyyy....', '.............'],
  /* polliceGiu: il contrario del pubblico */ ['.............', '.....rrrrr...', 'bb..rrrrrro..', 'bb.rrrrrrrro.', 'bb.rrwrrrrro.', 'bb.rrwrrrrrro', 'bb.rrwrrrrro.', 'bb.rrrrrrrrro', '...rrrrrrrrr.', '....rrrro....', '.....rrro....', '.....rrro....', '......rr.....'],
  /* cancello: una grata abbassata */ ['.ddddddddddd.', '.dwdwdwdwdwd.', '..g..g..g..g.', '..w..w..w..w.', 'gwwwwwwwwwwwg', '..w..w..w..w.', '..w..w..w..w.', 'gwwwwwwwwwwwg', '..w..w..w..w.', '..w..w..w..w.', '..g..g..g..g.', '..r..r..r..r.', '.............'],
  /* cenere: braci sotto a uno strato grigio */ ['.............', '....d....d...', '...d....d....', '....d....d...', '.............', '....ggggg....', '..ggggdgggg..', '.gggdgggggdg.', '.groggrogrog.', 'grooryoorooro', 'rooyyoyyoyoor', '.rrooroorror.', '.............'],
  /* Casa. sinistra e destra: i due lati del Bivio; coperto: una mossa che non si vede; porta; oblio: una finestra che si spegne; casa; busta: una lettera chiusa */
  ['.............', '.....yy......', '....yyy......', '...yyyy......', '..yyyyyyyyyy.', '.yyyyyyyyyyy.', 'yyyyyyyyyyyy.', '.ooooooooooo.', '..oooooooooo.', '...oooo......', '....ooo......', '.....oo......', '.............'],
  ['.............', '......yy.....', '......yyy....', '......yyyy...', '.yyyyyyyyyy..', '.yyyyyyyyyyy.', '.yyyyyyyyyyyy', '.ooooooooooo.', '.oooooooooo..', '......oooo...', '......ooo....', '......oo.....', '.............'],
  ['...wwwwww....', '..wwwwwwww...', '.wwww..wwww..', '.www....www..', '.www....www..', '.......wwww..', '......wwww...', '.....wwww....', '.....www.....', '.....www.....', '.............', '.....www.....', '.....www.....'],
  ['..mmmmmmmm...', '.mmmmmmmmmm..', '.mm.mmmm.mm..', '.mm.mmmm.mm..', '.mm.mmmm.mm..', '.mmmmmmmmmm..', '.mmmmmmmymm..', '.mmmmmmmymm..', '.mm.mmmm.mm..', '.mm.mmmm.mm..', '.mm.mmmm.mm..', '.mmmmmmmmmm..', 'gggggggggggg.'],
  ['ggggggggggggg', 'g.....g....rg', 'g.....g...r.g', 'g.....g..r..g', 'g.....g.r...g', 'g.....gr....g', 'ggggggrgggggg', 'g....rg.....g', 'g...r.g.....g', 'g..r..g.....g', 'g.r...g.....g', 'gr....g.....g', 'ggggggggggggg'],
  ['......r......', '.....rrr.....', '....rrrrr.g..', '...rrrrrrrg..', '..rrrrrrrrr..', '.rrrrrrrrrrr.', 'rrrrrrrrrrrrr', '.wwwwwwwwwww.', '.wyywwmmwyyw.', '.wyywwmmwyyw.', '.wwwwwmmwwww.', '.wwwwwmmwwww.', '.gggggmmgggg.'],
  ['.............', '.............', 'wwwwwwwwwwwww', 'wgwwwwwwwwwgw', 'wwgwwwwwwwgww', 'wwwgwwwwwgwww', 'wwwwgwwwgwwww', 'wwwgwgrgwgwww', 'wwgwwrrrwwgww', 'wgwwwwrwwwwgw', 'wwwwwwwwwwwww', '.............', '.............'],
  /* colpoContato: quattro tacche e una stella, il conto fino al prossimo critico */
  ['.............', 'w..w..w......', 'w..w..w...y..', 'w..w..w...y..', 'w..w..w..yyy.', 'w..w..w.yywyy', 'w..w..w..yyy.', 'w..w..w.yy.yy', 'w..w..w.o...o', 'w..w..w......', 'w..w..w......', 'g..g..g......', '.............'],
  /* attira: una calamita, i colpi vanno a chi ha ricevuto Promessa da bambini */
  ['.............', '.www.....www.', '.www.....www.', '.rrr.....rrr.', '.rrr.....rrr.', '.rrr.....rrr.', '.rrr.....rrr.', '.rrrr...rrrr.', '..rrrrrrrrr..', '...rrrrrrr...', '....rrrrr....', '.............', '.............'],
  /* spinta: un cuore spaccato con un fulmine in mezzo, le ferite che caricano Promessa da bambini */
  ['.............', '.rrr..yy.rrr.', 'rrrrryy.rrrrr', 'rwrryyy.rrrrr', 'rwrryy.rrrrrr', 'rrryyyyyrrrrr', '.rr..yyy.rrr.', '..rr.yy.rrr..', '...ryy.rrr...', '....y.rrr....', '...y..rr.....', '......r......', '.............'],
  /* mantenuta: una stella che esce dal cuore in due colori */
  ['......y......', '.rr...y...bb.', 'rrrr.yyy.bbbb', 'rrrr.ywy.bbbb', 'rryyyywyyyybb', 'yyywwwwwwwyyy', 'rryyyywyyyybb', '.rrr.ywy.bbb.', '..rr.yyy.bb..', '...rr.y.bb...', '....r.y.b....', '......y......', '.............'],
  /* medaglia: di bronzo, con il nastro rosso */ ['..rrr...rrr..', '..rrr...rrr..', '...rrr.rrr...', '...rrr.rrr...', '....rrrrr....', '....mmmmm....', '...mooooom...', '..mooywooom..', '..moywyooom..', '..moowyooom..', '..moooooomm..', '...mooomm....', '....mmmm.....'],
  /* pergamena: srotolata, con due righe scritte */ ['.............', '.mmmmmmmmmmm.', 'mwwwwwwwwwwwm', '.mmmmmmmmmmm.', '..ywwwwwwwy..', '..ywdddddwy..', '..ywwwwwwwy..', '..ywddddwwy..', '..ywwwwwwwy..', '.mmmmmmmmmmm.', 'mwwwwwwwwwwwm', '.mmmmmmmmmmm.', '.............'],
  /* non morto: una mano che esce dalla terra */ ['....e...e....', '....e.e.e.e..', '....e.e.e.e..', '..e.e.e.e.e..', '..e.eeeeeee..', '..eeewwweee..', '...eeeeeeeh..', '....eeeeeh...', '.....eeeh....', '.....eeeh....', '..mm.eeeh.mm.', '.mmmmmmmmmmm.', 'mmkmmmmkmmmmm'],
  /* pallore: un cuore che si svuota dall'alto */ ['.............', '..www...www..', '.wkkkw.wkkkw.', 'wkkkkkwkkkkkw', 'wkkkkkkkkkkkw', 'wkkkkkkkkkkkw', 'wqkkqqkkqqkkw', '.wqqqqqqqqqw.', '..wqqqqqqqw..', '...wqqqqqw...', '....wqqqw....', '.....wqw.....', '......w......'],
  /* demoralizzato: due frecce in giù, il contrario di "carico" */ ['.lll.....lll.', '.lppl...lppl.', '..lppl.lppl..', '...lppppppl..', '....lppppl...', '.....lppl....', '.lll..ll.lll.', '.lppl...lppl.', '..lppl.lppl..', '...lpppppl...', '....lpppl....', '.....lpl.....', '......l......'],
  /* maleficio: un occhio che piange sangue */ ['.............', '....rrrrr....', '..rrwwwwwrr..', '.rwwwzzzwwwr.', 'rwwwzzkzzwwwr', '.rwwwzzzwwwr.', '..rrwwwwwrr..', '....rrrrr....', '...z..z......', '...z..z..z...', '..zzz.z..z...', '..zzz....z...', '...z....zzz..'],
  /* sangue: una goccia con dentro un teschio */ ['......z......', '......z......', '.....zrz.....', '.....zzz.....', '....zrzzz....', '...zrzzzzz...', '..zrwwwwwzz..', '..zwwwwwwwz..', '.zzwkkwkkwzz.', '.zzwkkwkkwzz.', '..zzwwwwwzz..', '..zzwkwkwzz..', '....zzzzz....'],
  /* oscuro: un sole nero */ ['......q......', '......q......', '..q..nnn..q..', '...qnnnnnq...', '...nnkkknn...', '..nnkkkkknn..', 'qqnnkkkkknnqq', '..nnkkkkknn..', '...nnkkknn...', '...qnnnnnq...', '..q..nnn..q..', '......q......', '......q......'],
  /* sacro: due ali sotto a un'aureola */ ['....yyyyy....', '...y.....y...', '....yyyyy....', '.............', 'w.....y.....w', 'ww...yyy...ww', 'www..yyy..www', 'gwwwwyyywwwwg', '.gwwwyyywwwg.', '..gwwyyywwg..', '...g.yyy.g...', '......y......', '.............'],
  /* campana: quella dei funerali */ ['......m......', '.....mmm.....', '......m......', '....ggggg....', '...gwggggd...', '...gwggggd...', '...gwggggd...', '...gwggggd...', '..gwggggggd..', '.gwggggggggd.', '.nnnnnnnnnnn.', '.....qqq.....', '......q......'],
  /* candela: quella della veglia */ ['......r......', '.....ror.....', '.....oyo.....', '.....oyo.....', '......o......', '......k......', '....wwwww....', '....wwwwg....', '....wgwwg....', '....wgwwg....', '....wwwwg....', '..nnnnnnnnn..', '...qqqqqqq...'],
  /* fossa: una lapide sopra alla terra smossa */ ['.....ggg.....', '...gggggggd..', '...gwwgwwgd..', '...ggggggd...', '...gwwwwgd...', '...ggggggd...', '...gwwwggd...', '...ggggggd...', '...ggggggd...', '..mmmgmmmmm..', '.mmkmmmmkmmm.', 'mmmmmmkmmmmmm', '.............'],
  /* osso */ ['........ww...', '.......wwww..', '.......wwwwww', '........wwwww', '.......wwwww.', '......www.w..', '.....www.....', '..w.www......', '.wwwww.......', 'wwwww........', 'wwwwww.......', '..wwww.......', '...ww........'],
  /* regola: una corona sopra a un cartello scritto */ ['y.....y.....y', 'yy...yoy...yy', 'yoy.yooy.yoyy', 'yooyooooooyoy', 'yoooooooooooy', '.yyyyyyyyyyy.', '.............', '.wwwwwwwwwww.', '.wddddddddww.', '.wwwwwwwwwww.', '.wdddddwwwww.', '.wwwwwwwwwww.', '.ggggggggggg.'],
  /* toga: quella del Giudice, con il colletto bianco */ ['....ddddd....', '...ddwwwdd...', '..dkdwwwdkd..', '.dkkkdwdkkkd.', '.dkkkkwkkkkd.', 'dkkkdkwkdkkkd', 'dkkkdkkkdkkkd', 'dkkddkkkddkkd', 'ddd.dkkkd.ddd', '...dkkkkkd...', '...dkkkkkd...', '..dkkkkkkkd..', '..ddddddddd..'],
  /* toga a terra: un mucchio di stoffa, e una freccia in giù */ ['......r......', '......r......', '......r......', '...r..r..r...', '....r.r.r....', '.....rrr.....', '......r......', '.............', '....wwww.....', '..ddwwwwddd..', '.dkkkddkkkkd.', 'dkkddkkkddkkd', 'ddddddddddddd'],
  /* radici: scendono da terra e si dividono */ ['.....vvv.....', '....v.v.v....', 'mmmmmmmmmmmmm', '....mmmmm....', '..mmm.m.mmm..', '.mm...m...mm.', 'mm...mm....mm', 'm...mm.mm...m', 'm..mm...mm..m', '...m.....m...', '..mm.....mm..', '..m.......m..', '.m.........m.'],
  // Il ruolo di un nemico: una targhetta piena del suo colore, con il segno bianco. Poi chi provoca e lo scudo avuto da un compagno
  /* ruoloHealer */ ['.iiiiiiiiiii.', 'iiiiiiiiiiiii', 'iiiiiwwwiiiii', 'iiiiiwwwiiiii', 'iiiiiwwwiiiii', 'iiwwwwwwwwwii', 'iiwwwwwwwwwii', 'iiwwwwwwwwwii', 'iiiiiwwwiiiii', 'iiiiiwwwiiiii', 'iiiiiwwwiiiii', 'iiiiiiiiiiiii', '.iiiiiiiiiii.'],
  /* ruoloTank */ ['.ccccccccccc.', 'ccccccccccccc', 'ccwwwwwwwwwcc', 'ccwwwwwwwwwcc', 'ccwwwwwwwwwcc', 'ccwwwwwwwwwcc', 'ccwwwwwwwwwcc', 'cccwwwwwwwccc', 'cccwwwwwwwccc', 'ccccwwwwwcccc', 'cccccwwwccccc', 'ccccccwcccccc', '.ccccccccccc.'],
  /* ruoloScudi */ ['.aaaaaaaaaaa.', 'aaaaaaaaaaaaa', 'aaaawwwwwaaaa', 'aaawaaaaawaaa', 'aawaaaaaaawaa', 'aawaaawaaawaa', 'awaaawwwaaawa', 'awaawwwwwaawa', 'awaaawwwaaawa', 'awaaawwwaaawa', 'awwwwwwwwwwwa', 'aaaaaaaaaaaaa', '.aaaaaaaaaaa.'],
  /* ruoloSpalla */ ['.jjjjjjjjjjj.', 'jjjjjjjjjjjjj', 'jjwwjjjwwjjjj', 'jjjwwjjjwwjjj', 'jjjjwwjjjwwjj', 'jjjjjwwjjjwwj', 'jjjjjjwwjjjww', 'jjjjjwwjjjwwj', 'jjjjwwjjjwwjj', 'jjjwwjjjwwjjj', 'jjwwjjjwwjjjj', 'jjjjjjjjjjjjj', '.jjjjjjjjjjj.'],
  /* ruoloDot */ ['.ppppppppppp.', 'ppppppwpppppp', 'ppppppwpppppp', 'pppppwwwppppp', 'pppppwwwppppp', 'ppppwwwwwpppp', 'pppwwwwwwwppp', 'pppwwwwwwwppp', 'pppwwpwwwwppp', 'pppwwppwwwppp', 'ppppwwwwwpppp', 'ppppppppppppp', '.ppppppppppp.'],
  /* ruoloParata */ ['.ddddddddddd.', 'ddwdddddddwdd', 'ddwwdddddwwdd', 'dddwwdddwwddd', 'ddddwwdwwdddd', 'dddddwwwddddd', 'dddddwwwddddd', 'ddddwwdwwdddd', 'dwdwwdddwwdwd', 'ddwwdddddwwdd', 'ddwwdddddwwdd', 'dwddwdddwddwd', '.ddddddddddd.'],
  /* ruoloControllo */ ['.nnnnnnnnnnn.', 'nnnnnnnnnnnnn', 'nnnnnnnnnnnnn', 'nnnnwwwwwnnnn', 'nnwwwnnnwwwnn', 'nwwnnwwwnnwwn', 'nwnnwwwwwnnwn', 'nwwnnwwwnnwwn', 'nnwwwnnnwwwnn', 'nnnnwwwwwnnnn', 'nnnnnnnnnnnnn', 'nnnnnnnnnnnnn', '.nnnnnnnnnnn.'],
  /* provocaNemico */ ['r.....r.....r', '.r....r....r.', '..r..rrr..r..', '....rrrrr....', '...rrwwwrr...', '..rrrwwwrrr..', 'rrrrrwwwrrrrr', '..rrrwwwrrr..', '...rrrrrrr...', '....rwwwr....', '..r..www..r..', '.r...rrr...r.', 'r.....r.....r'],
  /* scoppia */ ['.........yy..', '........m.oy.', '.......m...y.', '....DDDm.....', '...DDDDD.....', '..DDddDDD....', '.DDdwdDDDD...', '.DDddDDDDD...', '.DDDDDDDDD...', '.DDDDDDDDD...', '..DDDDDDD....', '...DDDDD.....', '.............'],
  /* dono */ ['..oo.....oo..', '.o..o...o..o.', '.oo..ooo..oo.', '...ooooooo...', '.wwwwooowwww.', '.ccccooobbbw.', '.ccccooobbbw.', '.ooooooooooo.', '.ccccooobbbw.', '..cccooobbw..', '...ccooobw...', '....coooc....', '......o......'],
  /* runa: una pietra con un segno inciso che si accende */ ['.....ggg.....', '...ggwgggg...', '..gwggbggggd.', '..ggggbbgggd.', '.ggggbgbgggd.', '.gggbbbbbggd.', '.ggggbgbgggd.', '.gggbggbggdd.', '..gggggbgggd.', '..ggggggggdd.', '...gggggddd..', '....dddddd...', '.............'],
  /* chi paga questo turno: una moneta sul palmo aperto */ ['.....yyy.....', '...yyyyyyo...', '...ywwyyoo...', '...ywyyyoo...', '...yyyyyoo...', '...yyyyooo...', '.....ooo.....', '.............', '.w.........w.', '.ww..www..ww.', '.wwwwwwwwwwg.', '..wwwwwwwgg..', '....mmmmm....'],
  /* quote, la regola della Torre: una moneta divisa in quattro */ ['...yyy.yyy...', '..ywwy.yyyo..', '.ywwyy.yyyyo.', '.ywyyy.yyyoo.', '.yyyyy.yyyoo.', '.............', '.............', '.yyyyy.yyyoo.', '.yyyyy.yyyoo.', '.yyyyy.yyooo.', '..yyyo.yooo..', '...ooo.ooo...', '.............'],
  /* spiccioliContati: tre pile, una moneta in più ogni volta */ ['.............', '.............', '.........yyyy', '.........oooo', '.........yyyy', '.........oooo', '....yyyy.yyyy', '....oooo.oooo', '....yyyy.yyyy', '....oooo.oooo', 'yyyy.yyyy.yyy', 'oooo.oooo.ooo', '.............'],
  /* offroIo: un boccale pieno, pagato */ ['...www.ww....', '..wwwwwwww...', '.wwwwwwwwwyy.', '.gyyyyyyygoyy', '.gywyyyoyg..y', '.gywyyyoyg..y', '.gywyyyoyg..y', '.gywyyyoyg..y', '.gywyyyoyg.yy', '.gyyyyyoygyy.', '.gyyyyyyyg...', '.ggggggggg...', '.............'],
  /* restoGiusto: una moneta con il segno di spunta */ ['...yyyyy.....', '..yywwyyyo...', '.yywyyyyyoo..', '.yywyyyyyoo..', '.yywyyyyyo.vv', '.yyyyyyyy.vvv', '.yyyyyyy.vvv.', '..yvvyy.vvv..', '...vvv.vvv...', '....vvvvv....', '.....vvv.....', '......v......', '.............'],
  /* mancia: un barattolo con dentro le monete */ ['.............', '..ccccccccc..', '..cwwwwwwwc..', '...cccccccc..', '..cw......bc.', '..cw..yy..bc.', '..cw.yyyo.bc.', '..cw.yyoyybc.', '..cwyyoyyyoc.', '..cyyyyoyoyc.', '..cyyoyyyyoc.', '..cccccccccc.', '.............'],
  /* stivale: chi è salito e non è più sceso */ ['.............', '..mmmmmmm....', '..moooomm....', '...mooomm....', '...mooomm....', '...moommm....', '...yyyyym....', '...moommmm...', '...mooommmmm.', '...moooooommm', '...mmmmmmmmmm', '...kkkk.kkkkk', '.............'],
];
// Scintille: due lame che si toccano, quando una parata è perfetta. Saldo: tre tagli rossi e la barra finale, quando arriva il conto
striscia('scintille', 64, 64, [6, 14, 22, 27, 30].map((r, i) => t => {
  for (let k = 0; k < 10; k++) {
    const a = k * Math.PI / 5 + 0.2, l = [10, 12, 9, 5, 2][i] * (k % 2 ? 0.7 : 1), [dx, dy] = [Math.cos(a), Math.sin(a)];
    t.linea(32 + dx * r, 32 + dy * r, 32 + dx * (r + l), 32 + dy * (r + l), k % 2 ? '#7fc4ff' : '#ffe08a', i < 3 ? 3 : 2);
    if (i < 3) t.linea(32 + dx * r, 32 + dy * r, 32 + dx * (r + l * 0.6), 32 + dy * (r + l * 0.6), '#ffffff', 1);
  }
  if (i < 2) t.poligono([[32, 18 + i * 4], [36, 28], [46 - i * 4, 32], [36, 36], [32, 46 - i * 4], [28, 36], [18 + i * 4, 32], [28, 28]], '#ffffff');
}));
striscia('saldo', 80, 80, [0, 1, 2, 3, 4, 5].map(i => t => {
  [[14, 20, 58, 6], [66, 34, -52, 10], [16, 58, 56, -8]].forEach(([x, y, dx, dy], k) => {
    const quanto = Math.max(0, Math.min(1, i - k * 0.8 + 0.4)), resta = i > 3 ? 1 : 3;
    if (!quanto) return;
    t.linea(x, y, x + dx * quanto, y + dy * quanto, '#a82a34', resta + 3);
    t.linea(x, y, x + dx * quanto, y + dy * quanto, i > 4 ? '#f0603c' : '#ffd0b0', resta);
  });
  if (i > 1 && i < 5) { t.linea(40, 6, 40, i === 2 ? 44 : 74, '#a82a34', 8); t.linea(40, 6, 40, i === 2 ? 44 : 74, '#ffffff', i === 4 ? 2 : 4); }
}));

// Teatro. Cipria: una nuvola che scende e si apre; sacco: quello di sabbia, che cade dalle quinte; fischio: le stelle di chi si è messo in posa
striscia('cipria', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  const y = [14, 28, 42, 48, 50][i], r = [5, 8, 11, 13, 12][i];
  for (const [dx, dy, k] of [[-0.8, 0.1, 0.7], [0.8, 0, 0.75], [0, -0.4, 1]]) if (i < 4 || k < 1) t.ellisse(24 + dx * r, y + dy * r, r * k, r * k * 0.8, i > 2 ? '#e8a8b0' : '#f4bcc4');
  if (i < 4) for (const [dx, dy, k] of [[-0.7, -0.1, 0.4], [0.2, -0.6, 0.55]]) t.ellisse(24 + dx * r, y + dy * r, r * k, r * k * 0.7, '#fff0ec');
  for (let k = 0; k < 7; k++) t.rett(4 + (k * 17 + i * 5) % 40, Math.min(60, y + 4 + (k * 7) % 14), 2, 2, k % 2 ? '#ffffff' : '#f07a8c');
}));
striscia('sacco', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  const y = [10, 26, 44, 48, 48][i];
  if (i < 3) { t.rett(23, 0, 2, y - 6, '#8a6a44'); t.pezzo(NERO, q => { q.ellisse(24, y + 3, 9, 10, '#c8a870'); q.rett(20, y - 9, 8, 4, '#a4824c'); }); t.ellisse(21, y, 3, 4, '#ecd4a4'); t.rett(18, y + 8, 12, 2, '#8e2c40'); }
  else for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9, r = i === 3 ? 16 : 21; t.rett(24 + Math.cos(a) * r, 56 - Math.sin(a) * r * 0.7, i === 3 ? 4 : 2, i === 3 ? 4 : 2, k % 2 ? '#ecd4a4' : '#c8a870'); }
  if (i === 3) t.pezzo(NERO, q => q.ellisse(24, 55, 14, 5, '#c8a870'));
}));
// Il Pozzo. Moneta: arroventata, gira in volo. Monete: piovono e rimbalzano. Spruzzo: la corona d'acqua di chi viene bagnato
striscia('moneta', 14, 14, [6, 4, 1.5, 4].map(l => t => { t.ellisse(6.5, 6.5, l, 6, '#c8481c'); t.ellisse(6.5, 6.5, Math.max(1, l - 1), 5, '#ffb03a'); if (l > 2) { t.ellisse(6.5, 6.5, l - 2.4, 3.4, '#ffe89a'); t.rett(6, 4, 2, 5, '#e8842c'); } }));
striscia('goccia', 14, 14, [0, 1].map(k => t => { t.ellisse(8, 6.5, 5, 5 - k, '#1f6f9c'); t.poligono([[0, 6 + k], [7, 3], [7, 10]], '#1f6f9c'); t.ellisse(8.5, 6.5, 4, 4 - k, '#4fc3e0'); t.rett(8, 4 + k, 3, 2, '#eafcff'); }));
// La carta di Zaira, che in volo gira su se stessa
striscia('carta', 14, 14, [5, 3.4, 1, 3.4].map((l, i) => t => { t.rett(7 - l, 2, l * 2, 10, i === 3 ? '#1a2868' : '#c08a2c'); t.rett(8 - l, 3, Math.max(1, l * 2 - 2), 8, i === 3 ? '#2c44a0' : '#fbf0d4'); if (l > 2) { t.rett(6, 5, 2, 4, i === 3 ? '#ffd45a' : '#c23a4a'); t.rett(7 - l / 2, 6, l, 2, i === 3 ? '#ffd45a' : '#c23a4a'); } }));
striscia('monete', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  [[8, 1, 4], [18, 0, 5], [28, 2, 4], [38, 0, 5], [13, 3, 4], [33, 3, 5]].forEach(([x, dopo, m], k) => {
    const cade = 6 + (i * 1.8 - dopo * 0.6) * 20, giu = 58 - k % 3 * 3, y = cade > giu ? giu - (i === 4 ? 2 : Math.min(9, (cade - giu) / 3)) : cade, l = [m, m * 0.4, m * 0.8][(i + k) % 3];
    if (y < 6) return;
    if (cade < giu) t.rett(x - 1, y - 15, 2, 10, '#e8842c');
    t.ellisse(x, y, l + 1, m + 1, '#8a3a18'); t.ellisse(x, y, l, m, '#ffb03a'); if (l > 2) t.ellisse(x - 0.5, y - 0.5, l - 1.6, m - 1.6, '#ffe89a');
  });
}));
striscia('spruzzo', 48, 64, [[8, 8], [15, 20], [20, 28], [23, 20], [24, 7]].map(([r, h], i) => t => {
  if (i < 4) for (const [c, k] of [['#1f6f9c', 1], ['#4fc3e0', 0.72]]) for (let n = -2; n <= 2; n++) { const x = 24 + n * r * 0.38, a = h * k * (1 - Math.abs(n) * 0.18); t.poligono([[x - 4 * k, 58], [x + n * 3.4, 58 - a], [x + 4 * k, 58]], c); }
  t.ellisse(24, 58, r, 4, '#1f6f9c'); t.ellisse(24, 58, r - 2, 2.6, i > 3 ? '#1f6f9c' : '#bfeaf6'); if (i > 1) t.ellisse(24, 58, r - 5, 2, '#4fc3e0');
  for (let k = 0; k < 7; k++) { const a = Math.PI * (k + 0.5) / 7, d = [7, 20, 32, 38, 40][i]; t.rett(24 + Math.cos(a) * d * 0.55, 54 - Math.sin(a) * d + (i > 2 ? (i - 2) * 9 : 0), i < 4 ? 3 : 2, i < 4 ? 3 : 2, k % 2 ? '#eafcff' : '#4fc3e0'); }
}));
striscia('fischio', 64, 64, [8, 15, 22, 26].map((r, i) => t => {
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, m = [5, 6, 5, 2][i]; t.poligono([[x, y - m], [x + m * 0.35, y - m * 0.35], [x + m, y], [x + m * 0.35, y + m * 0.35], [x, y + m], [x - m * 0.35, y + m * 0.35], [x - m, y], [x - m * 0.35, y - m * 0.35]], k % 2 ? '#ffffff' : '#ffe08a'); }
}));

// Tribunale. Dito: scende dall'alto e indica chi è stato; sigillo: la ceralacca cade, si schiaccia e resta il segno della bilancia
striscia('dito', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  const y = [-14, 4, 16, 12, 12][i], C = '#edc09a', S = '#b88462', L = '#ffe0c0';
  if (i > 1) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.4, d = [0, 0, 6, 12, 17][i], l = [0, 0, 7, 6, 2][i]; t.linea(24 + Math.cos(a) * d, 52 + Math.sin(a) * d * 0.5, 24 + Math.cos(a) * (d + l), 52 + Math.sin(a) * (d + l) * 0.5, k % 2 ? '#ffffff' : '#f0603c', 2); }
  if (i < 4) t.pezzo(NERO, q => { q.rett(16, y - 8, 17, 12, '#3a3448'); q.rett(15, y + 2, 19, 4, '#fbf4e4'); q.rett(17, y + 6, 15, 12, C); q.rett(17, y + 6, 3, 12, L); q.rett(28, y + 6, 4, 12, S); for (const d of [21, 25]) q.rett(d + 2, y + 12, 1, 6, S); q.rett(20, y + 16, 6, 17, C); q.rett(20, y + 16, 2, 17, L); q.rett(25, y + 16, 1, 17, S); q.rett(21, y + 29, 4, 3, '#fff0e0'); });
}));
striscia('sigillo', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  const R = '#a8323a', L = '#f0807a', S = '#701c2c', y = [6, 26, 50, 50, 52][i];
  if (i < 2) { for (const [d, h] of [[-5, 9], [0, 14], [5, 8]]) t.rett(23 + d, y - 8 - h, 2, h, S); t.pezzo(NERO, q => { q.ellisse(24, y, 9, 9, R); q.ellisse(24, y + 2, 6, 6, S); }); t.rett(18, y - 5, 4, 2, L); return; }
  const rx = [19, 17, 15][i - 2], ry = [9, 8, 7][i - 2];
  if (i < 4) for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9, d = i === 2 ? 17 : 22; t.rett(24 + Math.cos(a) * d, y - Math.sin(a) * d * 0.9, i === 2 ? 4 : 2, i === 2 ? 4 : 2, k % 2 ? L : R); }
  t.pezzo(NERO, q => { q.ellisse(24, y, rx, ry, R); q.ellisse(13, y + 4, 4, 3, R); q.ellisse(35, y + 3, 4, 3, R); });
  t.ellisse(24, y, rx - 5, ry - 3, S); t.rett(16, y - ry + 2, 8, 1, L);
  t.rett(24, y - 4, 1, 8, L); t.rett(18, y - 3, 13, 1, L); for (const d of [18, 30]) { t.rett(d - 2, y + 1, 5, 1, L); t.rett(d, y - 2, 1, 3, L); } t.rett(22, y + 4, 5, 1, L);
}));

Object.assign(COLORI, { p: '#7a5fe0', l: '#c4b4ff', t: '#7fe0d0', a: '#3f9c9c', n: '#7c3a60', q: '#d090b8', z: '#a81c34', e: '#a4c49c', h: '#64805f', i: '#2f8a4a', j: '#c0661c', D: '#4a3f5c' });
// Le idee per le mosse degli otto nuovi: a chi vanno lo dice ASPETTO.mosse
const MOSSE_NUOVE = {
  chiavi: '....ddd/...d...d/...d...d/....ddd/...oo.gg/...oo..gg/..oo....gg/..oo....gg/.oo......gg/.ooo.....ggg/.oo......gg/.ooo....gggg',
  ceppi: '././.mmmmmmmmmmm/mmmmmmmmmmmmm/mm...mmm...mm/m.....m.....m/jjj..jjj..jjj/m.....m.....m/mm...mmm...mm/mmmmmmmmmmmmm/.jjjjjggjjjj/......gg',
  manette: '..gggg/.gg..gg/.g....g/.g....g/.gg..gg/..gggg/.....dd/......dd/.......gggg/......gg..gg/......g....g/......gg..gg/.......gggg',
  bisturi: '...........w/..........ww/.........wwg/........wwg/.......wwg/......wwg/.....dd/....dd...z/...gg....z/..gg....zzz/.gg.....zrz/.g......zzz',
  incisione: './..........z/........zzr/......zzrr/.....zrwr/....zrwrz/...zrwrz/..zrrrz/..zzz.r/..z...r/.....rrr/.....rrr/......r',
  sutura: '..........gg/.........g.g/........ggg/.......gg.w/......gg..w/.....gg..w/....gg..w/...gg...w/..gg....w/.w..w..w..w/zzwzzwzzwzzwz/zzwzzwzzwzzwz/.w..w..w..w',
  mannaia: '..gg/.gwwgg/.gw.wwgg/gwwwwwwwgg/gwwwwwwwwwg/.wwwwwwwwwg/.wwwwwwwwgg/..wwwwwwgdd/..wwwwwg.mm/...www....mm/....w......mm/............m',
  cote: '........y/..w....y.y/..ww....y/...ww..y/....ww/.....ww..y/......wwm/.......mm/..dddddd.mm/.dggggggd.m/dggggggggd/ddddddddddd/.ddddddddd',
  carta: '..oooooooo/..ouuuuuuo/..ouuyyuuo/..ouyyuuuo/..oyyuuuyo/..oyyuuuuo/..ouyyuyuo/..ouuyyuuo/..ouuuuuuo/..ouyuuyuo/..ouuuuuuo/..oooooooo',
  buonaSorte: '...vv...vv/..vvvv.vvvv/..vvvvvvvvv/...vvvhvvv/....vhhhv/...vvvhvvv/..vvvvvvvvv/..vvvv.vvvv/...vv.h.vv/......h/......hh/.......hh',
  malaugurio: './....ppppp/..ppwwwwwpp/.pwwwzzzwwwp/pwwwzzkzzwwwp/pwwwzkkkzwwwp/.pwwwzkzwwwp/..ppwwwwwpp/....ppppp/...p..p..p/...p..z..p/......z',
  palaForno: '........mm/.......mmmm/......mmoomm/.....mmoyoomm/....mmooyyoom/....mmooooom/.....mmooom/....mmmmmm/...mm..mm/..mm/.mm/mm',
  crosta: '././...mmmmmmm/..mooooooomm/.mooxooxooxom/.mooxxoxxoxxo/mooooxooxooxo/mooooooooooom/moooooooooomm/mmooooooooomj/.jmmmmmmmmmj/..jjjjjjjjj',
  forno: '....ddddd/..ddgggggdd/.dgggggggggd/.dggjjjjjggd/dggjkkkkkjggd/dgjkkrkkkkjgd/dgjkrrkrkkjgd/dgjkroorrkjgd/dgjrooyorrjgd/dgjroyyyorjgd/ddddddddddddd/mmmmmmmmmmmmm',
  secchio: '....ggggg/...g.....g/..g.......g/.gbbbwwbbbbg/.ggggggggggg/.mmjmmjmmjmm/..mjmmjmmjm/..ddddddddd/..mjmmjmmjm/..mjmmjmmjm/...ddddddd/...mjmmjmm',
  panni: 'm...........m/mgggggggggggm/m.ww.bbb.q..m/m.ww.bbb.qq.m/m.wwwbbb.qq.m/m.ww.bbb.qq.m/m.wx.bcb.q..m/m.ww.bbb....m/m.xw.b.b....m/m........b..m/m...b.......m/m..bbb......m/m...........m',
  ammollo: '...b.....b/..bwb...bwb/...b..b..b/.....bwb/..w...b..ww/.www.ww.wwww/ggggggggggggg/gbbbbbbbbbbbg/.mjmmjmjmmjm/.ddddddddddd/..mjmmjmmjm/...ddddddd',
  fiocina: '..........www/.........wwww/........wwww/......wwwww/.......ggw/......mm.w/.....mm/....mmx/...mm..x/..mm...x/.mm...x/.m...x/.xxxx',
  corda: '....ooooo/..oomomomoo/.oo.......oo/.m..ooooo..m/oo.oo...oo.oo/om.m.....m.mo/oo.oo...oo.oo/.m..ooooo..m/.oo.......oo/..oomomomoo/....ooooooo/.........mo/..........oo',
  balena: '..b.b/...b/...b......w.w/..wwwww...www/.wwwwwwww..w/wwkwwwwwwwww/wwwwwwwwwwww/xxwwwwwwwww/.xxxxwwwww/...xxxxx/bb.bbb.bbb.bb/.bbb.bbb.bbb',
  petardo: '.........y.y/..........w/.........yoy/........g/.......g/......zg/.....zrrz/....zrrrrz/...zrryrrz/..zrryrrz/.zrryrrz/..zrrrz/...zzz',
  miccia: '.......y.o.y/........yoy/.......oowoo/........yoy/.......gy.o.y/.....ggg/...ggg/..gg/..gg....ggg/...gggggg.gg/.....gg....g/..........gg/.........gg',
  girandola: '...rr...yy/..rrrr.yyyy/..rrrrryyyy/...rrrryyy/....rrkyy/.....kwk/....ppkoo/...ppppooo/..ppppmoooo/..pppp.oooo/...pp.m.oo/......m/......m',
  razzo: '..........ww/........rrrw/.......rrrrr/......ywyrr/.....ywyrr/.....wyrr/...r.ryr/...rrr/...oomr/..y.m/.y.m.o/..m.y/.m',
};
// Il gear degli otto nuovi: ogni icona ha il nome del pezzo. Le forme si ripetono tra un pezzo e l'altro: cambiano tinte e segno in alto a sinistra, che dice per quale ulti è fatto. In basso a destra il negozio ci mette l'icona della ulti
const punti = s => Array.from({ length: 13 }, (_, y) => (s.split('/')[y] || '').padEnd(13, '.'));
const tinge = (s, tinte) => s.replace(/[A-C]/g, l => tinte['ABC'.indexOf(l)]);
const sulFoglio = (s, altro) => { const su = punti(altro); return punti(s).map((r, y) => [...r].map((c, x) => su[y][x] === '.' ? c : su[y][x]).join('')).join('/'); };
const segno = (s, quale) => {
  const m = SEGNI[quale].split('/'), c = (x, y) => (m[y] || '')[x] || '.';
  const pieno = (x, y) => c(x, y) !== '.';
  return punti(s).map((r, y) => [...r].map((v, x) => pieno(x, y) ? c(x, y) : [-1, 0, 1].some(a => [-1, 0, 1].some(b => pieno(x + a, y + b))) ? 'k' : v).join('')).join('/');
};
const SEGNI = {
  sole: 'y.y.y/.yyy./yyoyy/.yyy./y.y.y', croce: '.rrr./.rrr./rrrrr/.rrr./.rrr.'.replace('.rrr./.rrr.', '..r../..r..').replace(/.rrr.\/.rrr.$/, '..r../..r..'), cuore: '.r.r./rrwrr/rrrrr/.rrr./..r..', neve: 'b.w.b/.bwb./wwwww/.bwb./b.w.b', fiamma: '..r../.rr.r/.rorr/rooyr/.ryr.',
  pane: '.mmm./mooom/oyoyo/ooooo/.mmm.', onda: '.bbb./bb.bb/...bb/b.bbb/bbbbb', macchia: '.q.qq/qnnq./.qnnq/qnnq./.q.q.', cenere: '..g../.gdg./ggdgg/gdddg/.ggg.', bolla: '.bbb./bw..b/bw..b/b...b/.bbb.', stella: '..y../.yyy./yywyy/.yyy./y...y',
  rete: 'g.g.g/ggggg/g.g.g/ggggg/g.g.g', coda: 'w...w/ww.ww/.www./..w../bbwbb', saetta: '..yy./.yy../yyyyy/..yy./.yy..', razzo: '...rr/..yrr/.wyr./oow../yo...', corona: 'y.y.y/yoyoy/ooooo/oroco/ooooo', barca: '..w../..ww./..www/mmmmm/.mmm.', oro: '.ooo./ooyoo/oyyyo/ooyoo/.ooo.',
};
const GIACCA = '...AA...AA/.AAAACCCAAAA/AAAAAACAAAAAA/AAAAAACAAAAAB/AA.AAACAAA.AB/AA.AAACAAB.AB/AA.AAACAAB.AB/CC.AAACAAB.CC/...AAACAAB/...AAACAAB/..AAAACAABB/..BBBBCBBBB', CAMICE = '....AA.AA/..AAAABAAAA/.AAAAABAAAAB/.AAAAABAAAAB/.AA.AABAA.AB/.AA.AABAA.AB/.AA.AABAA.BB/....AABAAB/...AAABAAB/...AAABAAB/...AAABAABB/..AAAABAAAB/..BBBBBBBBB',
  GREMBIULE = '...A.....A/...A.....A/...AAAAAAA/...AAAAAAB/..CAAAAAABC/CCCCCCCCCCCCC/..AAAAAAAAB/..AAAAAAAAB/..AABBBBAAB/..AABBBBAAB/..AAAAAAAAB/..AAAAAAAAB/...BBBBBBBB', SCIALLE = './AAAAAAAAAAAAA/BAAACAAACAAAB/oBAAAAAAAAABo/.oBAAACAAABo/..oBAAAAABo/...oBACABo/....oBABo/.....oBo/......o', TELO = '...AAAAAAA/..AABAAABAA/.AAABAAABAAA/.AABAAAABAAA/.AABAAABAAAA/.AABAAABAABA/..ABAAABAAB/..ABAAABAAB/..ABAABAAAB/..AAAABAAAA/...AB..AAB',
  CERATA = '....AAAAA/...AABBBAA/..AABkkkBAA/.AAABkkkBAAA/AAAAABBBAAAAB/AA.AAACAAA.AB/AA.AAAAAAB.AB/BB.AAACAAB.BB/...AAAAAAB/...AAACAAB/..AAAAAAABB/..BBBBBBBBB', VENTAGLIO = './....ooooo/.oooAAAAAooo/oBBoAACAAoBBo/oBBoACCCAoBBo/oBzoAACAAozBo/.oBoAAAAAoBo/.oBoAACAAoBo/.oBoACCCAoBo/..ooAACAAoo/....AAAAA/....ooooo',
  PALA = '........AA/.......AAAA/......ABBBAA/.....ABCCCBAA/....ABCCCCCBA/....AABCCCBA/.....AABBBA/....mmAAAA/...mm..AA/..mm/.mm/mm', MASTELLO = './.m.........m/.mAAwwAAAwAm/mAAAAAAAAAAAm/mmmmmmmmmmmmm/ddddddddddddd/.mjmmjmjmmjm/.mjmmjmjmmjm/.mjmmjmjmmjm/.ddddddddddd/..mjmmjmmjm/..jjjjjjjjj', RAMPONE = '..........www/.........wwww/.....w..wwww/.....wwwwww/......gwww/.....gg..ww/....mm....w/...mm/..mm/.mm/mm/m', MORTAIO = '.........rr/........yoor/.......yywo/....dggg.y/...dggwgg/..ddgwwgg/..dggwgg/..dddgg/..mddd/.mmm.d/.mm/mmm/mm';
const GEAR_NUOVO = {
  chiavistello: '././.ddd.....ddd/.dgd.....dgd/ggggggggggggg/gwwwwwwwwwwwg/ggggggggggggg/.dgd.w...dgd/.ddd.g...ddd/.....gg', catenaccio: '....ggggg/...gg...gg/...g.....g/...g.....g/..mmmmmmmmm/.moooooooomm/.moookkkoomm/.moookkkoomm/.mooookooomm/.mooookooomm/.moooooooomm/..mmmmmmmmm',
  chiavePortone: '..oooo/.oo..oo/.o....o/.oo..oo/..oooo/.....oo/......oo/.......oo/........oo.o/.........ooo/........oooo/.........o.oo', catenaGhisa: 'gg/g.gg/gg.gg/..gg.g/....gggd/.....ddddd/....ddgdddd/...ddgwgdddd/...dggggdddd/...ddggddddd/...ddddddddd/....ddddddd/.....ddddd',
  divisaGalera: tinge(GIACCA, 'mjo'), divisaCortile: segno(tinge(GIACCA, 'hdy'), 'sole'), divisaCorsia: segno(tinge(GIACCA, 'xgm'), 'croce'),
  ferriMestiere: '.w..g.g...w/.w..g.g..ww/.w..g.g..ww/.g..ggg..w/.g...g...g/mmmmmmmmmmmmm/mjjjjjjjjjjjm/mjgjjjgjjjgjm/mjgjjjgjjjgjm/mjjjjjjjjjjjm/mmmmmmmmmmmmm', segaOssa: './..ggggggggggg/..g.........g/..g.........g/mmg.........g/mowwwwwwwwwww/mogwgwgwgwgwg/mo.g.g.g.g.g/moo/.mm....z/.......z/......zzz',
  divaricatore: '.gg.......gg/gg.........gg/g...........g/gg....z....gg/.gg..zzz..gg/..g..zrz..g/..g...z...g/..gg.....gg/...gwwwwwg/....gdgdgdg/...gg...gg/...g.....g/..gg.....gg', bobina: '....y...y/.....y.y/....yyy/..ddddddddd/...ooooooo/...mmmmmmm/...ooooooo/...mmmmmmm/...ooooooo/...mmmmmmm/..ddddddddd/..ddddddddd',
  camice: sulFoglio(tinge(CAMICE, 'xg.'), '../../.......zz/.......zzz/........z/../../....z/....zz/.....z/.......z'), camiceDonatore: segno(tinge(CAMICE, 'qn.'), 'cuore'), camiceCorsia: segno(tinge(CAMICE, 'xg.'), 'croce'),
  coltellaccio: '././ggggggggg/gwwwwwwwwg/gwkwwwwwwg/gwwwwwwwwg/gwwwwwwwwgmm/wwwwwwwwwgmmm/zwwzwwwwww.mm/.z..z.......m/....z', gancio: '.....mm/...mmmmmm/.....gg/.....gg/.....gg/......gg/.......gg/........gg/.w......gg/.ww.....gg/.ggg...gg/..ggggggg/....ggg',
  coltelloScanno: '............w/...........ww/..........wwg/.........wwg/........zwg/.......zzg/......wzg/.....wwg/..d.wwg/..dddg/...mdd/.mmm..d/mm', segaQuarti: '././...ggggggggg/mmmgwwwwwwwwg/mommwwwwwwwwg/m.mgwwwwwwwwg/m.mgwwwwwwwwg/mommwwwwwwwwg/mmmggwgwgwgwg/....w.w.w.w.w/./.....z...z',
  grembiuleCuoio: sulFoglio(tinge(GREMBIULE, 'mjo'), '../../../.....z/.....zz/../.......z/......zz/.......z'), grembiuleCella: segno(tinge(GREMBIULE, 'gdz'), 'neve'), grembiuleBanco: segno(tinge(GREMBIULE, 'zno'), 'oro'),
  mazzoConsunto: sulFoglio(tinge(VENTAGLIO, 'dgx').replace(/o/g, 'm'), '....kk/....k/../../../../../../../../.......kk'), mazzoTruccato: sulFoglio(tinge(VENTAGLIO, 'xxz'), '../../../....x.z.x/....zzzzz/....xzzzx/....xxzxx/....xxxxx/....xxxxz/....zxxxx'), mazzoCompleto: segno(tinge(VENTAGLIO, 'uxy'), 'stella'), mazzoBruciato: segno(tinge(VENTAGLIO, 'nxo').replace(/o/g, 'm'), 'fiamma'),
  scialle: tinge(SCIALLE, 'ucy'), scialleRovescio: tinge(SCIALLE, 'npl').split('/').reverse().map(r => r || '.').join('/'), scialleFiera: segno(tinge(SCIALLE, 'zny'), 'oro'),
  palaDiFerro: tinge(PALA, 'dgw'), matterello: '..........mm/.........mmm/.......xxmm/......xxxx/.....xxxxxm/....xxxxxm/...xxxxxm/..xxxxxm/...xxxm/.mm.xm/mmm/.mm', palaInfornate: segno(tinge(PALA, 'mro'), 'fiamma'), palaPagnotte: segno(tinge(PALA, 'mxx'), 'pane'),
  grembiulone: sulFoglio(tinge(GREMBIULE, 'xgo'), '../../../../../../../...w/.......w/....ooo/....ooo'), grembiuleCrosta: segno(tinge(GREMBIULE, 'omj'), 'pane'), grembiuleBucato: segno(tinge(GREMBIULE, 'xgb'), 'bolla'),
  mastello: tinge(MASTELLO, 'b..'), asseDaBucato: '..mmmmmmmmm/..mjjjjjjjm/..mmmmmmmmm/..mgggggggm/..mdddddddm/..mgggggggm/..mdddddddm/..mgggggggm/..mdddddddm/..mmmmmmmmm/..mm.....mm/..mm.....mm/..mm.....mm', mastelloPiena: segno(tinge(MASTELLO, 'c..'), 'onda'), mastelloMacchie: segno(tinge(MASTELLO, 'q..'), 'macchia'),
  lenzuola: tinge(TELO, 'wb.') + '/...b....b/....b..b', lenzuolaCenere: segno(tinge(TELO, 'gd.'), 'cenere'), lenzuolaStese: segno(sulFoglio(tinge(TELO, 'xg.'), 'mm.oxxxxxo.mm/...o.....o'), 'bolla'),
  rampone: RAMPONE, doppiaFiocina: 'ww.........ww/wwg.......gww/.gww.....wwg/..wgg...ggw/....mm.mm/.....mmm/.....mmm/....mm.mm/...mm...mm/..mm.....mm/.mm.......mm/mm.........mm', ramponeBalena: segno(RAMPONE, 'coda'), ramponeRete: segno(RAMPONE, 'rete'),
  cerata: tinge(CERATA, 'aiy'), cerataBurrasca: segno(tinge(CERATA, 'cuw'), 'saetta'), cerataPontile: segno(tinge(CERATA, 'omj'), 'barca'),
  mortaio: MORTAIO, bengala: '.......w..y/....y..w/.....w.w.w/...ww.yyy.ww/......yoy/.y...wyyyw/....wrr..w..y/....rr/...rr..y/..qq/.qq/qq', mortaioFinale: segno(MORTAIO, 'stella'), mortaioParata: segno(MORTAIO.replace(/g/g, 'o').replace(/d/g, 'm'), 'corona'),
  giubba: sulFoglio(tinge(GIACCA, 'nuo'), '../../.kk/../../....k/../........k/....kk'), giubbaSegnali: segno(tinge(GIACCA, 'zny'), 'razzo'), giubbaChiatta: segno(tinge(GIACCA, 'puy'), 'barca'),
};
Object.assign(COLORI, { J: '#6b4028', u: '#40449c', x: '#dccfb4', I: '#1f6b64' });   // j e i li usano già le icone dei ruoli dei nemici: qui diventano J e I
ICONE.push(...[...Object.values(MOSSE_NUOVE), ...Object.values(GEAR_NUOVO)].map(s => punti(s).map(r => r.replace(/[ij]/g, l => l.toUpperCase()))));
// La quest degli otto: il cartellino della voce nel menu, un'icona per capitolo, la regola del Caporale (i pezzi contati a tacche) e quando la si sbaglia
const INGAGGI = {
  cartellino: '......mm/.....m..m/....xxxxx/...xxkkxxx/..xxxxxxxxx/..xddddddxx/..xxxxxxxxx/..xddddxxxx/..xxxxxrrrx/..xxxxxrzrx/..xxxxxrrrx/..ggggggggg',
  galera: 'ddddddddddddd/dccgccgyygyyd/dccgccgywgyyd/dccgccgyygyyd/dccgccgyygyyd/dccgccgccgccd/dccgccgccgccd/dccgccgccgccd/dccgccgccgccd/dccgccgccgccd/ddddddddddddd/ggggggggggggg',
  banco: '.wwwwwwww/.wyywwwww/.wyywwwww/.wwwwwkkkkk/.wwwwkrrrrrk/.wwwkrrqrrrrk/.wwwkrqrrrrrk/.wwwkrrrrrrzk/.wwwwkrrrrzk/.wwwkwkzzzk/.wwkwwwkkk/..kwwkwk/...kkk',
  bucato: '..bb.....bb/.bw.b...bw.b/.b..b...b..b/..bb.bb..bb/....bw.b/....b..b/...mmmmmmm/.mmoomoomoomm/mooxooxooxoom/mooxooxooxoom/mooooooooooom/.mmmmmmmmmmm',
  botti: '..........y/.........yoy/..........y/.........m/....ggggm/b..gbbbbbbg/bbgbbbbbbbbg/.bbbcbbbbkbbg/.bbbcbbbbbbbg/bbgccccccccg/b..gcccccg',
  caporale: '....zzzzz/...zrwzzzz/...zrzzzzz/....zzzzz/.....zzz/.....zzz/.mmmmmmmmmmm/.mooooooooom/.mmmmmmmmmmm/.rrrrrrrrrrr/./.zz.zzz.zz.z',
  cottimo: '............./.ww.ww.ww...o/.ww.ww.ww.ooo/.ww.ww.w.ooo./.ww.ww..ooo../.ww.w.ooo..w./.ww..ooo..ww./.w.ooo..w.ww./..ooo..ww.ww./ooo..w.ww.ww./oo..ww.ww.ww./o.w.ww.ww.ww./.............',
  cottimoSbagliato: 'r...........r/rrr.dd.dd.rrr/.rrr.d.d.rrr./..rrr...rrr../.d.rrr.rrr.d./.dd.rrrrr.dd./.dd..rrr..dd./.dd.rrrrr.dd./.d.rrr.rrr.d./..rrr...rrr../.rrr.d.d.rrr./rrr.dd.dd.rrr/r...........r',
};
ICONE.push(...Object.values(INGAGGI).map(punti));
// Le Fondamenta di Ribalta: chi tiene su il soffitto, e i sassi che cadono a toccarlo
ICONE.push(...['xxxxxxxxxxxxx/ddddddddddddd/.w.........w/.w...www...w/.w...www...w/.ww..www..ww/..wwwwwwwww/....wwwww/....wwwww/....wwwww/...wwwwwww/...wwwwwww/.wwwwwwwwwww',
  'ddddddddddddd/.d..ddd..dd./......d/...xx....w/..xxxd/..xxdd....xx/...dd....xxxd/.........xxdd/..w.......dd/.....xxx/....xxxxd..w/....xxxdd/.....ddd'].map(punti));
ICONE.push(punti('./xxxx.....xxxx/xxxxoooooxrxr/xxxxoooooxxrx/xxbxoooooxrxr/xbbxogoooxxxx/xbxxoggooxxrx/xxxxoogooxrxx/xxrxooggorxxx/xxxrrororxxxx/xxxxoooooxxxx/xxxxoooooxxxx/....ooooo'));   // la mappa del villaggio
// Il menu nel villaggio
ICONE.push(punti('.....www/..w..www..w/.wwwwwwwwwww/..wwwwwwwww/..www...www/wwww.....wwww/wwww.....wwww/wwww.....wwww/..www...www/..wwwwwwwww/.wwwwwwwwwww/..w..www..w/.....www'));
// Chi è immune alla prossima mossa nemica: una figura dentro a un cerchio
ICONE.push(punti('.....yyy/...yy...yy/..y...w...y/.y...www...y/.y....w....y/y...wwwww...y/y..w.www.w..y/y....www....y/.y...w.w...y/.y...w.w...y/..y..w.w..y/...yy...yy/.....yyy'));
// La Centrale di Ribalta: la carica presa dai nemici, una batteria con il fulmine dentro
ICONE.push(punti('....wwwww/....wdddw/.wwwwwwwwwww/.wkkkkyykkkw/.wkkkyykkkkw/.wkkyyykkkkw/.wkyyyyyykkw/.wkkkyyykkkw/.wkkkyykkkkw/.wkkyykkkkkw/.wkkykkkkkkw/.wwwwwwwwwww'));
striscia('icone', 13, 13, ICONE.map(r => t => t.scritta(0, 0, r, COLORI)));

// La cima. Macigni: pezzi della Torre che piovono addosso, con la polvere quando arrivano a terra
striscia('macigni', 48, 64, [0, 1, 2, 3, 4].map(i => t => {
  [[12, 0, 13, 9], [31, 1, 15, 11], [20, 2.4, 11, 8], [38, 3, 9, 7]].forEach(([x, dopo, l, h], k) => {
    const giu = 59 - k % 2 * 4, y = Math.min(giu, 12 + (i - dopo) * 24), a = y >= giu, tempo = i - dopo - (giu - 12) / 24;
    if (i < dopo) return;
    if (!a) for (const d of [0.25, 0.7]) t.rett(x - l / 2 + l * d, Math.max(0, y - h - 11), 1, 8, '#8b90ac');
    if (a) for (const [u, v, m] of [[-1, 0, 4], [1, 0, 4], [-0.8, 5, 3], [0.9, 6, 3]]) if (tempo < 1.6) t.rett(x + u * (l / 2 + 2 + tempo * 4) - m / 2, giu - m - v - tempo * 3, m, m, '#b8b4c4');
    t.pezzo(NERO, q => { q.poligono([[x - l / 2, y - h + 2], [x - l / 2 + 3, y - h], [x + l / 2, y - h + 1], [x + l / 2, y - 2], [x + l / 2 - 3, y], [x - l / 2, y - 1]], '#7d82a0'); q.rett(x - l / 2 + 2, y - h + 1, l - 4, 2, '#b0b6d2'); q.rett(x - l / 2 + 1, y - 2, l - 4, 1, '#565b78'); });
    if (k < 2) t.rett(x - 1, y - h + 3, 1, h - 5, '#565b78');
  });
}));

// La cima ha i suoi disegni in un file a parte
const cima = require('./disegna-cima.js')({ Tela, Scena, STILI, figura, salva, salvaFoglio, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LATO_STANZA });
// E dopo la cima il Mezzanino, che ne riusa il Portinaio
require('./disegna-mezzanino.js')({ Tela, Scena, STILI, figura, salva, striscia, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LATO_STANZA, cima });
// Per ultima la quest degli otto: il Caporale, i suoi e il suo ufficio
require('./disegna-quest.js')({ Tela, Scena, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, salvaFoglio, striscia, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LATO_STANZA });
// La Vena, sotto al villaggio
require('./disegna-vena.js')({ Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA });
// Ribalta, la torre che scende: un file per area, con dietro i suoi sfondi
require('./disegna-ribalta-stazione.js')({ Tela, Scena, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, salvaFoglio, striscia, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LATO_STANZA });
// La Centrale di Ribalta
require('./disegna-ribalta-centrale.js')({ Tela, Scena, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA });
// Le Fondamenta di Ribalta
require('./disegna-ribalta-fondamenta.js')({ Tela, Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA });
