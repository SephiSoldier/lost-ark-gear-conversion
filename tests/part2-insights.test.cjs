/* node --test tests/part2-insights.test.cjs */
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const code=fs.readFileSync(path.join(root,"part2-experience.js"),"utf8");
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,"part2-official-model.js"),"utf8"),ctx);
vm.runInNewContext(code,ctx);
const api=ctx.window.Part2Insights;
test("all 16 slots have the official origin and separate honing rules",()=>{
 assert.equal(api.slots.length,16);
 assert.equal(new Set(api.slots.map(x=>x.id)).size,16);
 assert.equal(api.slots.filter(x=>x.source===0).length,6);
 for(let i=1;i<=5;i++)assert.equal(api.slots.filter(x=>x.source===i).length,1);
 assert.equal(api.slots.filter(x=>x.source===null).length,5);
 assert.equal(api.slots.find(x=>x.id==="vambraces").rule,"vambraces");
 assert.equal(api.slots.find(x=>x.id==="belt").rule,"belt");
 assert.equal(api.slots.find(x=>x.id==="belt").sourceVerified,true);
 assert.equal(api.slots.find(x=>x.id==="necklace").sourceVerified,false);
 assert.equal(api.slots.filter(x=>x.sourceVerified).length,11);
 assert.equal(api.slots.find(x=>x.id==="helm").rule,"carry");
});
test("official Tier 1–4 grade/refine table covers the announced special jumps",()=>{
 const c=n=>{const x=api.officialConversion(n);if(!x)return null;return {tier:x.tier,grade:x.grade,refine:x.refine,ilvl:x.ilvl};};
 assert.deepEqual(JSON.parse(JSON.stringify(c(1675))),{tier:4,grade:"Uncommon",refine:0,ilvl:1675});
 assert.deepEqual(JSON.parse(JSON.stringify(c(1750))),{tier:4,grade:"Legendary",refine:0,ilvl:1750});
 assert.deepEqual(JSON.parse(JSON.stringify(c(1775))),{tier:4,grade:"Relic",refine:2,ilvl:1785});
 assert.deepEqual(JSON.parse(JSON.stringify(c(1780))),{tier:4,grade:"Relic",refine:3,ilvl:1790});
 assert.deepEqual(JSON.parse(JSON.stringify(c(1790))),{tier:4,grade:"Ancient",refine:0,ilvl:1800});
 assert.deepEqual(JSON.parse(JSON.stringify(c(1800))),{tier:4,grade:"Ancient",refine:3,ilvl:1815});
 assert.equal(c(1800.01),null);
 assert.equal(c(1600).tier,3);
 assert.equal(c(1600).ilvl,1600);
 assert.equal(c(50),null);
 assert.equal(c(1725).grade,"Epic");
});
test("priority sorting data never mutates the roster or personal targets",()=>{
 const roster=[
  {name:"A",levels:[21,21,21,21,21,21],targetMode:"1810"},
  {name:"B",levels:[25,25,25,25,25,25],targetMode:"auto"}
 ];
 const previous=JSON.stringify(roster);
 const values=api.priorities(roster);
 assert.equal(values.length,2);
 assert.equal(values[0].ilvl,1790);
 assert.equal(values[0].target,1810);
 assert.ok(values[0].steps>0);
 assert.equal(values[1].target,null);
 assert.equal(values[1].steps,0);
 assert.equal(JSON.stringify(roster),previous);
 assert.equal(api.priorities([]).length,0);
});
test("successful-level count and weighted converted average agree with original planner",()=>{
 const a=[21,21,21,21,21,21];
 assert.equal(api.average(a),1790);
 assert.equal(api.average([22,21,21,21,21,21]),1790+5*6/16);
 assert.equal(api.minimumUpgrades(a,1795),3);
 assert.equal(api.minimumUpgrades(Array(6).fill(25),1815),0);
 assert.equal(api.average([14,21,21,21,21,21]),null);
});
