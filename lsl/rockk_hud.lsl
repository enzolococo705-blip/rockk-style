// =====================================================================
//  ROCKK STYLE v6 - rockk_hud.lsl (anti-5XX + fuochi in cielo)
// =====================================================================

string CONFIG_NOTECARD = "rockk_config";

string serverUrl = "";
string channel = "rockk-demo";
string webUrl = "";
integer ready = 0;
integer pollEnabled = 0;
integer httpErrCount = 0;

integer ncLine = 0;
key ncQuery = NULL_KEY;
key reqStatus = NULL_KEY;
key reqCmd = NULL_KEY;
integer online = 0;
integer playing = 0;
string lastMsg = "";
float nextPoll = 0;

integer skyChan = 0;
integer skyListen = 0;
key skyObj = NULL_KEY;
integer skyReady = 0;
string queuedCmd = "";
float rezTimeout = 0.0;

integer dlgChan = 0;
integer dlgListen = 0;

list SECTIONS = [
    "BTN_HOME", "home",
    "BTN_FIREWORKS", "fireworks",
    "BTN_TEXT", "text",
    "BTN_IMAGE", "image",
    "BTN_DRAW", "draw",
    "BTN_ANIM", "animate",
    "BTN_COLORS", "colors",
    "BTN_EFFECTS", "effects",
    "BTN_TIMELINE", "timeline",
    "BTN_PREVIEW", "preview",
    "BTN_PROJECTS", "projects"
];

updateText() {
    string st = "PRONTO (tocca)";
    if (skyObj != NULL_KEY && llKey2Name(skyObj) != "") {
        if (skyReady) st = "CIELO PRONTO (+15m)";
        else st = "INVIO IN CIELO...";
    } else if (online && playing) {
        st = "IN RIPRODUZIONE";
    } else if (online) {
        st = "ONLINE";
    }
    string txt = "ROCKK STYLE HUD\n" + st;
    if (lastMsg != "") txt += "\n" + lastMsg;
    llSetText(txt, <1.0, 0.84, 0.36>, 1.0);
}

showMenu() {
    if (dlgListen) llListenRemove(dlgListen);
    dlgChan = -900000 - (integer)llFrand(500000.0);
    dlgListen = llListen(dlgChan, "", llGetOwner(), "");
    llDialog(llGetOwner(),
        "ROCKK STYLE - Fuochi in cielo\nScegli un effetto o un comando:",
        [
            "Esplosione", "Multicolore", "Anello",
            "Spirale", "Fontana", "Pioggia",
            "Finale HUD", "Dashboard", "STOP",
            "+10m Alto", "Link PC", "Togli Cielo"
        ],
        dlgChan
    );
}

launchOrSend(string cmd) {
    lastMsg = "";
    if (skyObj != NULL_KEY && llKey2Name(skyObj) != "" && skyReady) {
        llRegionSayTo(skyObj, skyChan, cmd);
        updateText();
        return;
    }
    if (llGetInventoryNumber(INVENTORY_OBJECT) > 0) {
        if (skyObj == NULL_KEY || llKey2Name(skyObj) == "") {
            skyChan = -1000000 - (integer)llFrand(8000000.0);
            if (skyListen) llListenRemove(skyListen);
            skyListen = llListen(skyChan, "", NULL_KEY, "");
            skyObj = NULL_KEY;
            skyReady = 0;
            queuedCmd = cmd;
            rezTimeout = llGetTime() + 8.0;
            string objName = llGetInventoryName(INVENTORY_OBJECT, 0);
            llRezAtRoot(objName, llGetPos() + <0.0, 0.0, 2.0>, ZERO_VECTOR, ZERO_ROTATION, skyChan);
            llOwnerSay("ROCKK HUD: mando " + objName + " in cielo (+15m)...");
            updateText();
            return;
        }
        queuedCmd = cmd;
        return;
    }
    if (ready && (cmd == "PLAY" || cmd == "STOP")) {
        reqCmd = llHTTPRequest(serverUrl, [HTTP_METHOD, "POST", HTTP_MIMETYPE, "text/plain", HTTP_BODY_MAXLENGTH, 512, HTTP_VERIFY_CERT, TRUE], cmd);
        lastMsg = cmd + " inviato...";
        updateText();
        return;
    }
    llOwnerSay("ROCKK HUD: metti l'oggetto Ricevitore dentro il contenuto di questa HUD!");
}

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

integer isValidUrl(string u) {
    if (llSubStringIndex(u, "127.0.0.1") >= 0 || llSubStringIndex(u, "localhost") >= 0) return 0;
    return (llGetSubString(u, 0, 7) == "https://" || llGetSubString(u, 0, 6) == "http://");
}

