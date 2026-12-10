(function enhanceApp(){
'use strict';
window.GearPlannerExtensions=function(ctx){
  const $=q=>document.querySelector(q);
  const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n};
  const add=(parent,...nodes)=>{nodes.forEach(x=>parent.append(x));return parent};
  const num=v=>Math.min(1e9,Math.max(0,Number(v)||0));
  const fields=[
    ['weaponGold','Weapon: gold per successful honing level'],
    ['armorGold','Armor: gold per successful honing level'],
    ['weaponStones','Weapon stones per successful level'],
    ['armorStones','Armor stones per successful level'],
    ['leaps','Leapstones per successful level'],
    ['fusion','Fusion materials per successful level'],
    ['shards','Shards per successful level'],
    ['weaponStonePrice','Gold per weapon stone'],
    ['armorStonePrice','Gold per armor stone'],
    ['leapPrice','Gold per leapstone'],
    ['fusionPrice','Gold per fusion material'],
    ['shardPrice','Gold per shard']
  ];
  let settings={};
  try{const parsed=JSON.parse(localStorage.getItem('gearPlannerCostsV1')||'{}');if(parsed&&typeof parsed==='object')settings=parsed}catch{}
  const value=k=>num(settings[k]);
  const configured=()=>fields.some(([k])=>value(k)>0);
  const costPerSuccess=i=>i===0?value('weaponGold')+value('weaponStones')*value('weaponStonePrice')+value('leaps')*value('leapPrice')+value('fusion')*value('fusionPrice')+value('shards')*value('shardPrice'):
    value('armorGold')+value('armorStones')*value('armorStonePrice')+value('leaps')*value('leapPrice')+value('fusion')*value('fusionPrice')+value('shards')*value('shardPrice');
  const validLevels=a=>Array.isArray(a)&&a.length===6&&a.every(n=>Number.isInteger(n)&&n>=15&&n<=25);
  const costTotals=(before,after)=>{
    const w=after[0]-before[0],a=after.slice(1).reduce((sum,n,i)=>sum+n-before[i+1],0),all=w+a;
    return {w,a,all,gold:w*value('weaponGold')+a*value('armorGold'),weaponStones:w*value('weaponStones'),armorStones:a*value('armorStones'),leaps:all*value('leaps'),fusion:all*value('fusion'),shards:all*value('shards'),equivalent:w*costPerSuccess(0)+a*costPerSuccess(1)};
  };
  const nfmt=n=>Math.round(n).toLocaleString('en-US');
  const money=n=>nfmt(n)+' g';
  const difference=(idx,from,to)=>((ctx.level(to)-ctx.level(from))*(idx===0?6:2)/16);
  function minCostPlan(levels,target){
    if(!configured()||!validLevels(levels)||target==null)return null;
    let states=new Map([[0,{cost:0,taps:0,levels:[]}]]);
    for(let i=0;i<6;i++){
      const next=new Map();
      for(const [sum,p] of states)for(let n=levels[i];n<=25;n++){
        const total=sum+ctx.level(n)*(i?2:6),delta=n-levels[i],q={cost:p.cost+delta*costPerSuccess(i),taps:p.taps+delta,levels:[...p.levels,n]};
        const prior=next.get(total);
        if(!prior||q.cost<prior.cost-1e-8||(Math.abs(q.cost-prior.cost)<1e-8&&q.taps<prior.taps))next.set(total,q);
      }
      states=next;
    }
    return [...states].filter(([sum])=>sum>=target*16).sort((a,b)=>a[1].cost-b[1].cost||a[1].taps-b[1].taps||a[0]-b[0])[0]?.[1]||null;
  }
  const scenarios=new Map();
  const scenarioOptions=[
    ['weapon','Weapon +1'],['allarmor','All armor +1'],['plan','Fewest successful levels'],['cheap','Lowest configured cost'],
    ['1','Helmet +1'],['2','Shoulders +1'],['3','Chestpiece +1'],['4','Pants +1'],['5','Gloves +1']
  ];
  const optionAfter=(c,k,target)=>{
    if(!validLevels(c.levels))return null;
    const a=[...c.levels];
    if(k==='plan')return target==null?null:ctx.plan(a,target)?.levels||null;
    if(k==='cheap')return target==null?null:minCostPlan(a,target)?.levels||null;
    if(k==='weapon'){if(a[0]>=25)return null;a[0]++;return a}
    if(k==='allarmor'){if(a.slice(1).every(n=>n>=25))return null;for(let i=1;i<6;i++)a[i]=Math.min(25,a[i]+1);return a}
    const idx=Number(k);if(idx>=1&&idx<=5&&a[idx]<25){a[idx]++;return a}
    return null;
  };
  function explainCard(c){
    const target=ctx.selectedTarget(c),p=target==null?null:ctx.plan(c.levels,target);
    const detail=el('details','extra-details');
    const summary=el('summary','', 'Why these upgrades?');detail.append(summary);
    const content=el('div','extra-content');
    if(!p||p.cost===0){content.append(el('p','',target==null?'Maximum supported conversion reached.':'Target already reached.'))}
    else{
      content.append(el('p','','The planner minimizes the number of successful honing levels, not gold cost. Weapon-based slots account for 6 of 16 new slots; each armor piece accounts for 2.'));
      const ul=el('ul');
      p.levels.forEach((n,i)=>{
        if(n>c.levels[i])add(ul,el('li','',ctx.names[i]+' +'+c.levels[i]+' → +'+n+' = +'+ctx.fmt(difference(i,c.levels[i],n))+' average ilvl.'));
      });
      content.append(ul);
      content.append(el('p','', 'Weapon +1 does not always give the same gain: the conversion table has larger jumps at some levels.'));
    }
    detail.append(content);return detail;
  }
  function costCard(c){
    const d=el('details','extra-details');d.append(el('summary','','Honing cost & material estimate'));
    const target=ctx.selectedTarget(c),best=target==null?null:ctx.plan(c.levels,target);
    const wrapper=el('div','extra-content');
    if(!configured()){wrapper.append(el('p','','Set your own cost and material assumptions in the Honing cost model above. No market prices or honing probabilities are assumed.'))}
    else if(best){
      const cheap=minCostPlan(c.levels,target);
      const b=costTotals(c.levels,best.levels);
      wrapper.append(el('p','', 'Fewest-successful-levels plan: '+best.cost+' successful levels · '+money(b.equivalent)+' assumed gold-equivalent.'));
      if(cheap){
        const q=costTotals(c.levels,cheap.levels);
        wrapper.append(el('p','', 'Lowest configured cost: '+cheap.taps+' successful levels · '+money(q.equivalent)+' assumed gold-equivalent.'));
        const ul=el('ul');
        cheap.levels.forEach((n,i)=>{if(n>c.levels[i])ul.append(el('li','',ctx.names[i]+' +'+c.levels[i]+' → +'+n))});
        wrapper.append(ul);
      }
      const totals=cheap?costTotals(c.levels,cheap.levels):b;
      wrapper.append(el('p','', 'User-defined material totals for the lower-cost scenario: '+nfmt(totals.weaponStones)+' weapon stones, '+nfmt(totals.armorStones)+' armor stones, '+nfmt(totals.leaps)+' leapstones, '+nfmt(totals.fusion)+' fusion materials, '+nfmt(totals.shards)+' shards; base gold '+money(totals.gold)+'.'));
      wrapper.append(el('small','', 'These are user-entered averages per successful level (including failures if you accounted for them), not official drop rates, live market quotes or guaranteed outcomes.'));
    }else wrapper.append(el('p','','No higher target is available.'));
    d.append(wrapper);return d;
  }
  function compareCard(c){
    const d=el('details','extra-details'),s=el('summary','','Compare honing scenarios');d.append(s);
    const body=el('div','extra-content');
    const state=scenarios.get(c.name)||['weapon','allarmor'];
    const opts=el('div','scenario-options');
    const sels=[];
    for(let i=0;i<2;i++){
      const label=el('label','scenario-label',i?'Scenario B':'Scenario A');
      const select=el('select');
      for(const [k,name]of scenarioOptions)select.add(new Option(name,k));
      select.value=state[i];
      select.onchange=()=>{state[i]=select.value;scenarios.set(c.name,state);refreshComparison()};
      label.append(select);opts.append(label);sels.push(select);
    }
    body.append(opts);
    const result=el('div');
    function refreshComparison(){
      result.replaceChildren();
      const table=el('table','compare-table'),header=el('tr');
      for(const h of ['Scenario','Converted ilvl','Gain','Success levels','Cost model'])header.append(el('th','',h));table.append(header);
      for(const select of sels){
        const row=el('tr');row.append(el('td','',select.selectedOptions[0].textContent));
        const after=optionAfter(c,select.value,ctx.selectedTarget(c));
        if(!after){const td=el('td','','Not available');td.colSpan=4;row.append(td)}
        else{
          const cost=costTotals(c.levels,after);
          const figures=[ctx.fmt(ctx.avg(after)),(ctx.avg(after)-ctx.avg(c.levels)>=0?'+':'')+ctx.fmt(ctx.avg(after)-ctx.avg(c.levels)),String(cost.all),configured()?money(cost.equivalent):'Not configured'];
          figures.forEach(x=>row.append(el('td','',x)));
        }
        table.append(row);
      }
      const scroll=el('div','scroll');scroll.append(table);result.append(scroll);
      result.append(el('small','','Preview only — no character honing levels are changed.'));
    }
    refreshComparison();body.append(result);d.append(body);return d;
  }
  function shareText(c){
    if(!validLevels(c.levels))return '';
    const target=ctx.selectedTarget(c),p=target==null?null:ctx.plan(c.levels,target);
    const lines=[
      'Lost Ark Gear Conversion Planner',
      'Character: '+c.name,
      'Current ilvl: '+(Number.isFinite(c.currentIlvl)?ctx.fmt(c.currentIlvl):'not imported'),
      'Estimated converted ilvl: '+ctx.fmt(ctx.avg(c.levels)),
      'Target: '+(target===null?'maximum supported (1815)':target),
      'Gear: '+c.levels.map((n,i)=>ctx.names[i]+' +'+n).join(' | '),
      'Recommendation: '+(target===null?'No upgrades needed — maximum supported conversion reached':p?p.cost+' successful honing levels'+(p.cost?' · '+p.levels.map((n,i)=>n>c.levels[i]?ctx.names[i]+' +'+n:'').filter(Boolean).join(', '):''):'Target unavailable'),
      'https://lost-ark-gear-conversion-planner.onrender.com/',
      'Unofficial estimate; verify against the in-game conversion.'
    ];
    return lines.join('\n');
  }
  async function copyText(c,button){
    const contents=shareText(c);
    try{await navigator.clipboard.writeText(contents);button.textContent='Copied!';setTimeout(()=>button.textContent='Copy result',1800)}
    catch{window.prompt('Copy this character summary:',contents)}
  }
  function saveImage(c){
    const lines=shareText(c).split('\n');
    const canvas=document.createElement('canvas');canvas.width=1180;canvas.height=120+lines.length*50;
    const g=canvas.getContext('2d');if(!g)return;
    g.fillStyle='#101724';g.fillRect(0,0,canvas.width,canvas.height);
    g.strokeStyle='#4b68b8';g.lineWidth=5;g.strokeRect(16,16,canvas.width-32,canvas.height-32);
    g.font='bold 34px system-ui,Arial';g.fillStyle='#9dc4ff';g.fillText('Lost Ark · Gear Conversion Planner',50,78);
    g.font='22px system-ui,Arial';let y=136;
    for(const line of lines.slice(1)){g.fillStyle=line.startsWith('Estimated converted')?'#8feab9':'#eff4ff';g.fillText(line.slice(0,95),50,y,canvas.width-95);y+=50}
    const a=document.createElement('a');a.download='lost-ark-'+String(c.name).replace(/[^a-z0-9_-]/gi,'_')+'-conversion.png';
    a.href=canvas.toDataURL('image/png');a.click();
  }
  const strip=el('details','roster-overview-details');strip.id='planner-overview';
  const costs=el('details','advanced-costs');costs.id='planner-costs';
  function createUI(){
    const roster=$('#roster'),section=roster?.closest('#roster-section')||roster?.parentElement;
    if(!roster||!section)return;
    section.insertBefore(strip,section.querySelector('.workspace')||roster);
    section.parentElement.insertBefore(costs,section.nextSibling);
    add(strip,el('summary','','View full roster overview'),el('p','hint','Check all characters, milestones and loadout freshness in one table.'));
    add(costs,el('summary','','Advanced: Honing cost model (optional)'));
    const details=el('div','advanced-cost-body'),head=el('h3','','Configure your gold and materials assumptions');
    add(details,head,el('p','', 'Enter your personal expected totals per SUCCESSFUL honing level, including failed attempts if relevant. All values start at zero: the tool does not guess live prices, drop rates or market costs.'));
    const grid=el('div','cost-field-grid');
    for(const [key,labelText]of fields){
      const label=el('label','cost-field',labelText),inp=el('input');inp.type='number';inp.min='0';inp.step='any';inp.max='1000000000';inp.value=String(value(key));inp.setAttribute('aria-label',labelText);
      inp.onchange=()=>{settings[key]=num(inp.value);localStorage.setItem('gearPlannerCostsV1',JSON.stringify(settings));inp.value=String(value(key));render()};
      label.append(inp);grid.append(label);
    }
    details.append(grid);
    const reset=el('button','','Reset assumptions');
    reset.onclick=()=>{settings={};localStorage.removeItem('gearPlannerCostsV1');grid.querySelectorAll('input').forEach(x=>x.value='0');render()};
    add(details,reset,el('small','','Cost optimizer finds the cheapest solution under your assumptions; amounts are not verified real-game prices. Missing prices can make estimates incomplete.'));
    costs.append(details);
  }
  let initialized=false;
  function refreshOverview(){
    strip.querySelectorAll('.overview-body').forEach(n=>n.remove());
    const body=el('div','overview-body');
    const roster=ctx.getRoster().filter(c=>validLevels(c.levels)).slice().sort((a,b)=>ctx.avg(b.levels)-ctx.avg(a.levels));
    if(!roster.length){body.append(el('p','','Import a roster or add a character to see your overview.'));strip.append(body);return}
    const scores=el('div','overview-badges');
    for(const n of [1775,1800,1810])scores.append(el('span','overview-chip',roster.filter(c=>ctx.avg(c.levels)>=n).length+'/'+roster.length+' at '+n+'+'));
    body.append(scores);
    const table=el('table','roster-preview'),thead=el('tr');
    for(const h of ['Character','Current','Converted','Next target','Recorded gear'])thead.append(el('th','',h));
    table.append(thead);
    for(const c of roster){
      const row=el('tr');
      const days=Number(c.loadoutUpdated)>0?(Date.now()-c.loadoutUpdated)/86400000:null;
      const status=c.manualEdits?'Manual changes':days===null?'Not dated':days>7?'Old ('+Math.floor(days)+'d)':'Fresh ('+Math.max(0,Math.floor(days))+'d)';
      for(const t of [c.name,Number.isFinite(c.currentIlvl)?ctx.fmt(c.currentIlvl):'—',ctx.fmt(ctx.avg(c.levels)),ctx.selectedTarget(c)??'Max',status])row.append(el('td','',String(t)));
      table.append(row);
    }
    const sc=el('div','scroll');sc.append(table);body.append(sc);strip.append(body);
  }
  function refreshCharacters(){
    document.querySelectorAll('#roster > .character-card').forEach((card,i)=>{
      card.querySelectorAll('.extensions').forEach(x=>x.remove());
      const c=ctx.getRoster()[i];if(!c||!validLevels(c.levels))return;
      const addendum=el('div','extensions');
      const info=el('p','extra-notice');
      const ts=Number(c.loadoutUpdated),old=ts>0&&(Date.now()-ts)>7*86400000;
      let status='';
      if(c.manualEdits)status='Gear was edited manually: current in-game ilvl is unknown until you reimport.';
      else if(ts>0)status='Recorded loadout: '+new Date(ts).toLocaleString()+(old?' · May be outdated (>7 days).':'');
      else status='No loadout timestamp available. Check the in-game gear before honing.';
      if(c.loadoutSource)status+=' · Source: '+c.loadoutSource;
      const adv=Array.isArray(c.advancedLevels)?c.advancedLevels:[];
      if(adv.some(n=>Number.isFinite(n)&&n<40))status+=' · Some Advanced Honing values are below 40; verify conversion assumptions.';
      info.textContent=status;
      add(addendum,info,explainCard(c),costCard(c),compareCard(c));
      const tools=el('div','share-row');
      const copy=el('button','secondary-btn','Copy result');copy.onclick=()=>copyText(c,copy);
      const img=el('button','secondary-btn','Save PNG');img.onclick=()=>saveImage(c);
      tools.append(copy,img);addendum.append(tools);card.append(addendum);
    });
  }
  function render(){
    if(!initialized){initialized=true;createUI()}
    if(!$('#planner-overview')?.isConnected)return;
    refreshOverview();refreshCharacters();
  }
  return {render};
};
})();