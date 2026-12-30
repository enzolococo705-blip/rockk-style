# PROMPT PROGETTO - ROCKK STYLE (30/12/2026 14:10)

## Contesto
- Path: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (main, ultimo commit pushato: 5cb63ae)

## Stato Second Life
- gener 1 a terra OK (Contenuti: PART, rockk_builder, rockk_config, rockk_engine.lsl, rockk_receiver).
- HUD: ROCKK Fire HUD v11 (FUOCHI DI ARTIFICIO 2026). Tasto Dashboard -> http://127.0.0.1:8080/ (serve ROCKK STYLE.exe aperto).
- "nessuno spettacolo ricevuto" esce solo da PLAY legacy su HUD, NON da TRASMETTI IN SL (streaming EXEC).
- Texture HD: Ctrl+U in SL -> Copia UUID asset -> campo UUID texture SL su SCREEN verticale doppia faccia.

## Fix gia pushati (fino a 5cb63ae)
- web/js/app.js (+ dist): rimosso import duplicato fmtClock riga 9.
- lsl/rockk_engine.lsl (+ dist): fix playFxSound + ripristino effetti + showShape/updateMorph nitidi (0.26m, GLOW 0.12, z=0, no sparkles) + showImage SCREEN verticale doppia faccia (<width,0.02,width>, facce 1 e 3, GLOW 0.12).
- lsl/rockk_hud.lsl (+ dist): tasto Dashboard, BTN_DASHBOARD/BTN_WEB, fallback http://127.0.0.1:8080.
- lsl/rockk_builder.lsl (+ dist): builder 1-clic 76 prim (da evolvere a menu 12..256).
- README.md e commercial/GUIDA_RAPIDA_CLIENTE.md aggiornati in 18df40e.

## PROSSIMO COMPITO CONCORDATO (1 versione regolabile 12..256 prim)
File gia ispezionati:
- server/lib/limits.js: PROFILES.full.maxMaxPoints = 64 -> alzare a 244 (demo resta 16).
- server/lib/compiler.js: MAX_POINTS_LIMIT = 64 -> alzare a 244 (lasciare singola riga S per i test!).
- web/js/app.js: riga 81 fallback maxPtsCap 64->244; riga 170 shapePoints(kind,64)->244 (o dynamic).
1. Aggiornare lsl/rockk_builder.lsl (+ dist) con menu llDialog: 12p (0 P, ~7 LI), 44p (32 P), 76p (64 P), 140p (128 P), 200p (188 P), 256p (244 P). Root PRIM_PHYSICS_SHAPE_CONVEX, figli PRIM_PHYSICS_SHAPE_NONE, 1 SCREEN + 10 FX + P1..Pn.
2. Alzare MAX_CONSTELLATION=244 in lsl/rockk_engine.lsl (morphN max 128 per RAM Mono) + aggiungere chunking S+ tra server/server.js (startRemoteStream) e rockk_engine.lsl per limite SL http_request 2048 byte.
3. Incollare rockk_engine.lsl (5cb63ae+) e rockk_builder.lsl in gener 1 in SL, verificare node --check, npm test (22/22), sync dist/, commit (NO suoni_*) e push.

## Suoni reali CC0
- launch=cd94e141-9ae5-3fb3-69e4-225446e9e600 | burst=1faad7fc-6222-a75d-5758-dd7124d2ea01
- crackle=b1b7220f-ad27-da17-0e98-dd0b45ef97d4 | finale=60534707-bfd6-3f11-4f86-b43d8aa52804

## Regole AI
1. PS 5.1: ; (no &&), no $home, no node -e doppie virgolette, comandi <3000 char.
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Allineare sempre dist/ROCKK STYLE/resources/.