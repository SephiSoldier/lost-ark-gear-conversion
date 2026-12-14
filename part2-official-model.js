/* Officially announced Part 2 conversion mapping. Updated 2026-12-14.
 * Source: https://www.playlostark.com/en-us/news/articles/part-2-changes-gear-growth-systems
 * The official release date and incomplete Sidereal/accessory rules are not assumed. */
(function(){
"use strict";
const SOURCE_URL="https://www.playlostark.com/en-us/news/articles/part-2-changes-gear-growth-systems";
const bands=[
 [100,1,"Uncommon",0,100],[150,1,"Rare",0,150],[200,1,"Epic",0,200],[250,1,"Legendary",0,250],
 [600,2,"Common",0,600],[700,2,"Uncommon",0,700],[800,2,"Rare",0,800],
 [900,2,"Epic",0,900],[1000,2,"Legendary",0,1000],
 [1200,3,"Common",0,1200],[1300,3,"Uncommon",0,1300],[1400,3,"Rare",0,1400],
 [1500,3,"Epic",0,1500],[1600,3,"Legendary",0,1600],
 [1675,4,"Uncommon",0,1675],[1680,4,"Uncommon",1,1680],[1685,4,"Uncommon",2,1685],
 [1690,4,"Uncommon",3,1690],[1695,4,"Uncommon",4,1695],
 [1700,4,"Rare",0,1700],[1705,4,"Rare",1,1705],[1710,4,"Rare",2,1710],
 [1715,4,"Rare",3,1715],[1720,4,"Rare",4,1720],
 [1725,4,"Epic",0,1725],[1730,4,"Epic",1,1730],[1735,4,"Epic",2,1735],
 [1740,4,"Epic",3,1740],[1745,4,"Epic",4,1745],
 [1750,4,"Legendary",0,1750],[1755,4,"Legendary",1,1755],[1760,4,"Legendary",2,1760],
 [1765,4,"Legendary",3,1765],[1770,4,"Legendary",4,1770],
 [1775,4,"Relic",2,1785],[1780,4,"Relic",3,1790],[1785,4,"Relic",4,1795],
 [1790,4,"Ancient",0,1800],[1795,4,"Ancient",2,1810],[1800,4,"Ancient",3,1815]
];
const metadata=Object.freeze({
 version:"2.4.0",rulesPublication:"2026-12-04",lastVerified:"2026-12-14",
 sourceUrl:SOURCE_URL,releaseDate:null,status:"announced",uncertain:["sidereal_exact","five_accessory_origins","planner_projection"]
});
function convert(ilvl){
 if(typeof ilvl!=="number"||!Number.isFinite(ilvl)||ilvl<=50||ilvl>1800)return null;
 const row=bands.find(r=>ilvl<=r[0]);
 return row?Object.freeze({tier:row[1],grade:row[2],refine:row[3],ilvl:row[4],originalLimit:row[0],source:"official-2026-12-04"}):null;
}
const slotMap=Object.freeze({
 weapon:0,vambraces:0,belt:0,halidom:0,sigil:0,bracelet:0,
 helm:1,pauldrons:2,chestpiece:3,pants:4,gloves:5,
 necklace:null,earring1:null,earring2:null,ring1:null,ring2:null
});
function selectedWeapon(regularIlvl,siderealIlvl){
 const r=Number.isFinite(regularIlvl)&&regularIlvl>50?regularIlvl:null;
 const s=Number.isFinite(siderealIlvl)&&siderealIlvl>50?siderealIlvl:null;
 if(s!==null&&(r===null||s>r))return Object.freeze({type:"sidereal",ilvl:s,extraSlotHoningBasis:s>=1800?25:null,exactConversion:null});
 return Object.freeze({type:"regular",ilvl:r,extraSlotHoningBasis:null,exactConversion:r!==null?convert(r):null});
}
function detail(slotId,itemLvls,siderealIlvl){
 if(!Object.prototype.hasOwnProperty.call(slotMap,slotId))return null;
 const i=slotMap[slotId];
 if(i===null)return Object.freeze({sourceIndex:null,sourceKnown:false,itemLevel:null,mapping:null,sourceType:"unconfirmed"});
 const sourceLevel=Array.isArray(itemLvls)?itemLvls[i]:null;
 if(i!==0)return Object.freeze({sourceIndex:i,sourceKnown:true,itemLevel:sourceLevel??null,mapping:convert(sourceLevel),sourceType:"normal"});
 const weapon=selectedWeapon(sourceLevel,siderealIlvl);
 return Object.freeze({sourceIndex:0,sourceKnown:true,itemLevel:weapon.ilvl,mapping:weapon.type==="sidereal"?null:weapon.exactConversion,
  sourceType:weapon.type,extraSlotHoningBasis:slotId==="weapon"?null:weapon.extraSlotHoningBasis});
}
window.Part2Official=Object.freeze({metadata,convert,selectedWeapon,detail,slotMap,bands:Object.freeze(bands.map(x=>Object.freeze([...x])))});
})();