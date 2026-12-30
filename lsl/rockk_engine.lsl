// ROCKK STYLE v4 - rockk_engine.lsl (particelle + figure + morph + schermo, parte 2 di 2)
string CONFIG_NOTECARD = "rockk_config";
string sndBurst = "1faad7fc-6222-a75d-5758-dd7124d2ea01";
string sndLaunch = "cd94e141-9ae5-3fb3-69e4-225446e9e600";
string sndFinale = "60534707-bfd6-3f11-4f86-b43d8aa52804";
string sndCrackle = "b1b7220f-ad27-da17-0e98-dd0b45ef97d4";
float sndVolume = 1.0;
key ncQuery = NULL_KEY;
integer ncLine = 0;

integer MAX_CONSTELLATION = 244;
list primLinks = [];
list fxLinks = [];
list fxBusyUntil = [];
integer screenLink = -1;

integer shapeActive = 0;
integer shapeCount = 0;
float shapeEnd = 0;
float shapeFade = 0.5;
list shapeCols = [];
string shapeBuf = "";

integer morphActive = 0;
float morphStart = 0;
float morphDur = 1;
vector morphPos = ZERO_VECTOR;
list morphA = [];
list morphB = [];
list morphColA = [];
list morphColB = [];
integer morphN = 0;

integer imgActive = 0;
float imgStart = 0;
float imgEnd = 0;
float imgIn = 0.3;
float imgOut = 0.3;
vector imgCol = <1, 1, 1>;

vector toSl(vector p) { return <p.x, p.z, p.y>; }
float clamp01(float v) { if (v < 0) return 0; if (v > 1) return 1; return v; }
float now() { return llGetTime(); }
integer imax(integer a, integer b) { if (a > b) return a; return b; }
integer isSoundKey(string u) { return llStringLength(u) >= 32 && llSubStringIndex(u, "-") >= 0 && u != "11111111-2222-3333-4444-555555555555" && u != (string)NULL_KEY; }
preloadSounds() { if (isSoundKey(sndLaunch)) llPreloadSound(sndLaunch); if (isSoundKey(sndBurst)) llPreloadSound(sndBurst); if (isSoundKey(sndCrackle)) llPreloadSound(sndCrackle); if (isSoundKey(sndFinale)) llPreloadSound(sndFinale); }
emitSound(string u, float vol) { if (!isSoundKey(u)) return; llTriggerSound(u, vol); llMessageLinked(LINK_THIS, 20, u + "|" + (string)vol, ""); }
playFxSound(string kind) { if (kind == "COMET" || kind == "FOUNTAIN") { if (isSoundKey(sndLaunch)) emitSound(sndLaunch, sndVolume); else emitSound(sndBurst, sndVolume); } else if (kind == "SPARKLES" || kind == "STARRAIN") { if (isSoundKey(sndCrackle)) emitSound(sndCrackle, sndVolume); else emitSound(sndBurst, sndVolume); } else if (kind == "AERIAL") { if (isSoundKey(sndLaunch)) emitSound(sndLaunch, sndVolume * 0.75); emitSound(sndBurst, sndVolume); } else emitSound(sndBurst, sndVolume); }
vector clampLocal(vector p) { float d = llVecMag(p); if (d > 50.0) return llVecNorm(p) * 50.0; return p; }

string cleanValue(string s) {
    string out = "";
    string bad = "\"`' ";
    integer i;
    for (i = 0; i < llStringLength(s); i++) {
        string c = llGetSubString(s, i, i);
        if (llSubStringIndex(bad, c) < 0) out += c;
    }
    return out;
}

startConfig() {
    if (llGetInventoryType(CONFIG_NOTECARD) != INVENTORY_NOTECARD) return;
    ncLine = 0;
    ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0);
}

setupLinks() {
    primLinks = []; fxLinks = []; fxBusyUntil = []; screenLink = -1;
    
    integer total = llGetNumberOfPrims();
    integer i;
    for (i = 1; i <= total; i++) {
        string nm = llGetLinkName(i);
        if (llGetSubString(nm, 0, 0) == "P") { integer pn = (integer)llGetSubString(nm, 1, -1); if (pn > 0 && pn <= MAX_CONSTELLATION) primLinks += [pn * 1000 + i]; }
        else if (llGetSubString(nm, 0, 1) == "FX" && (integer)llGetSubString(nm, 2, -1) > 0) { fxLinks += i; fxBusyUntil += 0.0; }
        else if (nm == "SCREEN") screenLink = i;
    }
    if (llGetListLength(primLinks) > 1) primLinks = llListSort(primLinks, 1, TRUE);
}

