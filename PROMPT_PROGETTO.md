# PROMPT PROGETTO - ROCKK STYLE (aggiornato 30/12/2026)

## Contesto
ROCKK STYLE - Fireworks Art Creator: Web Creator Node.js + app Electron Windows + script LSL Second Life per spettacoli pirotecnici, costellazioni di prim, morphing e texture su schermo.
- Percorso locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
- Commit recenti: d0aed7d (LSL/server/web), 00c81ad (Dashboard semplificata), 55aaded (Audio PC WebAudio + SL preload/crackle)

## Stato disco verificato
- Pad movePad in web/index.html: SI
- Azione MOVE in server/server.js: SI
- Comando MOVE in lsl/rockk_receiver.lsl: SI

## Suoni reali caricati in Second Life (BigSoundBank CC0, convertiti in lsl/suoni_pronti_SL/)
- sound_launch=cd94e141-9ae5-3fb3-69e4-225446e9e600 (ID 1137, 1.58s)
- sound_burst=1faad7fc-6222-a75d-5758-dd7124d2ea01 (ID 1999, 0.42s)
- sound_crackle=b1b7220f-ad27-da17-0e98-dd0b45ef97d4 (ID 0919, 13.60s)
- sound_finale=60534707-bfd6-3f11-4f86-b43d8aa52804 (ID 0831, 29.50s)
- Convertitore locale: lsl/wav_to_sl.mjs + lsl/converti_suoni_sl.ps1 (Node.js puro 44.1kHz Mono 16-bit max 29.5s; NON usare ffmpeg.cmd di Freebuff perche si blocca).

## Versioni LSL attive in Second Life (tutte con In esecuzione + Mono spuntati)
- Ricevitore: rockk_receiver v9 (+ MOVE HTTP dx dy dz, cueIdx+loopMode, 7 preset giganti, llSetRegionPos +15m, SFX| link_message 20, auto-die 15s senza PING, POS|<x,y,z>) + rockk_engine v9 (4 UUID reali di default + override da rockk_config, llPreloadSound, sound_crackle, emitSound locale + HUD num 20) + notecard rockk_config.
- HUD (es. ROCKK STYLE - Fireworks HUD): rockk_hud v10 (PING ogni 2.5s, riproduzione SFX| vicino avatar, preload 4 UUID, sottomenu Sposta... con +5/+10 Alto, -5/-10 Basso, Avanti, Indietro, Sinistra, Destra, Link PC, < Menu, STOP, Togli Cielo) + oggetto Ricevitore nel contenuto.

## Dashboard PC (web/ + dist/ROCKK STYLE/)
- Vista Semplice guidata in 3 passaggi (INIZIA con ROCKK1|, FUOCHI, SCRITTA, IMMAGINE, DISEGNA, ANTEPRIMA, PROGETTI) + pulsante Avanzate.
- Audio WebAudio sincronizzato in web/js/sound.js + pulsante muto accanto al timer.

## Regole per la prossima AI
1. In PowerShell 5.1 usare ; (non &&), evitare la variabile riservata $home, evitare node -e con doppie virgolette, tenere i comandi su una sola riga corta (<3000 caratteri).
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Se movePad/MOVE risultano NO sopra, applicare il pad Direzione Fuochi su server/server.js, web/* e lsl/rockk_receiver.lsl e ricopiare in dist/ROCKK STYLE/.
4. Verificare sempre git status, node --check e npm test (22/22 pass).