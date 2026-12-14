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
 const snippet=html.slice(html.indexOf("function preferredImportTarget(c){"),html.indexOf("function refreshSyncUndoPanel("));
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


test("legacy Bible sessions can be remembered explicitly and restored in a new tab",()=>{
 const code=fs.readFileSync(path.join(root,"bible-connection.js"),"utf8");
 class Storage{
  constructor(){this.values=new Map()}
  getItem(key){return this.values.has(key)?this.values.get(key):null}
  setItem(key,value){this.values.set(key,String(value))}
  removeItem(key){this.values.delete(key)}
 }
 const sessionStorage=new Storage(),localStorage=new Storage(),context={window:{},sessionStorage,localStorage,Date,JSON,Number,Boolean,String,Error};
 sessionStorage.setItem("bible-token-v1",JSON.stringify({access_token:"existing-roster-session",expires:Date.now()+3600000}));
 vm.runInNewContext(code,context);
 const auth=context.window.BibleRosterConnection;
 assert.equal(auth.token(),"existing-roster-session");
 assert.equal(auth.remembered(),false,"Never persist tokens before opt-in");
 assert.equal(localStorage.getItem("bible-remembered-token-v1"),null);
 auth.remember(true);
 assert.equal(auth.remembered(),true);
 assert.ok(localStorage.getItem("bible-remembered-token-v1"));
 sessionStorage.removeItem("bible-token-v1");
 assert.equal(auth.token(),"existing-roster-session","A new browser session should recover the remembered token");
 auth.remember(false);
 sessionStorage.removeItem("bible-token-v1");
 assert.equal(auth.token(),null);
 assert.equal(localStorage.getItem("bible-remembered-token-v1"),null);
 auth.remember(true);
 auth.storeToken("fresh-token",3600);
 assert.equal(auth.token(),"fresh-token");
 auth.synced();
 assert.equal(auth.shouldRefresh(),false);
 auth.invalidate();
 assert.equal(auth.token(),null);
 assert.equal(auth.connectedBefore(),true);
 assert.equal(auth.remembered(),true,"Remember preference survives a revoked token");
 auth.disconnect();
 assert.equal(auth.connectedBefore(),false);
 assert.equal(auth.remembered(),false);
});
test("safe automatic Bible sync updates only verified improvements",()=>{
 const source=html.slice(html.indexOf("function applySafeBibleChanges("),html.indexOf("async function importRoster("));
 assert.ok(source.startsWith("function applySafeBibleChanges("));
 const saved=[
  {...sample("Improved"),loadoutUpdated:Date.now()-86400000},
  {...sample("Manual"),manualEdits:true},
  {...sample("Decreased"),currentIlvl:1800}
 ];
 let rendered=0,savedChanges=0;
 const updater=Function("roster","render","save","window","$",source+";return applySafeBibleChanges;")(saved,()=>{rendered++},()=>{savedChanges++},{RosterSyncUndo:{saveBatch:()=>null}},()=>({open:false}));
 const incoming=[
  {...sample("Improved"),levels:[22,21,21,21,21,21],currentIlvl:1805,loadoutUpdated:Date.now()},
  {...sample("Manual"),levels:[22,21,21,21,21,21],currentIlvl:1805},
  {...sample("Decreased"),levels:[20,21,21,21,21,21],currentIlvl:1799},
  sample("New alt")
 ];
 const classifications=new Map([
  ["CE:improved",{kind:"upgrade"}],["CE:manual",{kind:"review"}],
  ["CE:decreased",{kind:"review"}],["CE:new alt",{kind:"new"}]
 ]);
 incoming.forEach(c=>c.region="CE");
 const applied=updater(incoming,classifications);
 assert.deepEqual(applied,["Improved"]);
 assert.equal(saved[0].levels[0],22);
 assert.equal(saved[0].targetMode,"1810");
 assert.equal(saved[1].levels[0],21,"Manual adjustments must never be overwritten silently");
 assert.equal(saved[2].levels[0],21,"Older or lower levels must never be overwritten");
 assert.equal(saved.length,3,"New characters require an explicit import");
 assert.equal(rendered,1);
 assert.equal(savedChanges,0);
});

