// =====================================================================
//  ROCKK STYLE - FIREWORKS ART CREATOR
//  rockk_receiver.lsl  -  sky stage / launcher / show player  (modo diretto)
// =====================================================================
//  Oggetto: root prim + figli (rotazione root = 0):
//    P1 .. PN      prim della costellazione (uno per punto luminoso)
//    FX1 .. FX4    lanciatori di particelle (uno per esplosione)
//    SCREEN        schermo per le immagini in modalita texture
//
//  COME FUNZIONA
//  1. Lo script chiede a Second Life un indirizzo web suo (http-in).
//  2. Lo dice in chat locale come stringa:  ROCKK1|http://.../cap/xxx|canale|chiave
//  3. Tu copi quella stringa e la incolli nel programma ROCKK STYLE sul PC.
//  4. Il programma manda lo spettacolo all'indirizzo e comanda PLAY / STOP.
//  Nessun tunnel e nessun server esterno: il programma parla diretto col
//  ricevitore. L'indirizzo cambia se riavvii lo script o se cambi regione:
//  in quel caso copia la nuova stringa dal chat.
//
//  Notecard (facoltativa) "rockk_config": righe
//    channel=rockk-demo
//    key=rockk-demo-key
//  Se la notecard manca, usa i valori predefiniti qui sotto.
//
//  Tocca l'oggetto per sentire di nuovo la stringa in chat.
// =====================================================================

string CONFIG_NOTECARD = "rockk_config";

string chan = "rockk-demo";
string token = "rockk-demo-key";
// suoni (UUID di suoni caricati in Second Life); vuoto = nessun suono
string sndBurst = "";      // esplosioni
string sndLaunch = "";     // partenza di comete e fontane
string sndFinale = "";     // finale, quando parte lo spettacolo
float sndVolume = 1.0;
string httpUrl = "";
key reqUrl = NULL_KEY;

integer ready = 0;
key ncQuery = NULL_KEY;
integer ncLine = 0;
float nextUrlTry = 0;

integer MAX_CONSTELLATION = 64;
list primLinks = [];      // link dei prim P1..PN in ordine
list fxLinks = [];        // link dei prim FX1..FX4
list fxBusyUntil = [];
integer screenLink = -1;

// show ricevuto a blocchi
string rxId = "";
string showBuf = "";
integer rxNext = 1;
integer rxTotal = 1;

// playback
list cueT = [];
list cueL = [];
float showStart = 0;
float showDur = 0;
integer showActive = 0;
integer lastState = 0;

// constellation state
integer shapeActive = 0;
integer shapeCount = 0;
float shapeEnd = 0;
float shapeFade = 0.5;
list shapeCols = [];

// morph state
integer morphActive = 0;
float morphStart = 0;
float morphDur = 1;
vector morphPos = ZERO_VECTOR;
list morphA = [];
list morphB = [];
list morphColA = [];
list morphColB = [];
integer morphN = 0;

// screen state
integer imgActive = 0;
float imgStart = 0;
float imgEnd = 0;
float imgIn = 0.3;
float imgOut = 0.3;

// ---------------------------------------------------------------------
vector toSl(vector p) { return <p.x, p.z, p.y>; }
float clamp01(float v) { if (v < 0) return 0; if (v > 1) return 1; return v; }
float now() { return llGetTime(); }
integer imax(integer a, integer b) { if (a > b) return a; return b; }
integer isSoundKey(string u) {
    if (llStringLength(u) < 32) return 0;
    if (llSubStringIndex(u, "-") < 0) return 0;
    return 1;
}

