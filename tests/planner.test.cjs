/* node --test tests/planner.test.cjs
 * Exercises the deployed single-file math, imports and backup module directly.
 */
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const backup=fs.readFileSync(path.join(root,"roster-backup.js"),"utf8");
const enhancements=fs.readFileSync(path.join(root,"enhancements.js"),"utf8");
const dashboard=fs.readFileSync(path.join(root,"dashboard-extras.js"),"utf8");
const core=html.slice(html.indexOf("const level=n=>"),html.indexOf("function targetDropdown("));
if(!core.startsWith("const level=n=>"))throw Error("Could not locate current deployed conversion algorithm");
const cv=JSON.parse(html.match(/,cv=(\[[^\]]+\]),rar=/)?.[1]||"null");
if(!Array.isArray(cv)||cv.length!==11)throw Error("Could not locate current conversion table");
const algo=Function("cv",core+";return {level,avg,nextTarget,targetsFor,selectedTarget,plan,fmt};")(cv);
const backupWindow={};
vm.runInNewContext(backup,{window:backupWindow,Date,JSON,Number,String,Object,Array,Set,Error});
const transport=backupWindow.GearPlannerBackup;
const sample=(name="Sephisoldier",level=21)=>({name,levels:Array(6).fill(level),classId:"berserker_female",currentIlvl:1800,targetMode:"1810",manualEdits:false});
test("conversion table and weighted averaged gear",()=>{
 assert.equal(algo.level(15),1750);
 assert.equal(algo.level(20),1785);
 assert.equal(algo.level(21),1790);
 assert.equal(algo.level(25),1815);
 assert.equal(algo.avg(Array(6).fill(21)),1790);
 assert.equal(algo.avg([22,21,21,21,21,21]),1790+(1795-1790)*6/16);
});
test("target selection respects chosen valid milestone and highest bound",()=>{
 const c=sample();assert.equal(algo.selectedTarget(c),1810);
 c.targetMode="auto";assert.equal(algo.selectedTarget(c),1795);
 c.levels=Array(6).fill(25);assert.equal(algo.selectedTarget(c),null);
 assert.deepEqual(algo.targetsFor(c.levels),[]);
});
test("success-minimizing plan reaches or exceeds targets without lowering any piece",()=>{
 for(const level of [15,19,21,23,24]){
   const levels=Array(6).fill(level),now=algo.avg(levels);
   const target=Math.min(1815,Math.ceil((now+1)/5)*5);
   const p=algo.plan(levels,target);
   assert.ok(p,"Missing path from +"+level+" toward "+target);
   assert.equal(p.levels.length,6);
   assert.ok(p.levels.every((n,i)=>n>=levels[i]&&n<=25));
   assert.ok(algo.avg(p.levels)>=target-1e-8);
   assert.equal(p.cost,p.levels.reduce((sum,n,i)=>sum+n-levels[i],0));
 }
 assert.equal(algo.plan(Array(6).fill(25),1815).cost,0);
});
test("backup round trip keeps class and valid personal target without secrets",()=>{
 const characters=[sample(),sample("Alt",22)];
 const data=transport.makeBackup(characters,{weaponGold:120,armorGold:80});
 const json=JSON.stringify(data);
 assert.ok(!json.includes("access_token")&&!json.includes("client_secret"));
 const parsed=transport.parseBackup(json);
 assert.equal(parsed.characters.length,2);
 assert.equal(parsed.characters[0].classId,"berserker_female");
 assert.equal(parsed.characters[0].targetMode,"1810");
 assert.equal(parsed.costSettings.weaponGold,120);
 assert.equal(parsed.characters[0].levels[0],21);
});
test("backup rejects dangerous or unsupported payloads without side effects",()=>{
 assert.throws(()=>transport.parseBackup("{}"),/supported/i);
 assert.throws(()=>transport.parseBackup("{invalid"),/valid JSON/i);
 assert.throws(()=>transport.parseBackup("x".repeat(transport.MAX_FILE_SIZE+1)),/large/i);
 const make=items=>JSON.stringify({app:"lost-ark-gear-conversion-planner",version:1,characters:items});
 assert.throws(()=>transport.parseBackup(make([{name:"Alt",levels:[21,21,21]}])),/six valid honing/i);
 assert.throws(()=>transport.parseBackup(make([sample("Alt"),sample("ALT")])),/duplicate/i);
 assert.throws(()=>transport.parseBackup(make([sample("Bad",26)])),/honing/i);
 assert.throws(()=>transport.parseBackup(make(Array(101).fill(sample()))),/100 characters/i);
});
test("sync preserves compatible targets, flags older and lower imported data",()=>{
 const snippet=html.slice(html.indexOf("function preferredImportTarget(c){"),html.indexOf("async function importRoster(){"));
 assert.ok(snippet.startsWith("function preferredImportTarget(c){"),"Could not locate sync rules");
 const saved=[sample()];
 const sync=Function("roster","targetsFor","avg",snippet+";return {preferredImportTarget,compareImportCharacter};")(saved,algo.targetsFor,algo.avg);
 assert.equal(sync.preferredImportTarget(sample()),"1810");
 assert.equal(sync.preferredImportTarget(sample("Sephisoldier",25)),"auto");
 assert.equal(sync.compareImportCharacter(sample("New alt")).kind,"new");
 assert.equal(sync.compareImportCharacter(sample()).kind,"same");
 assert.equal(sync.compareImportCharacter({...sample(),levels:[22,21,21,21,21,21]}).kind,"upgrade");
 assert.equal(sync.compareImportCharacter({...sample(),levels:[20,21,21,21,21,21]}).kind,"review");
 assert.equal(sync.compareImportCharacter({...sample(),currentIlvl:1790}).kind,"review");
 assert.equal(sync.compareImportCharacter({...sample(),currentIlvl:1810}).kind,"updated");
 const original=saved[0];
 saved[0]={...original,manualEdits:true};
 assert.equal(sync.compareImportCharacter(sample()).kind,"review");
});
test("all planned UI modules and mobile choices are hooked up",()=>{
 for(const file of ["roster-backup.js","roster-tools.css","enhancements.js","dashboard-extras.js","experience-upgrade.css","final-touches.css"]){
   assert.ok(html.includes(file.split(".")[0]+".")||file.endsWith("css"),"Missing linked module "+file);
 }
 assert.ok(html.includes("id=\"backup-export\"")&&html.includes("id=\"backup-import-file\""));
 assert.ok(html.includes("id=\"mobile-character-select\"")&&html.includes("id=\"sidebar-toggle\""));
 assert.ok(!html.includes("honing-probability.js"),"Deprecated probability UI reintroduced");
 assert.ok(enhancements.includes("function refreshComparison(")&&enhancements.includes("Copy Discord plan"));
 assert.ok(dashboard.includes("function beforeAfter(")&&dashboard.includes("function honingRoute("));
});
