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
function decorateCharacter(card,c,ctx){
 if(!card||!Array.isArray(c?.levels)||c.levels.length!==6)return;
 const target=ctx.selectedTarget(c),current=ctx.avg(c.levels);
 const best=target==null?null:ctx.plan(c.levels,target);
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
   recommendation.append(make("strong","plan-title","Maximum supported conversion reached"),make("p","plan-description","No additional honing is needed within the supported conversion range."));
 }else if(!best){
   recommendation.append(make("strong","plan-title","Target unavailable"),make("p","plan-description","The selected target is outside the available upgrade range."));
 }else if(best.cost===0){
   recommendation.append(make("strong","plan-title","Target already reached"),make("p","plan-description","Your gear already meets the chosen converted item level."));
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
 titleRow.append(make("h4","","CURRENT EQUIPMENT"),make("span","",best?.cost?"Golden borders = recommended upgrades":"Six conversion pieces"));
 section.append(titleRow);
 const grid=make("div","gear-showcase-grid");
 c.levels.forEach((level,i)=>{
   const chosen=Boolean(best&&best.levels[i]>level);
   const item=make("div","gear-slot"+(chosen?" is-upgrade":""));
   if(chosen)item.title="Recommended: +"+level+" → +"+best.levels[i];
   const art=make("span","gear-icon-wrap");art.append(icon(i));item.append(art);
   item.append(make("span","gear-label",labels[i]));
   item.append(make("strong","gear-value","+"+level));
   if(chosen)item.append(make("small","gear-next","→ +"+best.levels[i]));
   grid.append(item);
 });
 section.append(grid);recommendation.after(section);
}
window.GearDashboard={decorateCharacter,slotIcon:icon,status,state,makeClassIcon};
})();