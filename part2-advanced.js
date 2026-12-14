/* Part 2 roster analytics and release information, local-only and read-only.
 * History chart reads existing gearPlannerHistoryV1 snapshots; no telemetry is sent. */
(function(){
"use strict";
const $=q=>document.querySelector(q);
const e=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=String(content);return n};
function history(){try{const x=JSON.parse(localStorage.getItem("gearPlannerHistoryV1")||"{}");return x&&typeof x==="object"&&!Array.isArray(x)?x:{};}catch{return {};}}
function safeRecords(rows){return (Array.isArray(rows)?rows:[]).filter(x=>x&&Number.isFinite(x.time)&&Number.isFinite(x.ilvl)).sort((a,b)=>a.time-b.time).slice(-30);}
function stats(roster,insights){
 const entries=insights.priorities(roster);
 const reached=entries.filter(x=>x.gap===0).length;
 return {entries,reached,remaining:entries.reduce((sum,x)=>sum+(Number.isFinite(x.steps)?x.steps:0),0),avg:entries.length?entries.reduce((sum,x)=>sum+x.ilvl,0)/entries.length:0};
}
function sparkline(points,T){
 const wrap=e("div","part2-chart-wrap");
 if(points.length<2){wrap.append(e("p","part2-muted",T("Record two equipment updates to see a progress chart.")));return wrap;}
 const xVals=points.map(p=>p.time),yVals=points.map(p=>p.ilvl);
 const minX=Math.min(...xVals),maxX=Math.max(...xVals),minY=Math.min(...yVals),maxY=Math.max(...yVals);
 const px=i=>20+((xVals[i]-minX)/Math.max(maxX-minX,1))*640;
 const py=i=>120-((yVals[i]-minY)/Math.max(maxY-minY,1))*90;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 680 155");svg.setAttribute("role","img");
 svg.setAttribute("aria-label",T("Recorded converted ilvl over time"));
 const title=document.createElementNS(svg.namespaceURI,"title");title.textContent=T("Recorded converted ilvl over time");svg.append(title);
 for(let i=0;i<3;i++){const line=document.createElementNS(svg.namespaceURI,"line");const y=30+i*45;
  for(const [key,value] of Object.entries({x1:20,y1:y,x2:660,y2:y,stroke:"#746a5d","stroke-opacity":".4"}))line.setAttribute(key,value);svg.append(line);}
 const poly=document.createElementNS(svg.namespaceURI,"polyline");
 poly.setAttribute("points",points.map((_,i)=>px(i)+","+py(i)).join(" "));
 poly.setAttribute("fill","none");poly.setAttribute("stroke","#e0b778");poly.setAttribute("stroke-width","3");poly.setAttribute("stroke-linejoin","round");poly.setAttribute("stroke-linecap","round");svg.append(poly);
 for(const [i,p] of points.entries()){const dot=document.createElementNS(svg.namespaceURI,"circle");
  dot.setAttribute("cx",px(i));dot.setAttribute("cy",py(i));dot.setAttribute("r",4);dot.setAttribute("fill","#f6d79e");dot.setAttribute("stroke","#162337");
  dot.setAttribute("stroke-width","2");const t=document.createElementNS(svg.namespaceURI,"title");t.textContent=new Date(p.time).toLocaleDateString(document.documentElement.lang)+" · "+p.ilvl.toFixed(2)+" ilvl";dot.append(t);svg.append(dot);}
 wrap.append(svg);
 const meta=e("p","part2-chart-caption",T("Recorded snapshots")+": "+points.length+" · "+T("First")+": "+yVals[0].toFixed(2)+" · "+T("Latest")+": "+yVals[yVals.length-1].toFixed(2));
 wrap.append(meta);return wrap;
}
function renderDashboard(host,T,roster,api){
 if(!host||host.hidden)return;
 const data=stats(roster,api),records=history();const prev=host.dataset.selectedCharacter;
 host.replaceChildren();
 const heading=e("div","part2-panel-heading");
 heading.append(e("p","part2-kicker","PART 2 · DASHBOARD"),e("h2","",T("Advanced roster dashboard")),
  e("p","",T("Compare characters and inspect locally recorded progress. Targets and projections are provisional, not verified in-game conversions.")));
 host.append(heading);
 const metrics=e("div","part2-dashboard-metrics");
 for(const [label,value] of [[T("Characters tracked"),data.entries.length],[T("Targets reached"),data.reached],[T("Estimated successful levels remaining"),data.remaining],[T("Average projected ilvl"),data.entries.length?data.avg.toFixed(2):"—"]]){
  const item=e("article","part2-dashboard-metric");item.append(e("small","",label),e("strong","",value));metrics.append(item);}
 host.append(metrics);
 if(!data.entries.length){host.append(e("p","part2-caveat",T("Import or create a character to see analytics.")));return;}
 const rosterBox=e("section","part2-dashboard-section");rosterBox.append(e("h3","",T("Roster goals and progress")));
 const grid=e("div","part2-dashboard-rows");
 for(const item of [...data.entries].sort((a,b)=>b.ilvl-a.ilvl)){
  const row=e("article","part2-dashboard-row");
  const title=e("div","part2-dashboard-row-head");title.append(e("strong","",item.name),e("span","",item.ilvl.toFixed(2)+" → "+(item.target||1815)+" ilvl"));row.append(title);
  const outer=e("div","part2-progress-track"),bar=e("div","part2-progress-fill");
  const goal=item.target||1815,p=Math.max(0,Math.min(100,(item.ilvl-1750)/Math.max(goal-1750,1)*100));
  outer.setAttribute("role","progressbar");outer.setAttribute("aria-label",item.name+" "+T("Progress toward target"));
  outer.setAttribute("aria-valuemin","0");outer.setAttribute("aria-valuemax","100");outer.setAttribute("aria-valuenow",p.toFixed(1));
  bar.style.width=p.toFixed(1)+"%";outer.append(bar);row.append(outer);
  const note=e("small","part2-muted",item.target===null?T("Current projection limit reached"):item.steps+" "+T("estimated successful levels remaining"));
  row.append(note);grid.append(row);
 }
 rosterBox.append(grid);host.append(rosterBox);
 const trend=e("section","part2-dashboard-section");trend.append(e("h3","",T("Character progress history")));
 const chooser=e("label","part2-chart-select");chooser.append(e("span","",T("Choose a character")));
 const select=e("select");select.id="part2-history-character";select.setAttribute("aria-label","Choose a character");
 for(const c of data.entries)select.add(new Option(c.name,c.name));if(prev&&data.entries.some(c=>c.name===prev))select.value=prev;
 host.dataset.selectedCharacter=select.value;
 chooser.append(select);trend.append(chooser);
 const chart=e("div","part2-chart-target");trend.append(chart);
 function redraw(){
  host.dataset.selectedCharacter=select.value;
  const points=safeRecords(records[String(select.value).toLowerCase()]);
  chart.replaceChildren();chart.append(sparkline(points,T));
 }
 select.onchange=redraw;redraw();host.append(trend);
 host.append(e("p","part2-caveat",T("Charts use locally stored snapshots of successful honing estimates. They do not prove future gear strength or material costs.")));
 window.GearPlannerVisual?.decorateDashboard(host,data,T);
}
const metadata=()=>window.Part2Official?.metadata||{};
function createVersionInfo(T){
 const m=metadata();const details=e("details","part2-version-info");details.id="part2-release-status";
 const summary=e("summary","part2-version-summary");
 summary.append(e("strong","",T("Rules and version")+": v"+m.version),e("span","part2-version-pill",T("Official announcement — provisional release")));
 details.append(summary);
 const content=e("div","part2-version-content");
 const p=e("p","",T("Official rules reviewed")+": "+m.lastVerified+" · "+T("Announcement published")+": "+m.rulesPublication);content.append(p);
 content.append(e("p","",T("Part 2 launch date is not confirmed. Published rules may change, and the original planner average remains an estimate.")));
 const list=e("ul");for(const line of ["Official ilvl bands for Tiers 1–4","Six weapon-derived gear slots and five armor replacements","Confirmed accessory sources and Sidereal conversion safeguards","Roster dashboard, improved translations, and version history"]){list.append(e("li","",T(line)));}
 content.append(e("h4","",T("What's new in this version")),list);
 const link=e("a","",T("Read official Part 2 announcement"));link.href=m.sourceUrl;link.rel="noopener noreferrer";link.target="_blank";content.append(link);
 details.append(content);return details;
}
window.Part2Advanced=Object.freeze({renderDashboard,createVersionInfo,history,stats});
})();