// ---------------------------------------------------------------------
setupLinks() {
    primLinks = [];
    fxLinks = [];
    fxBusyUntil = [];
    screenLink = -1;
    list raw = [];
    integer total = llGetNumberOfPrims();
    integer i;
    for (i = 1; i <= total; i++) {
        string nm = llGetLinkName(i);
        if (llGetSubString(nm, 0, 0) == "P" && (integer)llGetSubString(nm, 1, -1) > 0) {
            raw += i;
        } else if (llGetSubString(nm, 0, 1) == "FX" && (integer)llGetSubString(nm, 2, -1) > 0) {
            fxLinks += i;
            fxBusyUntil += 0.0;
        } else if (nm == "SCREEN") {
            screenLink = i;
        }
    }
    // ordina i prim P per numero: P1, P2, ... P10
    integer n;
    for (n = 1; n <= MAX_CONSTELLATION; n++) {
        integer k;
        for (k = 0; k < llGetListLength(raw); k++) {
            integer ln = llList2Integer(raw, k);
            if (llGetLinkName(ln) == "P" + (string)n) primLinks += ln;
        }
    }
    if (llGetListLength(primLinks) > MAX_CONSTELLATION) {
        primLinks = llDeleteSubList(primLinks, MAX_CONSTELLATION, -1);
    }
}

startConfig() {
    ncLine = 0;
    ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0);
}

string cleanValue(string s) {
    string out = "";
    string bad = "\"`' ";
    integer i;
    integer n = llStringLength(s);
    for (i = 0; i < n; i++) {
        string c = llGetSubString(s, i, i);
        if (llSubStringIndex(bad, c) < 0) out += c;
    }
    return out;
}

// Chiede a Second Life un indirizzo web per questo script.
askUrl() {
    if (reqUrl != NULL_KEY) return;
    if (now() < nextUrlTry) return;
    reqUrl = llRequestURL();
}

sayString() {
    if (httpUrl == "") {
        llOwnerSay("ROCKK STYLE: indirizzo non ancora pronto. Attendi 2 secondi e tocca di nuovo.");
        return;
    }
    llOwnerSay("ROCKK STYLE - stringa da copiare nel programma: ROCKK1|" + httpUrl + "|" + chan + "|" + token);
}