test("public social preview is a 1200x630 PNG with crawler-ready metadata",()=>{
 const image=fs.readFileSync(path.join(root,"social-preview-v2.png"));
 assert.equal(image.subarray(0,8).toString("hex"),"89504e470d0a1a0a","Social image must be PNG");
 assert.equal(image.readUInt32BE(16),1200,"Image width should be 1200px");
 assert.equal(image.readUInt32BE(20),630,"Image height should be 630px");
 const head=html.split("</head>")[0];
 const imageUrl="https://lost-ark-gear-conversion-planner.onrender.com/social-preview-v2.png";
 for(const meta of [
  'property="og:title"', 'property="og:description"', 'property="og:site_name"',
  'property="og:url"', 'property="og:type"', 'property="og:image"',
  'property="og:image:width" content="1200"',
  'property="og:image:height" content="630"',
  'name="twitter:card" content="summary_large_image"',
  'name="twitter:image" content="'+imageUrl+'"'
 ])assert.ok(head.includes(meta),"Missing crawler-visible metadata: "+meta);
 assert.ok(head.includes(imageUrl),"Open Graph image must use a public absolute URL");
 assert.ok(!head.includes("utm_source="),"Canonical social URL should be clean");
 const svg=fs.readFileSync(path.join(root,"social-preview.svg"),"utf8");
 assert.ok(svg.includes('font-size="40" font-weight="850" fill="#f3f6fe">1790.00</text>'),"Left level should leave room for arrow");
 assert.ok(svg.includes('d="M933 224H959M949 214L959 224L949 234"'),"Arrow should sit between both levels");
 assert.ok(svg.includes('x="977" y="239" font-family="DejaVu Sans, sans-serif" font-size="36"'),"Right level should have separate spacing");
});


test("fresh Discord share URL uses a distinct cache key and corrected image, then redirects humans",()=>{
 const share=fs.readFileSync(path.join(root,"share-v2.html"),"utf8");
 const head=share.split("</head>")[0];
 const base="https://lost-ark-gear-conversion-planner.onrender.com/";
 assert.ok(head.includes('property="og:url" content="'+base+'share-v2.html"'),"Shared page must have a distinct canonical OG key");
 assert.ok(head.includes('property="og:image" content="'+base+'social-preview-v2.png"'),"Discord must see the corrected image");
 assert.ok(head.includes('name="twitter:image" content="'+base+'social-preview-v2.png"'),"X should use the same corrected artwork");
 assert.ok(head.includes('property="og:image:width" content="1200"'));
 assert.ok(head.includes('property="og:image:height" content="630"'));
 assert.ok(share.includes('window.location.replace("'+base+'")'),"Opening the shared page should take humans to the planner");
});


