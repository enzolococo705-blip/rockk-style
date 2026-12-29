# ROCKK STYLE – FIREWORKS ART CREATOR

Programma per PC con cui crei spettacoli di fuochi d'artificio per **Second Life**: testi, figure disegnate, immagini, effetti e sequenze nel cielo.

## Come funziona

- Il programma gira sul tuo PC (`ROCKK STYLE.exe`).
- Il **ricevitore** in Second Life crea un suo indirizzo web (http-in).
- Il programma e il ricevitore si collegano con una **stringa**:

```
ROCKK1|http://sim..../cap/....|canale|chiave
```

Nessun tunnel, nessun server esterno, nessun abbonamento.

## Scarica

Il programma è nella pagina **Releases** di questo repository:

1. Apri **Releases** (colonna a destra).
2. Scarica `ROCKK-STYLE-win64.zip`, oppure usa il link diretto:
   https://github.com/enzolococo705-blip/rockk-style/releases/download/v1.0.0/ROCKK-STYLE-win64.zip
3. Estrai tutto e apri `ROCKK STYLE.exe`.

## Contenuto della cartella

| Cartella | Contenuto |
|---|---|
| `server/` | backend locale (Node.js, nessuna dipendenza) |
| `web/` | Creator: testi, immagini, disegno, effetti, timeline |
| `lsl/rockk_receiver.lsl` | script del ricevitore in Second Life |
| `lsl/rockk_hud.lsl` | script della HUD con 13 pulsanti |
| `lsl/rockk_config.txt` | esempio di notecard |
| `desktop/` | involucro del programma Windows (Electron) |
| `commercial/` | guida rapida del cliente |

## Sviluppo

```bash
cd server && PORT=8080 HOST=127.0.0.1 node server.js
```

Apri `http://127.0.0.1:8080`.

Programma desktop in sviluppo:

```bash
cd desktop && npm install && npx electron .
```

## Suoni

Carica un suono in Second Life e metti l'UUID nella notecard `rockk_config` del ricevitore:

```
sound_burst=UUID
sound_launch=UUID
sound_finale=UUID
sound_volume=1.0
```

## Licenza

Software commerciale. Tutti i diritti riservati. La vendita e la distribuzione sono consentite solo al titolare.
