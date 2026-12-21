/* Página inicial «Como testar» e percurso guiado. Escrita para o Luís experimentar o ensaio. */
(function(){
'use strict';
const {esc,QU,avisar,dialogo}=UI;
const $=q=>document.querySelector(q);
// A ordem é a da navegação. Seguidos de cima para baixo, os passos não se contradizem:
// a Gestão de obra descreve o que se vê depois do passo do Armazém.
const VOLTAR='<span class="no-movel"> No telemóvel, toque primeiro em «‹ Voltar à lista».</span>';
const PERFIS=[
  ['pedir','Quem pede','Pedir material',
   'Peça material para uma obra e acompanhe os pedidos do seu posto.',
   ['No campo «Obra», escreva o número exato: P26003 (obra de ensaio). Para uma despesa interna use P26008 (contabilidade) ou P26009 (informática).',
    'Indique o material, a quantidade, a unidade (escolha da lista) e o prazo. Carregue em «Rever o pedido».',
    'Carregue em «Confirmar e registar». O pedido aparece em «Os meus pedidos», com a obra em destaque.']],
  ['compras','Compras','Abrir as Compras',
   'Consulte fornecedores, compare propostas e acompanhe encomendas.',
   ['Em «Por cotar», abra o gesso cartonado da obra de ensaio P26002 e carregue em «Pedir cotação».'+VOLTAR,
    'Carregue em «Simular respostas» e depois em «Comparar respostas».',
    'Veja o botão verde, sem carregar. Abaixo de 100,00\u00a0€ com IVA diz «Comprar e informar a gerência». A partir de 100,00\u00a0€, inclusive, diz «Pedir autorização à gerência».']],
  ['gerencia','Gerência','Abrir a Gerência',
   'Decida as compras pendentes ou peça esclarecimentos.',
   ['Em «Aguardam a sua autorização», abra a compra de 100,00\u00a0€ da obra de ensaio P26001.'+VOLTAR,
    'Carregue em «Autorizar 100,00\u00a0€». Também pode «Recusar», «Pedir outra cotação» ou dizer «Preciso de mais informação».',
    'Leia a confirmação. Repete a obra e a quantidade e diz que o passo seguinte é das Compras.']],
  ['armazem','Armazém','Abrir o Armazém',
   'Confira a entrega, registe a fotografia e indique a prateleira.',
   ['Em «A receber», abra a fita de vedação da obra de ensaio P26002 e carregue em «Chegou».'+VOLTAR,
    'Carregue em «Conferir», confirme a quantidade e o estado. Depois «Validar e dar entrada».',
    'Toque em «‹ Voltar à lista» se estiver no telemóvel. Em «A entregar», abra os discos de corte da obra de ensaio P26003, carregue em «Entregar» e escreva quem levantou.']],
  ['obra','Gestão de obra','Abrir a Gestão de obra',
   'Veja o que falta, o que está atrasado e o que pode levantar.',
   ['Escolha a obra de ensaio P26002 na lista.<span class="no-movel"> No telemóvel, toque primeiro em «‹ Voltar às obras».</span>',
    'Veja a fita de vedação em «No armazém, pronto a levantar» (deu-lhe entrada no Armazém) e, em «Material em falta», o gesso cartonado com o que falta comprar.',
    'Abra «Percurso» e carregue em «Ver histórico» para saber quem fez cada passo e quando.']],
  ['relatorio','Estatística','Abrir a Estatística',
   'Compare os fornecedores pelo que entregaram.',
   ['Leia os cinco números do topo. Cada um abre a lista respetiva.',
    'Em «Fornecedores avaliados», compare o prazo, a quantidade, o preço e as características.',
    'Abra «Registo de atividade» para ver os últimos passos de todos os pedidos, incluindo os que acabou de dar.']]
];
const cem=()=>UI.estado.pedidos.find(p=>p.fase==='autorizar'&&p.escolhida?.comIva===100);
function vTestar(){
  const p=cem();
  $('#v-testar').innerHTML=`<div class="pagina testar">
    <div class="abertura">
      <div class="chamada">
        <h1>Do pedido à entrega</h1>
        <p class="frase">Luís, neste exemplo faltam quatro rodízios para retomar a montagem. Compare as propostas, autorize a compra e veja onde levantar o material.</p>
        <div class="botoes">
          <button type="button" class="bt v grande" data-testar="seguir">Seguir um pedido</button>
          <button type="button" class="bt branco grande" data-testar="cem">${p?'Decidir 100,00 €':'Ver a decisão de 100,00 €'}</button>
        </div>
      </div>
      <figure class="amostra-rodizio">
        <div class="foto-rodizio"><img src="./app/rodizio.jpg" alt="Rodízio do ensaio"></div>
        <figcaption>
          <p>Obra P26003 <span>· RR-1500</span></p>
          <h2>Rodízio com travão 1500 kg</h2>
          <dl class="prazos-rodizio" aria-label="Duas das propostas, com IVA">
            <div><dt>2 dias úteis</dt><dd>305,04&nbsp;€</dd></div>
            <div><dt>6 dias úteis</dt><dd>274,02&nbsp;€</dd></div>
          </dl>
          <p class="vantagem">Por mais <strong>31,02&nbsp;€</strong> com IVA, a obra ganha <strong>4 dias úteis</strong>.</p>
        </figcaption>
      </figure>
      <ol class="circuito" aria-label="Exemplo de compra com a entrega mais rápida">
        <li>Pedido<b>4 rodízios</b></li>
        <li>Cotação<b>5 propostas</b></li>
        <li>Autorização<b>305,04&nbsp;€ com IVA</b></li>
        <li>Encomenda<b>Fornecedor Alfa</b></li>
        <li>Receção<b>A3-E02-P1</b></li>
        <li>Obra<b>4 para levantar</b></li>
      </ol>
    </div>
    <div class="regra-luis"><p>As compras a partir de <strong>100,00&nbsp;€ com IVA</strong> precisam da sua autorização.</p>
      <button type="button" class="texto" data-ui="repor">Recomeçar o ensaio</button></div>
    <div class="explorar"><h2>Explorar por perfil</h2>
      <p class="por-confirmar unica"><strong>Por confirmar com o Luís</strong> · Pode levantar-se material em stock sem autorização prévia?</p>
    </div>
    <ol class="perfis">${PERFIS.map(([id,nome,bt,ver,passos])=>`<li>
      <div class="perfil-nome"><h3><button type="button" data-ui="ir" data-dest="${id}" aria-label="${nome} · ${bt}">${nome}</button></h3></div>
      <div class="perfil-ver"><p>${ver}</p></div>
      <details class="perfil-passos mais"><summary>Como testar</summary><ol>${passos.map(t=>'<li>'+t+'</li>').join('')}</ol></details></li>`).join('')}</ol>
    <details class="mais notas-ensaio"><summary>Sobre este ensaio</summary>
      <p>Os registos ficam apenas neste navegador. Não são enviados pedidos a fornecedores. A referência da encomenda é transcrita à mão. O painel não escreve no CentralGest.</p>
      <p>Até 99,99&nbsp;€ com IVA, as Compras podem comprar e informar a Gerência. O levantamento direto de material disponível regista quem o levantou. Pode experimentar a alternativa em «Gerência», em «Mais».</p>
      <p>«Recomeçar o ensaio» repõe os seis pedidos iniciais depois de confirmar.</p></details>
    </div>`;
}
/* Percurso guiado. Cada passo deriva do pedido efetivamente guardado, sem avançar
   antes da confirmação nem criar um segundo conjunto de dados para o ensaio. */
const CHAVE = 'cs81-guia';
let guia = null;
try {
  const mem = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
  if (mem && (mem.ref === null || typeof mem.ref === 'string')) guia = mem;
} catch {}
function guardar() {
  try {
    if (guia) sessionStorage.setItem(CHAVE, JSON.stringify(guia));
    else sessionStorage.removeItem(CHAVE);
  } catch {}
}
UI.noGuia = p => !!(guia && p && guia.ref === p.ref);
UI.guiaNovo = ref => {
  if (!guia || guia.ref) return;
  guia.ref = ref;
  guia.criado = UI.pedido(ref)?.quando;
  guardar();
};
UI.guiaSair = () => {
  guia = null;
  guardar();
  const el = $('#guia');
  el.hidden = true;
  el.replaceChildren();
  document.documentElement.style.setProperty('--guia', '0px');
};

const PERFIL = {pedir:'Quem pede', compras:'Compras', gerencia:'Gerência', armazem:'Armazém', obra:'Gestão de obra', relatorio:'Estatística'};
const movel = () => matchMedia('(max-width:899.98px)').matches;
const aqui = (dest, p) => {
  if (UI.aba !== dest) return false;
  if (dest === 'relatorio') return true;
  if (movel() && !UI.aberta) return false;
  if (!p) return UI.modoPedir === 'novo';
  return UI.foco === p.ref && (dest !== 'obra' || !UI.obraAtiva || UI.obraAtiva === p.obra);
};
function passo(p) {
  if (!p) return [1,'pedir','Peça 4 rodízios com travão para a obra P26003.'];
  switch (p.fase) {
    case 'compras': return [2,'compras','Escolha pelo menos 5 fornecedores e carregue em «Pedir cotação».'];
    case 'cotacao': {
      const n = p.cotacoes.filter(c => c.estado === 'respondeu').length;
      return [3,'compras', n ? 'Veja o que propõem em «Comparar respostas».' :
        'Use «Simular respostas» para receber as propostas.'];
    }
    case 'comparar': return [4,'compras','Compare o prazo, o total com IVA e se a proposta cumpre o pedido.'];
    case 'autorizar': return p.pergunta && !p.resposta ?
      [5,'compras','Responda à pergunta para a Gerência poder decidir.'] :
      [5,'gerencia','Confira o total com IVA e autorize a compra.'];
    case 'levantamento': return [5,'gerencia','Confira o pedido e autorize o levantamento.'];
    case 'autorizado': return [6,'compras','Confira a referência do CentralGest e emita a nota de encomenda.'];
    case 'encomendado': return p.seguimento?.length ?
      [8,'armazem','Quando receber o material, carregue em «Chegou».'] :
      [7,'compras','Confirme o contacto em «Atualizar o seguimento».'];
    case 'chegou': return [9,'armazem',p.artigoId === 'RR-1500' ?
      (document.querySelector('#arm-imagem img') ? 'Confira a quantidade e o estado e carregue em «Registar a conferência».' :
        (document.querySelector('#arm-exemplo-foto') ? 'Escolha «Usar fotografia de exemplo».' : 'Abra «Conferir» e escolha «Usar fotografia de exemplo».')) :
      'Abra «Conferir» e confirme a quantidade e o estado do material.'];
    case 'conferido': return [9,'armazem','Abra «Validar e dar entrada» e confirme a prateleira.'];
    case 'diferenca': return [9,'compras','Registe a solução acordada com o fornecedor. A entrega fica fora do stock.'];
    case 'stock': return [9,'armazem','O stock cobre o pedido. Use «Entregar» e registe quem levantou o material.'];
    case 'disponivel':
    case 'entregue':
    case 'levantado':
    case 'recusado': {
      if (p.estatistica && UI.aba === 'relatorio' && guia.obraVista) {
        const f = UI.forn(p.estatistica.f);
        const total = Motor.estatistica(UI.estado, p.estatistica.f)?.n;
        return [11,'relatorio', f && total ?
          f.nome + ' · ' + total + (total === 1 ? ' receção.' : ' receções, incluindo esta.') :
          'A avaliação do fornecedor já inclui esta entrega.'];
      }
      const fim = p.fase === 'recusado' ? 'A Gerência recusou o pedido.' :
        p.fase !== 'disponivel' ? 'A obra já levantou o material.' :
        'O material está reservado na prateleira ' + (p.rececoes.at(-1)?.loc || UI.artigo(p.artigoId)?.loc || 'indicada') + '.';
      return [10,'obra',fim];
    }
    default: return [1,'pedir','Consulte o estado deste pedido.'];
  }
}
function irPara(dest, p) {
  const titulo = {compras:'Ir para Compras',gerencia:'Ir para a Gerência',armazem:'Ir para o Armazém',
    obra:'Ver na Gestão de obra',relatorio:'Ver Estatística'}[dest] || PERFIL[dest];
  return '<button type="button" class="bt v" data-ui="ir" data-dest="'+dest+'" data-ref="'+esc(p.ref)+'">'+titulo+'</button>';
}
function ajustarAltura() {
  const el = $('#guia');
  document.documentElement.style.setProperty('--guia', (el.hidden ? 0 : el.offsetHeight)+'px');
}
if ('ResizeObserver' in window) new ResizeObserver(ajustarAltura).observe($('#guia'));
function mostrarGuia() {
  const el = $('#guia');
  if (!guia) {el.hidden = true; return;}
  const p = guia.ref ? UI.pedido(guia.ref) : null;
  if (guia.ref && (!p || (guia.criado && guia.criado !== p.quando))) {
    UI.guiaSair();
    return;
  }
  if (p && UI.aba === 'pedir' && !UI.meu(p)) {el.hidden = true; return;}
  let [n, dest, indicacao] = passo(p);
  const local = aqui(dest, p);
  let avancar = '', terminar = false;
  if (!p) {
    avancar = '<button type="button" class="bt v" data-testar="exemplo">Preencher o exemplo</button>';
  } else if (!local) {
    if (UI.foco === p.ref) {
      if (n === 2 && UI.aba === 'pedir') indicacao = 'Pedido registado. Passe às Compras para escolher os fornecedores.';
      if (n === 6 && UI.aba === 'gerencia') indicacao = 'A autorização permite agora emitir a nota de encomenda.';
      if (n === 10 && p.fase === 'disponivel' && UI.aba === 'armazem') indicacao = 'A obra já pode levantar o material. Consulte o pedido.';
    }
    avancar = irPara(dest, p);
  } else if (dest === 'obra') {
    guia.obraVista = true;
    guardar();
    if (p.estatistica) avancar = irPara('relatorio', p);
    else terminar = true;
  } else if (dest === 'relatorio') terminar = true;

  const conta = terminar && n !== 11 ? 'Percurso concluído' : 'passo '+n+' de 11';
  const facto = p ? '<span>obra '+esc(p.obra)+'</span>' : '<span>Quem pede</span>';
  el.hidden = false;
  el.setAttribute('aria-label','Percurso guiado');
  el.dataset.passo = String(n);
  el.dataset.proprio = p && UI.foco === p.ref ? '1' : '0';
  el.dataset.destino = dest;
  el.dataset.local = local ? '1' : '0';
  el.innerHTML = `<div class="guia-n"><strong>${conta}</strong>${facto}</div>
    <p>${esc(indicacao)}</p>
    ${avancar}
    <button type="button" class="${terminar ? 'bt v' : 'texto'}" data-testar="sair">${terminar ? 'Concluir' : 'Sair do percurso'}</button>
    <span class="guia-progresso" aria-hidden="true" style="--avanco:${(terminar ? 100 : n / 11 * 100).toFixed(2)}%"></span>`;
  ajustarAltura();

  // A ficha é construída depois da faixa. Só então se conhece a proposta escolhida
  // e a posição da linha na obra ou na estatística.
  queueMicrotask(() => {
    if (!guia || !p) return;
    // A faixa já confirma a mudança de estado. Uma segunda mensagem taparia o botão no telemóvel.
    const aviso = $('#torrada');
    if (UI.ultimo?.ref === p.ref && aviso && !aviso.classList.contains('falha')) aviso.hidden = true;
    if (!local || !aqui(dest,p)) return;
    if (p.fase === 'comparar') {
      const botao = $('#painel-compra [data-cs-ok=propor]');
      const requerida = $('#painel-compra [name=justificacao]')?.required;
      el.querySelector('p').textContent = botao ?
        (requerida ? 'Justifique a escolha e use «' : 'Compare as propostas e use «')+botao.textContent.trim()+'».' :
        'Sem proposta válida. Registe ou corrija uma resposta.';
    }
    if (dest === 'relatorio') {
      const linha = Array.from($('#tab-est')?.rows || []).find(tr => tr.dataset.fornecedor === p.estatistica.f);
      if (linha) {
        linha.classList.add('guia-resultado');
        revelar(linha, true);
      }
    }
    if (dest === 'obra') {
      const selecionado = $('#v-obra .acomp.sel');
      const fechado = selecionado?.closest('details');
      if (fechado) fechado.open = true;
      revelar(selecionado, true);
    }
    ajustarAltura();
    if (movel() && (dest === 'compras' || dest === 'gerencia')) {
      revelar($('#v-'+dest+' .fichap .acao .bt.v.grande'));
    }
  });
}
// Quando a ação fica atrás da navegação inferior, mantenha o cabeçalho da ficha à vista.
function revelar(alvo, centrar = false) {
  if (!alvo || !alvo.offsetWidth) return;
  const abas = $('.abas');
  const fundo = getComputedStyle(abas).position === 'fixed' ? abas.getBoundingClientRect().top : innerHeight;
  const r = alvo.getBoundingClientRect();
  if (r.bottom < fundo-10 && r.top > $('#guia').getBoundingClientRect().bottom) return;
  if (centrar) {
    const cabeca = alvo.closest('#v-obra')?.querySelector('.fc') || alvo.closest('.grupo')?.querySelector('h3');
    const espaco = $('#guia').offsetHeight + (movel() ? 0 : $('.topo-barra').offsetHeight) + 10;
    if (cabeca && r.bottom - cabeca.getBoundingClientRect().top + espaco + 10 <= fundo)
      scrollBy(0, cabeca.getBoundingClientRect().top - espaco);
    else alvo.scrollIntoView({block:'center'});
  }
  else if (movel() && r.bottom > fundo-10) {
    const topo = $('#guia').getBoundingClientRect().top;
    const falta = r.bottom - fundo + 12;
    scrollBy(0, topo > 0 && falta < topo ? topo : falta);
  }
}
UI.guia = mostrarGuia;
function exemplo() {
  // Dá tempo para a entrega em dois dias úteis prevista no exemplo, mesmo à sexta-feira.
  const data = new Date(UI.hoje+'T12:00:00Z');
  for (let d=3;d>0;) {
    data.setUTCDate(data.getUTCDate()+1);
    if (data.getUTCDay()%6 && !Motor.feriado(data.toISOString())) d--;
  }
  const prazo = data.toISOString().slice(0,10).split('-').reverse().join('/');
  UI.preencherFrase('4 rodízios com travão para a obra P26003 até '+prazo);
  $('#por-frase').open = false;
  $('#f-urg').value = '4';
  $('#f-urg').dispatchEvent(new Event('input',{bubbles:true}));
  $('#f-notas').value = 'A montagem está parada por falta dos rodízios.';
  $('#guia p').textContent = 'A montagem está parada. Confira os dados em «Rever o pedido».';
  $('#guia [data-testar=exemplo]').remove();
  ajustarAltura();
  const bt = $('#v-pedir [data-pi=rever]');
  bt.focus({preventScroll:true});
  revelar(bt);
}
document.addEventListener('click',async e=>{
  if (guia && !guia.ref && e.target.closest('[data-pi=limpar]')) mostrarGuia();
  const b=e.target.closest('[data-testar]');if(!b)return;
  switch(b.dataset.testar){
    case 'cem': {
      UI.guiaSair();
      const p=cem();
      if(p)return UI.ir('gerencia',p.ref);
      const feita=UI.estado.pedidos.find(x=>x.escolhida?.comIva===100&&x.sempreGerencia);
      return dialogo(`<h3>A compra de 100,00 € já foi decidida</h3><p>${feita?'Obra '+esc(feita.obra)+' · '+esc(Motor.fases[feita.fase])+'. ':''}Pode consultar o pedido ou recomeçar o ensaio.</p>
        <div class="botoes">${feita?'<button class="bt v" data-ui="ir" data-dest="gerencia" data-ref="'+esc(feita.ref)+'">Ver o pedido</button>':''}<button class="bt" data-ui="repor">Recomeçar o ensaio</button><button class="bt" data-ui="fechar">Fechar</button></div>`);
    }
    case 'seguir':
      guia={ref:null};guardar();
      await UI.ir('pedir');
      break;
    case 'exemplo':
      if (!guia || guia.ref) return;
      if (UI.aba!=='pedir') await UI.ir('pedir');
      if (UI.modoPedir!=='novo' || !UI.aberta) {UI.modoPedir='novo';UI.aberta=true;UI.render();}
      if ($('#f-obra')) exemplo();
      break;
    case 'sair':
      UI.guiaSair();
      UI.fita?.();
      document.querySelectorAll('.guia-resultado').forEach(tr => tr.classList.remove('guia-resultado'));
      break;
  }
});
window.addEventListener('resize',() => {
  if (guia?.ref && UI.estado && $('#guia').dataset.local !== (aqui($('#guia').dataset.destino,UI.pedido(guia.ref))?'1':'0')) mostrarGuia();
});
globalThis.vTestar=vTestar;
})();
