/* Dashboard presentation helpers. Game calculations stay in the original planner. */
(function(){
"use strict";
const slots=["weapon","helmet","shoulders","chest","pants","gloves"];
const labels=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const make=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=String(txt);return x};
const icon=(i,cls="gear-art")=>{const img=document.createElement("img");img.src="gear-icons/"+slots[i]+".svg";img.alt="";img.className=cls;img.loading="lazy";img.decoding="async";return img};
function state(c){
 if(c?.manualEdits)return {kind:"manual",text:"Manual edits",full:"Gear adjusted manually; reimport to verify current in-game item level."};
 const t=Number(c?.loadoutUpdated);
 if(Number.isFinite(t)&&t>0){
   const ms=t>1e11?t:t*1000;
   const days=Math.max(0,(Date.now()-ms)/86400000);
   if(days>7)return {kind:"stale",text:"Older gear",full:"Recorded "+Math.floor(days)+" days ago; refresh from Lost Ark Bible to verify."};
   return {kind:"fresh",text:"Synced",full:"Last recorded: "+new Date(ms).toLocaleString()};
 }
 return {kind:"unknown",text:"No gear date",full:"A reliable loadout timestamp is not available."};
}
function status(c,compact=false){
 const v=state(c),s=make("span","gear-status status-"+v.kind+(compact?" status-compact":""));
 const dot=make("span","status-dot");dot.setAttribute("aria-hidden","true");
 s.append(dot,document.createTextNode(v.text));s.title=v.full;
 return s;
}
function makeClassIcon(c,getClass,cls="preview-class-icon"){
 const name=getClass?.(c?.classId);if(!name)return null;
 const img=make("img",cls);img.src="class-icons/"+name+".svg";img.alt="";img.loading="lazy";img.decoding="async";img.onerror=()=>img.remove();return img;
}

/* Presentation preferences, class color accents, and visual honing comparisons. */
const VIEW_KEY="gearPlannerVisualModeV2";
let viewMode="detailed";
try{if(localStorage.getItem(VIEW_KEY)==="compact")viewMode="compact"}catch{}
const groups=[
 {names:["Berserker","Destroyer","Gunlancer","Paladin","Slayer","Valkyrie","Guardianknight"],accent:"#f1b878",glow:"rgba(235,162,94,.22)",surface:"#493224"},
 {names:["Arcanist","Summoner","Bard","Sorceress"],accent:"#cfb3fc",glow:"rgba(171,129,244,.23)",surface:"#352948"},
 {names:["Wardancer","Scrapper","Soulfist","Glaivier","Striker","Breaker"],accent:"#80dec6",glow:"rgba(87,210,174,.22)",surface:"#193e3f"},
 {names:["Deathblade","Shadowhunter","Reaper","Souleater"],accent:"#e2a2cd",glow:"rgba(216,113,176,.21)",surface:"#423046"},
 {names:["Sharpshooter","Deadeye","Artillerist","Machinist","Gunslinger"],accent:"#9ac8fc",glow:"rgba(107,159,238,.22)",surface:"#243f59"},
 {names:["Aeromancer","Artist","Wildsoul"],accent:"#97deee",glow:"rgba(100,196,226,.20)",surface:"#244658"}
];
function palette(c,getClass){
 const className=getClass?.(c?.classId)||"";
 return groups.find(g=>g.names.includes(className))||{accent:"#a7bff3",glow:"rgba(130,160,230,.16)",surface:"#283e61"};
}
function applyTheme(element,c,getClass){
 const v=palette(c,getClass);
 element.style.setProperty("--class-accent",v.accent);
 element.style.setProperty("--class-glow",v.glow);
 element.style.setProperty("--class-surface",v.surface);
 element.classList.add("class-tinted");
}
function setViewMode(next){
 viewMode=next==="compact"?"compact":"detailed";
 try{localStorage.setItem(VIEW_KEY,viewMode)}catch{}
 document.querySelectorAll("#roster > .character-card").forEach(card=>{card.dataset.view=viewMode});
 document.querySelectorAll(".visual-mode-button").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.mode===viewMode)));
}
function viewToolbar(){
 const wrap=make("div","view-toolbar");
 wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Choose character detail level");
 for(const [mode,label] of [["compact","Compact"],["detailed","Detailed"]]){
  const button=make("button","visual-mode-button",label);
  button.type="button";button.dataset.mode=mode;button.setAttribute("aria-pressed",String(mode===viewMode));
  button.onclick=()=>setViewMode(mode);
  wrap.append(button);
 }
 return wrap;
}
function gearPlate(levels,previous,after=false){
 const panel=make("div","comparison-panel"+(after?" comparison-future":""));
 panel.append(make("span","comparison-heading",after?"AFTER RECOMMENDED UPGRADES":"CURRENT GEAR"));
 const list=make("div","comparison-items");
 for(let i=0;i<6;i++){
  const changed=after&&previous[i]!==levels[i];
  const entry=make("div","comparison-item"+(changed?" changed":""));
  const artwork=make("span","comparison-icon");artwork.append(icon(i));
  const copy=make("div","comparison-copy");
  copy.append(make("span","",labels[i]),make("strong","",String("+"+levels[i])));
  entry.append(artwork,copy);
  if(changed)entry.append(make("span","comparison-boost","+"+(levels[i]-previous[i])));
  list.append(entry);
 }
 panel.append(list);return panel;
}
function beforeAfter(c,best){
 const out=make("div","gear-comparison visual-detail");
 const top=make("div","comparison-title-row");
 top.append(make("h4","","BEFORE / AFTER"),make("span","",best?.cost?"Highlighted = planned improvement":"No additional upgrade planned"));
 out.append(top);
 const columns=make("div","comparison-columns");
 columns.append(gearPlate(c.levels,c.levels));
 const arrow=make("span","comparison-separator","→");arrow.setAttribute("aria-hidden","true");columns.append(arrow);
 columns.append(gearPlate(best?.levels||c.levels,c.levels,true));
 out.append(columns);
 return out;
}
function honingRoute(c,best,ctx){
 const detail=make("details","honing-route visual-detail");
 const steps=[];
 if(best&&best.cost){
  for(let i=0;i<6;i++)for(let level=c.levels[i]+1;level<=best.levels[i];level++){
   const gain=(ctx.level(level)-ctx.level(level-1))*(i===0?6:2)/16;
   steps.push({slot:i,from:level-1,to:level,gain});
  }
 }
 const summary=make("summary","","VISUAL HONING ROUTE");
 const count=make("span","route-count",steps.length+" successful "+(steps.length===1?"level":"levels"));summary.append(count);detail.append(summary);
 if(!steps.length){detail.append(make("p","route-help","No additional honing is needed for this target."));return detail}
 detail.append(make("p","route-help","Illustrative order only: you may hone these pieces in any sequence. Each step shows its calculated contribution to the converted ilvl."));
 const list=make("ol","route-list");
 for(const [idx,step] of steps.entries()){
  const row=make("li","route-step");
  const marker=make("span","route-number",idx+1);marker.setAttribute("aria-hidden","true");
  const artwork=make("span","route-icon");artwork.append(icon(step.slot));
  const content=make("div","route-copy");
  content.append(make("strong","",labels[step.slot]+" · +"+step.from+" → +"+step.to));
  content.append(make("span","","+ "+ctx.fmt(step.gain)+" converted ilvl contribution"));
  row.append(marker,artwork,content);
  list.append(row);
 }
 detail.append(list);return detail;
}

