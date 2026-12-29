self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
let cfg=null;
async function getCfg(){if(cfg)return cfg;const c=await caches.open('cfg');const r=await c.match('/__cfg');cfg=r?await r.json():null;return cfg}
self.addEventListener('message',e=>{const d=e.data||{};if(d.type==='cfg'){cfg=d.cfg;e.waitUntil(caches.open('cfg').then(c=>c.put('/__cfg',new Response(JSON.stringify(cfg)))))}if(d.type==='logout'){cfg=null;e.waitUntil(Promise.all([caches.delete('cfg'),caches.delete('blobs')]))}if(d.type==='clearblobs'){e.waitUntil(caches.delete('blobs'))}});
async function getBlob(id){const c=await caches.open('blobs'),key='/_blob/'+id,hit=await c.match(key);if(hit)return hit.blob();const g=await getCfg();if(!g)return null;
 const r=await fetch(g.url+'/storage/v1/object/authenticated/photos/'+id.split('/').map(encodeURIComponent).join('/'),{headers:{Authorization:'Bearer '+g.token,apikey:g.key}});
 if(!r.ok)return null;const b=await r.blob();await c.put(key,new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||b.type||'application/octet-stream'}}));return b}
async function serve(req,id){const b=await getBlob(id);if(!b)return new Response('',{status:404});const type=b.type||'application/octet-stream',range=req.headers.get('Range');
 if(range){const m=/bytes=(\d*)-(\d*)/.exec(range);let s=m&&m[1]?+m[1]:0,e=m&&m[2]?+m[2]:b.size-1;if(e>=b.size)e=b.size-1;return new Response(b.slice(s,e+1),{status:206,headers:{'Content-Type':type,'Content-Range':`bytes ${s}-${e}/${b.size}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}})}
 return new Response(b,{headers:{'Content-Type':type,'Content-Length':String(b.size),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin===location.origin&&u.pathname.includes('/_blob/')){e.respondWith(serve(e.request,decodeURIComponent(u.pathname.split('/_blob/')[1])))}});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data?e.data.text():''}}e.waitUntil(self.registration.showNotification(d.title||'دفتر ذكرياتنا',{body:d.body||'',icon:'icon-180.png',badge:'icon-180.png',tag:d.tag||undefined,data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return self.clients.openWindow((e.notification.data&&e.notification.data.url)||'./')}))});
