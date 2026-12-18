// Só a aplicação de ensaio usa cache. Nunca interceptar a API, credenciais ou fotografias.
'use strict';
// A v6.1 publica-se no endereço onde esteve a v5. A cache tem nome próprio e, ao ativar, apagam-se as
// caches das versões anteriores deste mesmo endereço (4x4-cs-v5-… e 4x4-cs-v6-…).
const cachePrefix='4x4-cs-v6-1-'+self.registration.scope;
const nome=cachePrefix+'-01';
const ficheiros=['index.html','manifest.webmanifest',...['config.js','motor.js','dados.js','repositorio.js','comum.js','compras.js','armazem.js','pedido.js','testar.js','painel.js','fontes.css','estilo.css','marca.png','icone-180.png','icone-192.png','icone-512.png','icone-mascara.png'].map(x=>'app/'+x)];
const urls=ficheiros.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(nome).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(/^4x4-cs-v\d/.test(k)&&k.includes(self.registration.scope)&&k!==nome) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  u.search='';
  u.hash='';
  const href=u.href===self.registration.scope?urls[0]:u.href;
  if(!urls.includes(href)) return;
  e.respondWith(caches.open(nome).then(async c=>(await c.match(href))||fetch(e.request)));
});
