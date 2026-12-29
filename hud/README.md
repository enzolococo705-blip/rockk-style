# ROCKK STYLE – HUD (creata con Blender)

Modello della HUD pronto per Second Life: una piastra (`HUD_ROOT`) e 13 pulsanti
(`BTN_*`) già nominati come li cerca `lsl/rockk_hud.lsl`.

## File

```
hud/
├─ layout.json                 Posizione, nomi e colori di piastra e pulsanti (sorgente unico)
├─ textures/
│  ├─ make-hud-texture.ps1     Genera l'atlante grafico con PowerShell GDI+
│  └─ rockk_hud_atlas.png      Atlante 2000×1120: intestazione + 13 pulsanti (testo compreso)
└─ blender/
   ├─ build_hud.py             Script Blender: crea il modello, salva .blend, esporta .dae/.glb, renderizza l'anteprima
   ├─ rockk_hud.blend          Scena pronta da aprire in Blender 4.5
   ├─ rockk_hud.dae            Export COLLADA per Second Life (preset “Second Life Static”)
   ├─ rockk_hud.glb            Export glTF per viewer SL 2025.05 o più recenti
   └─ preview.png              Render del modello (2000×1120)
```

Misure reali: piastra 0,50 × 0,28 m, spessore 8 mm. Pulsanti spessi 6 mm, con bordo
arrotondato. Ogni faccia ha la UV proiettata sull'atlante: il pulsante mostra la sua
cella (colore, bordo, etichetta).

## Rigenerare il modello

```bash
# 1) atlante grafico
powershell.exe -NoProfile -ExecutionPolicy Bypass -File rockk-style/hud/textures/make-hud-texture.ps1
# 2) modello + export + anteprima (Blender 4.5: esporta DAE e GLB)
"/c/Program Files/Blender Foundation/Blender 4.5/blender.exe" -b --factory-startup -P rockk-style/hud/blender/build_hud.py
#    Blender 5.0: esporta solo GLB (COLLADA è stato rimosso)
"/c/Program Files/Blender Foundation/Blender 5.0/blender.exe" -b --factory-startup -P rockk-style/hud/blender/build_hud.py -- --no-render
```

Per cambiare testi, colori o posizione dei pulsanti modifica `layout.json` e rilancia
i due comandi. I nomi devono restare quelli attesi dallo script LSL: `BTN_HOME`,
`BTN_FIREWORKS`, `BTN_TEXT`, `BTN_IMAGE`, `BTN_DRAW`, `BTN_ANIM`, `BTN_COLORS`,
`BTN_EFFECTS`, `BTN_TIMELINE`, `BTN_PREVIEW`, `BTN_PROJECTS`, `BTN_PLAY`, `BTN_STOP`.

## Caricare la HUD in Second Life

L'upload mesh costa L$. Per provare gratis usa la griglia beta (Aditi).

### 1) Carica il modello (scegli un percorso)

**A. GLB (consigliato, viewer 2025.05 o più recenti)**
1. Nel viewer: **Build → Upload → Mesh Model** (Costruisci → Carica → Modello mesh).
2. Scegli `blender/rockk_hud.glb`.
3. In **Upload Options** spunta **Include Textures** (Diffuse) per far caricare
   anche l'atlante. Se l'opzione non c'è o i pulsanti escono bianchi, applica
   l'atlante a mano (punto 3).
4. LOD e fisica: lascia il calcolo automatico (o fisica “Convex Hull”/“Lowest”).
5. Carica e rezza l'oggetto.

**B. DAE (Blender 4.5 / viewer meno recenti)**
1. **Build → Upload → Mesh Model** e scegli `blender/rockk_hud.dae`.
2. Carica e rezza l'oggetto. L'atlante non viene applicato: fai il punto 3.

### 2) Controlla i nomi delle parti (obbligatorio)

L'uploader di Second Life dà il nome del file al linkset e chiama `Object` le altre
parti. Rinomina ogni parte: Modifica → **Generale → Nome**. Usa la tabella qui sotto
(la posizione dice quale pulsante è).

| Nome | Riga | Posizione nella piastra |
|---|---|---|
| `BTN_HOME` | 1 | 1ª a sinistra |
| `BTN_FIREWORKS` | 1 | 2ª |
| `BTN_TEXT` | 1 | 3ª |
| `BTN_IMAGE` | 1 | 4ª |
| `BTN_DRAW` | 1 | 5ª |
| `BTN_ANIM` | 1 | 6ª (ultima a destra) |
| `BTN_COLORS` | 2 | 1ª a sinistra |
| `BTN_EFFECTS` | 2 | 2ª |
| `BTN_TIMELINE` | 2 | 3ª (centro) |
| `BTN_PREVIEW` | 2 | 4ª |
| `BTN_PROJECTS` | 2 | 5ª |
| `BTN_PLAY` | 3 | grande, a sinistra |
| `BTN_STOP` | 3 | grande, a destra |

La piastra di fondo è il root: può tenere il nome del linkset. Lo script usa il
link 1 (root) per il tocco sulla piastra.

### 3) Applica l'atlante (se i pulsanti sono bianchi)

Serve una texture in SL: carica `textures/rockk_hud_atlas.png` (menu Immagine →
Carica immagine; costo L$). Poi, con la HUD in modifica:
1. Attiva **Seleziona faccia** nella barra degli strumenti di modifica.
2. Clicca la faccia superiore di un pulsante.
3. Scheda **Texture** → scegli `rockk_hud_atlas` → **Applica** (o trascina la texture
   sulla faccia).
4. Ripeti per i 13 pulsanti e per la faccia superiore della piastra (14 facce).
5. Seleziona tutte le parti (Ctrl+clic) e attiva **Fullbright** (e, se vuoi, **Glow**
   0.2) così la HUD si vede in ogni condizione di luce. Se non si applica a tutte,
   ripeti per ogni parte.

### 4) Aggiungi script e configurazione

1. Modifica il linkset e seleziona il root (la piastra).
2. Scheda **Contenuto** (Contents): trascina dentro `lsl/rockk_hud.lsl` e la notecard
   `rockk_config` con le stesse 4 righe del ricevitore:
   ```
   server=https://tuo-indirizzo-pubblico
   channel=rockk-demo
   key=rockk-demo-key
   web=https://github.com/enzolococo705-blip/rockk-style/releases/download/v1.0.0/ROCKK-STYLE-win64.zip
   ```
3. Apri lo script e premi **Salva**.
4. Tasto destro → **Take** (Prendi), poi dall'inventario: tasto destro → **Attach** →
   **HUD** → posizione sullo schermo (es. in basso a destra).
5. In modifica HUD puoi spostarla, ruotarla e ridurla di scala. Il lato con la grafica
   è il +Z del modello: se la vedi di taglio, ruotala di 90°.

## Collaudo (da fare in Second Life)

1. La piastra mostra `ROCKK STYLE / FIREWORKS ART CREATOR / ONLINE` (o `OFFLINE` se il
   backend non risponde): se è OFFLINE controlla `server` e la connessione HTTPS.
2. Tocco su `BTN_IMAGE`: si apre il browser del viewer sul Web Creator, sezione
   IMAGE CREATOR (`?sec=image`). Il viewer chiede conferma: è normale.
3. Invia uno spettacolo dal Web. Tocco su `BTN_PLAY` → lo spettacolo parte; `BTN_STOP`
   → si ferma. Il tocco su un pulsante non deve fare nulla di diverso da quanto scritto.

Non verificato qui: caricamento mesh, rinomina parti e tocco in-world (serve il client
di Second Life). Il modello, gli export e il render sono verificati.
