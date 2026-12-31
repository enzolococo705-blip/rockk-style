// FIRE IN THE SKY v5.2 - rockk_receiver.lsl (Bilingual IT/EN + HTTP + S+ + Sky HUD)
string CONFIG_NOTECARD = "rockk_config";
string rxSPlus = "";
string chan = "rockk-demo";
string token = "rockk-demo-key";
string httpUrl = "";
key reqUrl = NULL_KEY;
key ncQuery = NULL_KEY;
integer ncLine = 0;
float nextUrlTry = 0;
integer hudChan = 0;
integer hudListen = 0;
string rxId = "";
string showBuf = "";
integer rxNext = 1;
integer rxTotal = 1;
integer rxOverflow = 0;
list cueT = [];
list cueL = [];
float showStart = 0;
float showDur = 0;
integer showActive = 0;
integer langIt = -1;
float now() { return llGetTime(); }
integer isIt() { if (langIt == 0 || langIt == 1) return langIt; return (llGetAgentLanguage(llGetOwner()) == "it"); }
string tr(string it, string en) { if (isIt()) return it; return en; }
string cleanValue(string s) {
    string out = ""; string bad = "\"`' "; integer i; integer n = llStringLength(s);
    for (i = 0; i < n; i++) { string c = llGetSubString(s, i, i); if (llSubStringIndex(bad, c) < 0) out += c; }
    return out;
}
startConfig() { if (llGetInventoryType(CONFIG_NOTECARD) != INVENTORY_NOTECARD) return; ncLine = 0; ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0); }
askUrl() { if (reqUrl != NULL_KEY || now() < nextUrlTry) return; reqUrl = llRequestURL(); }
sayString() {
    if (httpUrl == "") { llOwnerSay(tr("FIRE IN THE SKY: indirizzo non ancora pronto. Attendi 2 secondi.", "FIRE IN THE SKY: address not ready yet. Wait 2 seconds.")); return; }
    llOwnerSay("FIRE IN THE SKY (mem " + (string)llGetUsedMemory() + "/" + (string)llGetMemoryLimit() + "):\nROCKK1|" + httpUrl + "|" + chan + "|" + token);
}
stopAll() { showActive = 0; llMessageLinked(LINK_THIS, 10, "STOP", ""); }
playShow() {
    if (llGetListLength(cueT) == 0) { llOwnerSay(tr("FIRE IN THE SKY: nessuno spettacolo ricevuto. Premi prima TRASMETTI IN SL.", "FIRE IN THE SKY: no show received yet. Send a show from the Dashboard first.")); return; }
    stopAll(); llMessageLinked(LINK_THIS, 11, "", ""); showStart = now(); showActive = 1;
    llOwnerSay(tr("FIRE IN THE SKY: avvio spettacolo (" + (string)llGetListLength(cueT) + " elementi).", "FIRE IN THE SKY: starting show (" + (string)llGetListLength(cueT) + " cues)."));
}
loadHudShow(string kind) {
    stopAll(); cueT = []; cueL = [];
    if (kind == "MULTICOLOR") {
        cueT = [0.0, 0.35, 0.7];
        cueL = ["F 0 BURST 0 0 0 255 214 92 36 0.5 9 1.6 0.6 3 1.2", "F 0.35 BURST 1 1 0 255 90 150 36 0.5 9 1.6 0.6 3 1.2", "F 0.7 BURST -1 1 0 90 216 255 36 0.5 9 1.6 0.6 3 1.2"];
        showDur = 2.6;
    } else {
        cueT = [0.0, 0.7, 1.5, 2.3, 3.2, 4.4];
        cueL = ["F 0 FOUNTAIN 0 0 0 255 214 92 36 0.4 9 1.5 0.3 3 1.4", "F 0.7 RING 0 2 0 90 216 255 40 0.5 10 1.6 0.5 3 1.2", "F 1.5 BURST -3 3 0 255 80 140 42 0.55 10 1.7 0.7 3 1.2", "F 2.3 BURST 3 3 0 180 110 255 42 0.55 10 1.7 0.7 3 1.2", "F 3.2 SPIRAL 0 2 0 80 245 190 44 0.45 9 1.6 0.5 2 1.6", "F 4.4 AERIAL 0 4 0 255 214 92 56 0.65 12 2.0 0.9 3 1.4"];
        showDur = 6.5;
    }
    llMessageLinked(LINK_THIS, 11, "", ""); showStart = now(); showActive = 1;
}addCueLine(string line) {
    line = llStringTrim(line, STRING_TRIM);
    if (line == "") return;
    if (line == "END") { rxSPlus = ""; return; }
    if (llGetMemoryLimit() >= 32768 && llGetUsedMemory() > 58000) {
        if (rxOverflow == 0) { rxOverflow = 1; llOwnerSay(tr("FIRE IN THE SKY ATTENZIONE: memoria receiver piena, troncato.", "FIRE IN THE SKY WARNING: receiver memory full, truncated.")); }
        return;
    }
    list w = llParseString2List(line, [" "], []);
    string op = llList2String(w, 0);
    if (op == "S+") { if (llStringLength(rxSPlus) < 4000) rxSPlus += llDeleteSubString(line, 0, 2); return; }
    if (op == "S" && rxSPlus != "" && llGetListLength(w) >= 13) { w = llListReplaceList(w, [rxSPlus + llList2String(w, 12)], 12, 12); line = llDumpList2String(w, " "); rxSPlus = ""; }
    float t = (float)llList2String(w, 1); float d = 0.0;
    if (op == "F") d = (float)llList2String(w, 15);
    else if (op == "S" || op == "M" || op == "I") d = (float)llList2String(w, 2);
    cueT += t; cueL += line;
    if (t + d > showDur) showDur = t + d;
}
consumeShowBuf(integer flushAll) {
    integer nl = llSubStringIndex(showBuf, "\n");
    while (nl >= 0) {
        if (nl == 0) showBuf = llDeleteSubString(showBuf, 0, 0);
        else { string line = llGetSubString(showBuf, 0, nl - 1); showBuf = llDeleteSubString(showBuf, 0, nl); addCueLine(line); }
        nl = llSubStringIndex(showBuf, "\n");
    }
    if (flushAll && showBuf != "") { addCueLine(showBuf); showBuf = ""; }
}
initHudLink(integer p) {
    if (p >= 0) return;
    hudChan = p;
    if (hudListen) llListenRemove(hudListen);
    hudListen = llListen(hudChan, "", NULL_KEY, "");
    vector target = llGetPos() + <0.0, 0.0, 25.0>;
    if (target.z > 4090.0) target.z = 4090.0;
    llSetRegionPos(target);
    llRegionSayTo(llGetOwner(), hudChan, "READY|" + httpUrl);
    llOwnerSay(tr("FIRE IN THE SKY: ricevitore salito in cielo a " + (string)((integer)target.z) + " m!", "FIRE IN THE SKY: receiver moved to sky at " + (string)((integer)target.z) + " m!"));
}
default {
    state_entry() {
        llOwnerSay(tr("FIRE IN THE SKY v5.2 receiver pronto (mem ", "FIRE IN THE SKY v5.2 receiver ready (mem ") + (string)llGetUsedMemory() + "/" + (string)llGetMemoryLimit() + ")");
        if (llGetMemoryLimit() < 32768) llOwnerSay(tr("ERRORE: attiva MONO in basso in rockk_receiver!", "ERROR: enable MONO at the bottom of rockk_receiver!"));
        if (llGetInventoryNumber(INVENTORY_SCRIPT) < 2) llOwnerSay(tr("ATTENZIONE: aggiungi anche rockk_engine nello stesso oggetto!", "WARNING: also add rockk_engine in the same object!"));
        llSetTimerEvent(0.2); startConfig(); askUrl();
    }
    on_rez(integer p) { askUrl(); initHudLink(p); }
    changed(integer change) { if (change & CHANGED_INVENTORY) startConfig(); if (change & (CHANGED_REGION | CHANGED_REGION_START)) { httpUrl = ""; askUrl(); } }
    dataserver(key q, string data) {
        if (q != ncQuery) return;
        if (data == EOF) { ncQuery = NULL_KEY; return; }
        string line = llStringTrim(data, STRING_TRIM);
        if (llGetSubString(line, 0, 6) == "ROCKK1|") {
            list parts = llParseString2List(line, ["|"], []);
            if (llGetListLength(parts) >= 4) { chan = llStringTrim(cleanValue(llList2String(parts, 2)), STRING_TRIM); token = llStringTrim(cleanValue(llList2String(parts, 3)), STRING_TRIM); }
        } else {
            list kv = llParseString2List(line, ["="], []);
            if (llGetListLength(kv) >= 2) { string k = llToLower(llStringTrim(llList2String(kv, 0), STRING_TRIM)); string v = llStringTrim(cleanValue(llList2String(kv, 1)), STRING_TRIM); if (k == "channel") chan = v; else if (k == "key") token = v; }
        }
        ncLine++; ncQuery = llGetNotecardLine(CONFIG_NOTECARD, ncLine);
    }
    touch_start(integer n) { sayString(); }    listen(integer ch, string name, key id, string msg) {
        if (ch != hudChan || llGetOwnerKey(id) != llGetOwner()) return;
        if (llGetSubString(msg, 0, 4) == "LANG|") { langIt = (llDeleteSubString(msg, 0, 4) == "it"); return; }
        if (llGetSubString(msg, 0, 2) == "FX|") {
            string k = llDeleteSubString(msg, 0, 2);
            if (k == "MULTICOLOR") loadHudShow("MULTICOLOR");
            else llMessageLinked(LINK_THIS, 1, "F 0 " + k + " 0 0 0 255 214 92 40 0.5 9 1.6 0.6 3 1.4", "");
        } else if (msg == "FINALE") loadHudShow("FINALE");
        else if (msg == "PLAY") playShow();
        else if (msg == "STOP") stopAll();
        else if (msg == "SAY") sayString(); else if (msg == "URL" && httpUrl != "") llRegionSayTo(llGetOwner(), hudChan, "URL|" + httpUrl);
        else if (msg == "DIE") { stopAll(); llDie(); }
        else if (llGetSubString(msg, 0, 4) == "MOVE|") {
            float dz = (float)llDeleteSubString(msg, 0, 4);
            vector t = llGetPos() + <0.0, 0.0, dz>;
            if (t.z < 2.0) t.z = 2.0; if (t.z > 4090.0) t.z = 4090.0;
            llSetRegionPos(t);
            llOwnerSay(tr("FIRE IN THE SKY: altezza in cielo = ", "FIRE IN THE SKY: sky height = ") + (string)((integer)t.z) + " m.");
        }
    }
    http_request(key id, string method, string body) {
        if (id == reqUrl) {
            reqUrl = NULL_KEY;
            if (method == "URL_REQUEST_GRANTED") {
                httpUrl = body;
                if (hudChan < 0) llRegionSayTo(llGetOwner(), hudChan, "URL|" + httpUrl);
                else llOwnerSay(tr("FIRE IN THE SKY: ricevitore pronto. Tocca l'oggetto per la stringa.", "FIRE IN THE SKY: receiver ready. Touch object for link string."));
            } else { httpUrl = ""; nextUrlTry = now() + 10.0; }
            return;
        }
        if (method == "GET") { string st = "idle"; if (showActive) st = "playing"; llHTTPResponse(id, 200, "ROCKK|" + st); return; }
        if (llGetSubString(body, 0, 4) == "EXEC ") { string chunk = llDeleteSubString(body, 0, 4); list el = llParseString2List(chunk, ["\n", "\r"], []); integer ei; for (ei = 0; ei < llGetListLength(el); ei++) { string ln = llStringTrim(llList2String(el, ei), STRING_TRIM); if (ln != "" && ln != "END") llMessageLinked(LINK_THIS, 1, ln, ""); } llHTTPResponse(id, 200, "OK"); return; }
        if (llGetSubString(body, 0, 4) == "SHOW ") {
            string rest = llDeleteSubString(body, 0, 4);
            integer s2 = llSubStringIndex(rest, " "); if (s2 < 0) { llHTTPResponse(id, 400, "BAD SHOW"); return; }
            string sid = llGetSubString(rest, 0, s2 - 1); rest = llDeleteSubString(rest, 0, s2);
            integer s3 = llSubStringIndex(rest, " "); if (s3 < 0) { llHTTPResponse(id, 400, "BAD SHOW"); return; }
            integer idx = (integer)llGetSubString(rest, 0, s3 - 1); rest = llDeleteSubString(rest, 0, s3);
            integer s4 = llSubStringIndex(rest, " "); if (s4 < 0) { llHTTPResponse(id, 400, "BAD SHOW"); return; }
            integer tot = (integer)llGetSubString(rest, 0, s4 - 1); string part = llDeleteSubString(rest, 0, s4); rest = "";
            if (idx == 1) {
                if (llGetMemoryLimit() < 32768) llOwnerSay(tr("ERRORE: attiva MONO in rockk_receiver!", "ERROR: enable MONO in rockk_receiver!"));
                stopAll(); cueT = []; cueL = []; showDur = 0.0; rxId = sid; rxTotal = tot; rxNext = 2; rxOverflow = 0;
                showBuf = part; part = ""; consumeShowBuf(0);
            } else if (sid == rxId && idx == rxNext) { showBuf += part; part = ""; rxNext++; consumeShowBuf(0); }
            if (rxId != "" && rxNext > rxTotal) {
                consumeShowBuf(1); rxId = ""; showBuf = ""; showDur += 0.6;
                llOwnerSay(tr("FIRE IN THE SKY: spettacolo ricevuto (" + (string)llGetListLength(cueT) + " elementi, " + (string)((integer)showDur) + " s).", "FIRE IN THE SKY: show received (" + (string)llGetListLength(cueT) + " cues, " + (string)((integer)showDur) + " s)."));
            }
            llHTTPResponse(id, 200, "OK"); return;
        }
        string b = llStringTrim(body, STRING_TRIM);
        if (b == "PLAY") { playShow(); llHTTPResponse(id, 200, "OK"); return; }
        if (b == "STOP" || b == "CLEAR") { stopAll(); if (b == "CLEAR") { cueT = []; cueL = []; showDur = 0; llOwnerSay(tr("FIRE IN THE SKY: spettacolo cancellato.", "FIRE IN THE SKY: show cleared.")); } llHTTPResponse(id, 200, "OK"); return; }
        if (b == "PING") { llHTTPResponse(id, 200, "PONG"); return; }
        if (llGetSubString(b, 0, 4) == "MOVE ") { list mv = llParseString2List(llDeleteSubString(b, 0, 4), [" "], []); if (llGetListLength(mv) >= 3) { vector np = llGetPos() + <(float)llList2String(mv, 0), (float)llList2String(mv, 2), (float)llList2String(mv, 1)>; if (np.x < 2.0) np.x = 2.0; if (np.x > 254.0) np.x = 254.0; if (np.y < 2.0) np.y = 2.0; if (np.y > 254.0) np.y = 254.0; if (np.z < 2.0) np.z = 2.0; if (np.z > 4090.0) np.z = 4090.0; llSetRegionPos(np); llHTTPResponse(id, 200, "MOVED|" + (string)np); return; } }
        llHTTPResponse(id, 200, "UNKNOWN");
    }
    timer() {
        if (httpUrl == "" && reqUrl == NULL_KEY) askUrl();
        if (showActive) {
            float elapsed = now() - showStart; integer idx = 0;
            while (idx < llGetListLength(cueT)) {
                if (llList2Float(cueT, idx) <= elapsed) { string line = llList2String(cueL, idx); cueT = llDeleteSubList(cueT, idx, idx); cueL = llDeleteSubList(cueL, idx, idx); llMessageLinked(LINK_THIS, 1, line, ""); }
                else idx++;
            }
            if (elapsed >= showDur) { showActive = 0; llMessageLinked(LINK_THIS, 10, "END", ""); }
        }
    }
}