// ---------------------------------------------------------------------
// fireworks particles
list particleParams(string kind, vector rgb, integer count, float size, float speed, float life, float spread, float grav, float dur) {
    rgb = <clamp01(rgb.x), clamp01(rgb.y), clamp01(rgb.z)>;
    vector endCol = rgb * 0.35;
    integer flags = PSYS_PART_INTERP_COLOR_MASK | PSYS_PART_INTERP_SCALE_MASK | PSYS_PART_EMISSIVE_MASK;
    integer pattern = PSYS_SRC_PATTERN_EXPLODE;
    float rate = 0.05;
    float maxAge = 0.1;
    integer burstCount = count;
    float angBegin = 0.0;
    float angEnd = PI;
    float speedMin = speed * 0.45;
    float speedMax = speed;
    float accel = -grav;
    vector omega = <0, 0, 0>;
    float radius = spread;

    if (kind == "STARRAIN") {
        pattern = PSYS_SRC_PATTERN_DROP;
        flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK;
        rate = 0.08; maxAge = dur; burstCount = 2;
        speedMin = 0.0; speedMax = 0.1; accel = -llFabs(grav) - 1.0;
        radius = spread * 1.6;
    } else if (kind == "FOUNTAIN") {
        pattern = PSYS_SRC_PATTERN_ANGLE;
        flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK;
        rate = 0.1; maxAge = dur; burstCount = imax(1, count / 8);
        angBegin = 0.0; angEnd = 0.35;
        speedMin = speed * 0.55; speedMax = speed * 0.85;
        accel = -llFabs(grav);
        radius = 0.1;
    } else if (kind == "COMET") {
        pattern = PSYS_SRC_PATTERN_ANGLE;
        flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK;
        rate = 0.06; maxAge = dur + 0.4; burstCount = 3;
        angBegin = 0.0; angEnd = 0.04;
        speedMin = speed * 0.9; speedMax = speed * 1.1;
        accel = -llFabs(grav);
        radius = 0.05;
    } else if (kind == "RING") {
        pattern = PSYS_SRC_PATTERN_ANGLE;
        rate = 0.05; maxAge = 0.1; burstCount = count;
        angBegin = 0.0; angEnd = PI;
        speedMin = speed * 0.7; speedMax = speed;
        accel = -llFabs(grav);
        radius = spread * 0.4;
    } else if (kind == "SPIRAL") {
        pattern = PSYS_SRC_PATTERN_ANGLE_CONE;
        rate = 0.12; maxAge = dur; burstCount = imax(1, count / 10);
        angBegin = 0.35; angEnd = 0.95;
        speedMin = speed * 0.4; speedMax = speed * 0.8;
        accel = -llFabs(grav) * 0.3;
        omega = <0, 0, 1.8>;
        radius = 0.2;
    } else if (kind == "WAVE") {
        pattern = PSYS_SRC_PATTERN_ANGLE;
        rate = dur / (float)imax(1, count); maxAge = 0.15; burstCount = 1;
        angBegin = 0.0; angEnd = PI;
        speedMin = speed * 0.5; speedMax = speed;
        accel = -llFabs(grav);
        radius = spread * 2.0;
    } else if (kind == "TRAILS") {
        pattern = PSYS_SRC_PATTERN_EXPLODE;
        flags = flags | PSYS_PART_FOLLOW_VELOCITY_MASK;
        rate = 0.06; maxAge = 0.15; burstCount = imax(1, count / 2);
        speedMin = speed * 0.5; speedMax = speed;
        accel = -llFabs(grav);
        radius = spread * 0.5;
    } else if (kind == "SPARKLES") {
        pattern = PSYS_SRC_PATTERN_EXPLODE;
        rate = dur / (float)imax(1, count); maxAge = 0.3; burstCount = 1;
        speedMin = 0.05; speedMax = 0.4;
        accel = -llFabs(grav) * 0.5;
        radius = spread * 2.0;
        size = size * 0.8;
    } else if (kind == "AERIAL") {
        pattern = PSYS_SRC_PATTERN_EXPLODE;
        rate = 0.05; maxAge = 0.1; burstCount = count;
        speedMin = speed * 0.5; speedMax = speed * 1.3;
        accel = -llFabs(grav);
        radius = spread;
    }

    return [
        PSYS_SRC_PATTERN, pattern,
        PSYS_PART_FLAGS, flags,
        PSYS_PART_START_COLOR, rgb,
        PSYS_PART_END_COLOR, endCol,
        PSYS_PART_START_ALPHA, 1.0,
        PSYS_PART_END_ALPHA, 0.0,
        PSYS_PART_START_SCALE, <size, size, 0>,
        PSYS_PART_END_SCALE, <size * 0.25, size * 0.25, 0>,
        PSYS_PART_MAX_AGE, life,
        PSYS_SRC_BURST_RATE, rate,
        PSYS_SRC_BURST_PART_COUNT, burstCount,
        PSYS_SRC_BURST_RADIUS, radius,
        PSYS_SRC_BURST_SPEED_MIN, speedMin,
        PSYS_SRC_BURST_SPEED_MAX, speedMax,
        PSYS_SRC_MAX_AGE, maxAge,
        PSYS_SRC_ACCEL, <0, 0, accel>,
        PSYS_SRC_ANGLE_BEGIN, angBegin,
        PSYS_SRC_ANGLE_END, angEnd,
        PSYS_SRC_OMEGA, omega
    ];
}

fireFx(string kind, vector pos, vector rgb, integer count, float size, float speed, float life, float spread, float grav, float dur) {
    integer nl = llGetListLength(fxLinks);
    if (nl == 0) return;
    integer pick = 0;
    integer found = 0;
    float t = now();
    float best = 1.0e9;
    integer i;
    for (i = 0; i < nl; i++) {
        float busy = llList2Float(fxBusyUntil, i);
        if (!found && busy <= t) { pick = i; found = 1; }
        else if (!found && busy < best) { best = busy; pick = i; }
    }
    integer link = llList2Integer(fxLinks, pick);
    list params = particleParams(kind, rgb, count, size, speed, life, spread, grav, dur);
    llSetLinkPrimitiveParamsFast(link, [PRIM_POSITION, pos]);
    llLinkParticleSystem(link, params);
    // suono: partenza per comete/fontane/cascate, esplosione per gli altri effetti
    if (kind == "COMET" || kind == "FOUNTAIN" || kind == "STARRAIN") {
        if (isSoundKey(sndLaunch)) llTriggerSound(sndLaunch, sndVolume);
    } else if (isSoundKey(sndBurst)) {
        llTriggerSound(sndBurst, sndVolume);
    }
    fxBusyUntil = llListReplaceList(fxBusyUntil, [t + dur + life + 0.8], pick, pick);
}

