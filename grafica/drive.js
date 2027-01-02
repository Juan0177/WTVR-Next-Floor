/* DRIVE: l'autosave su Google Drive, con lo stesso file e le stesse regole del prototipo.
   L'accesso e la lettura del file sono in creaDrive, copiato dal prototipo; qui si decide quando salvare e quale salvataggio tenere. */
class Autosave {
  // stato: 'spento', 'collego', 'attivo', 'scaduto', 'errore' (riprova da solo), 'bloccato', 'ignoto', 'scegli'
  constructor(partita) {
    Object.assign(this, { partita, stato: 'spento', quando: null, timer: 0, invio: false, trovato: null, ultimo: null, giro: 0 });
    this.sincronizzato = Salvataggio.sincronizzato();   // almeno una volta, anche tempo fa: dà Auto al primo giro di una zona
    this.drive = GOOGLE_ID_CLIENT && !Prova.attiva && (location.protocol === 'https:' || location.hostname === 'localhost') ? creaDrive(GOOGLE_ID_CLIENT) : null;
    if (!this.drive) return;
    this.ultimo = Salvataggio.leggiDrive();   // { md5, testo }: l'ultimo testo uguale qui e su Drive, per capire quale dei due è cambiato
    if (this.ultimo) this.stato = 'scaduto';  // era collegato: basta un tocco per riprendere
    this.drive.prepara().catch(() => {});     // senza rete si riprova toccando il pulsante
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.timer) this.invia(); });
  }
  segna(x) {
    this.ultimo = x;
    this.quando = new Date();
    this.sincronizzato = true;
    Salvataggio.segnaDrive(x);
    Salvataggio.segnaSincronizzato();
  }
  // Una partita nuova non deve coprire quella su Drive: al prossimo collegamento si sceglie quale tenere
  scollega() {
    if (!this.drive) return;
    clearTimeout(this.timer);
    Object.assign(this, { giro: this.giro + 1, timer: 0, stato: 'spento', ultimo: null, quando: null, trovato: null });   // giro: chi aspettava Drive si ferma
    Salvataggio.segnaDrive(null);
  }
  cambia(stato) {
    this.stato = stato;
    const { schermate } = this.partita;
    if (schermate.luogo === 'menu') schermate.rifai();
  }

  // Va chiamata subito dopo il tocco, o il browser blocca la finestra di Google
  async collega() {
    if (this.stato === 'collego') return;
    const { partita: p, giro } = this, { schermate } = p, accesso = this.drive.accedi();
    this.cambia('collego');
    try {
      await accesso;
      const remoto = await this.drive.leggi(), qui = p.testoSalvataggio();
      if (giro !== this.giro) return;
      if (!remoto?.testo || remoto.testo === qui || remoto.md5 === this.ultimo?.md5) {
        if (remoto) this.segna(remoto); else this.ultimo = null;
        this.cambia('attivo');
        return this.invia();
      }
      const letto = R.leggiSalvataggio(remoto.testo);
      if (!letto) return this.cambia('ignoto');
      if (schermate.luogo !== 'menu') return this.cambia('scegli');
      this.trovato = { letto, remoto };
      const vuoto = !p.stato && JSON.stringify(p.progressi) === JSON.stringify(R.nuoviProgressi());
      if (vuoto || qui === this.ultimo?.testo) return this.tieniDrive();   // qui non c'è nulla da perdere
      this.stato = 'scegli';
      schermate.vai('scegliDrive');
    } catch (e) { if (giro === this.giro) this.cambia({ bloccato: 'bloccato', scaduto: 'scaduto' }[e.tipo] || 'errore'); }
  }
  tieniDrive() {
    const { letto, remoto } = this.trovato;
    Salvataggio.conserva(remoto.testo, letto);
    this.segna(remoto);
    this.stato = 'attivo';
    this.partita.schermate.sostituisciCon(letto, 'villaggio.driveCaricato');
  }
  tieniQui() {
    this.segna(this.trovato.remoto);
    this.stato = 'attivo';
    this.partita.schermate.vai('menu');
    this.invia();
  }

  // Dopo ogni salvataggio, ma al massimo un invio ogni pochi secondi
  programma() {
    if (!this.drive || this.timer || !['attivo', 'errore'].includes(this.stato)) return;
    if (!this.drive.attivo()) return this.cambia('scaduto');
    this.timer = setTimeout(() => this.invia(), 5000);
  }
  async invia() {
    clearTimeout(this.timer);
    this.timer = 0;
    if (this.invio) return this.programma();
    const { giro } = this, testo = this.partita.testoSalvataggio();
    if (testo === this.ultimo?.testo) return;
    this.invio = true;
    try {
      // se un altro dispositivo ha salvato nel frattempo, non si copre: si chiede quale tenere
      const impronta = await this.drive.impronta();
      if (giro === this.giro) {
        if (impronta !== (this.ultimo?.md5 ?? null)) this.cambia('scegli');
        else {
          const md5 = await this.drive.scrivi(testo);
          if (giro === this.giro) { this.segna({ md5, testo }); this.cambia('attivo'); }
        }
      }
    } catch (e) { if (giro === this.giro) this.cambia(e.tipo === 'scaduto' ? 'scaduto' : 'errore'); }
    this.invio = false;
    if (testo !== this.partita.testoSalvataggio()) this.programma();
  }
}
