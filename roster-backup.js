/* Local backup transport; does not include credentials, OAuth tokens or server data. */
(function(){
"use strict";
const ID="lost-ark-gear-conversion-planner",VERSION=1,MAX_CHARACTERS=100,MAX_FILE_SIZE=2*1024*1024;
const validLevels=values=>Array.isArray(values)&&values.length===6&&values.every(n=>Number.isInteger(n)&&n>=15&&n<=25);
const safeText=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
const optionalNumber=(value,min,max)=>{
 if(value===null||value===undefined||value==="")return null;
 const n=Number(value);return Number.isFinite(n)&&n>=min&&n<=max?n:null;
};
function sanitizeCharacter(c){
 if(!c||typeof c!=="object"||Array.isArray(c))throw Error("Invalid character record.");
 const name=safeText(c.name,80);
 if(!name||!validLevels(c.levels))throw Error("Each character needs a name and six valid honing levels (+15 to +25).");
 const mode=c.targetMode===undefined||c.targetMode==="auto"?"auto":optionalNumber(c.targetMode,1750,1815);
 const clean={
   name,levels:[...c.levels],targetMode:mode===null?"auto":String(mode),
   classId:safeText(c.classId,80)||null,
   region:safeText(c.region,20)||null,
   manualEdits:c.manualEdits===true,
   favorite:c.favorite===true,
   editorOpen:false
 };
 const current=optionalNumber(c.currentIlvl,1,3000);if(current!==null)clean.currentIlvl=current;
 const updated=optionalNumber(c.loadoutUpdated,0,9e15);if(updated!==null)clean.loadoutUpdated=updated;
 const source=safeText(c.loadoutSource,120);if(source)clean.loadoutSource=source;
 if(Array.isArray(c.advancedLevels)&&c.advancedLevels.length===6)
    clean.advancedLevels=c.advancedLevels.map(n=>optionalNumber(n,0,100));
 return clean;
}
function validateCharacters(chars){
 if(!Array.isArray(chars)||chars.length>MAX_CHARACTERS)throw Error("Backup must contain 0–"+MAX_CHARACTERS+" characters.");
 const unique=new Set();
 const cleaned=chars.map(c=>{
   const char=sanitizeCharacter(c),key=char.name.toLowerCase();
   if(unique.has(key))throw Error("Backup has duplicate character names: "+char.name);
   unique.add(key);return char;
 });
 return cleaned;
}
function sanitizeCosts(raw){
 if(raw==null)return null;
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid cost settings.");
 const names=["weaponGold","armorGold","weaponStones","armorStones","leaps","fusion","shards","weaponStonePrice","armorStonePrice","leapPrice","fusionPrice","shardPrice"];
 const costs={};
 for(const k of names)if(Object.prototype.hasOwnProperty.call(raw,k)){
   const n=optionalNumber(raw[k],0,1e9);
   if(n===null&&raw[k]!==""&&raw[k]!==null)throw Error("Invalid cost setting "+k+".");
   costs[k]=n===null?0:n;
 }
 return costs;
}
function makeBackup(characters,costSettings=null){
 const payload={app:ID,version:VERSION,exportedAt:new Date().toISOString(),characters:validateCharacters(characters)};
 const costs=sanitizeCosts(costSettings);if(costs)payload.costSettings=costs;
 return payload;
}
function parseBackup(text){
 if(typeof text!=="string"||text.length>MAX_FILE_SIZE)throw Error("Backup is too large (2 MB maximum).");
 let data;try{data=JSON.parse(text)}catch{throw Error("The selected file is not valid JSON.")}
 if(!data||data.app!==ID||data.version!==VERSION)throw Error("This is not a supported Lost Ark Planner backup (version 1).");
 if(!Object.prototype.hasOwnProperty.call(data,"characters"))throw Error("Missing character roster.");
 return {characters:validateCharacters(data.characters),costSettings:sanitizeCosts(data.costSettings)};
}
window.GearPlannerBackup={makeBackup,parseBackup,validateCharacters,MAX_FILE_SIZE};
})();