clearFx() {
    integer i;
    for (i = 0; i < llGetListLength(fxLinks); i++) {
        llLinkParticleSystem(llList2Integer(fxLinks, i), []);
        fxBusyUntil = llListReplaceList(fxBusyUntil, [0.0], i, i);
    }
}

// ---------------------------------------------------------------------
// constellation
hideShape() {
    integer i;
    for (i = 0; i < llGetListLength(primLinks); i++) {
        integer link = llList2Integer(primLinks, i);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [
            PRIM_GLOW, 0, 0.0, PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_FULLBRIGHT, 0, FALSE
        ]);
    }
    shapeActive = 0;
    shapeCount = 0;
    morphActive = 0;
}

list sparkleFor(vector col, float dur) {
    return [
        PSYS_SRC_PATTERN, PSYS_SRC_PATTERN_EXPLODE,
        PSYS_PART_FLAGS, PSYS_PART_INTERP_COLOR_MASK | PSYS_PART_INTERP_SCALE_MASK | PSYS_PART_EMISSIVE_MASK | PSYS_PART_FOLLOW_VELOCITY_MASK,
        PSYS_PART_START_COLOR, col,
        PSYS_PART_END_COLOR, col * 0.5,
        PSYS_PART_START_ALPHA, 1.0,
        PSYS_PART_END_ALPHA, 0.0,
        PSYS_PART_START_SCALE, <0.08, 0.08, 0>,
        PSYS_PART_END_SCALE, <0.01, 0.01, 0>,
        PSYS_PART_MAX_AGE, 0.7,
        PSYS_SRC_BURST_RATE, 1.2,
        PSYS_SRC_BURST_PART_COUNT, 1,
        PSYS_SRC_BURST_RADIUS, 0.12,
        PSYS_SRC_BURST_SPEED_MIN, 0.05,
        PSYS_SRC_BURST_SPEED_MAX, 0.25,
        PSYS_SRC_MAX_AGE, dur,
        PSYS_SRC_ACCEL, <0, 0, -0.4>
    ];
}

integer hexPair(string s, integer pos) {
    string digits = "0123456789ABCDEF";
    integer hi = llSubStringIndex(digits, llGetSubString(s, pos, pos));
    integer lo = llSubStringIndex(digits, llGetSubString(s, pos + 1, pos + 1));
    if (hi < 0) hi = 0;
    if (lo < 0) lo = 0;
    return hi * 16 + lo;
}
vector decodePoint(string bytes, integer i) {
    integer b = i * 10;
    float x = ((float)hexPair(bytes, b) / 254.0) * 2.0 - 1.0;
    float y = ((float)hexPair(bytes, b + 2) / 254.0) * 2.0 - 1.0;
    return <x, y, 0>;
}
vector decodeColor(string bytes, integer i) {
    integer b = i * 10;
    return <(float)hexPair(bytes, b + 4) / 254.0, (float)hexPair(bytes, b + 6) / 254.0, (float)hexPair(bytes, b + 8) / 254.0>;
}

