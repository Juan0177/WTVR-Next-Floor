/* PARTITA: collega le REGOLE del prototipo alla stanza e al pannello. Passa i comandi alle regole e
   mostra gli eventi uno alla volta; non decide nulla del gioco. In fondo c'è l'avvio della pagina. */

// Lo scontro della stanza di prova: si cerca nei DATI, così vita e danni sono quelli del prototipo
const SCONTRO = ['scheletro', 'arciere'];
const ENERGIA_INIZIALE = 70;                  // come se si arrivasse da altri piani: così Fuoco incrociato si vede in uno scontro solo
function datiStanza() {
  const uguale = g => g.nemici.length === SCONTRO.length && SCONTRO.every((n, i) => g.nemici[i] === n);
  const gruppo = DATI.piani.flatMap(p => p.gruppi || []).find(uguale) || { nemici: SCONTRO, vita: 1, danno: 1 };
  const { lui, lei } = DATI.personaggi;
  return { ...DATI, personaggi: { lui, lei }, piani: [{ gruppi: [gruppo] }] };
}
const D = datiStanza();
const R = creaRegole(D);
const ULTI = 'fuocoIncrociato';
const mossaDi = id => D.skill[id] || D.ulti[id];
const parametri = new URLSearchParams(location.search);   // ?seme=5 ripete la stessa partita, ?lingua=it parte in italiano

class Partita {
  constructor(stanza, pannello) {
    Object.assign(this, { stanza, pannello, vista: new Map(), scelta: null, anteprima: null, ultiChiesta: false,
                          occupato: false, auto: false, veloce: false, giro: 0, detto: () => '' });
    this.lingua = TESTI[parametri.get('lingua')] ? parametri.get('lingua') : LINGUA_INIZIALE;
    pannello.collega(this);
  }

