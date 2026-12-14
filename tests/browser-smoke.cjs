/* Playwright smoke tests for real rendering at desktop, tablet and phone widths.
 * Run after serving repository root at http://127.0.0.1:4173:
 *   npm install --no-save playwright && npx playwright install chromium
 *   node tests/browser-smoke.cjs
 */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const characters=[
  {name:"Sephisoldier",classId:"berserker_female",levels:[21,21,21,21,21,21],targetMode:"1810",currentIlvl:1800,manualEdits:false},
  {name:"Bardalt",classId:"Bard",levels:[22,22,22,22,22,22],targetMode:"auto",currentIlvl:1810,manualEdits:false},
  {name:"Maximum",classId:"Gunlancer",levels:[25,25,25,25,25,25],targetMode:"auto",currentIlvl:1815,manualEdits:false}
];
async function run(){
 const browser=await chromium.launch({headless:true});
 const errors=[];
 try{
   const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
   page.on("pageerror",error=>errors.push(String(error)));
   await page.addInitScript(data=>{if(!localStorage.getItem("gearPlanner"))localStorage.setItem("gearPlanner",JSON.stringify(data))},characters);
   const response=await page.goto(ORIGIN+"?utm_source=chatgpt.com&utm_campaign=shared&keep=ok#planner",{waitUntil:"load"});
   assert.equal(response.status(),200);
   assert.equal(new URL(page.url()).searchParams.has("utm_source"),false,"Remove chat-provided tracking source from browser address bar");
   assert.equal(new URL(page.url()).searchParams.has("utm_campaign"),false,"Remove all UTM tracking parameters");
   assert.equal(new URL(page.url()).searchParams.get("keep"),"ok","Preserve non-tracking parameters");
   assert.equal(new URL(page.url()).hash,"#planner","Preserve navigation fragment");
   await page.locator("#roster > .character-card").first().waitFor();
   assert.equal(await page.locator("#roster > .character-card").count(),3,"All characters should render");
   const themedHero=await page.locator(".site-header").evaluate(node=>getComputedStyle(node).backgroundImage);
   const themedPage=await page.locator("body").evaluate(node=>getComputedStyle(node).backgroundImage);
   assert.match(themedHero,/theme-hero\.webp/,"Official hero art must be used by the new theme");
   assert.match(themedPage,/theme-background\.webp/,"The official background image should be present");
   assert.match(await page.locator(".theme-footer").textContent(),/Unofficial, free fan-made tool/);
   for(const asset of ["theme-hero.webp","theme-background.webp"]){
     const result=await page.request.get(ORIGIN+asset);
     assert.equal(result.status(),200,"Missing game art "+asset);
     assert.match(result.headers()["content-type"]||"",/image\/webp/,"Optimized fan art should be served as WebP");
   }
   assert.equal(await page.locator("#roster-switcher .roster-nav-row").count(),3,"Every character should have a favorite control");
   await page.locator("#how-to-use > summary").click();
   assert.equal(await page.locator("#how-to-use .quick-guide-body ol li").count(),3,"Help should contain just three steps");
   await page.locator("#how-to-use > summary").click();
   const favorite=page.locator("#roster-switcher .roster-nav-row").filter({hasText:"Bardalt"}).locator(".favorite-toggle");
   await favorite.click();
   assert.equal(await page.locator("#roster-switcher .roster-nav-row").first().locator(".roster-navitem strong").first().textContent(),"Bardalt","Favorite character must appear first");
   assert.match(await page.locator("#roster-switcher .roster-group-heading").first().textContent(),/Favorites/);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("gearPlanner")).find(c=>c.name==="Bardalt").favorite),true);
   const pwaManifest=await page.request.get(ORIGIN+"manifest.webmanifest");
   assert.equal(pwaManifest.status(),200);
   assert.equal((await pwaManifest.json()).display,"standalone");
   assert.equal(await page.locator("#planner-overview .milestone-summary").count(),3,"Three milestone cards expected");
   assert.equal(await page.locator("#roster .gear-slot").count(),18,"Each character should show six equipment slots");
   assert.equal(await page.locator("#roster .gear-tooltip").count(),18,"Each slot should have a help tooltip");
   assert.equal(await page.locator("#roster .conversion-lab").count(),3,"Each character should have a Part 2 conversion view");
   assert.equal(await page.locator("#roster .conversion-slot-panels .conversion-slot").count(),48,"Sixteen converted slots per character");
   const baseline=await page.locator('#roster > .character-card:not([hidden]) .conversion-lab-avg strong').textContent();
   assert.match(baseline,/1790/);
   await page.locator('#roster > .character-card:not([hidden]) .what-if-lab > summary').click();
   await page.locator('#roster > .character-card:not([hidden]) .what-if-select').first().selectOption("22");
   const simulated=await page.locator('#roster > .character-card:not([hidden]) .what-if-result-metric.highlighted strong').textContent();
   assert.match(simulated,/1791\.88/,"Six weapon-derived slots should each reflect the simulated upgrade");
   assert.equal(await page.locator('#roster > .character-card:not([hidden]) .what-if-conversion-grid .conversion-slot.improved').count(),6);
   const stillSaved=await page.evaluate(()=>JSON.parse(localStorage.getItem('gearPlanner'))[0].levels[0]);
   assert.equal(stillSaved,21,"What-if editing must never change persisted gear");
   await page.locator('#roster > .character-card:not([hidden]) .what-if-reset').click();
   assert.match(await page.locator('#roster > .character-card:not([hidden]) .what-if-result-metric.highlighted strong').textContent(),/1790/);
   await page.locator('#roster > .character-card:not([hidden]) .materials-planner > summary').click();
   assert.equal(await page.locator('#roster > .character-card:not([hidden]) .materials-input-field input').count(),13);
   await page.locator('#planner-utility-panel > summary').click();
   assert.equal(await page.locator('#planner-utility-panel .checklist-item').count(),7);
   await page.locator('#planner-utility-panel .checklist-item input').first().check();
   assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('gearPlannerChecklistV1')).sync));
   assert.equal(await page.locator('#roster > .character-card:not([hidden]) .share-build').count(),1);

   // Compare alts by target and navigate back to a character.
   await page.locator("#roster-compare > summary").click();
   await page.locator("#roster-compare .compare-toolbar select").selectOption("1815");
   assert.equal(await page.locator("#roster-compare .milestone-comparison tr").count(),4,"Comparator should show 3 alts and a header");
   await page.locator('#roster-compare .compare-open').first().click();
   assert.equal(await page.locator('#roster > .character-card:not([hidden])').count(),1);

   // Sidebar can collapse without losing the selected character.
   await page.locator("#sidebar-toggle").click();
   assert.equal(await page.locator("#roster-section").evaluate(n=>n.classList.contains("sidebar-hidden")),true);
   await page.locator("#sidebar-toggle").click();
   assert.equal(await page.locator("#roster-section").evaluate(n=>n.classList.contains("sidebar-hidden")),false);

   // Open a hover/touch gear hint, then close using Escape.
   const activeGear=page.locator("#roster > .character-card:not([hidden]) .gear-slot").first();
   await activeGear.click();
   assert.equal(await activeGear.getAttribute("aria-expanded"),"true");
   await activeGear.press("Escape");
   assert.equal(await activeGear.getAttribute("aria-expanded"),"false");

   // Local backup downloads a complete JSON roster and no OAuth secrets.
   await page.locator("#roster-management > summary").click();
   const [download]=await Promise.all([
     page.waitForEvent("download"),
     page.locator("#backup-export").click()
   ]);
   assert.match(download.suggestedFilename(),/^lost-ark-roster-.*\.json$/);
   const exported=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
   assert.equal(exported.characters.length,3);
   assert.equal(exported.characters[0].targetMode,"1810");
   assert.equal(JSON.stringify(exported).includes("access_token"),false);

   // Restore from the same validated file. Confirm overwrite only after selection.
   page.on("dialog",dialog=>dialog.accept());
   await page.locator("#backup-import-file").setInputFiles({
      name:"roster-backup.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(exported))
   });
   await page.getByText("Backup restored: 3 characters.").waitFor();

   // Mobile and tablet responsive layouts should remain functional.
   for(const width of [800,390]){
     await page.setViewportSize({width,height:820});
     await page.waitForTimeout(100);
     assert.equal(await page.locator("#roster > .character-card:not([hidden])").count(),1);
     if(width===390){
       assert.equal(await page.locator("#mobile-planner-nav").isVisible(),true);
       assert.equal(await page.locator("#mobile-character-picker").isVisible(),true);
       await page.locator("#mobile-character-select").selectOption("Maximum");
       assert.equal(await page.locator("#roster > .character-card:not([hidden]) .plan-complete").count(),1);
       await page.locator('#mobile-planner-nav [data-jump="gear"]').click();
       assert.equal(await page.locator("#roster > .character-card:not([hidden]) .gear-comparison").count(),1);
     }else{
       assert.equal(await page.locator("#mobile-planner-nav").isVisible(),false);
     }
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
     if(overflow>12){
       const offenders=await page.evaluate(()=>[...document.querySelectorAll("body *")].map(node=>({
         selector:node.tagName.toLowerCase()+(node.id?"#"+node.id:"")+(typeof node.className==="string"&&node.className? "."+node.className.trim().split(/\\s+/).slice(0,3).join("."):""),
         right:Math.round(node.getBoundingClientRect().right),
         left:Math.round(node.getBoundingClientRect().left),
         scroll:node.scrollWidth,client:node.clientWidth
       })).filter(el=>el.right>innerWidth+8).sort((a,b)=>b.right-a.right).slice(0,14));
       console.error("Horizontal overflow offenders at "+width+"px",JSON.stringify(offenders));
     }
     assert.ok(overflow<=12,"Unexpected horizontal page overflow at "+width+"px: "+overflow+"px");
   }
   const link=await page.evaluate(()=>{
     const data=JSON.parse(localStorage.getItem('gearPlanner'));
     return window.PlannerUtilities.sharedURL(data[0]);
   });
   const visitor=await browser.newContext({viewport:{width:1280,height:800}});
   const preview=await visitor.newPage();
   await preview.goto(link,{waitUntil:"load"});
   assert.equal(await preview.locator('#shared-build-preview').isVisible(),true);
   assert.equal(await preview.locator('#shared-build-preview .shared-build-gear span').count(),6);
   assert.equal(await preview.locator('#roster > .character-card').count(),0,"Shared links must never import a roster automatically");
   await visitor.close();
   const swReady=await page.evaluate(async()=>{
     if(!("serviceWorker" in navigator))return false;
     await navigator.serviceWorker.ready;return true;
   });
   assert.equal(swReady,true,"PWA must register its service worker");
   await page.reload({waitUntil:"load"});
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:15000});
   await page.context().setOffline(true);
   await page.reload({waitUntil:"load"});
   assert.equal(await page.locator("#roster > .character-card").count(),3,"Saved roster and planner must work offline");
   assert.equal(await page.locator("#pwa-offline-status").isVisible(),true);
   assert.equal(await page.locator("#roster-switcher .roster-nav-row").first().locator(".roster-navitem strong").first().textContent(),"Bardalt","Favorites must persist offline");
   await page.context().setOffline(false);
   assert.deepEqual(errors,[],"Browser JavaScript errors");
   console.log("Browser smoke tests passed at 1440, 800 and 390px.");
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
