/* 4x4 Multitrabalhos · Compras e Gerência
 * Mantém os dois ecrãs da v4. A interface nunca altera diretamente os registos.
 * Cada ato segue para o motor através da mesma camada de dados.
 */
(() => {
  'use strict';
  const urgencias = ['Por confirmar', 'Tranquila', 'Normal', 'Urgente', 'Muito urgente', 'Extremamente urgente'];
  const euros = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
  const decimal = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 3 });
  const horaPT = new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Lisbon' });
  const eur = v => v == null ? 'Por confirmar' : euros.format(v);
  const num = v => v == null ? 'Por confirmar' : decimal.format(v);
  const dia = v => v ? String(v).slice(0, 10).split('-').reverse().join('/') : 'Por confirmar';
  const hora = v => v ? horaPT.format(new Date(v)) : 'Por confirmar';
  const paraComprar = p => (Math.round(p.qtd * 1000) - Math.round(p.reservado * 1000)) / 1000;
  const saldoNE = p => (Math.round(paraComprar(p) * 1000) - Math.round(p.recebido * 1000)) / 1000;
  const dias = n => n == null ? 'Por confirmar' : n === 0 ? 'No dia' : n === 1 ? '1 dia útil' : num(n) + ' dias úteis';
  const km = n => n == null ? 'Distância por confirmar' : num(n) + ' km';
  const porUrgencia = (a, b) => b.urgencia - a.urgencia || a.prazo.localeCompare(b.prazo) || b.ref.localeCompare(a.ref);
  const plural = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);
  const dataUtil = (iso, n) => {
    if (n == null) return '';
    const data = new Date(iso + 'T12:00:00Z');
    let restantes = Number(n);
    if (!Number.isInteger(restantes) || restantes < 0 || restantes > 3650) return '';
    while (restantes > 0) {
      data.setUTCDate(data.getUTCDate() + 1);
      if (data.getUTCDay() % 6) restantes--;
    }
    return data.toISOString().slice(0, 10);
  };
  const semTexto = mensagem => `<p class="vazio">${mensagem}</p>`;
  const detalhe = (titulo, conteudo, aberto = false) => `<details class="cs-resumo" ${aberto ? 'open' : ''}><summary>${titulo}</summary>${conteudo}</details>`;
  const faltam = (n, un) => UI.QU(n,un);
  const info = (titulo, valor) => valor == null || valor === '' ? '' : `<dt>${titulo}</dt><dd>${esc(valor)}</dd>`;
  const escolher = (name, titulo, opcoes, atual) => `<label class="campo"><span>${titulo}</span><select name="${name}" required>${opcoes.map(([valor,rotulo]) => `<option value="${esc(valor)}" ${valor === atual ? 'selected' : ''}>${esc(rotulo)}</option>`).join('')}</select></label>`;
  const entrada = (name, titulo, valor, extra = '', tipo = 'text') => `<label class="campo"><span>${titulo}</span><input type="${tipo}" name="${name}" value="${esc(valor)}" ${extra}></label>`;
  const obrigatorio = '<span class="ob" aria-label="obrigatório">●</span>';
  const botao = (acao, texto, p, estilo = 'fino', extra = '') => `<button type="button" class="bt ${estilo}" data-cs="${acao}" ${p ? `data-ref="${esc(p.ref)}"` : ''} ${extra}>${texto}</button>`;
  const form = (tipo, p, campos, texto, classe = 'p', modal = false, extra = '') =>
    `<form class="cs-form" data-cs-form="${tipo}" data-ref="${esc(p.ref)}" ${extra}>
      ${campos}<p class="cs-erro" role="alert" hidden></p>
      <div class="botoes"><button type="submit" class="bt ${classe}" data-cs-ok="${tipo}">${texto}</button>
      ${modal ? botao('cancelar','Cancelar',null,'') : ''}</div>
    </form>`;

  const esc = valor => UI.esc(valor == null ? '' : valor);
  const dados = () => UI.estado;
  const hoje = () => UI.hoje;
  const regra = p => p?.regras || dados().regras;
  const estado = p => Motor.fases[p.fase] || 'Por confirmar';
  const ativo = p => !['recusado', 'entregue', 'levantado', 'anulado'].includes(p.fase);
  const aguarda = p => p.fase === 'autorizar' || p.fase === 'levantamento';
  const atraso = p => p.fase==='encomendado' && p.prevista && p.prevista < hoje() && saldoNE(p) > 0;
  const esperado = p => p.fase === 'encomendado' && p.prevista === hoje();
  const empresa = id => UI.forn(id)?.nome || 'Fornecedor por confirmar';
  const nomeObra = p => [p.obra, UI.obra(p.obra)?.nome].filter(Boolean).join(' · ');
  const resumo = p => `${esc(p.pc || p.ref)} · ${faltam(p.pc ? paraComprar(p) : p.qtd,p.un)} · ${esc(p.material)}`;
  const prioridade = p => urgencias[p.urgencia] || urgencias[0];
  const historico = p => UI.historico(p.ref);
  const novoSeguimento = p => p.seguimento?.some(x => Motor.hoje(x.quando) === hoje());
  const encerrado = p => ['recusado','anulado','levantado','entregue','disponivel'].includes(p.fase);
  const descricao = p => {
    if (p.fase === 'compras') return p.sempreGerencia ? 'Nova cotação pedida pela gerência' : 'Por cotar';
    if (p.fase === 'autorizar' && p.pergunta && !p.resposta) return 'Responder à gerência';
    if (p.fase === 'diferenca') return 'Resolver diferença na receção';
    if (p.fase !== 'encomendado') return estado(p);
    const situacao = atraso(p) ? 'Em atraso' : esperado(p) ? 'Chega hoje' : p.prevista ? 'Chega a ' + dia(p.prevista) : 'Data por confirmar';
    const parcial = p.recebido > 0 ? `Recebida em parte · faltam ${num(saldoNE(p))} ${p.un} · ` : '';
    return parcial + situacao + (novoSeguimento(p) ? ' · contacto registado' : ' · confirmar hoje');
  };
  const marca = p => `<span class="estado ${atraso(p) || ['diferenca','recusado'].includes(p.fase) ? 'verm' :
    ['disponivel','levantado','entregue','autorizado','encomendado'].includes(p.fase) ? 'ver' : 'lar'}">${esc(descricao(p))}</span>`;
  const legenda = p => `<p class="det">Obra ${esc(p.obra)} · ${dia(p.prazo)} · ${esc(prioridade(p))} · ${esc(p.quem)}</p>`;
  const infoForn = f => {
    if (f?.fiabilidade != null) return num(f.fiabilidade) + ' % de fiabilidade';
    const est = f && Motor.estatistica ? Motor.estatistica(dados(),f.id) : f?.est;
    if (!est?.n) return 'Sem avaliações';
    return `${plural(est.n,'entrega','entregas')}${est.prazo != null ? ` · ${num(est.prazo)} % no prazo` : ''}`;
  };
  function verFoto(foto,alt) {
    if (typeof foto !== 'string') return '';
    const src = UI.ensaio
      ? (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(foto) ? foto : null)
      : (/^\/api\/foto\/[a-f0-9]{64}\?perfil=(?:compras|gerencia)$/.test(foto) &&
        foto.endsWith('?perfil=' + UI.ator.perfil) ? foto : null);
    return src ? `<img class="cs-foto" loading="lazy" src="${esc(src)}" alt="${esc(alt)}">` : '';
  }
  const rececoes = p => (p.rececoes || []).map(r =>
    `<div class="aviso"><time>${hora(r.quando)}</time><p><b>${esc(r.ref)} · ${faltam(r.qtd,p.un)}</b> · ${esc(({bom:'Em bom estado',danificado:'Danificado',errado:'Artigo errado',a_mais:'A mais'})[r.estado] || 'Por conferir')}</p>
      ${r.motivo ? `<p>${esc(r.motivo)}</p>` : ''}
      ${r.resolvida ? 'Diferença tratada · ' + esc(r.resolucao) : r.validada ? 'Entrada validada · ' + esc(r.loc) : 'Sem entrada no stock'}
      ${verFoto(r.foto,'Fotografia da receção ' + r.ref)}</div>`).join('');

  // Escolha de habituais e novas opções. Não sai qualquer pedido para o exterior.
  function candidatos(p) {
    const tipo = UI.artigo(p.artigoId)?.tipo;
    const lista = dados().fornecedores.filter(f => !f.bloqueado && f.ativo !== false);
    return lista.sort((a,b) => Number(!!b.tipos?.includes(tipo)) - Number(!!a.tipos?.includes(tipo)) ||
      Number(!!b.habitual) - Number(!!a.habitual) || (a.km ?? Infinity) - (b.km ?? Infinity));
  }
  function artigosNovos(p, lista) {
    const artigo = UI.artigo(p.artigoId);
    if (artigo?.comprado || !artigo?.tipo || !UI.ensaio) return '';
    const opcoes = lista.filter(f => f.tipos?.includes(artigo.tipo)).slice(0,3);
    if (!opcoes.length || !['roda','painel','parafuso','fita','lata','tubo','disco','placa'].includes(artigo.tipo)) return '';
    return `<p class="nota lar"><b>Sem compras anteriores.</b> Consulte as opções fictícias abaixo. Cada ligação abre a ficha local do fornecedor.</p>
      <div class="opcoes">${opcoes.map((f,i) => `<div class="opcao">
      ${UI.desenho(artigo.tipo, ['#3F6614','#A8470B','#123F73'][i])}<h4>${esc(artigo.nome)}</h4>
      <p>${esc(f.nome)} · ${km(f.km)} · ${dias(f.dias)}</p>
      <a class="bt fino" href="#cs-forn-${esc(f.id)}">Ver fornecedor</a></div>`).join('')}</div>`;
  }
  const minimo = p => Math.max(5,regra(p).minimo || 5);
  function notaFornecedores(n, min) {
    const faltam = min - n;
    return `<b>${plural(n,'fornecedor escolhido','fornecedores escolhidos')}.</b> ${faltam > 0 ?
      `${faltam === 1 ? 'Falta 1' : 'Faltam ' + faltam} para o mínimo de ${min}.` :
      'O pedido fica registado no painel. Nenhum email será enviado.'}`;
  }
  function listaFornecedores(p) {
    const lista = candidatos(p), n = Math.min(6,lista.length), min = minimo(p);
    const tipo = UI.artigo(p.artigoId)?.tipo;
    return `${p.sempreGerencia ? `<p class="nota lar"><b>A gerência pediu outra cotação.</b> ${esc(p.motivo)}<br>A decisão volta à gerência, independentemente do valor.</p>` : ''}
      ${artigosNovos(p,lista)}
      <h3 class="espaco">A quem pedir cotação</h3>
      <p class="dica">Escolha pelo menos ${min} fornecedores. Pode retirar os que não interessam à obra.</p>
      <div class="fila">${lista.map((f,i) => `<label class="item cs-forn" id="cs-forn-${esc(f.id)}">
        <input type="checkbox" class="cs-fornecedor" name="fornecedores" value="${esc(f.id)}" ${i<n ? 'checked' : ''}>
        <span><b>${esc(f.nome)}</b><span class="det" style="display:block">${f.tipos?.includes(tipo) ? 'Fornece este tipo de artigo' : 'Gama a confirmar'} · ${km(f.km)} · ${infoForn(f)}</span></span>
        <span class="estado ${f.habitual ? 'ver' : 'lar'}">${f.habitual ? 'Habitual' : 'Novo'}</span>
      </label>`).join('') || semTexto('Sem fornecedores ativos.')}</div>
      <p id="conta-forn" class="nota ${n < min ? 'lar' : ''}" aria-live="polite">${notaFornecedores(n,min)}</p>
      ${botao('cotar','Pedir cotação',p,'p',`aria-describedby="conta-forn" ${n < min ? 'disabled' : ''}`)}`;
  }

  // As condições económicas da resposta incluem todos os portes e encargos.
  function editorResposta(p,f) {
    const c = p.cotacoes.find(x => x.f === f);
    if (!c) return;
    const recebida = c.estado === 'respondeu';
    const condicoes = [['','Escolher'],['sim','Cumpre'],['nao','Não cumpre']];
    const quantidades = [['','Escolher'],['sim','Toda'],['nao','Incompleta']];
    const emTexto = v => v == null ? '' : String(v).replace('.',',');
    UI.dialogo(`<h3>${recebida ? 'Corrigir a resposta' : 'Registar a resposta'}</h3>
      <p>${esc(empresa(f))} · ${resumo(p)}</p>` + form('resposta', p,
      `<p>Indique o total para ${faltam(paraComprar(p),p.un)}, com portes e outros encargos. Deixe em branco o que desconhece.</p>
        <div class="linha2">
          ${entrada('semIva','Total sem IVA (€)',emTexto(c.semIva),'inputmode="decimal" maxlength="15" placeholder="Por confirmar"')}
          ${entrada('comIva','Total com IVA (€)',emTexto(c.comIva),'inputmode="decimal" maxlength="15" placeholder="Por confirmar"')}
        </div><div class="linha2">
          ${entrada('dias','Entrega em dias úteis',c.dias,'min="0" step="1" inputmode="numeric" placeholder="Por confirmar"','number')}
          ${entrada('validade','Válida até',c.validade,'','date')}
        </div><div class="linha2">
          ${escolher('cumpre','Características ' + obrigatorio,condicoes,c.cumpre == null ? '' : c.cumpre ? 'sim' : 'nao')}
          ${escolher('qtdCompleta','Quantidade ' + obrigatorio,quantidades,c.qtdCompleta == null ? '' : c.qtdCompleta ? 'sim' : 'nao')}
        </div>
        <p>${recebida ? 'A versão anterior fica no histórico. ' : ''}Se faltar o valor sem IVA, só a gerência decide. Se faltar apenas o total com IVA, o limite da compra é verificado com a taxa de 23 %.</p>`,
      'Guardar cotação','p',true,`data-f="${esc(f)}"`));
  }
  function respostas(p) {
    const n = p.cotacoes.filter(c => c.estado === 'respondeu').length;
    return `<h3 class="espaco">Respostas dos fornecedores</h3>
      <p class="dica">${n} de ${p.cotacoes.length} · ${n ? 'Já pode comparar ou registar mais respostas.' : 'Para comparar, registe pelo menos uma resposta.'}</p>
      <div class="fila">${p.cotacoes.map(c => `<div class="item">
        <div><h4>${esc(empresa(c.f))}</h4>
        ${c.estado === 'respondeu' ? `<span class="estado ver">Resposta recebida</span>
        <p class="det">${eur(c.comIva)} com IVA · ${dias(c.dias)}</p>` : '<span class="estado">À espera</span>'}</div>
        <div class="acoes">${botao('resposta',c.estado === 'respondeu' ? 'Corrigir' : 'Registar resposta',p,'fino',`data-f="${esc(c.f)}"`)}</div>
      </div>`).join('')}</div>
      <div class="botoes cs-botoes">${botao('comparar','Comparar respostas',p,'p',n ? '' : 'disabled')}
        ${UI.ensaio && n < p.cotacoes.length ? botao('simular','Simular respostas',p,'') : ''}
      </div>${UI.ensaio && n < p.cotacoes.length ? '<p class="nota">A simulação usa dados fictícios apenas para as respostas em falta. Preserva as que já registou.</p>' : ''}`;
  }

  // A escolha antes de «Propor» pertence ao formulário. É a confirmação que fica no histórico.
  let escolha = null;
  const caducou = c => c?.validade && c.validade < hoje();
  const podePropor = c => c?.estado === 'respondeu' && c.cumpre && c.qtdCompleta && !caducou(c);
  const impedimento = c => c.estado !== 'respondeu' ? 'Sem resposta' : caducou(c) ? 'Validade ultrapassada' :
    !c.cumpre && !c.qtdCompleta ? 'Características e quantidade diferentes' :
    !c.cumpre ? 'Características diferentes' : !c.qtdCompleta ? 'Quantidade insuficiente' : '';
  function comparar(p) {
    if (p.fase === 'comparar' || !p.comparacao) return Motor.comparar(dados(),p,UI.agora);
    const comparacao = {porque:p.comparacao.porque};
    for (const tipo of ['melhor','perto','barato','rapido','carac']) {
      const id = p.comparacao[tipo];
      comparacao[tipo] = p.cotacoes.find(c => c.f === (id?.f ?? id));
    }
    return comparacao;
  }
  function etiquetas(c,r) {
    return [['perto','Mais perto'],['barato','Mais barato'],['rapido','Mais rápido'],
      ['carac','Características e quantidade'],['melhor','Melhor opção']]
      .filter(([k]) => c.f === r[k]?.f)
      .map(([k,t]) => `<span class="marca m-${k}">${t}</span>`).join('');
  }
  function tabela(p,r,proposta,editar) {
    const n = p.cotacoes.filter(c => c.estado === 'respondeu').length;
    const linhas = p.cotacoes.map(c => {
      const selecionada = proposta?.f === c.f;
      const empresaAtual = UI.forn(c.f);
      const ref = `data-f="${esc(c.f)}"`;
      const escolherEsta = editar && podePropor(c) ?
        botao('escolher',selecionada ? 'Escolhida' : 'Escolher',p,selecionada ? 'fino p' : 'fino',`${ref} aria-pressed="${!!selecionada}"`) :
        selecionada ? '<span class="marca m-melhor">Proposta escolhida</span>' : '';
      const editarCot = editar ? botao('resposta',c.estado === 'respondeu' ? 'Corrigir' : 'Registar resposta',p,'fino',ref) : '';
      const fornecedor = `<td><b>${esc(empresa(c.f))}</b><small>${infoForn(empresaAtual)}</small>${etiquetas(c,r)}
        <div class="cs-escolha">${escolherEsta}${editarCot}</div></td>`;
      return `<tr class="${selecionada ? 'melhor' : ''}">${fornecedor}
        ${c.estado !== 'respondeu' ? '<td colspan="3" data-r="Resposta">Sem resposta</td>' :
        `<td data-r="Totais"><b>${c.comIva == null ? 'Por confirmar' : eur(c.comIva)}</b> com IVA
          <small>${eur(c.semIva)} sem IVA</small></td>
          <td data-r="Entrega">${dias(c.dias)}<small>${km(empresaAtual?.km)}</small>
          <small>${c.validade ? 'Válida até ' + dia(c.validade) : 'Validade por confirmar'}</small></td>
          <td data-r="Pedido">${impedimento(c) ? `<span class="marca m-nao">${impedimento(c)}</span>` : 'Cumpre tudo'}</td>`}
        </tr>`;
    }).join('');
    return `<h3 class="espaco">Comparação · ${plural(n,'resposta','respostas')} de ${p.cotacoes.length}</h3>
      ${r.melhor ? `<div class="porque"><b>Melhor opção · ${esc(empresa(r.melhor.f))}</b>${esc(r.porque)}</div>` :
        `<p class="nota lar">${esc(r.porque || 'Sem recomendação. Confira as condições e a fiabilidade dos fornecedores.')}</p>`}
      <div class="tab-wrap"><table class="ficha cs-tabela">
        <thead><tr><th>Fornecedor</th><th>Totais</th><th>Entrega</th><th>Características e quantidade</th></tr></thead>
        <tbody>${linhas}</tbody></table></div>`;
  }
  function proposta(p) {
    const r = comparar(p);
    const selecionada = escolha?.ref === p.ref && p.cotacoes.find(c => c.f === escolha.f && podePropor(c));
    const c = selecionada || (podePropor(r.melhor) ? r.melhor : p.cotacoes.find(podePropor));
    let html = tabela(p,r,c,true);
    if (!c) return html + '<p class="nota lar">Nenhuma cotação em vigor cumpre as características e a quantidade pedidas. Registe outra resposta ou corrija a existente antes de avançar.</p>';
    const decisao = Motor.exige(dados(),p,c);
    const diferente = r.melhor && c.f !== r.melhor.f;
    const justificar = diferente || !decisao;
    const regras = regra(p);
    const base = regras.comIva ? 'com IVA' : 'sem IVA';
    const valor = regras.comIva ? c.comIva : c.semIva;
    const porQue = p.sempreGerencia ? 'A gerência já interveio e decide novamente.' :
      c.semIva == null ? 'Falta o total sem IVA. A gerência decide.' :
      `Limite de ${eur(regras.limite)} ${base}. ${decisao ? 'É necessária autorização da gerência.' : 'As compras decidem e informam a gerência.'}`;
    const calculado = c.comIva == null && c.semIva != null && regras.comIva ?
      '<br>Na falta do valor com IVA, o limite é aferido com a taxa de 23 %.' : '';
    html += form('propor',p,`<div class="nota ${decisao ? 'lar' : ''}"><b>${esc(empresa(c.f))} · ${eur(valor)} ${base}</b><br>${porQue}${calculado}</div>
      ${entrada('justificacao', (diferente ? 'Porquê esta proposta em vez da recomendada' : 'Justificação') +
        (justificar ? ' ' + obrigatorio : ' <em>facultativa</em>'), '', (justificar ? 'required minlength="5"' : '') + ' maxlength="500" placeholder="Indique o motivo da escolha"')}`,
      decisao ? 'Pedir autorização à gerência' : 'Comprar e informar a gerência', decisao ? 'l' : 'v',false,`data-f="${esc(c.f)}"`);
    return html;
  }

  function mensagemDecisao(p) {
    return p.pergunta ? `<div class="nota lar"><b>Pergunta da gerência</b><p>${esc(p.pergunta)}</p>
      ${p.resposta ? `<b>Resposta de Compras</b><p>${esc(p.resposta)}</p>` : '<p>A decisão aguarda a resposta de Compras.</p>'}
      </div>` : '';
  }
  function porDecidir(p) {
    return mensagemDecisao(p) +
      (p.pergunta && !p.resposta ? botao('responder','Responder à gerência',p,'p') : '<p class="nota lar">A proposta está com a gerência. A encomenda fica bloqueada até à decisão.</p>') +
      `<div class="botoes">${botao('retirar','Retirar a proposta',p)}
        ${UI.ensaio ? botao('gerencia','Ver na gerência',p) : ''}</div>`;
  }
  function emitir(p) {
    if (caducou(p.escolhida)) return '<p class="nota lar">A aprovação caducou. Atualize a resposta do fornecedor antes de encomendar. A nova proposta volta à gerência.</p>' +
      botao('resposta','Atualizar a cotação',p,'p',`data-f="${esc(p.escolhida.f)}"`);
    const prevista = dataUtil(hoje(),p.escolhida.dias);
    return `<p class="nota">${p.compradoSem ? 'A gerência recebeu o aviso.' : 'A gerência autorizou a compra.'} Confirme a data e o registo no CentralGest.</p>
      <h3 class="espaco">Nota de encomenda</h3>
      ${form('encomendar',p,
        `${entrada('prevista','Data prevista de entrega','',`min="${hoje()}"`,'date')}
        <p class="dica">Se a data não estiver combinada, deixe o campo vazio.</p>
        ${prevista ? botao('sugerir','Usar a previsão da cotação · ' + dia(prevista),p) : ''}
        <div class="linha3 cs-documento">
          ${escolher('tipoCG','Documento ' + obrigatorio,[['','Escolher'],['501','501'],['502','502']],'')}
          ${entrada('serie','Série ' + obrigatorio,'','required maxlength="20"')}
          ${entrada('numero','Número ' + obrigatorio,'','required pattern="[0-9]+" inputmode="numeric" maxlength="20"')}
        </div><p class="dica">${UI.ensaio ? 'Use uma referência fictícia, por exemplo 501, série E, n.º 123.' : 'Transcreva a referência do registo manual.'} O painel não escreve no CentralGest.</p>`,
        'Emitir a nota de encomenda')}`;
  }
  function seguimento(p) {
    let html = `<p class="nota ${atraso(p)? 'lar' : ''}"><b>${esc(p.ne)} · ${esc(empresa(p.escolhida.f))}</b><br>
      CentralGest · ${esc(p.tipoCG)} / ${esc(p.serie)} / ${esc(p.numero)}<br>
      Data prevista · ${dia(p.prevista)}<br>
      Entrada validada · ${faltam(p.recebido,p.un)} de ${faltam(paraComprar(p),p.un)}</p>`;
    if (p.fase === 'encomendado') {
      html += `<h3 class="espaco">Seguimento diário</h3><p class="dica">${novoSeguimento(p) ? 'Já há um contacto registado hoje.' : 'Confirme com o fornecedor o que falta entregar.'} Faltam ${faltam(saldoNE(p),p.un)}.</p>
        ${atraso(p) ? '<p class="nota lar"><b>Encomenda em atraso.</b> O lembrete ao fornecedor fica apenas no painel.</p>' : ''}
        ${form('seguir',p,`${entrada('nota','Contacto ou ponto de situação ' + obrigatorio,'','required maxlength="500" placeholder="Ex. O fornecedor confirmou a expedição"')}
            ${entrada('prevista','Nova data prevista <em>se mudou</em>','',`min="${hoje()}"`,'date')}
            <p class="dica">Em branco, mantém a previsão anterior. As alterações ficam visíveis à obra, ao armazém e a quem pediu.</p>`,'Atualizar o seguimento')}`;
    } else if (p.fase === 'diferenca') {
      const r = p.rececoes[p.rececoes.length-1];
      html += `<div class="nota lar"><b>Diferença na receção · ${esc(r.ref)}</b><p>${esc(r.motivo)} · ${faltam(r.qtd,p.un)}</p>
        <p>Este material não entrou em stock. A nova entrega fica pendente até haver uma resolução.</p>${verFoto(r.foto,'Fotografia da diferença')}</div>
        ${botao('resolver','Registar resolução e aguardar substituição',p,'p')}`;
    } else if (p.fase === 'chegou' || p.fase === 'conferido') {
      html += `<p class="nota">O armazém ainda tem de ${p.fase === 'chegou' ? 'conferir esta entrega' : 'validar a entrada desta entrega'}.</p>`;
    }
    if (p.seguimento?.length) html += detalhe('Contactos com o fornecedor · ' + p.seguimento.length,
      p.seguimento.slice().reverse().map(x => `<div class="aviso"><time>${hora(x.quando)} · ${esc(x.autor)}</time>
        <p>${esc(x.nota)}</p>Previsão · ${dia(x.prevista)}</div>`).join(''));
    if (p.rececoes?.length) html += detalhe('Receções · ' + p.rececoes.length,rececoes(p));
    return html;
  }


  function painelCompra(p) {
    const foto = verFoto(p.foto,'Fotografia do material pedido');
    let html = `<div class="cs-topo-ficha">${botao('voltar','Voltar à lista')}</div>
      <h3>${resumo(p)}</h3>${marca(p)}
      <dl class="kv">
        ${info('Obra',nomeObra(p))}${info('Prazo',dia(p.prazo) + ' · ' + prioridade(p))}
        ${info('Pedido por',p.quem)}${info('Referência',p.ref)}
        ${p.reservado > 0 && ativo(p) ? `<dt>Já reservado</dt><dd>${faltam(p.reservado,p.un)} de ${faltam(p.qtd,p.un)}</dd>` : ''}
        ${info('Fornecedor sugerido',p.fornSug)}${info('Notas',p.notas)}
        ${p.escolhida ? info('Proposta',empresa(p.escolhida.f)) +
          info('Total com IVA',eur(p.escolhida.comIva)) + info('Total sem IVA',eur(p.escolhida.semIva)) +
          info('Justificação',p.justificacao) : ''}
      </dl>${foto ? detalhe('Fotografia do pedido',foto) : ''}`;
    if (p.fase === 'compras') html += listaFornecedores(p);
    else if (p.fase === 'cotacao') html += respostas(p);
    else if (p.fase === 'comparar') html += proposta(p);
    else if (p.fase === 'autorizar') html += porDecidir(p);
    else if (p.fase === 'autorizado') html += emitir(p);
    else if (p.fase === 'recusado') html += `<p class="nota lar"><b>Pedido recusado pela gerência.</b> ${esc(p.motivo)} O pedido ficou encerrado.</p>`;
    else if (p.ne) html += seguimento(p);
    if (p.escolhida && p.cotacoes.length) html += detalhe('Ver comparação',tabela(p,comparar(p),p.escolhida,false));
    if (p.respostasAnteriores?.length) html += detalhe('Respostas anteriores', p.respostasAnteriores.map(c =>
      `<div class="aviso"><time>${hora(c.quando)}</time><p><b>${esc(empresa(c.f))}</b> · ${eur(c.comIva)} com IVA · ${eur(c.semIva)} sem IVA · ${dias(c.dias)}</p></div>`).join(''));
    if (p.consultasAnteriores?.length) html += detalhe('Consultas anteriores', p.consultasAnteriores.map(x =>
      `<div class="aviso"><time>${hora(x.quando)}</time>${tabela(x,comparar({...p,...x,fase:'anterior'}),null,false)}</div>`).join(''));
    return html + `<h3 class="espaco">Histórico</h3>${historico(p)}`;
  }

  function linhaPedido(p,selecionado) {
    return `<div class="item ${selecionado ? 'sel' : ''}"><div><h4>${resumo(p)}</h4>
      ${legenda(p)}${marca(p)}</div><div class="acoes">
      ${botao('abrir',selecionado ? 'Aberto' : 'Abrir',p,selecionado ? 'fino p' : 'fino',`aria-label="Abrir ${esc(p.pc || p.ref)}"`)}</div></div>`;
  }
  function centralGest(pedidos) {
    const notas = pedidos.filter(p => p.ne);
    const lista = notas.map(p => `<div class="item"><div>
      <h4>${esc(p.ne)} · ${esc(empresa(p.escolhida.f))}</h4>
      <p class="det">${esc(p.tipoCG)} · ${esc(p.serie)} · n.º ${esc(p.numero)} · obra ${esc(p.obra)}</p>
      <p>${faltam(paraComprar(p),p.un)} · ${esc(p.material)}</p>
      <span class="estado ver">Referência registada</span></div>
      <div class="acoes">${botao('abrir','Ver nota',p)}</div></div>`).join('');
    return detalhe('CentralGest · ' + plural(notas.length,'nota de encomenda','notas de encomenda'),
      `<p class="dica">A referência é transcrita ao emitir a nota de encomenda. A conferência automática com o CentralGest está desligada.</p>
       ${lista || semTexto('Sem notas registadas.')}`);
  }
  function fornecedores(pedidos) {
    const lista = dados().fornecedores.map(f => {
      const encomendas = pedidos.filter(p => p.ne && p.escolhida?.f === f.id);
      const consultas = pedidos.filter(p => p.cotacoes?.some(x => x.f === f.id) || p.escolhida?.f === f.id);
      return detalhe(esc(f.nome) + ' · ' + plural(encomendas.length,'encomenda','encomendas'),
        `<p class="dica">${infoForn(f)} · ${km(f.km)}</p>${consultas.map(p => linhaPedido(p,false)).join('') || semTexto('Sem consultas em curso.')}`);
    }).join('');
    return detalhe('Fornecedores · ' + dados().fornecedores.length,lista || semTexto('Sem fornecedores.'));
  }
  const fila = p => p.fase === 'diferenca' || (p.fase === 'autorizar' && p.pergunta && !p.resposta) ? 0 :
    p.fase === 'compras' ? 1 : ['comparar','autorizado'].includes(p.fase) || atraso(p) ? 2 :
    ['cotacao','encomendado'].includes(p.fase) ? 3 : 4;
  let filtro = '';
  function vCompras() {
    const node = document.querySelector('#v-compras');
    if (!node.hasChildNodes()) {
      filtro = '';
      escolha = null;
    }
    const pedidos = dados().pedidos.filter(p => p.pc).sort((a,b) => fila(a)-fila(b) || porUrgencia(a,b));
    const lista = pedidos.filter(p => !encerrado(p));
    const novos = lista.filter(p => p.fase === 'compras');
    const pendentes = lista.filter(p => p.fase === 'encomendado' && !novoSeguimento(p));
    const visiveis = lista.filter(p => !filtro || String(p.urgencia) === filtro);
    const arquivo = pedidos.filter(encerrado);
    const p = pedidos.find(p => p.ref === UI.foco && (!filtro || visiveis.includes(p))) || visiveis[0];
    const opcoes = urgencias.map((u,i) => `<option value="${i || ''}" ${filtro === String(i) ? 'selected' : ''}>${i ? u : 'Todas as urgências'}</option>`).join('');
    node.innerHTML = `<h2>Compras</h2>
      <p class="lead">Hoje há ${plural(pendentes.length,'encomenda por confirmar','encomendas por confirmar')} e ${plural(lista.filter(p=>p.fase==='diferenca').length,'diferença por resolver','diferenças por resolver')}.</p>
      ${novos.length ? `<div class="alerta" role="status">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7v5l-2 3v1h18v-1l-2-3V9a7 7 0 0 0-7-7zm0 20a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3z" fill="currentColor"/></svg>
        <span>${plural(novos.length,'pedido por cotar','pedidos por cotar')} · ${novos.map(x=>esc(x.pc)).join(', ')}<br>Consulte pelo menos cinco fornecedores.</span>
        ${botao('atalho', novos.length===1 ? 'Abrir ficha' : 'Abrir ' + esc(novos[0].pc).replace('-','‑'),novos[0],'fino p')}</div>` : ''}
      <div class="duas">
        <div class="bloco" id="cs-fila">
          <div class="cs-linha"><h3>Pedidos de compra</h3>
            <select id="cs-urgencia" aria-label="Filtrar por urgência">${opcoes}</select>
          </div>
          <div class="fila">${visiveis.map(x => linhaPedido(x,x === p)).join('') || semTexto(filtro ? 'Sem pedidos com esta urgência.' : 'Sem compras pendentes.')}</div>
          ${centralGest(pedidos)}
          ${fornecedores(pedidos)}
          ${arquivo.length ? detalhe('Compras tratadas · ' + arquivo.length,arquivo.map(x=>linhaPedido(x,x===p)).join('')) : ''}
        </div>
        <div class="bloco lar" id="painel-compra" tabindex="-1">${p ? painelCompra(p) : semTexto('Abra um pedido para ver a ficha e o passo seguinte.')}</div>
      </div>`;
  }

  // Gerência. Os pedidos de esclarecimento mantêm a decisão neste perfil.
  function decisao(p) {
    const bloqueada = (p.pergunta && !p.resposta) || caducou(p.escolhida);
    const autorizar = botao('autorizar',p.pc ? 'Autorizar' : 'Autorizar o levantamento',p,'v',bloqueada ? 'disabled' : '');
    const recusar = botao('recusar','Recusar',p,'');
    const cab = `<div class="cima"><h4>Obra ${esc(nomeObra(p))}</h4>
      ${p.escolhida ? `<span class="falta">${eur(p.escolhida.comIva)}<small>com IVA</small></span>` : ''}</div>
      <h4>${resumo(p)}</h4><p class="det">${dia(p.prazo)} · ${esc(prioridade(p))} · ${esc(p.quem)}</p>`;
    if (p.fase === 'levantamento') return `<div class="acomp">${cab}
        <p class="nota">O material está reservado. O armazém espera a decisão para o entregar.</p>
        <div class="botoes">${autorizar}${recusar}</div></div>`;
    const r = comparar(p);
    return `<div class="acomp" id="cs-decisao-${esc(p.ref)}">${cab}
      <p class="nota"><b>As compras propõem ${esc(empresa(p.escolhida.f))}.</b>
        ${p.justificacao ? esc(p.justificacao) : ''} ${p.escolhida.semIva == null ? 'O valor sem IVA está por confirmar.' : ''}</p>
      ${mensagemDecisao(p)}
      ${caducou(p.escolhida) ? '<p class="nota lar">A validade terminou. Peça outra cotação.</p>' : ''}
      ${matchMedia('(max-width:719.98px)').matches ?
        detalhe('Comparar as propostas · ' + (r.melhor ? 'sugestão ' + esc(empresa(r.melhor.f)) : 'sem recomendação'),tabela(p,r,p.escolhida,false)) :
        tabela(p,r,p.escolhida,false)}
      <div class="botoes cs-botoes">${autorizar}${botao('outra','Pedir outra cotação',p,'')}${recusar}
        ${p.pergunta && !p.resposta ? '' : botao('perguntar','Preciso de mais informação',p,'')}
      </div>${detalhe('Histórico do pedido',historico(p))}</div>`;
  }
  function regras() {
    const r = dados().regras;
    const linha = (k,titulo,valor,texto) => `<div class="regra">
      <div><b>${titulo}</b><small>${valor}</small></div>
      ${UI.ensaio ? botao('regra',texto,null,'fino',`data-regra="${k}" aria-pressed="${r[k]}"`) : ''}</div>`;
    return `<h3>Regras por confirmar</h3>
      <p class="dica">${UI.ensaio ? 'Pode ensaiar as duas hipóteses. Cada alteração aplica-se apenas aos novos pedidos.' : 'Os pedidos seguem as regras em vigor na data de abertura.'}</p>
      ${linha('levantarPrecisa','1. Levantar material do stock precisa de aprovação?',r.levantarPrecisa ? 'Sim, espera pela gerência' : 'Não, o armazém entrega logo',r.levantarPrecisa ? 'Dispensar aprovação' : 'Pedir aprovação')}
      ${linha('comIva',`2. Os ${eur(r.limite)} são com ou sem IVA?`,r.comIva ? 'Com IVA' : 'Sem IVA',r.comIva ? 'Usar sem IVA' : 'Usar com IVA')}
      ${linha('exatoPede',`E se o valor for exatamente ${eur(r.limite)}?`,r.exatoPede ? 'Decide a gerência' : 'Decidem as compras',r.exatoPede ? 'Passar às compras' : 'Passar à gerência')}`;
  }
  // O valor encomendado é distinto de um custo efetivo. Uma soma parcial
  // identifica sempre quantas notas ainda não têm o total sem IVA.
  function grupos(lista,chave) {
    const mapa = new Map();
    for (const p of lista) {
      const k = chave(p);
      if (!mapa.has(k)) mapa.set(k,[]);
      mapa.get(k).push(p);
    }
    return Array.from(mapa.values());
  }
  function encomendasDoMes(pedidos) {
    const mes = hoje().slice(0,7);
    const notas = pedidos.filter(p => p.ne && p.encomendadaEm && Motor.hoje(p.encomendadaEm).slice(0,7) === mes);
    const linha = p => `<div class="item"><div><h4>${esc(p.ne)} · ${esc(p.material)}</h4>
      <p class="det">${eur(p.escolhida.semIva)} sem IVA · obra ${esc(p.obra)} · ${esc(empresa(p.escolhida.f))}</p></div>
      ${botao('historico','Ver registo',p)}</div>`;
    function por(k,titulo) {
      return grupos(notas,k).map(l => {
        const conhecidas = l.filter(p => p.escolhida.semIva != null);
        const cent = conhecidas.reduce((s,p) => s + Math.round(p.escolhida.semIva*100),0);
        const n = l.length - conhecidas.length;
        const valor = !conhecidas.length ? 'Por confirmar' : !n ? eur(cent/100) :
          `Subtotal de ${eur(cent/100)} · ${plural(n,'nota por confirmar','notas por confirmar')}`;
        return detalhe(esc(titulo(l[0])) + ' · ' + valor,l.map(linha).join(''));
      }).join('');
    }
    return detalhe('Encomendas deste mês · ' + notas.length,
      !notas.length ? semTexto('Sem notas emitidas este mês.') :
      `<p class="dica">Valores sem IVA das notas emitidas, agrupados de duas formas. As notas sem preço conhecido ficam por confirmar.</p>
       ${detalhe('Por obra',por(p=>p.obra,nomeObra))}
       ${detalhe('Por fornecedor',por(p=>p.escolhida.f,p=>empresa(p.escolhida.f)))}`);
  }
  function propostasDoDia(pedidos) {
    const datas = new Map();
    for (const e of dados().eventos) if (e.tipo==='propor') datas.set(e.ref,Motor.hoje(e.quando));
    const atuais = pedidos.filter(p=>p.escolhida && p.fase!=='recusado' && datas.has(p.ref));
    const base = regra().comIva ? 'comIva' : 'semIva';
    const cent = p => p.escolhida[base] == null ? null : Math.round(p.escolhida[base]*100);
    const conjuntos = grupos(atuais,p=>datas.get(p.ref)+'/'+p.escolhida.f).filter(l=>l.length>1);
    const lista = conjuntos.map(l=>{
      const conhecidas = l.filter(p=>cent(p)!=null);
      if (!conhecidas.length) return '';
      const valor = conhecidas.reduce((s,p)=>s+cent(p),0);
      if (valor<=Math.round(regra().limite*100)) return '';
      return `<div class="aviso"><b>${dia(datas.get(l[0].ref))} · ${esc(empresa(l[0].escolhida.f))}</b>
        <p>${l.map(p=>esc(p.pc)).join(', ')} · ${conhecidas.length<l.length?'Subtotal conhecido de ':''}${eur(valor/100)}</p></div>`;
    }).filter(Boolean);
    return detalhe('Somas acima do limite por dia e fornecedor · ' + lista.length,
      `<p class="dica">Só aparecem os conjuntos de propostas do mesmo dia que, com os totais conhecidos, ultrapassam ${eur(regra().limite)} ${base==='comIva'?'com IVA':'sem IVA'}. Cada compra mantém a sua decisão individual.</p>
       ${lista.join('')||semTexto('Nenhum conjunto identificado.')}`);
  }
  function vGerencia() {
    const pedidos = dados().pedidos.slice().sort(porUrgencia);
    const aDecidir = pedidos.filter(aguarda);
    const emCurso = pedidos.filter(ativo);
    const diretas = pedidos.filter(p=>p.compradoSem);
    const r = regra();
    document.querySelector('#v-gerencia').innerHTML = `<h2>Gerência</h2>
      <p class="lead">${r.exatoPede ? 'A partir de' : 'Acima de'} ${eur(r.limite)} ${r.comIva ? 'com IVA' : 'sem IVA'}, a gerência decide. As compras de valor desconhecido também pedem autorização.</p>
      <div class="duas">
        <div class="bloco lar">
          <h3>Para autorizar · ${aDecidir.filter(p=>!p.pergunta||p.resposta).length}${aDecidir.some(p=>p.pergunta&&!p.resposta)?' · A aguardar Compras · '+aDecidir.filter(p=>p.pergunta&&!p.resposta).length:''}</h3>
          ${aDecidir.map(decisao).join('') || semTexto('Sem decisões pendentes.')}
          <h3 class="espaco">Compras diretas · para sua informação</h3>
          <div class="fila">${diretas.map(p=>`<div class="item"><div><h4>${resumo(p)}</h4>
            <p class="det">Obra ${esc(p.obra)} · ${esc(empresa(p.escolhida.f))} · ${eur(p.escolhida.comIva)} com IVA</p>
            <p>${esc(p.justificacao)}</p></div>${botao('historico','Ver registo',p)}</div>`).join('') || semTexto('Ainda não há compras diretas.')}</div>
        </div>
        <div class="bloco">
          ${regras()}
          <h3 class="espaco">Em andamento · ${emCurso.length}</h3>
          <div class="fila">${emCurso.map(p=>`<div class="item"><div><h4>${resumo(p)}</h4>${legenda(p)}${marca(p)}</div>
            <div class="acoes">${botao('historico','Ver registo',p)}</div></div>`).join('') || semTexto('Sem pedidos em andamento.')}</div>
          ${encomendasDoMes(pedidos)}
          ${propostasDoDia(pedidos)}
          ${detalhe('Pedidos encerrados',pedidos.filter(p=>!ativo(p)).map(p=>`<div class="item"><div><h4>${resumo(p)}</h4>${marca(p)}<p>${esc(p.fase === 'recusado' ? p.motivo : '')}</p></div>${botao('historico','Ver registo',p)}</div>`).join('') || semTexto('Sem pedidos encerrados.'))}
        </div>
      </div>`;
  }


  const camposAcao = {
    recusar: ['Recusar o pedido', 'A recusa encerra o pedido e liberta o material reservado. Quem pediu fica a saber que a compra não segue.', 'motivo', 'Motivo da recusa', 'Recusar'],
    outra: ['Pedir outra cotação', 'As compras voltam à consulta de fornecedores. A próxima proposta volta à gerência.', 'motivo', 'O que deve mudar', 'Pedir outra cotação'],
    retirar: ['Retirar a proposta', 'O pedido regressa à comparação. A proposta seguinte terá sempre de passar pela gerência.', 'motivo', 'Motivo da retirada', 'Retirar a proposta'],
    perguntar: ['Pedir informação', 'A decisão mantém-se na gerência até receber a resposta de Compras.', 'pergunta', 'Pergunta para Compras', 'Registar pergunta'],
    responder: ['Responder à gerência', '', 'resposta', 'Resposta de Compras', 'Registar resposta'],
    resolver: ['Resolver a diferença', 'Registe o que ficou combinado para a substituição. O material fica de fora do stock e a quantidade em falta continua por receber.', 'motivo', 'Resolução acordada', 'Confirmar a resolução']
  };
  function abrirAcao(tipo,p) {
    const [titulo,nota,name,rotulo,confirmar] = camposAcao[tipo];
    const min = tipo === 'retirar' ? 10 : 5;
    UI.dialogo(`<h3>${titulo}</h3><p>${resumo(p)} · obra ${esc(p.obra)}</p>` + form(tipo,p,
      `<p>${tipo === 'responder' ? esc(p.pergunta) : nota}</p>
      <label class="campo"><span>${rotulo} ${obrigatorio} <em>mínimo de ${min} caracteres</em></span>
        <textarea required name="${name}" minlength="${min}" maxlength="2000"></textarea></label>`,confirmar,'p',true));
  }
  function dinheiro(v) {
    const s = v.trim();
    if (!s) return null;
    if (!/^[0-9]{1,12}([,.][0-9]{1,2})?$/.test(s) || Number(s.replace(',','.')) <= 0) {
      throw new Error('Indique um total positivo, sem separador dos milhares e com até duas casas decimais. Por exemplo, 1234,56. Se o valor não for conhecido, deixe em branco.');
    }
    return Number(s.replace(',','.'));
  }
  function ler(t) {
    const valor = k => t.elements.namedItem(k).value.trim();
    const opcional = k => valor(k) || null;
    const tipo = t.dataset.csForm;
    switch (tipo) {
      case 'resposta': {
        const semIva = dinheiro(valor('semIva'));
        const comIva = dinheiro(valor('comIva'));
        if (semIva != null && comIva != null && comIva < semIva)
          throw new Error('O total com IVA não pode ser inferior ao total sem IVA.');
        const prazo = opcional('dias');
        if (prazo && !/^[0-9]{1,4}$/.test(prazo)) throw new Error('Indique os dias úteis de entrega em número inteiro.');
        return {f:t.dataset.f, comIva, semIva, dias:prazo == null ? null : Number(prazo), validade:opcional('validade'),
          cumpre:valor('cumpre') === 'sim', qtdCompleta:valor('qtdCompleta') === 'sim'};
      }
      case 'propor': {
        const justificacao = opcional('justificacao');
        if (t.elements.namedItem('justificacao').required && (!justificacao || justificacao.length < 5))
          throw new Error('A escolha precisa de uma justificação com pelo menos cinco caracteres.');
        return {f:t.dataset.f,justificacao};
      }
      case 'encomendar':
        return {prevista:opcional('prevista'),tipoCG:valor('tipoCG'),serie:valor('serie'),numero:valor('numero')};
      case 'seguir':
        return {prevista:opcional('prevista'),nota:valor('nota')};
      default: {
        const k = camposAcao[tipo][2], texto = valor(k);
        if (texto.length < (tipo === 'retirar' ? 10 : 5)) throw new Error('Complete o texto antes de confirmar.');
        return {[k]:texto};
      }
    }
  }
  function mostrar(alvo) {
    const node = document.querySelector(alvo);
    if (!node || node.closest('[hidden]')) return;
    if (node.getBoundingClientRect().top < 70 || node.getBoundingClientRect().top > innerHeight * 0.6)
      node.scrollIntoView({block:'start'});
  }
  document.addEventListener('submit',async e => {
    const t = e.target.closest('.cs-form[data-cs-form]');
    if (!t) return;
    e.preventDefault();
    const p = UI.pedido(t.dataset.ref), tipo = t.dataset.csForm;
    const erro = t.querySelector('.cs-erro');
    erro.hidden = true;
    try {
      if (!p) throw new Error('Abra novamente a ficha deste pedido.');
      const campos = ler(t);
      if (!await UI.executar(tipo,p.ref,campos)) return;
      escolha = null;
      if (UI.ator.perfil === 'compras') mostrar('#painel-compra');
      else mostrar('#v-gerencia');
    } catch (x) {
      erro.hidden = false;
      erro.textContent = x.message;
      erro.scrollIntoView({block:'nearest'});
    }
  });
  document.addEventListener('change',e => {
    const el = e.target;
    if (el.id === 'cs-urgencia') {
      filtro = el.value;
      vCompras();
      document.querySelector('#cs-urgencia').focus({preventScroll:true});
    }
    if (!el.matches('.cs-fornecedor')) return;
    const botao = document.querySelector('#painel-compra [data-cs=cotar]');
    const n = document.querySelectorAll('#painel-compra .cs-fornecedor:checked').length;
    const min = minimo(UI.pedido(botao.dataset.ref));
    botao.disabled = n < min;
    const conta = document.querySelector('#conta-forn');
    conta.innerHTML = notaFornecedores(n,min);
    conta.classList.toggle('lar', n < min);
  });

  // Simulação deliberada no aparelho. Nunca substitui respostas anteriores.
  let aSimular = false;
  async function simular(p) {
    if (!UI.ensaio || aSimular || p.fase !== 'cotacao' || UI.ator.perfil !== 'compras') return;
    const pendentes = p.cotacoes.filter(c => c.estado !== 'respondeu');
    const quantidade = pendentes.length === p.cotacoes.length ? pendentes.length - 1 : pendentes.length;
    const artigo = UI.artigo(p.artigoId);
    aSimular = true;
    try {
      for (let i=0;i<quantidade;i++) {
        const f = UI.forn(pendentes[i].f);
        const atual = UI.pedido(p.ref);
        if (!UI.ensaio || !atual || atual.fase !== 'cotacao' || UI.ator.perfil !== 'compras') break;
        if (atual.cotacoes.some(c => c.f === f.id && c.estado === 'respondeu')) continue;
        const portes = f.km > 100 ? 9.5 : f.km > 30 ? 4 : 0;
        const base = artigo?.preco == null || f.f == null ? null : Math.round((artigo.preco * f.f * paraComprar(p) + portes) * 100);
        const semIva = base > 0 ? base / 100 : null;
        const comIva = base > 0 ? Math.round(base * 1.23) / 100 : null;
        const ok = await UI.executar('resposta',p.ref,{f:f.id,comIva,semIva,dias:f.dias ?? null,
          validade:dataUtil(hoje(),15),cumpre:i!==2,qtdCompleta:i!==3});
        if (!ok) return;
      }
    } finally { aSimular = false; }
    mostrar('#painel-compra [data-cs=comparar]');
  }
  document.addEventListener('click',async e => {
    const b = e.target.closest('button[data-cs]');
    if (!b || b.disabled) return;
    const {cs,ref,f} = b.dataset;
    const p = ref ? UI.pedido(ref) : null;
    if (cs === 'cancelar') return UI.fechar();
    if (cs === 'voltar') return mostrar('#cs-fila');
    if (cs === 'regra' && UI.ensaio) {
      const r = dados().regras;
      const valores = {comIva:r.comIva, exatoPede:r.exatoPede, levantarPrecisa:r.levantarPrecisa};
      const k = b.dataset.regra;
      if (!Object.prototype.hasOwnProperty.call(valores,k)) return;
      valores[k] = !valores[k];
      return UI.executar('regras',null,valores);
    }
    if (!p) return UI.avisar('Escolha um pedido válido.',true);
    if (Object.prototype.hasOwnProperty.call(camposAcao,cs)) return abrirAcao(cs,p);
    switch (cs) {
      case 'sugerir': {
        const campo = document.querySelector('#painel-compra [name=prevista]');
        campo.value = dataUtil(hoje(),p.escolhida.dias);
        campo.focus();
        break;
      }
      case 'atalho':
      case 'abrir':
        escolha = null;
        if (filtro && (String(p.urgencia) !== filtro || encerrado(p))) filtro = '';
        UI.focar(ref);
        mostrar('#painel-compra');
        break;
      case 'historico':
        UI.focar(ref);
        UI.dialogo(`<h3>${resumo(p)}</h3>${legenda(p)}${marca(p)}${historico(p)}
          <div class="botoes">${botao('cancelar','Fechar',null,'p')}</div>`);
        break;
      case 'gerencia': if (UI.ensaio) UI.ir('gerencia',ref); break;
      case 'cotar': {
        const fornecedores = Array.from(document.querySelectorAll('#painel-compra .cs-fornecedor:checked'),el=>el.value);
        if (await UI.executar('cotar',ref,{fornecedores})) mostrar('#painel-compra');
        break;
      }
      case 'resposta': editorResposta(p,f); break;
      case 'simular': await simular(p); break;
      case 'comparar':
        escolha = null;
        if (await UI.executar('comparar',ref)) mostrar('#painel-compra');
        break;
      case 'escolher': {
        const anterior = document.querySelector('#painel-compra [name=justificacao]')?.value;
        escolha = {ref,f};
        UI.focar(ref);
        const motivo = document.querySelector('#painel-compra [name=justificacao]');
        if (motivo && anterior) motivo.value = anterior;
        mostrar('#painel-compra [data-cs-form=propor]');
        break;
      }
      case 'autorizar':
        if (await UI.executar('autorizar',ref)) mostrar('#v-gerencia');
        break;
    }
  });
  globalThis.vCompras = vCompras;
  globalThis.vGerencia = vGerencia;
})();
