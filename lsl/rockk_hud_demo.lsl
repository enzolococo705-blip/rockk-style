// =====================================================================
//  FIRE IN THE SKY v7.4 DEMO - rockk_hud.lsl (Blender Mesh + UV)
// =====================================================================
string DEFAULT_WEB_URL = "https://fire-in-the-sky.onrender.com";
string EDITION = "d";
string SIGN_SECRET = "";
integer SCREEN_FACE = 3;
integer dbgClicks = 0;
integer DEMO_MAX_SHOTS = 8;
integer demoShotsLeft = 8;
float demoExpireAt = 0.0;
integer langIt = -1;
integer langMenuOpen = 0;
float hudScale = 1.0;
integer hudIcon = 0;
vector baseSize = <0.022, 0.584, 0.304>;
integer skyChan = 0;
integer skyListen = 0;
key skyObj = NULL_KEY;
integer skyReady = 0;
string skyUrl = "";
string queuedCmd = "";
float rezTimeout = 0.0;
integer pendingWeb = 0;
string pendingSec = "home";
integer isIt() { if (langIt == 0 || langIt == 1) return langIt; return (llGetAgentLanguage(llGetOwner()) == "it"); }
string tr(string it, string en) { if (isIt()) return it; return en; }
integer inBox(vector uv, float u1, float u2, float v1, float v2) { return (uv.x >= u1 && uv.x <= u2 && uv.y >= v1 && uv.y <= v2); }
vector clampSz(vector s) {
    if (s.x < 0.01) s.x = 0.01; if (s.x > 2.0) s.x = 2.0;
    if (s.y < 0.01) s.y = 0.01; if (s.y > 2.0) s.y = 2.0;
    if (s.z < 0.01) s.z = 0.01; if (s.z > 2.0) s.z = 2.0;
    return s;
}
applyScreenTex() {
    string tx = "";
    if (hudIcon && llGetInventoryType("fire_hud_icon") == INVENTORY_TEXTURE) tx = "fire_hud_icon";
    else if (!hudIcon && langMenuOpen) {
        if (isIt() && llGetInventoryType("fire_hud_ui_it_menu") == INVENTORY_TEXTURE) tx = "fire_hud_ui_it_menu";
        else if (!isIt() && llGetInventoryType("fire_hud_ui_en_menu") == INVENTORY_TEXTURE) tx = "fire_hud_ui_en_menu";
    }
    if (tx == "" && !hudIcon) {
        if (isIt() && llGetInventoryType("fire_hud_ui_it") == INVENTORY_TEXTURE) tx = "fire_hud_ui_it";
        else if (!isIt() && llGetInventoryType("fire_hud_ui_en") == INVENTORY_TEXTURE) tx = "fire_hud_ui_en";
    }
    if (tx != "") llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, SCREEN_FACE, tx, <1.0, 1.0, 0.0>, ZERO_VECTOR, 0.0, PRIM_COLOR, SCREEN_FACE, <1.0, 1.0, 1.0>, 1.0, PRIM_FULLBRIGHT, SCREEN_FACE, TRUE, PRIM_GLOW, SCREEN_FACE, 0.02]);
}
vector normUv(vector u) { if (u.x < 0.0 || u.x > 1.0) u.x = u.x - (float)llFloor(u.x); if (u.y < 0.0 || u.y > 1.0) u.y = u.y - (float)llFloor(u.y); return u; }
applyFrameLook() {
    if (llGetNumberOfSides() >= 4) {
        llSetLinkPrimitiveParamsFast(LINK_THIS, [
            PRIM_TEXTURE, 0, TEXTURE_BLANK, <1.0, 1.0, 0.0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 0, <0.045, 0.052, 0.082>, 1.0, PRIM_FULLBRIGHT, 0, FALSE, PRIM_BUMP_SHINY, 0, PRIM_SHINY_HIGH, PRIM_BUMP_NONE, PRIM_GLOW, 0, 0.0,
            PRIM_TEXTURE, 1, TEXTURE_BLANK, <1.0, 1.0, 0.0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 1, <0.15, 0.80, 1.0>, 1.0, PRIM_FULLBRIGHT, 1, TRUE, PRIM_GLOW, 1, 0.10,
            PRIM_TEXTURE, 2, TEXTURE_BLANK, <1.0, 1.0, 0.0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 2, <0.95, 0.68, 0.16>, 1.0, PRIM_FULLBRIGHT, 2, TRUE, PRIM_BUMP_SHINY, 2, PRIM_SHINY_HIGH, PRIM_BUMP_NONE, PRIM_GLOW, 2, 0.03
        ]);
    }
}
updateText() {
    if (hudIcon) { llSetText("FIRE IN THE SKY [DEMO]\n" + tr("[Tocca per aprire]", "[Touch to open]"), <1.0, 0.84, 0.36>, 1.0); return; }
    string st = tr("PRONTO", "READY");
    if (skyObj != NULL_KEY && llKey2Name(skyObj) != "") {
        if (skyReady) st = tr("CIELO PRONTO (+25m)", "SKY READY (+25m)");
        else st = tr("INVIO IN CIELO...", "SENDING TO SKY...");
    }
    llSetText("FIRE IN THE SKY [DEMO] (" + (string)demoShotsLeft + "/" + (string)DEMO_MAX_SHOTS + ") · " + st, <1.0, 0.84, 0.36>, 0.85);
}
captureBase() {
    string sv = llLinksetDataRead("fits_base"); float sc = (float)llLinksetDataRead("fits_scale"); integer ic = (integer)llLinksetDataRead("fits_icon"); string lg = llLinksetDataRead("fits_lang");
    if (lg == "0" || lg == "1") langIt = (integer)lg;
    if (sv != "" && (ic == 1 || (sc > 0.1 && llFabs(sc - 1.0) > 0.01))) { baseSize = (vector)sv; hudScale = sc; hudIcon = ic; return; }
    baseSize = llGetScale(); hudScale = 1.0; hudIcon = 0;
    llLinksetDataWrite("fits_base", (string)baseSize); llLinksetDataWrite("fits_scale", "1.0"); llLinksetDataWrite("fits_icon", "0");
}
applyHudGeom() {
    vector sz = clampSz(baseSize * hudScale); if (hudIcon) sz = clampSz(<baseSize.x, 0.088, 0.088>);
    llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_SIZE, sz]);
    llLinksetDataWrite("fits_scale", (string)hudScale); llLinksetDataWrite("fits_icon", (string)hudIcon);
    applyScreenTex(); updateText();
}
setHudScale(float s) { if (s < 0.55) s = 0.55; if (s > 2.0) s = 2.0; hudScale = s; hudIcon = 0; langMenuOpen = 0; applyHudGeom(); llOwnerSay(tr("Dimensione HUD: ", "HUD size: ") + (string)llRound(hudScale * 100.0) + "%"); }
setLang(integer it) { langIt = it; langMenuOpen = 0; llLinksetDataWrite("fits_lang", (string)langIt); if (skyObj != NULL_KEY && llKey2Name(skyObj) != "" && skyReady) llRegionSayTo(skyObj, skyChan, "LANG|" + tr("it", "en")); applyScreenTex(); updateText(); }
clearSky() { demoExpireAt = 0.0; if (skyObj != NULL_KEY && llKey2Name(skyObj) != "") llRegionSayTo(skyObj, skyChan, "DIE"); skyObj = NULL_KEY; skyReady = 0; skyUrl = ""; pendingWeb = 0; queuedCmd = ""; rezTimeout = 0.0; updateText(); }
demoOnlyMsg(string feat) { llOwnerSay(tr("FIRE IN THE SKY [DEMO]: " + feat + " solo nella versione PREMIUM!", "FIRE IN THE SKY [DEMO]: " + feat + " is PREMIUM only!")); }
integer useDemoShot() { if (demoShotsLeft <= 0) { llOwnerSay(tr("FIRE IN THE SKY [DEMO]: 8 lanci di prova terminati! Passa a PREMIUM o ri-indossa la HUD.", "FIRE IN THE SKY [DEMO]: 8 trial shots used! Upgrade to PREMIUM or re-attach HUD.")); return 0; } demoShotsLeft--; if (demoExpireAt <= 0.0) demoExpireAt = llGetTime() + 180.0; updateText(); return 1; }
launchOrSend(string cmd) {
    if (skyObj != NULL_KEY && llKey2Name(skyObj) != "" && skyReady) { llRegionSayTo(skyObj, skyChan, cmd); updateText(); return; }
    if (llGetInventoryNumber(INVENTORY_OBJECT) > 0) {
        if (skyObj == NULL_KEY || llKey2Name(skyObj) == "") {
            skyChan = -1000000 - (integer)llFrand(8000000.0); if (skyListen) llListenRemove(skyListen); skyListen = llListen(skyChan, "", NULL_KEY, "");
            skyObj = NULL_KEY; skyReady = 0; skyUrl = ""; queuedCmd = cmd; rezTimeout = llGetTime() + 10.0;
            string objName = llGetInventoryName(INVENTORY_OBJECT, 0);
            llRezAtRoot(objName, llGetPos() + <0.0, 0.0, 2.0>, ZERO_VECTOR, ZERO_ROTATION, skyChan);
            llOwnerSay(tr("FIRE IN THE SKY: mando " + objName + " in cielo...", "FIRE IN THE SKY: sending " + objName + " to the sky...")); updateText(); return;
        }
        queuedCmd = cmd; return;
    }
    llOwnerSay(tr("Metti gener 1 nel contenuto della HUD!", "Put gener 1 inside HUD inventory!"));
}
openWebNow(string section) {
    string url = DEFAULT_WEB_URL + "/?lang=" + tr("it", "en") + "&e=d";
    if (section != "" && section != "home") url += "&sec=" + section;
    if (skyUrl != "") {
        string sig = "";
        if (EDITION == "p" && SIGN_SECRET != "" && SIGN_SECRET != ("CAMBIA_QUESTO" + "_SEGRETO")) sig = llGetSubString(llSHA256String(skyUrl + "|p|" + SIGN_SECRET), 0, 11);
        url += "&u=" + llEscapeURL(skyUrl);
    }
    llLoadURL(llGetOwner(), "FIRE IN THE SKY [DEMO] Dashboard", url);
}
openWeb(string section) {
    if (skyObj != NULL_KEY && llKey2Name(skyObj) != "" && skyUrl != "") { openWebNow(section); return; }
    if (llGetInventoryNumber(INVENTORY_OBJECT) > 0) {
        pendingWeb = 1; pendingSec = section; rezTimeout = llGetTime() + 10.0;
        llOwnerSay(tr("FIRE IN THE SKY: preparo il ricevitore e apro la Dashboard...", "FIRE IN THE SKY: preparing receiver and opening Dashboard..."));
        if (skyObj != NULL_KEY && llKey2Name(skyObj) != "" && skyReady) llRegionSayTo(skyObj, skyChan, "URL"); else launchOrSend("PING"); return;
    }
    openWebNow(section);
}
default {
    state_entry() {
        if (llGetMemoryLimit() < 32768) llOwnerSay("ATTENZIONE: attiva MONO in rockk_hud!");
        llSetClickAction(CLICK_ACTION_TOUCH);
        llPreloadSound("a79afb5e-1fca-78f8-e94f-84b500a51f2d"); llPreloadSound("431a8260-e280-2055-6c7b-a6f58d7d034b");
        llPreloadSound("497544bc-e876-3833-e61f-65a1b931e0a6");
        llListen(-774422, "", NULL_KEY, ""); llSetTimerEvent(2.5); captureBase(); applyFrameLook(); applyHudGeom();
    }
    on_rez(integer p) { demoShotsLeft = DEMO_MAX_SHOTS; demoExpireAt = 0.0; llSetClickAction(CLICK_ACTION_TOUCH); llSetTimerEvent(2.5); applyFrameLook(); applyHudGeom(); }
    changed(integer c) { if (c & CHANGED_INVENTORY) applyScreenTex(); }
    object_rez(key id) { skyObj = id; updateText(); }
    listen(integer ch, string name, key id, string msg) {
        if (ch == -774422 && llGetOwnerKey(id) == llGetOwner()) { if (llGetSubString(msg, 0, 3) == "SFX|") { string pl = llDeleteSubString(msg, 0, 3); integer sp = llSubStringIndex(pl, "|"); string su = pl; if (sp >= 0) su = llGetSubString(pl, 0, sp - 1); if (llStringLength(su) >= 32) llTriggerSound(su, 1.0); } return; }
        if (ch == skyChan && llGetOwnerKey(id) == llGetOwner()) {
            if (llGetSubString(msg, 0, 3) == "SFX|") { string pl = llDeleteSubString(msg, 0, 3); integer sp = llSubStringIndex(pl, "|"); string su = pl; float sv = 1.0; if (sp >= 0) { su = llGetSubString(pl, 0, sp - 1); sv = (float)llDeleteSubString(pl, 0, sp); } if (llStringLength(su) >= 32) llTriggerSound(su, sv); }
            else if (llGetSubString(msg, 0, 5) == "READY|" || llGetSubString(msg, 0, 3) == "URL|") {
                skyObj = id; skyReady = 1; rezTimeout = 0.0; integer sep = llSubStringIndex(msg, "|");
                if (sep >= 0) { string ul = llStringTrim(llDeleteSubString(msg, 0, sep), STRING_TRIM); if (llGetSubString(ul, 0, 3) == "http") skyUrl = ul; }
                llRegionSayTo(skyObj, skyChan, "LANG|" + tr("it", "en"));
                if (queuedCmd != "") { string cm = queuedCmd; queuedCmd = ""; if (cm != "PING") llRegionSayTo(skyObj, skyChan, cm); }
                if (pendingWeb && skyUrl != "") { pendingWeb = 0; openWebNow(pendingSec); } updateText();
            }
        }
    }
    touch_start(integer n) {
        integer fc = llDetectedTouchFace(0); vector uv = llDetectedTouchUV(0); if (uv == TOUCH_INVALID_TEXCOORD) uv = llDetectedTouchST(0); if (dbgClicks > 0) { dbgClicks--; llOwnerSay("CLICK f=" + (string)fc + " uv=" + (string)uv); } if (hudIcon) { hudIcon = 0; applyHudGeom(); return; } if (fc != SCREEN_FACE) return; if (uv == TOUCH_INVALID_TEXCOORD) return; uv = normUv(uv);
        
        if (langMenuOpen) {
            if (inBox(uv, 0.6270, 0.7520, 0.7578, 0.8438)) { setLang(1); return; }
            if (inBox(uv, 0.6270, 0.7520, 0.6641, 0.7500)) { setLang(0); return; }
            langMenuOpen = 0; applyScreenTex(); if (inBox(uv, 0.6641, 0.7578, 0.8633, 0.9648)) return;
        }
        if (inBox(uv, 0.6641, 0.7578, 0.8633, 0.9648)) { if (llGetInventoryType("fire_hud_ui_it_menu") == INVENTORY_TEXTURE && llGetInventoryType("fire_hud_ui_en_menu") == INVENTORY_TEXTURE) { langMenuOpen = 1; applyScreenTex(); } else setLang(!isIt()); return; }
        if (inBox(uv, 0.7676, 0.8223, 0.8633, 0.9648)) { setHudScale(hudScale - 0.15); return; }
        if (inBox(uv, 0.8320, 0.8867, 0.8633, 0.9648)) { setHudScale(hudScale + 0.15); return; }
        if (inBox(uv, 0.8965, 0.9766, 0.8633, 0.9648)) { hudIcon = 1; langMenuOpen = 0; applyHudGeom(); return; }
        if (inBox(uv, 0.0234, 0.1738, 0.5508, 0.8086)) { if (useDemoShot()) launchOrSend("FX|BURST"); }
        else if (inBox(uv, 0.1836, 0.3340, 0.5508, 0.8086)) { if (useDemoShot()) launchOrSend("FX|RING"); }
        else if (inBox(uv, 0.3447, 0.4951, 0.5508, 0.8086)) demoOnlyMsg(tr("SPIRALE","SPIRAL"));
        else if (inBox(uv, 0.5049, 0.6553, 0.5508, 0.8086)) { if (useDemoShot()) launchOrSend("FX|FOUNTAIN"); }
        else if (inBox(uv, 0.6660, 0.8164, 0.5508, 0.8086)) demoOnlyMsg(tr("PIOGGIA","STAR RAIN"));
        else if (inBox(uv, 0.8262, 0.9766, 0.5508, 0.8086)) demoOnlyMsg(tr("MULTICOLORE","MULTICOLOR"));
        else if (inBox(uv, 0.0234, 0.2051, 0.2969, 0.5156)) { if (useDemoShot()) launchOrSend("PLAY"); }
        else if (inBox(uv, 0.2158, 0.3975, 0.2969, 0.5156)) launchOrSend("STOP");
        else if (inBox(uv, 0.4092, 0.5908, 0.2969, 0.5156)) demoOnlyMsg("FINALE");
        else if (inBox(uv, 0.6016, 0.7832, 0.2969, 0.5156)) launchOrSend("MOVE|10");
        else if (inBox(uv, 0.7949, 0.9766, 0.2969, 0.5156)) clearSky();
        else if (inBox(uv, 0.0234, 0.7832, 0.0430, 0.2617)) openWeb("home");
        else if (inBox(uv, 0.7949, 0.9766, 0.0430, 0.2617)) demoOnlyMsg("LINK PC");
    }
    timer() {
        if (demoExpireAt > 0.0 && llGetTime() > demoExpireAt) { demoExpireAt = 0.0; demoShotsLeft = 0; clearSky(); llOwnerSay(tr("FIRE IN THE SKY [DEMO]: prova 3 min terminata!", "FIRE IN THE SKY [DEMO]: 3 min trial ended!")); }
        if (rezTimeout > 0.0 && llGetTime() > rezTimeout && (!skyReady || (pendingWeb && skyUrl == ""))) { rezTimeout = 0.0; queuedCmd = ""; llOwnerSay(tr("Il ricevitore non risponde (verifica che la land permetta il rez).", "Receiver not responding (check land rez permissions).")); if (pendingWeb) { pendingWeb = 0; openWebNow(pendingSec); } }
        if (skyObj != NULL_KEY && llKey2Name(skyObj) == "") { skyObj = NULL_KEY; skyReady = 0; skyUrl = ""; updateText(); }
        if (skyObj != NULL_KEY && skyReady) llRegionSayTo(skyObj, skyChan, "PING");
    }
}