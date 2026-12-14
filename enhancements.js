(function enhanceApp(){
'use strict';
window.GearPlannerExtensions=function(ctx){
  const $=q=>document.querySelector(q);
  const LT=t=>window.GearPlannerI18n?.translate?.(String(t))??String(t);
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
    ['weapon','Weapon +1'],['allarmor','All armor +1'],['plan','Fewest successful levels'],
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
    const d=el('details','extra-details'),s=el('summary','','Compare upgrade paths');d.append(s);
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
      for(const h of ['Scenario','Converted ilvl','Gain','Success levels','Pieces upgraded'])header.append(el('th','',h));table.append(header);
      for(const select of sels){
        const row=el('tr');row.append(el('td','',select.selectedOptions[0].textContent));
        const after=optionAfter(c,select.value,ctx.selectedTarget(c));
        if(!after){const td=el('td','','Not available');td.colSpan=4;row.append(td)}
        else{
          const cost=costTotals(c.levels,after);
          const figures=[ctx.fmt(ctx.avg(after)),(ctx.avg(after)-ctx.avg(c.levels)>=0?'+':'')+ctx.fmt(ctx.avg(after)-ctx.avg(c.levels)),String(cost.all),String(after.filter((n,i)=>n>c.levels[i]).length)];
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
    return lines.map(LT).join('\n');
  }
  function discordPlan(c){
    if(!validLevels(c.levels))return '';
    const target=ctx.selectedTarget(c),p=target===null?null:ctx.plan(c.levels,target);
    const lines=[
      '**'+String(c.name).replace(/[\r\n*_`~|]/g,'').slice(0,70)+' — Lost Ark Gear Planner**',
      'Converted: **'+ctx.fmt(ctx.avg(c.levels))+' ilvl** · Target: **'+(target??'MAX (1815)')+'**'
    ];
    if(p&&p.cost){
      lines.push('**Recommended honing ('+p.cost+' successful levels):**');
      p.levels.forEach((value,i)=>{if(value>c.levels[i])lines.push('• '+ctx.names[i]+': +'+c.levels[i]+' → +'+value)});
      lines.push('After upgrades: **'+ctx.fmt(ctx.avg(p.levels))+' ilvl**');
    }else lines.push('**No upgrades needed**');
    lines.push('https://lost-ark-gear-conversion-planner.onrender.com/');
    lines.push('*Unofficial conversion estimate; verify in-game.*');
    return lines.map(LT).join('\n');
  }
  async function copyDiscordPlan(c,button){
    const text=discordPlan(c),original=button.textContent;
    try{await navigator.clipboard.writeText(text);button.textContent='Copied for Discord!';setTimeout(()=>button.textContent=original,1800)}
    catch{window.prompt('Copy this Discord-ready plan:',text)}
  }
  async function copyText(c,button){
    const contents=shareText(c);
    try{await navigator.clipboard.writeText(contents);button.textContent='Copied!';setTimeout(()=>button.textContent='Copy result',1800)}
    catch{window.prompt('Copy this character summary:',contents)}
  }
  async function saveImage(c){
    if(!validLevels(c.levels))return;
    const W=1280,H=746,canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d');if(!g)return;
    const rounded=(x,y,w,h,r)=>{
      r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);
      g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);
      g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);
      g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();
    };
    const rect=(x,y,w,h,r,fill,stroke)=>{
      rounded(x,y,w,h,r);g.fillStyle=fill;g.fill();
      if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}
    };
    const write=(text,x,y,size,color,weight='500',maxWidth)=>{
      g.fillStyle=color;g.textBaseline='alphabetic';g.font=weight+' '+size+'px system-ui,Arial,sans-serif';
      if(maxWidth){
        let t=LT(text);while(t.length>4&&g.measureText(t).width>maxWidth)t=t.slice(0,-2)+'…';
        g.fillText(t,x,y);
      }else g.fillText(LT(text),x,y);
    };
    const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#142743');bg.addColorStop(.58,'#101d31');bg.addColorStop(1,'#0b1727');
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    const glow=g.createRadialGradient(1130,10,30,1130,10,670);
    glow.addColorStop(0,'rgba(101,130,243,.28)');glow.addColorStop(1,'rgba(101,130,243,0)');
    g.fillStyle=glow;g.fillRect(0,0,W,H);
    rect(24,24,W-48,H-48,28,'rgba(11,21,36,.40)','#435d88');
    rect(58,52,60,60,17,'#4e69c6','#839cf0');
    write('LOST ARK',139,75,17,'#aec7ff','850');
    write('GEAR CONVERSION PLANNER',139,104,17,'#edf4ff','700');
    write('CREATED BY SEPHISOLDIER',943,80,14,'#adc0db','700',276);
    write('CHARACTER OVERVIEW',63,160,14,'#8baef1','800');
    write(c.name||'Unnamed character',63,208,46,'#f2f7ff','800',1150);
    const target=ctx.selectedTarget(c),p=target==null?null:ctx.plan(c.levels,target);
    const cells=[
      ['CURRENT ILVL',Number.isFinite(c.currentIlvl)?ctx.fmt(c.currentIlvl):'—','#f1f6ff','#16253b','#385172'],
      ['AFTER CONVERSION',ctx.fmt(ctx.avg(c.levels)),'#88edc0','#173339','#4e937f'],
      ['YOUR TARGET',target==null?'MAX · 1815':ctx.fmt(target),'#b6cbff','#1a2c4b','#5579b1']
    ];
    const cardX=[63,454,845],cardW=371,cardY=240,cardH=126;
    for(let i=0;i<3;i++){
      const [label,value,color,fill,border]=cells[i],x=cardX[i];
      rect(x,cardY,cardW,cardH,17,fill,border);
      write(label,x+21,cardY+36,13,'#b4c7e1','800');
      write(value,x+21,cardY+93,40,color,'850',cardW-42);
    }
    const currentConverted=ctx.avg(c.levels),start=target==null?1750:target-currentConverted>5?1750:Math.floor(currentConverted/5)*5;
    const percent=target==null?1:Math.max(0,Math.min(1,(currentConverted-start)/Math.max(1,target-start)));
    rect(63,374,1153,8,4,'#17263d');
    if(percent>0)rect(63,374,1153*percent,8,Math.min(4,1153*percent/2),'#80d9bf');
    const planY=394;
    rect(63,planY,1153,126,17,'#1b2f48','#48688f');
    rect(63,planY,5,126,2,'#8baaff');
    write('RECOMMENDED HONING PLAN',86,planY+29,13,'#abc8ff','850');
    const planHeadline=target==null?'Maximum supported conversion reached':
      !p?'No supported route to this target':
      p.cost===0?'Target already reached':
      p.cost+' successful honing '+(p.cost===1?'level':'levels')+' to reach '+target;
    write(planHeadline,86,planY+67,23,'#f0f7ff','800',1080);
    let note='';
    if(target==null)note='No additional upgrades needed.';
    else if(p&&p.cost){
      const upgrades=p.levels.map((n,i)=>n>c.levels[i]?ctx.names[i]+' +'+c.levels[i]+' → +'+n:null).filter(Boolean);
      note=upgrades.join('  ·  ');
    }else note=p?'No additional upgrades required.':'Check your target and current gear.';
    write(note,86,planY+100,16,'#b9d1ee','500',1094);
    write('CURRENT EQUIPMENT',63,561,14,'#9fbdf0','850');
    const labels=ctx.names,chipY=579,chipW=(1153-5*12)/6;
    for(let i=0;i<6;i++){
      const x=63+i*(chipW+12),selected=Boolean(p&&p.levels[i]>c.levels[i]);
      rect(x,chipY,chipW,75,12,selected?'#302e37':'#14263c',selected?'#d8ae6f':'#355072');
      write(labels[i].toUpperCase(),x+13,chipY+27,11,selected?'#f6d69d':'#a5bad7','750',chipW-55);
      write('+'+c.levels[i],x+13,chipY+58,25,selected?'#ffe0a2':'#eff5ff','850');
      if(selected)write('→ +'+p.levels[i],x+65,chipY+57,15,'#edc78d','750',chipW-120);
    }
    g.strokeStyle='#38516d';g.lineWidth=1;g.beginPath();g.moveTo(63,683);g.lineTo(1215,683);g.stroke();
    write('lost-ark-gear-conversion-planner.onrender.com',63,711,15,'#bfd0ec','600',660);
    g.textAlign='right';write('UNOFFICIAL CONVERSION ESTIMATE',1215,711,13,'#8ba2c3','700');g.textAlign='left';
    const loadAsset=src=>new Promise(resolve=>{
      const img=new Image();let settled=false;
      const finish=value=>{if(settled)return;settled=true;img.onload=null;img.onerror=null;resolve(value)};
      const timeout=setTimeout(()=>finish(null),2500);
      img.onload=()=>{clearTimeout(timeout);finish(img)};
      img.onerror=()=>{clearTimeout(timeout);finish(null)};
      img.src=src;
    });
    const classname=ctx.iconForClass?.(c.classId);
    const images=await Promise.all([
      classname?loadAsset('class-icons/'+classname+'.svg'):Promise.resolve(null),
      ...['weapon','helmet','shoulders','chest','pants','gloves'].map(id=>loadAsset('gear-icons/'+id+'.svg'))
    ]);
    if(images[0]){
      g.save();g.filter='brightness(0) invert(1)';
      g.drawImage(images[0],66,58,44,44);g.restore();
    }else write('LA',70,93,26,'#ffffff','850');
    for(let i=0;i<6;i++)if(images[i+1]){
      const x=63+i*(chipW+12);
      g.drawImage(images[i+1],x+chipW-48,chipY+17,38,38);
    }
    const a=document.createElement('a');
    a.download='lost-ark-'+String(c.name||'character').replace(/[^a-z0-9_-]/gi,'_')+'-conversion.png';
    a.href=canvas.toDataURL('image/png');a.click();
  }
  const strip=el('details','roster-overview-details');strip.id='planner-overview';
  const compare=el('details','roster-compare-details');compare.id='roster-compare';
  const MILESTONES=[1800,1810,1815];
  let comparisonTarget=1810;
  try{const saved=Number(localStorage.getItem('gearPlannerComparisonTargetV1'));if(MILESTONES.includes(saved))comparisonTarget=saved}catch{}
  const toMilestone=(c,m)=>{
    const converted=ctx.avg(c.levels);
    if(converted>=m-1e-8)return {levels:0,pieces:0,reached:true,after:converted};
    const p=ctx.plan(c.levels,m);
    if(!p)return {levels:null,pieces:null,reached:false,after:null};
    return {levels:p.cost,pieces:p.levels.filter((n,i)=>n>c.levels[i]).length,reached:false,after:ctx.avg(p.levels)};
  };
  function milestoneData(roster){
    return MILESTONES.map(m=>{
      const all=roster.map(c=>({name:c.name,...toMilestone(c,m)}));
      return {target:m,reached:all.filter(x=>x.reached).length,need:all.filter(x=>x.levels!==null&&x.levels>0).length,
        total:all.reduce((sum,x)=>sum+(x.levels===null?0:x.levels),0),
        unavailable:all.filter(x=>x.levels===null).length,characters:all};
    });
  }
  function refreshComparison(roster,data){
    compare.querySelectorAll('.compare-body').forEach(node=>node.remove());
    const body=el('div','compare-body');
    if(!roster.length){body.append(el('p','hint','Add characters to compare their progress toward each milestone.'));compare.append(body);return}
    const controls=el('div','compare-toolbar'),label=el('label','compare-label','Compare toward');
    const select=el('select');select.setAttribute('aria-label','Milestone to compare characters');
    for(const n of MILESTONES)select.add(new Option(String(n)+' ilvl',String(n)));
    select.value=String(comparisonTarget);
    select.onchange=()=>{
      comparisonTarget=Number(select.value);
      try{localStorage.setItem('gearPlannerComparisonTargetV1',String(comparisonTarget))}catch{}
      refreshComparison(roster,data);
    };
    label.append(select);controls.append(label,el('p','hint','Fewer successful honing levels means closer to the selected milestone.'));
    body.append(controls);
    const chosen=data.find(d=>d.target===comparisonTarget);
    const lookup=new Map(chosen.characters.map(x=>[x.name.toLowerCase(),x]));
    const sorted=roster.slice().sort((a,b)=>{
      const x=lookup.get(a.name.toLowerCase()),y=lookup.get(b.name.toLowerCase());
      const ax=x?.levels==null?Infinity:x.levels,by=y?.levels==null?Infinity:y.levels;
      return ax-by||ctx.avg(b.levels)-ctx.avg(a.levels)||a.name.localeCompare(b.name);
    });
    const table=el('table','roster-preview milestone-comparison'),head=el('tr');
    for(const h of ['Character','Converted ilvl','Target','Successful levels','Pieces to hone','Plan'])head.append(el('th','',h));table.append(head);
    for(const c of sorted){
      const metric=lookup.get(c.name.toLowerCase());
      const tr=el('tr');
      const nameCell=el('td','compare-name');
      const pick=el('button','compare-open',c.name);pick.type='button';
      pick.onclick=()=>{ctx.selectCharacter?.(c.name);document.querySelector('#roster > .character-card:not([hidden])')?.scrollIntoView({behavior:'smooth',block:'start'})};
      const icon=window.GearDashboard?.makeClassIcon(c,ctx.iconForClass,'compare-class-icon');if(icon)nameCell.append(icon);
      nameCell.append(pick);tr.append(nameCell);
      tr.append(el('td','',ctx.fmt(ctx.avg(c.levels))),el('td','',String(comparisonTarget)));
      tr.append(el('td',metric?.levels===null?'Unavailable':metric?.reached?'Reached':String(metric?.levels??'—')));
      tr.append(el('td',metric?.pieces===null?'—':String(metric?.pieces??'—')));
      const action=el('td');action.append(el('span','compare-status '+(metric?.reached?'compare-reached':metric?.levels===null?'compare-unavailable':'compare-pending'),metric?.reached?'✓ Reached':metric?.levels===null?'No path':'+'+metric.levels+' levels'));
      tr.append(action);table.append(tr);
    }
    const sc=el('div','scroll');sc.append(table);body.append(sc);
    const notice=el('p','hint','Plans assume successful honing levels only. Costs and chances are not included.');
    body.append(notice);compare.append(body);
  }

  function createUI(){
    const roster=$('#roster'),section=roster?.closest('#roster-section')||roster?.parentElement;
    if(!roster||!section)return;
    section.insertBefore(strip,section.querySelector('.workspace')||roster);
    section.insertBefore(compare,section.querySelector('.workspace')||roster);
    add(strip,el('summary','','Roster summary & milestones'),el('p','hint','See how many characters have reached each milestone and how many successful upgrades remain in total.'));
    add(compare,el('summary','','Compare characters & honing progress'));
  }
  let initialized=false;
  function refreshOverview(){
    strip.querySelectorAll('.overview-body').forEach(n=>n.remove());
    const body=el('div','overview-body');
    const roster=ctx.getRoster().filter(c=>validLevels(c.levels)).slice().sort((a,b)=>ctx.avg(b.levels)-ctx.avg(a.levels));
    if(!roster.length){body.append(el('p','','Import a roster or add a character to see your overview.'));strip.append(body);refreshComparison([],[]);return}
    const scores=el('div','overview-badges');
    const data=milestoneData(roster);
    for(const item of data){
      const chip=el('div','milestone-summary');
      chip.append(el('strong','',item.target+' ilvl'));
      chip.append(el('span','',item.reached+'/'+roster.length+' reached'));
      chip.append(el('small','',item.total+' successful levels remaining'+(item.unavailable?' · '+item.unavailable+' unavailable':'') ));
      scores.append(chip);
    }
    body.append(scores);
    refreshComparison(roster,data);
    const table=el('table','roster-preview'),thead=el('tr');
    for(const h of ['Character','Current','Converted','Next target','Recorded gear'])thead.append(el('th','',h));
    table.append(thead);
    for(const c of roster){
      const row=el('tr');
      const rawTs=Number(c.loadoutUpdated),days=rawTs>0?(Date.now()-(rawTs>1e11?rawTs:rawTs*1000))/86400000:null;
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
      const sourceTs=Number(c.loadoutUpdated),ts=sourceTs>0?(sourceTs>1e11?sourceTs:sourceTs*1000):0,old=ts>0&&(Date.now()-ts)>7*86400000;
      let status='';
      if(c.manualEdits)status='Gear was edited manually: current in-game ilvl is unknown until you reimport.';
      else if(ts>0)status='Recorded loadout: '+new Date(ts).toLocaleString()+(old?' · May be outdated (>7 days).':'');
      else status='No loadout timestamp available. Check the in-game gear before honing.';
      if(c.loadoutSource)status+=' · Source: '+c.loadoutSource;
      const adv=Array.isArray(c.advancedLevels)?c.advancedLevels:[];
      if(adv.some(n=>Number.isFinite(n)&&n<40))status+=' · Some Advanced Honing values are below 40; verify conversion assumptions.';
      info.textContent=status;
      add(addendum,info,explainCard(c));
      addendum.append(compareCard(c));
      const tools=el('div','share-row');
      const copy=el('button','secondary-btn','Copy result');copy.onclick=()=>copyText(c,copy);
      const discord=el('button','secondary-btn discord-share-btn','Copy Discord plan');discord.onclick=()=>copyDiscordPlan(c,discord);
      const img=el('button','secondary-btn','Save PNG');img.onclick=()=>saveImage(c);
      tools.append(copy,discord,img);addendum.append(tools);card.append(addendum);
    });
  }
  function render(){
    if(!initialized){initialized=true;createUI()}
    if(!$('#planner-overview')?.isConnected)return;
    refreshOverview();refreshCharacters();
  }
  function reloadCosts(){
    try{
      const latest=JSON.parse(localStorage.getItem('gearPlannerCostsV1')||'{}');
      settings=latest&&typeof latest==='object'&&!Array.isArray(latest)?latest:{};
    }catch{settings={}}
    render();
  }
  return {render,reloadCosts};
};
})();