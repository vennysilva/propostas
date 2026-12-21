/* A entrada serve apenas para um ensaio estático. A permissão dura um separador. */
globalThis.Acesso=(()=>{
  'use strict';
  const chave='cs8_acesso', form=document.querySelector('#portaria'),
    campo=document.querySelector('#codigo'),erro=document.querySelector('#erro-acesso');
  const sair=()=>{try{sessionStorage.removeItem(chave);}finally{location.reload();}};
  const entrar=new Promise(resolver=>{
    function mostrar(){
      campo.value='';
      document.querySelector('#entrada').remove();
      document.body.classList.remove('fechado');
      resolver();
    }
    const avisar=t=>{erro.textContent=t;erro.hidden=false;campo.setAttribute('aria-invalid','true');campo.focus();campo.select();};
    if(!/^[a-f0-9]{64}$/.test(CODIGO_ACESSO)){avisar('É preciso configurar o acesso ao painel.');return;}
    try{if(sessionStorage.getItem(chave)===CODIGO_ACESSO)return mostrar();}catch{}
    campo.oninput=()=>{erro.hidden=true;campo.removeAttribute('aria-invalid');};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(!globalThis.crypto?.subtle)return avisar('Para entrar, abra a ligação segura do painel ou use o endereço local do ensaio.');
      try{
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(campo.value));
        const soma=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
        if(soma!==CODIGO_ACESSO)return avisar('O código não está correto. Tente de novo.');
        try{sessionStorage.setItem(chave,soma);}catch{}
        mostrar();
      }catch{avisar('Não foi possível verificar o código. Volte a tentar.');}
    };
  });
  return {entrar,sair};
})();
