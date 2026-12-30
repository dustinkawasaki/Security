const CACHE="vexora-security-pwa-v4";
const ASSETS=["./","./index.html","./style.css","./app.js","./manifest.webmanifest","./vexora-icon.svg","./icons/vexora-192.svg","./icons/vexora-512.svg","./icons/vexora-192.png","./icons/vexora-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("vexora-security-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request))) });