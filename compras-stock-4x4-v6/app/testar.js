/* Página inicial «Como testar» e percurso guiado. Escrita para o Luís experimentar o ensaio. */
(function(){
'use strict';
const {esc,QU,avisar,dialogo}=UI;
const $=q=>document.querySelector(q);
// A ordem é a do teste: seguida de cima para baixo, nenhum passo desfaz o que o seguinte precisa de ver.
const VOLTAR='<span class="no-movel"> No telemóvel, toque primeiro em «‹ Voltar à lista».</span>';
const PERFIS=[
  ['pedir','Quem pede','Pedir material',
   'O formulário do pedido e os pedidos do seu posto, cada um com o número da obra e a fase em que está. Não vê preços.',
   ['No campo «Obra», escreva o número exato: P26003 (obra de ensaio). Para uma despesa interna use P26008 (contabilidade) ou P26009 (informática).',
    'Indique o material, a quantidade, a unidade (escolha da lista) e o prazo. Carregue em «Rever o pedido».',
    'Carregue em «Confirmar e registar». O pedido aparece em «Os meus pedidos», com a obra em destaque.']],
  ['compras','Compras','Abrir as Compras',
   'Os pedidos arrumados pelo que falta fazer: cotar, encomendar e acompanhar. A ficha mostra só o passo seguinte.',
   ['Em «Por cotar», abra o gesso cartonado da obra de ensaio P26002 e carregue em «Pedir cotação».'+VOLTAR,
    'Carregue em «Simular respostas» e depois em «Comparar respostas».',
    'Veja o botão verde, sem carregar. Abaixo de 100,00\u00a0€ com IVA diz «Comprar e informar a gerência». A partir de 100,00\u00a0€, inclusive, diz «Pedir autorização à gerência».']],
  ['gerencia','Gerência','Abrir a Gerência',
   'As compras que aguardam a sua autorização, com a obra, a quantidade, o fornecedor proposto e o valor com IVA. As compras abaixo de 100,00\u00a0€ aparecem só para sua informação.',
   ['Em «Aguardam a sua autorização», abra a compra de 100,00\u00a0€ da obra de ensaio P26001.'+VOLTAR,
    'Carregue em «Autorizar 100,00\u00a0€». Também pode «Recusar», «Pedir outra cotação» ou dizer «Preciso de mais informação».',
    'Leia a confirmação. Repete a obra e a quantidade e diz que o passo seguinte é das Compras.']],
  ['obra','Gestão de obra','Abrir a Gestão de obra',
   'Por obra, o material em falta e as entregas previstas, com a data e os dias de atraso.',
   ['Escolha a obra de ensaio P26002 na lista.<span class="no-movel"> No telemóvel, toque primeiro em «‹ Voltar às obras».</span>',
    'Veja em «Entregas previstas» a fita de vedação em atraso e, em «Material em falta», o gesso cartonado que ainda não foi encomendado.',
    'Carregue em «Ver histórico» para saber quem fez cada passo e quando.']],
  ['armazem','Armazém','Abrir o Armazém',
   'O material a receber e o material a entregar, com a obra e a prateleira. Não vê preços.',
   ['Em «A receber», abra a fita de vedação da obra de ensaio P26002 e carregue em «Chegou».'+VOLTAR,
    'Carregue em «Conferir», confirme a quantidade e o estado. Depois «Validar e dar entrada».',
    'Toque em «‹ Voltar à lista» se estiver no telemóvel. Em «A entregar», abra os discos de corte da obra de ensaio P26003, carregue em «Entregar» e escreva quem levantou.']],
  ['relatorio','Estatística','Abrir a Estatística',
   'Os atrasos, as receções com diferença e a avaliação de cada fornecedor. Os números são os mesmos, venha de que perfil vier.',
   ['Leia os cinco números do topo. Cada um abre a lista respetiva.',
    'Em «Fornecedores», compare o prazo, a quantidade, o preço e as características.',
    'Abra «Registo de atividade» para ver os últimos passos de todos os pedidos, incluindo os que acabou de dar.']]
];
const cem=()=>UI.estado.pedidos.find(p=>p.fase==='autorizar'&&p.escolhida?.comIva===100);
function vTestar(){
  const p=cem();
  $('#v-testar').innerHTML=`<div class="pagina testar">
    <div class="abertura"><div><h1>Como testar</h1>
      <p class="frase">Luís, comece pela compra de 100,00 €. Veja o que a equipa propõe e confirme o que acontece depois de decidir.</p>
      <div class="botoes"><button type="button" class="bt v grande" data-testar="cem">Decidir 100,00 €</button>
      <button type="button" class="bt branco grande" data-testar="seguir">Seguir um pedido</button></div></div>
      <ol class="circuito" aria-label="O percurso de um pedido">
        <li>Pedido<small>Quem pede, com a obra</small></li><li>Cotação<small>Compras, 5 fornecedores</small></li><li>Autorização<small>Gerência, desde 100,00\u00a0€</small></li>
        <li>Encomenda<small>Compras, com seguimento</small></li><li>Receção<small>Armazém confere e guarda</small></li><li>Entrega<small>Armazém regista quem levantou</small></li></ol>
      <p class="rodape-abertura">${p?'Obra de ensaio '+esc(p.obra)+' · '+QU(UI.aComprar(p),p.un)+' a comprar · '+esc(p.material)+'. ':''}A partir de 100,00\u00a0€ com IVA, inclusive, a compra só avança com a sua autorização. Com 99,99\u00a0€, as Compras compram e informam-no.</p>
    </div>
    <h2>Os seis perfis, um de cada vez</h2>
    <p class="lead">Cada perfil abre direto nas suas tarefas. Em todos, o pedido que escolher mantém-se selecionado, com o número da obra à vista.</p>
    <ol class="perfis">${PERFIS.map(([id,nome,bt,ver,passos])=>`<li>
      <div class="perfil-nome"><h3>${nome}</h3><button type="button" class="bt" data-ui="ir" data-dest="${id}">${bt}</button></div>
      <div class="perfil-ver"><h4>O que pode ver</h4><p>${ver}</p></div>
      <details class="perfil-passos mais"><summary>Como testar em 3 minutos</summary><ol>${passos.map(t=>'<li>'+t+'</li>').join('')}</ol></details></li>`).join('')}</ol>
    <div class="notas-ensaio"><p><b>Tudo o que vê é fictício.</b> As obras P26001 a P26004, 260123, P24001.C6 e P24000.F são obras de ensaio, tal como os fornecedores, os preços e os clientes. P26008 e P26009 são as obras das despesas internas. Os registos ficam guardados neste aparelho e nada é enviado a ninguém.</p>
      <p><b>Por confirmar com o Luís:</b> o material que já está em stock sai do armazém sem autorização prévia, e fica registado quem o levantou. Na Gerência, em «Regra por confirmar com o Luís», pode experimentar a alternativa.</p>
      <p>Para recomeçar do zero, use «Repor o ensaio».</p></div></div>`;
}
/* Percurso guiado: acompanha um pedido do princípio ao fim e diz sempre de quem é o passo seguinte. */
let guia=null;
try{guia=JSON.parse(sessionStorage.getItem('cs6-guia')||'null');}catch(e){guia=null;}
const guardar=()=>{try{sessionStorage.setItem('cs6-guia',JSON.stringify(guia));}catch(e){}};
const PASSO={compras:2,cotacao:3,comparar:4,autorizar:5,autorizado:6,chegou:9,conferido:10,diferenca:9,disponivel:11,stock:11,levantamento:5};
const EXEMPLO='4 rodízios com travão para a obra P26003 até sexta';
function mostrarGuia(){
  const el=$('#guia');
  el.hidden=!guia;if(!guia)return;
  const p=guia.ref&&UI.pedido(guia.ref);
  const sair='<button type="button" class="texto" data-testar="sair">Sair do percurso</button>';
  if(!p){
    el.innerHTML=`<p><b>Percurso guiado · passo 1 de 11.</b> Em Quem pede, registe um pedido. O exemplo dos 4 rodízios para a obra P26003 passa por todos os passos.</p>
      <div class="guia-bt"><button type="button" class="bt v" data-testar="exemplo">Preencher o exemplo</button>${sair}</div>`;
    return;
  }
  let [dest,texto]=UI.proximo(p);
  // A faixa diz o botão que se pode carregar agora.
  if(p.fase==='compras')texto='Carregue em «Pedir cotação».';
  if(p.fase==='cotacao')texto=p.cotacoes.some(c=>c.estado==='respondeu')?'Carregue em «Comparar respostas».':'Carregue em «Simular respostas». Depois, em «Comparar respostas».';
  if(p.fase==='comparar')texto='Carregue em «'+(Motor.exige(UI.estado,p,p.cotacoes.find(c=>c.f===p.comparacao?.melhor)||p.cotacoes.find(c=>c.estado==='respondeu'))?'Pedir autorização à gerência':'Comprar e informar a gerência')+'».';
  if(!dest){
    el.innerHTML=`<p><b>Percurso completo · obra ${esc(p.obra)}.</b> ${esc(texto)} Veja o fecho em Gestão de obra e na Estatística.</p>
      <div class="guia-bt"><button type="button" class="bt v" data-ui="ir" data-dest="obra" data-ref="${esc(p.ref)}">Ver na Gestão de obra</button><button type="button" class="texto" data-testar="sair">Terminar</button></div>`;
    return;
  }
  const n=p.fase==='encomendado'?(p.seguimento?.length?8:7):PASSO[p.fase]||2;
  const aqui=UI.aba===dest&&UI.foco===p.ref;
  el.innerHTML=`<p><b>Percurso guiado · passo ${n} de 11 · obra ${esc(p.obra)}.</b> ${esc(Repositorio.nomes[dest])}: ${esc(texto)}${aqui?' Faça-o na ficha.':''}</p>
    <div class="guia-bt">${aqui?'':'<button type="button" class="bt v" data-ui="ir" data-dest="'+dest+'" data-ref="'+esc(p.ref)+'">Ir para '+esc(Repositorio.nomes[dest])+'</button>'}${sair}</div>`;
}
UI.guia=mostrarGuia;
UI.guiaNovo=ref=>{if(guia&&!guia.ref){guia.ref=ref;guardar();}};
UI.guiaSair=()=>{guia=null;guardar();};
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-testar]');if(!b)return;
  switch(b.dataset.testar){
    case 'cem':{
      const p=cem();
      if(p)return UI.ir('gerencia',p.ref);
      const feita=UI.estado.pedidos.find(x=>x.escolhida?.comIva===100&&x.sempreGerencia);
      return dialogo(`<h3>A compra de 100,00 € já foi decidida</h3><p>${feita?'Obra '+esc(feita.obra)+' · '+esc(Motor.fases[feita.fase])+'. ':''}Pode ver o que aconteceu depois da decisão ou repor os dados de ensaio para decidir outra vez.</p>
        <div class="botoes">${feita?'<button class="bt v" data-ui="ir" data-dest="gerencia" data-ref="'+esc(feita.ref)+'">Ver o pedido</button>':''}<button class="bt" data-ui="repor-sim">Repor o ensaio</button><button class="bt" data-ui="fechar">Fechar</button></div>`);
    }
    case 'seguir':guia={ref:null};guardar();await UI.ir('pedir');avisar('Percurso guiado ligado. Siga a faixa verde.');break;
    case 'exemplo':
      if(UI.aba!=='pedir')await UI.ir('pedir');
      else if(UI.modoPedir!=='novo'){UI.modoPedir='novo';UI.aberta=true;UI.render();}
      UI.preencherFrase?.(EXEMPLO);break;
    case 'sair':UI.guiaSair();mostrarGuia();break;
  }
});
globalThis.vTestar=vTestar;
})();
