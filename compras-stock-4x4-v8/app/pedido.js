(function(){
'use strict';
const {esc,QU,norm,procurar,artigo,obra,dt,avisar,dialogo,fechar}=UI;
const $=q=>document.querySelector(q);
let HOJE,OBRAS,ARTIGOS;
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const maisDias=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const txtArtigo = a => a.nome + " " + a.id + " " + a.chaves;
const txtObra = o => o.n + " " + o.nome + " " + o.cliente;
function perceber(frase) {
  const original = frase.trim(); let f = " " + norm(original) + " ";
  const r = { frase: original, obra: null, obraFechada: null, material: "", artigo: null, qtd: null, un: null, prazo: null, falta: [] };
  // prazo
  const semana = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
  let m;
  const literal=original.match(/(?:^|\s)(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}))?(?=\s|$|[.,])/);
  if (literal) {
    const d=+literal[1],mes=+literal[2],ano=literal[3]?+literal[3]:HOJE.getFullYear();
    const dia=new Date(ano,mes-1,d);
    if (!literal[3] && dia<HOJE) dia.setFullYear(ano+1);
    if (dia.getDate()===d && dia.getMonth()+1===mes && dia>=HOJE) r.prazo=dia;
    f=f.replace(' '+norm(literal[0])+' ',' ').replace(/ (?:ate|para|no)(?: dia)? $/,' ');
  } else if ((m = f.match(/ (?:ate|para) (?:o )?dia (\d{1,2}) /))) {
    const n=+m[1],d=new Date(HOJE.getFullYear(),HOJE.getMonth()+(n<HOJE.getDate()?1:0),n);
    if(d.getDate()===n)r.prazo=d;
    f=f.replace(m[0],' ');
  }
  else if ((m = f.match(/ (?:ate |para |ja )?(hoje|amanha|depois de amanha) /))) { r.prazo = maisDias(HOJE, m[1] === "hoje" ? 0 : m[1] === "amanha" ? 1 : 2); f = f.replace(m[0], " "); }
  else if ((m = f.match(new RegExp(" (?:ate |para |na |no |a |ao )*(?:proxima |proximo )?(" + semana.join("|") + ")(?: feira)? ")))) {
    let n = (semana.indexOf(m[1]) - HOJE.getDay() + 7) % 7; if (n === 0) n = 7; r.prazo = maisDias(HOJE, n); f = f.replace(m[0], " ");
  } else if ((m = f.match(/ (?:ate |para )?(?:o )?fim da semana /))) { r.prazo = maisDias(HOJE, (5 - HOJE.getDay() + 7) % 7 || 7); f = f.replace(m[0], " "); }
  // Uma referência aproximada nunca se transforma no número de outra obra.
  const termos = original.toUpperCase().split(/\s+/).map(t=>t.replace(/^[«(]|[»),.;:!?]+$/g,''));
  const identificadas = OBRAS.filter(o => termos.includes(o.n));
  const exata = identificadas.length === 1 ? identificadas[0] : null;
  if (exata) { if (exata.aberta) r.obra = exata; else r.obraFechada = exata; f = f.replace(' ' + norm(exata.n) + ' ', ' ').replace(/ para a obra | da obra | na obra | obra /, ' '); }
  else if ((m = f.match(/ (?:para|na|da) (?:a )?obra (?:de |do |da |dos |das )?(.+?) (?=ate |para |$)/))) {
    f=f.replace(m[0],' ');
    const obras=OBRAS.filter(o=>norm(o.nome)===m[1]&&!/\d/.test(m[1]));
    if(obras.length===1){if(obras[0].aberta)r.obra=obras[0];else r.obraFechada=obras[0];}
  }
  // quantidade e unidade
  const UN = { un: /^(un|unidades?|pecas?)$/, placa: /^placas?$/, folha: /^folhas?$/, lata: /^latas?$/, rolo: /^rolos?$/, barra: /^barras?$/, m: /^(m|metros?)$/, kg: /^(kg|quilos?)$/, caixa: /^caixas?$/ };
  const t = f.trim().split(" ");
  const numeros = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, dez: 10, vinte: 20, cem: 100 };
  let iq = t.findIndex((w, i) => (/^\d+$/.test(w) && (!/^(mm|w|kg|l|m)$/.test(t[i + 1] || "") || i===0 || /^(de|quero|faltam)$/.test(t[i-1])) || numeros[w]) && !/^(x|m)$/.test(t[i - 1] || ""));
  if (iq >= 0 && !/\d[,.]\d/.test(original) && !/\be mei[oa]\b/.test(original)) {
    r.qtd = numeros[t[iq]] || +t[iq];
    const u = Object.keys(UN).find(k => UN[k].test(t[iq + 1] || ""));
    if (u) { r.un = u; t.splice(iq, 2); if (t[iq] === "de") t.splice(iq, 1); } else t.splice(iq, 1);
  }
  // material: o que sobra, sem as palavras de pedir
  r.material = t.join(" ").replace(/^(preciso|precisamos|quero|queria|faz falta|fazem falta|faltam|falta|pedir|encomendar|arranja|arranjem)( me| nos)?( de| da| do)? /, "").replace(/ (para|ate|por favor|se faz favor)$/, "").trim();
  const a = procurar(r.material, ARTIGOS, txtArtigo)[0];
  const codigos=r.material.split(' ').filter(x=>/\d/.test(x));
  const coincide=a&&codigos.every(t=>norm(txtArtigo(a.x)).split(' ').includes(t));
  if (a && coincide && a.r.pts >= 3 && (!r.un||r.un===a.x.un)) { r.artigo = a.x; r.como = a.r.como; if (!r.un) r.un = a.x.un; }
  if (!r.un) r.falta.push("a unidade");
  if (!r.obra) r.falta.push(r.obraFechada ? "a obra " + r.obraFechada.n + " está fechada: escolha uma obra aberta" : "a obra");
  if (!r.material) r.falta.push('o material'); else if(a&&!r.artigo)r.falta.push('a confirmação do artigo');
  if (!r.qtd) r.falta.push("a quantidade");
  if (!r.prazo) r.falta.push("o prazo de entrega");
  return r;
}
const opcoes=['un','placa','folha','lata','rolo','barra','m','m²','m³','kg','L','caixa'];
let escolha={},revisao=null;
const campo=(id,nome,entrada)=>`<div class="campo"><label for="f-${id}">${nome}</label>${entrada}<div id="s-${id}" hidden class="sugestoes"></div><span class="erro-campo" id="e-${id}" hidden></span></div>`;
const unidade=u=>esc(u);
const valor=id=>id==='prazo'?Datas.iso($('#f-prazo').value):$('#f-'+id).value.trim();
const mudar=(id,v)=>{$('#f-'+id).value=id==='prazo'?Datas.pt(v):(v==null?'':v);};
function indicar(id,texto,ok=false){
  const el=$('#e-'+id);
  if(!el)return;
  el.hidden=!texto;el.textContent=texto||'';el.classList.toggle('certo',ok);
  el.parentElement.classList.toggle('com-erro',!!texto&&!ok);
  const input=$('#f-'+id);
  input.setAttribute('aria-describedby',el.id);
  input.setAttribute('aria-invalid',String(!!texto&&!ok));
}
function visto(a){
  const livre=UI.livre(a.id);
  if(livre==null)return 'saldo por confirmar';
  if(!a.comprado&&!livre)return 'nunca comprado';
  return 'Disponível · '+QU(livre,a.un)+(a.loc?' · '+esc(a.loc):'');
}
const exemplos=['200 parafusos inox M8 para a obra P26001 até sexta','4 rodízios com travão para a obra P26003 até sexta','2 un de toner de impressora para a obra P26009 até sexta'];
function listaPedir(){
  const meus=UI.visiveis().slice().reverse().sort((a,b)=>Number(UI.fim(a))-Number(UI.fim(b)) || b.urgencia-a.urgencia);
  return `<button type="button" class="bt p so-estreito" data-ui="lista" data-novo="1">Novo pedido</button>
    ${UI.grupo('Os meus pedidos',meus,'',p=>UI.linhaP(p))}
    <details class="mais"><summary>O que há em stock</summary>
    <div class="tab-wrap"><table class="ficha"><thead><tr><th>Artigo</th><th class="n">Disponível</th><th></th></tr></thead><tbody>
    ${ARTIGOS.map(a=>`<tr><td><b>${esc(a.nome)}</b></td><td class="n" data-r="Disponível">${a.comprado?QU(UI.livre(a.id),a.un):'nunca comprado'}</td><td><button class="bt fino" data-pi="artigo" data-id="${esc(a.id)}">Pedir</button></td></tr>`).join('')}
    </tbody></table></div></details>`;
}
function formulario(){
  const unidades=Array.from(new Set(opcoes.concat(ARTIGOS.map(a=>a.un).filter(Boolean))));
  const n=UI.visiveis().length;
  return `<div class="pedir-topo"><h2>Pedir material</h2><button type="button" class="texto so-estreito" data-ui="lista">Pedidos · ${n}</button></div>
    <div id="registo-pi">
      <div class="pi-artigo">
      <div class="campo campo-obra"><label for="f-obra">Número da obra</label>
        <input id="f-obra" type="text" maxlength="160" autocomplete="off" autocapitalize="characters" placeholder="Ex. P26003" required>
        <div id="s-obra" hidden class="sugestoes"></div><div class="obra-certa" id="obra-certa" hidden></div><span class="erro-campo" id="e-obra" hidden></span></div>
      ${campo('mat','Material','<input id="f-mat" type="text" maxlength="500" autocomplete="off" placeholder="Nome ou referência do artigo" required>')}
      </div>
      <div class="pi-dados">
      ${campo('qtd','Quantidade','<input id="f-qtd" type="text" inputmode="decimal" maxlength="15" required>')}
      ${campo('un','Unidade','<select id="f-un" required><option value="">Escolha</option>'+unidades.map(u=>'<option>'+unidade(u)+'</option>').join('')+'</select>')}
      ${campo('prazo','Precisa para',Datas.campo('f-prazo','Precisa para','',UI.hoje,true))}
      <label class="campo"><span>Urgência</span><select id="f-urg">${['Tranquila','Normal','Urgente','Muito urgente','Extremamente urgente'].map((u,i)=>'<option value="'+(i+1)+'" '+(i===1?'selected':'')+'>'+u+'</option>').join('')}</select></label>
      </div>
      <details class="mais" id="mais-dados"><summary>Notas, fotografia e fornecedor</summary>
        <label class="campo"><span>Notas <em id="ajuda-notas">cor, medida, acabamento ou local de entrega</em></span><textarea id="f-notas" maxlength="2000"></textarea><span class="erro-campo" id="e-notas" hidden></span></label>
        <div class="linha2">
          <label class="campo"><span>Fotografia <em>sem pessoas nem dados pessoais</em></span><input id="f-foto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label>
          <label class="campo"><span>Fornecedor sugerido <em>facultativo</em></span><input id="f-forn" type="text" maxlength="200"></label>
        </div>
      </details>
      <div class="botoes"><button class="bt v grande" data-pi="rever">Rever o pedido</button><button class="bt" data-pi="limpar">Limpar</button></div>
    </div>
    <details class="mais" id="por-frase"><summary>Escrever ou ditar o pedido numa frase</summary>
      <div class="cx"><input id="frase" maxlength="400" type="text" aria-label="Frase do pedido" placeholder="4 rodízios para P26003">
      <button class="bt" data-pi="preencher">Preencher</button><button class="bt" data-pi="falar" id="bt-falar" aria-pressed="false">Falar</button></div>
      ${UI.ensaio?'<div class="exemplos">'+exemplos.map((t,i)=>'<button data-pi="exemplo" data-i="'+i+'">'+esc(t)+'</button>').join('')+'</div>':''}
      <div class="percebi" id="percebi" aria-live="polite" hidden></div>
    </details>`;
}
function vPedir(){
  HOJE=new Date(UI.hoje+'T00:00:00'); OBRAS=UI.estado.obras; ARTIGOS=UI.estado.artigos;
  escolha={}; revisao=null;
  const p=UI.modoPedir==='ficha'?UI.pedido(UI.foco):null;
  const ver=p&&UI.visiveis().includes(p);
  UI.mestre($('#v-pedir'),'Quem pede','',listaPedir(),
    ver?UI.fichaLeitura(p,UI.ultimo?.ref===p.ref&&UI.ultimo.tipo==='pedir')+'<div class="botoes"><button type="button" class="bt p" data-ui="lista" data-novo="1">Novo pedido</button></div>':formulario());
}
function obraCerta(o){
  const el=$('#obra-certa');if(!el)return;
  el.hidden=!o;
  el.innerHTML=o?UI.chapa(o.n,'grande')+'<span><b>'+esc(o.nome)+'</b><span class="pi-cliente">'+(o.interna?' · despesa interna':' · '+esc(o.cliente))+'</span></span>':'';
}
const limpo=txt=>txt.trim().toUpperCase();
function motivoObra(txt){
  const n=limpo(txt);
  if(!n)return 'Não há pedido sem obra. Escreva o número exato da obra, por exemplo P26003.';
  const o=obra(n);
  if(o&&!o.aberta)return 'A obra '+o.n+' está encerrada. Escolha uma obra aberta.';
  return 'Não há nenhuma obra aberta com o número «'+n+'». Escreva o número exato ou escolha na lista.';
}
function sugerir(id){
  const txt=valor(id),el=$('#s-'+id),ob=id==='obra';
  escolha[id]=null; indicar(id,'');
  if(ob){
    obraCerta(null);
    // O número completo e certo fica logo aceite, sem ter de escolher na lista.
    const exata=obra(limpo(txt));
    if(exata){
      el.hidden=true;
      if(exata.aberta)return selecionar('obra',exata.n);
      return indicar('obra',motivoObra(txt));
    }
  }
  if(!ob)$('#f-un').disabled=false;
  const lista=txt?procurar(txt,ob?OBRAS:ARTIGOS,ob?txtObra:txtArtigo):ob?OBRAS.map(x=>({x})): [];
  el.innerHTML=lista.map(({x,r})=>ob?`<button data-pi="obra" data-id="${esc(x.n)}" ${x.aberta?'':'disabled'}><b>${esc(x.n)} · ${esc(x.nome)}</b><span>${x.aberta?(x.interna?'Despesa interna':esc(x.cliente)):'Obra encerrada'}</span></button>`:`<button data-pi="artigo" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${visto(x)}${r.como?' · '+esc(r.como):''}</span></button>`).join('')+(txt&&!ob?'<button data-pi="livre">Usar a descrição escrita, fora do catálogo</button>':'');
  el.hidden=!el.innerHTML;
  if(ob&&txt&&!lista.length)indicar(id,motivoObra(txt));
}
function selecionar(id,codigo){
  const ob=id==='obra',x=ob?obra(codigo):artigo(codigo);
  if(!x||ob&&!x.aberta)return;
  if(UI.aba==='pedir'&&(!UI.aberta||!$('#f-'+id))){
    UI.modoPedir='novo';UI.aberta=true;UI.render();
    window.scrollTo(0,0);
  }
  if(!$('#f-'+id))return;
  escolha[id]=codigo;
  mudar(id,ob?x.n:x.nome);
  if(!ob){
    mudar('un',x.un);$('#f-un').disabled=true;
    const l=UI.livre(x.id);
    indicar('mat','Artigo '+x.id+' · '+(l==null?'saldo por confirmar':l===0?'sem stock disponível':'disponível '+String(l).replace('.',',')+' '+x.un),true);
  }
  else {indicar('obra','');obraCerta(x);}
  $('#s-'+id).hidden=true;
}
function preencher(frase){
  if(!$('#frase'))return;
  $('#por-frase').open=true;
  $('#frase').value=frase;
  const r=perceber(frase);
  escolha={};$('#f-un').disabled=false;obraCerta(null);
  for(const id of ['obra','mat','qtd','prazo','un']){indicar(id,'');$('#s-'+id).hidden=true;}
  mudar('obra','');mudar('mat',r.material);mudar('un',r.un);mudar('qtd',r.qtd);mudar('prazo',r.prazo?iso(r.prazo):'');
  if(r.obra)selecionar('obra',r.obra.n);
  if(r.artigo)selecionar('mat',r.artigo.id);else if(r.material)sugerir('mat');
  const el=$('#percebi');el.hidden=false;
  el.textContent=[valor('qtd')+' '+valor('un'),valor('mat'),r.obra?'obra '+r.obra.n:'',dt(valor('prazo'))].filter(s=>s.trim()).join(' · ')+'. '+(r.falta.length?'Falta indicar '+r.falta.join(', ')+'.':'Confira os campos e carregue em «Rever o pedido».');
}
async function rever(){
  const o=obra(escolha.obra),a=artigo(escolha.mat),q=valor('qtd').replace(',','.'),erros={};
  if(!o?.aberta)erros.obra=motivoObra(valor('obra'));
  if(!valor('mat'))erros.mat='Indique o material.';
  else if(!a&&escolha.mat!==''&&procurar(valor('mat'),ARTIGOS,txtArtigo).length)erros.mat='Confirme o artigo ou escolha a descrição livre.';
  if(!/^\d{1,11}(?:\.\d{1,3})?$/.test(q)||!(Number(q)>0))erros.qtd='Use uma quantidade positiva, até três casas decimais.';
  if(!valor('un'))erros.un='Escolha a unidade.';
  const erroPrazo=Datas.erro($('#f-prazo'));if(erroPrazo)erros.prazo=erroPrazo;
  if(+valor('urg')>=4&&valor('notas').length<5)erros.notas='Justifique a urgência nas notas.';
  for(const k of ['obra','mat','qtd','un','prazo','notas'])indicar(k,erros[k]);
  if(erros.notas)$('#mais-dados').open=true;
  if(Object.keys(erros).length){$('#f-'+Object.keys(erros)[0]).focus();return;}
  const ator=UI.ator, original=$('#registo-pi');
  const campos={obra:o.n,artigoId:a?.id||null,material:valor('mat'),qtd:+q,un:valor('un'),prazo:valor('prazo'),urgencia:+valor('urg'),notas:valor('notas')||null,fornSug:valor('forn')||null,confirmado:true};
  const upload=$('#f-foto').files[0];
  try{campos.foto=await UI.foto(upload);}catch(e){avisar(e.message,true);return;}
  if(ator!==UI.ator||!original.isConnected)return;
  revisao=campos;
  const l=a?UI.livre(a.id):null;
  const saldo=l==null?'Sem disponibilidade confirmada. O pedido seguirá para as Compras.':
    l>=+q?'Há stock para reservar a quantidade pedida.':
    l===0?'Sem stock disponível. As Compras vão pedir cotação para '+QU(+q,campos.un)+'.':
    'Reserva de '+QU(l,campos.un)+' do stock. A comprar · '+QU(Math.round((+q-l)*1000)/1000,campos.un)+'.';
  dialogo(`<h3>Confirmar o pedido</h3><p class="fc-obra">Obra <strong>${esc(o.n)}</strong> <span>${esc(o.nome)}${o.interna?' · despesa interna':''}</span></p>
    <dl class="kv"><dt>Quem pede</dt><dd>${esc(ator.nome)}</dd>
    <dt>Material</dt><dd>${esc(campos.material)}</dd><dt>Quantidade</dt><dd>${QU(+q,campos.un)}</dd><dt>Precisa para</dt><dd>${dt(campos.prazo)}</dd>
    <dt>Urgência</dt><dd>${esc($('#f-urg').selectedOptions[0].textContent)}</dd>
    ${campos.fornSug?'<dt>Fornecedor</dt><dd>'+esc(campos.fornSug)+'</dd>':''}${campos.notas?'<dt>Notas</dt><dd>'+esc(campos.notas)+'</dd>':''}</dl>
    ${campos.foto?'<img class="previa" alt="Fotografia do material" src="'+campos.foto+'">':''}
    <p class="nota">${saldo}</p>
    <div class="botoes"><button class="bt v" data-pi="confirmar">Confirmar e registar</button><button class="bt" data-ui="fechar">Corrigir</button></div>`);
}
document.addEventListener('input',e=>{
  if(e.target.id==='f-obra'||e.target.id==='f-mat')sugerir(e.target.id.slice(2));
  if(e.target.id==='f-urg'){
    const precisa=+valor('urg')>=4;
    $('#ajuda-notas').textContent=precisa?'justifique a urgência em pelo menos cinco caracteres':'cor, medida, acabamento ou local de entrega';
    $('#f-notas').required=precisa;
    if(precisa&&e.isTrusted)$('#mais-dados').open=true;
    if(!precisa)indicar('notas','');
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='frase')preencher(e.target.value);
  if(['f-obra','f-mat'].includes(e.target.id)&&['Enter','ArrowDown'].includes(e.key)){
    e.preventDefault();const botao=$('#s-'+e.target.id.slice(2)+':not([hidden]) button:not(:disabled)');
    if(botao){if(e.key==='Enter'&&e.target.id==='f-mat')botao.click();else botao.focus();}
  }
});
document.addEventListener('click',async e=>{
  if(e.target.id==='f-obra'&&!valor('obra'))sugerir('obra');
  if(e.target.id==='f-mat'&&!escolha.mat&&valor('mat'))sugerir('mat');
  const b=e.target.closest('[data-pi]');if(!b)return;
  const d=b.dataset;
  switch(d.pi){
    case 'preencher':preencher($('#frase').value);break;
    case 'exemplo':preencher(exemplos[d.i]);break;
    case 'falar':UI.ditar($('#frase'),preencher);break;
    case 'limpar':UI.modoPedir='novo';vPedir();break;
    case 'obra':selecionar('obra',d.id);break;
    case 'artigo':selecionar('mat',d.id);$('#f-qtd').focus();break;
    case 'livre':escolha.mat='';$('#s-mat').hidden=true;indicar('mat','Descrição livre',true);break;
    case 'rever':await rever();break;
    case 'confirmar':
      if(revisao)await UI.executar('pedir',null,revisao);
      break;
  }
});
globalThis.vPedir=vPedir;
UI.escolherCampo=selecionar;
UI.preencherFrase=preencher;
})();
