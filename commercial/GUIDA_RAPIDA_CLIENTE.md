# ROCKK STYLE - FIREWORKS ART CREATOR
## Guida rapida aggiornata per il cliente

Benvenuto in **ROCKK STYLE**: crei spettacoli di fuochi d'artificio per Second Life sul PC (fino a **15+ minuti** continui), li guardi in anteprima con audio e li trasmetti in diretta in Second Life.

---

## 1. Cosa include il pacchetto
- `ROCKK STYLE.exe`: programma Windows (`ROCKK-STYLE-win64.zip`).
- `lsl/rockk_receiver.lsl`: ricevitore HTTP-in in Second Life.
- `lsl/rockk_engine.lsl`: motore fuochi (`FX1..FX10`), figure (`P1..P64`), schermo (`SCREEN`) e suoni.
- `lsl/rockk_builder.lsl`: costruttore automatico dei 76 prim in 1 clic.
- `lsl/rockk_hud.lsl`: HUD in-world con effetti rapidi, `Link PC` e pulsante **`Dashboard`**.
- `lsl/rockk_config.txt`: notecard di configurazione facoltativa.

---

## 2. Avvia il programma sul PC
1. Estrai `ROCKK-STYLE-win64.zip` e fai doppio clic su **`ROCKK STYLE.exe`**.
2. Tieni la finestra aperta mentre usi ROCKK STYLE (la dashboard locale risponde su `http://127.0.0.1:8080`).

---

## 3. Prepara il ricevitore in Second Life (76 prim automatici)

Per vedere **fuochi multipli in cielo**, **cuori/stelle/scritte/disegni** (`P1..P64`) e **immagini** (`SCREEN`), usa il costruttore automatico:

1. Rezza un cubo vuoto sul terreno (rotazione `0`, su una land con ~80 prim liberi).
2. Nel Contenuto inserisci `rockk_receiver.lsl` e `rockk_engine.lsl` (entrambi con **In esecuzione + Mono** spuntati) e la notecard `rockk_config` (`channel=rockk-demo`, `key=rockk-demo-key`).
3. Crea un altro cubetto vuoto in SL, chiamalo **`PART`** (permessi Modifica + Copia) e trascinalo nel Contenuto del ricevitore.
4. Aggiungi lo script **`rockk_builder.lsl`**, spunta **In esecuzione + Mono**, salva e clicca **Si** sul permesso di collegare i prim.
5. In ~30 secondi crea e collega da solo **`SCREEN` + `FX1..FX10` + `P1..P64`** (76 prim phantom e trasparenti) e poi si cancella da solo.
6. Elimina `PART` dal Contenuto e prendi una copia del ricevitore completo in inventario.

*(Suoni: 4 suoni reali sono gia integrati di default; per cambiarli aggiungi `sound_burst`, `sound_launch`, `sound_crackle`, `sound_finale` e `sound_volume=1.0` in `rockk_config`.)*

---

## 4. Collega il programma a Second Life
1. Tocca il ricevitore in SL (oppure premi **`Link PC`** dall'HUD).
2. Copia tutta la riga **`ROCKK1|http://...|canale|chiave`** dalla chat locale.
3. Nella scheda **INIZIA** di ROCKK STYLE, incolla la stringa e premi **Collega**.

*Nota: ogni volta che salvi gli script in SL o rezzi un ricevitore nuovo dall'HUD, l'indirizzo cambia: tocca di nuovo il ricevitore e ricollega in INIZIA.*

---

## 5. Crea e trasmetti lo spettacolo
1. **Demo rapida** oppure **SPETTACOLO 15M**: monta sequenze continue fino a 15+ minuti.
2. **FUOCHI**, **SCRITTA**, **IMMAGINE** (a punti oppure texture su `SCREEN` incollando l'UUID caricato in SL), **DISEGNA**.
3. **ANTEPRIMA**: guarda lo spettacolo sul PC con audio prima di lanciarlo.
4. Premi **`✦ TRASMETTI IN SL`** per avviare la trasmissione live in streaming e **`■ STOP IN SL`** per fermare tutto.

---

## 6. HUD in Second Life (con tasto Dashboard)
1. Inserisci una copia del ricevitore completo (76 prim) nel Contenuto della HUD e indossa la HUD.
2. Tocca la HUD per aprire il menu:
   - Effetti immediati in cielo (`Esplosione`, `Multicolore`, `Anello`, `Spirale`, `Fontana`, `Pioggia`, `Finale HUD`).
   - **`Dashboard`**: apre `http://127.0.0.1:8080` direttamente nel browser.
   - **`Link PC`**: fa scrivere in chat la stringa `ROCKK1|...` aggiornata.
   - **`+10m Alto`**, **`STOP`**, **`Togli Cielo`**.

---

## 7. Problemi comuni
| Problema | Soluzione |
|---|---|
| Vedo solo poche particelle e niente forme/immagini | Il ricevitore ha 1 prim solo oppure `rockk_engine` non e aggiornato: usa `rockk_builder.lsl` per creare i 76 prim e controlla `In esecuzione + Mono`. |
| Ricevitore offline o `cap not found` | Tocca il ricevitore (o `Link PC` dall'HUD) e incolla la nuova stringa `ROCKK1|...` in **INIZIA -> Collega**. |
| "Nessuno spettacolo ricevuto" premendo PLAY su HUD | Lo streaming nuovo parte dal PC premendo **`✦ TRASMETTI IN SL`** nella dashboard. |
| `Dashboard` da HUD: connessione negata `127.0.0.1` | Apri prima `ROCKK STYLE.exe` sul PC e poi clicca `Dashboard` dalla HUD. |