list particleParams(string kind, vector rgb, integer count, float size, float speed, float life, float spread, float grav, float dur) {
    rgb = <clamp01(rgb.x), clamp01(rgb.y), clamp01(rgb.z)>;
    vector endCol = rgb * 0.35;
    integer flags = PSYS_PART_INTERP_COLOR_MASK | PSYS_PART_INTERP_SCALE_MASK | PSYS_PART_EMISSIVE_MASK;
    integer pattern = PSYS_SRC_PATTERN_EXPLODE;
    float rate = 0.05; float maxAge = 0.1; integer burstCount = count;
    float angBegin = 0.0; float angEnd = PI;
    float speedMin = speed * 0.45; float speedMax = speed;
    float accel = -grav; vector omega = <0, 0, 0>; float radius = spread;

    if (kind == "STARRAIN") { pattern = PSYS_SRC_PATTERN_DROP; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.08; maxAge = dur; burstCount = 2; speedMin = 0.0; speedMax = 0.1; accel = -llFabs(grav) - 1.0; radius = spread * 1.6; }
    else if (kind == "FOUNTAIN") { pattern = PSYS_SRC_PATTERN_ANGLE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.1; maxAge = dur; burstCount = imax(1, count / 8); angBegin = 0.0; angEnd = 0.35; speedMin = speed * 0.55; speedMax = speed * 0.85; accel = -llFabs(grav); radius = 0.1; }
    else if (kind == "COMET") { pattern = PSYS_SRC_PATTERN_ANGLE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.06; maxAge = dur + 0.4; burstCount = 3; angBegin = 0.0; angEnd = 0.04; speedMin = speed * 0.9; speedMax = speed * 1.1; accel = -llFabs(grav); radius = 0.05; }
    else if (kind == "RING") { pattern = PSYS_SRC_PATTERN_ANGLE; rate = 0.05; maxAge = 0.1; burstCount = count; angBegin = 0.0; angEnd = PI; speedMin = speed * 0.7; speedMax = speed; accel = -llFabs(grav); radius = spread * 0.4; }
    else if (kind == "SPIRAL") { pattern = PSYS_SRC_PATTERN_ANGLE_CONE; rate = 0.12; maxAge = dur; burstCount = imax(1, count / 10); angBegin = 0.35; angEnd = 0.95; speedMin = speed * 0.4; speedMax = speed * 0.8; accel = -llFabs(grav) * 0.3; omega = <0, 0, 1.8>; radius = 0.2; }
    else if (kind == "WAVE") { pattern = PSYS_SRC_PATTERN_ANGLE; rate = dur / (float)imax(1, count); maxAge = 0.15; burstCount = 1; angBegin = 0.0; angEnd = PI; speedMin = speed * 0.5; speedMax = speed; accel = -llFabs(grav); radius = spread * 2.0; }
    else if (kind == "TRAILS") { pattern = PSYS_SRC_PATTERN_EXPLODE; flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK; rate = 0.06; maxAge = 0.15; burstCount = imax(1, count / 2); speedMin = speed * 0.5; speedMax = speed; accel = -llFabs(grav); radius = spread * 0.5; }
    else if (kind == "SPARKLES") { pattern = PSYS_SRC_PATTERN_EXPLODE; rate = dur / (float)imax(1, count); maxAge = 0.3; burstCount = 1; speedMin = 0.05; speedMax = 0.4; accel = -llFabs(grav) * 0.5; radius = spread * 2.0; size = size * 0.8; }
    else if (kind == "AERIAL") { pattern = PSYS_SRC_PATTERN_EXPLODE; rate = 0.05; maxAge = 0.1; burstCount = count; speedMin = speed * 0.5; speedMax = speed * 1.3; accel = -llFabs(grav); radius = spread; }

    return [
        PSYS_SRC_PATTERN, pattern, PSYS_PART_FLAGS, flags,
        PSYS_PART_START_COLOR, rgb, PSYS_PART_END_COLOR, endCol,
        PSYS_PART_START_ALPHA, 1.0, PSYS_PART_END_ALPHA, 0.0,
        PSYS_PART_START_SCALE, <size, size, 0>, PSYS_PART_END_SCALE, <size * 0.25, size * 0.25, 0>,
        PSYS_PART_MAX_AGE, life, PSYS_SRC_BURST_RATE, rate,
        PSYS_SRC_BURST_PART_COUNT, burstCount, PSYS_SRC_BURST_RADIUS, radius,
        PSYS_SRC_BURST_SPEED_MIN, speedMin, PSYS_SRC_BURST_SPEED_MAX, speedMax,
        PSYS_SRC_MAX_AGE, maxAge, PSYS_SRC_ACCEL, <0, 0, accel>,
        PSYS_SRC_ANGLE_BEGIN, angBegin, PSYS_SRC_ANGLE_END, angEnd, PSYS_SRC_OMEGA, omega
    ];
}

