/* Fronteira única de leitura e gravação. Nenhum estado local segue para o servidor.
   As escritas são condicionadas à revisão que a pessoa viu. */
(function(){
'use strict';
const local=CONFIG_4X4.modo==='ensaio';
const perfis=['pedir','armazem','compras','gerencia'];
const nomes={pedir:'Quem pede',armazem:'Armazém',compras:'Compras',gerencia:'Gerência'};
let ligacao,canal;
function chave(){
  if(crypto.randomUUID) return crypto.randomUUID();
  const b=crypto.getRandomValues(new Uint8Array(16));
  b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  return Array.from(b,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('');
}
function abrir(){
  if(!ligacao) ligacao=new Promise((ok,falha)=>{
    const req=indexedDB.open('4x4-compras-stock-v8.1-ensaio',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('painel');
    req.onerror=()=>falha(new Error('Não foi possível abrir o armazenamento. Verifique as permissões deste navegador.'));
    req.onblocked=()=>falha(new Error('Feche os outros separadores do ensaio e volte a abrir.'));
    req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();ok(req.result);};
  });
  return ligacao;
}
async function transacao(operacao){
  const bd=await abrir();
  return new Promise((ok,falha)=>{
    const t=bd.transaction('painel','readwrite'), store=t.objectStore('painel'),r=store.get('atual');
    let final,motivo;
    r.onsuccess=()=>{
      try{
        const atual=r.result||Dados.inicial(new Date().toISOString());
        final=operacao(atual);
        if(!r.result||atual!==final) store.put(final,'atual');
      }catch(e){ motivo=e; t.abort(); }
    };
    t.oncomplete=()=>ok(final);
    t.onabort=()=>falha(motivo||new Error(t.error?.name==='QuotaExceededError'?'Sem espaço neste aparelho. A ação não foi guardada.':'Não foi possível guardar a operação no aparelho.'));
  });
}
function conflito(){
  return Object.assign(new Error('O registo já mudou. Atualize o painel e reveja os dados antes de repetir.'),{codigo:409});
}
async function api(perfil,escrita){
  if(CONFIG_4X4.modo!=='servidor'||location.protocol!=='https:') throw new Error('O servidor requer configuração explícita num endereço HTTPS protegido.');
  const url=escrita?'/api/acao':'/api/estado'+(perfil?'?perfil='+encodeURIComponent(perfil):'');
  let r;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  try{
    r=await fetch(url,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:controller.signal,
      ...(escrita?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({perfil,...escrita})}:{})});
  }catch(e){throw new Error('Ligação interrompida. Atualize o painel para verificar o último registo antes de repetir.');}
  finally{clearTimeout(timer);}
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.estado||!j.perfis?.includes(j.perfil)||!j.ator||!perfis.includes(j.perfil)) throw Object.assign(new Error(j.erro||'Sessão indisponível. Volte a entrar no painel.'),{codigo:r.status});
  return {estado:j.estado,ator:{id:j.ator,perfil:j.perfil,nome:nomes[j.perfil]},perfis:j.perfis};
}
async function ler(perfil,posto='oficina'){
  if(!local)return api(perfil);
  const ator=Dados.postos[!perfil||perfil==='pedir'?posto:perfil];
  if(!ator)throw new Error('Escolha um dos quatro perfis.');
  const estado=await transacao(e=>{
    const agora=new Date().toISOString();
    if(e.relatorios.some(x=>x.dia===Motor.hoje(agora))||!e.pedidos.some(p=>p.ne))return e;
    // Primeira abertura do dia no aparelho. A autoria identifica a rotina, nunca uma pessoa.
    return Motor.aplicar(e,{tipo:'relatorio',ref:null,chave:chave()},
      {id:'rotina-diaria',perfil:'compras',nome:'Sistema · relatório diário'},agora);
  });
  return {estado,ator,perfis};
}
async function gravar(ator,rev,acao){
  if(!local) return api(ator.perfil,{rev,acao});
  const estado=await transacao(e=>{
    if(e.versao!==rev&&!e.eventos.some(x=>x.chave===acao.chave))throw conflito();
    return Motor.aplicar(e,acao,ator,new Date().toISOString());
  });
  if(canal)canal.postMessage(estado.versao);
  return {estado,ator,perfis};
}
// Só no ensaio local: volta aos dados fictícios de partida.
async function repor(){
  if(!local) throw new Error('Só é possível repor os dados no ensaio local.');
  let versao=0;
  await transacao(e=>{versao=e.versao;const n=Dados.inicial(new Date().toISOString());n.versao=versao+1;return n;});
  if(canal)canal.postMessage(versao+1);
}
function vigiar(fn){
  if(local&&typeof BroadcastChannel!=='undefined'){
    canal=new BroadcastChannel('4x4-compras-stock-v8.1-ensaio');
    canal.onmessage=e=>fn(e.data);
  }
}
globalThis.Repositorio=Object.freeze({local,ler,gravar,repor,chave,vigiar,nomes});
})();
