/* Playwright visual v2.5 smoke: cards, 6→16 interactive map, official rarity, analytics and translations. */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const seed=[{name:"Mage",classId:"Sorceress",levels:[21,21,21,21,21,21],targetMode:"1810",currentIlvl:1790,favorite:true}];
const sourceLevels={":mage":{"0":1790,"1":1750,"2":1740,"3":1730,"4":1720,"5":1710}};
async function run(){
 const browser=await chromium.launch({headless:true});
 try {
  for(const [width,lang] of [[1440,"en"],[390,"es"],[820,"fr"]]){
   const page=await browser.newPage({viewport:{width,height:900},locale:"de-DE"});
   const errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(data=>{
    localStorage.setItem("gearPlanner",JSON.stringify(data.seed));
    localStorage.setItem("gearPlannerLanguageV1",data.locale);
    localStorage.setItem("gearPlannerOriginalItemLevelsV1",JSON.stringify(data.sources));
   },{seed,locale:lang,sources:sourceLevels});
   await page.goto(ORIGIN,{waitUntil:"load"});
   const card=page.locator("#roster > .character-card.visual-enhanced");
   assert.equal(await card.count(),1,"premium character profile");
   assert.equal(await card.locator(".visual-character-profile").count(),1);
   assert.equal(await card.locator(".visual-profile-stat").count(),3);
   assert.equal(await card.getAttribute("data-visual-favorite"),"true");
   assert.equal(await page.locator("#roster-sidebar .visual-selected-card").count(),1);
   const whiteAvatarFilter=await page.locator(".visual-avatar img").first().evaluate(img=>getComputedStyle(img).filter);
   assert.match(whiteAvatarFilter,/brightness\(0\).*invert\(1\)/,"Class icons in roster and sidebar should display in white");
   assert.ok((await card.locator(".visual-profile-class").textContent()).includes("Sorceress"));
   await page.locator("#part2-tab-dashboard").click();
   assert.equal(await page.locator(".visual-dashboard-insights").count(),1);
   assert.equal(await page.locator(".visual-dashboard-donut[role='img']").count(),1);
   assert.equal(await page.locator(".visual-dashboard-milestone").count(),4);
   assert.equal(await page.locator(".visual-dashboard-milestone-rail[role='progressbar']").count(),4);
   assert.equal(await page.locator(".visual-donut-center strong").textContent(),"0%"); // target 1810, projection 1790.
   await page.locator("#part2-tab-conversion").click();
   const map=page.locator("#part2-gear-map");
   assert.equal(await map.locator(".visual-map-source").count(),6);
   assert.equal(await map.locator(".visual-map-target").count(),16);
   assert.equal(await map.locator(".visual-map-link").count(),16);
   assert.equal(await map.locator(".visual-map-link.is-selected").count(),6,"weapon connects to six slots");
   await map.locator(".visual-map-source[data-source='1']").click();
   assert.equal(await map.locator(".visual-map-link.is-selected").count(),2,"helmet connects to two slots");
   assert.equal(await map.locator(".visual-map-target.is-selected").count(),2);
   assert.equal(await map.locator(".visual-map-source[data-source='1']").getAttribute("aria-pressed"),"true");
   assert.equal(await page.locator(".part2-slot[data-visual-quality='ancient']").count()>0,true,"official ancient grade style");
   if(lang==="es")assert.match(await map.locator("h3").textContent(),/De 6 piezas/);
   if(lang==="fr")assert.match(await map.locator("h3").textContent(),/De 6 pièces/);
   const layout=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+12);
   assert.ok(layout,"no page overflow at "+width+"px");
   assert.deepEqual(errors,[],"no JS errors at "+width+"px");
   await page.close();
  }
  console.log("Visual v2.5: premium profiles, rarity, 6→16 map, analytics, Spanish/French and mobile passed.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
