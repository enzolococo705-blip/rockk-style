// FIRE IN THE SKY - Unpacker Scatola (consegna in Inventario e si chiude/cancella)
string FOLDER_NAME = "FIRE IN THE SKY - RB ROCKK STYLE";
integer AUTO_UNPACK_ON_REZ = TRUE;
integer done = 0;
integer dChan;
integer dLis;
integer isSkip(string nm) {
    return (nm == llGetScriptName() || nm == "box_apply_textures" || nm == "box_sides_ui" || nm == "box_sides_demo" || nm == "box_top_ui" || nm == "ribbon_satin_gold");
}
unpackNow() {
    list items = []; integer isDemo = 0;
    integer tot = llGetInventoryNumber(INVENTORY_ALL); integer i;
    for (i = 0; i < tot; i++) {
        string nm = llGetInventoryName(INVENTORY_ALL, i);
        if (!isSkip(nm)) { items += nm; if (llSubStringIndex(llToUpper(nm), "DEMO") >= 0) isDemo = 1; }
    }
    if (llGetListLength(items) == 0) { llOwnerSay("Scatola vuota: metti dentro la HUD e la Notecard istruzioni."); return; }
    string fn = FOLDER_NAME; if (isDemo) fn += " [DEMO]";
    llGiveInventoryList(llGetOwner(), fn, items);
    llOwnerSay("FIRE IN THE SKY: inviato nell'Inventario nella cartella '" + fn + "'! Indossa la HUD (NON rezzarla a terra).");
    done = 1;
    if (llGetAttached() != 0) llRequestPermissions(llGetOwner(), PERMISSION_ATTACH);
    else llSetTimerEvent(1.2);
}
default {
    state_entry() { llSetClickAction(CLICK_ACTION_TOUCH); }
    on_rez(integer p) {
        done = 0;
        if (AUTO_UNPACK_ON_REZ && llGetAttached() == 0 && llGetOwner() != llGetCreator()) unpackNow();
    }
    touch_start(integer n) {
        if (llDetectedKey(0) != llGetOwner()) return;
        if (llGetOwner() == llGetCreator()) {
            dChan = -820000 - (integer)llFrand(90000.0);
            if (dLis) llListenRemove(dLis);
            dLis = llListen(dChan, "", llGetOwner(), "");
            llDialog(llGetOwner(), "Modalita Creatore:\nVuoi testare l'apertura (invio in Inventario + chiusura scatola)?", ["Apri e Chiudi", "Annulla"], dChan);
            return;
        }
        if (!done) unpackNow();
    }
    listen(integer ch, string nm, key id, string msg) {
        if (ch != dChan || id != llGetOwner()) return;
        llListenRemove(dLis); dLis = 0;
        if (msg == "Apri e Chiudi") unpackNow();
    }
    run_time_permissions(integer perm) { if (perm & PERMISSION_ATTACH) llDetachFromAvatar(); }
    timer() { llSetTimerEvent(0.0); if (done && llGetAttached() == 0) llDie(); }
}