fireFx(string kind, vector pos, vector rgb, integer count, float size, float speed, float life, float spread, float grav, float dur) {
    integer nl = llGetListLength(fxLinks);
    list params = particleParams(kind, rgb, count, size, speed, life, spread, grav, dur);
    if (nl == 0) {
        llLinkParticleSystem(LINK_THIS, params);
        playFxSound(kind);
        return;
    }
    integer pick = 0; integer found = 0; float t = now(); float best = 1.0e9; integer i;
    for (i = 0; i < nl; i++) {
        float busy = llList2Float(fxBusyUntil, i);
        if (!found && busy <= t) { pick = i; found = 1; }
        else if (!found && busy < best) { best = busy; pick = i; }
    }
    integer link = llList2Integer(fxLinks, pick);
    llSetLinkPrimitiveParamsFast(link, [PRIM_POS_LOCAL, clampLocal(pos)]);
    llLinkParticleSystem(link, params);
    playFxSound(kind);
    fxBusyUntil = llListReplaceList(fxBusyUntil, [t + dur + life + 0.8], pick, pick);
}

clearFx() {
    llLinkParticleSystem(LINK_THIS, []);
    integer i;
    for (i = 0; i < llGetListLength(fxLinks); i++) {
        llLinkParticleSystem(llList2Integer(fxLinks, i), []);
        fxBusyUntil = llListReplaceList(fxBusyUntil, [0.0], i, i);
    }
}

hideShape() {
    integer i;
    for (i = 0; i < llGetListLength(primLinks); i++) {
        integer link = (llList2Integer(primLinks, i) % 1000);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [PRIM_GLOW, 0, 0.0, PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_FULLBRIGHT, 0, FALSE]);
    }
    shapeActive = 0; shapeCount = 0; morphActive = 0; shapeCols = []; morphA = []; morphB = []; morphColA = []; morphColB = []; shapeBuf = "";
}

list sparkleFor(vector col, float dur) {
    return [
        PSYS_SRC_PATTERN, PSYS_SRC_PATTERN_EXPLODE,
        PSYS_PART_FLAGS, PSYS_PART_INTERP_COLOR_MASK | PSYS_PART_INTERP_SCALE_MASK | PSYS_PART_EMISSIVE_MASK | PSYS_PART_FOLLOW_VELOCITY_MASK,
        PSYS_PART_START_COLOR, col, PSYS_PART_END_COLOR, col * 0.5,
        PSYS_PART_START_ALPHA, 1.0, PSYS_PART_END_ALPHA, 0.0,
        PSYS_PART_START_SCALE, <0.08, 0.08, 0>, PSYS_PART_END_SCALE, <0.01, 0.01, 0>,
        PSYS_PART_MAX_AGE, 0.7, PSYS_SRC_BURST_RATE, 1.2,
        PSYS_SRC_BURST_PART_COUNT, 1, PSYS_SRC_BURST_RADIUS, 0.12,
        PSYS_SRC_BURST_SPEED_MIN, 0.05, PSYS_SRC_BURST_SPEED_MAX, 0.25,
        PSYS_SRC_MAX_AGE, dur, PSYS_SRC_ACCEL, <0, 0, -0.4>
    ];
}

