# PROMPT PROGETTO - FIRE IN THE SKY (31/12/2026 14:15)
## Stato attuale (LIVE, VERIFICATO IN SL, BILINGUE IT/EN)
- Prodotto commerciale: FIRE IN THE SKY (solo HUD in vendita su SL Marketplace: DEMO gratis + PREMIUM). Nessun .exe per i clienti.
- Path locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
- URL Live Render (Free $0/mese): https://fire-in-the-sky.onrender.com
- Render Env: ROCKK_CLOUD=1, ROCKK_SIGN_SECRET (impostato privatamente su Render, NON su GitHub).
## Cosa e GIA VERIFICATO E FUNZIONANTE
- Backend multi-utente (server/server.js) + Cloud localStorage projects (web/js/app.js) + i18n IT/EN (web/js/i18n.js, showbuilder.js, index.html). Test npm test: 22/22 passati.
- Test live su Render confermati:
  - Senza segreto valido -> demo=True, maxPts=16
  - Con segreto corretto (ROCKK_SIGN_SECRET) -> demo=False, maxPts=244, linked=True (sia /api/health sia POST /api/remote)
- Test in Second Life confermati:
  - HUD DEMO apre Render in DEMO e genera SHAPE: 16/64.
  - HUD PREMIUM (v6.4) apre Render in PREMIUM e genera SHAPE: 32/64 (in MY PROJECTS si puo alzare fino a 64 su gener 1 o 244 su 256p) e SFX: BURST.
  - Tutti e 4 gli UUID Mixkit verificati nell'inventario SL di Enzo (identici carattere per carattere):
    - burst:   431a8260-e280-2055-6c7b-a6f58d7d034b
    - launch:  562e9953-25eb-9e8f-607e-da1774103abf
    - crackle: 497544bc-e876-3833-e61f-65a1b931e0a6
    - finale:  cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa
  - Cubo di test sulla land: audio funziona (1 botto sentito).
## Ultimo fix appena preparato (DA INCOLLARE IN SL E TESTARE)
- lsl/rockk_engine.lsl v5.8: usa tutti e 4 gli UUID Mixkit (pickSound per COMET/FOUNTAIN/SPIRAL/WAVE, STARRAIN/SPARKLES/TRAILS, FINALE, BURST) + llTriggerSound in-world + canale -774422 verso HUD.
- lsl/rockk_hud.lsl & lsl/rockk_hud_demo.lsl: cambiato llTriggerSound(su, ...) in llPlaySound(su, ...) sul listener audio -774422 / skyChan cosi il proprietario sente sempre forte a 100% anche con camera lontana verso il cielo.
## Da fare con la prossima AI
1. In SL: incollare 00_gener1_rockk_engine.lsl (v5.8, Mono) in gener 1 e aggiornare llTriggerSound(su -> llPlaySound(su nella HUD PREMIUM (e DEMO); testare Finale HUD per confermare tutti i 4 suoni.
2. Nota HUD contenuti: Enzo ha dentro la HUD sia "gener 1" sia "gener 1 1" (diceva che gener 1 1 era per dividere i prim in 2). Attualmente rockk_hud.lsl rezza solo llGetInventoryName(INVENTORY_OBJECT, 0) ("gener 1"): chiarire con Enzo se vuole mantenere solo 1 oggetto o gestire entrambi.
3. Pulizia pre-vendita:
   - Rimuovere llOwnerSay("DBG: " + url); dalla HUD PREMIUM v6.4 in SL.
   - Fix cosmetico web/js/app.js: in PANELS.home il badge "da collegare" vicino a "1. Collega Second Life" resta tale finche non si ricarica il pannello, anche quando in alto a destra dice "ricevitore online".
   - Impostare permessi script in SL: Copy / No-Modify / No-Transfer (HUD e gener 1); rimuovere eventuali vecchie notecard rockk_config con web= dalle HUD.
   - (Opzionale) Ruotare ROCKK_SIGN_SECRET prima del lancio pubblico.
4. Test finale su un alt e preparazione foto/testi Marketplace IT/EN (HUD DEMO gratis + HUD PREMIUM).
## Regole AI
- PS 5.1: ; (no &&), no $home (usa [Environment]::GetFolderPath('Desktop')), no node -e doppie virgolette, comandi <3000 char.
- NON committare su GitHub lsl/suoni_da_convertire/, lsl/suoni_pronti_SL/ o segreti privati.