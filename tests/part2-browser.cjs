/* Playwright Part 2 navigation, locale, official mapping and mobile smoke.
   Run with a local static server on http://127.0.0.1:4173. */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const seed=[
 {name:"Lancer",classId:"Gunlancer",levels:[21,21,21,21,21,21],targetMode:"1810",currentIlvl:1800},
 {name:"Arcanist",classId:"Arcanist",levels:[23,23,23,23,23,23],targetMode:"auto",currentIlvl:1800}
];
async function run(){
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [1440,800,390]){
   const page=await browser.newPage({viewport:{width,height:900},locale:"es-ES"});
   const errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(data=>{localStorage.setItem("gearPlanner",JSON.stringify(data));},seed);
   await page.goto(ORIGIN,{waitUntil:"load"});
   assert.equal(await page.locator("#part2-language").inputValue(),"en","English is the default even when the browser locale is Spanish");
   assert.equal(await page.evaluate(()=>document.documentElement.lang),"en");
   assert.equal(await page.locator("#part2-tab-roster").textContent(),"My Roster");
   assert.equal(await page.locator("#part2-view-tabs [role=tab]").count(),5);
   assert.match(await page.locator("#part2-release-status").textContent(),/2.4.0/);
   await page.locator("#part2-tab-dashboard").click();
   assert.equal(await page.locator("#part2-dashboard-view").isVisible(),true);
   assert.equal(await page.locator(".part2-dashboard-metric").count(),4);
   assert.equal(await page.locator(".part2-dashboard-row").count(),2);
   await page.locator("#part2-tab-roster").click();
   assert.equal(await page.locator("#import-section").isVisible(),true);
   assert.equal(await page.locator("#roster > .character-card").count(),2);
   await page.locator("#part2-tab-planning").click();
   assert.equal(await page.locator("#part2-priority").isVisible(),true);
   assert.equal(await page.locator("#part2-priority-row").count(),0);
   assert.equal(await page.locator(".part2-priority-row").count(),2);
   assert.equal(await page.locator("#roster-section").isVisible(),true);
   await page.locator("#part2-priority-sort").selectOption("gap");
   await page.locator("#part2-tab-conversion").click();
   assert.equal(await page.locator("#roster-section").isVisible(),false);
   assert.equal(await page.locator(".part2-slot").count(),16);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Belt"}).textContent(),/starts honing from scratch/);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Necklace"}).textContent(),/Confirmed source/);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Necklace"}).textContent(),/Helmet/);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Halidom"}).textContent(),/Confirmed source/);
   await page.locator(".part2-original-details > summary").click();
   await page.locator(".part2-source-grid input").first().fill("1775");
   await page.locator(".part2-source-grid input").first().press("Tab");
   assert.match(await page.locator(".part2-slot").filter({hasText:"Weapon"}).first().textContent(),/1785/);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Weapon"}).first().textContent(),/Refine 2/);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("gearPlannerOriginalItemLevelsV1"))[":lancer"][0]),1775);
   await page.locator(".part2-source-grid select").first().selectOption("9");
   await page.locator(".part2-source-grid select").nth(1).selectOption("3");
   assert.match(await page.locator(".part2-slot").filter({hasText:"Weapon"}).first().textContent(),/1840/);
   assert.match(await page.locator(".part2-slot").filter({hasText:"Weapon"}).first().textContent(),/New Elgic Infusion/);
   await page.locator("#part2-language").selectOption("es");
   assert.equal(await page.locator("#part2-tab-conversion").textContent(),"Conversión de equipo");
   await page.reload({waitUntil:"load"});
   assert.equal(await page.locator("#part2-language").inputValue(),"es","Explicit Spanish selection should persist");
   await page.locator("#part2-tab-conversion").click();
   assert.equal(await page.locator("#part2-conversion-view h2").textContent(),"Detalles de conversión de las 16 piezas");
   assert.equal(await page.locator(".part2-slot").count(),16);
   await page.locator("#part2-tab-materials").click();
   assert.equal(await page.locator(".part2-material-card").count(),6);
   await page.locator("#part2-tab-roster").click();
   assert.equal(await page.locator("#roster-section h2").textContent(),"Elige personaje y planifica mejoras");
   await page.locator("#part2-language").selectOption("en");
   assert.equal(await page.locator("#roster-section h2").textContent(),"Choose a character & plan upgrades");
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+12),"Horizontal overflow at "+width);
   assert.deepEqual(errors,[],"Page JS errors at "+width);
   await page.close();
  }
  console.log("Part 2 tabs, bilingual UI, official mapping and 1440/800/390px tests passed.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