integer hpBuf(integer pos) { string d = "0123456789ABCDEF"; integer hi = llSubStringIndex(d, llGetSubString(shapeBuf, pos, pos)); integer lo = llSubStringIndex(d, llGetSubString(shapeBuf, pos + 1, pos + 1)); if (hi < 0) hi = 0; if (lo < 0) lo = 0; return hi * 16 + lo; }
integer hexPair(string s, integer pos) {
    string digits = "0123456789ABCDEF";
    integer hi = llSubStringIndex(digits, llGetSubString(s, pos, pos));
    integer lo = llSubStringIndex(digits, llGetSubString(s, pos + 1, pos + 1));
    if (hi < 0) hi = 0; if (lo < 0) lo = 0;
    return hi * 16 + lo;
}
vector decodePoint(string bytes, integer i) { integer b = i * 10; return <((float)hexPair(bytes, b) / 254.0) * 2.0 - 1.0, ((float)hexPair(bytes, b + 2) / 254.0) * 2.0 - 1.0, 0>; }
vector decodeColor(string bytes, integer i) { integer b = i * 10; return <(float)hexPair(bytes, b + 4) / 254.0, (float)hexPair(bytes, b + 6) / 254.0, (float)hexPair(bytes, b + 8) / 254.0>; }

showShape(vector pos, float width, float depth, vector rgb, integer useOrig, float dur) {
    integer np = llGetListLength(primLinks);
    if (np == 0) return;
    integer n = llStringLength(shapeBuf) / 10;
    if (n > np) n = np;
    if (n <= 0) return;
    integer i;
    for (i = 0; i < np; i++) {
        integer link = (llList2Integer(primLinks, i) % 1000);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_GLOW, 0, 0.0, PRIM_FULLBRIGHT, 0, FALSE]);
    }
    float half = width * 0.5;
    shapeCols = [];
    for (i = 0; i < n; i++) {
        integer link = (llList2Integer(primLinks, i) % 1000);
        integer b = i * 10; vector p = <((float)hpBuf(b) / 254.0) * 2.0 - 1.0, ((float)hpBuf(b + 2) / 254.0) * 2.0 - 1.0, 0>;
        vector col = rgb; if (useOrig) col = <(float)hpBuf(b + 4) / 254.0, (float)hpBuf(b + 6) / 254.0, (float)hpBuf(b + 8) / 254.0>;
        float z = 0.0;
        shapeCols += [col];
        llSetLinkPrimitiveParamsFast(link, [PRIM_POS_LOCAL, clampLocal(pos + toSl(<p.x * half, p.y * half, z>)), PRIM_SIZE, <0.26, 0.26, 0.26>, PRIM_COLOR, 0, col, 1.0, PRIM_GLOW, 0, 0.12, PRIM_FULLBRIGHT, 0, TRUE]);
        llLinkParticleSystem(link, []);
    }
    shapeActive = 1; shapeCount = n; shapeEnd = now() + dur;
    shapeFade = dur * 0.25; if (shapeFade > 0.8) shapeFade = 0.8; if (shapeFade < 0.2) shapeFade = 0.2;
    morphActive = 0;
}

startMorph(vector pos, float width, vector colA, vector colB, integer origA, integer origB, string bytesA, string bytesB, float dur) {
    integer np = llGetListLength(primLinks);
    if (np == 0) return;
    integer na = llStringLength(bytesA) / 10; integer nb = llStringLength(bytesB) / 10;
    if (na <= 0 || nb <= 0) return;
    integer n = np; if (na < n) n = na; if (n > 64) n = 64;
    morphA = []; morphB = []; morphColA = []; morphColB = [];
    integer i; float half = width * 0.5;
    for (i = 0; i < n; i++) {
        integer ia = (i * na) / n; integer ib = (i * nb) / n;
        vector pa = decodePoint(bytesA, ia); vector pb = decodePoint(bytesB, ib);
        vector ca = colA; vector cb = colB;
        if (origA) ca = decodeColor(bytesA, ia); if (origB) cb = decodeColor(bytesB, ib);
        morphA += [<pa.x * half, pa.y * half, 0>]; morphB += [<pb.x * half, pb.y * half, 0>];
        morphColA += [ca]; morphColB += [cb];
    }
    morphN = n; morphPos = pos; morphStart = now(); morphDur = dur; morphActive = 1; shapeActive = 0;
    for (i = n; i < np; i++) {
        integer link = (llList2Integer(primLinks, i) % 1000);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_GLOW, 0, 0.0]);
    }
    updateMorph(now());
}

