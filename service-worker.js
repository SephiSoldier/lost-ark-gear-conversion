/* Offline shell for Lost Ark Gear Conversion Planner.
 * Only same-origin GET assets are cached. Never cache OAuth callbacks, API
 * responses, authorization credentials, or non-GET traffic. */
"use strict";
const CACHE="gear-planner-offline-v20261214-14";
const PREFIX="gear-planner-offline-";
const CORE=[
 "/","/index.html","/manifest.webmanifest",
 "/visual-refresh.css?v=20261210-8",
 "/dashboard-polish.css?v=20261210-1",
 "/experience-upgrade.css?v=20261210-1",
 "/final-touches.css?v=20261210-1",
 "/roster-tools.css?v=20261210-2",
 "/bible-sync.css?v=20261210-1",
 "/conversion-lab.css?v=20261214-2",
 "/planner-utilities.css?v=20261214-1",
 "/quality-of-life.css?v=20261214-1",
 "/lost-ark-theme.css?v=20261214-3",
 "/gear-visuals.css?v=20261214-2",
 "/theme-hero.webp","/theme-background.webp",
 "/bible-connection.js?v=20261210-2",
 "/roster-backup.js?v=20261210-1",
 "/enhancements.js?v=20261214-2",
 "/dashboard-extras.js?v=20261210-3",
 "/conversion-lab.js?v=20261214-2",
 "/planner-utilities.js?v=20261214-1",
 "/roster-sync-undo.js?v=20261214-1",
 "/app-pwa.js?v=20261214-1",
 "/gear-visuals.js?v=20261214-2",
 "/i18n-es.js?v=20261214-3",
 "/i18n-multi.js?v=20261214-2",
 "/part2-official-model.js?v=20261214-1",
 "/part2-next-i18n.js?v=20261214-2",
 "/part2-advanced.js?v=20261214-2",
 "/part2-experience.js?v=20261214-9",
 "/favicon.svg","/app-icon-192.png","/app-icon-512.png","/apple-touch-icon.png",
 "/gear-icons/weapon.svg","/gear-icons/helmet.svg",
 "/gear-icons/shoulders.svg","/gear-icons/chest.svg",
 "/gear-icons/pants.svg","/gear-icons/gloves.svg"
];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all(CORE.map(async path=>{
   try{
    const response=await fetch(path,{cache:"reload"});
    if(response.ok&&response.type==="basic")await cache.put(path,response);
   }catch{}
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(url.pathname.startsWith("/api/")||["code","state","error","error_description"].some(k=>url.searchParams.has(k)))return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response.ok&&response.type==="basic"){
     const cache=await caches.open(CACHE);
     await cache.put("/",response.clone());
    }
    return response;
   }catch{
    return await caches.match("/")||await caches.match("/index.html")||
      new Response("This page is unavailable offline.",{status:503,headers:{"Content-Type":"text/plain; charset=UTF-8"}});
   }
  })());
  return;
 }
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const fromCache=await cache.match(request);
  if(fromCache)return fromCache;
  try{
   const response=await fetch(request);
   if(response.ok&&response.type==="basic")await cache.put(request,response.clone());
   return response;
  }catch{
   return Response.error();
  }
 })());
});
