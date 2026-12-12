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
   await page.addInitScript(data=>localStorage.setItem("gearPlanner",JSON.stringify(data)),characters);
   const response=await page.goto(ORIGIN+"?utm_source=chatgpt.com&utm_campaign=shared&keep=ok#planner",{waitUntil:"load"});
   assert.equal(response.status(),200);
   assert.equal(new URL(page.url()).searchParams.has("utm_source"),false,"Remove chat-provided tracking source from browser address bar");
   assert.equal(new URL(page.url()).searchParams.has("utm_campaign"),false,"Remove all UTM tracking parameters");
   assert.equal(new URL(page.url()).searchParams.get("keep"),"ok","Preserve non-tracking parameters");
   assert.equal(new URL(page.url()).hash,"#planner","Preserve navigation fragment");
   await page.locator("#roster > .character-card").first().waitFor();
   assert.equal(await page.locator("#roster > .character-card").count(),3,"All characters should render");
   assert.equal(await page.locator("#planner-overview .milestone-summary").count(),3,"Three milestone cards expected");
   assert.equal(await page.locator("#roster .gear-slot").count(),18,"Each character should show six equipment slots");
   assert.equal(await page.locator("#roster .gear-tooltip").count(),18,"Each slot should have a help tooltip");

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
   assert.deepEqual(errors,[],"Browser JavaScript errors");
   console.log("Browser smoke tests passed at 1440, 800 and 390px.");
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
