/* Lost Ark Bible connection persistence for this static, browser-only planner.
 * The existing PKCE session token remains compatible with prior versions.
 * Persistent access tokens are stored ONLY after explicit opt-in.
 */
(function(){
"use strict";
const SESSION="bible-token-v1";
const PERSIST="bible-remembered-token-v1";
const PREFERENCE="bible-remember-connection-v1";
const PREVIOUS="bible-connected-before-v1";
const LAST_SYNC="bible-last-sync-v1";
const VALID_FOR=15*60*1000;
const safeGet=(store,key)=>{try{return store.getItem(key)}catch{return null}};
const safeSet=(store,key,value)=>{try{store.setItem(key,value);return true}catch{return false}};
const safeRemove=(store,key)=>{try{store.removeItem(key)}catch{}};
const valid=t=>t&&typeof t.access_token==="string"&&t.access_token.length>0&&Number.isFinite(Number(t.expires))&&Number(t.expires)>Date.now()+1000;
function read(store,key){
 try{const t=JSON.parse(safeGet(store,key)||"null");if(valid(t))return t}catch{}
 safeRemove(store,key);return null;
}
function remembered(){return safeGet(localStorage,PREFERENCE)==="yes"}
function token(){
 const live=read(sessionStorage,SESSION);
 if(live)return live.access_token;
 const persistent=remembered()?read(localStorage,PERSIST):null;
 if(persistent){safeSet(sessionStorage,SESSION,JSON.stringify(persistent));return persistent.access_token}
 return null;
}
function storeToken(value,expiresIn){
 if(typeof value!=="string"||!value)throw Error("Missing access token");
 const seconds=Number(expiresIn);
 // Preserve the original client fallback for providers that omit expires_in.
 const duration=Number.isFinite(seconds)&&seconds>0?Math.max(30,seconds):7776000;
 const record={access_token:value,expires:Date.now()+duration*1000-30000};
 safeSet(sessionStorage,SESSION,JSON.stringify(record));
 safeSet(localStorage,PREVIOUS,"yes");
 if(remembered())safeSet(localStorage,PERSIST,JSON.stringify(record));
 return record;
}
function remember(value){
 safeSet(localStorage,PREFERENCE,value?"yes":"no");
 if(value){
   const record=read(sessionStorage,SESSION);
   if(record)safeSet(localStorage,PERSIST,JSON.stringify(record));
 }else safeRemove(localStorage,PERSIST);
}
function connectedBefore(){return safeGet(localStorage,PREVIOUS)==="yes"}
function disconnect(){
 safeRemove(sessionStorage,SESSION);
 safeRemove(localStorage,PERSIST);
 safeRemove(localStorage,PREFERENCE);
 safeRemove(localStorage,PREVIOUS);
}
function invalidate(){
 safeRemove(sessionStorage,SESSION);
 safeRemove(localStorage,PERSIST);
 // Keep connection preference + the non-secret history flag for easy reconnection.
}
function lastSync(){
 const value=Number(safeGet(localStorage,LAST_SYNC));
 return Number.isFinite(value)&&value>0&&value<=Date.now()?value:0;
}
function synced(){safeSet(localStorage,LAST_SYNC,String(Date.now()))}
function shouldRefresh(force=false){
 return Boolean(token())&&(force||Date.now()-lastSync()>=VALID_FOR);
}
window.BibleRosterConnection={token,storeToken,remember,remembered,connectedBefore,disconnect,invalidate,lastSync,synced,shouldRefresh,VALID_FOR};
})();