showShape(vector pos, float width, float depth, vector rgb, integer useOrig, string bytes, float dur) {
    integer np = llGetListLength(primLinks);
    if (np == 0) return;
    integer n = llStringLength(bytes) / 10;
    if (n > np) n = np;
    if (n <= 0) return;

    integer i;
    for (i = 0; i < np; i++) {
        integer link = llList2Integer(primLinks, i);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_GLOW, 0, 0.0, PRIM_FULLBRIGHT, 0, FALSE]);
    }
    float half = width * 0.5;
    shapeCols = [];
    for (i = 0; i < n; i++) {
        integer link = llList2Integer(primLinks, i);
        vector p = decodePoint(bytes, i);
        vector col = rgb;
        if (useOrig) col = decodeColor(bytes, i);
        float z = 0.0;
        if (depth > 0.0) z = ((float)(i % 7) / 6.0 - 0.5) * depth;
        vector world = pos + toSl(<p.x * half, p.y * half, z>);
        shapeCols += [col];
        llSetLinkPrimitiveParamsFast(link, [
            PRIM_POSITION, world,
            PRIM_COLOR, 0, col, 1.0,
            PRIM_GLOW, 0, 0.55,
            PRIM_FULLBRIGHT, 0, TRUE
        ]);
        llLinkParticleSystem(link, sparkleFor(col, dur));
    }
    shapeActive = 1;
    shapeCount = n;
    shapeEnd = now() + dur;
    shapeFade = dur * 0.25;
    if (shapeFade > 0.8) shapeFade = 0.8;
    if (shapeFade < 0.2) shapeFade = 0.2;
    morphActive = 0;
}

// ---------------------------------------------------------------------
// morph (trasformazione A -> B)
startMorph(vector pos, float width, vector colA, vector colB, integer origA, integer origB, string bytesA, string bytesB, float dur) {
    integer np = llGetListLength(primLinks);
    if (np == 0) return;
    integer na = llStringLength(bytesA) / 10;
    integer nb = llStringLength(bytesB) / 10;
    if (na <= 0 || nb <= 0) return;
    integer n = np;
    if (na < n) n = na;
    morphA = []; morphB = []; morphColA = []; morphColB = [];
    integer i;
    float half = width * 0.5;
    for (i = 0; i < n; i++) {
        integer ia = (i * na) / n;
        integer ib = (i * nb) / n;
        vector pa = decodePoint(bytesA, ia);
        vector pb = decodePoint(bytesB, ib);
        vector ca = colA;
        vector cb = colB;
        if (origA) ca = decodeColor(bytesA, ia);
        if (origB) cb = decodeColor(bytesB, ib);
        morphA += [<pa.x * half, pa.y * half, 0>];
        morphB += [<pb.x * half, pb.y * half, 0>];
        morphColA += [ca];
        morphColB += [cb];
    }
    morphN = n;
    morphPos = pos;
    morphStart = now();
    morphDur = dur;
    morphActive = 1;
    shapeActive = 0;
    for (i = n; i < np; i++) {
        integer link = llList2Integer(primLinks, i);
        llLinkParticleSystem(link, []);
        llSetLinkPrimitiveParamsFast(link, [PRIM_COLOR, 0, <1, 1, 1>, 0.0, PRIM_GLOW, 0, 0.0]);
    }
    updateMorph(now());
}

updateMorph(float t) {
    if (!morphActive) return;
    float k = (t - morphStart) / morphDur;
    if (k > 1.0) k = 1.0;
    if (k < 0.0) k = 0.0;
    float alpha = 1.0;
    if (k > 0.82) alpha = (1.0 - k) / 0.18;
    if (k < 0.08) alpha = k / 0.08;
    integer i;
    for (i = 0; i < morphN; i++) {
        integer link = llList2Integer(primLinks, i);
        vector a = llList2Vector(morphA, i);
        vector b = llList2Vector(morphB, i);
        vector col = llList2Vector(morphColA, i) * (1.0 - k) + llList2Vector(morphColB, i) * k;
        vector off = a * (1.0 - k) + b * k;
        llSetLinkPrimitiveParamsFast(link, [
            PRIM_POSITION, morphPos + toSl(off),
            PRIM_COLOR, 0, col, alpha,
            PRIM_GLOW, 0, 0.55,
            PRIM_FULLBRIGHT, 0, TRUE
        ]);
    }
    if (k >= 1.0) {
        morphActive = 0;
        shapeActive = 1;
        shapeCount = morphN;
        shapeEnd = t + 0.6;
        shapeFade = 0.6;
        shapeCols = morphColB;
    }
}

// ---------------------------------------------------------------------
// screen (immagini via texture)
hideImg() {
    imgActive = 0;
    if (screenLink >= 0) {
        llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, 0, <1, 1, 1>, 0.0]);
        llLinkParticleSystem(screenLink, []);
    }
}

