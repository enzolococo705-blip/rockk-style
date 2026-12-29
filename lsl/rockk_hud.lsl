// =====================================================================
//  ROCKK STYLE - FIREWORKS ART CREATOR
//  rockk_hud.lsl  -  HUD di controllo (linkset attaccato allo schermo)
// =====================================================================
//  Costruzione: root prim (questo script) + un prim per ogni pulsante,
//  linkati al root, con questi nomi esatti:
//    BTN_HOME  BTN_FIREWORKS  BTN_TEXT  BTN_IMAGE  BTN_DRAW  BTN_ANIM
//    BTN_COLORS  BTN_EFFECTS  BTN_TIMELINE  BTN_PREVIEW  BTN_PROJECTS
//    BTN_PLAY  BTN_STOP
//  Notecard nel root: "rockk_config" con la stringa data dal ricevitore:
//    ROCKK1|http://.../cap/xxx|canale|chiave
//  PLAY / STOP -> richiesta HTTP al ricevitore (modo diretto).
//  La stringa si copia dal chat quando tocchi il ricevitore in-world.
//  Il testo del root mostra lo stato del ricevitore (online / in onda).
// =====================================================================

string CONFIG_NOTECARD = "rockk_config";

string serverUrl = "";
string channel = "";
string apiKey = "";
string webUrl = "";
integer ready = 0;

integer ncLine = 0;
key ncQuery = NULL_KEY;
key reqStatus = NULL_KEY;
key reqCmd = NULL_KEY;
integer online = 0;
integer playing = 0;
string lastMsg = "";
float nextPoll = 0;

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
    string st = "OFFLINE";
    if (online && playing) st = "IN RIPRODUZIONE";
    else if (online) st = "ONLINE";
    string txt = "ROCKK STYLE\nFIREWORKS ART CREATOR\n" + st + "\nCanale: " + channel;
    if (lastMsg != "") txt += "\n" + lastMsg;
    llSetText(txt, <1.0, 0.84, 0.36>, 1.0);
}

pollStatus() {
    if (ready == 0 || reqStatus != NULL_KEY) return;
    if (llGetTime() < nextPoll) return;
    reqStatus = llHTTPRequest(serverUrl, [HTTP_METHOD, "GET", HTTP_BODY_MAXLENGTH, 512, HTTP_VERIFY_CERT, TRUE], "");
}

sendCommand(string action) {
    if (ready == 0) { lastMsg = "Config mancante"; updateText(); return; }
    reqCmd = llHTTPRequest(serverUrl,
        [HTTP_METHOD, "POST", HTTP_MIMETYPE, "text/plain", HTTP_BODY_MAXLENGTH, 512, HTTP_VERIFY_CERT, TRUE], action);
    lastMsg = action + " inviato...";
    updateText();
}

openWeb(string section) {
    if (webUrl == "") { lastMsg = "web non configurato"; updateText(); return; }
    string url = webUrl;
    if (section != "" && section != "home") url += "?sec=" + section;
    llLoadURL(llGetOwner(), "ROCKK STYLE Web Creator - " + section, url);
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

integer isValidUrl(string u) {
    if (llGetSubString(u, 0, 7) == "https://") return 1;
    if (llGetSubString(u, 0, 6) == "http://") return 1;
    return 0;
}

default {
    state_entry() {
        llSetTimerEvent(2.5);
        ncLine = 0;
        ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0);
        updateText();
    }

    on_rez(integer p) {
        llSetTimerEvent(2.5);
        pollStatus();
    }

    dataserver(key q, string data) {
        if (q != ncQuery) return;
        if (data == EOF) {
            while (llStringLength(serverUrl) > 8 && llGetSubString(serverUrl, -1, -1) == "/") {
                serverUrl = llDeleteSubString(serverUrl, -1, -1);
            }
            if (isValidUrl(serverUrl)) {
                ready = 1;
                lastMsg = "";
                pollStatus();
            } else {
                ready = 0;
                ncQuery = NULL_KEY;
                lastMsg = "server non valido: " + serverUrl;
            }
            updateText();
            return;
        }
        string line = llStringTrim(data, STRING_TRIM);
        if (llGetSubString(line, 0, 6) == "ROCKK1|") {
            // Formato stringa unica copiata dal programma PC:
            // ROCKK1|server|canale|chiave|web
            list parts = llParseString2List(line, ["|"], []);
            if (llGetListLength(parts) >= 4) {
                serverUrl = llStringTrim(cleanValue(llList2String(parts, 1)), STRING_TRIM);
                channel = llStringTrim(cleanValue(llList2String(parts, 2)), STRING_TRIM);
                apiKey = llStringTrim(cleanValue(llList2String(parts, 3)), STRING_TRIM);
                webUrl = "";
                if (llGetListLength(parts) >= 5) webUrl = llStringTrim(cleanValue(llList2String(parts, 4)), STRING_TRIM);
                if (webUrl == "" && serverUrl != "") webUrl = serverUrl + "/";
            }
        } else {
            list kv = llParseString2List(line, ["="], []);
            if (llGetListLength(kv) >= 2) {
                string k = llToLower(llStringTrim(llList2String(kv, 0), STRING_TRIM));
                string v = llStringTrim(cleanValue(llList2String(kv, 1)), STRING_TRIM);
                if (k == "server") serverUrl = v;
                else if (k == "channel") channel = v;
                else if (k == "key") apiKey = v;
                else if (k == "web") webUrl = v;
            }
        }
        ncLine++;
        ncQuery = llGetNotecardLine(CONFIG_NOTECARD, ncLine);
        updateText();
    }

    http_response(key id, integer status, list meta, string body) {
        if (id == reqStatus) {
            reqStatus = NULL_KEY;
            if (status == 200) {
                // risposta del ricevitore: ROCKK|playing oppure ROCKK|idle
                online = 1;
                playing = (llSubStringIndex(body, "playing") >= 0);
                nextPoll = llGetTime() + 3.0;
            } else {
                online = 0;
                playing = 0;
                // il ricevitore non risponde: rallenta per non inondare Second Life
                nextPoll = llGetTime() + 8.0;
            }
            updateText();
        } else if (id == reqCmd) {
            reqCmd = NULL_KEY;
            if (status == 200) {
                lastMsg = "";
            } else {
                lastMsg = "Ricevitore non risponde: controlla che sia acceso";
            }
            updateText();
        }
    }

    touch_start(integer n) {
        integer link = llDetectedLinkNumber(0);
        string nm = llGetLinkName(link);
        if (nm == "BTN_PLAY") {
            sendCommand("PLAY");
        } else if (nm == "BTN_STOP") {
            sendCommand("STOP");
        } else {
            integer idx = llListFindList(SECTIONS, [nm]);
            if (idx >= 0) {
                openWeb(llList2String(SECTIONS, idx + 1));
            } else if (link == 1) {
                openWeb("home");
            }
        }
    }

    timer() {
        if (ready) pollStatus();
        else if (ncQuery == NULL_KEY && llGetInventoryType(CONFIG_NOTECARD) == INVENTORY_NOTECARD) {
            ncLine = 0;
            ncQuery = llGetNotecardLine(CONFIG_NOTECARD, 0);
        }
        updateText();
    }
}
