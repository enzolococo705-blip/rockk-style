// ROCKK STYLE - rockk_builder.lsl (menu regolabile 12..256 prim)
integer NUM_FX = 10;
integer targetP = 64;
integer dlgCh = 0;
integer dlgLs = 0;
list todo = [];
string curName = "";
key curChild = NULL_KEY;
integer building = 0;
integer hasLink(string nm) { integer n = llGetNumberOfPrims(); integer i; for (i = 1; i <= n; i++) if (llGetLinkName(i) == nm) return 1; return 0; }
buildTodo() { todo = []; if (!hasLink("SCREEN")) todo += ["SCREEN"]; integer i; for (i = 1; i <= NUM_FX; i++) { string nm = "FX" + (string)i; if (!hasLink(nm)) todo += [nm]; } for (i = 1; i <= targetP; i++) { string nm = "P" + (string)i; if (!hasLink(nm)) todo += [nm]; } }
showDlg() { if (dlgLs) llListenRemove(dlgLs); dlgCh = -700000 - (integer)llFrand(500000.0); dlgLs = llListen(dlgCh, "", llGetOwner(), ""); llDialog(llGetOwner(), "ROCKK BUILDER - Prim totali (attuali: " + (string)llGetNumberOfPrims() + ")\nLITE 12p (~7 LI) entra anche su land piccole!", ["12p LITE","44p","76p","140p","200p","256p MAX","Annulla"], dlgCh); }
rezNext() { if (llGetListLength(todo) == 0) { building = 0; llSetTimerEvent(0.0); llSetStatus(STATUS_PHANTOM, TRUE); llSetLinkPrimitiveParamsFast(LINK_ROOT, [PRIM_PHYSICS_SHAPE_TYPE, PRIM_PHYSICS_SHAPE_CONVEX]); llSetText("", ZERO_VECTOR, 0.0); llOwnerSay("ROCKK BUILDER: COMPLETATO! Prim: " + (string)llGetNumberOfPrims() + ". Elimina PART e rimetti in HUD!"); llRemoveInventory(llGetScriptName()); return; } if (llGetInventoryNumber(INVENTORY_OBJECT) == 0) { building = 0; llSetTimerEvent(0.0); llOwnerSay("ROCKK BUILDER: metti cubo PART nel Contenuto!"); return; } curName = llList2String(todo, 0); curChild = NULL_KEY; llSetText("ROCKK BUILDER\nCreo " + curName + " (-" + (string)llGetListLength(todo) + ")", <0.4, 0.9, 1.0>, 1.0); llRezAtRoot(llGetInventoryName(INVENTORY_OBJECT, 0), llGetPos() + <0.0, 0.0, 1.5>, ZERO_VECTOR, ZERO_ROTATION, 1); llSetTimerEvent(8.0); }
cfgLink(integer ln, string nm) { vector sz = <0.26, 0.26, 0.26>; vector lp = ZERO_VECTOR; if (nm == "SCREEN") { sz = <10.0, 0.02, 10.0>; lp = <0,0,5>; } else if (llGetSubString(nm, 0, 1) == "FX") sz = <0.15, 0.15, 0.15>; llSetLinkPrimitiveParamsFast(ln, [PRIM_NAME, nm, PRIM_TYPE, PRIM_TYPE_BOX, 0, <0,1,0>, 0.0, ZERO_VECTOR, <1,1,0>, ZERO_VECTOR, PRIM_SIZE, sz, PRIM_POS_LOCAL, lp, PRIM_COLOR, ALL_SIDES, <1,1,1>, 0.0, PRIM_PHYSICS_SHAPE_TYPE, PRIM_PHYSICS_SHAPE_NONE]); }
startBuild() { buildTodo(); if (llGetListLength(todo) == 0) { llOwnerSay("ROCKK BUILDER: gia completo (" + (string)llGetNumberOfPrims() + " prim)!"); llRemoveInventory(llGetScriptName()); return; } if (llGetInventoryNumber(INVENTORY_OBJECT) == 0) { llOwnerSay("ROCKK BUILDER: metti cubo PART nel Contenuto!"); return; } if (llGetPermissions() & PERMISSION_CHANGE_LINKS) { building = 1; rezNext(); } else llRequestPermissions(llGetOwner(), PERMISSION_CHANGE_LINKS); }
default {
  state_entry() { llOwnerSay("ROCKK BUILDER (12..256) pronto! Scegli la taglia."); showDlg(); }
  touch_start(integer n) { if (llDetectedKey(0) == llGetOwner() && !building) showDlg(); }
  listen(integer ch, string nm, key id, string msg) { if (ch != dlgCh || id != llGetOwner()) return; if (dlgLs) { llListenRemove(dlgLs); dlgLs = 0; } if (msg == "12p LITE") targetP = 0; else if (msg == "44p") targetP = 32; else if (msg == "76p") targetP = 64; else if (msg == "140p") targetP = 128; else if (msg == "200p") targetP = 188; else if (msg == "256p MAX") targetP = 244; else return; startBuild(); }
  run_time_permissions(integer p) { if (p & PERMISSION_CHANGE_LINKS) startBuild(); }
  object_rez(key id) { if (!building) return; curChild = id; llCreateLink(id, TRUE); }
  changed(integer c) { if ((c & CHANGED_LINK) && building && curChild != NULL_KEY) { integer n = llGetNumberOfPrims(); integer i; integer f = -1; for (i = 2; i <= n; i++) if (llGetLinkKey(i) == curChild) { f = i; i = n + 1; } if (f >= 2) { cfgLink(f, curName); curChild = NULL_KEY; todo = llDeleteSubList(todo, 0, 0); rezNext(); } } }
  timer() { llSetTimerEvent(0.0); if (building) { building = 0; llSetText("ROCKK BUILDER in pausa\nTocca per riprendere", <1.0, 0.5, 0.2>, 1.0); llOwnerSay("ROCKK BUILDER: pausa su " + curName + ". Controlla prim liberi e tocca."); } }
}