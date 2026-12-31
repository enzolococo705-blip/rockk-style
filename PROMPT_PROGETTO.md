# PROMPT PROGETTO - FIRE IN THE SKY (31/12/2026 09:30)
## Stato attuale (LIVE su Render a 0 EUR/mese + Bilingue IT/EN)
- Prodotto: FIRE IN THE SKY (DEMO e PREMIUM) - solo HUD in vendita su SL Marketplace (nessun .exe per i clienti)
- Path locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main, commit precedente 4ecf42d)
- URL Live Render (Free $0/mese): https://fire-in-the-sky.onrender.com
## Architettura Cloud Multi-Utente & Sicurezza
- render.yaml + server/server.js: supporto multi-sessione (X-Session / ?s=), HOST 0.0.0.0 in Cloud (ROCKK_CLOUD=1), firma crittografica SHA-256 (ROCKK_SIGN_SECRET) che blocca la DEMO lato server se manca firma valida della HUD Premium.
- web/js/app.js + web/js/i18n.js + web/js/showbuilder.js + web/index.html: Dashboard bilingue IT/EN con selettore in alto a destra, lettura ?lang= dalla HUD, progetti salvati nel browser (localStorage) in modalita Cloud, auto-link e auto-riallaccio 1-clic da ?u=...&e=...&g=...
- lsl/rockk_hud.lsl (v6.3 PREMIUM) e lsl/rockk_hud_demo.lsl (v6.3 DEMO): rilevamento automatico lingua SL (llGetAgentLanguage, inglese per tutti tranne "it") + menu IT/EN, apertura Dashboard 1-clic (rezza gener 1, aspetta URL, apre browser gia collegato con firma llSHA256String).
- lsl/rockk_receiver.lsl (v5.2): bilingue IT/EN, riceve LANG|it/en e comando URL da HUD.
- lsl/rockk_engine.lsl v5.7 e lsl/rockk_shapes.lsl v5.1 invariati in gener 1.
## Da fare con la prossima AI / in Second Life
1. Su Render -> Environment: verificare che ROCKK_SIGN_SECRET coincida esattamente con il segreto usato nella HUD Premium, e fare Save/redeploy se modificato.
2. In Second Life -> gener 1: mettere rockk_receiver.lsl (v5.2, Mono), rockk_engine.lsl (v5.7, Mono), rockk_shapes.lsl (v5.1, Mono) e notecard rockk_config con i 4 UUID Mixkit.
3. In Second Life -> HUD PREMIUM e HUD DEMO: inserire rispettivamente i file da Desktop\HUD_SL_PRONTI (Mono + No-Modify), rimuovere eventuale vecchia notecard rockk_config con web=, e inserire gener 1 nell'inventario della HUD.
4. Testare su alt che Dashboard si apra in 1 clic gia collegata, in IT/EN, e che la DEMO abbia limiti attivi mentre la PREMIUM sia sbloccata.
5. Preparare testi/foto Marketplace e mettere in vendita HUD DEMO (gratis) e HUD PREMIUM.
## Regole AI
- PS 5.1: ; (no &&), no $home, no node -e doppie virgolette, comandi <3000 char.
- NON committare lsl/suoni_da_convertire/, lsl/suoni_pronti_SL/ o segreti privati su GitHub.