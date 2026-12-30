# PROMPT PROGETTO - ROCKK STYLE (aggiornato 30/12/2026)

## Contesto
- ROCKK STYLE - Fireworks Art Creator: Node.js + Electron Windows + LSL Second Life.
- Percorso locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)

## Fix applicati il 30/12/2026
- web/js/app.js (+ dist): rimosso import duplicato di fmtClock alla riga 9 (sbloccata tutta la dashboard).
- lsl/rockk_engine.lsl (+ dist): riparato errore di sintassi in playFxSound e ripristinati COMET/RING/SPIRAL/WAVE/TRAILS/SPARKLES/AERIAL + fireFx da d0aed7d (mantenendo i 4 UUID reali).
- lsl/rockk_hud.lsl (+ dist): aggiunto tasto "Dashboard" nel menu dialog, supporto BTN_DASHBOARD/BTN_WEB e fallback http://127.0.0.1:8080 in openWeb().
- lsl/rockk_builder.lsl (+ dist): nuovo script costruttore automatico 1-clic per creare e collegare 75 prim (SCREEN + FX1..FX10 + P1..P64, phantom/trasparenti) usando un cubo PART nel Contenuto.
- README.md e commercial/GUIDA_RAPIDA_CLIENTE.md: aggiornati al flusso streaming 15M, rockk_builder.lsl e tasto Dashboard su HUD.

## Stato attuale e cosa fare subito con l utente
1. Connessione PC <-> SL (gener 1) verificata OK (GET=ROCKK|idle, EXEC=OK).
2. L utente vedeva "solo un po di particelle nulla di piu" perche gener 1 in SL aveva 1 solo prim (senza FX1..FX10, P1..P64 e SCREEN).
3. Far eseguire rockk_builder.lsl dentro gener 1 in SL (con cubo PART nel Contenuto), rimuovere PART, aggiornare gener 1 nella HUD, ricollegare ROCKK1|... in INIZIA e testare Demo rapida / Spettacolo 15M.
4. Verificare in SL: se immagini su SCREEN sono visibili dal basso (check rotazione 90 deg / facce in showImage) e se aggiungere tasto diretto "Mostra ora in SL" su IMMAGINE/DISEGNA o upgrade rockk_engine v10 su disco.

## Suoni reali CC0 (lsl/suoni_pronti_SL/)
- sound_launch=cd94e141-9ae5-3fb3-69e4-225446e9e600
- sound_burst=1faad7fc-6222-a75d-5758-dd7124d2ea01
- sound_crackle=b1b7220f-ad27-da17-0e98-dd0b45ef97d4
- sound_finale=60534707-bfd6-3f11-4f86-b43d8aa52804

## Regole per la prossima AI
1. In PowerShell 5.1 usare ; (non &&), evitare $home, evitare node -e con doppie virgolette, tenere i comandi sotto 3000 caratteri.
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Mantenere sempre allineati server/, web/, lsl/ con dist/ROCKK STYLE/resources/.
4. Verificare sempre git status, node --check e npm test.