showImage(vector pos, float width, float rotDeg, vector rgb, float fadeIn, float fadeOut, string uuid, float dur) {
    if (screenLink < 0) return;
    llSetLinkPrimitiveParamsFast(screenLink, [
        PRIM_POSITION, pos,
        PRIM_SIZE, <width, width, 0.02>,
        PRIM_ROTATION, llEuler2Rot(<0, 0, rotDeg * DEG_TO_RAD>),
        PRIM_TEXTURE, 0, uuid, <1, 1, 0>, <0, 0, 0>, 0.0,
        PRIM_COLOR, 0, rgb, 0.0,
        PRIM_FULLBRIGHT, 0, TRUE,
        PRIM_GLOW, 0, 0.25
    ]);
    llLinkParticleSystem(screenLink, []);
    imgActive = 1;
    imgStart = now();
    imgEnd = now() + dur;
    imgIn = fadeIn;
    imgOut = fadeOut;
}

updateImg(float t) {
    if (!imgActive || screenLink < 0) return;
    float a = 1.0;
    if (imgIn > 0.01 && t < imgStart + imgIn) a = (t - imgStart) / imgIn;
    if (imgOut > 0.01 && t > imgEnd - imgOut) a = (imgEnd - t) / imgOut;
    a = clamp01(a);
    llSetLinkPrimitiveParamsFast(screenLink, [PRIM_COLOR, 0, <1, 1, 1>, a]);
    if (t >= imgEnd) hideImg();
}