test("16-slot Part 2 conversion traces six weapon and two per armor source",()=>{
 const source=fs.readFileSync(path.join(root,"conversion-lab.js"),"utf8");
 const window={};vm.runInNewContext(source,{window,Map,Array,Number,String,Error,Math});
 const lab=window.GearConversionLab;
 assert.equal(lab.slots.length,16);
 assert.equal(new Set(lab.slots.map(x=>x.id)).size,16);
 const counts=Array.from({length:6},(_,i)=>lab.slots.filter(slot=>slot.source===i).length);
 assert.deepEqual(counts,[6,2,2,2,2,2]);
 assert.deepEqual(["Weapons","Armor","Artifacts","Accessories"].map(k=>lab.slots.filter(x=>x.group===k).length),[2,6,2,6]);
 for(const levels of [[21,21,21,21,21,21],[22,21,23,20,19,25],[25,25,25,25,25,25]]){
  const copy=[...levels],estimate=lab.project(levels,algo.level);
  assert.equal(estimate.items.length,16);
  assert.ok(Math.abs(estimate.average-algo.avg(levels))<1e-8,"Six-source average should equal 16-slot projection");
  assert.ok(estimate.items.every(x=>x.estimatedIlvl===algo.level(levels[x.source])));
  assert.deepEqual(levels,copy,"Projection must never mutate saved honing levels");
 }
 assert.throws(()=>lab.project([21,21],algo.level),/Six honing levels/);
});
test("non-destructive material model and shared builds use only public gear data",()=>{
 const source=fs.readFileSync(path.join(root,"planner-utilities.js"),"utf8");
 const window={};vm.runInNewContext(source,{window,Array,Number,String,Error,Math,JSON,Date});
 const util=window.PlannerUtilities;
 const before=[21,21,21,21,21,21],after=[22,22,22,22,22,22];
 const settings={weaponGold:20,armorGold:10,weaponStones:30,armorStones:8,leaps:3,fusion:2,shards:4};
 const totals=util.requirements(before,after,settings);
 assert.equal(totals.successes,6);
 assert.equal(totals.weaponStones,30);
 assert.equal(totals.armorStones,40);
 assert.equal(totals.gold,70);
 assert.equal(totals.leaps,18);
 assert.deepEqual(before,[21,21,21,21,21,21],"Material calculation must not change gear");
 const raw=JSON.stringify(util.payload(sample()));
 const parsed=util.fromShare(encodeURIComponent(raw));
 assert.deepEqual(Array.from(parsed.levels),[21,21,21,21,21,21]);
 assert.equal(parsed.targetMode,"1810");
 assert.equal(parsed.name,"Sephisoldier");
 assert.ok(!raw.includes("access_token")&&!raw.includes("loadoutUpdated")&&!raw.includes("advancedLevels"));
 assert.throws(()=>util.fromShare(encodeURIComponent('{"v":1,"levels":[21]}')),/Unsupported/);
});