  nuova() {
    this.giro++;                              // chi aspettava nella partita di prima si ferma
    const seme = parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31);
    this.stato = R.nuovaRun(seme);
    this.stato.energia = Math.min(ENERGIA_INIZIALE, D.generali.energiaMassima);
    this.scelta = this.anteprima = null;
    this.ultiChiesta = this.occupato = false;
    this.vista.clear();
    this.stanza.svuota();
    for (const lista of [this.stato.eroi, this.stato.nemici])
      lista.forEach((u, i) => { this.vista.set(u.id, { ...u }); this.stanza.entra(u, i); });
    this.punti = this.stato.punti; this.energia = this.stato.energia; this.intesa = this.stato.intesa;
    this.ciclo();
  }

  // --- Testi -----------------------------------------------------------
  t(chiave, valori) { return traduci(this.lingua, chiave, valori); }
  nome(id) {
    const u = this.vista.get(id);
    return u.lato === 'eroi' ? this.t(`personaggi.${u.tipo}.nome`) : this.t(`nemici.${u.tipo}.nome`) + (u.lettera ? ' ' + u.lettera : '');
  }
  nomeMossa(id) { return this.t(`${D.ulti[id] ? 'ulti' : 'skill'}.${id}.nome`); }
  nomeAzione(azione, chi, curato) {
    return this.t(`azioniNemici.${azione}`, { chi: curato ? this.nome(curato) : chi && this.t(`nemici.${chi}.nome`) });
  }
  testoMossa(id) {
    return D.ulti[id] ? this.t(`ulti.${id}.testo`, R.valoriUlti(this.stato, id))
                      : this.t(`skill.${id}.testo`, R.valoriSkill(this.stato, this.stato.attore, id));
  }
  motivo(m) {
    const caduto = this.stato.eroi.find(e => e.pv <= 0);
    return this.t(`motivi.${m}`, { chi: caduto && this.nome(caduto.id) });
  }
  // Il messaggio si conserva come funzione, così si può ridire in un'altra lingua
  dico(testo) { this.detto = testo; this.pannello.disegna(); }

  // --- Comandi ---------------------------------------------------------
  get mioTurno() { return this.stato.fase === 'azione' && !this.occupato && !this.auto; }
  get staMirando() { return !this.occupato && !this.auto && this.scelta === ULTI; }
  get mostrata() { return this.anteprima && !R.blocco(this.stato, this.anteprima) ? this.anteprima : this.scelta; }
  bersagli() {
    return (this.mioTurno || this.staMirando) && this.mostrata ? R.bersagliValidi(this.stato, this.mostrata).map(n => n.id) : [];
  }

  invita() {
    const id = this.stato.attore;
    this.dico(() => this.t('ui.scegliMossa', { chi: this.nome(id) }));
  }
  toccaSkill(id) {
    if (!this.mioTurno) return;
    const motivo = R.blocco(this.stato, id);
    if (motivo) return this.dico(() => this.t('ui.bloccata', { mossa: this.nomeMossa(id), motivo: this.motivo(motivo) }));
    this.anteprima = null;
    this.scelta = this.scelta === id ? null : id;       // un secondo tocco annulla
    if (!this.scelta) return this.invita();
    const invito = R.colpisceTutti(this.stato, id) ? 'grafica.colpisciTutti' : 'ui.scegliBersaglio';
    this.dico(() => this.t(invito, { mossa: this.nomeMossa(id) }) + '\n' + this.testoMossa(id));
  }
  guardaSkill(id) {
    if (this.anteprima === id) return;
    this.anteprima = id;
    this.pannello.disegna();
  }
  toccaNemico(id) {
    if (!this.mioTurno && !this.staMirando) return;
    const mossa = this.scelta;
    if (!mossa) return this.dico(() => this.t('ui.primaMossa'));
    if (!R.bersagliValidi(this.stato, mossa).some(n => n.id === id))
      return this.dico(() => this.t('ui.nonMarchiato', { mossa: this.nomeMossa(mossa) }));
    this.riproduci(mossa === ULTI ? R.lanciaUlti(this.stato, ULTI, id) : R.esegui(this.stato, mossa, id));
  }
  // La ulti si può toccare sempre: durante un'animazione resta prenotata
  toccaUlti() {
    if (this.stato.fase !== 'azione' && this.stato.fase !== 'avanza') return;
    if (this.auto) return this.dico(() => this.t('ui.ultiAuto'));
    if (this.staMirando || this.ultiChiesta) {
      const mirava = this.staMirando;
      this.ultiChiesta = false;
      if (!mirava) return this.pannello.disegna();
      this.scelta = null;
      return this.ciclo();
    }
    const motivo = R.bloccoUlti(this.stato, ULTI);
    if (motivo) return this.dico(() => `${this.t('ui.bloccata', { mossa: this.nomeMossa(ULTI), motivo: this.motivo(motivo) })}\n${this.testoMossa(ULTI)}`);
    if (this.occupato) { this.ultiChiesta = true; return this.pannello.disegna(); }
    this.miraUlti();
  }
  miraUlti() {
    this.scelta = ULTI;
    this.dico(() => this.t('ui.scegliBersaglio', { mossa: this.nomeMossa(ULTI) }) + '\n' + this.testoMossa(ULTI));
  }
  cambiaLingua() {
    const lingue = Object.keys(TESTI);
    this.lingua = lingue[(lingue.indexOf(this.lingua) + 1) % lingue.length];
    this.pannello.disegna();
  }
  cambiaVeloce() {
    this.veloce = !this.veloce;
    this.stanza.rapidita = this.veloce ? D.tempi.moltiplicatoreVeloce : 1;
    this.pannello.disegna();
  }
  cambiaAuto() {
    this.auto = !this.auto;
    this.pannello.disegna();
    if (!this.occupato && (this.stato.fase === 'azione' || this.stato.fase === 'avanza')) this.ciclo();
  }

  // --- Ciclo di gioco --------------------------------------------------
  async riproduci(eventi) {
    if (!eventi) return;
    this.occupato = true;
    this.scelta = this.anteprima = null;
    if (await this.mostra(eventi)) return;
    this.occupato = false;
    this.ciclo();
  }

  async ciclo() {
    if (this.occupato) return;
    const { stanza, stato, giro } = this;
    this.occupato = true;
    this.scelta = null;
    this.allinea();
    while (stato.fase === 'avanza' || stato.fase === 'azione') {
      if (this.ultiChiesta) {
        this.ultiChiesta = false;
        if (!this.auto && !R.bloccoUlti(stato, ULTI)) { this.occupato = false; return this.miraUlti(); }
      }
      const u = this.auto && R.ultiAutomatica(stato);
      if (this.auto && (u || stato.fase === 'azione')) {
        await stanza.pausa(D.tempi.autoPausa);
        if (giro !== this.giro) return;
        if (!this.auto) continue;             // può essere stato spento durante la pausa
        const c = u || R.sceltaAutomatica(stato);
        this.occupato = false;
        return this.riproduci(u ? R.lanciaUlti(stato, c.ulti, c.bersaglio) : R.esegui(stato, c.skill, c.bersaglio));
      }
      if (stato.fase === 'azione') break;
      if (await this.mostra(R.avanza(stato))) return;
      this.allinea();
    }
    this.occupato = false;
    if (stato.fase === 'azione') return this.invita();
    await stanza.pausa(700);
    if (giro !== this.giro) return;
    this.dico(() => '');
    this.pannello.fine(stato.fase !== 'sconfitta');
  }

  // Ciò che si vede torna uguale allo stato delle regole
  allinea() {
    for (const u of [...this.stato.eroi, ...this.stato.nemici]) this.vista.set(u.id, { ...u });
    this.punti = this.stato.punti; this.energia = this.stato.energia; this.intesa = this.stato.intesa;
    // Mentre si anima un'azione le regole sono già oltre: la barra dei turni resta quella di prima
    const { fase, attore } = this.stato, n = D.generali.azioniInBarra;
    this.ordine = fase === 'azione' ? [attore, ...R.prossimeAzioni(this.stato, n)] : fase === 'avanza' ? R.prossimeAzioni(this.stato, n + 1) : [];
    this.round = R.round(this.stato);
    this.pannello.disegna();
  }

  // --- Eventi ----------------------------------------------------------
  // Restituisce true se nel frattempo è cominciata un'altra partita
  async mostra(eventi) {
    const giro = this.giro;
    this.colpo = {};
    for (const ev of eventi) {
      if (ev.cambi) Object.assign(this.vista.get(ev.id), ev.cambi);
      const scena = this['ev_' + ev.tipo];    // un evento sconosciuto non ferma il gioco: lo stato si riallinea dopo
      if (scena) await scena.call(this, ev);
      if (giro !== this.giro) return true;
    }
    await this.stanza.rientrano();
    return giro !== this.giro;
  }
  attore(id) { return this.stanza.attori.get(id); }
  elenco(ids) { return ids.map(id => this.nome(id)).join(', '); }

  // Chi attacca, come e con che luce: lo decide ASPETTO
  async assalto(id, bersagli, mossa) {
    const chi = this.attore(id), obiettivi = bersagli.map(b => this.attore(b)), m = { luce: 'calda', ...ASPETTO.mosse[mossa] };
    const modo = m.modo || chi.a.modo;
    this.colpo = m;
    if (modo === 'spazzata' || (obiettivi.length > 1 && modo === 'mischia')) return this.stanza.spazzata(chi, obiettivi);
    if (modo === 'tiro') return this.stanza.tiro(chi, obiettivi[0], m);
    return this.stanza.mischia(chi, obiettivi[0]);
  }

  ev_turno(ev) {
    this.diTurno = ev.id;
    this.stanza.guarda(this.vista.get(ev.id).lato);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.turno);
  }
  ev_azione(ev) {
    this.dico(() => this.t('ui.azioneSu', { chi: this.nome(ev.id), mossa: this.nomeMossa(ev.skill), bersagli: this.elenco(ev.bersagli) }));
    return this.assalto(ev.id, ev.bersagli, ev.skill);
  }
  async ev_azioneNemico(ev) {
    if (ev.alPostoDi) {
      this.dico(() => this.t('ui.siMetteDavanti', { chi: this.nome(ev.bersagli[0]), altro: this.nome(ev.alPostoDi) }));
      const altro = this.attore(ev.alPostoDi);
      await this.attore(ev.bersagli[0]).vai(altro.x + 32, altro.y + 1, 200);
    } else this.dico(() => this.t(ev.bersagli.length ? 'ui.azioneSu' : 'ui.azione',
      { chi: this.nome(ev.id), mossa: this.nomeAzione(ev.azione, ev.chi, ev.curato), bersagli: this.elenco(ev.bersagli) }));
    if (!ev.bersagli.length) return this.stanza.pausa(D.tempi.azione);
    return this.assalto(ev.id, ev.bersagli, ev.azione);
  }
  ev_risposta(ev) {
    this.dico(() => this.t('ui.risponde', { chi: this.nome(ev.id), mossa: this.t(`risposte.${ev.risposta}`), bersagli: this.elenco(ev.bersagli) }));
    return this.assalto(ev.id, ev.bersagli, ev.risposta);
  }
  ev_ulti(ev) {
    this.dico(() => this.t('ui.ulti', { mossa: this.nomeMossa(ev.ulti), bersagli: this.elenco(ev.bersagli) }));
    this.colpo = { luce: 'ulti', forte: true };
    return this.stanza.fuocoIncrociato(this.attore('lui'), this.attore('lei'), this.attore(ev.bersagli[0]), this.nomeMossa(ev.ulti).toUpperCase());
  }
  ev_danno(ev) {
    const b = this.attore(ev.id), c = ASPETTO.colori;
    this.stanza.impatto(b, { ...this.colpo, forte: this.colpo.forte || ev.critico });
    this.pannello.numero(b, `−${ev.valore}${ev.critico ? '!' : ''}`, ev.critico ? c.oro : c.testo, ev.critico || this.colpo.forte);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.danno);
  }
  ev_cura(ev) {
    const b = this.attore(ev.id);
    if (!b.vivo) b.rialza();
    this.pannello.numero(b, `+${ev.valore}`, ASPETTO.colori.bene);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_morte(ev) {
    this.attore(ev.id).muori();
    if (this.vista.get(ev.id).lato === 'eroi') this.dico(() => this.t('ui.cade', { chi: this.nome(ev.id) }));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.morte * 1.6);
  }
  ev_stato() { this.pannello.disegna(); return this.stanza.pausa(D.tempi.stato); }
  ev_ritardo(ev) { this.dico(() => this.t('ui.ritardato', { chi: this.nome(ev.id) })); return this.stanza.pausa(D.tempi.stato); }
  ev_punti(ev) { this.punti = ev.punti; this.pannello.disegna(); }
  ev_energia(ev) { this.energia = ev.energia; this.pannello.disegna(); }
  ev_intesa(ev) { this.intesa = ev.intesa; this.pannello.disegna(); }
  ev_combo(ev) {
    this.intesa = ev.intesa;
    const percento = Math.round(ev.intesa * D.generali.intesaDanno * 100);
    this.dico(() => this.t('ui.combo', { livello: ev.intesa, percento }));
    return this.stanza.pausa(D.tempi.azione);
  }
}

