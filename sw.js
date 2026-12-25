// Cache public application files only, scoped to this map. No auth responses, user data or remote APIs.
const PREFIX="escrevente-offline-";
const CACHE=PREFIX+'v10-header-align';
const BASE=new URL(self.registration.scope);
const SHELL=new URL('index.html',BASE).href;
const FILES=[
  "index.html",
  "manifest.webmanifest?v=pwa-id2",
  "pwa-icon-192.png",
  "pwa-icon-512.png",
  "roboto.woff2",
  "roboto-bold.woff2",
  "carta-nautica.png",
  "studia-mapa.png",
  "tema.js?v=menu2",
  "install-app.js?v=1",
  "estilo.css?v=header-align3",
  "glass.css?v=1",
  "programa.js",
  "grade-inicial.js",
  "materiais.js?v=consulta1",
  "study-activity.js?v=wave1",
  "studia-link.js?v=1",
  "painel.js?v=card1",
  "reset-progress.js?v=1",
  "edital.js?v=dicas1",
  "conta.js?v=welcome2"
];
const PATHS=new Set(FILES.map(file=>new URL(file,BASE).pathname));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(file=>new Request(new URL(file,BASE),{cache:'reload',credentials:'omit'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
  if(request.mode==='navigate'){
    if(url.search||url.pathname!==BASE.pathname&&url.pathname!==new URL(SHELL).pathname)return;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(request);
        if(response.ok&&!response.redirected)await cache.put(SHELL,response.clone());
        return response;
      }catch(error){const cached=await cache.match(SHELL);if(cached)return cached;throw error;}
    })());
  }else if(PATHS.has(url.pathname)&&(!url.search||/^\?v=[\w.-]+$/.test(url.search))){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(request);
        if(response.ok&&!response.redirected)await cache.put(request,response.clone());
        return response;
      }catch(error){const cached=await cache.match(request);if(cached)return cached;throw error;}
    })());
  }
});
