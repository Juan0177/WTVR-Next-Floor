/* SINTESI: dalle note ai campioni, senza toccare la pagina.
   Partitura legge i BRANI. creaSintesi calcola il suono di un brano o di un effetto: è una funzione sola e non usa niente che stia fuori,
   perché musica.js la fa girare in un processo a parte, così un brano nuovo non ferma mai il gioco. */
const Partitura = {
  GRADINI: { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 },
  // Terza, quinta e settima in semitoni
  ACCORDI: { '': [4, 7, 12], m: [3, 7, 12], 7: [4, 7, 10], m7: [3, 7, 10], maj7: [4, 7, 11], dim: [3, 6, 9] },

  // 'c#5' -> 73
  nota(testo) {
    const m = /^([a-g])([#b]?)(\d)$/.exec(testo);
    if (!m) throw new Error(`Nota sbagliata: ${testo}`);
    return this.GRADINI[m[1]] + { '': 0, '#': 1, b: -1 }[m[2]] + (Number(m[3]) + 1) * 12;
  },
  accordo(testo) {
    const m = /^([A-G])([#b]?)(.*)$/.exec(testo), forma = m && this.ACCORDI[m[3]];
    if (!forma) throw new Error(`Accordo sbagliato: ${testo}`);
    return { radice: (this.GRADINI[m[1].toLowerCase()] + { '': 0, '#': 1, b: -1 }[m[2]] + 12) % 12, forma };
  },
  // Un grado dell'accordo, costruito sulla prima fondamentale che non sta sotto a "da"
  grado(cifra, { radice, forma: [terza, quinta, settima] }, da) {
    const base = da + (radice - da % 12 + 12) % 12, salto = { 1: 0, 3: terza, 5: quinta, 7: settima, 8: 12, 0: 12 + terza }[cifra];
    if (salto === undefined) throw new Error(`Grado sbagliato: ${cifra}`);
    return base + salto;
  },
  // Una riga di note, battuta per battuta: [[{ cosa, dura }]]
  battute(riga) {
    return riga.split('|').map(b => b.trim().split(/\s+/).map(t => { const [cosa, dura] = t.split('/'); return { cosa, dura: Number(dura || 1) }; }));
  },
  // Il brano con i cambi di una variante
  scegli(id, variante) {
    const b = BRANI[id], v = b.varianti?.[variante] || {};
    const strumenti = Object.fromEntries(Object.entries(b.strumenti).map(([k, s]) => [k, { ...s, ...v.strumenti?.[k] }]));
    return { ...b, ...v, strumenti, senza: v.senza || [], altri: v.colpi || {}, trasponi: v.trasponi ?? b.trasponi ?? 0 };
  },
  // Da maggiore a minore, contando dalla tonica: la terza e la sesta scendono di un semitono. Scende anche il primo grado alzato, che c'è solo negli accordi di passaggio
  MINORE: { 4: 3, 9: 8, 1: 0 },
  incupita(n, tonica) { const grado = (n - this.GRADINI[tonica] + 120) % 12; return n + (this.MINORE[grado] ?? grado) - grado; },
  // Tutto il brano in secondi: { durata, note: [{ suono, nota, a, dura, volume }], colpi: [{ tipo, a, volume }] }
  leggi(id, variante) {
    const b = this.scegli(id, variante), ottavo = 30 / b.tempo, note = [], colpi = [];
    const quando = passi => (passi + (passi % 2 === 1 ? b.swing || 0 : 0)) * ottavo;
    let inizio = 0;                           // in ottavi, dall'inizio del brano
    for (const nome of b.forma.split(' ')) {
      const { accordi, colpi: ritmi, ...righe } = b.parti[nome], giro = accordi.split('|').map(q => q.trim().split(',').map(a => this.accordo(a)));
      for (const [chi, riga] of Object.entries(righe)) {
        const s = b.strumenti[chi], battute = this.battute(riga);
        if (!s) throw new Error(`${id}: ${chi} non è tra gli strumenti`);
        if (b.senza.includes(chi)) continue;
        giro.forEach((suoi, i) => {
          let p = 0;
          for (const { cosa, dura } of battute[i % battute.length]) {
            const a = quando(inizio + i * b.misura + p), accordo = suoi[Math.min(suoi.length - 1, Math.floor(p * suoi.length / b.misura))];
            const suonate = cosa === '.' ? [] : /^\d+$/.test(cosa) ? [...cosa].map(c => this.grado(c, accordo, this.nota(s.da))) : [this.nota(cosa)];
            for (const n of suonate) note.push({ suono: s.suono, nota: (b.minore ? this.incupita(n, b.minore) : n) + b.trasponi, a, dura: dura * ottavo, volume: s.volume ?? 1 });
            p += dura;
          }
          if (Math.abs(p - b.misura) > 1e-6) throw new Error(`${id}, parte ${nome}, ${chi}, battuta ${i % battute.length + 1}: ${p} ottavi invece di ${b.misura}`);
        });
      }
      const sedicesimi = giro.length * b.misura * 2;
      for (const [tipo, ritmo] of Object.entries({ ...ritmi, ...b.altri })) {
        if (b.misura * 2 * Math.round(ritmo.length / b.misura / 2) !== ritmo.length) throw new Error(`${id}, parte ${nome}: ${tipo} non riempie battute intere`);
        if (b.senza.includes(tipo)) continue;
        for (let i = 0; i < sedicesimi; i++) {
          const c = ritmo[i % ritmo.length];
          if (c !== '.') colpi.push({ tipo, a: quando(inizio + i / 2), volume: c === 'x' ? 1 : 0.45 });
        }
      }
      inizio += giro.length * b.misura;
    }
    return { durata: inizio * ottavo, ottavo, note, colpi };
  },
};

function creaSintesi() {
  const GIRO = 1024, F = 24000, PI2 = Math.PI * 2, tavole = new Map();   // F: campioni al secondo
  // Quanto pesa ogni armonica
  const ARMONICHE = {
    seno: n => (n === 1 ? 1 : 0),
    triangolo: n => (n % 2 ? 0.81 / (n * n) * (n % 4 === 1 ? 1 : -1) : 0),
    quadra: n => (n % 2 ? 1.27 / n : 0),
    sega: n => 0.64 / n,
    impulso: n => 1.27 / n * Math.sin(n * Math.PI / 4),
    organo: n => ({ 1: 0.5, 2: 0.4, 3: 0.12, 4: 0.25, 8: 0.12 })[n] || 0,
  };
  // Un giro d'onda già filtrato e senza le armoniche troppo alte per essere registrate
  function tavola(onda, hz, filtro = 0) {
    const chiave = `${onda} ${hz.toFixed(1)} ${filtro}`;
    if (tavole.has(chiave)) return tavole.get(chiave);
    const t = new Float32Array(GIRO + 1), quante = Math.min(64, Math.max(1, Math.floor(11000 / hz)));
    for (let n = 1; n <= quante; n++) {
      const v = ARMONICHE[onda](n) * (filtro ? 1 / Math.sqrt(1 + (n * hz / filtro) ** 4) : 1);
      if (v) for (let i = 0; i <= GIRO; i++) t[i] += v * Math.sin(PI2 * n * i / GIRO);
    }
    tavole.set(chiave, t);
    return t;
  }
  function rumore() { let x = 1; return () => { x = (x * 48271) % 2147483647; return x / 1073741823.5 - 1; }; }   // sempre uguale

  // Una nota dentro ai canali d (asciutto) ed e (ciò che va all'eco)
  function nota(d, e, s, { nota, a, dura, volume }) {
    const hz = 440 * 2 ** ((nota - 69) / 12), forza = s.volume * volume, attacco = Math.max(1, s.attacco * F), da = Math.round(a * F);
    const fine = Math.max(dura * 0.94, s.attacco + 0.01) * F, spenta = Math.round(s.tiene ? fine + s.lascia * F * 1.2 : attacco + s.cala * F * 2.2);
    const scende = 1 - Math.exp(-2.5 / (s.cala * F)), lascia = 1 - Math.exp(-4 / (s.lascia * F));
    const lato = s.lato || 0, sx = Math.cos((lato + 1) * Math.PI / 4) * 1.414, dx = Math.sin((lato + 1) * Math.PI / 4) * 1.414, eco = s.eco || 0;
    const voci = s.onda === 'campana' ? [['seno', 1, 1], ['seno', 2, 0.28], ['seno', 4.07, 0.12]] : s.doppia ? [[s.onda, 2 ** (-s.doppia / 1200), 0.6], [s.onda, 2 ** (s.doppia / 1200), 0.6]] : [[s.onda, 1, 1]];
    for (const [onda, volte, quanto] of voci) {
      if (hz * volte > 11000) continue;
      const t = tavola(onda, hz, s.filtro), base = hz * volte * GIRO / F;
      let fase = 0, busta = 0, passo = base;
      for (let i = 0; i < spenta && da + i < d[0].length; i++) {
        if (i < attacco) busta = i / attacco; else if (s.tiene && i > fine) busta -= busta * lascia; else busta += (s.tiene - busta) * scende;
        // Il vibrato c'è solo sulle note lunghe, e non da subito
        if (s.vibrato && dura > 0.3 && i % 16 === 0) passo = base * (1 + 0.00092 * s.vibrato * Math.min(1, i / F / 0.45) * Math.sin(PI2 * 5.2 * i / F));
        const q = Math.floor(fase), v = (t[q] + (t[q + 1] - t[q]) * (fase - q)) * busta * forza * quanto * Math.min(1, (spenta - i) / 100);
        d[0][da + i] += v * sx; d[1][da + i] += v * dx;
        if (eco) { e[da + i] += v * eco; }
        fase += passo; if (fase >= GIRO) fase -= GIRO;
      }
    }
  }

  /* Percussioni ed effetti: una somma di strati, ognuno dei quali si spegne in "dura" secondi e può cominciare più tardi ("a").
     onda e hz: un tono che va dalla prima altezza alla seconda in "scende" secondi. metallo: altezze che suonano insieme.
     rumore: un soffio, dalla prima altezza alla seconda. attacco: cresce invece di partire di colpo. tiene: resta forte fino in fondo */
  function strati(elenco) {
    const lungo = Math.max(...elenco.map(s => (s.a || 0) + s.dura)), x = new Float32Array(Math.ceil(lungo * F) + 1), caso = rumore();
    for (const s of elenco) {
      const da = Math.round((s.a || 0) * F), n = Math.round(s.dura * F), attacco = Math.max(24, (s.attacco || 0) * F), k = 4.5 / n;
      const busta = i => (i < attacco ? i / attacco : s.tiene ? 1 : Math.exp(-(i - attacco) * k)) * Math.min(1, (n - i) / (s.tiene ? n * 0.25 : 60)) * s.volume;
      if (s.rumore) {
        const [h0, h1 = h0] = s.rumore;
        let basso = 0, banda = 0;
        for (let i = 0; i < n; i++) {
          const f = 2 * Math.sin(Math.PI * Math.min(5500, h0 * (h1 / h0) ** (i / n)) / F / 2), alto = [0, 0];
          for (let g = 0; g < 2; g++) { basso += f * banda; alto[0] = caso() - basso - (s.q || 1) * banda; banda += f * alto[0]; }
          x[da + i] += (s.alto ? alto[0] * 0.6 : banda) * busta(i);
        }
        continue;
      }
      for (const [h0, h1 = h0] of s.metallo ? s.metallo.map(h => [h]) : [s.hz]) {
        const t = tavola(s.onda || 'seno', Math.max(h0, h1)), scende = (s.scende || s.dura) * F;
        let fase = 0;
        for (let i = 0; i < n; i++) {
          x[da + i] += t[Math.floor(fase)] * busta(i);
          fase = (fase + h0 * (h1 / h0) ** Math.min(1, i / scende) * GIRO / F) % GIRO;
        }
      }
    }
    return x;
  }

  // Un giro intero del brano: { sinistra, destra }. La coda delle ultime note passa sull'inizio, così il punto in cui ricomincia non si sente
  function brano({ durata, ottavo, note, colpi }, suoni, percussioni, volume) {
    const giro = Math.round(durata * F), tutto = giro + Math.round(2.5 * F), d = [new Float32Array(tutto), new Float32Array(tutto)], e = new Float32Array(tutto);
    for (const n of note) nota(d, e, suoni[n.suono], n);
    const pronti = {};
    for (const { tipo, a, volume: v } of colpi) {
      const { lato = 0, strati: s } = percussioni[tipo], x = pronti[tipo] ??= strati(s), da = Math.round(a * F), sx = v * Math.min(1, 1 - lato), dx = v * Math.min(1, 1 + lato);
      for (let i = 0; i < x.length && da + i < tutto; i++) { d[0][da + i] += x[i] * sx; d[1][da + i] += x[i] * dx; }
    }
    // L'eco rimbalza da un lato all'altro, ogni volta più piano e più scuro
    const passo = Math.round(Math.min(0.42, ottavo * 1.5) * F), uno = new Float32Array(tutto), due = new Float32Array(tutto);
    let scuro = 0;
    for (let i = passo; i < tutto; i++) {
      scuro += (e[i - passo] - scuro) * 0.45;
      uno[i] = scuro + 0.3 * due[i - passo];
      due[i] = uno[i - passo];
      d[0][i] += uno[i] * 0.95 + due[i] * 0.3; d[1][i] += uno[i] * 0.3 + due[i] * 0.95;
    }
    // Tutti i brani allo stesso volume. I bassi contano poco: l'orecchio li sente meno, e gli altoparlanti dei telefoni quasi per niente
    let energia = 0, cima = 0;
    const giri = d.map(x => {
      const g = x.slice(0, giro);
      let sotto = 0;
      for (let i = giro; i < tutto; i++) g[i - giro] += x[i];
      for (let i = 0; i < giro; i++) { sotto += (g[i] - sotto) * 0.075; energia += (g[i] - sotto) ** 2; cima = Math.max(cima, Math.abs(g[i])); }
      return g;
    });
    const forza = Math.min(volume / Math.sqrt(energia / giro / 2), 0.92 / cima);
    for (const g of giri) for (let i = 0; i < giro; i++) g[i] *= forza;
    return giri;
  }
  return { F, brano, strati };
}

if (typeof module !== 'undefined') module.exports = { Partitura, creaSintesi };
