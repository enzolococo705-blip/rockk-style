# PROMPT PROGETTO - FIRE IN THE SKY (30/12/2026 22:49)
## Contesto
- Prodotto commerciale: FIRE IN THE SKY (DEMO e PREMIUM) - ex ROCKK STYLE
- Path: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main; ultimo commit prima di questo: c389c45)
## Architettura Desktop & Build (Windows x64, Electron v33.4.11)
- desktop/main.js legge edition.json (resources\app\edition.json e resources\edition.json), imposta app.setName(EDITION.title), blocca il titolo finestra e imposta process.env.ROCKK_DEMO prima di require(serverFile).
- Nota build: electron-packager non creava dist\_pkg_* su questa macchina; le build vengono assemblate clonando il runtime Electron v33.4.11 funzionante da dist\ROCKK STYLE (rinominando l'exe e sostituendo server/, web/, main.js, edition.json, lsl/ pulita senza suoni_*, GUIDA.md).
- Output sul Desktop ([Environment]::GetFolderPath('Desktop')):
  - FIRE IN THE SKY DEMO + FIRE-IN-THE-SKY-DEMO-win64.zip (109.9 MB, exe 180 MB)
  - FIRE IN THE SKY PREMIUM + FIRE-IN-THE-SKY-PREMIUM-win64.zip (109.9 MB, exe 180 MB)
- Ogni app gira in locale sul PC del cliente (127.0.0.1:8080, nessun server esterno) con dati in %APPDATA%\FIRE IN THE SKY DEMO\data o PREMIUM\data. Non aprire DEMO e PREMIUM insieme (stessa porta 8080).
## Limiti backend (server/lib/limits.js + server/server.js)
- DEMO: maxProjects=1, maxLayers=6, maxCues=10, maxMaxPoints=16, maxDuration=60s, schedule=false, textureWatermark=true. Enforced in /api/show (demoLimit: layers/cues/schedule/duration) e esposto in /api/health.
- PREMIUM: maxProjects=200, maxLayers=200, maxCues=5000, maxMaxPoints=244, maxDuration=3600s, schedule=true, textureWatermark=false.
- web/js/app.js #demoBanner mostra tutti i limiti inclusa durata 60s.
- Tab Disegna (app.js:836-838, 946-972): richiede 3 passi: disegna -> Converti in livello -> Aggiungi alla timeline -> TRASMETTI IN SL.
## Architettura LSL (2 script Mono in gener 1 = 128 KB)
- gener 1 in SL ha 76 prim (1 root + 1 SCREEN + 10 FX1..FX10 + 64 P1..P64, i P* sono PRIM_TYPE_BOX!).
- lsl/rockk_engine.lsl v5.7: FX1..FX10 mega espansione, SCREEN verticale doppia faccia (facce 1 e 3), audio diretto Mixkit + -774422 verso HUD, dbgCount=5.
- lsl/rockk_shapes.lsl v5.1: costellazioni P1..P244 (S+) + Morph M, fix ALL_SIDES (prima era faccia 0, invisibile dal basso!), llStringTrim, size 0.40, glow 0.20, dbgShape=5.
- lsl/rockk_receiver.lsl v5.1: HTTP-in, timeline, EXEC, fix rxSPlus in addCueLine per SHOW >140 punti.
- lsl/rockk_hud.lsl v6.1: tasto Dashboard, listener audio -774422, 4 UUID Mixkit preload.
- lsl/rockk_builder.lsl: menu 12..256 prim.
- lsl/wav_to_sl.mjs: normalizzazione RMS (0.32) + limiter tanh.
## 4 UUID Mixkit (lsl/rockk_config.txt -> notecard rockk_config in gener 1)
- sound_burst=431a8260-e280-2055-6c7b-a6f58d7d034b
- sound_launch=562e9953-25eb-9e8f-607e-da1774103abf
- sound_crackle=497544bc-e876-3833-e61f-65a1b931e0a6
- sound_finale=cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa
## Da fare con la prossima AI (prodotto commerciale)
1. Rendere la DEMO non sbloccabile da utente esperto (ora edition.json e in chiaro in resources\app\edition.json: valutare hardcode DEMO o backend separato/asar).
2. Completare rebranding residuo ROCKK STYLE -> FIRE IN THE SKY in server/server.js (/api/health name), UI e llOwnerSay LSL (lasciare intatto prefisso protocollo ROCKK1| per compatibilita).
3. Semplificare UX tab Disegna (es. bottone unico "Manda subito in SL" o avviso chiaro prima di Converti).
4. In Second Life: aggiornare rockk_receiver v5.1 (e verificare rockk_shapes v5.1 / rockk_engine v5.7 / rockk_hud v6.1 tutti in Mono) dentro gener 1 e HUD da vendere; impostare permessi script Copy/No-Mod/No-Trans (rockk_config modificabile) e testare su un alt che i 4 UUID Mixkit si sentano e tutto funzioni senza il PC dello sviluppatore.
5. Opzionale: preparare testo Marketplace / guida cliente commerciale aggiornata a FIRE IN THE SKY DEMO e PREMIUM.
## Regole AI
1. PS 5.1: ; (no &&), no $home (usa [Environment]::GetFolderPath('Desktop')), no node -e doppie virgolette, comandi <3000 char.
2. NON committare ne includere nelle build lsl/suoni_da_convertire/ o lsl/suoni_pronti_SL/.
3. Riallineare sempre dist\ e Desktop\ (DEMO e PREMIUM + .zip) dopo modifiche a server/, web/ o lsl/.