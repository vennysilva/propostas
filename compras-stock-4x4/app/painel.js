/* Vistas comuns do painel. A interface de ensaio permite trocar de posto.
   O modo servidor só mostra os perfis devolvidos pela sessão autenticada. */
(function(){
'use strict';
const {esc,QU,dt,avisar,dialogo,fechar,obra,pedido,artigo,forn,livre,procurar,ensaio}=UI;
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const nomes=Repositorio.nomes;
let diaVisivel,aba='pedir',posto='oficina',filtro='',ocupado=false,consulta=0;
const fase=p=>p.fase==='encomendado'&&p.recebido>0?'Recebida em parte':Motor.fases[p.fase];
const fim=p=>['levantado','entregue','recusado'].includes(p.fase);
const visiveis=()=>UI.estado.pedidos.filter(p=>UI.ator.perfil!=='pedir'||p.autorId===UI.ator.id);
const visivel=ref=>{const p=pedido(ref);return !!p&&(UI.ator.perfil!=='pedir'||p.autorId===UI.ator.id);};
const comercial=()=>['compras','gerencia'].includes(UI.ator.perfil);
const concluir=p=>['entregue','levantado','disponivel'].includes(p.fase);
const atraso=p=>p.fase==='encomendado'&&p.prevista&&p.prevista<UI.hoje;
const emFalta=p=>Math.round((p.qtd-p.reservado-p.recebido)*1000)/1000;
const tinta=p=>concluir(p)?'ver':atraso(p)||['diferenca','recusado'].includes(p.fase)?'verm':'lar';
const selo=p=>'<span class="estado '+tinta(p)+'">'+esc(fase(p))+(atraso(p)?' · em atraso':'')+'</span>';
const semana=()=>new Date(UI.hoje+'T12:00:00').toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'});
function recordar(k,v){
  try{if(v===undefined)return sessionStorage.getItem('cs5-'+k); sessionStorage.setItem('cs5-'+k,v);}catch(e){return null;}
}
const tarefas={
  pedir:p=>p.fase==='disponivel'||p.fase==='stock',
  gerencia:p=>['autorizar','levantamento'].includes(p.fase)&&!(p.pergunta&&!p.resposta),
  armazem:p=>['stock','disponivel','chegou','conferido'].includes(p.fase)||(p.fase==='encomendado'&&p.seguimento?.length&&(!p.prevista||p.prevista<=UI.hoje)),
  compras:p=>['compras','cotacao','comparar','autorizado','diferenca','encomendado'].includes(p.fase)||p.fase==='autorizar'&&p.pergunta&&!p.resposta
};
function proximo(p){
  const a={
    stock:['armazem','Entregar o material e registar quem o levantou.'],
    levantamento:['gerencia','Decidir se o armazém pode entregar o material.'],
    compras:['compras','Pedir cotação a pelo menos cinco fornecedores.'],
    cotacao:['compras','Registar as respostas e comparar as propostas.'],
    comparar:['compras','Escolher e justificar a proposta.'],
    autorizar:p.pergunta&&!p.resposta?['compras','Responder à pergunta da Gerência.']:['gerencia','Autorizar, recusar ou pedir nova cotação.'],
    autorizado:['compras','Registar a nota de encomenda e o número do CentralGest.'],
    encomendado:p.seguimento?.length?['armazem','Registar a chegada quando receber o material. As Compras acompanham o que falta.']:['compras','Registar o primeiro contacto de seguimento para permitir a receção.'],
    chegou:['armazem','Conferir a quantidade, o estado e as características.'],
    conferido:['armazem','Validar a entrada e confirmar a prateleira.'],
    diferenca:['compras','Resolver a diferença com o fornecedor. O material fica fora do stock.'],
    disponivel:['armazem','Registar quem levantou o material para a obra.'],
    entregue:[null,'Pedido fechado após a saída para a obra.'],
    levantado:[null,'Pedido fechado após a saída para a obra.'],
    recusado:[null,'Pedido encerrado por recusa da Gerência.']
  }; return a[p.fase]||[null,'Sem ação disponível.'];
}
function linha(p){
  return `<div class="item"><div><h4>${esc(p.ref)} · ${QU(p.qtd,p.un)} · ${esc(p.material)}</h4><p class="det">Obra ${esc(p.obra)} · para ${dt(p.prazo)}${p.prevista&&!fim(p)?' · entrega prevista a '+dt(p.prevista):''}</p>${selo(p)}</div><div class="acoes"><button class="bt fino" data-ui="ficha" data-ref="${esc(p.ref)}">Ver percurso</button></div></div>`;
}
function trilho(p,classe=''){
  const rotulos=['Pedido','Stock visto','Em cotação','Por autorizar','Encomendado','Chegou','Conferido','Disponível','Levantado'];
  const n=({stock:1,levantamento:1,compras:1,cotacao:2,comparar:2,autorizar:3,autorizado:3,encomendado:4,chegou:5,conferido:6,diferenca:6,disponivel:7,entregue:9,levantado:9,recusado:3})[p.fase];
  if(p.fase==='compras')rotulos[2]='Por cotar';
  if(p.fase==='autorizado')rotulos[3]='Autorizado';
  if(p.fase==='recusado')rotulos[3]='Recusado';
  if(p.fase==='diferenca')rotulos[6]='Com diferença';
  if(p.fase==='levantamento')rotulos[1]='Por autorizar';
  if(p.compradoSem)rotulos[3]='Justificado';
  if(p.fase==='encomendado'&&p.recebido>0)rotulos[4]='Em parte';
  return '<ol class="'+classe+'">'+rotulos.map((s,i)=>{
    const saltar=!p.pc&&i>1&&i<8&&!(p.fase==='recusado'&&i===3);
    return '<li class="'+(saltar?'salto':i<n?'feito':i===n?'agora':'')+'"'+(i===n?' aria-current="step"':'')+'>'+s+(i===4&&p.fase==='encomendado'?'<small>'+prazo(p)+'</small>':'')+'</li>';
  }).join('')+'</ol>';
}
function prazo(p){
  if(!p.prevista)return 'Data por confirmar';
  const d=(Date.parse(p.prevista)-Date.parse(UI.hoje))/86400000;
  return d===0?'Chega hoje':d>0?(d===1?'Falta 1 dia':'Faltam '+d+' dias'):(d===-1?'1 dia de atraso':(-d)+' dias de atraso');
}
function percurso(){
  const p=pedido(UI.foco),el=$('#percurso');
  if(!p||!visivel(p.ref)){el.innerHTML='<div class="cab"><b>Percurso de um pedido</b><span>Escolha um pedido para ver o próximo passo.</span></div>';return;}
  el.innerHTML=`<div class="cab"><b>${esc(p.ref)} · ${QU(p.qtd,p.un)} · ${esc(p.material)}</b><span>Obra ${esc(p.obra)} · para ${dt(p.prazo)} · ${esc(fase(p))}</span><button data-ui="ficha" data-ref="${esc(p.ref)}" class="texto">Ver histórico</button></div>${trilho(p)}`;
}
function ficha(ref,novo=false){
  if(!visivel(ref))return;
  UI.foco=ref;percurso();
  const p=pedido(ref),[dest,passo]=proximo(p);
  const irPara=dest&&UI.perfis.includes(dest);
  dialogo(`<h3>${novo?'Pedido registado · ':''}${esc(p.ref)}</h3>
    <p><b>${QU(p.qtd,p.un)} · ${esc(p.material)}</b></p>
    <p>Obra ${esc(p.obra)} · ${esc(obra(p.obra)?.nome)} · ${dt(p.prazo)}</p>
    ${selo(p)}
    <dl class="kv"><dt>Pedido por</dt><dd>${esc(p.quem)}</dd>
    ${!fim(p)?'<dt>Reserva atual</dt><dd>'+QU(Math.round((p.reservado+p.recebido)*1000)/1000,p.un)+'</dd>':''}
    ${p.pc?'<dt>Compra</dt><dd>'+esc(p.pc)+'</dd>':''}
    ${p.ne?'<dt>Encomenda</dt><dd>'+esc(p.ne)+' · '+dt(p.prevista)+'</dd>':''}
    ${p.pc&&!fim(p)?'<dt>Por receber</dt><dd>'+QU(emFalta(p),p.un)+'</dd>':''}
    ${p.levantou?'<dt>Levantamento</dt><dd>'+esc(p.levantou)+'</dd>':''}
    </dl>
    ${p.foto && (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.foto)||/^\/api\/foto\/[a-f0-9]{64}\?perfil=(pedir|gerencia|compras|armazem)$/.test(p.foto))?'<details><summary>Fotografia do pedido</summary><img class="previa" alt="Material pedido" src="'+esc(p.foto)+'"></details>':''}
    <p class="nota">${dest?'<b>'+nomes[dest]+'</b> · ':''}${passo}</p>
    <div class="botoes">${irPara?'<button class="bt p" data-ui="ir" data-dest="'+dest+'" data-ref="'+esc(ref)+'">Abrir '+nomes[dest]+'</button>':''}<button class="bt" data-ui="fechar">Fechar</button></div>
    <h3 class="espaco">Histórico</h3>${UI.historico(ref)}`);
}
function indicadores(){
  const ps=visiveis();
  return [['Pedidos abertos','Abertos',ps.filter(p=>!fim(p))],['À espera do Luís','Luís',ps.filter(tarefas.gerencia)],['Encomendas em atraso','Atrasos',ps.filter(atraso)],['Receções com diferença','Diferenças',ps.filter(p=>p.fase==='diferenca')],['Stock abaixo do mínimo','Mínimos',UI.estado.artigos.filter(a=>a.minimo!=null&&livre(a.id)!=null&&livre(a.id)<a.minimo)]];
}
function mostrarKpi(i){
  const [nome,,lista]=indicadores()[i];
  dialogo(`<h3>${nome} · ${lista.length}</h3>${i===4?'<p class="dica">Conta o stock disponível, depois de descontar as reservas.</p>':''}<div class="fila">${lista.map(x=>i!==4?linha(x):'<div class="aviso"><b>'+esc(x.nome)+'</b><p>Disponível · '+QU(livre(x.id),x.un)+' · Mínimo · '+QU(x.minimo,x.un)+'</p></div>').join('')||'<p class="vazio">Sem registos para este indicador.</p>'}</div><div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>`);
}
function vObra(){
  const ps=visiveis(),obras=UI.estado.obras.filter(o=>ps.some(p=>p.obra===o.n));
  if(!obras.some(o=>o.n===filtro))filtro=pedido(UI.foco)?.obra||obras[0]?.n;
  const l=ps.filter(x=>x.obra===filtro);
  $('#v-obra').innerHTML=`<h2>Gestão de obra</h2><p class="lead">Consulte o percurso do material, a data de entrega e o que ainda está por receber.</p>
    <div class="botoes">${obras.map(o=>'<button class="bt '+(filtro===o.n?'p':'')+'" data-ui="obra" data-obra="'+esc(o.n)+'">'+esc(o.n)+' · '+esc(o.nome)+'</button>').join('')}</div>
    <div class="bloco ver espaco">${l.map(p=>`<div class="acomp"><div class="cima"><h4>${QU(p.qtd,p.un)} · ${esc(p.material)} · ${esc(p.ref)}</h4><span class="falta">${p.fase==='encomendado'?prazo(p):concluir(p)?'Completo':''}</span></div>${selo(p)}
    <p class="det">Pedido por ${esc(p.quem)} · prazo ${dt(p.prazo)}${p.ne?' · entrega prevista '+dt(p.prevista):''}${p.pc&&!fim(p)?' · por receber '+QU(emFalta(p),p.un):''}</p>
    ${trilho(p,'trilho')}<button class="bt fino" data-ui="ficha" data-ref="${esc(p.ref)}">Ver histórico</button></div>`).join('')||'<p class="vazio">Sem pedidos neste perfil.</p>'}</div>`;
}
function vRelatorio(){
  const e=UI.estado,ps=visiveis(),ab=ps.filter(x=>!fim(x)),dia=UI.hoje;
  const grupos=[['À espera da Gerência',tarefas.gerencia],['Nas Compras',p=>['compras','cotacao','comparar','autorizado'].includes(p.fase)||p.fase==='autorizar'&&p.pergunta&&!p.resposta],['Por chegar',p=>p.fase==='encomendado'&&!atraso(p)],['Em atraso',atraso],['Receções com diferença',p=>p.fase==='diferenca'],['No armazém',p=>['stock','chegou','conferido','disponivel'].includes(p.fase)]];
  const pct=n=>n==null?'Por confirmar':'<span class="barra '+(n<80?'baixo':'')+'"><i style="width:'+Math.min(100,Number(n))+'%"></i></span>'+esc(n)+' %';
  const reg=e.relatorios.find(x=>x.dia===dia);
  const est=e.fornecedores.map(f=>{const s=Motor.estatistica(e,f.id);return '<tr><td><b>'+esc(f.nome)+'</b></td><td data-r="Receções" class="n">'+(s?esc(s.n):'Sem avaliações')+'</td>'+['prazo','qtd','preco','carac'].map((k,i)=>'<td data-r="'+['Prazo','Quantidade','Preço','Características'][i]+'">'+(s?pct(s[k]):'—')+'</td>').join('')+'</tr>';}).join('');
  $('#v-relatorio').innerHTML=`<h2>Relatório diário e estatística</h2><p class="lead">Ponto de situação de ${semana()}. ${UI.ator.perfil==='pedir'?'Apenas os pedidos deste posto.':'As receções completas atualizam a avaliação do fornecedor.'}</p>
    <div class="duas"><div class="bloco"><h3>Relatório de ${dt(dia)}</h3>
    <p class="dica">${ab.length} em aberto · ${ab.filter(atraso).length} em atraso · ${ab.filter(p=>p.fase==='diferenca').length} com diferença</p>
    <div class="relatorio">${grupos.map(([titulo,fn])=>{const l=ab.filter(fn);return '<h4>'+titulo+' · '+l.length+'</h4>'+(l.length?'<ul>'+l.map(p=>'<li><button class="texto" data-ui="ficha" data-ref="'+esc(p.ref)+'">'+esc(p.ref)+'</button> · '+esc(p.material)+' · obra '+esc(p.obra)+' · '+esc(fase(p))+(p.fase==='encomendado'?' · '+prazo(p):'')+'</li>').join('')+'</ul>':'');}).join('')}</div>
    ${comercial()?'<div class="botoes"><button class="bt p" data-ui="relatorio">'+(reg?'Atualizar o relatório':'Guardar o relatório')+'</button></div><p class="dica">'+(reg?'Guardado em '+dt(reg.quando)+'. ':'')+'Sem envio externo.</p><details><summary>Relatórios guardados</summary>'+e.relatorios.slice().reverse().map(r=>'<details><summary>'+dt(r.dia)+' · '+esc(r.texto)+'</summary>'+r.linhas.map(x=>'<p>'+esc(x.ref)+' · '+esc(x.material)+' · '+esc(Motor.fases[x.fase])+'</p>').join('')+'</details>').join('')+'</details>':''}</div>
    <div class="bloco ver">${comercial()?`<h3>Estatística por fornecedor</h3><p class="dica">O preço só conta quando há confirmação. Os critérios sem dados ficam por confirmar.</p>
      <div class="tab-wrap"><table class="ficha" id="tab-est"><thead><tr><th>Fornecedor</th><th>Receções</th><th>Prazo</th><th>Quant.</th><th>Preço</th><th>Caract.</th></tr></thead><tbody>${est}</tbody></table></div>
      <h3 class="espaco">Lembretes preparados</h3><div class="fila">${(e.lembretes||[]).slice().reverse().map(x=>'<div class="aviso"><time>'+dt(x.quando)+' · '+esc(forn(x.f)?.nome)+'</time><p>'+esc(x.texto)+'</p></div>').join('')||'<p class="vazio">Sem lembretes.</p>'}</div>`:''}
      <h3 class="${comercial()?'espaco':''}">Registo de atividade</h3>
      <div class="fila">${e.eventos.filter(x=>x.ref?visivel(x.ref):comercial()).slice().reverse().map(x=>'<div class="aviso"><time>'+esc(dt(x.quando))+' · '+esc(x.autor)+' · '+esc(x.ref)+'</time><p>'+esc(x.texto)+'</p></div>').join('')}</div></div></div>`;
}
function pesquisar(){
  const q=$('#busca').value.trim(),alvo=$('#busca-res');
  alvo.hidden=!q;if(!q)return;
  const grupo=(titulo,itens,render)=>itens.length?'<h4>'+titulo+'</h4>'+itens.map(({x,r})=>render(x,r)).join(''):'';
  const p=procurar(q,visiveis(),x=>[x.ref,x.pc,x.ne,x.obra,x.material].filter(Boolean).join(' '));
  const a=procurar(q,UI.estado.artigos,x=>x.nome+' '+x.id+' '+(x.chaves||''));
  const o=procurar(q,UI.estado.obras,x=>x.n+' '+x.nome+' '+(x.cliente||''));
  const f=comercial()?procurar(q,UI.estado.fornecedores,x=>x.nome+' '+x.id+' '+(x.tipos||[]).join(' ')):[];
  alvo.innerHTML=grupo('Materiais',a,(x,r)=>`<button data-ui="material" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${r.como?esc(r.como)+' · ':''}Disponível · ${QU(livre(x.id),x.un)}</span></button>`)+
    grupo('Pedidos',p,x=>`<button data-ui="ficha" data-ref="${esc(x.ref)}"><b>${esc(x.ref)} · ${esc(x.material)}</b><span>${esc(fase(x))} · ${esc(x.obra)}</span></button>`)+
    grupo('Obras',o,x=>`<button data-ui="projeto" data-id="${esc(x.n)}"><b>${esc(x.n)} · ${esc(x.nome)}</b><span>${x.aberta?'Obra aberta':'Encerrada'}</span></button>`)+
    grupo('Fornecedores',f,x=>`<button data-ui="fornecedor" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${x.habitual?'Habitual':'Novo'}</span></button>`)||'<p class="nada">Sem resultados. Experimente o código ou outra designação.</p>';
}
function pesquisarFicha(tipo,id){
  const a=tipo==='material'?artigo(id):null,o=tipo==='projeto'?obra(id):null,f=tipo==='fornecedor'?forn(id):null;
  if(!a&&!o&&!f)return;
  if(aba==='pedir'&&(a||o?.aberta)){UI.selecionar(a?'mat':'obra',id);$(a?'#f-qtd':'#f-mat').focus();return;}
  const ps=visiveis().filter(p=>a?p.artigoId===id:o?p.obra===id:p.cotacoes.some(x=>x.f===id));
  dialogo('<h3>'+esc((a||o||f).nome)+'</h3>'+(a?'<p>Disponível · '+QU(livre(a.id),a.un)+' · '+esc(a.loc||'Prateleira por confirmar')+'</p>':'')+(o?'<p>'+(o.aberta?'Aberta':'Encerrada')+'</p>':'')+
    (ps.map(linha).join('')||'<p class="vazio">Sem pedidos neste perfil.</p>')+'<div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>');
}
const avisos=()=>UI.estado.avisos.filter(x=>x.para.includes(UI.ator.perfil)&&(!x.ref||visivel(x.ref)));
function atualizarSino(abrir){
  const lista=avisos(),k='avisos-'+UI.ator.id+'-'+UI.ator.perfil;
  if(abrir){
    $('#gaveta-corpo').innerHTML=lista.slice().reverse().map(x=>`<div class="aviso"><time>${dt(x.quando)}</time><p>${esc(x.texto)}</p>${x.ref?'<button class="bt fino" data-ui="ficha" data-ref="'+esc(x.ref)+'">Ver pedido</button>':''}</div>`).join('')||'<p class="vazio">Sem avisos neste perfil.</p>';
    $('#gaveta').hidden=false;$('#gaveta-fechar').focus();recordar(k,lista.length);
  }
  $('#sino-n').textContent=Math.max(0,lista.length-(Number(recordar(k))||0));
}
function estadoRede(m){
  const el=$('#ligacao');el.hidden=!m;
  el.innerHTML=m?esc(m)+' <button class="bt fino" data-ui="actualizar">Atualizar</button>':'';
}
function render(){
  diaVisivel=UI.hoje;
  const {ator,perfis}=UI;
  const ps=visiveis();
  if(!visivel(UI.foco))UI.foco=(ps.find(tarefas[ator.perfil])||ps[ps.length-1])?.ref;
  recordar('aba',aba);recordar('foco',UI.foco||'');recordar('perfil',ator.perfil);recordar('posto',posto);
  $('#modo').innerHTML=`<span><b>${ensaio?'Ensaio · dados fictícios':'Servidor de ensaio'}</b> · ${ensaio?'Neste aparelho. ':''}Sem envios.</span><span class="data-hoje">${semana()}</span>
    ${ensaio&&ator.perfil==='pedir'?`<label class="posto">Posto <select id="posto" aria-label="Quem pede"><option value="oficina">Oficina 01</option><option value="obra" ${posto==='obra'?'selected':''}>Obra 01</option></select></label>`:'<b>'+esc(ator.nome)+'</b>'}
    <button class="texto ouvir" data-ui="ouvir">Ouvir</button>`;
  $$('.abas button').forEach(b=>{
    const v=b.dataset.aba;
    b.hidden=!!nomes[v]&&!perfis.includes(v); b.setAttribute('aria-selected',v===aba?'true':'false');
    const l=ensaio?(v==='pedir'?UI.estado.pedidos.filter(p=>p.autorId===Dados.postos[posto].id):UI.estado.pedidos):ps;
    b.querySelector('i').textContent=tarefas[v]?l.filter(tarefas[v]).length||'':'';
  });
  $('#resumo').innerHTML=indicadores().map(([nome,curto,registos],i)=>`<button class="${i>1&&registos.length?'alertar':''}" data-ui="kpi" data-ind="${i}" aria-label="${nome} · ${registos.length}"><b>${registos.length}</b><span class="lg">${nome}</span><span class="ct">${curto}</span></button>`).join('');
  atualizarSino(false);percurso();
  $$('.vista').forEach(el=>{el.hidden=el.id!=='v-'+aba;if(el.hidden)el.innerHTML='';});
  ({pedir:window.vPedir,compras:window.vCompras,armazem:window.vArmazem,gerencia:window.vGerencia,obra:vObra,relatorio:vRelatorio})[aba]();
  document.body.dataset.pronto='1';
  document.querySelector('label[for="busca"]').textContent=comercial()?'Procurar material, obra, pedido ou fornecedor':'Procurar material, obra ou pedido';
}
function focar(ref){if(visivel(ref)){UI.foco=ref;render();}}
async function ir(dest,ref,atualizar=false){
  if(ocupado)return;
  if(![...UI.perfis,'obra','relatorio'].includes(dest))return avisar('O perfil atual não tem acesso a este ecrã.',true);
  const perfil=nomes[dest]?dest:UI.ator.perfil;
  const id=++consulta;
  try{
    if(atualizar||perfil!==UI.ator.perfil||!ensaio){
      const dados=await Repositorio.ler(perfil,posto);if(id!==consulta)return;
      Object.assign(UI,dados);estadoRede('');
    }
    fechar();$('#gaveta').hidden=true;$('#busca-res').hidden=true;
    if(ref) UI.foco=ref;
    else if(tarefas[dest]&&!atualizar) {
      const tarefa=tarefas[dest],ativo=pedido(UI.foco);
      if(!ativo||!tarefa(ativo))UI.foco=visiveis().find(tarefa)?.ref||UI.foco;
    }
    if(dest==='obra')filtro=pedido(UI.foco)?.obra;
    aba=dest;render();
    if(!atualizar) window.scrollTo(0,0);
  }catch(e){if(!ensaio&&[401,403].includes(e.codigo))bloquear(e.message);else avisar(e.message,true);}
}
function bloquear(t){
  UI.estado=null;fechar();$('#gaveta').hidden=true;
  for(const s of ['.abas','#resumo','#percurso','main','.topo','#gaveta','footer'])$(s).hidden=true;
  $('#modo').textContent='Não foi possível abrir o painel. '+t+' Recarregue a página para tentar novamente.';
}
async function executar(tipo,ref,campos={}){
  if(ocupado||!UI.estado)return false;
  ocupado=true;consulta++;
  try{
    const cmd={...campos,tipo,ref:ref||null,chave:Repositorio.chave()};
    const novo=await Repositorio.gravar(UI.ator,UI.estado.versao,cmd);
    Object.assign(UI,novo);
    if(ref)UI.foco=ref;
    if(tipo==='pedir')UI.foco=UI.estado.pedidos[UI.estado.pedidos.length-1].ref;
    fechar();estadoRede('');render();
    if(tipo!=='pedir')avisar('Registo guardado'+(ref?' · '+ref:'')+'.');
    return true;
  }catch(e){
    if(e.codigo===409){estadoRede(e.message);fechar();}
    if(!ensaio&&[401,403].includes(e.codigo))bloquear(e.message);
    avisar(e.message,true);return false;
  }finally{ocupado=false;}
}
Object.assign(UI,{visiveis,fim,linha,ir,focar,ficha,executar});
function ouvir(b){
  if(!window.speechSynthesis)return avisar('A leitura em voz alta não está disponível neste aparelho.',true);
  if(speechSynthesis.speaking){speechSynthesis.cancel();b.textContent='Ouvir';return;}
  const voz=speechSynthesis.getVoices().find(v=>/^pt[-_]PT$/i.test(v.lang)&&v.localService);
  if(!voz)return avisar('Não há uma voz local de português de Portugal neste aparelho.',true);
  const falas=[$('#v-'+aba+' h2').textContent,...indicadores().map(([t,,l])=>t+', '+l.length),...visiveis().filter(tarefas[UI.ator.perfil]).map(p=>'Obra '+p.obra+'. '+p.material+'. '+proximo(p)[1])];
  const u=new SpeechSynthesisUtterance(falas.join('. '));u.voice=voz;u.lang='pt-PT';
  u.onend=u.onerror=()=>b.textContent='Ouvir';b.textContent='Parar';speechSynthesis.speak(u);
}
UI.ditar=async(campo,fn)=>{
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const falha=()=>{avisar('Ditado local em português de Portugal indisponível. Pode escrever a frase ou usar o ditado do teclado.',true);campo.focus();};
  if(!R||!('processLocally' in R.prototype))return falha();
  try{
    if(!R.available||await R.available({langs:['pt-PT'],processLocally:true})!=='available')return falha();
    const r=new R();r.lang='pt-PT';r.processLocally=true;
    r.onresult=e=>{if(campo.isConnected)fn(e.results[0][0].transcript);};
    r.onerror=falha;r.onend=()=>$('#bt-falar')?.setAttribute('aria-pressed','false');
    $('#bt-falar').setAttribute('aria-pressed','true');r.start();
  }catch(e){falha();}
};
let instalar;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;});
function instalarApp(){
  if(instalar){instalar.prompt();instalar=null;return;}
  dialogo('<h3>Instalar no telemóvel</h3>'+(location.protocol==='file:'?'<p class="nota lar">Abriu o ficheiro diretamente. Para instalar, abra a aplicação num endereço HTTPS protegido.</p>':'')+'<p class="aviso">No iPhone, abra a página no Safari, toque em Partilhar e escolha «Adicionar ao ecrã principal».</p><p class="aviso">No Android, abra o menu do navegador e escolha «Instalar aplicação» ou «Adicionar ao ecrã principal».</p><p class="aviso">Os dados locais pertencem a este navegador e endereço. A instalação pode usar armazenamento próprio.</p><button class="bt" data-ui="fechar">Fechar</button>');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#gaveta').hidden=true;$('#busca-res').hidden=true;}});
$('#busca').addEventListener('input',pesquisar);
$('#sino').onclick=()=>atualizarSino(true);
$('#gaveta-fechar').onclick=()=>{$('#gaveta').hidden=true;$('#sino').focus();};
document.addEventListener('change',e=>{if(e.target.id==='posto'){posto=e.target.value;UI.foco=null;ir(aba,null,true);}});
document.addEventListener('click',e=>{
  const nav=e.target.closest('.abas button');
  if(nav){
    if(nav.dataset.aba!==aba)return ir(nav.dataset.aba);
    return $('#v-'+aba).scrollIntoView({block:'start'});
  }
  if(!e.target.closest('.busca'))$('#busca-res').hidden=true;
  if(e.target.id==='veu')return fechar();
  const b=e.target.closest('[data-ui]');if(!b)return;
  const d=b.dataset;
  if(b.closest('#busca-res')){$('#busca-res').hidden=true;$('#busca').value='';}
  switch(d.ui){
    case 'fechar':return fechar();
    case 'actualizar':return ir(aba,null,true);
    case 'ir':return ir(d.dest,d.ref);
    case 'obra':filtro=d.obra;return vObra();
    case 'kpi':return mostrarKpi(+d.ind);
    case 'ficha':$('#gaveta').hidden=true;return ficha(d.ref);
    case 'projeto':case 'material':case 'fornecedor':return pesquisarFicha(d.ui,d.id);
    case 'relatorio':return executar('relatorio',null);
    case 'instalar':return instalarApp();
    case 'ouvir':return ouvir(b);
  }
});
(async()=>{
  try{
    posto=recordar('posto')==='obra'?'obra':'oficina';
    const perfil=ensaio&&nomes[recordar('perfil')]?recordar('perfil'):null;
    Object.assign(UI,await Repositorio.ler(perfil,posto));
    aba=[...UI.perfis,'obra','relatorio'].includes(recordar('aba'))&&ensaio?recordar('aba'):UI.ator.perfil;
    UI.foco=recordar('foco');render();
    Repositorio.vigiar(v=>{if(UI.estado&&v>UI.estado.versao)estadoRede('Há alterações noutro separador. Atualize antes de continuar.');});
    if(ensaio&&location.protocol!=='file:'&&window.isSecureContext&&'serviceWorker' in navigator)
      navigator.serviceWorker.register('./sw.js').catch(()=>estadoRede('O painel funciona, mas ainda não ficou disponível sem rede.'));
    function verificarDia(){
      if(UI.estado&&diaVisivel!==UI.hoje)estadoRede('Começou um novo dia. Atualize os indicadores e a fila.');
    }
    setInterval(verificarDia,60000);
    document.addEventListener('visibilitychange',()=>{
      verificarDia();
      if(!document.hidden&&UI.estado&&!ocupado) {
        const atual=UI.ator.perfil;
        Repositorio.ler(atual,posto).then(d=>{
          if(UI.estado&&d.estado.versao>UI.estado.versao)estadoRede('Há novos registos no painel.');
        }).catch(e=>{if([401,403].includes(e.codigo))bloquear(e.message);else estadoRede(e.message);});
      }
    });
  }catch(e){console.error(e);bloquear(e.message);}
})();
})();
