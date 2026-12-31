// ROCKK STYLE v5.8 - rockk_engine.lsl (4 UUID Mixkit + HUD) (Mega espansione + suono diretto + SCREEN)
string sndBurst = "431a8260-e280-2055-6c7b-a6f58d7d034b";
string sndLaunch = "562e9953-25eb-9e8f-607e-da1774103abf";
string sndCrackle = "497544bc-e876-3833-e61f-65a1b931e0a6";
string sndLaunch = "562e9953-25eb-9e8f-607e-da1774103abf";
string sndCrackle = "497544bc-e876-3833-e61f-65a1b931e0a6";
string sndFinale = "cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa";
float sndVolume = 1.0;
integer dbgCount = 5;

list fxLinks = [];
list fxBusyUntil = [];
integer screenLink = -1;

integer imgActive = 0;
float imgStart = 0.0;
float imgEnd = 0.0;
float imgIn = 0.3;
float imgOut = 0.3;
vector imgCol = <1, 1, 1>;

float clamp01(float v) { if (v < 0.0) return 0.0; if (v > 1.0) return 1.0; return v; }
vector clampLocal(vector p) { if (llVecMag(p) > 50.0) return llVecNorm(p) * 50.0; return p; }
preloadSounds() { llPreloadSound(sndBurst); llPreloadSound(sndLaunch); llPreloadSound(sndCrackle); llPreloadSound(sndFinale); }