// ---------------------------------------------------------------------
// command execution
executeLine(string line) {
    list w = llParseString2List(line, [" "], []);
    integer nw = llGetListLength(w);
    if (nw < 2) return;
    string op = llList2String(w, 0);
    vector base = llGetPos();

    if (op == "F" && nw >= 16) {
        string kind = llList2String(w, 2);
        vector off = <(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>;
        vector rgb = <(float)llList2String(w, 6) / 255.0, (float)llList2String(w, 7) / 255.0, (float)llList2String(w, 8) / 255.0>;
        fireFx(kind, base + toSl(off), rgb,
            (integer)llList2String(w, 9), (float)llList2String(w, 10), (float)llList2String(w, 11),
            (float)llList2String(w, 12), (float)llList2String(w, 13), (float)llList2String(w, 14), (float)llList2String(w, 15));
    } else if (op == "S" && nw >= 13) {
        float dur = (float)llList2String(w, 2);
        vector off = <(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>;
        float width = (float)llList2String(w, 6);
        float depth = (float)llList2String(w, 7);
        vector rgb = <(float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0, (float)llList2String(w, 10) / 255.0>;
        integer useOrig = (integer)llList2String(w, 11);
        showShape(base + toSl(off), width, depth, rgb, useOrig, llList2String(w, 12), dur);
    } else if (op == "M" && nw >= 17) {
        float dur = (float)llList2String(w, 2);
        vector off = <(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>;
        float width = (float)llList2String(w, 6);
        vector colA = <(float)llList2String(w, 7) / 255.0, (float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0>;
        vector colB = <(float)llList2String(w, 10) / 255.0, (float)llList2String(w, 11) / 255.0, (float)llList2String(w, 12) / 255.0>;
        startMorph(base + toSl(off), width, colA, colB, (integer)llList2String(w, 13), (integer)llList2String(w, 14), llList2String(w, 15), llList2String(w, 16), dur);
    } else if (op == "I" && nw >= 14) {
        float dur = (float)llList2String(w, 2);
        vector off = <(float)llList2String(w, 3), (float)llList2String(w, 4), (float)llList2String(w, 5)>;
        float width = (float)llList2String(w, 6);
        float rot = (float)llList2String(w, 7);
        vector rgb = <(float)llList2String(w, 8) / 255.0, (float)llList2String(w, 9) / 255.0, (float)llList2String(w, 10) / 255.0>;
        showImage(base + toSl(off), width, rot, rgb, (float)llList2String(w, 11), (float)llList2String(w, 12), llList2String(w, 13), dur);
    } else if (op == "H") {
        string target = llList2String(w, 2);
        if (target == "ALL" || target == "SHAPE") hideShape();
        if (target == "ALL" || target == "IMG") hideImg();
    }
}

// ---------------------------------------------------------------------
stopAll() {
    cueT = [];
    cueL = [];
    showActive = 0;
    showDur = 0;
    lastState = 0;
    hideShape();
    hideImg();
    clearFx();
}

playShow() {
    if (llGetListLength(cueT) == 0) {
        llOwnerSay("ROCKK STYLE: nessuno spettacolo ricevuto. Premi prima INVIA A SECOND LIFE nel programma.");
        return;
    }
    stopAll();
    if (isSoundKey(sndFinale)) llTriggerSound(sndFinale, sndVolume);
    showStart = now();
    showActive = 1;
    lastState = 1;
}

finishFetch() {
    string text = showBuf;
    showBuf = "";
    rxId = "";
    cueT = [];
    cueL = [];
    float maxEnd = 0;
    list lines = llParseString2List(text, ["\n", "\r"], []);
    integer i;
    for (i = 0; i < llGetListLength(lines); i++) {
        string line = llStringTrim(llList2String(lines, i), STRING_TRIM);
        if (line != "" && line != "END") {
            list w = llParseString2List(line, [" "], []);
            string op = llList2String(w, 0);
            float t = (float)llList2String(w, 1);
            float d = 0.0;
            if (op == "F") d = (float)llList2String(w, 15);
            else if (op == "S" || op == "M" || op == "I") d = (float)llList2String(w, 2);
            cueT += t;
            cueL += line;
            if (t + d > maxEnd) maxEnd = t + d;
        }
    }
    showDur = maxEnd + 0.6;
    llOwnerSay("ROCKK STYLE: spettacolo ricevuto (" + (string)llGetListLength(cueT) + " elementi, " + (string)((integer)showDur) + " secondi). Premi PLAY.");
}

// ---------------------------------------------------------------------
default {
    state_entry() {
        setupLinks();
        llSetTimerEvent(0.2);
        startConfig();
        hideShape();
        hideImg();
        askUrl();
    }

    on_rez(integer p) {
        setupLinks();
        askUrl();
    }

    changed(integer change) {
        if (change & (CHANGED_REGION | CHANGED_REGION_START)) {
            httpUrl = "";
            askUrl();
        }
    }

    dataserver(key q, string data) {
        if (q != ncQuery) return;
        if (data == EOF) {
            ready = 1;
            return;
        }
        string line = llStringTrim(data, STRING_TRIM);
        if (llGetSubString(line, 0, 6) == "ROCKK1|") {
            // vecchia stringa con indirizzo server: prendo solo canale e chiave
            list parts = llParseString2List(line, ["|"], []);
            if (llGetListLength(parts) >= 4) {
                chan = llStringTrim(cleanValue(llList2String(parts, 2)), STRING_TRIM);
                token = llStringTrim(cleanValue(llList2String(parts, 3)), STRING_TRIM);
            }
        } else {
            list kv = llParseString2List(line, ["="], []);
            if (llGetListLength(kv) >= 2) {
                string k = llToLower(llStringTrim(llList2String(kv, 0), STRING_TRIM));
                string v = llStringTrim(cleanValue(llList2String(kv, 1)), STRING_TRIM);
                if (k == "channel") chan = v;
                else if (k == "key") token = v;
                else if (k == "sound_burst") sndBurst = v;
                else if (k == "sound_launch") sndLaunch = v;
                else if (k == "sound_finale") sndFinale = v;
                else if (k == "sound_volume") sndVolume = (float)v;
            }
        }
        ncLine++;
        ncQuery = llGetNotecardLine(CONFIG_NOTECARD, ncLine);
    }

    touch_start(integer n) {
        sayString();
    }

    http_request(key id, string method, string body) {
        if (id == reqUrl) {
            reqUrl = NULL_KEY;
            if (method == "URL_REQUEST_GRANTED") {
                httpUrl = body;
                llOwnerSay("ROCKK STYLE: ricevitore pronto. Tocca l'oggetto per la stringa.");
            } else {
                httpUrl = "";
                nextUrlTry = now() + 10.0;
                llOwnerSay("ROCKK STYLE: Second Life non ha dato l'indirizzo. Riprovo tra 10 secondi.");
            }
            return;
        }

        // richiesta di stato (HUD o browser)
        if (method == "GET") {
            string st = "idle";
            if (showActive) st = "playing";
            llHTTPResponse(id, 200, "ROCKK|" + st);
            return;
        }

        string b = llStringTrim(body, STRING_TRIM);
        if (llGetSubString(b, 0, 4) == "SHOW ") {
            // formato: SHOW <id> <indice> <totale> <dati con spazi>
            integer s1 = llSubStringIndex(b, " ");
            string rest = llDeleteSubString(b, 0, s1);
            integer s2 = llSubStringIndex(rest, " ");
            string sid = llGetSubString(rest, 0, s2 - 1);
            rest = llDeleteSubString(rest, 0, s2);
            integer s3 = llSubStringIndex(rest, " ");
            integer idx = (integer)llGetSubString(rest, 0, s3 - 1);
            rest = llDeleteSubString(rest, 0, s3);
            integer s4 = llSubStringIndex(rest, " ");
            integer tot = (integer)llGetSubString(rest, 0, s4 - 1);
            string part = llDeleteSubString(rest, 0, s4);
            if (idx == 1) {
                rxId = sid;
                showBuf = part;
                rxTotal = tot;
                rxNext = 2;
            } else if (sid == rxId && idx == rxNext) {
                showBuf += part;
                rxNext++;
            }
            if (rxId != "" && rxNext > rxTotal) finishFetch();
            llHTTPResponse(id, 200, "OK");
            return;
        }
        if (b == "PLAY") {
            playShow();
            llHTTPResponse(id, 200, "OK");
            return;
        }
        if (b == "STOP" || b == "CLEAR") {
            stopAll();
            if (b == "CLEAR") {
                cueT = [];
                cueL = [];
                llOwnerSay("ROCKK STYLE: spettacolo cancellato.");
            }
            llHTTPResponse(id, 200, "OK");
            return;
        }
        if (b == "PING") {
            llHTTPResponse(id, 200, "PONG");
            return;
        }
        llHTTPResponse(id, 200, "UNKNOWN");
    }

    timer() {
        float t = now();

        // 0) se la notecard non c'era all'avvio, riprova appena compare
        if (!ready && ncQuery == NULL_KEY && llGetInventoryType(CONFIG_NOTECARD) == INVENTORY_NOTECARD) {
            startConfig();
        }

        // 1) assicura l'indirizzo web
        if (httpUrl == "" && reqUrl == NULL_KEY) askUrl();

        // 2) esegui i comandi in scadenza
        if (showActive) {
            float elapsed = t - showStart;
            integer idx = 0;
            while (idx < llGetListLength(cueT)) {
                if (llList2Float(cueT, idx) <= elapsed) {
                    string line = llList2String(cueL, idx);
                    cueT = llDeleteSubList(cueT, idx, idx);
                    cueL = llDeleteSubList(cueL, idx, idx);
                    executeLine(line);
                } else {
                    idx++;
                }
            }
            if (elapsed >= showDur) {
                showActive = 0;
                lastState = 0;
                hideShape();
                hideImg();
            }
        }

        // 3) morph, dissolvenze, schermo
        updateMorph(t);
        updateImg(t);
        if (shapeActive) {
            float left = shapeEnd - t;
            if (left <= 0) {
                hideShape();
            } else if (left < shapeFade && shapeCount > 0) {
                float a = left / shapeFade;
                integer k;
                for (k = 0; k < shapeCount; k++) {
                    vector col = llList2Vector(shapeCols, k);
                    llSetLinkPrimitiveParamsFast(llList2Integer(primLinks, k), [PRIM_COLOR, 0, col, a]);
                }
            }
        }

        // 4) spegni i lanciatori liberi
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
