/* Safe one-step undo for Bible roster synchronization. Never stores OAuth credentials.
 * Only restores characters that still match the last synced state. */
(function(){
"use strict";
const KEY="gearPlannerSyncUndoV1",MAX_AGE=7*86400000;
const NAMES=["Weapon","Helmet","Shoulders","Chestpiece","Pants","Gloves"];
const key=c=>String(c?.name||"").trim().toLowerCase();
const copy=v=>JSON.parse(JSON.stringify(v));
const oldValue=v=>v===undefined?null:v;
function signature(c){
 if(!c)return "";
 return JSON.stringify({
  name:c.name,region:oldValue(c.region),
  levels:c.levels,advancedLevels:oldValue(c.advancedLevels),
  currentIlvl:oldValue(c.currentIlvl),targetMode:oldValue(c.targetMode),
  // Timestamps and source labels can refresh in the background without any gear edits.
  classId:oldValue(c.classId),manualEdits:c.manualEdits===true
 });
}
function changes(before,after){
 if(!before&&after)return ["New character added"];
 if(!before||!after)return [];
 const items=[];
 if(Array.isArray(before.levels)&&Array.isArray(after.levels)){
  for(let i=0;i<6;i++)if(before.levels[i]!==after.levels[i])
    items.push(NAMES[i]+" +"+before.levels[i]+" → +"+after.levels[i]);
 }
 if(oldValue(before.targetMode)!==oldValue(after.targetMode))
  items.push("Target changed to "+(after.targetMode||"auto"));
 const old=Number(before.currentIlvl),fresh=Number(after.currentIlvl);
 if(Number.isFinite(old)&&old>0&&Number.isFinite(fresh)&&fresh>0&&Math.abs(old-fresh)>.009)
  items.push("Current ilvl "+old.toFixed(2)+" → "+fresh.toFixed(2));
 return items;
}
function makeBatch(before,after){
 if(!Array.isArray(before)||!Array.isArray(after))throw Error("Invalid roster snapshot.");
 const previous=new Map(before.map(c=>[key(c),c]));
 const rows=[];
 for(const current of after){
  if(!current||!key(current))continue;
  const prior=previous.get(key(current))||null;
  const detail=changes(prior,current);
  if(!detail.length)continue;
  rows.push({id:key(current),name:current.name,before:prior?copy(prior):null,after:copy(current),changes:detail});
 }
 return rows.slice(0,100);
}
function getBatch(){
 let batch=null;
 try{batch=JSON.parse(sessionStorage.getItem(KEY)||"null")}catch{}
 if(!batch||batch.v!==1||!Array.isArray(batch.rows)||!batch.rows.length||
    !Number.isFinite(batch.timestamp)||Date.now()-batch.timestamp>MAX_AGE)return null;
 return batch;
}
function clear(){try{sessionStorage.removeItem(KEY)}catch{}}
function saveBatch(before,after){
 const rows=makeBatch(before,after);
 if(!rows.length)return null;
 const batch={v:1,timestamp:Date.now(),rows};
 try{sessionStorage.setItem(KEY,JSON.stringify(batch))}catch{return null}
 return batch;
}
function undo(roster){
 if(!Array.isArray(roster))throw Error("Invalid current roster.");
 const batch=getBatch();if(!batch)return {roster,restored:0,removed:0,skipped:0,noUndo:true};
 const next=[...roster];
 let restored=0,removed=0,skipped=0;
 for(const row of batch.rows){
  const index=next.findIndex(c=>key(c)===row.id);
  if(index<0||signature(next[index])!==signature(row.after)){
   skipped++;continue;
  }
  if(!row.before){next.splice(index,1);removed++;continue}
  const current=next[index];
  next[index]={...copy(row.before),favorite:current.favorite===true,editorOpen:current.editorOpen===true};
  restored++;
 }
 clear();
 return {roster:next,restored,removed,skipped,noUndo:false};
}
window.RosterSyncUndo={makeBatch,saveBatch,getBatch,clear,undo,changes,signature};
})();