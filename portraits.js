/* Character portraits. Images stay in this browser (IndexedDB), never in OAuth data or GitHub. */
(()=>{
"use strict";
const DB_NAME="lostArkGearPlannerPortraitsV1",STORE="portraits";
const cache=new Map();
let readStarted=false;
const key=name=>String(name||"").trim().toLocaleLowerCase();
const byId=id=>document.getElementById(id);
function openDb(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window))return reject(Error("Browser image storage is unavailable"));
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE)};
  request.onerror=()=>reject(request.error||Error("Cannot open photo storage"));
  request.onsuccess=()=>resolve(request.result);
 });
}
async function retrieveAll(){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction(STORE,"readonly"),store=transaction.objectStore(STORE);
  const keys=store.getAllKeys(),blobs=store.getAll();
  transaction.oncomplete=()=>{
   const pairs=[];
   for(let i=0;i<keys.result.length;i++){
    const blob=blobs.result[i];
    if(blob instanceof Blob && blob.type.startsWith("image/"))pairs.push([String(keys.result[i]),blob]);
   }
   db.close();resolve(pairs);
  };
  transaction.onerror=()=>{db.close();reject(transaction.error||Error("Photo read failed"))};
 });
}
async function saveBlob(name,blob){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,"readwrite");
  tx.objectStore(STORE).put(blob,key(name));
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onerror=()=>{db.close();reject(tx.error||Error("Photo save failed"))};
 });
}
async function erase(name){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(key(name));
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onerror=()=>{db.close();reject(tx.error||Error("Photo removal failed"))};
 });
}
async function move(from,to){
 const fromKey=key(from),toKey=key(to);if(!fromKey||fromKey===toKey)return;
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE);
  const r=store.get(fromKey);
  r.onsuccess=()=>{if(r.result){store.put(r.result,toKey);store.delete(fromKey)}};
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onerror=()=>{db.close();reject(tx.error||Error("Photo rename failed"))};
 });
}
function replace(name,blob){
 const k=key(name),old=cache.get(k);
 if(old)URL.revokeObjectURL(old);
 if(blob){cache.set(k,URL.createObjectURL(blob))}
 else cache.delete(k);
}
function startLoad(){
 if(readStarted)return;
 readStarted=true;
 retrieveAll().then(list=>{for(const [k,blob] of list)replace(k,blob);decorate()}).catch(()=>{});
}
function image(name,klass){
 const url=cache.get(key(name));if(!url)return null;
 const img=document.createElement("img");
 img.src=url;img.alt="Portrait of "+String(name);img.className=klass;
 img.decoding="async";img.loading="lazy";
 return img;
}
function setThumbnail(container,name){
 if(!container)return;
 const url=cache.get(key(name));
 const previous=container.querySelector("img.portrait-thumb");
 if(!url){if(previous)previous.remove();return}
 if(previous&&previous.src===url)return;
 const img=image(name,"portrait-thumb");container.replaceChildren(img);
}
function makePortraitCard(card,name){
 const head=card.querySelector(".char-head");if(!head)return;
 let wrap=head.querySelector(".portrait-card");
 if(!wrap){
  wrap=document.createElement("div");wrap.className="portrait-card";
  const picture=document.createElement("div");picture.className="portrait-display";
  const controls=document.createElement("div");controls.className="portrait-controls";
  const upload=document.createElement("button");upload.type="button";upload.className="portrait-upload";upload.textContent="Add portrait";
  const remove=document.createElement("button");remove.type="button";remove.className="portrait-remove";remove.textContent="Remove photo";remove.hidden=true;
  const input=document.createElement("input");input.type="file";input.accept="image/png,image/jpeg,image/webp";input.hidden=true;
  input.setAttribute("aria-label","Upload portrait for "+name);
  const status=document.createElement("span");status.className="portrait-status";status.setAttribute("role","status");
  upload.onclick=()=>input.click();
  input.onchange=async()=>{
   const file=input.files&&input.files[0];input.value="";if(!file)return;
   if(!["image/jpeg","image/png","image/webp"].includes(file.type)){status.textContent="Use PNG, JPG or WebP.";return}
   if(file.size>8*1024*1024){status.textContent="Max image size: 8 MB.";return}
   upload.disabled=true;status.textContent="Saving photo...";
   try{
    const blob=await downsize(file);await saveBlob(name,blob);replace(name,blob);
    status.textContent="Saved in this browser.";decorate();
   }catch(e){status.textContent="Could not save photo: "+(e.message||"storage unavailable")}
   finally{upload.disabled=false}
  };
  remove.onclick=async()=>{
   try{await erase(name);replace(name,null);status.textContent="Photo removed.";decorate()}
   catch(e){status.textContent="Could not remove photo."}
  };
  picture.append(document.createElement("span"));picture.firstChild.className="portrait-placeholder";picture.firstChild.textContent="✦";
  controls.append(upload,remove,input,status);wrap.append(picture,controls);
  head.append(wrap);
 }
 const picture=wrap.querySelector(".portrait-display"),upload=wrap.querySelector(".portrait-upload"),remove=wrap.querySelector(".portrait-remove");
 const url=cache.get(key(name));
 let existing=picture.querySelector("img");
 if(url){
  if(!existing||existing.src!==url){existing=image(name,"portrait-main");picture.replaceChildren(existing)}
  picture.classList.add("has-portrait");upload.textContent="Change photo";remove.hidden=false;
 }else{
  picture.replaceChildren();
  const symbol=document.createElement("span");symbol.className="portrait-placeholder";symbol.textContent="✦";
  picture.append(symbol);
  picture.classList.remove("has-portrait");upload.textContent="Add portrait";remove.hidden=true;
 }
}
function decorate(){
 startLoad();
 document.querySelectorAll(".roster-navitem[data-character]").forEach(button=>{
  setThumbnail(button.querySelector(".nav-avatar"),button.dataset.character);
 });
 document.querySelectorAll("#roster > .character-card[data-character]").forEach(card=>{
  makePortraitCard(card,card.dataset.character);
 });
 document.querySelectorAll("#preview [data-character-avatar]").forEach(container=>{
  const n=container.dataset.characterAvatar;
  setThumbnail(container,n);
 });
}
async function downsize(file){
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Image could not be opened"));img.src=url});
  const naturalW=img.naturalWidth,naturalH=img.naturalHeight;
  if(!naturalW||!naturalH||naturalW*naturalH>75000000)throw Error("Image dimensions unsupported");
  const scale=Math.min(1,640/naturalW,900/naturalH);
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(naturalW*scale));canvas.height=Math.max(1,Math.round(naturalH*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image canvas unavailable");
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.86));
  if(!blob)throw Error("Image encoding failed");
  return blob;
 }finally{URL.revokeObjectURL(url)}
}
async function rename(from,to){
 const f=key(from),t=key(to);if(f===t)return;
 const url=cache.get(f);if(url){cache.set(t,url);cache.delete(f)}
 try{await move(from,to)}catch{}
 decorate();
}
window.GearPortraits={decorate,rename};
})();
