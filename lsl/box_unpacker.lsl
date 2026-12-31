// FIRE IN THE SKY - Unpacker automatico (zero pulsanti: scarica in Inventario e svanisce)
string FOLDER_NAME = "FIRE IN THE SKY - RB ROCKK STYLE";
integer done = 0;
integer fadeStep = 0;
integer isSkip(string nm) {
    return (nm == llGetScriptName() || nm == "box_apply_textures" || nm == "box_sides_ui" || nm == "box_sides_demo" || nm == "box_top_ui" || nm == "ribbon_satin_gold");
}
unpackNow() {
    if (done) return;
    list items = []; integer isDemo = 0;
    integer tot = llGetInventoryNumber(INVENTORY_ALL); integer i;
    for (i = 0; i < tot; i++) {
        string nm = llGetInventoryName(INVENTORY_ALL, i);
        if (!isSkip(nm)) { items += nm; if (llSubStringIndex(llToUpper(nm), "DEMO") >= 0) isDemo = 1; }
    }
    if (llGetListLength(items) == 0) return;
    done = 1;
    string fn = FOLDER_NAME; if (isDemo) fn += " [DEMO]";
    llGiveInventoryList(llGetOwner(), fn, items);
    llOwnerSay("FIRE IN THE SKY: cartella '" + fn + "' aggiunta nel tuo Inventario! Indossa la HUD.");
    if (llGetAttached() != 0) llRequestPermissions(llGetOwner(), PERMISSION_ATTACH);
    else { fadeStep = 1; llSetTimerEvent(0.6); }
}
default {
    state_entry() { done = 0; fadeStep = 0; llSetAlpha(1.0, ALL_SIDES); }
    on_rez(integer p) {
        done = 0; fadeStep = 0; llSetAlpha(1.0, ALL_SIDES);
        if (llGetAttached() == 0 && llGetOwner() != llGetCreator()) unpackNow();
    }
    attach(key id) {
        if (id != NULL_KEY) { done = 0; unpackNow(); }
    }
    touch_start(integer n) {
        if (llDetectedKey(0) == llGetOwner() && !done) unpackNow();
    }
    run_time_permissions(integer perm) {
        if (perm & PERMISSION_ATTACH) { llSleep(0.4); llDetachFromAvatar(); }
    }
    timer() {
        if (fadeStep == 1) { fadeStep = 2; llSetAlpha(0.35, ALL_SIDES); llSetTimerEvent(0.4); return; }
        llSetTimerEvent(0.0);
        if (done && llGetAttached() == 0) llDie();
    }
}