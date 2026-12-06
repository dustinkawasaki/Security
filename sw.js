const CACHE='vexora-security-v2';
const ASSETS=['./','./index.html','./app.js','./manifest.webmanifest','./camera-engine.js','./device-crypto.js','./supabase-security.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(u.origin!==self.location.origin)return;event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{if(response.ok&&event.request.method==='GET'){const copy=response.clone();caches.open(CACHE).then(c=>c.put(event.request,copy))}return response})))});
