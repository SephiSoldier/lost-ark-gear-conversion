/* Playwright mocks to prevent real OAuth/API calls while testing existing roster reconnections.
 * Run after serving root at http://127.0.0.1:4173/
 */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const now=Date.now();
const original=[
 {name:"Sephisoldier",region:"CE",classId:"berserker_female",levels:[21,21,21,21,21,21],targetMode:"1810",currentIlvl:1800,loadoutUpdated:now-86400000,loadoutSource:"recorded gear",manualEdits:false},
 {name:"Manual",region:"CE",classId:"Bard",levels:[22,22,22,22,22,22],targetMode:"auto",currentIlvl:1801,loadoutUpdated:now-86400000,loadoutSource:"recorded gear",manualEdits:true}
];
const remote=[
 {characterName:"Sephisoldier",region:"CE",class:"Slayer",ilvl:1805},
 {characterName:"Manual",region:"CE",class:"Bard",ilvl:1810},
 {characterName:"Newcomer",region:"CE",class:"Bard",ilvl:1790}
];
const slots=["weapon","head","shoulder","upper_body","lower_body","hand"];
function loadout(name){
 const levels=name==="Sephisoldier"?[22,21,21,21,21,21]:name==="Manual"?[23,23,23,23,23,23]:[21,21,21,21,21,21];
 return {loadouts:[{lastUpdated:now,classification:"recorded gear",items:slots.map((slot,i)=>({slot,id:"13462-sync-test",data:{honing:levels[i],advancedHoning:40}}))}]};
}
function cors(){return {"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS","access-control-allow-headers":"authorization, content-type"}}
async function run(){
 const browser=await chromium.launch({headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:850}});
  const calls=[];
  await ctx.route("https://lostark.bible/api/oauth/**",async route=>{
   const request=route.request(),url=new URL(request.url());calls.push(request.method()+" "+url.pathname);
   if(request.method()==="OPTIONS")return route.fulfill({status:204,headers:cors(),body:""});
   if(url.pathname==="/api/oauth/rosters")return route.fulfill({status:200,headers:{...cors(),"content-type":"application/json"},body:JSON.stringify({rosters:remote})});
   if(url.pathname.includes("/api/oauth/loadouts/")){
    const name=decodeURIComponent(url.pathname.split("/").pop());
    return route.fulfill({status:200,headers:{...cors(),"content-type":"application/json"},body:JSON.stringify(loadout(name))});
   }
   return route.fulfill({status:404,headers:cors()});
  });
  const errors=[];
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(({data,ts})=>{
   localStorage.setItem("gearPlanner",JSON.stringify(data));
   sessionStorage.setItem("bible-token-v1",JSON.stringify({access_token:"valid-existing-oauth-token",expires:ts+3600000}));
  },{data:original,ts:now});
  await page.goto(ORIGIN,{waitUntil:"load"});
  await page.waitForFunction(()=>{
    const data=JSON.parse(localStorage.getItem("gearPlanner")||"[]");
    return data.find(c=>c.name==="Sephisoldier")?.levels[0]===22;
  },null,{timeout:15000});
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")));
  assert.equal(stored.find(c=>c.name==="Sephisoldier").targetMode,"1810","Personal target was overwritten");
  assert.equal(stored.find(c=>c.name==="Manual").levels[0],22,"Manual gear was silently overwritten");
  assert.equal(stored.length,2,"A new character was silently imported");
  await page.locator("#preview .import-diff-row").first().waitFor();
  assert.equal(await page.locator("#preview .import-diff-row").count(),2,"Only new and reviewed characters should require manual import");
  const checkboxes=await page.locator("#preview .import-apply-label input").evaluateAll(all=>all.map(x=>({checked:x.checked,name:x.getAttribute("aria-label")})));
  assert.equal(checkboxes.find(c=>c.name.includes("Manual")).checked,false,"Risky edits must require explicit opt-in");
  assert.equal(checkboxes.find(c=>c.name.includes("Newcomer")).checked,true);
  assert.equal(await page.locator("#connect").isVisible(),false);
  assert.equal(await page.locator("#refresh").isVisible(),true);
  assert.ok(calls.some(s=>s.includes("/api/oauth/rosters")),"Connected session was not automatically refreshed");
  assert.equal(await page.locator("#sync-changes").isVisible(),true,"Changes should be summarized after automatic Bible sync");
  assert.match(await page.locator("#sync-change-summary").textContent(),/1 changed character/);
  assert.match(await page.locator("#sync-change-list").textContent(),/Weapon \+21 → \+22/);
  await page.locator("#undo-sync").click();
  const reversed=await page.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")));
  assert.equal(reversed.find(c=>c.name==="Sephisoldier").levels[0],21,"Undo must restore last synced weapon");
  assert.equal(reversed.find(c=>c.name==="Manual").levels[0],22,"Undo must not modify a different manual character");
  assert.equal(await page.locator("#sync-changes").isVisible(),false,"Undo should clear the one-step history");
  assert.equal(await page.locator("#refresh").isVisible(),true,"Undo should not disconnect Lost Ark Bible");

  // Optional remembered connection: a new tab recovers the user-authorized read-only token.
  await page.locator("#bible-remember").check();
  assert.ok(await page.evaluate(()=>localStorage.getItem("bible-remembered-token-v1")));
  await page.close();
  const reopened=await ctx.newPage();reopened.on("pageerror",e=>errors.push(String(e)));
  await reopened.goto(ORIGIN,{waitUntil:"load"});
  assert.equal(await reopened.locator("#refresh").isVisible(),true);
  assert.equal(await reopened.locator("#bible-remember").isChecked(),true);
  await reopened.locator("#disconnect").click();
  assert.equal(await reopened.locator("#connect").isVisible(),true);
  assert.equal(await reopened.locator("#bible-remember").isChecked(),false);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem("bible-remembered-token-v1")),null);
  assert.equal((await reopened.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")))).length,2,"Disconnect erased a saved roster");
  await reopened.close();await ctx.close();

  // Existing local rosters remain usable and clearly prompt a reconnect when the tab token is missing.
  const disconnected=await browser.newContext();
  await disconnected.addInitScript(data=>localStorage.setItem("gearPlanner",JSON.stringify(data)),original);
  const old=await disconnected.newPage();await old.goto(ORIGIN,{waitUntil:"load"});
  assert.match(await old.locator("#connect").textContent(),/Reconnect Lost Ark Bible/);
  assert.match(await old.locator("#bible-sync-state").textContent(),/Your saved characters and targets are still here/);
  assert.equal((await old.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")))).length,2);
  await disconnected.close();

  // Revoked tokens produce a reconnect prompt without discarding character data.
  const expired=await browser.newContext();
  await expired.addInitScript(data=>{
   localStorage.setItem("gearPlanner",JSON.stringify(data));
   sessionStorage.setItem("bible-token-v1",JSON.stringify({access_token:"revoked-mock-token",expires:Date.now()+3600000}));
  },original);
  await expired.route("https://lostark.bible/api/oauth/**",async route=>{
   if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers:cors()});
   return route.fulfill({status:401,headers:{...cors(),"content-type":"application/json"},body:'{"error":"token_expired"}'});
  });
  const rev=await expired.newPage();await rev.goto(ORIGIN,{waitUntil:"load"});
  await rev.getByText("Lost Ark Bible authorization expired or was revoked.",{exact:false}).waitFor({timeout:15000});
  assert.equal(await rev.locator("#connect").isVisible(),true);
  assert.equal(await rev.locator("#refresh").isVisible(),false);
  assert.equal((await rev.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")))).length,2);
  await expired.close();
  assert.deepEqual(errors,[],"Browser JavaScript errors");
  console.log("Connected roster auto-sync, manual-review protection, remembered sessions and reconnect states passed.");
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
