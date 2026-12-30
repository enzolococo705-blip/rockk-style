# PROMPT PROGETTO - ROCKK STYLE (aggiornato 30/12/2026)

## Contesto
- ROCKK STYLE - Fireworks Art Creator: Node.js + Electron Windows + LSL Second Life.
- Percorso locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main, commit precedente 5406808 con 22/22 test pass)

## Oggetti in Second Life osservati
- Ricevitore: gener 1 (Contenuti visti in screenshot: PART, rockk_builder, rockk_config, rockk_engine.lsl, rockk_receiver; capacita land 22465).
- HUD in inventario: ROCKK Fire HUD v11 (cartella FUOCHI DI ARTIFICIO 2026).

## Cosa e stato sistemato e verificato il 30/12/2026
- web/js/app.js (+ dist): rimosso import duplicato di fmtClock alla riga 9 (dashboard sbloccata).
- lsl/rockk_engine.lsl (+ dist): riparato playFxSound e ripristinati COMET/RING/SPIRAL/WAVE/TRAILS/SPARKLES/AERIAL + fireFx da d0aed7d (mantenendo i 4 UUID reali).
- lsl/rockk_hud.lsl (+ dist): aggiunto tasto "Dashboard" nel menu dialog, BTN_DASHBOARD/BTN_WEB e fallback http://127.0.0.1:8080 in openWeb().
- lsl/rockk_builder.lsl (+ dist): costruttore automatico 1-clic per creare e collegare 75 prim (SCREEN + FX1..FX10 + P1..P64, phantom/trasparenti) dal cubo PART.
- README.md e commercial/GUIDA_RAPIDA_CLIENTE.md: riscritti e allineati al flusso attuale.
- Test live SL: con gener 1 piazzato a terra l utente conferma che ORA VEDE i fuochi (prima la dashboard puntava a un altro gener 1 fuori vista).
- Dashboard da HUD: "Connessione negata da 127.0.0.1" capita solo quando ROCKK STYLE.exe e chiuso sul PC; con porta 8080 attiva funziona.
- Avviso "nessuno spettacolo ricevuto" in chat SL: esce solo premendo PLAY sulla HUD (comando legacy playShow), NON da "TRASMETTI IN SL" nella dashboard PC (streaming EXEC).

## Prossimi passi per la prossima AI
1. Verificare che gener 1 a terra abbia completato i 76 prim con rockk_builder.lsl (eliminare PART dopo la fine) e sostituire il vecchio gener 1 dentro ROCKK Fire HUD v11.
2. Ricollegare la stringa ROCKK1|... aggiornata in INIZIA -> Collega e testare Demo rapida -> TRASMETTI IN SL (fuochi FX1..FX10 + figure P1..P64 + immagini SCREEN).
3. Valutare con l utente eventuali miglioramenti: orientamento verticale/doppia faccia di SCREEN in showImage(), upgrade rockk_engine.lsl a v10 (fuochi giganti BF_ONE) e tasto "Mostra ora in SL" su IMMAGINE/DISEGNA.

## Suoni reali CC0 (lsl/suoni_pronti_SL/)
- sound_launch=cd94e141-9ae5-3fb3-69e4-225446e9e600
- sound_burst=1faad7fc-6222-a75d-5758-dd7124d2ea01
- sound_crackle=b1b7220f-ad27-da17-0e98-dd0b45ef97d4
- sound_finale=60534707-bfd6-3f11-4f86-b43d8aa52804

## Regole per la prossima AI
1. In PowerShell 5.1 usare ; (non &&), evitare $home, evitare node -e con doppie virgolette, comandi sotto 3000 caratteri.
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Tenere allineati server/, web/, lsl/, commercial/ con dist/ROCKK STYLE/resources/.
4. Verificare sempre git status, node --check e npm test.