string pickSound(string kind) {
    if (kind == "COMET" || kind == "FOUNTAIN" || kind == "SPIRAL" || kind == "WAVE") return sndLaunch;
    if (kind == "STARRAIN" || kind == "SPARKLES" || kind == "TRAILS") return sndCrackle;
    if (kind == "FINALE") return sndFinale;
    return sndBurst;
}
string pickSound(string kind) {
    if (kind == "COMET" || kind == "FOUNTAIN" || kind == "SPIRAL" || kind == "WAVE") return sndLaunch;
    if (kind == "STARRAIN" || kind == "SPARKLES" || kind == "TRAILS") return sndCrackle;
    if (kind == "FINALE") return sndFinale;
    return sndBurst;
}
playFxSound(string kind) {
    string su = pickSound(kind);
    if (dbgCount > 0) { dbgCount--; llOwnerSay("SFX: " + kind + " -> " + llGetSubString(su, 0, 7)); }
    llTriggerSound(su, sndVolume);
    llRegionSayTo(llGetOwner(), -774422, "SFX|" + su + "|" + (string)sndVolume);
    llMessageLinked(LINK_THIS, 20, su + "|" + (string)sndVolume, "");
}setupLinks() {
    fxLinks = []; fxBusyUntil = []; screenLink = -1;
    integer total = llGetNumberOfPrims(); integer i;
    for (i = 1; i <= total; i++) {
        string nm = llGetLinkName(i);
        if (llGetSubString(nm, 0, 1) == "FX" && (integer)llGetSubString(nm, 2, -1) > 0) { fxLinks += i; fxBusyUntil += 0.0; }
        else if (nm == "SCREEN") screenLink = i;
    }
}
fireFx(string kind, vector pos, vector rgb, integer count, float size, float speed, float life, float spread, float grav, float dur) {
    rgb = <clamp01(rgb.x), clamp01(rgb.y), clamp01(rgb.z)>;
    vector startCol = rgb * 0.55 + <0.45, 0.45, 0.45>; vector endCol = rgb * 0.90;
    float partLife = life * 3.0; if (partLife < 7.0) partLife = 7.0; if (partLife > 12.0) partLife = 12.0;
    float sp = speed * 2.1; if (sp < 18.0) sp = 18.0; if (sp > 38.0) sp = 38.0;
    integer bc = count * 3; if (bc < 110) bc = 110; if (bc > 240) bc = 240;
    float accel = -llFabs(grav) * 0.22; if (accel > -0.35) accel = -0.35; if (accel < -0.75) accel = -0.75;
    float s0 = size * 2.2; if (s0 < 0.90) s0 = 0.90; if (s0 > 3.6) s0 = 3.6;
    float s1 = size * 3.6; if (s1 < 2.20) s1 = 2.20; if (s1 > 4.0) s1 = 4.0;
    integer flags = PSYS_PART_INTERP_COLOR_MASK | PSYS_PART_INTERP_SCALE_MASK | PSYS_PART_EMISSIVE_MASK;
    integer pattern = PSYS_SRC_PATTERN_EXPLODE;
    float rate = 0.25; float maxAge = 0.1; integer burstCount = bc;
    float angBegin = 0.0; float angEnd = PI;
    float speedMin = sp * 0.35; float speedMax = sp * 1.35;
    vector omega = ZERO_VECTOR; float radius = spread * 2.4 + 1.5;
    if (count < 1) count = 1;
    if (kind == "STARRAIN") { pattern = PSYS_SRC_PATTERN_DROP; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.07; maxAge = dur + 1.2; burstCount = 10; speedMin = 0.3; speedMax = 2.0; accel = -0.80; radius = spread * 4.5 + 6.0; partLife = 9.0; }
    else if (kind == "FOUNTAIN") { pattern = PSYS_SRC_PATTERN_ANGLE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.07; maxAge = dur + 0.6; burstCount = bc / 5; if (burstCount < 14) burstCount = 14; angBegin = 0.0; angEnd = 0.55; speedMin = sp * 0.65; speedMax = sp * 1.15; accel = -1.25; radius = 0.4; }
    else if (kind == "COMET") { pattern = PSYS_SRC_PATTERN_ANGLE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.05; maxAge = dur + 0.8; burstCount = 10; angBegin = 0.0; angEnd = 0.12; speedMin = sp * 0.85; speedMax = sp * 1.25; accel = -0.50; radius = 0.25; }
    else if (kind == "RING") { pattern = PSYS_SRC_PATTERN_ANGLE; rate = 0.25; maxAge = 0.1; burstCount = bc; angBegin = 0.0; angEnd = PI; speedMin = sp * 0.85; speedMax = sp * 1.15; accel = -0.45; radius = spread * 1.2 + 1.0; }
    else if (kind == "SPIRAL") { pattern = PSYS_SRC_PATTERN_ANGLE_CONE; rate = 0.08; maxAge = dur + 0.8; burstCount = bc / 6; if (burstCount < 12) burstCount = 12; angBegin = 0.35; angEnd = 1.05; speedMin = sp * 0.45; speedMax = sp * 1.05; accel = -0.35; omega = <0, 0, 2.5>; radius = 1.0; }
    else if (kind == "WAVE") { pattern = PSYS_SRC_PATTERN_ANGLE; rate = dur / (float)count; if (rate < 0.05) rate = 0.05; maxAge = dur + 0.5; burstCount = 8; angBegin = 0.0; angEnd = PI; speedMin = sp * 0.55; speedMax = sp * 1.20; accel = -0.45; radius = spread * 3.5 + 3.0; }
    else if (kind == "TRAILS") { pattern = PSYS_SRC_PATTERN_EXPLODE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.05; maxAge = 0.25; burstCount = bc / 2; if (burstCount < 55) burstCount = 55; speedMin = sp * 0.45; speedMax = sp * 1.30; accel = -0.55; radius = spread * 1.8 + 1.0; }
    else if (kind == "SPARKLES") { pattern = PSYS_SRC_PATTERN_EXPLODE; rate = 0.06; maxAge = dur + 0.8; burstCount = 10; speedMin = 0.8; speedMax = 5.5; accel = -0.25; radius = spread * 4.5 + 5.0; partLife = 8.5; }
    else if (kind == "AERIAL") { pattern = PSYS_SRC_PATTERN_EXPLODE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.25; maxAge = 0.1; burstCount = bc; speedMin = sp * 0.35; speedMax = sp * 1.40; accel = -0.50; radius = spread * 2.4 + 1.5; }
    if (radius > 45.0) radius = 45.0;
    vector sc0 = <s0, s0, 0>; vector sc1 = <s1, s1, 0>;
    if (flags & PSYS_PART_FOLLOW_VELOCITY_MASK) { float sy0 = s0 * 1.8; if (sy0 > 4.0) sy0 = 4.0; sc0 = <s0 * 0.70, sy0, 0>; sc1 = <s1 * 0.55, 4.0, 0>; }
    list params = [
        PSYS_SRC_PATTERN, pattern, PSYS_PART_FLAGS, flags,
        PSYS_PART_START_COLOR, startCol, PSYS_PART_END_COLOR, endCol,
        PSYS_PART_START_ALPHA, 1.0, PSYS_PART_END_ALPHA, 0.0,
        PSYS_PART_START_GLOW, 0.35, PSYS_PART_END_GLOW, 0.02,
        PSYS_PART_BLEND_FUNC_SOURCE, PSYS_PART_BF_SOURCE_ALPHA, PSYS_PART_BLEND_FUNC_DEST, PSYS_PART_BF_ONE,
        PSYS_PART_START_SCALE, sc0, PSYS_PART_END_SCALE, sc1,
        PSYS_PART_MAX_AGE, partLife, PSYS_SRC_BURST_RATE, rate,
        PSYS_SRC_BURST_PART_COUNT, burstCount, PSYS_SRC_BURST_RADIUS, radius,
        PSYS_SRC_BURST_SPEED_MIN, speedMin, PSYS_SRC_BURST_SPEED_MAX, speedMax,
        PSYS_SRC_MAX_AGE, maxAge, PSYS_SRC_ACCEL, <0, 0, accel>,
        PSYS_SRC_ANGLE_BEGIN, angBegin, PSYS_SRC_ANGLE_END, angEnd, PSYS_SRC_OMEGA, omega
    ];
    integer nl = llGetListLength(fxLinks);
    if (nl == 0) { llLinkParticleSystem(LINK_THIS, params); playFxSound(kind); return; }
    integer pick = 0; integer found = 0; float t = llGetTime(); float best = 1.0e9; integer i;
    for (i = 0; i < nl; i++) { float busy = llList2Float(fxBusyUntil, i); if (!found && busy <= t) { pick = i; found = 1; } else if (!found && busy < best) { best = busy; pick = i; } }
    integer link = llList2Integer(fxLinks, pick);
    llSetLinkPrimitiveParamsFast(link, [PRIM_POS_LOCAL, clampLocal(pos)]);
    llLinkParticleSystem(link, params); playFxSound(kind);
    fxBusyUntil = llListReplaceList(fxBusyUntil, [t + dur + partLife + 0.5], pick, pick);
}

