(function sourceModule(){
"use strict";
const OPTIONS=[["perfect","Perfect luck — 1 tap"],["lucky","Lucky — 25th percentile"],["average","Average cost"],["unlucky","Unlucky — 75th percentile"],["worst","Worst case — full pity"]];
function stepDist(rate,boost,K){
 const v=new Float64Array(K+1);let remain=1;
 for(let t=1;t<=K;t++){const p=t===K?1:Math.max(0,Math.min(1,(rate+(t-1)*boost)/100));v[t]=remain*p;remain-=v[t];if(remain<1e-14)break}
 return v;
}
function distribution(steps){
 let d=new Float64Array([1]),mean=0,maximum=0;const cache=new Map();
 for(const x of steps){
  const key=[x.rate,x.boost,x.K].join('/');
  if(!cache.has(key))cache.set(key,stepDist(x.rate,x.boost,x.K));
  const pmf=cache.get(key);let cap=pmf.length-1;
  while(cap>1&&pmf[cap]===0)cap--;
  const next=new Float64Array(d.length+cap);
  for(let i=0;i<d.length;i++){if(d[i]<1e-16)continue;for(let j=1;j<=cap;j++)if(pmf[j])next[i+j]+=d[i]*pmf[j]}
  for(let j=1;j<=cap;j++)mean+=j*pmf[j];
  maximum+=cap;d=next;
 }
 return {dist:d,mean,maximum};
}
function quantile(a,p){let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(s+1e-12>=p)return i}return a.length-1}
function calculate(steps){
 if(!steps.length)return {perfect:0,lucky:0,average:0,unlucky:0,worst:0};
 const d=distribution(steps);
 return {perfect:steps.length,lucky:quantile(d.dist,.25),average:d.mean,unlucky:quantile(d.dist,.75),worst:d.maximum};
}
window.HoningProbabilityMath={stepDist,distribution,quantile,calculate};
window.HoningProbability=function(ctx){
 const node=(tag,text,klass)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(klass)a.className=klass;return a};
 const KEY="gearPlannerProbabilityV1",blank=()=>({rate:"",boost:"0",pity:"",gold:"",byLevel:{}});
 let config=blank();try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(x&&typeof x==="object")config={...blank(),...x,byLevel:x.byLevel||{}}}catch{}
 const selected=new Map(),num=x=>Number(x),money=x=>Math.round(x).toLocaleString('en-US')+' g',fmt=x=>Number.isInteger(x)?x.toLocaleString('en-US'):x.toFixed(2);
 const ready=()=>num(config.rate)>0&&num(config.rate)<=100&&num(config.boost)>=0&&num(config.boost)<=100&&Number.isInteger(num(config.pity))&&num(config.pity)>=1&&num(config.pity)<=200;
 function makeSteps(a,b){const out=[];for(let n=a+1;n<=b;n++){const override=config.byLevel[n];out.push({rate:override!==undefined&&override!==""?num(override):num(config.rate),boost:num(config.boost),K:num(config.pity)})}return out}
 function upgradePlan(c){
  const target=ctx.selectedTarget(c),plan=target==null?null:ctx.plan(c.levels,target);
  if(!plan||!plan.cost)return {target,plan,per:[],steps:[]};
  const per=ctx.names.map((name,i)=>({name,from:c.levels[i],to:plan.levels[i],steps:makeSteps(c.levels[i],plan.levels[i])})).filter(x=>x.steps.length);
  return {target,plan,per,steps:per.flatMap(x=>x.steps)};
 }
 function settingsPanel(onSaved){
  const panel=node('details',undefined,'advanced-costs');panel.id='planner-costs';panel.append(node('summary','Honing probability model (optional)'));
  const box=node('div',undefined,'advanced-cost-body');box.append(node('h3','Your honing chances and pity'));
  box.append(node('p','Use the values shown in your game. Calculations are based on your inputs, not verified or automatically imported honing rates. Any Artisan’s Energy or other bonuses must be reflected in your assumptions.'));
  const group=node('div',undefined,'probability-fields'),inputs={};
  const definitions=[['rate','Success rate per attempt (%)','e.g. 5'],['boost','Success increase after a failure (percentage points)','0 if not used'],['pity','Guaranteed success at attempt #','e.g. 50'],['gold','Gold per attempt (optional)','0 if unknown']];
  for(const [key,title,placeholder] of definitions){
   const label=node('label',title,'cost-field'),input=node('input');input.type='number';input.step=key==='pity'?'1':'any';input.min=key==='rate'?'0.01':key==='pity'?'1':'0';
   input.max=key==='pity'?'200':key==='gold'?'1000000000':'100';input.value=config[key]??'';input.placeholder=placeholder;
   label.append(input);group.append(label);inputs[key]=input;
  }
  box.append(group);
  const extended=node('details',undefined,'extra-details');extended.append(node('summary','Optional: success rate for each level (+16 to +25)'));
  extended.append(node('p','Set overrides for the upgrade INTO that level. Leave blank for the global rate.'));
  const grid=node('div',undefined,'probability-level-grid'),byLevel={};
  for(let n=16;n<=25;n++){
   const label=node('label','To +'+n+' (%)','cost-field'),input=node('input');input.type='number';input.min='.01';input.max='100';input.step='any';input.placeholder='Use global rate';input.value=config.byLevel[n]??'';
   label.append(input);grid.append(label);byLevel[n]=input;
  }
  extended.append(grid);box.append(extended);
  const actions=node('div',undefined,'share-row'),apply=node('button','Apply settings'),example=node('button','Load example (not actual rates)','secondary-btn'),clear=node('button','Clear','secondary-btn'),msg=node('p','', 'hint');
  example.onclick=()=>{inputs.rate.value='5';inputs.boost.value='0';inputs.pity.value='50';inputs.gold.value='0';Object.values(byLevel).forEach(i=>i.value='');msg.textContent='Example only; not verified Lost Ark rates. Apply if you want to explore this example.'};
  clear.onclick=()=>{config=blank();localStorage.removeItem(KEY);for(const k of Object.keys(inputs))inputs[k].value=config[k];Object.values(byLevel).forEach(i=>i.value='');msg.textContent='Settings cleared.';onSaved()};
  apply.onclick=()=>{
   const next={rate:inputs.rate.value,boost:inputs.boost.value,pity:inputs.pity.value,gold:inputs.gold.value,byLevel:{}};
   for(const [n,i]of Object.entries(byLevel))if(i.value!=='')next.byLevel[n]=i.value;
   if(!(num(next.rate)>0&&num(next.rate)<=100)){msg.textContent='Rate must be above 0 and up to 100%.';return}
   if(!(Number.isInteger(num(next.pity))&&num(next.pity)>=1&&num(next.pity)<=200)){msg.textContent='Enter a pity limit from 1 to 200 taps.';return}
   if(!(num(next.boost)>=0&&num(next.boost)<=100)){msg.textContent='Failure bonus must be 0 to 100 percentage points.';return}
   if(next.gold!==''&&!(num(next.gold)>=0)){msg.textContent='Gold per tap cannot be negative.';return}
   if(Object.values(next.byLevel).some(x=>!(num(x)>0&&num(x)<=100))){msg.textContent='Some level rates are invalid.';return}
   config=next;localStorage.setItem(KEY,JSON.stringify(next));msg.textContent='Saved locally. Open any character’s probability section to view the result.';onSaved();
  };
  actions.append(apply,example,clear);box.append(actions,msg);
  box.append(node('small','Model: independent attempts, optional linear success bonus after failures, guaranteed success at the stated pity attempt. The model calculates exact 25th/75th percentiles and expected attempts; the in-game system may differ.'));
  panel.append(box);return panel;
 }
 function characterCard(c){
  const panel=node('details',undefined,'extra-details'),body=node('div',undefined,'extra-content');panel.append(node('summary','Honing probability scenarios'),body);
  function paint(){
   body.replaceChildren();const plan=upgradePlan(c);
   if(!plan.steps.length){body.append(node('p','No upgrades needed at this target: 0 taps in all scenarios.'));return}
   if(!ready()){body.append(node('p','Set the base success rate and full pity limit in “Honing probability model” below the roster, then reopen this section.'));return}
   const total=calculate(plan.steps),per=plan.per.map(x=>({...x,result:calculate(x.steps)}));
   body.append(node('p','For '+plan.plan.cost+' successful upgrades to target '+plan.target+', using your chosen probability model:'));
   const selectLabel=node('label','Choose a scenario','scenario-label'),select=node('select');select.setAttribute('aria-label','Honing scenario for '+c.name);
   for(const [key,title] of OPTIONS)select.add(new Option(title,key));
   select.value=selected.get(c.name)||'average';selectLabel.append(select);body.append(selectLabel);
   const chart=node('div',undefined,'probability-chart');
   chart.append(node('h4','Honing attempts · five scenarios','probability-chart-title'));
   const bars=node('div',undefined,'probability-bars'),barButtons=new Map();
   const shortNames={perfect:'Perfect',lucky:'Lucky',average:'Average',unlucky:'Unlucky',worst:'Worst case'};
   const limit=Math.max(1,total.worst);
   for(const [key] of OPTIONS){
    const button=node('button',undefined,'probability-bar');button.type='button';button.dataset.scenario=key;
    button.setAttribute('aria-label',shortNames[key]+': '+fmt(total[key])+' attempts');
    const label=node('span',shortNames[key],'probability-bar-label');
    const track=node('span',undefined,'probability-bar-track');
    const fill=node('span',undefined,'probability-bar-fill');
    fill.style.width=Math.max(0,Math.min(100,total[key]/limit*100)).toFixed(2)+'%';
    track.append(fill);button.append(label,track,node('strong',fmt(total[key]),'probability-bar-number'));
    button.onclick=()=>{select.value=key;selected.set(c.name,key);update()};
    bars.append(button);barButtons.set(key,button);
   }
   chart.append(bars,node('p','Tap a bar to inspect its per-piece estimate. Bars show relative attempts, not success probability.','probability-chart-hint'));
   body.append(chart);
   const main=node('div',undefined,'probability-main'),table=node('table',undefined,'compare-table'),header=node('tr');
   ['Scenario','Total attempts','Gold (optional)'].forEach(s=>header.append(node('th',s)));table.append(header);
   for(const [key,title]of OPTIONS){
    const row=node('tr');row.dataset.scenario=key;row.append(node('td',title),node('td',fmt(total[key])),node('td',num(config.gold)>0?money(total[key]*num(config.gold)):'—'));table.append(row);
   }
   const wrap=node('div',undefined,'scroll');wrap.append(table);body.append(main,wrap);
   function update(){
    const key=select.value,val=total[key];main.replaceChildren();main.append(node('strong',fmt(val)+' attempts','probability-result'));
    const info={perfect:'Every upgrade succeeds in one attempt.',lucky:'25% of outcomes finish within this number of attempts.',average:'Expected attempts, averaged across all outcomes.',unlucky:'75% of outcomes finish within this number of attempts.',worst:'Upper bound under the entered full-pity settings.'};
    main.append(node('p',info[key],'hint'));if(num(config.gold)>0)main.append(node('p','Estimated spending at '+money(num(config.gold))+'/tap: '+money(val*num(config.gold))));
    const detail=node('table',undefined,'compare-table'),head=node('tr');['Piece','Upgrade','Attempts'].forEach(x=>head.append(node('th',x)));detail.append(head);
    for(const x of per){const row=node('tr');row.append(node('td',x.name),node('td','+'+x.from+' → +'+x.to),node('td',fmt(x.result[key])));detail.append(row)}
    const wrapper=node('div',undefined,'scroll');wrapper.append(detail);main.append(wrapper);
    if(key==='lucky'||key==='unlucky')main.append(node('small','Per-piece percentiles are separate and do not necessarily add up to the combined percentile.'));
    for(const row of table.querySelectorAll('tr[data-scenario]'))row.classList.toggle('probability-selected',row.dataset.scenario===key);
    for(const [scenario,button] of barButtons)button.setAttribute('aria-pressed',String(scenario===key));
   }
   select.onchange=()=>{selected.set(c.name,select.value);update()};update();
   body.append(node('small','Illustrative estimates only. Confirm your real odds, remaining pity and game modifiers before relying on these results.'));
  }
  panel.addEventListener('toggle',()=>{if(panel.open)paint()});return panel;
 }
 return {settingsPanel,characterCard};
};
})();