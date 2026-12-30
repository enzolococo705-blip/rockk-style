// ROCKK STYLE - rockk_builder.lsl (costruttore automatico 1-clic per SL)
integer NUM_FX = 10;
integer NUM_P = 64;

list todo = [];
string curName = "";
key curChild = NULL_KEY;
integer building = 0;

integer hasLinkNamed(string nm) {
    integer n = llGetNumberOfPrims();
    integer i;
    for (i = 1; i <= n; i++) { if (llGetLinkName(i) == nm) return 1; }
    return 0;
}

buildTodo() {
    todo = [];
    if (!hasLinkNamed("SCREEN")) todo += ["SCREEN"];
    integer i;
    for (i = 1; i <= NUM_FX; i++) { string nm = "FX" + (string)i; if (!hasLinkNamed(nm)) todo += [nm]; }
    for (i = 1; i <= NUM_P; i++) { string nm = "P" + (string)i; if (!hasLinkNamed(nm)) todo += [nm]; }
}

rezNext() {
    if (llGetListLength(todo) == 0) {
        building = 0; llSetTimerEvent(0.0); llSetStatus(STATUS_PHANTOM, TRUE); llSetText("", ZERO_VECTOR, 0.0);
        llOwnerSay("ROCKK BUILDER: COMPLETATO! Totale prim collegati: " + (string)llGetNumberOfPrims() + ". Ora elimina PART dal contenuto e riprendi oggetto in inventario per metterlo nella HUD!");
        llRemoveInventory(llGetScriptName()); return;
    }
    if (llGetInventoryNumber(INVENTORY_OBJECT) == 0) {
        building = 0; llSetTimerEvent(0.0);
        llOwnerSay("ROCKK BUILDER: metti un cubo chiamato PART nel Contenuto di questo oggetto, poi toccalo!");
        return;
    }
    curName = llList2String(todo, 0); curChild = NULL_KEY;
    llSetText("ROCKK BUILDER\nCreo " + curName + " (mancano " + (string)llGetListLength(todo) + ")", <0.4, 0.9, 1.0>, 1.0);
    llRezAtRoot(llGetInventoryName(INVENTORY_OBJECT, 0), llGetPos() + <0.0, 0.0, 1.5>, ZERO_VECTOR, ZERO_ROTATION, 1);
    llSetTimerEvent(8.0);
}

configureLink(integer link, string nm) {
    if (nm == "SCREEN") {
        llSetLinkPrimitiveParamsFast(link, [PRIM_NAME, "SCREEN", PRIM_TYPE, PRIM_TYPE_BOX, 0, <0.0, 1.0, 0.0>, 0.0, ZERO_VECTOR, <1.0, 1.0, 0.0>, ZERO_VECTOR, PRIM_SIZE, <10.0, 10.0, 0.02>, PRIM_POS_LOCAL, <0.0, 0.0, 5.0>, PRIM_COLOR, ALL_SIDES, <1.0, 1.0, 1.0>, 0.0, PRIM_PHYSICS_SHAPE_TYPE, PRIM_PHYSICS_SHAPE_NONE]);
    } else if (llGetSubString(nm, 0, 1) == "FX") {
        llSetLinkPrimitiveParamsFast(link, [PRIM_NAME, nm, PRIM_TYPE, PRIM_TYPE_BOX, 0, <0.0, 1.0, 0.0>, 0.0, ZERO_VECTOR, <1.0, 1.0, 0.0>, ZERO_VECTOR, PRIM_SIZE, <0.15, 0.15, 0.15>, PRIM_POS_LOCAL, ZERO_VECTOR, PRIM_COLOR, ALL_SIDES, <1.0, 1.0, 1.0>, 0.0, PRIM_PHYSICS_SHAPE_TYPE, PRIM_PHYSICS_SHAPE_NONE]);
    } else {
        llSetLinkPrimitiveParamsFast(link, [PRIM_NAME, nm, PRIM_TYPE, PRIM_TYPE_SPHERE, 0, <0.0, 1.0, 0.0>, 0.0, ZERO_VECTOR, <0.0, 1.0, 0.0>, PRIM_SIZE, <0.4, 0.4, 0.4>, PRIM_POS_LOCAL, ZERO_VECTOR, PRIM_COLOR, ALL_SIDES, <1.0, 1.0, 1.0>, 0.0, PRIM_PHYSICS_SHAPE_TYPE, PRIM_PHYSICS_SHAPE_NONE]);
    }
}

startBuild() {
    if (building) return;
    buildTodo();
    if (llGetListLength(todo) == 0) { llOwnerSay("ROCKK BUILDER: oggetto gia completo (" + (string)llGetNumberOfPrims() + " prim)!"); llRemoveInventory(llGetScriptName()); return; }
    if (llGetInventoryNumber(INVENTORY_OBJECT) == 0) { llOwnerSay("ROCKK BUILDER: prima metti un cubo chiamato PART nel Contenuto!"); return; }
    if (llGetPermissions() & PERMISSION_CHANGE_LINKS) { building = 1; rezNext(); }
    else llRequestPermissions(llGetOwner(), PERMISSION_CHANGE_LINKS);
}

default {
    state_entry() { llOwnerSay("ROCKK BUILDER pronto. Metti un cubo PART nel Contenuto e accetta il permesso."); startBuild(); }
    touch_start(integer n) { if (llDetectedKey(0) == llGetOwner()) startBuild(); }
    run_time_permissions(integer perm) { if (perm & PERMISSION_CHANGE_LINKS) startBuild(); else llOwnerSay("ROCKK BUILDER: serve il permesso di collegare i prim."); }
    object_rez(key id) { if (!building) return; curChild = id; llCreateLink(id, TRUE); }
    changed(integer change) {
        if ((change & CHANGED_LINK) && building && curChild != NULL_KEY) {
            integer n = llGetNumberOfPrims(); integer i; integer found = -1;
            for (i = 2; i <= n; i++) { if (llGetLinkKey(i) == curChild) { found = i; i = n + 1; } }
            if (found >= 2) { configureLink(found, curName); curChild = NULL_KEY; todo = llDeleteSubList(todo, 0, 0); rezNext(); }
        }
    }
    timer() {
        llSetTimerEvent(0.0);
        if (building) { building = 0; llSetText("ROCKK BUILDER in pausa\nTocca per riprendere", <1.0, 0.5, 0.2>, 1.0); llOwnerSay("ROCKK BUILDER: pausa su " + curName + ". Controlla prim liberi e tocca per riprendere."); }
    }
}