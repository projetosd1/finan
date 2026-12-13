// Sempre busca a versão nova; usa a cópia guardada só quando estiver sem internet.
const C='mf-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 // dados do Supabase nunca são guardados no aparelho
 if(r.method!=='GET'||!(u.origin===location.origin||/cdnjs|jsdelivr|fonts\.g/.test(u.host)))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const copia=res.clone();caches.open(C).then(c=>c.put(r,copia))}return res})
  .catch(()=>caches.match(r).then(x=>x||Response.error())));
});
