# PROMPT PROGETTO - ROCKK STYLE (aggiornato 30/12/2026)

## Contesto
ROCKK STYLE - Fireworks Art Creator: Web Creator Node.js + app Electron Windows + script LSL Second Life per spettacoli pirotecnici, costellazioni di prim, morphing e texture su schermo.
- Percorso locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
- Ultimo commit prima di questo salvataggio: 9fe90b5 Aggiornato PROMPT_PROGETTO, UUID suoni reali e convertitore WAV SL

## Stato disco verificato
- Pad movePad in web/index.html: SI
- Azione MOVE in server/server.js: SI
- Comando MOVE in lsl/rockk_receiver.lsl: SI
- Streaming live startRemoteStream in server/server.js: SI
- Comando EXEC in lsl/rockk_receiver.lsl: SI
- Limiti full maxCues=5000 / maxLayers=200: SI
- Nuova grafica HUD LED_BAR_V2: SI

## Suoni reali caricati in Second Life (BigSoundBank CC0, convertiti in lsl/suoni_pronti_SL/)
- sound_launch=cd94e141-9ae5-3fb3-69e4-225446e9e600 (ID 1137, 1.58s)
- sound_burst=1faad7fc-6222-a75d-5758-dd7124d2ea01 (ID 1999, 0.42s)
- sound_crackle=b1b7220f-ad27-da17-0e98-dd0b45ef97d4 (ID 0919, 13.60s)
- sound_finale=60534707-bfd6-3f11-4f86-b43d8aa52804 (ID 0831, 29.50s)
- Convertitore WAV Node.js puro: lsl/wav_to_sl.mjs + lsl/converti_suoni_sl.ps1 (44.1kHz Mono 16-bit max 29.5s; NON usare ffmpeg.cmd di Freebuff perche si blocca).

## Ultime versioni LSL fornite in chat per Second Life (tutte con In esecuzione + Mono spuntati)
- rockk_receiver v11: streaming EXEC (spettacoli 15+ min senza limiti RAM LSL), MOVE HTTP (Alto/Basso/Avanti/Indietro/Sinistra/Destra), POS| per HUD, cueIdx+loopMode, 7 preset giganti, SFX| num 20, PING + auto-die 15s.
- rockk_engine v10: fuochi realistici giganti (core compatto -> cupola enorme, vita 5.6-6.8s, gravita morbida -0.55/-0.75, GLOW 0.35->0.05, blending additivo BF_ONE, flash bianco-caldo -> colore saturo, scala fino a 4.0m) + 4 UUID reali di default + override rockk_config + preload + emitSound verso HUD.
- rockk_hud v11 (es. ROCKK STYLE - Fireworks HUD): 13/13 pulsanti attivi in-world (MENU, ESPLOSIONE, MULTI, ANELLO, SPIRALE, FONTANA, PIOGGIA, FINALE, ALZA +10m, ABBASSA -10m, SPOSTA, PLAY SHOW, STOP) + sottomenu Sposta + PING ogni 2.5s + suoni SFX| + preload 4 UUID.

## Dashboard PC (web/ + dist/ROCKK STYLE/)
- Vista Semplice guidata in 3 passaggi + pulsante Avanzate + audio WebAudio (web/js/sound.js) + pad Direzione Fuochi.
- Nota: alcuni aggiornamenti LSL v10/v11 potrebbero essere stati incollati direttamente in SL e non ancora nei file lsl/ su disco.

## Regole per la prossima AI
1. In PowerShell 5.1 usare ; (non &&), evitare la variabile riservata $home, evitare node -e con doppie virgolette, tenere i comandi su una sola riga corta (<3000 caratteri).
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Se uno dei flag sopra e NO, riallinearlo su disco e ricopiare in dist/ROCKK STYLE/.
4. Verificare sempre git status, node --check e npm test (22/22 pass).
5. L utente stava per spiegare meglio come vuole che funzionino/siano organizzati i fuochi e gli spettacoli: ascoltarlo e partire dalle sue indicazioni.