/* --- Avvio ----------------------------------------------------------- */
(async () => {
  const carattere = new FontFace('Pixel', `url(${CARATTERE})`);
  document.fonts.add(await carattere.load());
  const pronte = await Promise.all(Object.entries(IMMAGINI).map(async ([nome, dati]) => {
    const i = new Image();
    i.src = dati;
    await i.decode();
    return [nome, i];
  }));

  const { orizzontale, verticale } = ASPETTO.formati;
  const giusto = () => (innerHeight > innerWidth ? verticale : orizzontale);
  const iniziale = giusto();
  const gioco = new Phaser.Game({
    type: Phaser.AUTO, parent: 'gioco', width: iniziale.largo, height: iniziale.alto, pixelArt: true, roundPixels: true, backgroundColor: '#171926',
    banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE },
    callbacks: {
      preBoot: g => g.textures.once('ready', () => {
        const fogli = {};
        for (const a of Object.values(ASPETTO.unita)) {
          fogli[a.foglio] = a;
          for (const an of Object.values(a.animazioni)) if (an.foglio) fogli[an.foglio] = { largo: a.largo, alto: a.alto };
        }
        for (const e of [...Object.values(ASPETTO.effetti), ASPETTO.icone]) fogli[e.foglio] = e;
        for (const [nome, i] of pronte) {
          const f = fogli[nome];
          if (f) g.textures.addSpriteSheet(nome, i, { frameWidth: f.largo, frameHeight: f.alto });
          else g.textures.addImage(nome, i);
        }
      }),
    },
  });
  gioco.scene.add('stanza', Stanza, true, { formato: iniziale });

  // Ingrandimento solo intero, contato in pixel veri dello schermo: un pixel del gioco ne occupa sempre 1, 2, 3...
  function adatta() {
    const formato = giusto(), { largo, alto } = formato, stanza = gioco.scene.getScene('stanza');
    if (gioco.canvas.width !== largo) gioco.scale.resize(largo, alto);
    if (stanza?.partita) stanza.cambiaFormato(formato);
    const punti = devicePixelRatio || 1, l = innerWidth * punti, a = innerHeight * punti;
    const n = Math.max(1, Math.floor(Math.min(l / largo, a / alto) + 0.001));
    const s = gioco.canvas.style;
    s.width = largo * n / punti + 'px';
    s.height = alto * n / punti + 'px';
    s.left = Math.max(0, Math.floor((l - largo * n) / 2)) / punti + 'px';
    s.top = Math.max(0, Math.floor((a - alto * n) / 2)) / punti + 'px';
    gioco.scale.refresh();
  }
  gioco.events.once('ready', () => { adatta(); addEventListener('resize', adatta); });
  window.gioco = gioco;                       // comodo per le prove dalla console
})();
