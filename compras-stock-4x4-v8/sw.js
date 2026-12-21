'use strict';
// Uma cache por endereço e por conjunto exato de ficheiros. Nunca interceta dados ou pedidos de terceiros.
const prefixo='4x4-cs-v8-'+self.registration.scope+'-';
const nome=prefixo+'387631b98a6b7c',ficheiros=["index.html", "manifest.webmanifest", "app/abertura.css", "app/acesso.js", "app/armazem.js", "app/compras.js", "app/comum.js", "app/config.js", "app/dados.js", "app/datas.css", "app/datas.js", "app/decisao.css", "app/estilo.css", "app/fontes.css", "app/guia.css", "app/icone-180.png", "app/icone-192.png", "app/icone-512.png", "app/icone-mascara.png", "app/identidade.css", "app/marca.png", "app/motor.js", "app/oficina.svg", "app/painel.js", "app/pedido.js", "app/rececao.css", "app/repositorio.js", "app/revisao.css", "app/rodizio.jpg", "app/testar.js", "app/voz.css", "app/voz.js"];
const urls=ficheiros.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(nome).then(c=>c.addAll(urls.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith(prefixo)&&k!==nome) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  u.search='';u.hash='';
  const href=u.href===self.registration.scope?urls[0]:u.href;
  if(!urls.includes(href))return;
  e.respondWith(caches.open(nome).then(async c=>{
    if(href.endsWith('/config.js')){
      try{const r=await fetch(href,{cache:'no-store'});if(r.ok){await c.put(href,r.clone());return r;}}catch{}
    }
    return (await c.match(href))||fetch(e.request);
  }));
});
