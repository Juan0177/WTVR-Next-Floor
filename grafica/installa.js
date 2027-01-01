/* INSTALLA: il gioco come app, con la sua icona e senza le barre del browser. Nome, icone e colori sono in app.webmanifest.
   Il pulsante c'è solo dove serve: Chrome ed Edge dicono da soli quando si può, su iPhone e iPad si fa a mano e si possono solo dare le istruzioni.
   Non c'è nessun service worker: il gioco si scarica sempre dal sito, e non resta aperta una versione vecchia. */
const Installa = {
  offerta: null,                              // l'evento del browser: vale per una richiesta sola
  cambiata: null,                             // chi disegna il pulsante

  avvia() {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.segna(e); });
    addEventListener('appinstalled', () => this.segna(null));
  },
  segna(offerta) { this.offerta = offerta; this.cambiata?.(); },
  // 'browser': lo chiede lui; 'mano': servono le istruzioni; null: non si può, o è già installata. navigator.standalone c'è solo in Safari, e dentro all'app è vero; il tocco distingue iPhone e iPad da un Mac
  come() { return this.offerta ? 'browser' : navigator.standalone === false && navigator.maxTouchPoints > 0 ? 'mano' : null; },
  async chiedi() {
    const { offerta } = this;
    if (!offerta) return;
    this.segna(null);                         // se si dice di no, il browser può offrirla di nuovo
    try { await offerta.prompt(); } catch { /* il browser non l'ha mostrata */ }
  },
};
Installa.avvia();                             // subito: il browser può dirlo prima che il gioco sia pronto
if (typeof module !== 'undefined') module.exports = { Installa };
