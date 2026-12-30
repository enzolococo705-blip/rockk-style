# PROMPT PROGETTO - ROCKK STYLE (30/12/2026 19:07)

## Contesto
- Path: C:\Users\enzo\.config\freebuff-desktop\local-projects\a930e975-71c4-4741-a796-3c8b6c6dac7f\rockk-style
- GitHub: https://github.com/enzolococo705-blip/rockk-style.git (branch main)

## Architettura LSL aggiornata (2 script Mono in gener 1 = 128 KB)
- gener 1 in SL ha 76 prim (1 root + 1 SCREEN + 10 FX1..FX10 + 64 P1..P64).
- Split in 2 script Mono dentro gener 1 per eliminare Stack-Heap Collision:
  1. lsl/rockk_engine.lsl v5.7: FX1..FX10 mega espansione sky-fill (110-240 part, 18-38 m/s, vita 7-12s, scala fino 4.0m, GLOW 0.35->0.02, BF_ONE), SCREEN verticale doppia faccia (<width,0.02,width>, facce 1 e 3), audio diretto sndBurst Mixkit + canale -774422 verso HUD + dbgCount=5 ("SFX: ...").
  2. lsl/rockk_shapes.lsl v5.0: costellazioni P1..P244 (chunking S+) + Morph M senza liste vettoriali globali. Testato in SL: P=64 | free=38188/65536.
- lsl/rockk_hud.lsl v6.1: tasto Dashboard (127.0.0.1:8080), listener audio -774422 (SFX| singolo llTriggerSound 1.0), 4 UUID Mixkit preload.
- lsl/rockk_builder.lsl: menu regolabile 12..256 prim (12p, 44p, 76p, 140p, 200p, 256p MAX).
- lsl/wav_to_sl.mjs: aggiornato con normalizzazione RMS (0.32) e limiter morbido tanh.
- server/server.js, server/lib/limits.js, server/lib/compiler.js, web/js/app.js: maxPoints=244 (demo=16), splitLongShape S+, NAV.slice(0,12).

## Nuovi 4 suoni Mixkit (caricati in SL)
- sound_burst (2994)=431a8260-e280-2055-6c7b-a6f58d7d034b (confermato udibile al Ripristina)
- sound_launch (2993)=562e9953-25eb-9e8f-607e-da1774103abf
- sound_crackle (1689)=497544bc-e876-3833-e61f-65a1b931e0a6
- sound_finale (524)=cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa
- Nota: vecchi file BigSoundBank (0919/1999/1137) erano quasi muti (0.9%-19.5% densita).

## Prossimi passi da verificare con l utente
1. Verificare in chat SL quando partono i fuochi con rockk_engine v5.7 se compaiono le righe "SFX: <kind>" e il suono ad ogni fuoco (poi riabilitare eventualmente launch/crackle distinti).
2. Verificare Link PC / SAY quando gener 1 sta dentro la HUD (ispezionare righe 140..235 di lsl/rockk_receiver.lsl e assicurarsi ci sia 1 sola copia di gener 1 dentro la HUD; fare Togli Cielo poi Link PC e ricollegare il nuovo ROCKK1|...).
3. Opzionale: testare taglie 140p/200p/256p MAX (ora fattibili grazie ai 2 script Mono).

## Regole AI
1. PS 5.1: ; (no &&), no $home, no node -e doppie virgolette, comandi <3000 char.
2. NON committare lsl/suoni_da_convertire/ ne lsl/suoni_pronti_SL/.
3. Allineare sempre dist/ROCKK STYLE/resources/.