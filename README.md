# ROCKK STYLE - FIREWORKS ART CREATOR

Programma per PC Windows con cui crei spettacoli di fuochi d'artificio per **Second Life**: fuochi multipli, testi, figure disegnate, immagini, sequenze fino a 15+ minuti e audio sincronizzato.

## Come funziona
- Il programma gira sul tuo PC (`ROCKK STYLE.exe`, server locale su `http://127.0.0.1:8080`).
- Il **ricevitore** in Second Life crea il suo indirizzo web (`http-in`) e si collega con la stringa `ROCKK1|http://...|canale|chiave`.
- La dashboard trasmette in streaming live (`EXEC` / **TRASMETTI IN SL**) verso SL senza server esterni o abbonamenti.

## Scarica e avvia
1. Scarica `ROCKK-STYLE-win64.zip` dalle Releases: https://github.com/enzolococo705-blip/rockk-style/releases/download/v1.0.0/ROCKK-STYLE-win64.zip
2. Estrai tutto e apri `ROCKK STYLE.exe`.

## Contenuto della cartella
| File / Cartella | Contenuto |
|---|---|
| `server/` | backend locale Node.js (streaming live, compiler, API) |
| `web/` | Dashboard guidata: INIZIA, Spettacolo 15M, Fuochi, Scritta, Immagine, Disegna, Anteprima |
| `lsl/rockk_receiver.lsl` | script ricevitore HTTP-in e comandi HUD |
| `lsl/rockk_engine.lsl` | motore particelle `FX1..FX10`, figure `P1..P64`, schermo `SCREEN` e audio |
| `lsl/rockk_builder.lsl` | costruttore automatico 1-clic per creare tutti i 76 prim in SL |
| `lsl/rockk_hud.lsl` | script HUD con effetti rapidi, `Link PC` e tasto `Dashboard` |
| `lsl/rockk_config.txt` | esempio di notecard |
| `desktop/` | app desktop Windows (Electron) |
| `commercial/GUIDA_RAPIDA_CLIENTE.md` | guida rapida completa per il cliente |

## Suoni
4 suoni reali CC0 sono gia attivi di default. Per personalizzarli inserisci gli UUID nella notecard `rockk_config`:
```
sound_burst=UUID
sound_launch=UUID
sound_crackle=UUID
sound_finale=UUID
sound_volume=1.0
```

## Sviluppo
```bash
cd server && PORT=8080 HOST=127.0.0.1 node server.js
```
Apri `http://127.0.0.1:8080`.