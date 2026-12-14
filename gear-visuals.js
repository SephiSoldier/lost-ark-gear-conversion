/* Lost Ark visual enhancement suite: presentation only, no API or storage changes.
 * Cards, confirmed gear lineage, rarity cues, dashboard visualizations and sidebar.
 * All gear connections come from the existing Part 2 slot model, not guesses. */
(function(){
"use strict";
const SOURCE=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const GLYPHS=["⚔","♜","✦","◆","◇","⬟"];
const COLORS=["gold","blue","violet","teal","amber","rose"];
const mk=(tag,cls,value)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;
 if(value!==undefined)n.textContent=String(value);return n;
};
const tr=txt=>window.GearPlannerI18n?.translate?.(String(txt))||String(txt);
const valid=c=>c&&typeof c.name==="string"&&Array.isArray(c.levels)&&c.levels.length===6;
function accent(className){
 if(!className)return "gold";
 let hash=0;for(const c of String(className))hash=(hash*31+c.codePointAt(0))>>>0;
 return COLORS[hash%COLORS.length];
}
function classAvatar(c,ctx){
 const asset=ctx.iconForClass?.(c.classId);
 const frame=mk("span","visual-avatar");
 if(asset){
  const img=mk("img");img.src="class-icons/"+asset+".svg";img.alt="";img.loading="lazy";img.decoding="async";
  img.onerror=()=>{img.remove();frame.textContent=c.name.trim().slice(0,2).toUpperCase()||"LA"};
  frame.append(img);
 }else frame.textContent=c.name.trim().slice(0,2).toUpperCase()||"LA";
 return frame;
}
function stat(label,value){
 const cell=mk("div","visual-profile-stat");cell.append(mk("small","",tr(label)),mk("strong","",value));return cell;
}
function decorateCharacter(card,c,ctx){
 if(!card||!valid(c)||!Array.isArray(c.levels)||card.querySelector(".visual-character-profile"))return;
 const converted=ctx.avg(c.levels),target=ctx.selectedTarget(c);
 if(!Number.isFinite(converted))return;
 const klass=ctx.iconForClass?.(c.classId)||c.classId||"";
 card.classList.add("visual-enhanced");
 card.dataset.visualAccent=accent(klass);
 card.dataset.visualFavorite=c.favorite===true?"true":"false";
 const bar=mk("div","visual-character-profile");
 const meta=mk("div","visual-profile-identity");
 meta.append(classAvatar(c,ctx));
 const text=mk("div","visual-profile-meta");
 text.append(mk("span","visual-profile-kicker",tr("ARKESIA · CHARACTER PROFILE")));
 text.append(mk("strong","visual-profile-class",String(klass)||tr("Adventurer")));
 if(c.favorite===true)text.append(mk("span","visual-favorite-label",tr("★ Favorite")));
 meta.append(text);bar.append(meta);
 const metrics=mk("div","visual-profile-stats");
 metrics.append(
  stat("Current ilvl",Number.isFinite(c.currentIlvl)&&c.currentIlvl>0?ctx.fmt(c.currentIlvl):"—"),
  stat("Estimated converted ilvl",ctx.fmt(converted)),
  stat("Target",target===null?tr("MAX · 1815"):String(target))
 );
 bar.append(metrics);
 const note=mk("p","visual-profile-note",tr("Converted ilvl is a planning estimate, not a confirmed in-game result."));
 bar.append(note);
 card.querySelector(".char-head")?.after(bar);
}
function updateSidebar(character,ctx){
 const sidebar=document.querySelector("#roster-sidebar");
 if(!sidebar)return;
 let card=sidebar.querySelector(".visual-selected-card");
 if(!valid(character)){
  card?.remove();return;
 }
 if(!card){card=mk("div","visual-selected-card");sidebar.querySelector(".roster-sidebar-head")?.after(card);}
 card.replaceChildren();card.dataset.visualAccent=accent(ctx.iconForClass?.(character.classId)||character.classId);
 const title=mk("small","visual-selected-caption",tr("SELECTED ADVENTURER"));
 const identity=mk("div","visual-selected-identity");
 identity.append(classAvatar(character,ctx));
 const copy=mk("div","visual-selected-copy");copy.append(mk("strong","",character.name),mk("span","",String(ctx.iconForClass?.(character.classId)||character.classId||tr("Adventurer"))));identity.append(copy);
 card.append(title,identity);
 const converted=ctx.avg(character.levels),target=ctx.selectedTarget(character);
 const foot=mk("div","visual-selected-foot");
 foot.append(mk("span","",tr("Converted ilvl")+": "+ctx.fmt(converted)),mk("span","",tr("Target")+": "+(target??"MAX")));
 card.append(foot);
}
function decorateDashboard(host,data,T){
 const metrics=host?.querySelector(".part2-dashboard-metrics");
 if(!metrics||host.querySelector(".visual-dashboard-insights"))return;
 const wrapper=mk("section","visual-dashboard-insights");
 wrapper.append(mk("h3","",T("Roster completion & milestones")));
 const inside=mk("div","visual-dashboard-insights-grid");
 const achieved=data.reached,total=data.entries.length,percent=total?Math.round(achieved/total*100):0;
 const donut=mk("div","visual-dashboard-donut");
 donut.style.setProperty("--completion-angle",percent*3.6+"deg");
 donut.setAttribute("role","img");
 donut.setAttribute("aria-label",T("Targets reached")+": "+achieved+" / "+total+" · "+percent+"%");
 const center=mk("span","visual-donut-center");
 center.append(mk("strong","",percent+"%"),mk("small","",T("Targets reached")));
 donut.append(center);
 const legend=mk("div","visual-dashboard-legend");
 legend.append(mk("strong","",achieved+" / "+total),mk("span","",T("Characters at target")));
 const circle=mk("div","visual-dashboard-circle");circle.append(donut,legend);inside.append(circle);
 const levels=mk("div","visual-dashboard-milestones");
 levels.append(mk("p","visual-dashboard-title",T("Projected ilvl milestones")));
 for(const ilvl of [1775,1800,1810,1815]){
  const count=data.entries.filter(x=>x.ilvl+0.001>=ilvl).length;
  const item=mk("div","visual-dashboard-milestone");
  const heading=mk("div","visual-dashboard-milestone-head");
  heading.append(mk("strong","",ilvl+" ilvl"),mk("span","",count+" / "+total));
  const rail=mk("div","visual-dashboard-milestone-rail"),bar=mk("span","visual-dashboard-milestone-fill");
  bar.style.width=(total?count/total*100:0)+"%";rail.append(bar);
  rail.setAttribute("role","progressbar");rail.setAttribute("aria-label",ilvl+" ilvl "+T("Characters at milestone"));
  rail.setAttribute("aria-valuemin","0");rail.setAttribute("aria-valuemax",String(total));rail.setAttribute("aria-valuenow",String(count));
  item.append(heading,rail);levels.append(item);
 }
 inside.append(levels);wrapper.append(inside);
 wrapper.append(mk("p","visual-dashboard-disclaimer",T("These milestones use estimated converted ilvl; they are not official character power ratings.")));
 metrics.after(wrapper);
}
const svgNS="http://www.w3.org/2000/svg";
const addSvg=(parent,tag,attributes)=>{
 const node=document.createElementNS(svgNS,tag);
 for(const [k,v] of Object.entries(attributes||{}))node.setAttribute(k,String(v));
 parent.append(node);return node;
};
function renderGearMap(host,character,T){
 if(!host)return;
 host.replaceChildren();
 if(!valid(character))return;
 const slots=window.Part2Insights?.slots;
 if(!Array.isArray(slots)||slots.length!==16)return;
 const title=mk("div","visual-map-heading");
 const intro=mk("div");intro.append(mk("p","part2-kicker",T("CONFIRMED SOURCE LINKS")),mk("h3","",T("From 6 pieces to 16 slots")));
 intro.append(mk("p","",T("Select an original item or a new slot to highlight its conversion path.")));
 title.append(intro);host.append(title);
 const scroll=mk("div","visual-map-scroll");
 scroll.setAttribute("tabindex","0");scroll.setAttribute("role","region");
 scroll.setAttribute("aria-label",T("Interactive 6 to 16 equipment connections"));
 const stage=mk("div","visual-map-stage");
 const left=mk("div","visual-map-sources"),right=mk("div","visual-map-targets");
 const svg=addSvg(stage,"svg",{class:"visual-map-lines",viewBox:"0 0 820 720",preserveAspectRatio:"none","aria-hidden":"true"});
 const pathItems=[],sourceNodes=[],targetNodes=[];
 const descriptions=SOURCE.map((x,i)=>slots.filter(v=>v.source===i).length);
 const status=mk("p","visual-map-status");status.setAttribute("aria-live","polite");
 let selected=0;
 function choose(i){
  if(!Number.isInteger(i)||i<0||i>5)return;
  selected=i;
  sourceNodes.forEach((b,j)=>{
   const chosen=j===i;b.classList.toggle("is-selected",chosen);b.classList.toggle("is-muted",!chosen);b.setAttribute("aria-pressed",String(chosen));
  });
  targetNodes.forEach(({button,source})=>{
   button.classList.toggle("is-selected",source===i);button.classList.toggle("is-muted",source!==i);
   button.setAttribute("aria-pressed",String(source===i));
  });
  pathItems.forEach(({path,source})=>{path.classList.toggle("is-selected",source===i);path.classList.toggle("is-muted",source!==i);});
  status.textContent=T(SOURCE[i])+": "+descriptions[i]+" "+T("connected slots");
 }
 for(let i=0;i<6;i++){
  const button=mk("button","visual-map-source");button.type="button";button.dataset.source=String(i);
  button.setAttribute("aria-label",T(SOURCE[i])+" +"+character.levels[i]+", "+descriptions[i]+" "+T("connected slots"));
  const head=mk("span","visual-map-source-head");head.append(mk("span","visual-map-glyph",GLYPHS[i]),mk("strong","",T(SOURCE[i])));
  button.append(head,mk("small","", "+"+character.levels[i]+" · "+descriptions[i]+" "+T("slots")));
  button.onclick=()=>choose(i);sourceNodes.push(button);left.append(button);
 }
 for(let i=0;i<slots.length;i++){
  const slot=slots[i],source=slot.source;
  if(!Number.isInteger(source)||source<0||source>5)continue;
  const path=addSvg(svg,"path",{
   d:"M 224 "+((source+.5)*120)+" C 344 "+((source+.5)*120)+", 458 "+((i+.5)*45)+", 570 "+((i+.5)*45),
   class:"visual-map-link", "data-source":source,fill:"none"
  });pathItems.push({path,source});
  const button=mk("button","visual-map-target");button.type="button";button.dataset.source=String(source);
  button.setAttribute("aria-label",T(slot.name)+" · "+T("From")+" "+T(SOURCE[source]));
  const name=mk("strong","",T(slot.name));button.append(name,mk("span","",T(SOURCE[source])));
  button.onclick=()=>choose(source);right.append(button);targetNodes.push({button,source});
 }
 stage.append(left,right);scroll.append(stage);host.append(scroll,status);
 const note=mk("p","visual-map-note",T("The lines show officially announced item-level origins. Honing and actual refining progress follow separate rules."));
 host.append(note);
 choose(selected);
}
window.GearPlannerVisual=Object.freeze({accent,decorateCharacter,updateSidebar,decorateDashboard,renderGearMap});
})();