updateMorph(float t) {
    if (!morphActive) return;
    float k = clamp01((t - morphStart) / morphDur);
    float alpha = 1.0; if (k > 0.82) alpha = (1.0 - k) / 0.18; if (k < 0.08) alpha = k / 0.08;
    integer i;
    for (i = 0; i < morphN; i++) {
        integer link = (llList2Integer(primLinks, i) % 1000);
        vector off = llList2Vector(morphA, i) * (1.0 - k) + llList2Vector(morphB, i) * k;
        vector col = llList2Vector(morphColA, i) * (1.0 - k) + llList2Vector(morphColB, i) * k;
        llSetLinkPrimitiveParamsFast(link, [PRIM_POS_LOCAL, clampLocal(morphPos + toSl(off)), PRIM_SIZE, <0.26, 0.26, 0.26>, PRIM_COLOR, 0, col, alpha, PRIM_GLOW, 0, 0.12, PRIM_FULLBRIGHT, 0, TRUE]);
    }
    if (k >= 1.0) { morphActive = 0; shapeActive = 1; shapeCount = morphN; shapeEnd = t + 0.6; shapeFade = 0.6; shapeCols = morphColB; morphA = []; morphB = []; morphColA = []; morphColB = []; }
}

hideImg() {
    imgActive = 0;
    if (screenLink >= 0) { llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, ALL_SIDES, <1, 1, 1>, 0.0, PRIM_GLOW, ALL_SIDES, 0.0]); llLinkParticleSystem(screenLink, []); }
}

showImage(vector pos, float width, float rotDeg, vector rgb, float fadeIn, float fadeOut, string uuid, float dur) {
    if (screenLink < 0) return;
    imgCol = rgb;
    llSetLinkPrimitiveParamsFast(screenLink, [PRIM_POS_LOCAL, clampLocal(pos), PRIM_SIZE, <width, 0.02, width>, PRIM_ROT_LOCAL, llEuler2Rot(<0, 0, rotDeg * DEG_TO_RAD>), PRIM_COLOR, ALL_SIDES, <1, 1, 1>, 0.0, PRIM_GLOW, ALL_SIDES, 0.0, PRIM_TEXTURE, 1, uuid, <1, 1, 0>, <0, 0, 0>, 0.0, PRIM_TEXTURE, 3, uuid, <1, 1, 0>, <0, 0, 0>, 0.0, PRIM_COLOR, 1, imgCol, 0.0, PRIM_COLOR, 3, imgCol, 0.0, PRIM_FULLBRIGHT, 1, TRUE, PRIM_FULLBRIGHT, 3, TRUE, PRIM_GLOW, 1, 0.12, PRIM_GLOW, 3, 0.12]);
    llLinkParticleSystem(screenLink, []);
    imgActive = 1; imgStart = now(); imgEnd = now() + dur; imgIn = fadeIn; imgOut = fadeOut;
}

updateImg(float t) {
    if (!imgActive || screenLink < 0) return;
    float a = 1.0;
    if (imgIn > 0.01 && t < imgStart + imgIn) a = (t - imgStart) / imgIn;
    if (imgOut > 0.01 && t > imgEnd - imgOut) a = (imgEnd - t) / imgOut;
    float aa = clamp01(a); llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, 1, imgCol, aa, PRIM_COLOR, 3, imgCol, aa]);
    if (t >= imgEnd) hideImg();
}

