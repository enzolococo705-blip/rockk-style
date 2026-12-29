# ROCKK STYLE – FIREWORKS ART CREATOR
## Guida rapida per il cliente

Benvenuto in **ROCKK STYLE – FIREWORKS ART CREATOR**: crei spettacoli di fuochi d'artificio per Second Life dal programma sul tuo PC. Scrivi un testo, carica una foto o disegna: il programma trasforma tutto in figure luminose, effetti e sequenze nel cielo.

Il programma parla **direttamente** con il ricevitore in Second Life. Non serve nessun server esterno, nessun tunnel e nessun abbonamento.

---

## 1. Cosa ricevi

| Elemento | File / cartella |
|---|---|
| Programma per PC (Windows) | `ROCKK-STYLE-win64.zip` |
| Ricevitore in-world | `lsl/rockk_receiver.lsl` |
| HUD 13 pulsanti (facoltativa) | `lsl/rockk_hud.lsl` |
| Esempio notecard | `lsl/rockk_config.txt` |

Requisiti: **Windows 10 o 11**, connessione a Internet, Second Life.

---

## 2. Installa il programma sul PC

1. Scarica il file `ROCKK-STYLE-win64.zip` da questo indirizzo:
   `https://github.com/enzolococo705-blip/rockk-style/releases/download/v1.0.0/ROCKK-STYLE-win64.zip`
2. Fai clic con il tasto destro sul file e scegli **Estrai tutto**.
3. Apri la cartella estratta e fai doppio clic su **`ROCKK STYLE.exe`**.
4. Si apre la finestra del programma. Tieni la finestra aperta mentre usi il prodotto.

Il programma non si installa nel sistema: resta nella sua cartella. Puoi spostarlo dove vuoi (per esempio sul Desktop).

---

## 3. Prepara il ricevitore in Second Life

### 3.1 Costruzione
1. Crea un oggetto vuoto in cielo, al centro dell'area dello spettacolo. **Rotazione = 0.**
2. Aggiungi e linka al root questi prim figli, con nomi esatti:
   - `P1` … `P32` (o fino a `P64`): prim piccoli e luminosi, uno per punto della figura.
   - `FX1` … `FX4`: lanciatori di particelle.
   - `SCREEN`: prim piatto per le immagini in modalità texture (es. 10×10×0,02 m).
3. Nell'inventario del root metti la notecard `rockk_config` con due righe:
   ```
   channel=rockk-demo
   key=rockk-demo-key
   ```
   Puoi scegliere un canale e una chiave tuoi. Se la notecard manca, lo script usa questi valori.
4. Inserisci lo script `rockk_receiver.lsl` nel root e salva.

### 3.2 Suoni (facoltativi)
1. In Second Life: **Inventario → Carica → Suono**. Scegli un file WAV o OGG (esplosione, fischio, boato).
2. Fai clic destro sul suono caricato e scegli **Copia UUID**.
3. Nella notecard `rockk_config` del ricevitore aggiungi:
   ```
   sound_burst=UUID esplosione
   sound_launch=UUID fischio di partenza
   sound_finale=UUID boato finale
   sound_volume=1.0
   ```
4. Salva e riavvia lo script.

Ogni esplosione suona `sound_burst`, comete, fontane e cascate suonano `sound_launch`, il finale suona `sound_finale` quando premi PLAY. Le righe che non metti non producono suono.

### 3.3 Ottieni la stringa di collegamento
1. Aspetta 2 secondi, poi **tocca il ricevitore**.
2. In chat locale leggi:
   ```
   ROCKK STYLE - stringa da copiare nel programma: ROCKK1|http://sim..../cap/....|rockk-demo|rockk-demo-key
   ```
3. Copia tutta la riga che inizia con `ROCKK1|`.

L'indirizzo cambia se riavvii lo script o se sposti l'oggetto in un'altra regione. In quel caso tocca di nuovo il ricevitore e aggiorna la stringa nel programma.

4. Metti la stessa riga nella notecard `rockk_config` della HUD, se usi la HUD.

---

## 4. Collega il programma al ricevitore

1. Nel programma apri **MY PROJECTS**.
2. Nel riquadro **Collega il ricevitore in Second Life** incolla la stringa copiata da Second Life.
3. Premi **Collega**. Il messaggio diventa "Ricevitore collegato".
4. Se il messaggio dice che il ricevitore non risponde: controlla che l'oggetto sia in regione e che la stringa sia completa.

---

## 5. Crea il tuo primo spettacolo

