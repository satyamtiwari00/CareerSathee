'use strict';
const prefix='career-saathi-';
const cacheName=prefix+'public-v16';
const publicFiles=['/','/index.html','/landing.css','/public-site.css','/brand/mark.webp','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(publicFiles)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||!publicFiles.includes(url.pathname))return;
  event.respondWith(fetch(request).catch(()=>caches.open(cacheName).then(c=>c.match(url.pathname))));
});
