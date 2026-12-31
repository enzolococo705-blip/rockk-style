# PROMPT PROGETTO - FIRE IN THE SKY (31/12/2026 17:19)
## Stato attuale (LIVE, BILINGUE IT/EN, NUOVA HUD 3D BLENDER 4.5)
- Prodotto: FIRE IN THE SKY by RB ROCKK STYLE (solo HUD su SL Marketplace: DEMO gratis + PREMIUM). Nessun .exe clienti.
- Path locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
- URL Live Render ($0/mese): https://fire-in-the-sky.onrender.com (ROCKK_CLOUD=1, ROCKK_SIGN_SECRET privato su Render).
## Completato e verificato in questa sessione
- Backend Render + segreto verificati live: senza firma -> demo=true; con ROCKK_SIGN_SECRET -> demo=false, maxMaxPoints=244.
- lsl/rockk_engine.lsl v5.8 pulito (rimossi duplicati sndLaunch/sndCrackle/pickSound, 4 UUID Mixkit + -774422 + stampa v5.8).
- 4 UUID Mixkit attuali: burst 431a8260-e280-2055-6c7b-a6f58d7d034b, launch 562e9953-25eb-9e8f-607e-da1774103abf, crackle 497544bc-e876-3833-e61f-65a1b931e0a6, finale cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa.
- Bug critico vecchio rockk_hud.lsl risolto: guardia SIGN_SECRET != ("CAMBIA_QUESTO" + "_SEGRETO").
- Nuova HUD 3D Mesh da zero su Blender 4.5 in hud_fire/ (vecchia cartella hud/ non toccata):
  - build_fire_hud.py, fire_in_the_sky_hud.blend, fire_in_the_sky_hud.dae (Collada SL), .glb, preview_blender.png
  - make_textures.ps1: Dark Carbon + Neon + logo RB ROCKK STYLE (bordo bianco tagliato) + 5 PNG: fire_hud_ui_it, fire_hud_ui_en, fire_hud_ui_it_menu, fire_hud_ui_en_menu, fire_hud_icon.
  - Fix tendina vuota applicato in make_textures.ps1: rimossa sintassi (if($itA){...}) non valida in PS 5.1 dentro chiamate funzione; ora le 2 texture _menu mostrano "IT · Italiano" / "EN · English".
  - Facce SL confermate in-world: Face 0=FITS_Carbon, Face 1=FITS_Cyan, Face 2=FITS_Gold, Face 3=FITS_Screen (SCREEN_FACE=3).
  - Aspetto in SL confermato da screenshot (carbonio, LED ciano, logo pulito, UI nitida).
- lsl/rockk_hud.lsl (PREMIUM) e lsl/rockk_hud_demo.lsl (DEMO) v7.2: clic UV diretti (zero llDialog), tendina IT/EN, Resize (-/+, 55%-200%), Icona, PRIM_BUMP_SHINY corretto, applyFrameLook(), llPlaySound, llSetClickAction(CLICK_ACTION_TOUCH), normUv() (fix glTF uv.y<0) + fallback llDetectedTouchST() + dbgClicks=5.
## Da fare con la prossima AI
1. In SL: ricaricare solo le 2 texture fixate fire_hud_ui_it_menu e fire_hud_ui_en_menu (sostituire le vuote nel Contenuto delle HUD PREMIUM e DEMO) e aggiungere fire_hud_icon (mancava: al suo posto c'era fire_hud_ui).
2. Verificare in SL tutti i clic su v7.2 (HUD INDOSSATA, non a terra! con gener 1 nel Contenuto); poi azzerare dbgClicks=0 e togliere eventuali script di test temporanei.
3. Audio realistico e sync (richiesto da Enzo): scegliere tra:
   - Opzione A (0 L$ subito): sync in 3 fasi in rockk_engine.lsl (lancio -> +0.45s scoppio -> +0.9s crepitio) + anti-taglio audio su HUD con i 4 UUID Mixkit attuali.
   - Opzione B (max realismo): scaricare 6-8 WAV/MP3 CC0/commerciali (BigSoundBank / Mixkit) in lsl/suoni_da_convertire/, convertire con lsl/converti_suoni_sl.ps1 (WAV PCM 16-bit 44.1kHz Mono <30s), caricare in SL e sincronizzare in 3 fasi.
4. Chiarire/gestire gen 1 vs gen 1.1 (attualmente rockk_hud.lsl rezza solo INVENTORY_OBJECT, 0).
5. Fix cosmetico web/js/app.js riga 364: id sul badge "da collegare" in PANELS.home per aggiornarlo live.
6. Ritocco opzionale Blender: sporgere di 1mm i bordini oro GLeft/GRight in hud_fire/build_fire_hud.py.
7. Pulizia pre-vendita: permessi Copy/No-Mod/No-Transfer, test su alt, rotazione opzionale ROCKK_SIGN_SECRET, testi/foto Marketplace IT/EN.
## Regole AI
- PS 5.1: ; (no &&), no $home (usa [Environment]::GetFolderPath('Desktop')), no node -e doppie virgolette, comandi <3000 char, UTF-8 BOM per .ps1 con simboli.
- NON committare lsl/suoni_da_convertire/, lsl/suoni_pronti_SL/ o segreti privati.