startConfig() {
    serverUrl = "";
    webUrl = "";
    ready = 0;
    pollEnabled = 0;
    httpErrCount = 0;
    if (llGetInventoryType(CONFIG_NOTECARD) != INVENTORY_NOTECARD) return;
    ncLine = 0;
    ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0);
}

pollStatus() {
    if (llGetInventoryNumber(INVENTORY_OBJECT) > 0) return;
    if (!pollEnabled || ready == 0 || reqStatus != NULL_KEY || llGetTime() < nextPoll) return;
    reqStatus = llHTTPRequest(serverUrl, [HTTP_METHOD, "GET", HTTP_BODY_MAXLENGTH, 512, HTTP_VERIFY_CERT, TRUE], "");
}

openWeb(string section) {
    if (webUrl == "") webUrl = "http://127.0.0.1:8080";
    string url = webUrl;
    if (section != "" && section != "home") url += "?sec=" + section;
    llLoadURL(llGetOwner(), "ROCKK STYLE Web Creator - " + section, url);
}

default {
    state_entry() {
        if (llGetMemoryLimit() < 32768) llOwnerSay("ATTENZIONE: attiva MONO in basso in rockk_hud!"); llPreloadSound("562e9953-25eb-9e8f-607e-da1774103abf"); llPreloadSound("431a8260-e280-2055-6c7b-a6f58d7d034b"); llPreloadSound("497544bc-e876-3833-e61f-65a1b931e0a6"); llPreloadSound("cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa"); llListen(-774422, "", NULL_KEY, "");
        llSetTimerEvent(2.5);
        startConfig();
        updateText();
    }

    on_rez(integer p) {
        llSetTimerEvent(2.5);
        updateText();
    }

    changed(integer change) {
        if (change & CHANGED_INVENTORY) startConfig();
    }

    object_rez(key id) {
        skyObj = id;
        updateText();
    }

    dataserver(key q, string data) {
        if (q != ncQuery) return;
        if (data == EOF) {
            ncQuery = NULL_KEY;
            while (llStringLength(serverUrl) > 8 && llGetSubString(serverUrl, -1, -1) == "/") {
                serverUrl = llDeleteSubString(serverUrl, -1, -1);
            }
            ready = isValidUrl(serverUrl);
            if (ready && llGetInventoryNumber(INVENTORY_OBJECT) == 0) {
                pollEnabled = 1;
                pollStatus();
            } else {
                pollEnabled = 0;
            }
            updateText();
            return;
        }
        string line = llStringTrim(data, STRING_TRIM);
        if (llGetSubString(line, 0, 6) == "ROCKK1|") {
            list parts = llParseString2List(line, ["|"], []);
            if (llGetListLength(parts) >= 4) {
                serverUrl = llStringTrim(cleanValue(llList2String(parts, 1)), STRING_TRIM);
                channel = llStringTrim(cleanValue(llList2String(parts, 2)), STRING_TRIM);
                if (llGetListLength(parts) >= 5) webUrl = llStringTrim(cleanValue(llList2String(parts, 4)), STRING_TRIM);
            }
        } else {
            list kv = llParseString2List(line, ["="], []);
            if (llGetListLength(kv) >= 2) {
                string k = llToLower(llStringTrim(llList2String(kv, 0), STRING_TRIM));
                string v = llStringTrim(cleanValue(llList2String(kv, 1)), STRING_TRIM);
                if (k == "server") serverUrl = v;
                else if (k == "channel") channel = v;
                else if (k == "web") webUrl = v;
            }
        }
        ncLine++;
        ncQuery = llGetNotecardLine(CONFIG_NOTECARD, ncLine);
    }

    http_response(key id, integer status, list meta, string body) {
        if (id == reqStatus) {
            reqStatus = NULL_KEY;
            if (status == 200) {
                httpErrCount = 0;
                online = 1;
                playing = (llSubStringIndex(body, "playing") >= 0);
                nextPoll = llGetTime() + 4.0;
            } else {
                httpErrCount++;
                online = 0;
                playing = 0;
                if (httpErrCount >= 2) {
                    pollEnabled = 0;
                    lastMsg = "HTTP offline (usa menu)";
                } else {
                    nextPoll = llGetTime() + 30.0;
                }
            }
            updateText();
        } else if (id == reqCmd) {
            reqCmd = NULL_KEY;
            if (status == 200) lastMsg = "";
            else lastMsg = "Ricevitore offline";
            updateText();
        }
    }

    listen(integer ch, string name, key id, string msg) {
        if (ch == -774422 && llGetOwnerKey(id) == llGetOwner()) { if (llGetSubString(msg, 0, 3) == "SFX|") { string pl = llDeleteSubString(msg, 0, 3); integer sp = llSubStringIndex(pl, "|"); string su = pl; if (sp >= 0) su = llGetSubString(pl, 0, sp - 1); if (llStringLength(su) >= 32) llTriggerSound(su, 1.0); } return; } if (ch == skyChan && llGetOwnerKey(id) == llGetOwner()) {
            if (llGetSubString(msg, 0, 3) == "SFX|") { string pl = llDeleteSubString(msg, 0, 3); integer sp = llSubStringIndex(pl, "|"); string su = pl; float sv = 1.0; if (sp >= 0) { su = llGetSubString(pl, 0, sp - 1); sv = (float)llDeleteSubString(pl, 0, sp); } if (llStringLength(su) >= 32) llTriggerSound(su, sv); } else if (llGetSubString(msg, 0, 5) == "READY|" || llGetSubString(msg, 0, 3) == "URL|") {
                skyObj = id;
                skyReady = 1;
                rezTimeout = 0.0;
                if (queuedCmd != "") {
                    string c = queuedCmd;
                    queuedCmd = "";
                    llRegionSayTo(skyObj, skyChan, c);
                }
                updateText();
            }
            return;
        }
        if (ch == dlgChan && id == llGetOwner()) {
            if (msg == "Esplosione") { launchOrSend("FX|BURST"); showMenu(); }
            else if (msg == "Multicolore") { launchOrSend("FX|MULTICOLOR"); showMenu(); }
            else if (msg == "Anello") { launchOrSend("FX|RING"); showMenu(); }
            else if (msg == "Spirale") { launchOrSend("FX|SPIRAL"); showMenu(); }
            else if (msg == "Fontana") { launchOrSend("FX|FOUNTAIN"); showMenu(); }
            else if (msg == "Pioggia") { launchOrSend("FX|STARRAIN"); showMenu(); }
            else if (msg == "Finale HUD") { launchOrSend("FINALE"); }
            else if (msg == "Dashboard") { openWeb("home"); }
            else if (msg == "STOP") { launchOrSend("STOP"); }
            else if (msg == "+10m Alto") { if (skyObj != NULL_KEY && llKey2Name(skyObj) != "") { list det = llGetObjectDetails(skyObj, [OBJECT_POS]); if (llGetListLength(det) > 0) launchOrSend("POS|" + (string)(llList2Vector(det, 0) + <0.0, 0.0, 10.0>)); } else launchOrSend("FX|BURST"); showMenu(); }
            else if (msg == "Link PC") { launchOrSend("SAY"); }
            else if (msg == "Togli Cielo") {
                if (skyObj != NULL_KEY && llKey2Name(skyObj) != "") llRegionSayTo(skyObj, skyChan, "DIE");
                skyObj = NULL_KEY; skyReady = 0; queuedCmd = ""; rezTimeout = 0.0;
                updateText();
            }
        }
    }

    touch_start(integer n) {
        integer link = llDetectedLinkNumber(0);
        string nm = llGetLinkName(link);
        if (nm == "BTN_PLAY") launchOrSend("PLAY");
        else if (nm == "BTN_STOP") launchOrSend("STOP");
        else if (nm == "BTN_EFFECTS") launchOrSend("FX|RING");
        else if (nm == "BTN_COLORS") launchOrSend("FX|MULTICOLOR"); else if (nm == "BTN_DASHBOARD" || nm == "BTN_WEB") openWeb("home");
        else if (nm == "BTN_FIREWORKS" || nm == "BTN_HOME" || link == 1) showMenu();
        else {
            integer idx = llListFindList(SECTIONS, [nm]);
            if (idx >= 0) openWeb(llList2String(SECTIONS, idx + 1));
            else showMenu();
        }
    }

    timer() {
        if (rezTimeout > 0.0 && llGetTime() > rezTimeout && !skyReady) {
            rezTimeout = 0.0;
            queuedCmd = "";
            llOwnerSay("ROCKK HUD: il ricevitore non risponde. Controlla che su questa land sia consentito rezzare oggetti.");
        }
        if (skyObj != NULL_KEY && llKey2Name(skyObj) == "") {
            skyObj = NULL_KEY;
            skyReady = 0;
            updateText();
        }
        if (skyObj != NULL_KEY && skyReady) llRegionSayTo(skyObj, skyChan, "PING"); if (ready && pollEnabled) pollStatus();
    }
}