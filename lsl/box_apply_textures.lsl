// FIRE IN THE SKY - Applica Texture Scatola 3D (automatico, zero menu)
string findSides() {
    if (llGetInventoryType("box_sides_demo") == INVENTORY_TEXTURE) return "box_sides_demo";
    if (llGetInventoryType("box_sides_ui") == INVENTORY_TEXTURE) return "box_sides_ui";
    return "";
}
applyAll() {
    string tx = findSides();
    if (tx != "") llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, 0, tx, <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 0, <1,1,1>, 1.0, PRIM_BUMP_SHINY, 0, PRIM_SHINY_LOW, PRIM_BUMP_NONE]);
    if (llGetInventoryType("box_top_ui") == INVENTORY_TEXTURE) llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, 1, "box_top_ui", <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 1, <1,1,1>, 1.0, PRIM_BUMP_SHINY, 1, PRIM_SHINY_LOW, PRIM_BUMP_NONE]);
    if (llGetInventoryType("ribbon_satin_gold") == INVENTORY_TEXTURE) llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, 2, "ribbon_satin_gold", <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 2, <0.94,0.84,0.62>, 1.0, PRIM_BUMP_SHINY, 2, PRIM_SHINY_MEDIUM, PRIM_BUMP_NONE]);
    llSetLinkPrimitiveParamsFast(LINK_THIS, [PRIM_TEXTURE, 3, TEXTURE_BLANK, <1,1,0>, ZERO_VECTOR, 0.0, PRIM_COLOR, 3, <0.86,0.74,0.48>, 1.0, PRIM_BUMP_SHINY, 3, PRIM_SHINY_HIGH, PRIM_BUMP_NONE]);
    llOwnerSay("Texture applicate! Ora elimina questo script e i 3 file PNG dal Contenuto della scatola.");
}
default {
    state_entry() { applyAll(); }
    changed(integer c) { if (c & CHANGED_INVENTORY) applyAll(); }
    touch_start(integer n) { if (llDetectedKey(0) == llGetOwner()) llOwnerSay("Faccia toccata: " + (string)llDetectedTouchFace(0)); }
}