test("favorites survive backup restore and do not change honing decisions",()=>{
 const main=sample("Pinned"),alt=sample("Other");
 main.favorite=true;alt.favorite=false;
 const exportData=transport.makeBackup([main,alt]);
 const restored=transport.parseBackup(JSON.stringify(exportData));
 assert.equal(restored.characters[0].favorite,true);
 assert.equal(restored.characters[1].favorite,false);
 assert.equal(algo.avg(main.levels),algo.avg(restored.characters[0].levels));
 assert.equal(algo.selectedTarget(main),algo.selectedTarget(restored.characters[0]));
});
test("last Bible sync can be undone without overwriting later favorite choices or edits",()=>{
 const source=fs.readFileSync(path.join(root,"roster-sync-undo.js"),"utf8");
 class Storage{
  constructor(){this.items=new Map()}
  getItem(key){return this.items.get(key)||null}
  setItem(key,value){this.items.set(key,String(value))}
  removeItem(key){this.items.delete(key)}
 }
 const store=new Storage(),win={};
 vm.runInNewContext(source,{window:win,sessionStorage:store,Date,JSON,String,Array,Number,Map,Error,Math});
 const undo=win.RosterSyncUndo;
 const old=[{...sample("Pinned"),region:"CE",favorite:false}];
 const newRoster=[{...old[0],levels:[22,21,21,21,21,21],currentIlvl:1805,loadoutUpdated:Date.now()}];
 const batch=undo.saveBatch(old,newRoster);
 assert.equal(batch.rows.length,1);
 assert.ok(batch.rows[0].changes.some(x=>x==="Weapon +21 → +22"));
 assert.ok(batch.rows[0].changes.some(x=>x.includes("Current ilvl")));
 const now=[{...newRoster[0],favorite:true,editorOpen:true}];
 const reversed=undo.undo(now);
 assert.equal(reversed.restored,1);
 assert.equal(reversed.skipped,0);
 assert.equal(reversed.roster[0].levels[0],21);
 assert.equal(reversed.roster[0].favorite,true,"Changing favorite state must survive undo");
 assert.equal(reversed.roster[0].editorOpen,true);
 assert.equal(undo.getBatch(),null,"Undo should only work once");
 const added=sample("New from Bible");
 const latest=undo.saveBatch(old,[...old,added]);
 assert.ok(latest);
 const remove=undo.undo([...old,added]);
 assert.equal(remove.removed,1);
 assert.equal(remove.roster.length,1);
 const conflict=undo.saveBatch(old,newRoster);
 assert.ok(conflict);
 const changed={...newRoster[0],levels:[23,21,21,21,21,21],manualEdits:true};
 const skipped=undo.undo([changed]);
 assert.equal(skipped.skipped,1);
 assert.equal(skipped.roster[0].levels[0],23,"Do not override manual gear changes");
});
test("offline PWA shell, install icons and three-step help are configured",()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,"manifest.webmanifest"),"utf8"));
 assert.equal(manifest.display,"standalone");
 assert.equal(manifest.start_url,"/");
 assert.equal(manifest.icons.filter(x=>x.type==="image/png").length,2);
 for(const entry of manifest.icons){
  const image=fs.readFileSync(path.join(root,entry.src.replace(/^\//,"")));
  assert.equal(image.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.equal(image.readUInt32BE(16),Number(entry.sizes.split("x")[0]));
 }
 assert.ok(html.includes('id="how-to-use"'));
 assert.ok(html.includes('id="pwa-install"'));
 assert.ok(html.includes('id="sync-changes"')&&html.includes('id="undo-sync"'));
 assert.ok(html.includes("roster-sync-undo.js")&&html.includes("app-pwa.js"));
 const worker=fs.readFileSync(path.join(root,"service-worker.js"),"utf8");
 assert.ok(worker.includes('request.method!=="GET"'));
 assert.ok(worker.includes('url.origin!==self.location.origin'));
 assert.ok(worker.includes('["code","state","error","error_description"]'));
 assert.ok(worker.includes('" /index.html"')===false);
 assert.ok(worker.includes('"/index.html"')&&worker.includes('"/conversion-lab.js'));
 const pwa=fs.readFileSync(path.join(root,"app-pwa.js"),"utf8");
 assert.ok(pwa.includes("beforeinstallprompt"));
 assert.ok(pwa.includes('register("/service-worker.js"'));
});


test("official-art fan theme loads local optimized game art and leaves core calculations untouched",()=>{
 const css=fs.readFileSync(path.join(root,"lost-ark-theme.css"),"utf8");
 const worker=fs.readFileSync(path.join(root,"service-worker.js"),"utf8");
 for(const [image,selector] of [
  ["theme-hero.webp",".site-header"],
  ["theme-background.webp","body"]
 ]){
  const art=fs.readFileSync(path.join(root,image));
  assert.equal(art.toString("ascii",0,4),"RIFF",image+" must be optimized WebP");
  assert.equal(art.toString("ascii",8,12),"WEBP");
  assert.ok(art.length<1200000,"Hero artwork must stay light enough for mobile");
  assert.ok(css.includes(selector),selector+" should have a theme rule");
  assert.ok(css.includes(image),"Styles should use the locally bundled "+image);
  assert.ok(worker.includes('/'+image),"Service worker should make art available offline");
 }
 assert.match(html,/href="lost-ark-theme\.css\?v=\d+-\d+"/);
 assert.ok(html.includes('Unofficial community planner'));
 assert.ok(html.includes('Not endorsed by, sponsored by, or affiliated with Smilegate RPG'));
 assert.ok(fs.readFileSync(path.join(root,"theme-art-sources.txt"),"utf8").includes("playlostark.com"));
 assert.ok(css.includes("@media(max-width:600px)"),"Mobile presentation must stay usable");
});
