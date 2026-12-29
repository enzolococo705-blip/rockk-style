# ROCKK STYLE – Analisi tecnica e architettura

## 1. Analisi di fattibilità in Second Life

| Funzionalità richiesta | Tecnologia SL reale | Fattibile? | Come nel prototipo |
|---|---|---|---|
| Fuochi d'artificio classici e effetti | `llParticleSystem` su prim dedicati | Sì | 4 lanciatori `FX1..FX4`, 10 effetti nativi + 3 espansi |
| Scritta nel cielo | Prim colorati + glow (costellazione) oppure texture su prim | Sì | `S` (punti) o `I` (texture) |
| Immagine/foto nel cielo | Texture su prim (max dettaglio) o punti su prim (max ~64) | Sì, con compromesso | Modalità `texture` (PNG 1024, UUID caricato in SL) o `points` (costellazione) |
| Disegno libero | Idem testo/immagine | Sì | Rasterizzato nel browser → punti o texture |
| Animazione comparsa/movimento | Prim spostati da script, glow/alpha, particelle | Sì | `animIn` (dissolvenza, crescita, progressiva, scintille) + fade |
| Trasformazione A→B (morph) | Interpolazione posizione/colore dei prim | Sì | Comando `M`, interpolazione a 5 fps |
| Composizione multipla (livelli) | 1 costellazione + 1 schermo + 4 lanciatori in parallelo | Parziale | Più livelli in sequenza/morph; effetti simultanei su 4 lanciatori; solo 1 schermo texture attivo alla volta (avviso del compilatore) |
| Timeline e spettacoli automatici | Backend + polling LSL | Sì | Arrotondamento 0,25 s; avvio programmato lato backend |
| Controllo da HUD | Script LSL + HTTP | Sì | HUD con 13 pulsanti |
| Controllo da Web | Backend + polling in-world | Sì | Web Creator completo |
| Musica sincronizzata | `llPlaySound`/`llTriggerSound` con UUID audio caricato in SL | Sì ma non incluso | Roadmap |

### Perché l'architettura è ibrida
1. Le particelle SL sono emesse da un prim e sono casuali dentro pattern limitati: non possono comporre una foto o una scritta leggibile.
2. Un prim può essere colorato, luminoso (glow/fullbright) e posizionato con precisione: una costellazione di prim è il modo corretto per figure, testi e disegni "di fuoco".
3. Una texture su prim è l'unico modo per riprodurre immagini complesse ad alta risoluzione; richiede però upload manuale in SL (nessuna API legale server-side per caricare texture).
4. LSL non può ricevere connessioni in ingresso: l'in-world apre richieste HTTP verso il backend (polling). Il backend non contatta mai direttamente la regione.

## 2. Componenti

```
Browser (Web Creator)                Backend Node                      Second Life
┌──────────────────────┐   HTTPS    ┌──────────────────────┐  HTTPS    ┌─────────────────────┐
│ convert.js           │  JSON API  │ server.js            │  polling  │ rockk_receiver.lsl  │
│  immagine/testo/     │───────────▶│  /api/show (compile) │◀──────────│  GET /api/sl/poll   │
│  disegno -> punti    │            │  /api/command        │           │  GET /api/sl/show   │
│ fx.js (anteprima)    │◀───────────│  /api/status         │──────────▶│  (chunk 3000 byte)  │
│ preview.js (canvas)  │            │  /api/projects       │           │  esecuzione locale  │
│ app.js (13 sezioni)  │            │  scheduler           │           │  prim + particelle  │
└──────────────────────┘            └──────────────────────┘           │  + texture          │
                                                                    └─────────────────────┘
         HUD (rockk_hud.lsl) ──── POST /api/command (PLAY/STOP) ────▶ Backend
```

- **Web app**: moduli ES senza build. Anteprima in canvas 2D con simulatore particelle; la conversione immagine avviene nel browser (canvas), quindi il backend non ha dipendenze native.
- **Backend**: `node:http`, stato in memoria per canale (coda `pending`, show corrente, pianificazione), progetti su `data/projects.json`. Un solo processo, nessun database richiesto per il prototipo.
- **Compilatore**: trasforma il progetto in righe di testo ASCII (protocollo `rockk-1`), arrotonda i tempi, campiona i punti, espande gli effetti complessi, calcola byte e durata, produce avvisi.
- **Ricevitore**: scarica il testo a blocchi da 3000 byte (limite corpo di `llHTTPRequest`), lo parsa in liste e lo esegue con un timer 0,2 s. Applica uno spettacolo alla volta; un nuovo `SHOW` interrompe il precedente.

## 3. Protocollo `rockk-1`

Righe separate da `\n`, solo ASCII. Tempi in secondi (multipli di 0,25). Posizioni in metri relative al ricevitore: `x` destra, `y` altezza, `z` profondità (il ricevitore le mappa su `<x, z, y>` SL). Colori 0..255.

```
F <t> <KIND> <x> <y> <z> <r> <g> <b> <count> <size> <speed> <life> <spread> <grav> <dur>
S <t> <dur> <x> <y> <z> <width> <depth> <r> <g> <b> <useOrig> <ptsHex>
M <t> <dur> <x> <y> <z> <width> <rA> <gA> <bA> <rB> <gB> <bB> <origA> <origB> <ptsA> <ptsB>
I <t> <dur> <x> <y> <z> <width> <rotDeg> <r> <g> <b> <fadeIn> <fadeOut> <uuid>
H <t> <ALL|SHAPE|IMG>
END
```

