/* Separate /push/ registration. Does not replace the offline/PWA worker. */
// Only same-origin relative paths are ever opened; anything else falls back to "/".
function safePath(p){try{if(typeof p!=='string'||p[0]!=='/'||p[1]==='/'||p.includes('\\'))return '/';const u=new URL(p,self.location.origin);return u.origin===self.location.origin?u.pathname+u.search+u.hash:'/';}catch{return '/';}}
self.addEventListener('push',event=>{
 let payload;try{payload=event.data.json();}catch{return;}
 const n=payload.notification||{};
 if(!n.title&&!n.body)return;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const visible=windows.filter(c=>c.visibilityState==='visible'&&new URL(c.url).origin===self.location.origin);
  for(const client of visible)client.postMessage({type:'GYMAK_WEB_PUSH',payload:{notification:n,data:payload.data||{}}});
  if(!visible.length)await self.registration.showNotification(n.title||'GYMAK',{body:n.body||'',icon:'/icon-192.png',tag:payload.data?.notification_id||undefined,data:{path:safePath(payload.data?.deep_link||payload.data?.path)}});
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const path=safePath(event.notification.data&&event.notification.data.path);const client=windows.find(c=>new URL(c.url).origin===self.location.origin);if(client){await client.focus();if(path!=='/'&&'navigate' in client){try{await client.navigate(path);}catch{}}}else{await self.clients.openWindow(path);}})());
});
