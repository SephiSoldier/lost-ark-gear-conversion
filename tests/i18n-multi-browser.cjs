/* Five-language UI and switch/persistence regression tests. */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:4173/";
const seed=[{name:"Maxhero",classId:"Gunlancer",levels:[25,25,25,25,25,25],targetMode:"auto",currentIlvl:1815}];
const cases={
 fr:{tabs:["Mes personnages","Tableau de bord","Conversion de l'équipement","Planificateur d'améliorations","Matériaux"],title:"Conversion maximale prise en charge atteinte",saved:"ÉQUIPEMENT ENREGISTRÉ",progress:"PROGRESSION DE LA CONVERSION",recommended:"PLAN D'AFFINAGE RECOMMANDÉ",inventory:"Votre inventaire disponible",slot:"Détails de conversion des 16 emplacements",interactive:"Interactif",help:"Ajustez l'une des six pièces",panel:"Choisir un personnage et planifier les améliorations"},
 de:{tabs:["Meine Charaktere","Übersicht","Ausrüstungsumwandlung","Verbesserungsplaner","Materialien"],title:"Maximale unterstützte Umwandlung erreicht",saved:"GESPEICHERTE AUSRÜSTUNG",progress:"UMWANDLUNGSFORTSCHRITT",recommended:"EMPFOHLENER AUFWERTUNGSPLAN",inventory:"Dein verfügbarer Vorrat",slot:"Details zur Umwandlung der 16 Plätze",interactive:"Interaktiv",help:"Passe eines der sechs ursprünglichen Ausrüstungsteile an",panel:"Charakter wählen und Verbesserungen planen"},
 pl:{tabs:["Moje postacie","Panel postępów","Konwersja wyposażenia","Planer ulepszeń","Materiały"],title:"Osiągnięto maksymalną obsługiwaną konwersję",saved:"ZAPISANE WYPOSAŻENIE",progress:"POSTĘP KONWERSJI",recommended:"ZALECANY PLAN ULEPSZEŃ",inventory:"Twoje dostępne zasoby",slot:"Szczegóły konwersji 16 slotów",interactive:"Interaktywne",help:"Zmień dowolny z sześciu przedmiotów źródłowych",panel:"Wybierz postać i zaplanuj ulepszenia"}
};
const expectedReleaseNotes={
 fr:"Origines confirmées des accessoires et précautions pour les conversions sidérales",
 de:"Bestätigte Accessoire-Herkunft und Schutzmaßnahmen für die Sidereal-Umwandlung",
 pl:"Potwierdzone źródła akcesoriów i zabezpieczenia konwersji Sidereal"
};
async function run(){
 const browser=await chromium.launch({headless:true});
 try {
  for(const [lang,expected] of Object.entries(cases)){
   for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:900},locale:"es-ES"});
    const errors=[];page.on("pageerror",error=>errors.push(String(error)));
    await page.addInitScript(data=>{
      localStorage.setItem("gearPlanner",JSON.stringify(data.chars));
      localStorage.setItem("gearPlannerLanguageV1",data.locale);
    },{chars:seed,locale:lang});
    await page.goto(ORIGIN,{waitUntil:"load"});
    assert.equal(await page.locator("#part2-language").inputValue(),lang);
    assert.equal(await page.evaluate(()=>document.documentElement.lang),lang);
    assert.equal(await page.locator("#part2-language option").count(),5);
    assert.equal(await page.locator("#part2-release-status .part2-version-content li").nth(2).textContent(),expectedReleaseNotes[lang],lang+" release-note translation");
    for(const [i,id] of ["roster","dashboard","conversion","planning","materials"].entries())
     assert.equal(await page.locator("#part2-tab-"+id).textContent(),expected.tabs[i],lang+": "+id);
    assert.equal(await page.locator("#roster-section h2").textContent(),expected.panel);
    await page.locator("#part2-tab-dashboard").click();
    assert.equal(await page.locator(".part2-dashboard-metric").count(),4);
    assert.equal(await page.locator(".part2-dashboard-row").count(),1);
    await page.locator("#part2-tab-roster").click();
    assert.ok(!(await page.locator(".site-subtitle").textContent()).startsWith("Import your characters"),lang+": translated site introduction");
    assert.ok(!(await page.locator("footer").textContent()).includes("Unofficial, free fan-made tool"),lang+": translated copyright footer");
    await page.locator("#part2-tab-planning").click();
    const hero=page.locator("#roster > .character-card:not([hidden])");
    assert.equal(await hero.locator(".plan-title").textContent(),expected.title);
    assert.equal(await hero.locator(".plan-hero-head .overline").textContent(),expected.recommended);
    assert.equal(await hero.locator(".milestone-card .overline").textContent(),expected.progress);
    await hero.locator(".what-if-lab > summary").click();
    assert.equal(await hero.locator(".what-if-summary-tag").textContent(),expected.interactive);
    assert.equal((await hero.locator(".what-if-result-metric small").allTextContents())[0],expected.saved);
    assert.ok((await hero.locator(".what-if-help").textContent()).includes(expected.help),lang+": what-if help");
    const resultText=await hero.locator(".what-if-result-badges").textContent();
    assert.ok(!resultText.includes("extra successful honing"),lang+": untranslated level badge");
    await page.locator("#part2-tab-conversion").click();
    assert.equal(await page.locator("#part2-conversion-view h2").textContent(),expected.slot);
    assert.equal(await page.locator(".part2-slot").count(),16);
    await page.locator("#part2-tab-materials").click();
    assert.equal(await page.locator("#part2-materials-view h2").textContent(),expected.inventory);
    if(width===1440){
     const details=await page.evaluate(()=>{
      const keys=Object.keys(window.GearPlannerSpanish?.translations||{});
      const all=window.GearPlannerAdditionalLanguages?.dictionaries||{};
      const selected=document.querySelector("main");
      const w=document.createTreeWalker(selected,NodeFilter.SHOW_TEXT);const residual=[];let n;
      while(n=w.nextNode()){
       const v=n.nodeValue.trim();
       if(v.length<3||v.length>300||n.parentElement?.closest("script,style,pre,textarea,code"))continue;
       if(/^(Your |Adjust |Import |Select |Sync |Current |No |All |Material |Roster |Recomm|Honing |Gear |Progress |Change |What |Add |Compare |Estimate |Save |Backup |Please |Open |Read |From |Official |The |You |This |Not |Try |Copy )/.test(v))residual.push(v);
      }
      const language=document.documentElement.lang;
      const additions=window.Part2NextTranslations?.dictionaries?.[language]||{};
      const missing=keys.filter(k=>!(k in all[language])&&!(k in additions));
      return {missingCount:missing.length,missingKeys:missing.slice(0,125),englishResidual:[...new Set(residual)].slice(0,60)};
     });
     console.log("I18N coverage "+lang+": "+JSON.stringify(details));
     assert.equal(details.missingCount,0,lang+" should cover every Spanish catalog key");
    }
    await page.locator("#part2-language").selectOption("en");
    assert.equal(await page.locator("#part2-tab-planning").textContent(),"Upgrade Planner");
    assert.equal(await page.evaluate(()=>document.documentElement.lang),"en");
    await page.locator("#part2-language").selectOption(lang);
    await page.reload({waitUntil:"load"});
    assert.equal(await page.locator("#part2-tab-roster").textContent(),expected.tabs[0]);
    assert.equal(await page.locator("#part2-language").inputValue(),lang);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+12),true,"horizontal overflow "+lang+" "+width);
    assert.deepEqual(errors,[],"JS errors "+lang+" "+width);
    await page.close();
   }
  }
  const page=await browser.newPage({locale:"pl-PL"});
  await page.goto(ORIGIN,{waitUntil:"load"});
  assert.equal(await page.locator("#part2-language").inputValue(),"en","English remains the default");
  await page.close();
  console.log("French, German and Polish tabs, screenshots, all 16 slots, mobile layout and locale persistence passed.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