executeLine(string line) {
    list w = llParseString2List(line, [" "], []);
    integer nw = llGetListLength(w);
    if (nw < 2) return;
    string op = llList2String(w, 0);
    if (op == "F" && nw >= 16) {
        fireFx(llList2String(w, 2), toSl(<(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>), <(float)llList2String(w, 6) / 255.0, (float)llList2String(w, 7) / 255.0, (float)llList2String(w, 8) / 255.0>, (integer)llList2String(w, 9), (float)llList2String(w, 10), (float)llList2String(w, 11), (float)llList2String(w, 12), (float)llList2String(w, 13), (float)llList2String(w, 14), (float)llList2String(w, 15));
    } else if (op == "S+") { shapeBuf += llDeleteSubString(line, 0, 2); } else if (op == "S" && nw >= 13) {
        shapeBuf += llList2String(w, 12); vector sp = toSl(<(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>); float sw = (float)llList2String(w, 6); float sd = (float)llList2String(w, 7); vector sc = <(float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0, (float)llList2String(w, 10) / 255.0>; integer so = (integer)llList2String(w, 11); float sdu = (float)llList2String(w, 2); w = []; showShape(sp, sw, sd, sc, so, sdu); shapeBuf = "";
    } else if (op == "M" && nw >= 17) {
        startMorph(toSl(<(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>), (float)llList2String(w, 6), <(float)llList2String(w, 7) / 255.0, (float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0>, <(float)llList2String(w, 10) / 255.0, (float)llList2String(w, 11) / 255.0, (float)llList2String(w, 12) / 255.0>, (integer)llList2String(w, 13), (integer)llList2String(w, 14), llList2String(w, 15), llList2String(w, 16), (float)llList2String(w, 2));
    } else if (op == "I" && nw >= 14) {
        showImage(toSl(<(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>), (float)llList2String(w, 6), (float)llList2String(w, 7), <(float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0, (float)llList2String(w, 10) / 255.0>, (float)llList2String(w, 11), (float)llList2String(w, 12), llList2String(w, 13), (float)llList2String(w, 2));
    } else if (op == "H") {
        string target = llList2String(w, 2);
        if (target == "ALL" || target == "SHAPE") hideShape();
        if (target == "ALL" || target == "IMG") hideImg();
    }
}

default {
    state_entry() {
        llOwnerSay("ROCKK STYLE v4.2 engine pronto (free " + (string)llGetFreeMemory() + "/" + (string)llGetMemoryLimit() + ")");
        if (llGetMemoryLimit() < 32768) llOwnerSay("ERRORE: attiva MONO in basso in rockk_engine!");
        setupLinks();
        llSetTimerEvent(0.2);
        preloadSounds(); startConfig();
        hideShape();
        hideImg();
    }

    on_rez(integer p) { setupLinks(); }

    changed(integer change) {
        if (change & CHANGED_LINK) setupLinks();
        if (change & CHANGED_INVENTORY) startConfig();
    }

    dataserver(key q, string data) {
        if (q != ncQuery) return;
        if (data == EOF) { ncQuery = NULL_KEY; preloadSounds(); return; }
        list kv = llParseString2List(llStringTrim(data, STRING_TRIM), ["="], []);
        if (llGetListLength(kv) >= 2) {
            string k = llToLower(llStringTrim(llList2String(kv, 0), STRING_TRIM));
            string v = llStringTrim(cleanValue(llList2String(kv, 1)), STRING_TRIM);
            if (k == "sound_burst") sndBurst = v;
            else if (k == "sound_launch") sndLaunch = v;
            else if (k == "sound_finale") sndFinale = v;
            else if (k == "sound_crackle") sndCrackle = v;
            else if (k == "sound_volume") sndVolume = (float)v;
        }
        ncLine++;
        ncQuery = llGetNotecardLine(CONFIG_NOTECARD, ncLine);
    }

    link_message(integer sender, integer num, string str, key id) {
        if (num == 1) executeLine(str);
        else if (num == 10) { hideShape(); hideImg(); clearFx(); }
        else if (num == 11) { preloadSounds(); emitSound(sndFinale, sndVolume); }
    }

    timer() {
        float t = now();
        updateMorph(t);
        updateImg(t);
        if (shapeActive) {
            float left = shapeEnd - t;
            if (left <= 0) hideShape();
            else if (left < shapeFade && shapeCount > 0) {
                float a = left / shapeFade;
                integer k;
                for (k = 0; k < shapeCount; k++) llSetLinkPrimitiveParamsFast((llList2Integer(primLinks, k) % 1000), [PRIM_COLOR, 0, llList2Vector(shapeCols, k), a]);
            }
        }
        integer i;
        for (i = 0; i < llGetListLength(fxLinks); i++) {
            float busy = llList2Float(fxBusyUntil, i);
            if (busy > 0.0 && busy <= t) {
                llLinkParticleSystem(llList2Integer(fxLinks, i), []);
                fxBusyUntil = llListReplaceList(fxBusyUntil, [0.0], i, i);
            }
        }
    }
}