1. **HOME** → *Carica spettacolo demo*: vedi subito cuore, stella, scritta ed esplosioni.
2. **TEXT CREATOR**: scrivi un testo, scegli font, colore, spessore e spaziatura. Aggiungi alla timeline.
3. **IMAGE CREATOR**: carica un JPG, PNG o WEBP. Regola punti, soglia, contrasto e colori. Per immagini dettagliate scegli **modalità texture**: scarica il PNG, caricalo in Second Life e incolla l'UUID nel campo "UUID texture SL".
4. **FREE DRAWING**: disegna con matita, linea, rettangolo, cerchio, poligono o testo. Converti in livello.
5. **EFFECTS**: scegli un effetto (esplosione, cascata, fontana, anello, spirale…), regola i parametri e aggiungi alla timeline.
6. **TIMELINE**: ordina gli elementi, imposta inizio, durata e dissolvenze.
7. **PREVIEW**: guarda l'anteprima con play e cursore del tempo.
8. **MY PROJECTS**: salva il progetto. Puoi esportarlo e importarlo in JSON.
9. Premi **INVIA E AVVIA (PLAY)**: il programma manda lo spettacolo al ricevitore e lo avvia. **STOP** ferma tutto.

Lo spettacolo viaggia a blocchi da 1000 caratteri, uno ogni 1,1 secondi. Uno spettacolo grande impiega alcuni secondi prima di partire: è normale.

---

## 6. Come viene reso in Second Life

| Elemento | Rappresentazione in-world |
|---|---|
| Testo, disegno, figura | Punti luminosi sui prim `P1..Pn` + scintille |
| Immagine (modalità texture) | Texture luminosa sul prim `SCREEN` |
| Effetti pirotecnici | Particelle sui lanciatori `FX1..FX4` |
| Trasformazione (morph) | I prim si spostano dalla figura A alla figura B |

Limiti reali del sistema: massimo 16.000 byte per spettacolo, tempi arrotondati a 0,25 secondi, fino a 64 punti per figura. In modo diretto gli spettacoli programmati (ora di avvio e ripetizioni) non sono disponibili.

---

## 7. HUD (facoltativa)

1. Crea un linkset: root + 13 prim pulsanti linkati, con nomi:
   `BTN_HOME BTN_FIREWORKS BTN_TEXT BTN_IMAGE BTN_DRAW BTN_ANIM BTN_COLORS BTN_EFFECTS BTN_TIMELINE BTN_PREVIEW BTN_PROJECTS BTN_PLAY BTN_STOP`.
2. Metti nel root la notecard `rockk_config` con la stringa `ROCKK1|...` del ricevitore.
3. Per il pulsante di scaricamento aggiungi una riga:
   `web=https://github.com/enzolococo705-blip/rockk-style/releases/download/v1.0.0/ROCKK-STYLE-win64.zip`.
4. Inserisci `rockk_hud.lsl` nel root e indossa l'oggetto come HUD.
5. `BTN_PLAY` avvia lo spettacolo pronto, `BTN_STOP` lo ferma. Gli altri pulsanti aprono il link web.

---

## 8. Problemi comuni

| Problema | Soluzione |
|---|---|
| "Ricevitore non raggiungibile" | Tocca il ricevitore e copia la stringa nuova: l'indirizzo cambia dopo un riavvio dello script. |
| La stringa non arriva in chat | Aspetta 2 secondi dal salvataggio dello script, poi tocca il ricevitore. |
| "Nessuno spettacolo ricevuto" | Premi prima **INVIA A SECOND LIFE**, poi **PLAY**. |
| "Spettacolo troppo grande" | Riduci elementi o punti, oppure usa la modalità texture. |
| "La timeline è vuota" | Aggiungi almeno un elemento alla timeline. |
| La figura ha pochi punti | Aumenta i prim `P1..Pn` o il numero di punti nel progetto. |
| La finestra del programma non si apre | Chiudi e riapri `ROCKK STYLE.exe`. Se dice che la porta 8080 è occupata, chiudi un'altra copia del programma. |

---

## 9. Versione DEMO e versione completa

| Funzione | DEMO | Completa |
|---|---|---|
| Livelli per progetto | max 6 | max 40 |
| Elementi nella timeline | max 10 | max 400 |
| Punti per figura | max 16 | fino a 64 |
| Progetti salvati | 1 | 200 |
| Texture PNG esportata | con scritta DEMO | pulita |

La versione demo si attiva avviando il backend con `--demo`.

---

## 10. Consigli per begli spettacoli

- Usa sfondi scuri e soggetti nitidi per le immagini.
- Alterna figure, effetti e brevi pause: lo spettacolo risulta più vivo.
- Inizia con un'esplosione, mostra le figure, chiudi con un finale ricco.
- Prova prima in **PREVIEW**, poi invia in Second Life.

Buon divertimento e buon cielo!  
**ROCKK STYLE – YOUR IMAGINATION. YOUR FIREWORKS. YOUR SKY.**
