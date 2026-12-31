# PROMPT PROGETTO - FIRE IN THE SKY (31/12/2026 16:45)
## Stato attuale (LIVE, BILINGUE IT/EN, NUOVA HUD 3D BLENDER 4.5)
- Prodotto commerciale: FIRE IN THE SKY by RB ROCKK STYLE (solo HUD in vendita su SL Marketplace: DEMO gratis + PREMIUM). Nessun .exe per clienti.
- Path locale: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)
- URL Live Render (Free $0/mese): https://fire-in-the-sky.onrender.com
- Render Env: ROCKK_CLOUD=1, ROCKK_SIGN_SECRET (impostato privatamente su Render, NON su GitHub).
## Verificato e completato in questa sessione
- Backend Render + segreto verificati live: senza firma -> demo=true; con ROCKK_SIGN_SECRET -> demo=false, maxMaxPoints=244.
- lsl/rockk_engine.lsl v5.8 RIPULITO: rimossi duplicati di sndLaunch, sndCrackle, pickSound (ora compila pulito, 4 UUID Mixkit + canale -774422 + stampa v5.8 engine).
- Tutti e 4 gli UUID Mixkit verificati: burst 431a8260-e280-2055-6c7b-a6f58d7d034b, launch 562e9953-25eb-9e8f-607e-da1774103abf, crackle 497544bc-e876-3833-e61f-65a1b931e0a6, finale cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa.
- Bug critico vecchio rockk_hud.lsl trovato e risolto: .Replace() aveva sostituito anche la guardia SIGN_SECRET != "CAMBIA_QUESTO_SEGRETO" -> risolta con ("CAMBIA_QUESTO" + "_SEGRETO").
- Nuova HUD 3D Mesh creata da ZERO in hud_fire/ con Blender 4.5 (senza toccare la vecchia cartella hud/):
  - hud_fire/build_fire_hud.py, fire_in_the_sky_hud.blend, fire_in_the_sky_hud.dae (Collada SL), fire_in_the_sky_hud.glb, preview_blender.png
  - hud_fire/make_textures.ps1: texture Dark Carbon + Neon + logo RB ROCKK STYLE (bordo bianco tagliato) + menu a tendina IT/EN: fire_hud_ui_it.png, fire_hud_ui_en.png, fire_hud_ui_it_menu.png, fire_hud_ui_en_menu.png, fire_hud_icon.png.
  - Facce confermate in SL (ordine alfabetico import .dae): Face 0 = FITS_Carbon, Face 1 = FITS_Cyan, Face 2 = FITS_Gold, Face 3 = FITS_Screen (SCREEN_FACE = 3).
  - Aspetto in SL confermato da screenshot: grafica nitida, cornice nero carbonio, LED ciano accesi, logo pulito!
- lsl/rockk_hud.lsl (PREMIUM) e lsl/rockk_hud_demo.lsl (DEMO) v7.2:
  - Clic diretti via UV (zero llDialog!), tendina lingua IT/EN, Resize (-/+, 55%-200%), Icona, PRIM_BUMP_SHINY corretto, applyFrameLook(), llPlaySound, llSetClickAction(CLICK_ACTION_TOUCH), normUv() (fix bug glTF uv.y<0) + fallback llDetectedTouchST() + dbgClicks=5.
## Da fare con la prossima AI
1. Verificare in SL tutti i clic su v7.2 (HUD **indossata**, NON rezzata a terra! con `gener 1` dentro il Contenuto); poi azzerare `dbgClicks = 0` per la release e rimuovere eventuali script di test temporanei.
2. Caricare `fire_hud_icon` dentro il Contenuto della HUD (mancava: al suo posto era presente `fire_hud_ui`).
3. Chiarire/gestire `gen 1` vs `gen 1.1` (attualmente rockk_hud.lsl rezza solo INVENTORY_OBJECT, 0).
4. Fix cosmetico web/js/app.js (riga 364): aggiungere un `id` al badge "da collegare" in PANELS.home per aggiornarlo live quando st.online=true.
5. Ritocco opzionale Blender: sporgere di 1mm i bordini oro sinistro/destro (GLeft/GRight) in hud_fire/build_fire_hud.py.
6. Pulizia pre-vendita: permessi Copy / No-Modify / No-Transfer, test su un alt, rotazione opzionale ROCKK_SIGN_SECRET, testi/foto Marketplace IT/EN.
## Regole AI
- PS 5.1: ; (no &&), no $home (usa [Environment]::GetFolderPath('Desktop')), no node -e doppie virgolette, comandi <3000 char, UTF-8 BOM per file .ps1 con simboli.
- NON committare su GitHub lsl/suoni_da_convertire/, lsl/suoni_pronti_SL/ o segreti privati.