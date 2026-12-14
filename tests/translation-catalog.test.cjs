/* Static audit: all authored interface strings and release notes must be translated. */
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const load=(file,name)=>{
 const ctx={window:{}};
 vm.runInNewContext(read(file),ctx,{filename:file});
 return ctx.window[name];
};
const core=load("i18n-es.js","GearPlannerSpanish").translations;
const extra=load("part2-next-i18n.js","Part2NextTranslations").dictionaries;
const multi=load("i18n-multi.js","GearPlannerAdditionalLanguages").dictionaries;
const experience=read("part2-experience.js");
const start=experience.indexOf("const STRINGS=")+"const STRINGS=".length;
const end=experience.indexOf("\n};\nObject.assign(STRINGS",start);
assert.ok(start>20&&end>start,"Expected in-app Spanish catalog");
const base=vm.runInNewContext("("+experience.slice(start,end+2)+")");
const notes=read("part2-advanced.js");
const noteList=notes.match(/const list=e\("ul"\);for\(const line of \[([^\]]+)\]\)/);
assert.ok(noteList,"Version-note list must exist");
const versionLines=JSON.parse("["+noteList[1]+"]");
const scriptNames=["part2-experience.js","part2-advanced.js","gear-visuals.js"];
const authored=new Set(versionLines);
for(const filename of scriptNames){
 const content=read(filename);
 for(const match of content.matchAll(/\bT\(\s*"([^"]+)"\s*\)/g))authored.add(match[1]);
}
const known=(key,lang)=>Object.prototype.hasOwnProperty.call(extra[lang],key)
 ||(lang==="es"
   ?Object.prototype.hasOwnProperty.call(base,key)||Object.prototype.hasOwnProperty.call(core,key)
   :Object.prototype.hasOwnProperty.call(multi[lang],key));
test("All localized static interface strings and version notes are covered",()=>{
 for(const lang of ["es","fr","de","pl"]){
  const missing=[...authored].filter(key=>!known(key,lang));
  assert.deepEqual(missing,[],lang+" missing UI translations");
 }
});
test("All Spanish catalog labels have a French, German and Polish equivalent",()=>{
 for(const lang of ["fr","de","pl"]){
  const missing=Object.keys(core).filter(key=>!known(key,lang));
  assert.deepEqual(missing,[],lang+" missing Spanish-catalog equivalents");
 }
});
test("Release notes use the current confirmed accessory wording in all languages",()=>{
 const key="Confirmed accessory sources and Sidereal conversion safeguards";
 assert.ok(versionLines.includes(key));
 assert.ok(!notes.includes("Sidereal and unconfirmed accessory mapping safeguards"),"Outdated English release note must not return");
 assert.equal(extra.es[key],"Orígenes confirmados de accesorios y precauciones para la conversión Sidereal");
 for(const lang of ["es","fr","de","pl"]){
  for(const entry of versionLines){
   assert.ok(known(entry,lang),lang+" untranslated release entry "+entry);
  }
  assert.notEqual(extra[lang][key],key,lang+" left English phrase visible");
 }
});
test("Default locale is still English and switching supports five options",()=>{
 assert.match(experience,/getItem\("gearPlannerLanguageV1"\)\|\|"en"/);
 for(const lang of ["en","es","fr","de","pl"])assert.ok(experience.includes('"'+lang+'"'));
});