function decorateCharacter(card,c,ctx){
 if(!card||!Array.isArray(c?.levels)||c.levels.length!==6)return;
 const target=ctx.selectedTarget(c),current=ctx.avg(c.levels);
 const best=target==null?null:ctx.plan(c.levels,target);
 applyTheme(card,c,ctx.iconForClass);
 card.dataset.view=viewMode;
 const head=card.querySelector(".char-head");
 if(head)head.append(viewToolbar());
 const title=card.querySelector(".character-title");
 if(title){const tag=status(c);tag.classList.add("character-state");title.append(tag)}
 const targetArea=card.querySelector(".target-area"),recommendation=card.querySelector(".recommendation");
 if(!targetArea||!recommendation)return;

 const track=make("div","milestone-card");
 const top=make("div","milestone-top"),left=make("div","milestone-title"),right=make("div","milestone-target");
 left.append(make("span","overline","CONVERSION PROGRESS"),make("strong","",target==null?"Max supported level reached":"Toward "+ctx.fmt(target)+" ilvl"));
 right.textContent=target==null?"MAX":ctx.fmt(current)+" / "+ctx.fmt(target);
 top.append(left,right);track.append(top);
 const rail=make("div","milestone-rail"),fill=make("div","milestone-fill");
 const start=target==null?1750:(target-current>5?1750:Math.floor(current/5)*5);
 const pct=target==null?100:Math.max(0,Math.min(100,100*(current-start)/Math.max(1,target-start)));
 fill.style.width=pct.toFixed(2)+"%";rail.setAttribute("role","progressbar");rail.setAttribute("aria-label","Progress toward converted ilvl target");
 rail.setAttribute("aria-valuemin","0");rail.setAttribute("aria-valuemax","100");rail.setAttribute("aria-valuenow",Math.round(pct).toString());rail.append(fill);track.append(rail);
 const foot=make("div","milestone-foot");
 foot.append(make("span","",target==null?"All available conversion milestones completed":ctx.fmt(Math.max(0,target-current))+" ilvl remaining"));
 foot.append(make("span","",target==null?"No more supported upgrades":best?best.cost+" successful honing "+(best.cost===1?"level":"levels")+" to plan":"No supported path"));
 track.append(foot);targetArea.after(track);

 recommendation.classList.add("recommendation-hero");
 recommendation.replaceChildren();
 const header=make("div","plan-hero-head");
 header.append(make("span","plan-icon","✦"),make("span","overline","RECOMMENDED HONING PLAN"));
 if(best&&best.cost)header.append(make("span","plan-tag",best.cost+" level"+(best.cost===1?"":"s")));
 recommendation.append(header);
 if(target==null){
   recommendation.classList.add("plan-complete");
   const completion=make("span","complete-symbol","✦");completion.setAttribute("aria-hidden","true");recommendation.append(completion);
   recommendation.append(make("strong","plan-title","Maximum supported conversion reached"),make("p","plan-description","You're at the highest supported conversion milestone (1815). No further upgrades are needed for this planner."));
 }else if(!best){
   recommendation.append(make("strong","plan-title","Target unavailable"),make("p","plan-description","The selected target is outside the available upgrade range."));
 }else if(best.cost===0){
   recommendation.classList.add("plan-complete");
   recommendation.append(make("strong","plan-title","Target already reached"),make("p","plan-description","Your current gear already meets the selected target. Nothing needs to be honed."));
 }else{
   recommendation.append(make("strong","plan-title",ctx.fmt(current)+"  →  "+ctx.fmt(ctx.avg(best.levels))+" ilvl"));
   recommendation.append(make("p","plan-description","Upgrade the highlighted pieces to reach "+target+" with the fewest successful honing levels."));
   const list=make("div","upgrade-list");
   best.levels.forEach((value,i)=>{
     if(value<=c.levels[i])return;
     const item=make("div","upgrade-chip");
     item.append(icon(i),make("span","upgrade-piece",labels[i]),make("strong","upgrade-level","+"+c.levels[i]+" → +"+value));
     list.append(item);
   });
   recommendation.append(list);
 }

 const section=make("div","gear-showcase");
 const titleRow=make("div","gear-showcase-head");
 titleRow.append(make("h4","","CURRENT EQUIPMENT"),make("span","","Select a piece to inspect its upgrade"));
 section.append(titleRow);
 const grid=make("div","gear-showcase-grid");
 c.levels.forEach((level,i)=>{
   const chosen=Boolean(best&&best.levels[i]>level);
   const item=make("button","gear-slot"+(chosen?" is-upgrade":""));item.type="button";
   const after=chosen?best.levels[i]:level;
   const gain=(ctx.level(after)-ctx.level(level))*(i===0?6:2)/16;
   item.setAttribute("aria-label",labels[i]+", currently +"+level+(chosen?", recommended +"+after+", adds "+ctx.fmt(gain)+" converted ilvl":", no upgrade recommended")+". Select for details.");
   item.setAttribute("aria-expanded","false");
   const art=make("span","gear-icon-wrap");art.append(icon(i));item.append(art);
   item.append(make("span","gear-label",labels[i]));
   item.append(make("strong","gear-value","+"+level));
   if(chosen)item.append(make("small","gear-next","→ +"+best.levels[i]));
   const tooltip=make("span","gear-tooltip");tooltip.setAttribute("role","tooltip");
   tooltip.append(make("strong","gear-tooltip-title",labels[i]));
   const values=make("span","gear-tooltip-values");
   values.append(make("span","","Current +"+level),make("span","",chosen?"Recommended +"+after:"No upgrade needed"));
   tooltip.append(values,make("span","gear-tooltip-gain",chosen?"+"+ctx.fmt(gain)+" converted ilvl":"No additional ilvl required"));
   item.append(tooltip);
   item.onclick=()=>{
     const open=item.getAttribute("aria-expanded")!=="true";
     grid.querySelectorAll(".gear-slot").forEach(el=>el.setAttribute("aria-expanded","false"));
     item.setAttribute("aria-expanded",String(open));
   };
   item.onkeydown=e=>{if(e.key==="Escape"){item.setAttribute("aria-expanded","false");item.focus()}};
   grid.append(item);
 });
 section.append(grid);recommendation.after(section);
 section.after(beforeAfter(c,best),honingRoute(c,best,ctx));
}
window.GearDashboard={decorateCharacter,slotIcon:icon,status,state,makeClassIcon,applyTheme,setViewMode,getViewMode:()=>viewMode};
})();