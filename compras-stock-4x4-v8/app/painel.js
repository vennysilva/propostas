/* Painel v8.1 · estrutura comum: navegação, lista e ficha lado a lado, pedido selecionado.
   O pedido selecionado só muda quando a pessoa escolhe outro. Mudar de perfil nunca o altera.
   A troca livre de perfis serve o ensaio local. O modo servidor só mostra os perfis da sessão. */
(function(){
'use strict';
const {esc,QU,dt,avisar,dialogo,fechar,obra,pedido,artigo,forn,livre,procurar,ensaio}=UI;
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const nomes=Repositorio.nomes;
const TITULOS={testar:'Como testar',pedir:'Quem pede',compras:'Compras',gerencia:'Gerência',armazem:'Armazém',obra:'Gestão de obra',relatorio:'Estatística'};
const ARTIGO_DE={pedir:'em Quem pede',compras:'nas Compras',gerencia:'na Gerência',armazem:'no Armazém'};
const COM={pedir:'com quem pediu',compras:'com as Compras',gerencia:'com a Gerência',armazem:'com o Armazém'};
let diaVisivel,aba='testar',posto='oficina',filtroObra='',ocupado=false,consulta=0,modoPedir='novo',maisEventos=10;
const fase=p=>p.fase==='encomendado'&&p.recebido>0?'Recebida em parte':Motor.fases[p.fase];
const fim=p=>['levantado','entregue','recusado'].includes(p.fase);
const meu=p=>p.autorId===(ensaio?Dados.postos[posto].id:UI.ator.id);
const visiveis=()=>UI.estado.pedidos.filter(p=>aba!=='pedir'&&(ensaio||UI.ator.perfil!=='pedir')||meu(p));
const visivel=ref=>{const p=pedido(ref);return !!p&&visiveis().includes(p);};
const comercial=()=>['compras','gerencia','relatorio'].includes(aba)&&['compras','gerencia'].includes(UI.ator.perfil);
const concluir=p=>['entregue','levantado','disponivel'].includes(p.fase);
const atraso=p=>p.fase==='encomendado'&&p.prevista&&p.prevista<UI.hoje;
const emFalta=p=>Math.round((p.qtd-p.reservado-p.recebido)*1000)/1000;
const tinta=p=>concluir(p)?'ver':atraso(p)||['diferenca','recusado'].includes(p.fase)?'verm':'lar';
const selo=p=>'<span class="estado '+tinta(p)+'">'+esc(fase(p))+(atraso(p)?' · em atraso':'')+'</span>';
const semana=()=>new Date(UI.hoje+'T12:00:00').toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'});
// Nas Compras e na Gerência fala-se sempre da quantidade a comprar. Nos outros perfis, da quantidade pedida.
const aComprar=p=>Math.round((p.qtd-p.reservado)*1000)/1000;
const qtdVista=p=>p.pc&&['compras','gerencia'].includes(aba)?aComprar(p):p.qtd;
const quantidadeVisivel=p=>aba==='compras'?UI.quantidadePedido(p):QU(qtdVista(p),p.un);
const folga=()=>(matchMedia('(min-width:900px)').matches?64:0)+($('#guia').hidden?0:$('#guia').offsetHeight)+12;
const concordancia=p=>['placa','folha','lata','barra','caixa','un'].includes(p.un)?(p.reservado===1?'reservada':'reservadas'):(p.reservado===1?'reservado':'reservados');
const chapa=(n,extra='')=>'<span class="chapa '+extra+'">'+esc(n)+'</span>';
function recordar(k,v){
  try{if(v===undefined)return sessionStorage.getItem('cs81-'+k); sessionStorage.setItem('cs81-'+k,v);}catch(e){return null;}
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
    autorizar:p.pergunta&&!p.resposta?['compras','Responder à pergunta da Gerência.']:['gerencia','Autorizar, recusar ou pedir outra cotação.'],
    autorizado:['compras','Emitir a nota de encomenda com o número do CentralGest.'],
    encomendado:p.seguimento?.length?['armazem','Registar a chegada quando o material for entregue.']:['compras','Registar o primeiro contacto de seguimento. Sem ele, o armazém não pode registar a chegada.'],
    chegou:['armazem','Conferir a quantidade, o estado e as características.'],
    conferido:['armazem','Validar a entrada e confirmar a prateleira.'],
    diferenca:['compras','Resolver a diferença com o fornecedor. O material fica fora do stock.'],
    disponivel:['armazem','Registar quem levantou o material para a obra.'],
    entregue:[null,'Pedido fechado. O material saiu para a obra.'],
    levantado:[null,'Pedido fechado. O material saiu para a obra.'],
    recusado:[null,'Pedido encerrado por recusa da Gerência.']
  }; return a[p.fase]||[null,'Sem ação disponível.'];
}
// Uma linha de pedido. O número da obra vem sempre primeiro, em destaque.
// Uma linha de pedido: a obra, o que é, o estado e um só facto (o que decide naquele perfil).
const dcurta=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'por confirmar';
function linhaP(p,facto){
  return `<button type="button" class="lp${p.ref===UI.foco?' sel':''}" data-ui="sel" data-ref="${esc(p.ref)}" aria-pressed="${p.ref===UI.foco}">
    ${chapa(p.obra)}<span class="lp-c"><b>${quantidadeVisivel(p)} · ${esc(p.material)}</b>
    <span class="lp-s">${selo(p)}<small>${facto===undefined?'para '+dcurta(p.prazo):facto}</small></span></span></button>`;
}
// Um grupo vazio mostra só o título com o zero: não ocupa mais do que uma linha.
function grupo(titulo,lista,vazio,render=linhaP){
  return `<section class="grupo${lista.length?'':' vazia'}"><h3>${titulo} <i>${lista.length}</i></h3>${lista.map(x=>render(x)).join('')}</section>`;
}
// Cabeça da ficha: a obra, o que é, o estado e a data. As referências e quem pediu ficam em «Dados do pedido».
function cabeca(p){
  const o=obra(p.obra),compra=p.pc&&p.reservado>0&&['compras','gerencia'].includes(aba);
  return `<header class="fc"><button type="button" class="texto so-estreito" data-ui="lista">‹ Voltar à lista</button>
    <p class="fc-obra">Obra <strong>${esc(p.obra)}</strong> <span>${esc(o?.nome||'')}${o?.interna?' · despesa interna':''}</span></p>
    <h2>${quantidadeVisivel(p)} · ${esc(p.material)}</h2>
    ${compra&&aba==='compras'?'<p class="reserva">'+QU(p.reservado,p.un)+' já '+concordancia(p)+' do stock.</p>':compra?'<p class="reserva">Pedido de '+QU(p.qtd,p.un)+': '+QU(p.reservado,p.un)+' já '+concordancia(p)+' do stock, '+QU(aComprar(p),p.un)+' a comprar.</p>':''}
    <p class="fc-estado">${selo(p)}<span>precisa para ${dt(p.prazo)}</span></p></header>`;
}
// Quando o passo seguinte é de outro perfil, a ficha diz de quem é e dá o caminho direto.
function espera(p,texto){
  const [dest,passo]=proximo(p);
  if(!dest)return `<div class="espera fechado"><p><b>${esc(passo)}</b>${p.levantou?' Levantou: '+esc(p.levantou)+'.':''}${p.fase==='recusado'&&p.motivo&&comercial()?' Motivo: '+esc(p.motivo):''}</p></div>`;
  const pode=dest!==aba&&UI.perfis.includes(dest);
  return `<div class="espera"><p><b>Agora está ${COM[dest]}.</b> ${esc(texto||passo)}</p>
    ${pode?'<button type="button" class="bt" data-ui="ir" data-dest="'+dest+'" data-ref="'+esc(p.ref)+'">Abrir '+ARTIGO_DE[dest]+'</button>':''}</div>`;
}
function trilho(p,comDatas=false){
  const futuros=['Pedido','Stock','Cotação','Autorização','Encomenda','Chegada','Conferência','Entrada em stock','Levantamento'];
  const feitos=['Pedido','Stock visto','Cotado',p.compradoSem?'Compra direta':'Autorizado','Encomendado','Chegou','Conferido','Deu entrada','Levantado'];
  const agora={stock:[8,'Por levantar'],levantamento:[8,'Levantamento por autorizar'],compras:[2,'Por cotar'],cotacao:[2,'Em cotação'],comparar:[2,'A comparar'],
    autorizar:[3,'Por autorizar'],autorizado:[4,'Por encomendar'],encomendado:[5,p.recebido>0?'Recebido em parte':'Por chegar'],chegou:[6,'Por conferir'],
    conferido:[7,'Por validar'],diferenca:[6,'Com diferença'],disponivel:[8,'Por levantar'],entregue:[9,''],levantado:[9,''],recusado:[p.pc?3:8,'Recusado']}[p.fase]||[0,''];
  const [n,rotulo]=agora;
  // A hora é a do último registo efetivo de cada etapa, mesmo após uma nova consulta.
  const tipos=['pedir','verificarStock','comparar',p.compradoSem?'propor':'autorizar','encomendar','chegou','conferir','validar','entregar'];
  const registos=comDatas?UI.estado.eventos.filter(x=>x.ref===p.ref):[];
  function dataDaEtapa(i){
    if(!comDatas)return '';
    const tipo=i===n&&p.fase==='recusado'?'recusar':tipos[i];
    const x=registos.findLast(e=>e.tipo===tipo);
    if(!x||!x.quando)return '';
    const [dia,hora]=dt(x.quando).split(/,?\s+/);
    return '<time datetime="'+esc(x.quando)+'">'+esc(dia)+'<b>'+esc(hora)+'</b></time><span>'+esc(nomes[x.perfil]||x.autor)+'</span>';
  }
  return '<ol class="trilho">'+futuros.map((s,i)=>{
    const salto=!p.pc&&i>1&&i<8;
    const cls=salto?'salto':i<n?'feito':i===n?(p.fase==='recusado'?'agora nao':'agora'):'';
    const t=salto?s:i<n?feitos[i]:i===n?rotulo:s;
    const data=!salto&&(i<n||i===n&&p.fase==='recusado')?dataDaEtapa(i):'';
    return '<li class="'+cls+'"'+(i===n?' aria-current="step"':'')+'>'+esc(t)+data+(i===5&&p.fase==='encomendado'?'<small>'+prazo(p)+'</small>':'')+'</li>';
  }).join('')+'</ol>';
}
function prazo(p){
  if(!p.prevista)return 'Data por confirmar';
  const d=Math.round((Date.parse(p.prevista)-Date.parse(UI.hoje))/86400000);
  return d===0?'Chega hoje':d>0?(d===1?'Falta 1 dia':'Faltam '+d+' dias'):(d===-1?'1 dia de atraso':(-d)+' dias de atraso');
}
function apedido(p){
  const mostrar=true;
  const linha=mostrar?`<section class="cronologia"><h3>Percurso do pedido</h3>${trilho(p,true)}</section>`:'';
  return linha+`<details class="mais historico-pedido"><summary><span class="nome-percurso">Percurso e histórico</span><span class="nome-historico">Histórico completo</span></summary>${trilho(p)}${UI.historico(p.ref)}</details>`;
}
function dadosPedido(p){
  return `<details class="mais"><summary>Dados do pedido</summary><dl class="kv"><dt>Referências</dt><dd>${[p.ref,p.pc,p.ne].filter(Boolean).map(x=>'<span class="nq">'+esc(x)+'</span>').join(' · ')}</dd>
    <dt>Pedido por</dt><dd>${esc(p.quem)}</dd><dt>Pedido</dt><dd>${QU(p.qtd,p.un)}</dd>
    ${!fim(p)?'<dt>Reservado</dt><dd>'+QU(Math.round((p.reservado+p.recebido)*1000)/1000,p.un)+' de '+QU(p.qtd,p.un)+'</dd>':''}
    ${p.ne?'<dt>Encomenda</dt><dd>'+esc(p.ne)+' · entrega '+dt(p.prevista)+'</dd>':''}
    ${p.pc&&!fim(p)?'<dt>Por receber</dt><dd>'+QU(emFalta(p),p.un)+'</dd>':''}
    ${p.levantou?'<dt>Levantou</dt><dd>'+esc(p.levantou)+'</dd>':''}
    ${p.notas?'<dt>Notas</dt><dd>'+esc(p.notas)+'</dd>':''}</dl>
    ${p.foto&&(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.foto)||/^\/api\/foto\/[a-f0-9]{64}\?perfil=(pedir|gerencia|compras|armazem)$/.test(p.foto))?'<img class="previa" alt="Material pedido" src="'+esc(p.foto)+'">':''}</details>`;
}
// Ficha de consulta, usada em Quem pede e nas janelas de consulta.
function fichaLeitura(p,novo){
  return cabeca(p)+(novo?`<p class="feito-agora"><b>Pedido registado para a obra ${esc(p.obra)}.</b> ${QU(p.qtd,p.un)} · ${esc(p.material)}.</p>`:'')+espera(p)+dadosPedido(p)+apedido(p);
}
function ficha(ref){
  const p=pedido(ref);if(!p)return;
  selecionar(ref,false);
  dialogo(fichaLeitura(p).replace('<button type="button" class="texto so-estreito" data-ui="lista">‹ Voltar à lista</button>','')+'<div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>');
}
// A lista à esquerda e a ficha à direita. No telemóvel vê-se uma de cada vez.
function mestre(alvo,titulo,lead,lista,fichaHtml,vazio){
  alvo.innerHTML=`<div class="mestre"><div class="lista"><h1>${titulo}</h1>${lead?'<p class="lead">'+lead+'</p>':''}${lista}</div>
    <div class="fichap" id="ficha-${aba}" tabindex="-1">${fichaHtml||'<button type="button" class="texto so-estreito" data-ui="lista">‹ Voltar à lista</button><p class="vazio grande">'+(vazio||'Escolha um pedido da lista.')+'</p>'}</div></div>`;
}
function indicadores(){
  const ps=UI.estado.pedidos;
  return [['Pedidos abertos',ps.filter(p=>!fim(p))],['À espera do Luís',ps.filter(tarefas.gerencia)],['Encomendas em atraso',ps.filter(atraso)],['Receções com diferença',ps.filter(p=>p.fase==='diferenca')],['Artigos abaixo do mínimo',UI.estado.artigos.filter(a=>a.minimo!=null&&livre(a.id)!=null&&livre(a.id)<a.minimo)]];
}
function mostrarKpi(i){
  const [nome,lista]=indicadores()[i];
  dialogo(`<h3>${nome} · ${lista.length}</h3>${i===4?'<p class="dica">Conta o stock disponível, depois de descontar as reservas.</p>':''}<div class="fila">${lista.map(x=>i!==4?linhaP(x):'<div class="aviso"><b>'+esc(x.nome)+'</b><p>Disponível · '+QU(livre(x.id),x.un)+' · Mínimo · '+QU(x.minimo,x.un)+'</p></div>').join('')||'<p class="vazio">Sem registos.</p>'}</div><div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>`);
}
function vObra(){
  const ps=UI.estado.pedidos,obras=UI.estado.obras.filter(o=>ps.some(p=>p.obra===o.n));
  if(!obras.some(o=>o.n===filtroObra))filtroObra=pedido(UI.foco)?.obra||obras[0]?.n;
  const l=ps.filter(x=>x.obra===filtroObra),o=obra(filtroObra);
  const semNota=l.filter(p=>['compras','cotacao','comparar','autorizar','autorizado','levantamento'].includes(p.fase));
  const previstas=l.filter(p=>['encomendado','chegou','conferido','diferenca'].includes(p.fase)).sort((a,b)=>(a.prevista||'9').localeCompare(b.prevista||'9'));
  const prontos=l.filter(p=>['stock','disponivel'].includes(p.fase)),fechados=l.filter(fim);
  const facto=p=>p.fase==='recusado'?'recusado pela Gerência':fim(p)?'levantou '+esc(p.levantou||'por confirmar'):['stock','disponivel'].includes(p.fase)?((p.rececoes.at(-1)?.validadaEm?'entrada em '+dcurta(Motor.hoje(p.rececoes.at(-1).validadaEm))+' · ':'')+'prateleira <span class="nq">'+esc(p.rececoes.at(-1)?.loc||artigo(p.artigoId)?.loc||'por confirmar')+'</span>'):p.ne?'entrega '+dcurta(p.prevista)+(p.fase==='encomendado'?' · '+prazo(p):'')+' · '+UI.porReceber(emFalta(p),p.un):
    p.pc?UI.porReceber(emFalta(p),p.un)+(p.reservado>0?' ('+QU(p.reservado,p.un)+' já no stock)':'')+' · precisa para '+dcurta(p.prazo):'precisa para '+dcurta(p.prazo);
  const item=p=>`<div class="acomp${p.ref===UI.foco?' sel':''}"><button type="button" class="lp plana${p.ref===UI.foco?' sel':''}" data-ui="sel" data-ref="${esc(p.ref)}" aria-pressed="${p.ref===UI.foco}">
      <span class="lp-c"><b>${QU(p.qtd,p.un)} · ${esc(p.material)}</b><span class="lp-s">${selo(p)}<small>${facto(p)}</small></span></span></button>
      <details class="mais"><summary>Percurso</summary><p class="det">${esc(p.ref)} · pedido por ${esc(p.quem)} · precisa para ${dt(p.prazo)}</p>${trilho(p)}<button type="button" class="texto" data-ui="ficha" data-ref="${esc(p.ref)}">Ver histórico</button></details></div>`;
  const bloco=(t,lista)=>`<section class="grupo${lista.length?'':' vazia'}"><h3>${t} <i>${lista.length}</i></h3>${lista.map(item).join('')}</section>`;
  const linhaObra=x=>{const lx=ps.filter(p=>p.obra===x.n),falta=lx.filter(p=>!fim(p)&&!['stock','disponivel'].includes(p.fase)).length;
    return `<button type="button" class="lp${x.n===filtroObra?' sel':''}" data-ui="obra" data-obra="${esc(x.n)}" aria-pressed="${x.n===filtroObra}">${chapa(x.n)}<span class="lp-c"><b>${esc(x.nome)}</b><span class="lp-s"><small>${falta===1?'1 material em falta':falta+' materiais em falta'}</small></span></span></button>`;};
  mestre($('#v-obra'),'Gestão de obra','',
    grupo('Obras com pedidos',obras,'Ainda não há pedidos.',linhaObra),
    o?`<header class="fc"><button type="button" class="texto so-estreito" data-ui="lista">‹ Voltar às obras</button>
      <p class="fc-obra">Obra <strong>${esc(o.n)}</strong> <span>${esc(o.nome)}${o.interna?' · despesa interna':''}</span></p></header>
      ${bloco('Material em falta, ainda sem encomenda',semNota)}
      ${bloco('Entregas previstas',previstas)}
      ${bloco('No armazém, pronto a levantar',prontos)}
      ${fechados.length?'<details class="mais"><summary>Pedidos fechados · '+fechados.length+'</summary>'+fechados.map(item).join('')+'</details>':''}`:'','Ainda não há obras com pedidos.');
}
function vRelatorio(){
  const e=UI.estado,ps=e.pedidos,ab=ps.filter(x=>!fim(x)),dia=UI.hoje;
  const pct=n=>n==null?'<span class="pc nd">por confirmar</span>':'<span class="pc'+(n<80?' baixo':'')+'">'+esc(n)+'\u00a0%<i><u style="width:'+Math.min(100,Number(n))+'%"></u></i></span>';
  const reg=e.relatorios.find(x=>x.dia===dia);
  const avaliados=e.fornecedores.filter(f=>Motor.estatistica(e,f.id)),semAval=e.fornecedores.filter(f=>!Motor.estatistica(e,f.id));
  const est=avaliados.map(f=>{const s=Motor.estatistica(e,f.id);return '<tr data-fornecedor="'+esc(f.id)+'"><td><b>'+esc(f.nome)+'</b></td><td data-r="Receções" class="n">'+esc(s.n)+'</td>'+['prazo','qtd','preco','carac'].map((k,i)=>'<td class="n" data-r="'+['Prazo','Quantidade','Preço','Características'][i]+'">'+pct(s[k])+'</td>').join('')+'</tr>';}).join('');
  const grupos=[['À espera da Gerência',tarefas.gerencia],['Nas Compras',p=>['compras','cotacao','comparar','autorizado'].includes(p.fase)||p.fase==='autorizar'&&p.pergunta&&!p.resposta],['Por chegar',p=>p.fase==='encomendado'&&!atraso(p)],['Em atraso',atraso],['Receções com diferença',p=>p.fase==='diferenca'],['No armazém',p=>['stock','chegou','conferido','disponivel'].includes(p.fase)]];
  const eventos=e.eventos.slice().reverse();
  const pode=['compras','gerencia'].includes(UI.ator.perfil);
  $('#v-relatorio').innerHTML=`<div class="pagina"><h1>Estatística</h1>
    <p class="lead">Ponto de situação de <span class="semana">${semana().replace(/-/g,"‑")}</span>.</p>
    <div class="numeros">${indicadores().map(([nome,l],i)=>`<button type="button" class="${i>1&&l.length?'alertar':''}" data-ui="kpi" data-ind="${i}"><b>${l.length}</b><span>${nome}</span></button>`).join('')}</div>
    <div class="estat"><div>
      ${grupo('Atrasos',ab.filter(atraso),'Nenhuma encomenda em atraso.',p=>linhaP(p,prazo(p)+' · '+esc(forn(p.escolhida?.f)?.nome||'')))}
      ${grupo('Diferenças na receção',ab.filter(p=>p.fase==='diferenca'),'Nenhuma diferença por resolver.',p=>linhaP(p,esc(forn(p.escolhida?.f)?.nome||'')))}
      <details class="mais"><summary>Relatório de ${dt(dia)} · ${ab.length} em aberto</summary>
        <div class="relatorio">${grupos.map(([titulo,fn])=>{const l=ab.filter(fn);return '<h4>'+titulo+' · '+l.length+'</h4>'+(l.length?'<ul>'+l.map(p=>'<li><button class="texto" data-ui="ficha" data-ref="'+esc(p.ref)+'">'+esc(p.obra)+' · '+esc(p.ref)+'</button> · '+esc(p.material)+' · '+esc(fase(p))+(p.fase==='encomendado'?' · '+prazo(p):'')+'</li>').join('')+'</ul>':'');}).join('')}</div>
        ${pode?'<div class="botoes"><button class="bt" data-ui="relatorio">'+(reg?'Atualizar o relatório':'Guardar o relatório')+'</button></div><p class="dica">'+(reg?'Guardado em '+dt(reg.quando)+'. ':'')+'Sem envio externo.</p>':''}
        ${e.relatorios.length?'<details class="mais"><summary>Relatórios guardados · '+e.relatorios.length+'</summary>'+e.relatorios.slice().reverse().map(r=>'<p class="det">'+dt(r.dia)+' · '+esc(r.texto)+'</p>').join('')+'</details>':''}
      </details>
      <details class="mais"><summary>Lembretes preparados para fornecedores · ${(e.lembretes||[]).length}</summary><div class="fila">${(e.lembretes||[]).slice().reverse().map(x=>'<div class="aviso"><time>'+dt(x.quando)+' · '+esc(forn(x.f)?.nome)+'</time><p>'+UI.registo(x.texto)+'</p></div>').join('')||'<p class="vazio">Sem lembretes.</p>'}</div></details>
      <details class="mais" id="atividade"${maisEventos>10?' open':''}><summary>Registo de atividade · últimos ${Math.min(maisEventos,eventos.length)} de ${eventos.length}</summary>
        <div class="fila">${eventos.slice(0,maisEventos).map(x=>'<div class="aviso"><time>'+esc(dt(x.quando))+' · '+esc(x.autor)+(x.ref?' · '+esc(pedido(x.ref)?.obra||'')+' · <span class="nq">'+esc(x.ref)+'</span>':'')+'</time><p>'+UI.registo(x.texto)+'</p></div>').join('')}</div>
        ${eventos.length>maisEventos?'<button type="button" class="bt fino" data-ui="mais-eventos">Ver mais 10</button>':''}</details>
    </div><div>
      <section class="grupo"><h3>Fornecedores avaliados <i>${avaliados.length}</i></h3>
      <div class="tab-wrap"><table class="ficha" id="tab-est"><thead><tr><th>Fornecedor</th><th class="n">Receções</th><th class="n">Prazo</th><th class="n">Quant.</th><th class="n">Preço</th><th class="n">Caract.</th></tr></thead><tbody>${est}</tbody></table></div>
      <details class="mais"><summary>Como ler · e ${semAval.length} fornecedores ainda sem avaliações</summary>
        <p class="dica">Percentagem de entregas que cumpriram cada critério. A laranja, abaixo de 80\u00a0%. O preço só conta quando há confirmação.</p>
        <p>${semAval.map(f=>esc(f.nome)).join(' · ')||'Todos têm avaliações.'}</p></details></section>
    </div></div></div>`;
}
function ajustarPesquisa(){
  $('#busca').placeholder=matchMedia('(max-width:370px)').matches?'Procurar':'Obra, material ou pedido';
}
matchMedia('(max-width:370px)').addEventListener('change',ajustarPesquisa);
function pesquisar(){
  const q=$('#busca').value.trim(),alvo=$('#busca-res');
  alvo.hidden=!q;if(!q)return;
  const grupoR=(titulo,itens,render)=>itens.length?'<h4>'+titulo+'</h4>'+itens.map(({x,r})=>render(x,r)).join(''):'';
  const p=procurar(q,visiveis(),x=>[x.ref,x.pc,x.ne,x.obra,x.material].filter(Boolean).join(' '));
  const a=procurar(q,UI.estado.artigos,x=>x.nome+' '+x.id+' '+(x.chaves||''));
  const o=procurar(q,UI.estado.obras,x=>x.n+' '+x.nome+' '+(x.cliente||''));
  const f=comercial()?procurar(q,UI.estado.fornecedores,x=>x.nome+' '+x.id+' '+(x.tipos||[]).join(' ')):[];
  alvo.innerHTML=grupoR('Obras',o,x=>`<button data-ui="projeto" data-id="${esc(x.n)}"><b>${esc(x.n)} · ${esc(x.nome)}</b><span>${x.aberta?'Obra aberta':'Encerrada'}</span></button>`)+
    grupoR('Pedidos',p,x=>`<button data-ui="ficha" data-ref="${esc(x.ref)}"><b>${esc(x.obra)} · ${esc(x.ref)} · ${esc(x.material)}</b><span>${esc(fase(x))}</span></button>`)+
    grupoR('Materiais',a,(x,r)=>`<button data-ui="material" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${r.como?esc(r.como)+' · ':''}Disponível · ${QU(livre(x.id),x.un)}</span></button>`)+
    grupoR('Fornecedores',f,x=>`<button data-ui="fornecedor" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${x.habitual?'Habitual':'Novo'}</span></button>`)||'<p class="nada">Sem resultados. Experimente o número da obra ou outra designação.</p>';
}
function pesquisarFicha(tipo,id){
  const a=tipo==='material'?artigo(id):null,o=tipo==='projeto'?obra(id):null,f=tipo==='fornecedor'?forn(id):null;
  if(!a&&!o&&!f)return;
  if(aba==='pedir'&&modoPedir==='novo'&&(a||o?.aberta)&&$('#f-obra')){UI.escolherCampo(a?'mat':'obra',id);$(a?'#f-qtd':'#f-mat').focus();return;}
  const ps=visiveis().filter(p=>a?p.artigoId===id:o?p.obra===id:p.cotacoes.some(x=>x.f===id));
  dialogo('<h3>'+(o?chapa(o.n)+' ':'')+esc((a||o||f).nome)+'</h3>'+(a?'<p>Disponível · '+QU(livre(a.id),a.un)+' · '+esc(a.loc||'Prateleira por confirmar')+'</p>':'')+(o?'<p>'+(o.aberta?'Obra aberta':'Obra encerrada')+(o.interna?' · despesa interna':'')+'</p>':'')+
    (a&&comercial()?'<p class="preco-pesquisa">Preço de referência por unidade, sem IVA · <b>'+ (a.preco==null?'por confirmar':a.preco.toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:3})+' €')+'</b></p>':'')+
    (ps.map(x=>linhaP(x)).join('')||'<p class="vazio">Sem pedidos.</p>')+'<div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>');
}
// Os ecrãs de consulta não herdam os avisos operacionais da Gerência.
function avisos(){
  return UI.estado.avisos.filter(x=>{
    if(x.ref&&!visivel(x.ref))return false;
    if(aba==='obra')return x.para.includes('pedir')&&x.ref&&pedido(x.ref)?.obra===filtroObra;
    if(aba==='relatorio')return x.para.includes(UI.ator.perfil)&&
      (!x.ref||x.texto.endsWith('Estatística do fornecedor atualizada.'));
    return aba!=='testar'&&x.para.includes(aba)&&aba===UI.ator.perfil;
  });
}
function textoDoAviso(x){
  const p=x.ref&&pedido(x.ref);
  if(aba==='compras'&&p?.reservado>0&&x.texto.includes(' · Por cotar, ')){
    return esc(p.pc)+' · Por cotar, '+UI.quantidadePedido(p)+' de '+esc(p.material)+' para a obra '+esc(p.obra)+'.';
  }
  return UI.registo(x.texto);
}
function atualizarSino(abrir){
  const sino=$('#sino');
  sino.hidden=aba==='testar';
  if(sino.hidden){$('#gaveta').hidden=true;return;}
  const lista=avisos();
  const titulo=aba==='obra'?filtroObra||'Obra':aba==='pedir'?UI.ator.nome:TITULOS[aba];
  $('#sino-perfil').textContent=titulo;
  $('#sino-n').textContent=lista.length;
  sino.setAttribute('aria-label','Avisos · '+titulo+' · '+lista.length);
  if(abrir||!$('#gaveta').hidden){
    $('#gaveta-corpo').innerHTML='<p class="dica"><strong>'+esc(titulo)+'</strong> · '+lista.length+(lista.length===1?' aviso':' avisos')+'</p>'+
      (lista.slice().reverse().map(x=>`<div class="aviso"><time>${dt(x.quando)}</time><p>${textoDoAviso(x)}</p>${x.ref&&pedido(x.ref)?'<button class="bt fino" data-ui="ficha" data-ref="'+esc(x.ref)+'">Abrir '+esc(pedido(x.ref).obra)+' · '+esc(x.ref)+'</button>':''}</div>`).join('')||'<p class="vazio">Sem avisos neste perfil.</p>');
    if(abrir){$('#gaveta').hidden=false;$('#gaveta-fechar').focus();}
  }
}
function estadoRede(m){
  const el=$('#ligacao');el.hidden=!m;
  el.innerHTML=m?esc(m)+' <button class="bt fino" data-ui="actualizar">Atualizar</button>':'';
}
const comFicha=()=>['compras','gerencia','armazem'].includes(aba)||aba==='pedir'&&modoPedir==='ficha'&&visivel(UI.foco);
function fita(){
  const p=pedido(UI.foco),el=$('#fita');
  // Na Gestão de obra e na Estatística não se trabalha um pedido: a faixa não aparece.
  el.hidden=!p||!visivel(UI.foco)||!$('#guia').hidden||['obra','relatorio'].includes(aba);if(el.hidden)return;
  el.dataset.ficha=comFicha()?'1':'0';
  el.innerHTML=`<span>Pedido selecionado</span>${chapa(p.obra)}<b>${esc(p.ref)} · ${quantidadeVisivel(p)} · ${esc(p.material)}</b><button type="button" class="texto" data-ui="abrir-sel">Abrir</button>`;
}
function render(){
  diaVisivel=UI.hoje;UI.aba=aba;
  const {ator,perfis}=UI;
  if(UI.foco&&!pedido(UI.foco))UI.foco=null;
  recordar('aba',aba);recordar('foco',UI.foco||'');recordar('posto',posto);recordar('modo',modoPedir);recordar('aberta',UI.aberta?'1':'');
  document.body.dataset.aba=aba;
  if(UI.aberta)document.body.dataset.aberta='1';else delete document.body.dataset.aberta;
  $('#modo').innerHTML=(ensaio&&aba==='pedir'?`<label class="posto">Posto <select id="posto" aria-label="Posto de quem pede"><option value="oficina">Oficina 01</option><option value="obra" ${posto==='obra'?'selected':''}>Obra 01</option></select></label>`:'')+
    '';
  $$('.abas button').forEach(b=>{
    const v=b.dataset.aba;
    b.hidden=!!nomes[v]&&!perfis.includes(v); b.setAttribute('aria-selected',v===aba?'true':'false');
    const i=b.querySelector('i');if(!i)return;
    const l=v==='pedir'?UI.estado.pedidos.filter(meu):UI.estado.pedidos;
    i.textContent=l.filter(tarefas[v]).length||'';
  });
  $('#bt-testar').hidden=aba==='testar';
  ajustarPesquisa();
  UI.guia?.();fita();
  document.documentElement.style.setProperty('--guia',($('#guia').hidden?0:$('#guia').offsetHeight)+'px');
  $$('.vista').forEach(el=>{el.hidden=el.id!=='v-'+aba;if(el.hidden)el.innerHTML='';});
  ({testar:window.vTestar,pedir:window.vPedir,compras:window.vCompras,armazem:window.vArmazem,gerencia:window.vGerencia,obra:vObra,relatorio:vRelatorio})[aba]();
  document.title='4x4 · '+TITULOS[aba]+' · Compras e stock';
  atualizarSino(false);
  document.body.dataset.pronto='1';
  document.querySelector('label[for="busca"]').textContent=comercial()?'Procurar material, obra, pedido ou fornecedor':'Procurar material, obra ou pedido';
}
// Escolha explícita de um pedido. É a única forma de mudar o pedido selecionado.
function selecionar(ref,abrir=true){
  if(!pedido(ref)||!visivel(ref))return;
  UI.foco=ref;UI.ultimo=null;
  if(abrir){UI.aberta=true;if(aba==='pedir')modoPedir='ficha';if(aba==='obra')filtroObra=pedido(ref).obra;}
  render();
  if(abrir&&matchMedia('(max-width:899.98px)').matches)window.scrollTo(0,0);
}
function focar(ref){selecionar(ref,true);}
async function ir(dest,ref,atualizar=false){
  if(ocupado)return;
  if(!TITULOS[dest]||nomes[dest]&&!UI.perfis.includes(dest))return avisar('O perfil atual não tem acesso a este ecrã.',true);
  // Como testar, Gestão de obra e Estatística leem sempre com o mesmo perfil, para darem sempre os mesmos números.
  const perfil=nomes[dest]?dest:ensaio?'gerencia':UI.ator.perfil;
  const id=++consulta;
  try{
    if(atualizar||perfil!==UI.ator.perfil||!ensaio||perfil==='pedir'){
      const dados=await Repositorio.ler(perfil,posto);if(id!==consulta)return;
      Object.assign(UI,dados);estadoRede('');
    }
    fechar();$('#gaveta').hidden=true;$('#busca-res').hidden=true;
    const mudou=dest!==aba;
    if(mudou)$('#torrada').hidden=true;
    aba=dest;UI.aba=dest;
    if(ref&&visivel(ref)){UI.foco=ref;UI.ultimo=null;UI.aberta=true;if(dest==='pedir')modoPedir=visivel(ref)?'ficha':'novo';if(dest==='obra')filtroObra=pedido(ref).obra;}
    else if(mudou){
      // Sem pedido selecionado, abre-se a primeira tarefa do perfil. Havendo um, mantém-se.
      if(!pedido(UI.foco)&&tarefas[dest]){const t=visiveis().filter(tarefas[dest]);UI.foco=(dest==='compras'?UI.primeiraCompra?.(t)||t.find(p=>p.fase==='compras')||t[0]:dest==='gerencia'?t.sort(UI.porUrgencia)[0]:t[0])?.ref||null;}
      const sel=pedido(UI.foco);
      if(dest==='pedir'){modoPedir='novo';UI.aberta=true;}
      else if(dest==='obra'){filtroObra=sel?.obra||filtroObra;UI.aberta=!!sel;}
      // No telemóvel, um pedido selecionado e ainda em curso abre logo na ficha. Sem ele, vê-se a lista.
      else UI.aberta=!!sel&&!fim(sel);
    }
    render();
    if(atualizar)avisar('Painel atualizado.');else window.scrollTo(0,0);
  }catch(e){if(!ensaio&&[401,403].includes(e.codigo))bloquear(e.message);else avisar(e.message,true);}
}
function bloquear(t){
  UI.estado=null;fechar();$('#gaveta').hidden=true;
  for(const s of ['.lateral','main','.topo-barra','#gaveta','footer','#fita','#guia'])$(s).hidden=true;
  const el=$('#ligacao');el.hidden=false;el.textContent='Não foi possível abrir o painel. '+t+' Recarregue a página para tentar novamente.';
}
const FEITO={autorizar:'Autorizado',recusar:'Recusado',cotar:'Consulta registada',encomendar:'Nota de encomenda emitida',chegou:'Chegada registada',conferir:'Conferência registada',validar:'Entrada em stock registada',entregar:'Entrega registada',devolver:'Devolução registada',seguir:'Seguimento guardado'};
async function executar(tipo,ref,campos={}){
  if(ocupado||!UI.estado)return false;
  ocupado=true;consulta++;
  try{
    const cmd={...campos,tipo,ref:ref||null,chave:Repositorio.chave()};
    const novo=await Repositorio.gravar(UI.ator,UI.estado.versao,cmd);
    Object.assign(UI,novo);
    if(ref)UI.foco=ref;
    if(tipo==='pedir'){UI.foco=UI.estado.pedidos[UI.estado.pedidos.length-1].ref;modoPedir='ficha';UI.aberta=true;UI.guiaNovo?.(UI.foco);}
    UI.ultimo=ref||tipo==='pedir'?{ref:UI.foco,tipo}:null;
    fechar();estadoRede('');render();
    const p=pedido(UI.foco);
    avisar(ref&&p?(FEITO[tipo]||'Registo guardado')+' · obra '+p.obra+' · '+quantidadeVisivel(p).replace(/&[^;]+;/g,'')+' · '+ref+'.':tipo==='pedir'&&p?'Pedido registado · obra '+p.obra+' · '+p.ref+'.':'Registo guardado.');
    return true;
  }catch(e){
    if(e.codigo===409){estadoRede(e.message);fechar();}
    if(!ensaio&&[401,403].includes(e.codigo))bloquear(e.message);
    avisar(e.message,true);return false;
  }finally{ocupado=false;}
}
Object.assign(UI,{fita,visiveis,fim,meu,linhaP,linha:linhaP,grupo,cabeca,espera,trilho,apedido,dadosPedido,fichaLeitura,mestre,chapa,selo,proximo,tarefas,prazo,ir,focar,selecionar,ficha,executar,render,folga,aComprar});
Object.defineProperties(UI,{modoPedir:{get:()=>modoPedir,set:v=>{modoPedir=v;}},obraAtiva:{get:()=>filtroObra},posto:{get:()=>posto}});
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
  dialogo('<h3>Instalar no telemóvel</h3>'+(location.protocol==='file:'?'<p class="nota lar">Abriu o ficheiro diretamente. Para instalar, abra a aplicação num endereço HTTPS protegido.</p>':'')+'<p class="aviso">No iPhone, abra a página no Safari, toque em Partilhar e escolha «Adicionar ao ecrã principal».</p><p class="aviso">No Android, abra o menu do navegador e escolha «Instalar aplicação» ou «Adicionar ao ecrã principal».</p><p class="aviso">Os dados locais pertencem a este navegador e endereço. A instalação pode usar armazenamento próprio.</p><div class="botoes"><button class="bt" data-ui="fechar">Fechar</button></div>');
}
function pedirRepor(){
  if(!ensaio)return;
  dialogo('<h3>Repor o ensaio</h3><p>Apaga o que registou neste aparelho e volta aos seis pedidos fictícios de partida, incluindo a compra de 100,00 € por decidir.</p><div class="botoes"><button class="bt v" data-ui="repor-sim">Repor os dados de ensaio</button><button class="bt" data-ui="fechar">Cancelar</button></div>');
}
async function repor(){
  try{
    await Repositorio.repor();
    UI.foco=null;UI.ultimo=null;UI.aberta=false;modoPedir='novo';UI.guiaSair?.();
    filtroObra='';maisEventos=10;posto='oficina';UI.reporStock?.();UI.reporCompras?.();
    for(const k of Object.keys(sessionStorage))if(k.startsWith('cs81-'))sessionStorage.removeItem(k);
    $('#busca').value='';$('#busca-res').hidden=true;$('#gaveta').hidden=true;
    document.querySelectorAll('details.lateral-fim,footer details').forEach(e=>e.open=false);
    Object.assign(UI,await Repositorio.ler('gerencia',posto));
    aba='testar';fechar();estadoRede('');render();window.scrollTo(0,0);avisar('Ensaio reposto. Voltou aos dados de partida.');
  }catch(e){avisar(e.message,true);}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#gaveta').hidden=true;$('#busca-res').hidden=true;}});
$('#busca').addEventListener('input',pesquisar);
document.addEventListener('keydown',e=>{
  if(!e.target.matches('.abas button')||!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const abas=$$('.abas button').filter(b=>b.offsetWidth);
  const pos=abas.indexOf(e.target),i=e.key==='Home'?0:e.key==='End'?abas.length-1:(pos+(e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1)+abas.length)%abas.length;
  e.preventDefault();abas[i].focus();abas[i].click();
});
$('#sino').onclick=()=>atualizarSino(true);
$('#gaveta-fechar').onclick=()=>{$('#gaveta').hidden=true;$('#sino').focus();};
document.addEventListener('change',e=>{if(e.target.id==='posto'){posto=e.target.value;modoPedir='novo';ir('pedir',null,true);}});
document.addEventListener('click',e=>{
  const nav=e.target.closest('.abas button');
  if(nav){
    if(nav.dataset.aba!==aba)return ir(nav.dataset.aba);
    if(aba==='pedir'&&modoPedir!=='novo'){modoPedir='novo';UI.aberta=true;render();}
    return window.scrollTo(0,0);
  }
  if(!e.target.closest('.busca'))$('#busca-res').hidden=true;
  if(e.target.id==='veu')return fechar();
  const b=e.target.closest('[data-ui]');if(!b)return;
  const d=b.dataset;
  if(b.tagName==='A')e.preventDefault();
  if(b.closest('#busca-res')){$('#busca-res').hidden=true;$('#busca').value='';}
  switch(d.ui){
    case 'fechar':return fechar();
    case 'actualizar':return ir(aba,null,true);
    case 'ir':return ir(d.dest,d.ref);
    case 'sel':if(aba==='relatorio'||aba==='testar')return ficha(d.ref);fechar();$('#gaveta').hidden=true;return selecionar(d.ref,true);
    case 'lista':UI.aberta=false;if(aba==='pedir'&&d.novo){modoPedir='novo';UI.aberta=true;}render();return window.scrollTo(0,0);
    case 'abrir-sel':
      if(['compras','gerencia','armazem'].includes(aba)||aba==='pedir'&&visivel(UI.foco)||aba==='obra')return selecionar(UI.foco,true);
      return ficha(UI.foco);
    case 'obra':filtroObra=d.obra;UI.aberta=true;render();return window.scrollTo(0,0);
    case 'kpi':return mostrarKpi(+d.ind);
    case 'ficha':$('#gaveta').hidden=true;return ficha(d.ref);
    case 'projeto':case 'material':case 'fornecedor':return pesquisarFicha(d.ui,d.id);
    case 'relatorio':return executar('relatorio',null);
    case 'mais-eventos':maisEventos+=10;return vRelatorio();
    case 'instalar':return instalarApp();
    case 'repor':return pedirRepor();
    case 'repor-sim':return repor();
    case 'sair':return Acesso.sair();
  }
});
(async()=>{
  try{
    await Acesso.entrar;
    posto=recordar('posto')==='obra'?'obra':'oficina';
    const guardada=ensaio&&TITULOS[recordar('aba')]?recordar('aba'):null;
    const perfil=guardada?(nomes[guardada]?guardada:'gerencia'):ensaio?'gerencia':null;
    Object.assign(UI,await Repositorio.ler(perfil,posto));
    aba=guardada||(ensaio?'testar':UI.ator.perfil);UI.aba=aba;
    UI.foco=recordar('foco')||null;UI.aberta=recordar('aberta')==='1';
    modoPedir=recordar('modo')==='ficha'&&UI.foco?'ficha':'novo';
    if(aba==='pedir'&&modoPedir==='novo')UI.aberta=true;
    render();
    Repositorio.vigiar(v=>{if(UI.estado&&v>UI.estado.versao)estadoRede('Há alterações noutro separador. Atualize antes de continuar.');});
    if(ensaio&&location.protocol!=='file:'&&window.isSecureContext&&'serviceWorker' in navigator)
      navigator.serviceWorker.register('./sw.js').catch(()=>estadoRede('O painel funciona, mas ainda não ficou disponível sem rede.'));
    function verificarDia(){
      if(UI.estado&&diaVisivel!==UI.hoje)estadoRede('Começou um novo dia. Atualize o painel.');
    }
    setInterval(verificarDia,60000);
    document.addEventListener('visibilitychange',()=>{
      verificarDia();
      if(!document.hidden&&UI.estado&&!ocupado) {
        Repositorio.ler(UI.ator.perfil,posto).then(d=>{
          if(UI.estado&&d.estado.versao>UI.estado.versao)estadoRede('Há novos registos no painel.');
        }).catch(e=>{if([401,403].includes(e.codigo))bloquear(e.message);else estadoRede(e.message);});
      }
    });
  }catch(e){console.error(e);bloquear(e.message);}
})();
})();