clearFx() { llLinkParticleSystem(LINK_THIS, []); integer i; for (i = 0; i < llGetListLength(fxLinks); i++) { llLinkParticleSystem(llList2Integer(fxLinks, i), []); fxBusyUntil = llListReplaceList(fxBusyUntil, [0.0], i, i); } }
hideImg() { imgActive = 0; if (screenLink >= 0) { llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, ALL_SIDES, <1, 1, 1>, 0.0, PRIM_GLOW, ALL_SIDES, 0.0]); llLinkParticleSystem(screenLink, []); } }
showImage(vector pos, float width, float rotDeg, vector rgb, float fadeIn, float fadeOut, string uuid, float dur) { if (screenLink < 0) return; imgCol = rgb; llSetLinkPrimitiveParamsFast(screenLink, [PRIM_POS_LOCAL, clampLocal(pos), PRIM_SIZE, <width, 0.02, width>, PRIM_ROT_LOCAL, llEuler2Rot(<0, 0, rotDeg * DEG_TO_RAD>), PRIM_COLOR, ALL_SIDES, <1, 1, 1>, 0.0, PRIM_GLOW, ALL_SIDES, 0.0, PRIM_TEXTURE, 1, uuid, <1, 1, 0>, <0, 0, 0>, 0.0, PRIM_TEXTURE, 3, uuid, <1, 1, 0>, <0, 0, 0>, 0.0, PRIM_COLOR, 1, imgCol, 0.0, PRIM_COLOR, 3, imgCol, 0.0, PRIM_FULLBRIGHT, 1, TRUE, PRIM_FULLBRIGHT, 3, TRUE, PRIM_GLOW, 1, 0.12, PRIM_GLOW, 3, 0.12]); llLinkParticleSystem(screenLink, []); imgActive = 1; imgStart = llGetTime(); imgEnd = imgStart + dur; imgIn = fadeIn; imgOut = fadeOut; }
updateImg(float t) { if (!imgActive || screenLink < 0) return; float a = 1.0; if (imgIn > 0.01 && t < imgStart + imgIn) a = (t - imgStart) / imgIn; if (imgOut > 0.01 && t > imgEnd - imgOut) a = (imgEnd - t) / imgOut; float aa = clamp01(a); llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, 1, imgCol, aa, PRIM_COLOR, 3, imgCol, aa]); if (t >= imgEnd) hideImg(); }
executeLine(string line) {
    line = llStringTrim(line, STRING_TRIM);
    string hd = llGetSubString(line, 0, 1);
    if (hd != "F " && hd != "I " && hd != "H ") return;
    if (llGetListLength(fxLinks) == 0 && screenLink < 0) setupLinks();
    list w = llParseString2List(line, [" "], []); integer nw = llGetListLength(w); if (nw < 2) return;
    string op = llList2String(w, 0);
    if (op == "F" && nw >= 16) { string fk = llList2String(w, 2); vector fp = <(float)llList2String(w, 3), (float)llList2String(w, 5), (float)llList2String(w, 4)>; vector fc = <(float)llList2String(w, 6) / 255.0, (float)llList2String(w, 7) / 255.0, (float)llList2String(w, 8) / 255.0>; integer fcnt = (integer)llList2String(w, 9); float fsz = (float)llList2String(w, 10); float fsp = (float)llList2String(w, 11); float flf = (float)llList2String(w, 12); float fspr = (float)llList2String(w, 13); float fgr = (float)llList2String(w, 14); float fdu = (float)llList2String(w, 15); w = []; fireFx(fk, fp, fc, fcnt, fsz, fsp, flf, fspr, fgr, fdu); }
    else if (op == "I" && nw >= 14) { vector ip = <(float)llList2String(w, 3), (float)llList2String(w, 5), (float)llList2String(w, 4)>; float iw = (float)llList2String(w, 6); float ir = (float)llList2String(w, 7); vector ic = <(float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0, (float)llList2String(w, 10) / 255.0>; float ifi = (float)llList2String(w, 11); float ifo = (float)llList2String(w, 12); string iuu = llList2String(w, 13); float idu = (float)llList2String(w, 2); w = []; showImage(ip, iw, ir, ic, ifi, ifo, iuu, idu); }
    else if (op == "H") { string target = llList2String(w, 2); if (target == "ALL" || target == "IMG") hideImg(); }
}

default {
    state_entry() { setupLinks(); llOwnerSay("ROCKK STYLE v5.7 engine (FX=" + (string)llGetListLength(fxLinks) + ") | free=" + (string)llGetFreeMemory() + "/" + (string)llGetMemoryLimit()); if (llGetMemoryLimit() < 32768) llOwnerSay("ERRORE: attiva MONO in rockk_engine!"); llSetTimerEvent(0.2); preloadSounds(); llTriggerSound(sndBurst, sndVolume); llRegionSayTo(llGetOwner(), -774422, "SFX|" + sndBurst + "|" + (string)sndVolume); hideImg(); }
    on_rez(integer p) { setupLinks(); }
    changed(integer change) { if (change & CHANGED_LINK) { if (llGetInventoryType("rockk_builder") == INVENTORY_NONE && llGetInventoryType("rockk_builder.lsl") == INVENTORY_NONE) setupLinks(); } if (change & CHANGED_INVENTORY) setupLinks(); }
    link_message(integer sender, integer num, string str, key id) { if (num == 1) executeLine(str); else if (num == 10) { hideImg(); clearFx(); } else if (num == 11) { preloadSounds(); llTriggerSound(sndFinale, sndVolume); llRegionSayTo(llGetOwner(), -774422, "SFX|" + sndFinale + "|" + (string)sndVolume); llMessageLinked(LINK_THIS, 20, sndFinale + "|" + (string)sndVolume, ""); } }
    timer() { float t = llGetTime(); updateImg(t); integer i; for (i = 0; i < llGetListLength(fxLinks); i++) { float busy = llList2Float(fxBusyUntil, i); if (busy > 0.0 && busy <= t) { llLinkParticleSystem(llList2Integer(fxLinks, i), []); fxBusyUntil = llListReplaceList(fxBusyUntil, [0.0], i, i); } } }
}