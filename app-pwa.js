/* PWA installer; core planner remains usable offline with previously saved local characters.
 * Lost Ark Bible synchronization always requires an internet connection. */
(function(){
"use strict";
let deferredInstallPrompt=null;
const button=document.getElementById("pwa-install");
const offlineNotice=document.getElementById("pwa-offline-status");
function onlineStatus(){
 if(!offlineNotice)return;
 offlineNotice.hidden=navigator.onLine!==false;
 offlineNotice.textContent="Offline mode · saved characters and local plans are available. Lost Ark Bible sync requires internet.";
}
onlineStatus();
window.addEventListener("online",onlineStatus);
window.addEventListener("offline",onlineStatus);
window.addEventListener("beforeinstallprompt",event=>{
 event.preventDefault();
 deferredInstallPrompt=event;
 if(button)button.hidden=false;
});
if(button)button.addEventListener("click",async()=>{
 if(!deferredInstallPrompt)return;
 button.disabled=true;
 try{
  await deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
 }catch{}
 deferredInstallPrompt=null;
 button.disabled=false;
 button.hidden=true;
});
window.addEventListener("appinstalled",()=>{
 deferredInstallPrompt=null;
 if(button)button.hidden=true;
});
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
 window.addEventListener("load",()=>{
  navigator.serviceWorker.register("/service-worker.js",{scope:"/"}).catch(()=>{
   // The online planner works unchanged when service workers are unavailable.
  });
 },{once:true});
}
})();