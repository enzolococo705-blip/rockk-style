// FIRE IN THE SKY - Applica Texture Scatola 3D (uso creatore, poi si auto-elimina)
integer dChan;
integer dLis;
integer lastFace = -1;
string findSides() {
    if (llGetInventoryType("box_sides_demo") == INVENTORY_TEXTURE) return "box_sides_demo";
    if (llGetInventoryType("box_sides_ui") == INVENTORY_TEXTURE) return "box_sides_ui";
    return "";
}
applyRole(integer f, string role) {
    if (f < 0 || f >= llGetNumberOfSides()) return;
    if (role == "Lati") {
        string tx = findSides();
        if (tx != "") llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, f, tx, <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, f, <1,1,1>, 1.0, PRIM_BUMP_SHINY, f, PRIM_SHINY_LOW, PRIM_BUMP_NONE]);
    } else if (role == "Coperchio") {
        if (llGetInventoryType("box_top_ui") == INVENTORY_TEXTURE) llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, f, "box_top_ui", <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, f, <1,1,1>, 1.0, PRIM_BUMP_SHINY, f, PRIM_SHINY_LOW, PRIM_BUMP_NONE]);
    } else if (role == "Nastro") {
        if (llGetInventoryType("ribbon_satin_gold") == INVENTORY_TEXTURE) llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, f, "ribbon_satin_gold", <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, f, <0.94,0.84,0.62>, 1.0, PRIM_BUMP_SHINY, f, PRIM_SHINY_MEDIUM, PRIM_BUMP_NONE]);
    } else if (role == "Oro") {
        llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, f, TEXTURE_BLANK, <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, f, <0.86,0.74,0.48>, 1.0, PRIM_BUMP_SHINY, f, PRIM_SHINY_HIGH, PRIM_BUMP_NONE]);
    }
}
applyDefault() {
    applyRole(0, "Lati"); applyRole(1, "Coperchio"); applyRole(2, "Nastro"); applyRole(3, "Oro");
    llOwnerSay("Texture applicate (facce=" + (string)llGetNumberOfSides() + "). Clicca una faccia per correggerla o premere FINE (Elimina).");
}
default {
    state_entry() { applyDefault(); }
    changed(integer c) { if (c & CHANGED_INVENTORY) applyDefault(); }
    touch_start(integer n) {
        if (llDetectedKey(0) != llGetOwner()) return;
        lastFace = llDetectedTouchFace(0);
        dChan = -810000 - (integer)llFrand(90000.0);
        if (dLis) llListenRemove(dLis);
        dLis = llListen(dChan, "", llGetOwner(), "");
        llDialog(llGetOwner(), "Faccia cliccata: " + (string)lastFace + "\nScegli cosa mettere qui:", ["Lati", "Coperchio", "Nastro", "Oro", "FINE (Elimina)"], dChan);
    }
    listen(integer ch, string nm, key id, string msg) {
        if (ch != dChan || id != llGetOwner()) return;
        llListenRemove(dLis); dLis = 0;
        if (msg == "FINE (Elimina)") { llOwnerSay("Setup finito! Ricorda di togliere i file PNG dal Contenuto della scatola prima di venderla."); llRemoveInventory(llGetScriptName()); return; }
        applyRole(lastFace, msg);
    }
}