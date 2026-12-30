# PROMPT PROGETTO - FIRE IN THE SKY (30/12/2026)
## Contesto
- Prodotto: FIRE IN THE SKY (DEMO e PREMIUM) - ex ROCKK STYLE
- Path: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
## Build Desktop (Electron v33.4.11 + edition.json)
- desktop/main.js legge edition.json (demo true/false, title) e imposta ROCKK_DEMO prima di avviare server/server.js.
- FIRE IN THE SKY DEMO: Desktop\FIRE IN THE SKY DEMO + FIRE-IN-THE-SKY-DEMO-win64.zip
- FIRE IN THE SKY PREMIUM: Desktop\FIRE IN THE SKY PREMIUM + FIRE-IN-THE-SKY-PREMIUM-win64.zip
- Limiti DEMO backend (server/lib/limits.js): maxProjects=1, maxLayers=6, maxCues=10, maxMaxPoints=16, maxDuration=60s, schedule=false, textureWatermark=true.
- Profilo PREMIUM backend: maxProjects=200, maxLayers=200, maxCues=5000, maxMaxPoints=244, maxDuration=3600s, schedule=true, textureWatermark=false.
## Architettura LSL (2 script Mono in gener 1 = 128 KB)
- gener 1 in SL ha 76 prim (1 root + 1 SCREEN + 10 FX1..FX10 + 64 P1..P64).
  1. lsl/rockk_engine.lsl v5.7: FX1..FX10 mega espansione, SCREEN verticale doppia faccia (facce 1 e 3), audio diretto Mixkit + canale -774422 verso HUD.
  2. lsl/rockk_shapes.lsl v5.1: costellazioni P1..P244 (chunking S+) + Morph M, ALL_SIDES (fix cubi invisibili dal basso), llStringTrim, size 0.40, glow 0.20, dbgShape=5.
- lsl/rockk_receiver.lsl v5.1: HTTP-in + timeline + EXEC + fix rxSPlus in addCueLine per SHOW >140 punti.
- lsl/rockk_hud.lsl v6.1: tasto Dashboard (127.0.0.1:8080), listener audio -774422, 4 UUID Mixkit preload.
- lsl/rockk_builder.lsl: menu regolabile 12..256 prim.
- lsl/wav_to_sl.mjs: normalizzazione RMS (0.32) + limiter morbido tanh.
## Nuovi 4 suoni Mixkit (caricati in SL)
- sound_burst=431a8260-e280-2055-6c7b-a6f58d7d034b
- sound_launch=562e9953-25eb-9e8f-607e-da1774103abf
- sound_crackle=497544bc-e876-3833-e61f-65a1b931e0a6
- sound_finale=cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa
## Regole AI
1. PS 5.1: ; (no &&), no $home (usa [Environment]::GetFolderPath('Desktop')), no node -e doppie virgolette, comandi <3000 char.
2. NON committare ne includere nelle build lsl/suoni_da_convertire/ o lsl/suoni_pronti_SL/.
3. Tenere allineate le cartelle Desktop\FIRE IN THE SKY DEMO e PREMIUM (e i relativi .zip).