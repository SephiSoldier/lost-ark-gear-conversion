/* Part 2 views and insights. Local-only; does not change saved roster or OAuth state.
   Official rule source: https://www.playlostark.com/en-us/news/articles/part-2-changes-gear-growth-systems */
(function(){
"use strict";
const CV=[1750,1755,1760,1765,1770,1785,1790,1795,1800,1810,1815];
const SOURCES=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const GEAR=[
["weapon","Weapon","Weapons",0,"carry"],["vambraces","Vambraces","Weapons",0,"vambraces"],
["helm","Helm","Armor",1,"carry"],["pauldrons","Pauldrons","Armor",2,"carry"],
["chestpiece","Chestpiece","Armor",3,"carry"],["pants","Pants","Armor",4,"carry"],["gloves","Gloves","Armor",5,"carry"],
["belt","Belt","Armor",0,"belt"],["halidom","Halidom","Artifacts",0,"separate"],["sigil","Sigil","Artifacts",0,"separate"],
["necklace","Necklace","Accessories",1,"separate"],["earring1","Earring I","Accessories",2,"separate"],
["earring2","Earring II","Accessories",3,"separate"],["ring1","Ring I","Accessories",4,"separate"],
["ring2","Ring II","Accessories",5,"separate"],["bracelet","Bracelet","Accessories",0,"separate"]
].map(function(a){return {id:a[0],name:a[1],group:a[2],source:a[3],rule:a[4],sourceVerified:a[3]!==null};});
function valid(a){return Array.isArray(a)&&a.length===6&&a.every(function(n){return Number.isInteger(n)&&n>=15&&n<=25;});}
function average(a){return valid(a)?a.reduce(function(t,n,i){return t+CV[n-15]*(i===0?6:2);},0)/16:null;}
function targetFor(c){
 const v=average(c.levels);if(v===null)return null;
 const first=Math.floor((v+1e-8)/5)*5+5;if(first>1815)return null;
 const w=Number(c.targetMode);
 return c.targetMode!==undefined&&c.targetMode!=="auto"&&Number.isInteger(w)&&w>first&&w<=1815&&w%5===0?w:first;
}
function minimumUpgrades(a,target){
 if(!valid(a)||target===null)return null;
 let states=new Map([[0,0]]);
 for(let i=0;i<6;i++){
  const next=new Map(),weight=i===0?6:2;
  for(const [sum,cost] of states)for(let n=a[i];n<=25;n++){
   const ns=sum+CV[n-15]*weight,nc=cost+n-a[i];
   if(!next.has(ns)||nc<next.get(ns))next.set(ns,nc);
  }
  states=next;
 }
 let best=Infinity;
 for(const [sum,cost] of states)if(sum>=target*16-1e-7&&cost<best)best=cost;
 return Number.isFinite(best)?best:null;
}
function priorities(roster){
 if(!Array.isArray(roster))return [];
 return roster.filter(function(c){return c&&valid(c.levels);}).map(function(c){
  const ilvl=average(c.levels),target=targetFor(c);
  return {name:String(c.name||"Character"),classId:c.classId||"",favorite:c.favorite===true,ilvl:ilvl,
   target:target,gap:target===null?0:Math.max(0,target-ilvl),steps:target===null?0:minimumUpgrades(c.levels,target)};
 });
}
function officialConversion(oldIlvl){return window.Part2Official?.convert(oldIlvl)||null;}
window.Part2Insights=Object.freeze({slots:GEAR,average:average,targetFor:targetFor,minimumUpgrades:minimumUpgrades,priorities:priorities,officialConversion:officialConversion});
if(typeof document==="undefined")return;
const $=function(s){return document.querySelector(s);};
const el=function(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
const STRINGS={
"My Roster":"Mis personajes","Gear Conversion":"Conversión de equipo","Upgrade Planner":"Planificador de mejoras","Materials":"Materiales",
"Priority board":"Panel de prioridades","Choose your next upgrade target":"Elige el siguiente objetivo de mejora",
"Results use provisional conversion ilvls. Sorting by upgrades counts successful honing levels, not gold costs.":"Los resultados usan ilvl provisionales. La clasificación cuenta niveles exitosos de honing, no costes de oro.",
"Fewest upgrades":"Menos mejoras","Smallest ilvl gap":"Menor distancia al objetivo","Highest ilvl":"Ilvl más alto",
"Character":"Personaje","Estimated ilvl":"Ilvl estimado","Target":"Objetivo","Missing ilvl":"Ilvl pendiente","Successful levels":"Niveles exitosos",
"No characters yet. Import or create one in My Roster.":"Todavía no hay personajes. Importa o crea uno en Mis personajes.",
"Reached current estimate cap":"Límite estimado alcanzado","Open planner":"Abrir planificador",
"16-slot conversion details":"Detalles de conversión de las 16 piezas",
"Inspect gear origins, prior honing, special rules and provisional estimates without changing your character.":"Consulta el origen, honing anterior, reglas especiales y estimaciones sin modificar tu personaje.",
"Select character":"Seleccionar personaje","Official mapping":"Correspondencia oficial","Planner assumption":"Suposición de la calculadora","Assumed source":"Origen supuesto","Provisional ilvl":"Ilvl provisional",
"Original gear":"Equipo original","Previous honing":"Honing anterior","New slot honing":"Honing del nuevo espacio",
"New gear ilvl":"Ilvl del nuevo equipo","Refine level":"Nivel de refinamiento","Grade":"Grado",
"Not calculated":"Sin calcular","From weapon ilvl":"Del ilvl del arma",
"From matching armor ilvl":"Del ilvl de la armadura correspondiente",
"Same-slot honing carries over.":"Se conserva el honing del espacio correspondiente.",
"Existing Vambraces honing carries over separately; it is not the weapon honing.":"El honing anterior de Vambraces se conserva de forma independiente; no es el del arma.",
"Belt starts honing from scratch; the weapon's honing level does not transfer.":"El cinturón empieza el honing desde cero; no hereda el honing del arma.",
"New accessory growth: the old weapon or armor honing is not assigned to this slot.":"Crecimiento del nuevo accesorio: el honing anterior del arma o armadura no se asigna a este espacio.",
"The official announcement does not specify which armor piece converts into this accessory. Displayed slot level is an estimate.":"El anuncio oficial no especifica qué pieza de armadura se convierte en este accesorio. Su ilvl es una estimación.",
"Not entered":"Sin introducir","Starts fresh":"Empieza de cero","Separate progression":"Progresión independiente",
"Existing Vambraces honing":"Honing anterior de Vambraces","Unknown":"Desconocido",
"Existing piece ilvls (optional)":"Ilvl de las piezas originales (opcional)",
"Enter the actual item level of each current piece to apply the official Tier 4 grade/refine table. Values are stored on this device only.":"Introduce el nivel de objeto real de cada pieza para aplicar la tabla oficial de grado/refinamiento de Tier 4. Los valores se guardan solo en este dispositivo.",
"Exact grade/refine requires each original item level. Without it, the displayed ilvl is only the existing planner's provisional estimate. Sidereal gear uses separate rules.":"El grado/refinamiento exacto necesita el ilvl de cada pieza original. Sin él solo se muestra la estimación provisional de la calculadora. Las armas Sidereal tienen reglas distintas.",
"Read official conversion rules":"Leer reglas oficiales de conversión",
"Your available inventory":"Tu inventario disponible",
"Quantities entered by you and saved locally. No official Part 2 material costs are assumed.":"Cantidades introducidas por ti y guardadas localmente. No se suponen costes oficiales de materiales de Part 2.",
"Available":"Disponible","Edit inventory and per-character requirements":"Editar inventario y requisitos por personaje",
"Open a character's Materials & Inventory tool to edit these amounts; your values are shared across the roster.":"Abre Material needs & inventory de un personaje para editar estos valores. Se comparten entre personajes.",
"Weapon stones":"Piedras de arma","Armor stones":"Piedras de armadura","Leapstones":"Piedras de salto","Fusion mats":"Materiales de fusión","Shards":"Fragmentos",
"Import from Lost Ark Bible":"Importar desde Lost Ark Bible","Choose a character & plan upgrades":"Elige personaje y planifica mejoras",
"Your characters":"Tus personajes","Select a character to see converted ilvl, compare gear and plan upgrades. You can hide the character list for more space.":"Selecciona un personaje para ver el ilvl convertido, comparar equipo y planificar mejoras. Puedes ocultar la lista para ganar espacio.",
"Connect with Lost Ark Bible":"Conectar con Lost Ark Bible","Check for gear updates":"Buscar actualizaciones de equipo","Disconnect":"Desconectar",
"+ Add character manually":"+ Añadir personaje manualmente","Hide character list":"Ocultar lista de personajes",
"Show character list":"Mostrar lista de personajes","Selected character":"Personaje seleccionado","No characters imported":"Sin personajes importados",
"Search by name...":"Buscar por nombre...","All":"Todos","Needs honing":"Necesita honing","Group by":"Agrupar por","Class":"Clase",
"Part 2 toolkit · Priority & checklist":"Herramientas de Part 2 · Prioridades y lista",
"Roster management & backups":"Gestión de personajes y copias de seguridad",
"Export roster (.json)":"Exportar personajes (.json)","Restore backup (.json)":"Restaurar copia (.json)","Clear roster":"Borrar personajes",
"Target after conversion:":"Objetivo después de conversión:","Current ilvl (Lost Ark Bible)":"Ilvl actual (Lost Ark Bible)",
"Estimated converted ilvl":"Ilvl convertido estimado","Your roster starts here":"Tus personajes empiezan aquí",
"Add manually":"Añadir manualmente","Remove character":"Eliminar personaje",
"Not imported":"No importado","Edit gear & character":"Editar equipo y personaje",
"Your 16 converted equipment slots":"Tus 16 espacios de equipo convertidos",
"What if? · Try gear upgrades":"¿Y si...? · Prueba mejoras de equipo",
"Test honing changes without editing your saved character.":"Simula mejoras sin modificar tu personaje guardado.",
"PROJECTED 16-SLOT AVERAGE":"MEDIA PROYECTADA DE LOS 16 ESPACIOS",
"SELECTED TARGET":"OBJETIVO ELEGIDO",
"Material needs & inventory":"Materiales necesarios e inventario",
"How to use":"Cómo se usa","Install app":"Instalar aplicación",
"Not connected.":"Sin conexión.","Checking connection...":"Comprobando conexión...",
"Part 2 gear planning tools":"Herramientas de planificación de Part 2",
"Privacy & connection details":"Privacidad y conexión",
"About the conversion and assumptions":"Acerca de la conversión y las suposiciones",
"Official Lost Ark announcement":"Anuncio oficial de Lost Ark",
"Join our Discord":"Únete a nuestro Discord",
"Import":"Importar","Characters":"Personajes","Planner":"Planificador","Gear":"Equipo",
"No remaining target to calculate.":"No queda ningún objetivo por calcular.",
"Close preview":"Cerrar vista previa",
"Unofficial community planner · Fan-made":"Planificador no oficial de la comunidad · Creado por fans",
"Created by":"Creado por",
"Converted ilvl":"Ilvl convertido",
"↑ Top":"↑ Arriba",
"Import your characters, explore their 16-slot conversion, simulate honing upgrades, and plan your alts without changing saved gear.":"Importa tus personajes, explora la conversión de 16 espacios, simula mejoras y planifica tus personajes secundarios sin modificar el equipo guardado.",
"1 · Import roster":"1 · Importar personajes",
"2 · Choose a character & plan upgrades":"2 · Elegir personaje y planificar mejoras",
"ⓘ How to use":"ⓘ Cómo se usa",
"Connect your roster":"Conecta tus personajes",
"with Lost Ark Bible or add a character manually. Existing local characters remain saved.":"a Lost Ark Bible o añade uno manualmente. Los personajes guardados permanecen en el dispositivo.",
"Choose a character and target.":"Elige un personaje y un objetivo.",
"Check the projected converted ilvl and recommended honing levels.":"Consulta el ilvl convertido previsto y los niveles de honing recomendados.",
"Try What if?":"Prueba ¿Y si...?",
"to simulate gear upgrades without saving them, or copy a build link to share your plan.":"para simular mejoras sin guardarlas o copia un enlace para compartir tu plan.",
"Install this page on your home screen for quick access. On iPhone or iPad, use Share → Add to Home Screen. Saved local characters and calculations can work offline after the first visit; Bible syncing still needs internet.":"Añade esta página a tu pantalla de inicio. En iPhone o iPad, utiliza Compartir → Añadir a pantalla de inicio. Los personajes y cálculos guardados pueden funcionar sin conexión después de la primera visita; la sincronización con Bible necesita internet.",
"Sync your saved characters and equipment with one click. You can also add characters manually below.":"Sincroniza tus personajes y equipos con un clic o añádelos manualmente.",
"Keep Lost Ark Bible connected on this device":"Mantener Lost Ark Bible conectado en este dispositivo",
"Optional. Saves a read-only roster access token in this browser until it expires. Disable it on shared devices.":"Opcional. Guarda un token de acceso de solo lectura en este navegador hasta que caduque. Desactívalo en dispositivos compartidos.",
"What's new after sync?":"¿Qué ha cambiado tras sincronizar?",
"Undo last sync":"Deshacer última sincronización",
"Undo restores only unchanged characters from that sync. Later manual edits and your favorite stars are kept.":"La opción Deshacer restaura los personajes no modificados desde esa sincronización; conserva los cambios manuales posteriores y favoritos.",
"Your characters, target preferences and custom cost settings are saved in this browser. Download a JSON backup before changing devices or clearing browser data. Backups never contain login credentials.":"Los personajes, los objetivos y los costes personalizados se guardan en este navegador. Exporta una copia JSON antes de cambiar de dispositivo o borrar datos. Las copias no contienen credenciales.",
"Made for adventurers of Arkesia":"Creado para aventureros de Arkesia",
"Official game content policy":"Política oficial de contenido del juego",
". Conversion values are estimates, not official in-game data.":". Los valores de conversión son estimaciones, no datos oficiales del juego.",
"Import your Lost Ark Bible characters to see converted ilvl and recommended upgrades, or create one manually.":"Importa personajes de Lost Ark Bible para ver el ilvl convertido y las mejoras recomendadas, o crea uno manualmente.",
"Your estimate is already at the maximum supported target (1815).":"La estimación ya está en el objetivo máximo admitido (1815).",
"Open details":"Abrir detalles",
"Remove from favorites":"Quitar de favoritos",
"Add to favorites":"Añadir a favoritos",
"Gear (Weapon, Armor)":"Equipo",
"Weapons":"Armas",
"Armor":"Armadura",
"Artifacts":"Artefactos",
"Accessories":"Accesorios",
"No matching characters. Try another filter.":"No hay personajes coincidentes. Prueba otro filtro.",
"No matching characters":"No hay personajes coincidentes",
"Clear filters":"Quitar filtros",
"All characters":"Todos los personajes",
"English":"Inglés",
"Spanish":"Español",
"Gold":"Oro",
"Next milestone":"Siguiente objetivo",
"Show gear pieces":"Mostrar piezas de equipo",
"Hide gear pieces":"Ocultar piezas de equipo",
"Open character":"Abrir personaje",
"Character name":"Nombre del personaje",
"Current gear":"Equipo actual",
"This link is a snapshot, not live Bible data. Your saved roster is unchanged.":"Este enlace es una copia puntual, no datos en vivo de Bible. Tus personajes guardados no cambian.",
"No additional upgrades required for the selected target.":"No se necesitan más mejoras para el objetivo elegido.",
"Share build":"Compartir configuración",
"Copy link":"Copiar enlace",
"Copied!":"¡Copiado!",
"Undo":"Deshacer",
"Reset":"Restablecer",
"Estimated":"Estimado",
"Last updated":"Última actualización",
"Choose a character":"Elige un personaje",
"Official grade and refine":"Grado y refinamiento oficiales",
"Part 2 · Gear Preview":"Part 2 · Vista previa del equipo",
"What if?":"¿Y si...?",
"Actual item level":"Nivel de objeto real"
};
Object.assign(STRINGS,window.GearPlannerSpanish?.translations||{});
function localeInitial(){try{return localStorage.getItem("gearPlannerLanguageV1")||"en";}catch{return "en";}}
const supportedLocales=new Set(["en","es","fr","de","pl"]);
let locale=supportedLocales.has(localeInitial())?localeInitial():"en";const origins=new WeakMap();
const englishLookup=new Map(Object.entries(STRINGS).map(([en,es])=>[es,en]));
const englishSource=s=>{
 const known=englishLookup.get(s)||window.Part2NextTranslations?.english?.(s)||window.GearPlannerSpanish?.english?.(s);
 if(known&&known!==s)return known;
 for(const lc of ["fr","de","pl"]){const en=window.GearPlannerAdditionalLanguages?.english?.(lc,s);if(en&&en!==s)return en;}
 return s;
};
function T(s){
 if(locale==="en")return s;
 const extra=window.Part2NextTranslations?.translate?.(locale,s);
 if(extra!==null&&extra!==undefined)return extra;
 if(locale==="es")return Object.prototype.hasOwnProperty.call(STRINGS,s)?STRINGS[s]:(window.GearPlannerSpanish?.translate?.(s)||s);
 return window.GearPlannerAdditionalLanguages?.translate?.(locale,s)||s;
}
window.GearPlannerI18n=Object.freeze({translate:s=>T(String(s)),locale:()=>locale});
// Dialog text is generated outside the DOM observer: translate it at the moment it appears.
const nativeConfirm=window.confirm.bind(window),nativeAlert=window.alert.bind(window),nativePrompt=window.prompt.bind(window);
window.confirm=(message)=>nativeConfirm(T(String(message)));
window.alert=(message)=>nativeAlert(T(String(message)));
window.prompt=(message,defaultText)=>nativePrompt(T(String(message)),defaultText);
function translateNode(node){
 if(!node||node.nodeType!==3||!node.parentElement||node.parentElement.closest("script,style,pre,code,textarea"))return;
 const val=node.nodeValue,trimmed=val.trim();if(!trimmed)return;
 let state=origins.get(node);
 if(!state||val!==state.en&&val!==state.last){state={en:englishSource(val),last:val};origins.set(node,state);}
 const base=state.en.trim();const replacement=T(base);
 const next=state.en.replace(base,replacement);
 if(val!==next){state.last=next;node.nodeValue=next;}else state.last=val;
}
function localize(root){
 if(!root)return;
 if(root.nodeType===3){translateNode(root);return;}
 if(root.nodeType!==1||root.matches("script,style,pre,code,textarea"))return;
 for(const attr of ["placeholder","aria-label","title"]){
  const current=root.getAttribute(attr);if(!current)continue;
  const key="data-part2-original-"+attr;let en=root.getAttribute(key);
  if(!en||current!==en&&current!==T(en)){en=englishSource(current);root.setAttribute(key,en);}
  const next=T(en);if(current!==next)root.setAttribute(attr,next);
 }
 for(const child of root.childNodes)localize(child);
}
function getRoster(){try{const a=JSON.parse(localStorage.getItem("gearPlanner")||"[]");return Array.isArray(a)?a:[];}catch{return [];}}
function fmt(n){return Number.isFinite(n)?n.toFixed(2):"—";}
const main=$("main"),importPanel=$("#import-section"),rosterPanel=$("#roster-section");
if(!main||!importPanel||!rosterPanel)return;
document.documentElement.lang=locale;

const nav=el("nav","part2-view-tabs");nav.id="part2-view-tabs";nav.setAttribute("aria-label","Planner sections");
const tabs=el("div","part2-tab-list");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","Planner sections");
const views=[["roster","My Roster"],["dashboard","Dashboard"],["conversion","Gear Conversion"],["planning","Upgrade Planner"],["materials","Materials"]];
const tabButtons={};
for(const [id,title] of views){
 const b=el("button","part2-tab",T(title));b.type="button";b.id="part2-tab-"+id;
 b.dataset.view=id;b.setAttribute("role","tab");b.setAttribute("aria-selected","false");b.tabIndex=-1;
 b.onclick=function(){setView(id,true);};tabButtons[id]=b;tabs.append(b);
}
tabs.addEventListener("keydown",function(e){
 if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
 const index=views.findIndex(function(v){return v[0]===main.dataset.part2View;});
 const next=e.key==="Home"?0:e.key==="End"?views.length-1:e.key==="ArrowRight"?(index+1)%views.length:(index+views.length-1)%views.length;
 e.preventDefault();setView(views[next][0],true);tabButtons[views[next][0]].focus();
});
const langWrap=el("label","part2-language");
const globe=el("span","","🌐");globe.setAttribute("aria-hidden","true");langWrap.append(globe);
const lang=el("select");lang.id="part2-language";lang.setAttribute("aria-label","Language / Idioma");
lang.append(new Option("English","en"),new Option("Español","es"),new Option("Français","fr"),new Option("Deutsch","de"),new Option("Polski","pl"));lang.value=locale;
lang.onchange=function(){setLanguage(lang.value);};langWrap.append(lang);
nav.append(tabs,langWrap);importPanel.before(nav);
let versionInfo=window.Part2Advanced?.createVersionInfo(T)||null;
if(versionInfo)nav.after(versionInfo);
const dashboard=el("section","part2-view-panel part2-dashboard-view");dashboard.id="part2-dashboard-view";
rosterPanel.before(dashboard);

const board=el("section","part2-priority-board");board.id="part2-priority";
board.innerHTML='<div class="part2-panel-heading"><div><p class="part2-kicker">PART 2 · ROSTER</p><h2></h2><p class="part2-description"></p></div></div><div class="part2-board-actions"><label for="part2-priority-sort"></label><select id="part2-priority-sort" aria-label="Sort character priorities"></select></div><div class="part2-priority-list" id="part2-priority-list" aria-live="polite"></div>';
rosterPanel.before(board);
const sort=$("#part2-priority-sort");
sort.add(new Option("Fewest upgrades","fewest"));sort.add(new Option("Smallest ilvl gap","gap"));sort.add(new Option("Highest ilvl","highest"));
sort.onchange=renderPriority;

const conversion=el("section","part2-view-panel part2-conversion-view");conversion.id="part2-conversion-view";
const convertHead=el("div","part2-panel-heading");
const convertHeadText=el("div");
convertHeadText.append(el("p","part2-kicker","PART 2 · 16 SLOTS"),el("h2","",T("16-slot conversion details")),
 el("p","",T("Inspect gear origins, prior honing, special rules and provisional estimates without changing your character.")));
convertHead.append(convertHeadText);conversion.append(convertHead);
const selectWrap=el("label","part2-select-row");
selectWrap.append(el("span","",T("Select character")));
const characterSelect=el("select");characterSelect.id="part2-conversion-character";characterSelect.setAttribute("aria-label","Select character");
characterSelect.onchange=renderConversion;selectWrap.append(characterSelect);conversion.append(selectWrap);
const inputs=el("details","part2-original-details");
inputs.append(el("summary","",T("Existing piece ilvls (optional)")));
const inputBody=el("div","part2-original-body");
inputBody.append(el("p","",T("Enter the actual item level of each current piece to apply the official Tier 4 grade/refine table. Values are stored on this device only.")));
const inputGrid=el("div","part2-source-grid");inputBody.append(inputGrid);
inputs.append(inputBody);conversion.append(inputs);
const convertedSummary=el("div","part2-conversion-summary");conversion.append(convertedSummary);
const gearMap=el("section","visual-map-panel");gearMap.id="part2-gear-map";conversion.append(gearMap);
const gearGroups=el("div","part2-gear-groups");conversion.append(gearGroups);
conversion.append(el("p","part2-caveat",T("Exact grade/refine requires original item levels. Accessory origins are confirmed in the announcement; their own progression differs from weapon honing. Projected averages remain provisional.")));
const official=el("a","part2-official-link",T("Read official conversion rules"));
official.href="https://www.playlostark.com/en-us/news/articles/part-2-changes-gear-growth-systems";
official.target="_blank";official.rel="noopener noreferrer";conversion.append(official);
rosterPanel.before(conversion);

const materials=el("section","part2-view-panel part2-material-view");materials.id="part2-materials-view";
const materialsHead=el("div","part2-panel-heading");
materialsHead.append(el("p","part2-kicker","PART 2 · INVENTORY"),el("h2","",T("Your available inventory")),
 el("p","",T("Quantities entered by you and saved locally. No official Part 2 material costs are assumed.")));
materials.append(materialsHead);
const materialGrid=el("div","part2-material-grid");materials.append(materialGrid);
const materialActions=el("div","part2-material-actions");
const editMaterial=el("button","",T("Edit inventory and per-character requirements"));editMaterial.type="button";
editMaterial.onclick=function(){setView("planning",true);const first=$("#roster > .character-card:not([hidden]) .materials-planner");if(first){first.open=true;first.scrollIntoView({block:"start",behavior:"smooth"});}};
materialActions.append(editMaterial);materials.append(materialActions);
materials.append(el("p","part2-caveat",T("Open a character's Materials & Inventory tool to edit these amounts; your values are shared across the roster.")));
rosterPanel.before(materials);

function selectedChar(){const roster=getRoster();return roster.find(function(c){return c.name===characterSelect.value;})||roster[0]||null;}
function sourceKey(c){return String(c.region||"")+":"+String(c.name||"").toLowerCase();}
const originalKey="gearPlannerOriginalItemLevelsV1";
function readOriginals(){try{const x=JSON.parse(localStorage.getItem(originalKey)||"{}");return x&&typeof x==="object"&&!Array.isArray(x)?x:{};}catch{return {};}}
function sourceData(c){return readOriginals()[sourceKey(c)]||{};}
function setSource(c,key,value){
 const originals=readOriginals(),item=originals[sourceKey(c)]||{};
 if(value==="")delete item[key];else item[key]=value;
 originals[sourceKey(c)]=item;
 try{localStorage.setItem(originalKey,JSON.stringify(originals));}catch{}
 renderConversion();
}
function renderSourceInputs(c){
 inputGrid.replaceChildren();if(!c)return;
 const data=sourceData(c);
 SOURCES.forEach(function(name,i){
  const label=el("label","part2-source-field");label.append(el("span","",T(name)+" (ilvl)"));
  const input=el("input");input.type="number";input.step="0.01";input.min="50.01";input.max="1800";
  input.inputMode="decimal";input.placeholder=T("Not entered");input.value=data[i]===undefined?"":data[i];
  input.setAttribute("aria-label",T(name+" existing item level"));
  input.onchange=function(){
   if(input.value===""){setSource(c,String(i),"");return;}
   const n=Number(input.value);
   if(!Number.isFinite(n)||n<=50||n>1800){input.setCustomValidity(T("Enter a normal item level above 50 and up to 1800."));input.reportValidity();return;}
   input.setCustomValidity("");setSource(c,String(i),n);
  };
  label.append(input);inputGrid.append(label);
 });
 const vampLabel=el("label","part2-source-field");vampLabel.append(el("span","",T("Existing Vambraces honing")));
 const vamp=el("input");vamp.type="number";vamp.min="0";vamp.max="25";vamp.step="1";
 vamp.placeholder=T("Unknown");vamp.value=data.vambraces===undefined?"":data.vambraces;
 vamp.setAttribute("aria-label",T("Existing Vambraces honing level"));
 vamp.onchange=function(){
  if(vamp.value===""){setSource(c,"vambraces","");return;}
  const n=Number(vamp.value);
  if(!Number.isInteger(n)||n<0||n>25){vamp.setCustomValidity(T("Enter an integer from 0 to 25"));vamp.reportValidity();return;}
  vamp.setCustomValidity("");setSource(c,"vambraces",n);
 };
 vampLabel.append(vamp);inputGrid.append(vampLabel);
 const sidLabel=el("label","part2-source-field");sidLabel.append(el("span","",T("Existing Sidereal weapon ilvl (optional)")));
 const sid=el("input");sid.type="number";sid.step="0.01";sid.min="50.01";sid.max="9999";
 sid.inputMode="decimal";sid.placeholder=T("Not entered");sid.value=data.sidereal===undefined?"":data.sidereal;
 sid.setAttribute("aria-label",T("Existing Sidereal weapon ilvl (optional)"));
 sid.onchange=function(){
  if(sid.value===""){setSource(c,"sidereal","");return;}
  const n=Number(sid.value);
  if(!Number.isFinite(n)||n<=50||n>9999){sid.setCustomValidity(T("Enter a Sidereal item level greater than 50."));sid.reportValidity();return;}
  sid.setCustomValidity("");setSource(c,"sidereal",n);
 };
 sidLabel.append(sid);inputGrid.append(sidLabel);
 const makeSidField=(key,text,min,max)=>{
  const lab=el("label","part2-source-field");lab.append(el("span","",T(text)));
  const sel=el("select");sel.setAttribute("aria-label",T(text));
  sel.add(new Option(T("Not entered"),""));
  for(let n=min;n<=max;n++)sel.add(new Option(String(n),String(n)));
  sel.value=data[key]===undefined?"":String(data[key]);
  sel.onchange=()=>setSource(c,key,sel.value===""?"":Number(sel.value));
  lab.append(sel);inputGrid.append(lab);
 };
 makeSidField("siderealEvolution","Sidereal Evolution level",0,10);
 makeSidField("siderealElgic","Sidereal Elgic Infusion level",0,3);
 inputGrid.append(el("p","part2-source-hint",T("Select Evolution and Elgic Infusion to apply the published Sidereal table; otherwise no exact Sidereal replacement is calculated.")));
}
function syncCharacterSelect(){
 const roster=getRoster(),before=characterSelect.value;
 characterSelect.replaceChildren();
 for(const c of roster.filter(function(c){return valid(c.levels);}))characterSelect.add(new Option(c.name,c.name));
 if(before&&Array.from(characterSelect.options).some(function(o){return o.value===before;}))characterSelect.value=before;
}
function detailPill(text,css){return el("span","part2-detail-pill "+(css||""),text);}
function renderConversion(){
 if(main.dataset.part2View!=="conversion")return;
 syncCharacterSelect();const c=selectedChar();
 convertedSummary.replaceChildren();gearGroups.replaceChildren();gearMap.replaceChildren();
 if(!c||!valid(c.levels)){convertedSummary.append(el("p","",T("No characters yet. Import or create one in My Roster.")));inputGrid.replaceChildren();return;}
 renderSourceInputs(c);
 window.GearPlannerVisual?.renderGearMap(gearMap,c,T);
 convertedSummary.append(el("strong","",c.name),detailPill(T("Estimated ilvl")+": "+fmt(average(c.levels)),"provisional"));
 const data=sourceData(c),sourceLevels=SOURCES.map((_,i)=>data[i]===undefined?null:Number(data[i]));
 const sidereal=data.sidereal===undefined?null:Number(data.sidereal);
 const evolution=data.siderealEvolution===undefined?null:Number(data.siderealEvolution);
 const infusion=data.siderealElgic===undefined?null:Number(data.siderealElgic);
 const weapon=window.Part2Official?.selectedWeapon(sourceLevels[0],sidereal,evolution,infusion);
 if(weapon?.type==="sidereal"){
  convertedSummary.append(detailPill(T("Sidereal weapon is the higher-ilvl source"),"official"));
  convertedSummary.append(el("p","part2-caveat",T("Sidereal replacement depends on Evolution and Elgic Infusion. Exact new weapon item level cannot be inferred from these fields.")));
 }
 for(const group of ["Weapons","Armor","Artifacts","Accessories"]){
  const section=el("div","part2-gear-group");section.append(el("h3","",T(group)));
  const grid=el("div","part2-gear-grid");
  for(const slot of GEAR.filter(x=>x.group===group)){
   const card=el("article","part2-slot");
   const detail=window.Part2Official?.detail(slot.id,sourceLevels,sidereal,evolution,infusion);
   const known=detail?.sourceKnown===true,idx=detail?.sourceIndex;
   const sourceIsSidereal=detail?.sourceType==="sidereal";
   const level=known?c.levels[idx]:null;
   const mapped=known?detail.mapping:null;
   if(mapped?.grade)card.dataset.visualQuality=String(mapped.grade).toLowerCase();
   const head=el("div","part2-slot-head");
   head.append(el("strong","",T(slot.name)),detailPill(T(known?"Confirmed source":"Source not confirmed"),known?"official":"provisional"));card.append(head);
   const origin=known?(sourceIsSidereal?T("Sidereal weapon")+" ("+detail.itemLevel+" ilvl)":T(SOURCES[idx])+" (+"+level+")"):T("Not specified in official announcement");
   card.append(el("p","part2-from",T("Original gear")+": "+origin));
   const previous=slot.rule==="vambraces"?(data.vambraces===undefined?T("Unknown"):"+"+data.vambraces):
    slot.rule==="separate"?T("Not specified"):sourceIsSidereal?T("See Sidereal rules"):"+"+level;
   card.append(el("p","part2-from",T("Previous honing")+": "+previous));
   let honing=T("Not specified"),rule="The official announcement does not specify which original gear maps to this accessory.";
   if(slot.rule==="carry"){honing=sourceIsSidereal?(mapped?.newHoning===undefined?T("See Sidereal rules"):"+"+mapped.newHoning):"+"+level;rule="Same-slot honing carries over.";}
   if(slot.rule==="vambraces"){honing=data.vambraces===undefined?T("Unknown"):"+"+data.vambraces;rule="Existing Vambraces honing carries over separately; it is not the weapon honing.";}
   if(slot.rule==="belt"){honing="+0";rule="Belt starts honing from scratch; the weapon's honing level does not transfer.";}
   if(slot.rule==="separate")rule="Official item level source is confirmed, but the new slot's honing level is not specified here.";
   if(sourceIsSidereal)rule=mapped&&slot.id==="weapon"?"Sidereal Evolution and Elgic Infusion values matched the official transfer table.":"Sidereal replacement uses separate Evolution and Elgic Infusion rules. Exact converted item level is not calculated.";
   card.append(el("p","",T("New slot honing")+": "+honing));
   if(detail?.extraSlotHoningBasis===25){
    card.append(detailPill(T("Sidereal-derived extra gear uses +25 weapon basis"),"official"));
   }
   const result=el("div","part2-level-result");result.append(el("span","",T("New gear ilvl")));
   const tentative=known&&!sourceIsSidereal?fmt(CV[level-15]):"—";
   result.append(el("strong","",mapped?String(mapped.newIlvl??mapped.ilvl):tentative));
   let status=mapped?.newIlvl!==undefined?T("New Elgic Infusion")+": "+mapped.newElgic+" · "+T("Refine")+" "+mapped.newRefine:
    mapped?"Tier "+mapped.tier+" · "+T(mapped.grade)+" · "+T("Refine")+" "+mapped.refine:
    known&&!sourceIsSidereal?T("Provisional ilvl"):T("Not calculated");
   result.append(detailPill(status,mapped?"official":"provisional"));
   card.append(result);card.append(el("small","part2-rule",T(rule)));
   grid.append(card);
  }
  section.append(grid);gearGroups.append(section);
 }
 localize(gearGroups);
}
function renderPriority(){
 if(main.dataset.part2View!=="planning")return;
 board.querySelector("h2").textContent=T("Priority board");
 board.querySelector(".part2-description").textContent=T("Results use provisional conversion ilvls. Sorting by upgrades counts successful honing levels, not gold costs.");
 board.querySelector("label").textContent=T("Choose your next upgrade target");
 for(const option of sort.options){const labels={fewest:"Fewest upgrades",gap:"Smallest ilvl gap",highest:"Highest ilvl"};option.textContent=T(labels[option.value]);}
 const list=$("#part2-priority-list");list.replaceChildren();
 const data=priorities(getRoster());
 const sorter=sort.value;
 data.sort(function(a,b){
  if(sorter==="highest")return b.ilvl-a.ilvl||a.name.localeCompare(b.name);
  if(sorter==="gap")return a.gap-b.gap||a.steps-b.steps||a.name.localeCompare(b.name);
  return a.steps-b.steps||a.gap-b.gap||a.name.localeCompare(b.name);
 });
 if(!data.length){list.append(el("p","",T("No characters yet. Import or create one in My Roster.")));return;}
 data.forEach(function(c,index){
  const item=el("article","part2-priority-row");
  item.append(el("span","part2-rank",String(index+1)),el("strong","part2-priority-name",(c.favorite?"★ ":"")+c.name));
  const metrics=el("div","part2-priority-metrics");
  metrics.append(detailPill(T("Estimated ilvl")+": "+fmt(c.ilvl)));
  if(c.target===null)metrics.append(detailPill(T("Reached current estimate cap"),"official"));
  else{
   metrics.append(detailPill(T("Target")+": "+c.target));
   metrics.append(detailPill(T("Missing ilvl")+": "+fmt(c.gap)));
   metrics.append(detailPill(T("Successful levels")+": "+c.steps,"official"));
  }
  item.append(metrics);
  const open=el("button","part2-open",T("Open planner"));open.type="button";
  open.onclick=function(){
   setView("planning",false);
   const rows=Array.from(document.querySelectorAll("#roster-switcher .roster-nav-row"));
   const row=rows.find(function(r){return r.textContent.includes(c.name);});
   const target=row?.querySelector(".roster-navitem");if(target)target.click();
   $("#roster-section").scrollIntoView({block:"start",behavior:"smooth"});
  };
  item.append(open);list.append(item);
 });
}
function renderMaterials(){
 if(main.dataset.part2View!=="materials")return;
 materialGrid.replaceChildren();let inventory={};
 try{inventory=JSON.parse(localStorage.getItem("gearPlannerInventoryV1")||"{}")||{};}catch{}
 for(const [key,name] of [["gold","Gold"],["weaponStones","Weapon stones"],["armorStones","Armor stones"],["leaps","Leapstones"],["fusion","Fusion mats"],["shards","Shards"]]){
  const amount=inventory[key],validAmount=typeof amount==="number"&&Number.isFinite(amount)&&amount>=0;
  const card=el("div","part2-material-card");
  card.append(el("small","",T(name)),el("strong","",validAmount?amount.toLocaleString(locale==="es"?"es-ES":"en-US"):T("Not entered")));
  materialGrid.append(card);
 }
}
function setView(id,scroll){
 if(!tabButtons[id])id="roster";
 main.dataset.part2View=id;
 importPanel.hidden=id!=="roster";
 rosterPanel.hidden=id!=="roster"&&id!=="planning";
 board.hidden=id!=="planning";dashboard.hidden=id!=="dashboard";conversion.hidden=id!=="conversion";materials.hidden=id!=="materials";
 for(const [key,button] of Object.entries(tabButtons)){
  button.setAttribute("aria-selected",key===id?"true":"false");button.tabIndex=key===id?0:-1;
 }
 if(id==="planning")renderPriority();if(id==="dashboard")window.Part2Advanced?.renderDashboard(dashboard,T,getRoster(),window.Part2Insights);
 if(id==="conversion")renderConversion();if(id==="materials")renderMaterials();
 if(scroll)nav.scrollIntoView({block:"start",behavior:"smooth"});
}
function setLanguage(value){
 locale=supportedLocales.has(value)?value:"en";document.documentElement.lang=locale;
 document.title=locale==="en"?"Lost Ark Gear Conversion Planner":locale==="es"?"Lost Ark · Calculadora de conversión de equipo":window.GearPlannerAdditionalLanguages?.titles?.[locale]||"Lost Ark Gear Conversion Planner";
 try{localStorage.setItem("gearPlannerLanguageV1",locale);}catch{}
 lang.value=locale;
 for(const [id,text] of views)tabButtons[id].textContent=T(text);
 localize(document.body);
 if(versionInfo){const expanded=versionInfo.open;const replacement=window.Part2Advanced?.createVersionInfo(T);if(replacement){versionInfo.replaceWith(replacement);versionInfo=replacement;versionInfo.open=expanded;}}
 renderPriority();renderConversion();renderMaterials();
 if(main.dataset.part2View==="dashboard")window.Part2Advanced?.renderDashboard(dashboard,T,getRoster(),window.Part2Insights);
}
const obs=new MutationObserver(function(records){
 let rosterChanged=false;
 for(const record of records){
  if(rosterPanel.contains(record.target))rosterChanged=true;
  if(record.type==="characterData")localize(record.target);
  if(record.type==="attributes")localize(record.target);
  for(const node of record.addedNodes)localize(node);
 }
 if(rosterChanged&&main.dataset.part2View==="planning")renderPriority();
});
obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-label","title","placeholder"]});
window.addEventListener("storage",function(e){
 if(["gearPlanner","gearPlannerInventoryV1","gearPlannerHistoryV1",originalKey].includes(e.key)){
  if(main.dataset.part2View==="planning")renderPriority();
  if(main.dataset.part2View==="dashboard")window.Part2Advanced?.renderDashboard(dashboard,T,getRoster(),window.Part2Insights);
  if(main.dataset.part2View==="conversion")renderConversion();
  if(main.dataset.part2View==="materials")renderMaterials();
 }
});
setView("roster",false);setLanguage(locale);
})();