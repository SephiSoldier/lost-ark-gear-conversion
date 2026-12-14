/* Comprehensive localized UI regressions, including screenshot cases and dialog language. */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const seed=[
 {name:"Maxhero",classId:"Gunlancer",levels:[25,25,25,25,25,25],targetMode:"auto",currentIlvl:1815,manualEdits:false},
 {name:"Progresshero",classId:"Bard",levels:[21,21,21,21,21,21],targetMode:"1810",currentIlvl:1790,manualEdits:false}
];
async function run(){
 const browser=await chromium.launch({headless:true});
 try {
  for(const viewport of [{width:1440,height:950},{width:390,height:844}]){
   const page=await browser.newPage({viewport,locale:"es-ES"});
   const errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(data=>{localStorage.setItem("gearPlanner",JSON.stringify(data));localStorage.setItem("gearPlannerLanguageV1","es");},seed);
   await page.goto(ORIGIN,{waitUntil:"load"});
   assert.equal(await page.locator("#part2-language").inputValue(),"es");
   assert.equal(await page.locator("#roster-section h2").textContent(),"Elige personaje y planifica mejoras");
   const versionNotes=await page.locator("#part2-release-status .part2-version-content li").allTextContents();
   assert.equal(versionNotes.length,4,"All four release notes should be visible in the localized release panel");
   assert.equal(versionNotes[2],"Orígenes confirmados de accesorios y precauciones para la conversión Sidereal");
   assert.ok(versionNotes.every(x=>!x.includes("unconfirmed accessory mapping")),"Old English release note must not appear");
   // The three screenshot examples must be translated, including dynamically generated parts.
   await page.locator("#part2-tab-planning").click();
   await page.locator("#roster > .character-card:not([hidden]) .what-if-lab > summary").click();
   const hero=page.locator("#roster > .character-card:not([hidden])");
   await page.waitForFunction(()=>document.querySelector('.what-if-help')?.textContent?.includes("Ajusta cualquiera"));
   assert.match(await hero.locator(".what-if-help").textContent(),/Ajusta cualquiera de las seis piezas/);
   assert.equal((await hero.locator(".what-if-result-metric small").allTextContents())[0],"EQUIPO GUARDADO");
   assert.equal((await hero.locator(".what-if-result-metric small").allTextContents())[1],"CONVERSIÓN SIMULADA");
   assert.match(await hero.locator(".what-if-result-badges").textContent(),/niveles adicionales de honing exitosos/);
   assert.match(await hero.locator(".what-if-guidance").textContent(),/ya ha alcanzado el objetivo/);
   assert.equal((await hero.locator(".milestone-card .overline").textContent()),"PROGRESO DE CONVERSIÓN");
   assert.equal((await hero.locator(".plan-hero-head .overline").textContent()),"PLAN DE HONING RECOMENDADO");
   assert.equal((await hero.locator(".plan-title").textContent()),"Conversión máxima admitida alcanzada");
   assert.match(await hero.locator(".plan-description").textContent(),/objetivo de conversión máximo/);
   assert.equal((await hero.locator(".what-if-summary-tag").textContent()),"Interactivo");
   await page.locator("#planner-utility-panel > summary").click();
   assert.match(await page.locator("#planner-utility-panel .planner-checklist h4").textContent(),/Lista de preparación/);
   // Full translated source and refinement view, still accessible on phone.
   await page.locator("#part2-tab-conversion").click();
   assert.equal(await page.locator("#part2-conversion-view h2").textContent(),"Detalles de conversión de las 16 piezas");
   assert.equal(await page.locator(".part2-slot").count(),16);
   await page.locator(".part2-original-details > summary").click();
   assert.match(await page.locator(".part2-original-body > p").textContent(),/Introduce el nivel de objeto real/);
   await page.locator("#part2-tab-materials").click();
   assert.match(await page.locator("#part2-materials-view h2").textContent(),/inventario disponible/);
   if(viewport.width===1440){
     const left=await page.evaluate(()=>{
       const root=document.querySelector("main");const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
       const texts=[];let n;
       while(n=walker.nextNode()){
         if(n.parentElement?.closest("script,style,pre,code,textarea"))continue;
         const t=n.nodeValue.trim();if(t.length<3||t.length>400)continue;
         if(/\b(the|and|your|after|before|from|this|with|saved|gear|current|recommended|upgrades?|characters?|conversion|honing|level|levels|available|selected|supported|source|no more|original|material|report|share|target|choose|import|estimate|progress|roster|planning)\b/i.test(t))texts.push(t);
       }
       return [...new Set(texts)].slice(0,160);
     });
     console.log("Spanish remaining English text audit: "+JSON.stringify(left));
     const untranslated=left.filter(x=>/^(Target Max reached|Equipo original: (Weapon|Helmet|Shoulders|Chestpiece|Pants|Gloves)\b|Lost Ark Bible OAuth uses the|Unofficial, free fan-made tool by|New gear)/.test(x));
     assert.deepEqual(untranslated,[],"Known untranslated areas must no longer appear in Spanish");
   }
   // The explicit language choice is reversible and survives reload.
   await page.locator("#part2-language").selectOption("en");
   assert.equal(await page.locator("#part2-tab-planning").textContent(),"Upgrade Planner");
   await page.locator("#part2-tab-planning").click();
   const enHero=page.locator("#roster > .character-card:not([hidden])");
   assert.equal((await enHero.locator(".plan-title").textContent()),"Maximum supported conversion reached");
   await page.locator("#part2-language").selectOption("es");
   await page.reload({waitUntil:"load"});
   assert.equal(await page.locator("#part2-language").inputValue(),"es");
   assert.equal(await page.locator("#part2-tab-planning").textContent(),"Planificador de mejoras");
   assert.deepEqual(errors,[],"No JavaScript errors for "+viewport.width+"px");
   await page.close();
  }
  // Direct translation contract for variable messages and source labels.
  const page=await browser.newPage({locale:"es-ES"});
  await page.goto(ORIGIN,{waitUntil:"load"});
  const values=await page.evaluate(()=>{
   const x=window.GearPlannerSpanish;
   return [
    x.translate("0 extra successful honing levels"),
    x.translate("Your saved character is already at the highest supported conversion target."),
    x.translate("From Weapon +25"),
    x.translate("To reach 1810: 4 successful honing levels → estimated 1810.00 ilvl"),
    x.translate("Backup downloaded: 2 characters. Keep this file somewhere safe."),
    x.translate("Local progress history (3)"),
    x.translate("Interactive")
   ];
  });
  assert.match(values[0],/niveles adicionales/);
  assert.match(values[1],/objetivo de conversión/);
  assert.match(values[2],/Desde Arma/);
  assert.match(values[3],/Para alcanzar/);
  assert.match(values[4],/Copia descargada/);
  assert.match(values[5],/Historial local/);
  assert.equal(values[6],"Interactivo");
  await page.close();
  console.log("Complete Spanish UI checks passed at 1440px and 390px, including screenshot content and language round trips.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
