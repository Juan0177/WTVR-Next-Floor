/* SCALA: quanto è grande l'interfaccia, cioè quanti pixel dello schermo fa un pixel del gioco. Sempre un numero intero.
   Di suo è la più grande con cui ci sta tutto; dalle impostazioni se ne può fissare una più piccola. */
const Scala = {
  CHIAVE: 'wtvr-next-floor-grafica-scala',    // dipende dallo schermo, non dai progressi: resta in questo browser, fuori dal salvataggio
  scelta: 0,                                  // 0: automatica
  attuale: 1, piena: 1, possibili: [1],

  avvia() {
    try { const n = Number(localStorage.getItem(this.CHIAVE)); if (Number.isInteger(n) && n > 0) this.scelta = n; } catch { /* resta automatica */ }
  },
  // Le misure che vanno bene in questo spazio: la più grande fa stare tutto, la più piccola riempie ancora lo schermo senza bordi
  misura(l, a, { minimo, massimo }) {
    this.piena = Math.max(1, Math.floor(Math.min((l + 2) / minimo[0], (a + 2) / minimo[1])));   // due pixel di tolleranza per le misure arrotondate
    const prima = Math.min(this.piena, Math.max(1, Math.ceil(l / massimo[0]), Math.ceil(a / massimo[1])));
    this.possibili = Array.from({ length: this.piena - prima + 1 }, (_, i) => prima + i);
    return this.attuale = this.scelta ? Math.max(prima, Math.min(this.piena, this.scelta)) : this.piena;
  },
  scegli(n) {
    this.scelta = n;
    try { localStorage.setItem(this.CHIAVE, n); } catch { /* vale finché la pagina è aperta */ }
    this.cambiata?.();                        // lo ascolta avvio.js, che riadatta il gioco alla finestra
  },
};
if (typeof module !== 'undefined') module.exports = Scala;