- `KIND`: `BURST STARRAIN FOUNTAIN COMET RING SPIRAL WAVE TRAILS SPARKLES AERIAL` (nativi). `multicolor`, `cascade`, `sync` sono espansi dal compilatore in più righe `F`.
- `ptsHex`: 10 caratteri esadecimali maiuscoli per punto (2 per `x`, `y`, `r`, `g`, `b`), valori 0..254. `x,y` ricostruiscono la coordinata in −1..1. L'LSL li legge con `llGetSubString` senza funzioni recenti.
- `S`: `useOrig=1` colora ogni prim col colore del punto; `0` usa il colore base.
- `I`: solo se `slMode=texture` e l'UUID è valido; altrimenti il compilatore ripiega su `S` con avviso.
- Byte massimi: 16.000.

### API backend
| Metodo | Percorso | Uso |
|---|---|---|
| GET | `/api/health` | stato, versione, limite byte |
| GET | `/api/projects` | elenco (senza `layers`) |
| POST | `/api/projects` | crea (senza `id`) o aggiorna (con `id`) |
| GET | `/api/projects/:id` | progetto completo |
| DELETE | `/api/projects/:id` | elimina |
| POST | `/api/projects/:id/duplicate` | duplica |
| POST | `/api/show` | `{channel,key,project,scheduleAt?,repeat?,prepareOnly?}` → compila e arma |
| POST | `/api/command` | `{channel,key,action:PLAY\|STOP\|CLEAR\|FX, fx?}` |
| GET | `/api/status?channel=` | online, playing, showId, durata, scheduledAt |
| GET | `/api/sl/poll?channel&key&st` | (LSL) `NONE` / `STOP` / `SHOW <id> <byte>` |
| GET | `/api/sl/show?channel&key&id&offset` | (LSL) blocco di 3000 byte |

Chiave: il primo client che usa un canale fissa la chiave; richieste successive con chiave diversa → 403/400.

### Spettacolo automatico
`/api/show` con `scheduleAt` futuro salva lo show e la pianificazione (`at`, `repeat`, `gap = durata + 2 s`). Al polling, raggiunto l'orario, il backend mette in coda `play`; dopo ogni esecuzione riprogramma finché restano ripetizioni. `STOP` annulla la pianificazione.

## 4. Mappatura effetti → particelle LSL

| Effetto | Pattern LSL | Note |
|---|---|---|
| burst / aerial | EXPLODE, burst singolo, gravità | nativo |
| multicolor | 3 × burst con colori diversi | espanso |
| cascade | 4 × burst lungo una linea | espanso |
| sync | 3 × burst a −6/0/+6 m | espanso |
| starRain | DROP + gravità negativa, raggio ampio | approssimato |
| fountain | ANGLE continuo, gravità | approssimato |
| comet | ANGLE stretto, velocità alta, follow velocity | approssimato |
| ring | ANGLE 0..π, burst singolo | approssimato |
| spiral | ANGLE_CONE + OMEGA | approssimato |
| wave | ANGLE continuo, burst rate = durata/count | approssimato |
| trails | EXPLODE + FOLLOW_VELOCITY, burst ripetuto | approssimato |
| sparkles | EXPLODE, burst rate = durata/count, vita breve | approssimato |

## 5. Formato dei punti

- Origine al centro, `x ∈ [-1,1]`, `y ∈ [-aspect, aspect]` (y verso l'alto), colore RGB.
- Testo: rasterizzato su canvas (font, peso, spaziatura, contorno, neon) → `samplePixels`.
- Immagine: ridimensionata (risoluzione), orientata (rotazione/riflessioni), analizzata con luminosità, contrasto, alpha minimo, soglia → griglia di celle ≈ numero di punti; ogni cella con copertura sufficiente dà un punto (baricentro pesato + colore medio). `density` regola la copertura minima.
- Disegno: rasterizzato a 512 px → `samplePixels`.
- Proporzione verticale e larghezza sono applicate al momento del rendering/compilazione: i punti restano canonici.

## 6. Prestazioni e limiti
- Costellazione: 32 prim (default) o 64. Ogni prim attivo ha glow 0,55, fullbright e un particle emitter leggero (burst rate 1,2/s).
- Fade della costellazione: aggiornamento alpha dei soli prim attivi durante l'ultimo tratto.
- Morph: 1 aggiornamento ogni 0,2 s (5 fps).
- Lanciatori: 4; un nuovo effetto sceglie il lanciatore libero o quello che si libera prima; a fine vita il particle system viene azzerato.
- Il timer del ricevitore parte a 0,2 s; polling solo se non c'è un download in corso; una richiesta di polling alla volta.
- Lo spettacolo finisce da solo: a `showDur` il ricevitore spegne costellazione, schermo e (per scadenza) i lanciatori.
- Memoria script: 16.000 byte di protocollo restano sotto i 64 KB di Mono; ogni show sostituisce il precedente.
- Errori di rete: l'LSL ignora risposte non 200, interrompe il download e torna in polling; il backend risponde 404 `EXPIRED` se lo show è stato rimpiazzato.

## 7. Scelte non simulate
- La sezione HUD "TEXT/IMAGE/DRAW/…" apre il Web Creator: non finge un editor grafico in LSL.
- Nessun pulsante del Web è decorativo: ogni comando produce stato, file o richiesta HTTP reale.
- "Solo prepara" arma lo show nel backend senza avviarlo; PLAY (Web o HUD) lo fa partire.
- Gli UUID delle texture sono obbligatori in modalità texture: senza UUID il compilatore avvisa e usa i punti.
