/* Optional Part 2 planning tools. Local, explicit actions: never send user data to a server. */
(function(){
"use strict";
const $=q=>document.querySelector(q);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};
const valid=a=>Array.isArray(a)&&a.length===6&&a.every(n=>Number.isInteger(n)&&n>=15&&n<=25);
const names=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const keys={cost:"gearPlannerCostsV1",inventory:"gearPlannerInventoryV1",history:"gearPlannerHistoryV1",check:"gearPlannerChecklistV1",priority:"gearPlannerPriorityTargetV1"};
const materials=[["gold","Gold"],["weaponStones","Weapon stones"],["armorStones","Armor stones"],["leaps","Leapstones"],["fusion","Fusion mats"],["shards","Shards"]];
const rates=[["weaponGold","Weapon gold / successful level"],["armorGold","Armor gold / successful level"],["weaponStones","Weapon stones / weapon level"],["armorStones","Armor stones / armor level"],["leaps","Leapstones / successful level"],["fusion","Fusion mats / successful level"],["shards","Shards / successful level"]];
const tasks=[
 ["sync","Refresh your Lost Ark Bible roster"],
 ["inspect","Review the 16 converted-slot projections"],
 ["priorities","Set your character target milestones"],
 ["materials","Check your materials and exchange tokens"],
 ["bracelet","Read the official bracelet, gem and accessory conversion notes"],
 ["backup","Export a JSON roster backup"],
 ["news","Review the official Part 2 announcement"]
];
const num=v=>Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1e9?Number(v):0;
const read=key=>{try{const v=JSON.parse(localStorage.getItem(key)||"{}");return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}catch{return {}}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const format=n=>Math.ceil(n).toLocaleString("en-US");
function requirements(before,after,settings){
 if(!valid(before)||!valid(after)||after.some((n,i)=>n<before[i]))throw Error("Invalid planning levels");
 const w=after[0]-before[0],a=after.slice(1).reduce((sum,n,i)=>sum+n-before[i+1],0);
 return {
  successes:w+a,gold:w*num(settings.weaponGold)+a*num(settings.armorGold),
  weaponStones:w*num(settings.weaponStones),armorStones:a*num(settings.armorStones),
  leaps:(w+a)*num(settings.leaps),fusion:(w+a)*num(settings.fusion),shards:(w+a)*num(settings.shards)
 };
}
function recordHistory(roster,avg){
 const history=read(keys.history);let changed=false;
 for(const c of roster){
  if(!valid(c.levels))continue;
  const key=String(c.name||"").toLowerCase(),list=Array.isArray(history[key])?history[key]:[];
  const previous=list[list.length-1];
  if(previous?.levels?.every((n,i)=>n===c.levels[i]))continue;
  history[key]=[...list,{time:Date.now(),levels:[...c.levels],ilvl:Math.round(avg(c.levels)*100)/100}].slice(-30);
  changed=true;
 }
 if(changed)save(keys.history,history);
 return history;
}
async function copy(value,button,label){
 try{await navigator.clipboard.writeText(value);const before=button.textContent;button.textContent=label||"Copied!";setTimeout(()=>{if(button.isConnected)button.textContent=before},1900)}
 catch{window.prompt("Copy:",value)}
}
function payload(c){
 if(!valid(c.levels))throw Error("Invalid levels");
 const name=String(c.name||"Character").slice(0,70).replace(/[\n\r<>]/g," ");
 const mode=c.targetMode==="auto"||!Number.isInteger(Number(c.targetMode))?"auto":String(c.targetMode);
 return {v:1,name,classId:typeof c.classId==="string"?c.classId.slice(0,60):"",levels:[...c.levels],targetMode:mode};
}
function fromShare(encoded){
 if(typeof encoded!=="string"||encoded.length>2000)throw Error("Invalid shared build");
 const raw=JSON.parse(decodeURIComponent(encoded));
 if(!raw||raw.v!==1||!valid(raw.levels)||typeof raw.name!=="string")throw Error("Unsupported shared build");
 return payload(raw);
}
function sharedURL(c){return location.origin+location.pathname+"#build="+encodeURIComponent(JSON.stringify(payload(c)))}
function sharedPreview(ctx){
 const parent=$("#shared-build-preview");if(!parent)return;
 parent.replaceChildren();
 if(!location.hash.startsWith("#build=")){parent.hidden=true;return}
 parent.hidden=false;
 let c;
 try{c=fromShare(location.hash.slice(7))}
 catch{parent.append(el("p","","This shared build link is invalid or outdated."));return}
 const current=ctx.avg(c.levels),wanted=Number(c.targetMode);
 const target=Number.isFinite(wanted)&&wanted>current&&wanted<=1815?wanted:(current<1815?Math.min(1815,Math.floor(current/5)*5+5):null);
 const best=target==null?null:ctx.plan(c.levels,target);
 const box=el("div","shared-build-card");
 box.append(el("small","shared-badge","READ-ONLY SHARED CHARACTER BUILD"),el("h3","",c.name));
 box.append(el("p","",ctx.fmt(current)+" converted ilvl · "+(target==null?"Max supported":target+" target")));
 const equipment=el("div","shared-build-gear");
 c.levels.forEach((value,i)=>equipment.append(el("span","",names[i]+" +"+value)));
 box.append(equipment);
 const advice=best&&best.cost?
  "Recommended upgrades: "+best.levels.map((n,i)=>n>c.levels[i]?names[i]+" +"+n:"").filter(Boolean).join(" · ")+" ("+best.cost+" successful levels)":
  "No additional upgrades required for the selected target.";
 box.append(el("p","",advice),el("small","planner-note","This link is a snapshot, not live Bible data. Your saved roster is unchanged."));
 const close=el("button","secondary-btn","Close preview");close.type="button";
 close.onclick=()=>{history.replaceState(history.state,"",location.pathname+location.search);sharedPreview(ctx)};
 box.append(close);parent.append(box);
}
function materialsCard(c,ctx){
 const details=el("details","planner-utility-details materials-planner");
 details.append(el("summary","","Material needs & inventory"));
 const body=el("div","planner-utility-body");
 body.append(el("p","planner-note","Enter your own amounts per successful honing level and available materials. Estimates are not official Part 2 recipes, market prices or guaranteed costs."));
 const target=ctx.selectedTarget(c),best=target==null?null:ctx.plan(c.levels,target);
 const settings=read(keys.cost),inventory=read(keys.inventory);
 const form=el("div","materials-config"),left=el("div","materials-input-section"),right=el("div","materials-input-section");
 left.append(el("h5","","Assumed costs per level"));right.append(el("h5","","Materials in inventory"));
 const leftGrid=el("div","materials-input-grid"),rightGrid=el("div","materials-input-grid");
 const output=el("div","materials-table-container");
 function field(label,key,data,storage,parent){
  const block=el("label","materials-input-field");
  block.append(el("span","",label));
  const input=el("input");input.type="number";input.min="0";input.max="1000000000";input.step="1";input.inputMode="numeric";
  input.value=String(num(data[key]));input.setAttribute("aria-label",label);
  input.onchange=()=>{data[key]=num(input.value);input.value=String(data[key]);save(storage,data);refresh()};
  block.append(input);parent.append(block);
 }
 for(const [key,label] of rates)field(label,key,settings,keys.cost,leftGrid);
 for(const [key,label] of materials)field(label+" available",key,inventory,keys.inventory,rightGrid);
 left.append(leftGrid);right.append(rightGrid);form.append(left,right);body.append(form,output);
 function refresh(){
  output.replaceChildren();
  if(!best){output.append(el("p","planner-note","No remaining target to calculate."));return}
  const req=requirements(c.levels,best.levels,settings);
  output.append(el("p","materials-result-title",req.successes+" successful honing levels to reach "+target));
  const table=el("table","material-table"),head=el("tr");
  for(const name of ["Material","Need","Have","Missing"])head.append(el("th","",name));table.append(head);
  for(const [key,label]of materials){
   const needed=Math.ceil(req[key]),have=num(inventory[key]),missing=Math.max(0,needed-have);
   const row=el("tr");row.append(el("td","",label),el("td","",format(needed)),el("td","",format(have)),el("td",missing?"material-missing":"material-covered",format(missing)));
   table.append(row);
  }
  const sc=el("div","scroll");sc.append(table);output.append(sc);
  output.append(el("small","planner-note","No honing failure chance, market exchange rate or future recipe is assumed. The values above are user-defined."));
 }
 refresh();details.append(body);return details;
}
function historyCard(c,records,ctx){
 const list=records[String(c.name||"").toLowerCase()]||[];
 const details=el("details","planner-utility-details progress-history");
 details.append(el("summary","","Local progress history ("+list.length+")"));
 const body=el("div","planner-utility-body");
 if(list.length<2)body.append(el("p","planner-note","Your next recorded gear change will appear here. This history is kept only on this device."));
 else{
  const delta=list[list.length-1].ilvl-list[0].ilvl;
  body.append(el("strong","history-summary",(delta>=0?"+":"")+ctx.fmt(delta)+" estimated converted ilvl since first recorded snapshot"));
  const table=el("table","history-table"),head=el("tr");
  for(const heading of ["Date","Converted ilvl","Change"])head.append(el("th","",heading));table.append(head);
  for(let i=list.length-1;i>=Math.max(0,list.length-10);i--){
   const item=list[i],prior=list[Math.max(0,i-1)],gain=item.ilvl-prior.ilvl;
   const tr=el("tr");
   tr.append(el("td","",new Date(item.time).toLocaleString()),el("td","",ctx.fmt(item.ilvl)),el("td",gain>0?"material-covered":"",(gain>=0?"+":"")+ctx.fmt(gain)));
   table.append(tr);
  }
  const scroll=el("div","scroll");scroll.append(table);body.append(scroll);
 }
 details.append(body);return details;
}
function diagnosticPanel(roster){
 const details=el("details","planner-utility-details diagnostics-panel");
 details.append(el("summary","","Report an issue · Privacy-safe diagnostics"));
 const body=el("div","planner-utility-body");
 body.append(el("p","planner-note","Describe the problem, then copy a report to share on Discord. No report is sent automatically; no character names or credentials are included."));
 const label=el("label","diagnostic-text-field","What happened?");
 const input=el("textarea");input.rows=3;input.maxLength=800;input.placeholder="Describe the issue (do not enter private account details)";label.append(input);body.append(label);
 const button=el("button","secondary-btn","Copy diagnostic report");button.type="button";
 button.onclick=()=>{
  const text=[
   "Lost Ark Gear Conversion Planner • diagnostic report",
   "Date: "+new Date().toISOString(),
   "Page: "+location.origin+location.pathname,
   "Viewport: "+window.innerWidth+"x"+window.innerHeight,
   "Saved characters count: "+roster.length,
   "Bible connection active: "+(window.BibleRosterConnection?.token()?"yes":"no"),
   "Problem: "+input.value.trim().slice(0,800)
  ].join("\n");
  copy(text,button,"Report copied!");
 };
 body.append(button);details.append(body);return details;
}
let lastCtx=null;
function globalPanel(roster,ctx){
 const parent=$("#planner-utility-panel");if(!parent)return;
 const opened=parent.open;
 parent.replaceChildren();parent.append(el("summary","","Part 2 toolkit · Priority & checklist"));
 const body=el("div","planner-utility-body");
 const controls=el("div","priority-controls"),label=el("label","priority-target-field","Prioritize toward");
 const select=el("select");select.setAttribute("aria-label","Priority milestone");
 let goal=Number(localStorage.getItem(keys.priority)||1810);
 if(![1800,1810,1815].includes(goal))goal=1810;
 for(const target of [1800,1810,1815])select.add(new Option(target+" ilvl",String(target)));
 select.value=String(goal);
 select.onchange=()=>{localStorage.setItem(keys.priority,select.value);globalPanel(roster,ctx)};
 label.append(select);controls.append(label,el("p","planner-note","Fewest successful honing levels needed to reach the selected target."));
 body.append(controls);
 const ready=roster.filter(c=>valid(c.levels)).map(c=>{
  const ilvl=ctx.avg(c.levels),plan=ilvl>=goal?{cost:0}:ctx.plan(c.levels,goal);
  return {c,ilvl,steps:plan?plan.cost:null};
 }).filter(x=>x.steps!==0).sort((a,b)=>(a.steps??Infinity)-(b.steps??Infinity)||b.ilvl-a.ilvl).slice(0,5);
 if(!ready.length)body.append(el("p","planner-note",roster.length?"All characters have reached that milestone.":"Import characters to see upgrade priorities."));
 else{
  const ranked=el("div","priority-roster");
  for(const [i,item]of ready.entries()){
   const row=el("div","priority-character");
   row.append(el("span","priority-number",i+1));
   const person=el("div","priority-copy");
   person.append(el("strong","",item.c.name),el("small","",ctx.fmt(item.ilvl)+" converted ilvl"));
   row.append(person,el("span","priority-levels",item.steps===null?"Unavailable":item.steps+" levels"));
   const open=el("button","secondary-btn","View");open.type="button";open.onclick=()=>ctx.selectCharacter?.(item.c.name);
   row.append(open);ranked.append(row);
  }
  body.append(ranked);
 }
 const checklist=el("div","planner-checklist");checklist.append(el("h4","","Part 2 preparation checklist"));
 const state=read(keys.check);
 const progress=el("p","planner-checklist-progress");
 const redraw=()=>{progress.textContent=tasks.filter(([key])=>state[key]).length+" / "+tasks.length+" completed"};
 redraw();checklist.append(progress);
 for(const [key,description]of tasks){
  const label=el("label","checklist-item"),cb=el("input");cb.type="checkbox";cb.checked=state[key]===true;
  cb.onchange=()=>{state[key]=cb.checked;save(keys.check,state);redraw()};
  label.append(cb,el("span","",description));checklist.append(label);
 }
 const news=el("a","planner-official-link","Official Part 2 rules");news.href="https://www.playlostark.com/en-us/news/articles/part-2-changes-gear-growth-systems";news.target="_blank";news.rel="noopener noreferrer";checklist.append(news);
 body.append(checklist,diagnosticPanel(roster));parent.append(body);parent.open=opened;
}
let hashListener=false;
function render(roster,ctx){
 lastCtx=ctx;
 const records=recordHistory(roster,ctx.avg);
 document.querySelectorAll("#roster > .character-card").forEach((card,i)=>{
  const c=roster[i];if(!c||!valid(c.levels))return;
  card.querySelectorAll(".planner-utility-block").forEach(x=>x.remove());
  const section=el("div","planner-utility-block");
  section.append(materialsCard(c,ctx),historyCard(c,records,ctx));
  const share=el("div","planner-sharing-tools");
  const button=el("button","secondary-btn share-build","Share this build");button.type="button";
  button.onclick=()=>copy(sharedURL(c),button,"Build link copied!");
  share.append(button,el("span","planner-share-note","Read-only link: shares this name, class, gear + levels and target only."));
  section.append(share);
  const anchor=card.querySelector(".conversion-lab");
  if(anchor)anchor.after(section);else card.append(section);
 });
 globalPanel(roster,ctx);
 sharedPreview(ctx);
 if(!hashListener){hashListener=true;window.addEventListener("hashchange",()=>{if(lastCtx)sharedPreview(lastCtx)})}
}
window.PlannerUtilities={render,requirements,payload,fromShare,sharedURL,recordHistory};
})();