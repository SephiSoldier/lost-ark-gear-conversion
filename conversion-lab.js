/* Part 2 gear conversion preview and non-destructive what-if laboratory.
 * Official slot lineage: six derived from the weapon and two from each armor piece.
 * Converted item-level values use the existing planner's provisional conversion table.
 */
(function(){
"use strict";
const SOURCE_NAMES=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const ICONS=["weapon","helmet","shoulders","chest","pants","gloves"];
const SLOTS=[
 {id:"weapon",label:"Weapon",group:"Weapons",source:0},
 {id:"vambraces",label:"Vambraces",group:"Weapons",source:0},
 {id:"helm",label:"Helm",group:"Armor",source:1},
 {id:"pauldrons",label:"Pauldrons",group:"Armor",source:2},
 {id:"chestpiece",label:"Chestpiece",group:"Armor",source:3},
 {id:"pants",label:"Pants",group:"Armor",source:4},
 {id:"gloves",label:"Gloves",group:"Armor",source:5},
 {id:"belt",label:"Belt",group:"Armor",source:0},
 {id:"halidom",label:"Halidom",group:"Artifacts",source:0},
 {id:"sigil",label:"Sigil",group:"Artifacts",source:0},
 {id:"necklace",label:"Necklace",group:"Accessories",source:1},
 {id:"earring1",label:"Earring I",group:"Accessories",source:2},
 {id:"earring2",label:"Earring II",group:"Accessories",source:3},
 {id:"ring1",label:"Ring I",group:"Accessories",source:4},
 {id:"ring2",label:"Ring II",group:"Accessories",source:5},
 {id:"bracelet",label:"Bracelet",group:"Accessories",source:0}
];
const GROUPS=["Weapons","Armor","Artifacts","Accessories"];
const DRAFTS=new Map();
const make=(tag,cls,content)=>{
 const element=document.createElement(tag);if(cls)element.className=cls;
 if(content!==undefined)element.textContent=String(content);return element;
};
const validLevels=values=>Array.isArray(values)&&values.length===6&&values.every(n=>Number.isInteger(n)&&n>=15&&n<=25);
function project(levels,convertLevel){
 if(!validLevels(levels)||typeof convertLevel!=="function")throw Error("Six honing levels between +15 and +25 are required.");
 const items=SLOTS.map(s=>({...s,honing:levels[s.source],estimatedIlvl:convertLevel(levels[s.source])}));
 const average=items.reduce((sum,item)=>sum+item.estimatedIlvl,0)/16;
 return {items,average};
}
const draftKey=c=>String(c.region||"")+":"+String(c.name||"").toLowerCase();
function draftFor(c){
 const key=draftKey(c);let draft=DRAFTS.get(key);
 if(!draft){draft={levels:[...c.levels],open:false};DRAFTS.set(key,draft)}
 draft.levels=draft.levels.map((n,i)=>Math.max(c.levels[i],Math.min(25,Number.isInteger(n)?n:c.levels[i])));
 return draft;
}
function icon(source){
 const img=make("img","slot-source-icon");img.src="gear-icons/"+ICONS[source]+".svg";
 img.alt="";img.loading="lazy";img.decoding="async";return img;
}
function displaySlots(spot,projection,original,fmt){
 spot.replaceChildren();
 for(const group of GROUPS){
  const panel=make("section","conversion-slot-group");panel.dataset.group=group.toLowerCase();
  const heading=make("div","conversion-slot-group-heading");
  heading.append(make("h5","",group),make("span","",projection.items.filter(s=>s.group===group).length+" slots"));
  panel.append(heading);
  const items=make("div","conversion-slot-items");
  for(const slot of projection.items.filter(s=>s.group===group)){
   const baseline=original?.items.find(s=>s.id===slot.id);
   const improved=Boolean(baseline&&slot.estimatedIlvl>baseline.estimatedIlvl+1e-8);
   const box=make("div","conversion-slot"+(improved?" improved":""));
   box.dataset.slot=slot.id;
   const top=make("div","conversion-slot-top");
   const art=make("span","conversion-slot-art");art.append(icon(slot.source));
   top.append(art,make("strong","",slot.label));
   if(improved)top.append(make("span","conversion-slot-up","↑"));
   box.append(top);
   const ilvl=make("div","conversion-slot-ilvl",fmt(slot.estimatedIlvl));box.append(ilvl);
   box.append(make("small","conversion-slot-origin","From "+SOURCE_NAMES[slot.source]+" +"+slot.honing));
   box.title=slot.label+": estimated "+fmt(slot.estimatedIlvl)+" ilvl, based on "+SOURCE_NAMES[slot.source]+" +"+slot.honing+
    (improved?". Increased by "+fmt(slot.estimatedIlvl-baseline.estimatedIlvl)+" in this simulation.":"");
   items.append(box);
  }
  panel.append(items);spot.append(panel);
 }
}
function decorateCharacter(card,c,ctx){
 if(!card||!validLevels(c?.levels)||!ctx||typeof ctx.level!=="function")return;
 const initial=project(c.levels,ctx.level),draft=draftFor(c),target=ctx.selectedTarget(c);
 const area=make("section","conversion-lab");area.setAttribute("aria-label","Part 2 16 slot conversion preview");
 const top=make("div","conversion-lab-heading");
 const intro=make("div","conversion-lab-intro");
 intro.append(make("span","conversion-kicker","PART 2 · GEAR PREVIEW"),make("h4","","Your 16 converted equipment slots"));
 intro.append(make("p","conversion-lead","Every new slot is traced to its existing gear piece. The source mapping follows the official Part 2 announcement; converted ilvls are estimates."));
 top.append(intro,make("span","conversion-slot-count","16 / 16"));
 area.append(top);
 const stats=make("div","conversion-lab-stats");
 const value=make("div","conversion-lab-avg");
 value.append(make("small","","PROJECTED 16-SLOT AVERAGE"),make("strong","",ctx.fmt(initial.average)+" ilvl"));
 stats.append(value);
 const total=make("div","conversion-lab-target");
 total.append(make("small","","SELECTED TARGET"),make("strong","",target==null?"Max supported (1815)":ctx.fmt(target)+" ilvl"));
 stats.append(total);area.append(stats);
 const groups=make("div","conversion-slot-panels");displaySlots(groups,initial,null,ctx.fmt);area.append(groups);
 const info=make("p","conversion-disclaimer");
 info.append(document.createTextNode("Conversion ilvl values are provisional, not verified in-game results. Displayed slot item levels reflect source-gear conversion, not the new slot's actual honing stage; special slot honing rules may apply. "));
 const official=make("a","","Official Part 2 transfer rules");
 official.href="https://www.playlostark.com/en-gb/news/articles/part-2-changes-gear-growth-systems";
 official.target="_blank";official.rel="noopener noreferrer";info.append(official);area.append(info);
 const more=make("details","what-if-lab");more.open=Boolean(draft.open);
 const summary=make("summary","what-if-summary");
 summary.append(make("span","what-if-summary-icon","↗"));
 const summaryText=make("span","what-if-summary-text");
 summaryText.append(make("strong","","What if? · Try gear upgrades"),make("small","","Test honing changes without editing your saved character."));
 summary.append(summaryText,make("span","what-if-summary-tag","Interactive"));
 more.append(summary);
 more.addEventListener("toggle",()=>{if(more.isConnected)draft.open=more.open});
 const content=make("div","what-if-content");
 const help=make("p","what-if-help","Adjust any of the six source pieces to preview all 16 converted slots. Changes stay in this temporary simulation and do not update Lost Ark Bible or your saved roster.");
 content.append(help);
 const fields=make("div","what-if-fields"),inputs=[];
 const renderResult=()=>{
  const simulated=project(draft.levels,ctx.level);
  const totalLevels=draft.levels.reduce((sum,n,i)=>sum+n-c.levels[i],0);
  const gain=simulated.average-initial.average;
  result.replaceChildren();
  const header=make("div","what-if-result-header");
  const base=make("div","what-if-result-metric");
  base.append(make("small","","SAVED GEAR"),make("strong","",ctx.fmt(initial.average)));
  const arrow=make("span","what-if-result-arrow","→");
  const after=make("div","what-if-result-metric highlighted");
  after.append(make("small","","SIMULATED CONVERSION"),make("strong","",ctx.fmt(simulated.average)));
  header.append(base,arrow,after);result.append(header);
  const badges=make("div","what-if-result-badges");
  badges.append(make("span","what-if-gain"+(gain>0?" positive":""),(gain>0?"+":"")+ctx.fmt(gain)+" converted ilvl"));
  badges.append(make("span","",totalLevels+" extra successful honing "+(totalLevels===1?"level":"levels")));
  result.append(badges);
  const guidance=make("div","what-if-guidance");
  if(target===null)guidance.textContent="Your saved character is already at the highest supported conversion target.";
  else if(simulated.average>=target-1e-8)
    guidance.textContent="✓ This scenario reaches your selected "+target+" ilvl target.";
  else{
    const path=ctx.plan(draft.levels,target);
    guidance.textContent=path?"To reach "+target+" after these changes: "+path.cost+" more successful honing "+(path.cost===1?"level":"levels")+" needed.":"No supported honing path from this scenario.";
  }
  result.append(guidance);
  const labGrid=make("div","what-if-conversion-grid");
  displaySlots(labGrid,simulated,initial,ctx.fmt);
  result.append(labGrid);
 };
 const selectors=make("div","what-if-selectors");
 for(let i=0;i<6;i++){
  const label=make("label","what-if-field");
  const title=make("span","what-if-field-title");
  title.append(icon(i),make("strong","",SOURCE_NAMES[i]));
  const select=make("select","what-if-select");
  select.setAttribute("aria-label","Simulate "+SOURCE_NAMES[i]+" honing level");
  for(let n=c.levels[i];n<=25;n++){
   const option=new Option("+"+n+(n===c.levels[i]?" · Saved":""),String(n));
   select.add(option);
  }
  select.value=String(draft.levels[i]);
  select.onchange=()=>{
   draft.levels[i]=Number(select.value);
   renderResult();
  };
  inputs.push(select);label.append(title,select);selectors.append(label);
 }
 fields.append(selectors);
 const buttons=make("div","what-if-actions");
 const reset=make("button","what-if-reset","↺ Reset simulation");reset.type="button";
 reset.onclick=()=>{
  draft.levels=[...c.levels];
  inputs.forEach((select,i)=>{select.value=String(c.levels[i])});
  renderResult();
 };
 const note=make("span","what-if-unsaved","Temporary preview · Not saved");
 buttons.append(reset,note);fields.append(buttons);content.append(fields);
 const result=make("div","what-if-result");content.append(result);
 more.append(content);area.append(more);
 renderResult();
 const anchor=card.querySelector(".gear-comparison")||card.querySelector(".gear-showcase");
 if(anchor)anchor.after(area);else card.append(area);
}
window.GearConversionLab={slots:SLOTS,project,decorateCharacter};
})();