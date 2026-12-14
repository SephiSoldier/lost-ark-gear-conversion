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
 sourceUrl:SOURCE_URL,releaseDate:null,status:"announced",uncertain:["sidereal_without_evolution_history","planner_projection"]
});
function convert(ilvl){
 if(typeof ilvl!=="number"||!Number.isFinite(ilvl)||ilvl<=50||ilvl>1800)return null;
 const row=bands.find(r=>ilvl<=r[0]);
 return row?Object.freeze({tier:row[1],grade:row[2],refine:row[3],ilvl:row[4],originalLimit:row[0],source:"official-2026-12-04"}):null;
}
const slotMap=Object.freeze({
 weapon:0,vambraces:0,belt:0,halidom:0,sigil:0,bracelet:0,
 helm:1,pauldrons:2,chestpiece:3,pants:4,gloves:5,
 necklace:1,earring1:2,earring2:3,ring1:4,ring2:5
});
/* Official Sidereal Evolution and Elgic Infusion replacement table (Dec 4, 2026).
 * evolution, oldElgic, oldIlvl, newElgic, newIlvl, newHoning, newRefine */
const SIDEREAL=[
 [0,0,1100,1,1100,0,0],[1,0,1200,1,1100,0,0],[2,0,1300,1,1100,0,0],
 [3,0,1400,1,1100,0,0],[4,0,1500,1,1100,0,0],[5,0,1600,1,1100,0,0],
 [6,0,1625,2,1625,0,0],[7,0,1635,2,1625,0,0],[6,1,1650,2,1625,9,0],
 [7,1,1665,2,1625,9,0],[6,2,1675,2,1625,9,0],[8,0,1645,2,1625,11,0],
 [7,2,1695,3,1735,12,0],[7,3,1785,3,1735,14,0],[8,1,1680,3,1735,14,0],
 [8,2,1715,3,1735,18,0],[8,3,1775,3,1735,20,0],[9,2,1745,3,1735,22,0],
 [9,3,1800,4,1840,25,0],[10,3,1830,4,1865,25,5]
];
function siderealReplacement(evolution,elgic){
 const row=SIDEREAL.find(r=>r[0]===evolution&&r[1]===elgic);
 return row?Object.freeze({evolution:row[0],oldElgic:row[1],oldIlvl:row[2],newElgic:row[3],
 newIlvl:row[4],newHoning:row[5],newRefine:row[6],source:"official-2026-12-04"}):null;
}
function selectedWeapon(regularIlvl,siderealIlvl,evolution,elgic){
 const r=Number.isFinite(regularIlvl)&&regularIlvl>50?regularIlvl:null;
 const replacement=siderealReplacement(evolution,elgic);
 const s=Number.isFinite(siderealIlvl)&&siderealIlvl>50?siderealIlvl:replacement?.oldIlvl??null;
 if(s!==null&&(r===null||s>r))return Object.freeze({type:"sidereal",ilvl:s,extraSlotHoningBasis:s>=1800?25:null,
  exactConversion:replacement||null});
 return Object.freeze({type:"regular",ilvl:r,extraSlotHoningBasis:null,exactConversion:r!==null?convert(r):null});
}
function detail(slotId,itemLvls,siderealIlvl,evolution,elgic){
 if(!Object.prototype.hasOwnProperty.call(slotMap,slotId))return null;
 const i=slotMap[slotId];
 const sourceLevel=Array.isArray(itemLvls)?itemLvls[i]:null;
 if(i!==0)return Object.freeze({sourceIndex:i,sourceKnown:true,itemLevel:sourceLevel??null,mapping:convert(sourceLevel),sourceType:"normal"});
 const weapon=selectedWeapon(sourceLevel,siderealIlvl,evolution,elgic);
 const mapping=weapon.type==="sidereal"?
  (slotId==="weapon"?weapon.exactConversion:null):weapon.exactConversion;
 return Object.freeze({sourceIndex:0,sourceKnown:true,itemLevel:weapon.ilvl,mapping,sourceType:weapon.type,
  extraSlotHoningBasis:slotId==="weapon"?null:weapon.extraSlotHoningBasis});
}
window.Part2Official=Object.freeze({metadata,convert,selectedWeapon,detail,siderealReplacement,slotMap,bands:Object.freeze(bands.map(x=>Object.freeze([...x])))});
})();