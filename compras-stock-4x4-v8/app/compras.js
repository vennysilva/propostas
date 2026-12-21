/* 4x4 Multitrabalhos · Compras e Gerência
 * A interface nunca altera diretamente os registos.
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
  const dias = n => n == null ? 'Por confirmar' : n === 0 ? 'No próprio dia' : n === 1 ? '1 dia útil' : num(n) + ' dias úteis';
  const km = n => n == null ? 'Distância por confirmar' : num(n) + ' km';
  const porUrgencia = (a, b) => b.urgencia - a.urgencia || a.prazo.localeCompare(b.prazo) || a.ref.localeCompare(b.ref);
  const noGuia = p => UI.ensaio && UI.noGuia?.(p);
  const plural = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);
  const dataUtil = (iso, n) => {
    if (n == null) return '';
    const data = new Date(iso + 'T12:00:00Z');
    let restantes = Number(n);
    if (!Number.isInteger(restantes) || restantes < 0 || restantes > 3650) return '';
    while (restantes > 0) {
      data.setUTCDate(data.getUTCDate() + 1);
      if (data.getUTCDay() % 6 && !Motor.feriado(data.toISOString())) restantes--;
    }
    return data.toISOString().slice(0, 10);
  };
  const semTexto = mensagem => `<p class="vazio">${mensagem}</p>`;
  const detalhe = (titulo, conteudo, aberto = false) => `<details class="cs-resumo" ${aberto ? 'open' : ''}><summary>${titulo}</summary>${conteudo}</details>`;
  const faltam = (n, un) => UI.QU(n,un);
  const info = (titulo, valor) => valor == null || valor === '' ? '' : `<dt>${titulo}</dt><dd>${esc(valor)}</dd>`;
  const escolher = (name, titulo, opcoes, atual) => `<label class="campo"><span>${titulo}</span><select name="${name}" required>${opcoes.map(([valor,rotulo]) => `<option value="${esc(valor)}" ${valor === atual ? 'selected' : ''}>${esc(rotulo)}</option>`).join('')}</select></label>`;
  const entradaData = (name, titulo, valor, minimo='') => `<div class="campo"><label for="${name}">${titulo}</label>${Datas.campo(name, titulo, valor, minimo)}</div>`;
  const entrada = (name, titulo, valor, extra = '', tipo = 'text') => `<label class="campo"><span>${titulo}</span><input type="${tipo}" name="${name}" value="${esc(valor)}" ${extra}></label>`;
  const obrigatorio = '<span class="ob" aria-label="obrigatório">●</span>';
  const botao = (acao, texto, p, estilo = 'fino', extra = '') => `<button type="button" class="bt ${estilo}" data-cs="${acao}" ${p ? `data-ref="${esc(p.ref)}"` : ''} ${extra}>${texto}</button>`;
  const form = (tipo, p, campos, texto, classe = 'p', modal = false, extra = '') =>
    `<form class="cs-form" novalidate data-cs-form="${tipo}" data-ref="${esc(p.ref)}" ${extra}>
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
  const resumo = p => `${esc(p.pc || p.ref)} · ${UI.quantidadePedido(p)} · ${esc(p.material)}`;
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
    const parcial = p.recebido > 0 ? `Recebida em parte · ${UI.porReceber(saldoNE(p),p.un)} · ` : '';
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
    return `<details class="mais"><summary>Artigo nunca comprado · ${opcoes.length} opções de ensaio</summary>
      <div class="cs-artigo">${UI.desenho(artigo.tipo)}
      <div><h4>${esc(artigo.nome)}</h4>
      ${opcoes.map(f => `<p><b>${esc(f.nome)}</b><span>${km(f.km)} · ${dias(f.dias)}</span></p>`).join('')}</div></div></details>`;
  }
  const minimo = p => Math.max(5,regra(p).minimo || 5);
  function notaFornecedores(n, min) {
    const faltam = min - n;
    return faltam > 0 ? `<b>${plural(n,'fornecedor escolhido','fornecedores escolhidos')}.</b> ${faltam === 1 ? 'Falta 1' : 'Faltam ' + faltam} para o mínimo de ${min}.` :
      `<b>${n} fornecedores escolhidos</b> (mínimo ${min}). Sem envio externo.`;
  }
  function listaFornecedores(p) {
    const lista = candidatos(p), min = minimo(p), n = Math.min(noGuia(p) ? min : Math.max(6,min),lista.length);
    const tipo = UI.artigo(p.artigoId)?.tipo;
    return `${p.sempreGerencia ? `<p class="nota lar"><b>A gerência pediu outra cotação.</b> ${esc(p.motivo)}<br>A decisão volta à gerência, independentemente do valor.</p>` : ''}
      <p id="conta-forn" aria-live="polite">${notaFornecedores(n,min)}</p>
      <div class="decidir">${botao('cotar','Pedir cotação',p,'v grande',`aria-describedby="conta-forn" ${n < min ? 'disabled' : ''}`)}</div>
      <details class="mais"><summary>Ver ou mudar os fornecedores</summary>
      <div class="fila">${lista.map((f,i) => `<label class="item cs-forn" id="cs-forn-${esc(f.id)}">
        <input type="checkbox" class="cs-fornecedor" name="fornecedores" value="${esc(f.id)}" ${i<n ? 'checked' : ''}>
        <span><b>${esc(f.nome)}</b><span class="det" style="display:block">${f.habitual ? 'Habitual' : 'Novo'} · ${km(f.km)} · ${infoForn(f)}${f.tipos?.includes(tipo) ? '' : ' · gama a confirmar'}</span></span>
      </label>`).join('') || semTexto('Sem fornecedores ativos.')}</div></details>
      ${artigosNovos(p,lista)}`;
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
          ${entrada('dias','Dias úteis até à 4x4',c.dias,'min="0" max="9999" step="1" inputmode="numeric" placeholder="Por confirmar"','number')}
          ${entradaData('validade','Válida até',c.validade)}
        </div><div class="linha2">
          ${escolher('cumpre','Características ' + obrigatorio,condicoes,c.cumpre == null ? '' : c.cumpre ? 'sim' : 'nao')}
          ${escolher('qtdCompleta','Quantidade ' + obrigatorio,quantidades,c.qtdCompleta == null ? '' : c.qtdCompleta ? 'sim' : 'nao')}
        </div>
        <p>${recebida ? 'A versão anterior fica no histórico. ' : ''}Se faltar o valor sem IVA, só a gerência decide. Se faltar apenas o total com IVA, o limite da compra é verificado com a taxa de 23 %.</p>`,
      'Guardar cotação','p',true,`data-f="${esc(f)}"`));
  }
  function respostas(p) {
    const n = p.cotacoes.filter(c => c.estado === 'respondeu').length;
    const simula = UI.ensaio && n < p.cotacoes.length;
    return `<p><b>Respostas recebidas · ${n} de ${p.cotacoes.length}</b></p>
      <div class="decidir">${n ? botao('comparar','Comparar respostas',p,'v grande') : simula ? botao('simular','Simular respostas',p,'v grande') : botao('comparar','Comparar respostas',p,'v grande','disabled')}</div>
      <details class="mais" id="cs-respostas"${!UI.ensaio && !n ? ' open' : ''}><summary>Registar ou corrigir uma resposta</summary>
      <div class="fila">${p.cotacoes.map(c => `<div class="item">
        <div><h4>${esc(empresa(c.f))}</h4>
        <p class="det">${c.estado === 'respondeu' ? eur(c.comIva) + '&nbsp;com&nbsp;IVA · ' + dias(c.dias) : 'À espera'}</p></div>
        <div class="acoes">${botao('resposta',c.estado === 'respondeu' ? 'Corrigir' : 'Registar resposta',p,'fino',`data-f="${esc(c.f)}"`)}</div>
      </div>`).join('')}</div>
      ${n && simula ? '<div class="botoes">' + botao('simular','Simular as que faltam',p,'') + '</div>' : ''}
      ${simula ? '<p class="dica">A simulação usa dados fictícios e mantém as respostas já registadas.</p>' : ''}</details>`;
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
  // A ordem visual segue o critério usado na comparação. A recomendação,
  // a elegibilidade e as cinco marcas provêm sempre do motor.
  function rapidez(p) {
    const data = p.fase === 'comparar' ? hoje() : p.comparacao?.dia || hoje();
    return p.urgencia >= 3 || p.prazo < dataUtil(data,6);
  }
  function ordenar(p,r) {
    const acaoRapida = rapidez(p);
    const ordem = c => c.f === r.melhor?.f ? 0 : podePropor(c) ? 1 : c.estado === 'respondeu' ? 2 : 3;
    const primeiro = c => acaoRapida ? c.dias : c.comIva;
    const segundo = c => acaoRapida ? c.comIva : c.dias;
    return p.cotacoes.slice().sort((a,b) => ordem(a)-ordem(b) ||
      (primeiro(a) ?? Infinity) - (primeiro(b) ?? Infinity) ||
      (segundo(a) ?? Infinity) - (segundo(b) ?? Infinity));
  }
  function razao(p,r) {
    const m = r.melhor;
    if (!m) return 'Sem recomendação.';
    const previsao = dataUtil(hoje(),m.dias);
    if (previsao && previsao > p.prazo) return 'Atenção ao prazo. Mesmo esta proposta chega depois da data pedida.';
    if (!rapidez(p)) return 'O preço foi decisivo entre as propostas elegíveis.';
    // Só se compara a diferença de preço com uma alternativa que cumpre o pedido.
    const b = r.barato;
    if (b && podePropor(b) && b.comIva != null && m.comIva != null && b.comIva < m.comIva &&
      b.dias != null && m.dias != null && b.dias > m.dias) {
      return 'Chega ' + dias(b.dias - m.dias) + ' antes da proposta mais barata, por mais ' +
        eur((Math.round(m.comIva*100)-Math.round(b.comIva*100))/100) + '.';
    }
    return 'O prazo de entrega foi decisivo entre as propostas elegíveis.';
  }
  const montante = c => c.comIva != null ? eur(c.comIva) + '&nbsp;com&nbsp;IVA' :
    c.semIva != null ? eur(c.semIva) + '&nbsp;sem&nbsp;IVA · total com IVA por confirmar' : 'Total por confirmar';
  // Quadro completo: todos os dados de cada proposta. Abre a pedido.
  function tabela(p,r,proposta) {
    const linhas = ordenar(p,r).map(c => {
      const selecionada = proposta?.f === c.f, f = UI.forn(c.f);
      return `<tr class="${selecionada ? 'melhor' : ''}"><td><b>${esc(empresa(c.f))}</b><small>${infoForn(f)}</small><small>${notas(c,r,selecionada) || '&nbsp;'}</small></td>
        ${c.estado !== 'respondeu' ? '<td colspan="3" data-r="Resposta">Sem resposta</td>' :
        `<td data-r="Totais" class="totais"><b>${c.comIva == null ? 'Por confirmar' : eur(c.comIva)}</b>&nbsp;com&nbsp;IVA
          <small>${eur(c.semIva)}&nbsp;sem&nbsp;IVA</small></td>
          <td data-r="Entrega">${dias(c.dias)}<small>${km(f?.km)}</small>
          <small>${c.validade ? 'Válida até ' + dia(c.validade) : 'Validade por confirmar'}</small></td>
          <td data-r="Pedido">${impedimento(c) ? `<span class="marca m-nao">${impedimento(c)}</span>` : 'Cumpre tudo'}</td>`}
        </tr>`;
    }).join('');
    return `<p class="dica">${esc(r.porque || 'Sem recomendação.')}</p><div class="tab-wrap"><table class="ficha cs-tabela">
        <thead><tr><th>Fornecedor</th><th>Totais</th><th>Até à 4x4</th><th>Características e quantidade</th></tr></thead>
        <tbody>${linhas}</tbody></table></div>`;
  }
  const notas = (c,r,selecionada) => [selecionada && 'proposta escolhida', c.f === r.melhor?.f && 'melhor opção', c.f === r.barato?.f && 'mais barato',
    c.f === r.rapido?.f && 'mais rápido', c.f === r.perto?.f && 'mais perto', c.f === r.carac?.f && 'melhor em características e quantidade'].filter(Boolean).join(' · ');
  // Quadro curto: só o que decide (total com IVA, prazo e se cumpre), com a escolha.
  function quadro(p,r,proposta,editar) {
    const resp = ordenar(p,r).filter(c => c.estado === 'respondeu');
    const linhas = resp.map(c => {
      const selecionada = proposta?.f === c.f;
      const acao = selecionada ? '<span class="marca m-melhor">Escolhida</span>' :
        editar && podePropor(c) ? botao('escolher','Escolher',p,'fino',`data-f="${esc(c.f)}"`) : '';
      return `<tr class="${selecionada ? 'melhor' : ''}"><td><b>${esc(empresa(c.f))}</b></td>
        <td data-r="Total" class="totais n"><b>${c.comIva == null ? 'Por confirmar' : eur(c.comIva)}</b>${c.comIva == null ? '' : '&nbsp;<small>com&nbsp;IVA</small>'}</td>
        <td data-r="Até à 4x4">${dias(c.dias)}</td>
        <td data-r="Pedido">${impedimento(c) ? `<span class="marca m-nao">${impedimento(c)}</span>` : 'Cumpre'}</td>
        <td class="cs-escolha">${acao}</td></tr>`;
    }).join('');
    return `<div class="tab-wrap"><table class="ficha cs-tabela curta">
        <thead><tr><th>${plural(resp.length,'resposta','respostas')} de ${p.cotacoes.length}</th><th class="n">Total</th><th>Até à 4x4</th><th>Pedido</th><th>Escolha</th></tr></thead>
        <tbody>${linhas}</tbody></table></div>
      ${detalhe('Critérios e dados das propostas',tabela(p,r,proposta))}`;
  }
  function proposta(p) {
    const r = comparar(p);
    const selecionada = escolha?.ref === p.ref && p.cotacoes.find(c => c.f === escolha.f && podePropor(c));
    const c = selecionada || (podePropor(r.melhor) ? r.melhor : ordenar(p,r).find(podePropor));
    const corrigir = `<details class="mais" id="cs-respostas"><summary>Registar ou corrigir uma resposta</summary><div class="fila">${p.cotacoes.map(x => `<div class="item"><div><h4>${esc(empresa(x.f))}</h4></div>
      <div class="acoes">${botao('resposta',x.estado === 'respondeu' ? 'Corrigir' : 'Registar resposta',p,'fino',`data-f="${esc(x.f)}"`)}</div></div>`).join('')}</div></details>`;
    if (!c) return '<p class="nota lar">Nenhuma cotação em vigor cumpre as características e a quantidade pedidas. Registe outra resposta ou corrija a existente.</p>' + quadro(p,r,null,true) + corrigir;
    const decisao = Motor.exige(dados(),p,c);
    const diferente = r.melhor && c.f !== r.melhor.f;
    const justificar = diferente || !decisao;
    const porQue = p.sempreGerencia ? 'A Gerência já interveio neste pedido e decide outra vez.' :
      c.semIva == null ? 'Falta o total sem IVA: decide a Gerência.' :
      decisao ? `A partir de ${eur(Motor.limite)} com IVA, inclusive, decide a Gerência.` : `Abaixo de ${eur(Motor.limite)} com IVA: as Compras compram e informam.`;
    const calculado = c.comIva == null && c.semIva != null ? ' Sem o total com IVA, o limite confere-se a 23\u00a0%.' : '';
    const exemplo = noGuia(p) && !justificar && c.f === r.melhor?.f && rapidez(p)
      ? 'Entrega mais rápida.' : '';
    const rotulo = !r.melhor || diferente ? 'Escolha' : 'Melhor opção';
    const prazoEscolhido = dataUtil(hoje(),c.dias);
    const atrasoEscolhido = prazoEscolhido && prazoEscolhido > p.prazo;
    const motivo = diferente ? 'Melhor opção · ' + empresa(r.melhor.f) + '. ' +
      (atrasoEscolhido ? 'A alternativa chega depois do prazo.' : 'Justifique a alteração.') : razao(p,r);
    const entrega = c.dias == null ? 'Prazo por confirmar' : c.dias === 0 ? 'No próprio dia' : dias(c.dias) + ' até à 4x4';
    const enviar = form('propor',p,`<div class="porque cs-proposta">
        <b>${rotulo} · ${esc(empresa(c.f))}</b>
        <strong>${montante(c)} · ${entrega}</strong>
        <span>${esc(motivo)}</span></div>
        <p class="cs-criterio">${porQue}${calculado}</p>
        ${entrada('justificacao', (diferente ? 'Porquê outra proposta?' : 'Justificação') +
        (justificar ? ' ' + obrigatorio : ' <em>facultativa</em>'), exemplo, (justificar ? 'required minlength="5"' : '') + ' maxlength="500"')}`,
      decisao ? 'Pedir autorização à gerência' : 'Comprar e informar a gerência', 'v grande',false,`data-f="${esc(c.f)}"`);
    return `<div class="cs-comparar">${enviar}<div class="cs-quadro">${quadro(p,r,c,true)}${corrigir}</div></div>`;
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
    const prevista = dataUtil(hoje(),p.escolhida.dias), guiado = noGuia(p);
    let exemplo = 123;
    const usados = new Set(dados().pedidos.filter(x=>x.tipoCG==='501' && x.serie==='E').map(x=>x.numero));
    while (usados.has(String(exemplo))) exemplo++;
    const legenda = guiado && prevista ? 'Entrega prevista · ' + dia(prevista) + ' · alterar' : 'Entrega prevista (opcional)';
    return `<p><b>${esc(empresa(p.escolhida.f))} · ${montante(p.escolhida)}.</b> ${p.compradoSem ? 'A Gerência foi informada.' : 'Autorizada pela Gerência.'}</p>
      ${form('encomendar',p,
        `<div class="linha3 cs-documento">
          ${escolher('tipoCG','Documento ' + obrigatorio,[['','Escolher'],['501','501'],['502','502']],guiado ? '501' : '')}
          ${entrada('serie','Série ' + obrigatorio,guiado ? 'E' : '','required maxlength="20"')}
          ${entrada('numero','Número ' + obrigatorio,guiado ? exemplo : '','required pattern="[0-9]+" inputmode="numeric" maxlength="20"')}
        </div>
        <details class="mais cs-previsao"><summary>${legenda}</summary>
        ${entradaData('prevista','Data prevista de entrega',guiado ? prevista : '',hoje())}
        ${prevista ? botao('sugerir','Usar a previsão da cotação · ' + dia(prevista),p) : ''}</details>
        <p class="dica">${guiado ? 'Pode alterar a referência de exemplo.' : 'Transcreva a referência.'} O painel não escreve no CentralGest.${UI.ensaio && !guiado ? ' Exemplo 501 / E / ' + exemplo + '.' : ''}</p>`,
        'Emitir a nota de encomenda','v grande')}`;
  }
  function seguimento(p) {
    const situacao = atraso(p) ? UI.prazo(p) : p.prevista ? 'prevista para ' + dia(p.prevista) : 'data por confirmar';
    let html = `<p><b>${esc(p.ne)} · ${esc(empresa(p.escolhida.f))}</b> · ${situacao} · ${UI.porReceber(saldoNE(p),p.un)}</p>`;
    if (p.fase === 'encomendado' && noGuia(p) && p.seguimento?.length) {
      html += '<p class="cs-contacto">O seguimento ficou registado. O Armazém já pode registar a chegada.</p>';
    }
    if (p.fase === 'encomendado') {
      const exemplo = noGuia(p) && !p.seguimento?.length ? 'Confirmou a expedição.' : '';
      const contacto = form('seguir',p,`${entrada('nota','O que disse o fornecedor ' + obrigatorio,exemplo,'required maxlength="500" placeholder="Ex.: confirmou a expedição"')}
            <details class="mais"><summary>A data mudou?</summary>${entradaData('prevista','Nova data prevista','',hoje())}
            <p class="dica">Em branco, mantém a previsão. A obra, o armazém e quem pediu veem a alteração.</p></details>`,'Atualizar o seguimento','v grande');
      html += noGuia(p) && p.seguimento?.length ? detalhe('Registar outro contacto',contacto) : contacto;
    } else if (p.fase === 'diferenca') {
      const r = p.rececoes[p.rececoes.length-1];
      html += `<p class="nota lar"><b>Diferença na receção · ${esc(r.ref)}.</b> ${esc(r.motivo)} · ${faltam(r.qtd,p.un)}. O material não entrou em stock.</p>${verFoto(r.foto,'Fotografia da diferença')}
        <div class="decidir">${botao('resolver','Registar a resolução',p,'v grande')}</div>`;
    } else if (p.fase === 'chegou' || p.fase === 'conferido') {
      html += `<p class="nota">O armazém ainda tem de ${p.fase === 'chegou' ? 'conferir esta entrega' : 'validar a entrada desta entrega'}.</p>`;
    }
    html += detalhe('Encomenda · CentralGest, contactos e receções',`<dl class="kv"><dt>CentralGest</dt><dd>${esc(p.tipoCG)} / ${esc(p.serie)} / ${esc(p.numero)}</dd>
      <dt>Data prevista</dt><dd>${dia(p.prevista)}</dd><dt>Entrada validada</dt><dd>${faltam(p.recebido,p.un)} de ${faltam(paraComprar(p),p.un)}</dd></dl>
      ${atraso(p) ? '<p class="dica">Encomenda em atraso. O lembrete ao fornecedor fica preparado no painel, sem envio.</p>' : ''}
      ${(p.seguimento || []).slice().reverse().map(x => `<div class="aviso"><time>${hora(x.quando)} · ${esc(x.autor)}</time><p>${esc(x.nota)}</p>Previsão · ${dia(x.prevista)}</div>`).join('')}
      ${rececoes(p)}`);
    return html;
  }


  function painelCompra(p) {
    const foto = verFoto(p.foto,'Fotografia do material pedido');
    const minha = UI.tarefas.compras(p) || p.fase === 'autorizar';
    let html = UI.cabeca(p);
    if (UI.ultimo?.ref === p.ref && p.fase === 'autorizado' && p.compradoSem)
      html += `<p class="feito-agora"><b>Compra direta registada.</b> Obra ${esc(p.obra)} · ${faltam(paraComprar(p),p.un)} · ${montante(p.escolhida)}. A Gerência foi informada.</p>`;
    if (!p.pc) html += UI.espera(p,'Este pedido é servido pelo stock. Não passa pelas Compras.');
    else if (!minha) html += UI.espera(p);
    else html += '<section class="acao"><h3>' + esc(({compras:'Consulta a fornecedores',cotacao:'Respostas dos fornecedores',comparar:'Escolha da proposta',
      autorizar:p.pergunta && !p.resposta ? 'Resposta à Gerência' : 'Decisão do Luís',autorizado:'Nota de encomenda',
      encomendado:'Seguimento da entrega',diferenca:'Resolver a diferença'})[p.fase] || '') + '</h3>' +
      (p.fase === 'compras' ? listaFornecedores(p) : p.fase === 'cotacao' ? respostas(p) : p.fase === 'comparar' ? proposta(p) :
       p.fase === 'autorizar' ? porDecidir(p) : p.fase === 'autorizado' ? emitir(p) : seguimento(p)) + '</section>';
    if (p.pc && !minha && p.ne) html += detalhe('Encomenda e seguimento',seguimento(p));
    html += `<details class="mais"><summary>Dados do pedido</summary><dl class="kv">
        ${info('Obra',nomeObra(p))}${info('Precisa para',dia(p.prazo) + ' · ' + prioridade(p))}
        ${info('Pedido por',p.quem)}${info('Referências',[p.ref,p.pc,p.ne].filter(Boolean).join(' · '))}<dt>Pedido</dt><dd>${faltam(p.qtd,p.un)}</dd>
        ${p.reservado > 0 && ativo(p) ? `<dt>Já reservado</dt><dd>${faltam(p.reservado,p.un)} de ${faltam(p.qtd,p.un)}</dd>` : ''}
        ${info('Fornecedor sugerido',p.fornSug)}${info('Notas',p.notas)}
        ${p.escolhida ? info('Proposta',empresa(p.escolhida.f)) +
          info('Total com IVA',eur(p.escolhida.comIva)) + info('Total sem IVA',eur(p.escolhida.semIva)) +
          info('Justificação',p.justificacao) : ''}
        ${p.fase === 'recusado' ? info('Motivo da recusa',p.motivo) : ''}
      </dl>${foto}</details>`;
    if (p.escolhida && p.cotacoes.length && p.fase !== 'comparar') html += detalhe('Comparação das propostas',tabela(p,comparar(p),p.escolhida));
    if (p.respostasAnteriores?.length) html += detalhe('Respostas anteriores', p.respostasAnteriores.map(c =>
      `<div class="aviso"><time>${hora(c.quando)}</time><p><b>${esc(empresa(c.f))}</b> · ${eur(c.comIva)} com IVA · ${eur(c.semIva)} sem IVA · ${dias(c.dias)}</p></div>`).join(''));
    if (p.consultasAnteriores?.length) html += detalhe('Consultas anteriores', p.consultasAnteriores.map(x =>
      `<div class="aviso"><time>${hora(x.quando)}</time>${tabela({...p,...x},comparar({...p,...x,fase:'anterior'}),null)}</div>`).join(''));
    return html + UI.apedido(p);
  }

  const linhaPedido = p => UI.linhaP(p, p.urgencia >= 3 ?
    '<strong class="cs-prioridade">' + esc(prioridade(p)) + '</strong> · ' + dia(p.prazo).slice(0,5) :
    'para ' + dia(p.prazo));
  function centralGest(pedidos) {
    const notas = pedidos.filter(p => p.ne);
    const lista = notas.map(p => `<div class="item"><div>
      <h4>${esc(p.ne)} · ${esc(empresa(p.escolhida.f))}</h4>
      <p class="det">${esc(p.tipoCG)} · ${esc(p.serie)} · n.º ${esc(p.numero)} · obra ${esc(p.obra)}</p>
      <p>${UI.quantidadePedido(p)} · ${esc(p.material)}</p>
      <span class="estado ver">Referência registada</span></div>
      <div class="acoes"><button type="button" class="bt fino" data-ui="sel" data-ref="${esc(p.ref)}">Abrir ${esc(p.obra)}</button></div></div>`).join('');
    return detalhe('CentralGest · ' + plural(notas.length,'nota de encomenda','notas de encomenda'),
      `<p class="dica">A referência é transcrita ao emitir a nota de encomenda. A conferência automática com o CentralGest está desligada.</p>
       ${lista || semTexto('Sem notas registadas.')}`);
  }
  function fornecedores(pedidos) {
    const lista = dados().fornecedores.map(f => {
      const encomendas = pedidos.filter(p => p.ne && p.escolhida?.f === f.id);
      const consultas = pedidos.filter(p => p.cotacoes?.some(x => x.f === f.id) || p.escolhida?.f === f.id);
      return detalhe(esc(f.nome) + ' · ' + plural(encomendas.length,'encomenda','encomendas'),
        `<p class="dica">${infoForn(f)} · ${km(f.km)}</p>${consultas.map(linhaPedido).join('') || semTexto('Sem consultas em curso.')}`);
    }).join('');
    return detalhe('Fornecedores · ' + dados().fornecedores.length,lista || semTexto('Sem fornecedores.'));
  }
  // Uma urgência passa para a frente mesmo quando já se encontra em seguimento.
  // Cada pedido só tem uma linha. Sem urgências mantém-se a sequência habitual.
  const fila = p => p.urgencia >= 3 ? 0 : ['compras','cotacao','comparar'].includes(p.fase) ? 1 :
    ['autorizar','autorizado'].includes(p.fase) ? 2 : 3;
  const porFila = (a,b) => fila(a)-fila(b) || porUrgencia(a,b);
  UI.primeiraCompra = lista => lista.slice().sort(porFila)[0];
  UI.porUrgencia = porUrgencia;
  let filtro = '', maisAberto = false;
  UI.reporCompras = () => {filtro='';maisAberto=false;escolha=null;};
  document.addEventListener('toggle',e => { if (e.target.matches?.('#v-compras .lista > details')) maisAberto = e.target.open; },true);
  function vCompras() {
    const node = document.querySelector('#v-compras');
    if (!node.hasChildNodes()) {
      filtro = '';
      escolha = null;
    }
    const pedidos = dados().pedidos.filter(p => p.pc).sort(porFila);
    const lista = pedidos.filter(p => !encerrado(p)).filter(p => !filtro || String(p.urgencia) === filtro);
    const arquivo = pedidos.filter(encerrado);
    const urgentes = lista.filter(p => fila(p) === 0);
    const cotar = lista.filter(p => fila(p) === 1);
    const encomendar = lista.filter(p => fila(p) === 2);
    const acompanhar = lista.filter(p => fila(p) === 3);
    const p = UI.pedido(UI.foco);
    const opcoes = urgencias.map((u,i) => `<option value="${i || ''}" ${filtro === String(i) ? 'selected' : ''}>${i ? u : 'Todas as urgências'}</option>`).join('');
    UI.mestre(node,'Compras','',
      `${urgentes.length ? UI.grupo('Pedidos urgentes',urgentes,'',linhaPedido) : ''}
      ${UI.grupo('Por cotar',cotar,'',linhaPedido)}
      ${UI.grupo('Por encomendar',encomendar,'',linhaPedido)}
      ${UI.grupo('Por acompanhar',acompanhar,'',linhaPedido)}
      ${detalhe('Mais · tratadas, notas e fornecedores',
        `<label class="campo filtro"><span>Mostrar só uma urgência</span><select id="cs-urgencia" aria-label="Filtrar por urgência">${opcoes}</select></label>
        ${detalhe('Compras tratadas · ' + arquivo.length,arquivo.map(linhaPedido).join('') || semTexto('Ainda não há compras tratadas.'))}
        ${centralGest(pedidos)}
        ${fornecedores(pedidos)}`,!!filtro || maisAberto)}`,
      p ? `<div id="painel-compra" tabindex="-1">${painelCompra(p)}</div>` : '');
  }

  // Gerência. Os pedidos de esclarecimento mantêm a decisão neste perfil.
  const valorDecisao = p => !p.escolhida ? '' : p.escolhida.comIva != null ? eur(p.escolhida.comIva) :
    p.escolhida.semIva != null ? eur(p.escolhida.semIva) + ' sem IVA' : 'Valor por confirmar';
  function decisao(p) {
    let html = UI.cabeca(p);
    const feito = UI.ultimo?.ref === p.ref ? UI.ultimo.tipo : null;
    if (!aguarda(p)) {
      // Depois de decidir, a ficha repete a obra e a quantidade e diz o que acontece a seguir.
      if (p.aprovacao && !p.compradoSem && p.pc) html += `<div class="feito-agora"><p><b>${feito === 'autorizar' ? 'Autorizou esta compra.' : 'Compra autorizada pela Gerência'}${feito === 'autorizar' ? '' : ' em ' + hora(p.aprovacao.quando) + '.'}</b></p>
        <p>Obra ${esc(p.obra)} · ${faltam(paraComprar(p),p.un)} · ${esc(p.material)}<br>${esc(empresa(p.escolhida.f))} · ${valorDecisao(p)}${p.escolhida.comIva != null ? '&nbsp;com&nbsp;IVA' : ''}</p></div>`;
      else if (feito === 'autorizar') html += `<p class="feito-agora"><b>Autorizou o levantamento.</b> Obra ${esc(p.obra)} · ${faltam(p.qtd,p.un)} · ${esc(p.material)}.</p>`;
      else if (feito === 'recusar') html += `<p class="feito-agora nao"><b>Recusou este pedido.</b> Obra ${esc(p.obra)} · ${faltam(p.qtd,p.un)}. Quem pediu e as Compras foram avisados.</p>`;
      else if (feito === 'outra') html += `<p class="feito-agora"><b>Pediu outra cotação.</b> Obra ${esc(p.obra)} · ${faltam(paraComprar(p),p.un)}. A próxima proposta volta a si.</p>`;
      else if (p.compradoSem) html += `<p class="nota"><b>Compra direta para seu conhecimento.</b> ${esc(empresa(p.escolhida.f))} · ${montante(p.escolhida)}. ${esc(p.justificacao || '')}</p>`;
      html += UI.espera(p);
      if (p.escolhida && p.cotacoes.length) html += detalhe('Comparação das propostas',tabela(p,comparar(p),p.escolhida));
      return html + UI.dadosPedido(p) + UI.apedido(p);
    }
    const bloqueada = (p.pergunta && !p.resposta) || caducou(p.escolhida);
    const recusar = botao('recusar','Recusar',p,'');
    if (p.fase === 'levantamento') return html + `<section class="acao"><h3>Autoriza o levantamento?</h3>
        <p>O material está em stock e reservado para a obra ${esc(p.obra)}. O armazém só o entrega depois da sua decisão.</p>
        <div class="decidir">${botao('autorizar','Autorizar o levantamento',p,'v grande')}<div class="botoes">${recusar}</div></div>
        <p class="por-confirmar">Regra por confirmar com o Luís: levantar material do stock com ou sem autorização prévia.</p></section>` + UI.dadosPedido(p) + UI.apedido(p);
    const r = comparar(p), c = p.escolhida, v = valorDecisao(p);
    return html + `<section class="acao cs-decisao" id="cs-decisao-${esc(p.ref)}"><h3>As Compras propõem <span>o ${esc(empresa(c.f))}</span></h3>
      <p class="cs-condicoes"><b>${montante(c)}</b><span>${faltam(paraComprar(p),p.un)} · entrega na 4x4 ${c.dias == null ? 'por confirmar' : c.dias === 0 ? 'no próprio dia' : 'em ' + dias(c.dias)}</span></p>
      ${c.semIva == null && c.comIva != null ? '<p class="dica">Total sem IVA por confirmar.</p>' : ''}
      ${p.urgencia >= 3 ? '<p class="cs-motivo"><strong class="cs-prioridade">' + esc(prioridade(p)) + '</strong>' + (p.notas && p.notas.length <= 110 ? ' · ' + esc(p.notas) : '') + '</p>' : ''}
      ${p.justificacao ? '<p class="cs-justificacao">'+esc(p.justificacao)+'</p>' : ''}
      ${mensagemDecisao(p)}
      ${caducou(c) ? '<p class="nota lar">A validade desta cotação terminou. Peça outra cotação.</p>' : ''}
      <div class="decidir">${botao('autorizar','Autorizar' + (c.comIva != null || c.semIva != null ? ' ' + v : ' a proposta'),p,'v grande',bloqueada ? 'disabled' : '')}
        <div class="botoes">${botao('outra','Pedir outra cotação',p,'')}${recusar}
        ${p.pergunta && !p.resposta ? '' : botao('perguntar','Preciso de mais informação',p,'')}</div></div>
</section>
      ${detalhe('Comparar propostas · ' + plural(p.cotacoes.filter(x => x.estado === 'respondeu').length,'resposta','respostas') + (r.melhor?.f === c.f ? '' : r.melhor ? ' · sugestão ' + esc(empresa(r.melhor.f)) : ' · sem recomendação'),tabela(p,r,c))}` + UI.dadosPedido(p) + UI.apedido(p);
  }
  function regras() {
    const r = dados().regras;
    return `<div class="regra"><div><b>Levantar material do stock precisa de autorização?</b>
        <small>${r.levantarPrecisa ? 'Neste ensaio: sim, espera pela Gerência.' : 'Neste ensaio: não. O armazém entrega e regista quem levantou.'}</small>
        <span class="por-confirmar">Por confirmar com o Luís</span></div>
      ${UI.ensaio ? botao('regra',r.levantarPrecisa ? 'Dispensar autorização' : 'Pedir autorização',null,'fino',`data-regra="levantarPrecisa" aria-pressed="${r.levantarPrecisa}"`) : ''}</div>
      <p class="dica">A alteração aplica-se só aos pedidos novos.</p>`;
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
      <button type="button" class="bt fino" data-ui="sel" data-ref="${esc(p.ref)}">Abrir ${esc(p.obra)}</button></div>`;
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
    const base = 'comIva';
    const cent = p => p.escolhida[base] == null ? null : Math.round(p.escolhida[base]*100);
    const conjuntos = grupos(atuais,p=>datas.get(p.ref)+'/'+p.escolhida.f).filter(l=>l.length>1);
    const lista = conjuntos.map(l=>{
      const conhecidas = l.filter(p=>cent(p)!=null);
      if (!conhecidas.length) return '';
      const valor = conhecidas.reduce((s,p)=>s+cent(p),0);
      if (valor<Math.round(Motor.limite*100)) return '';
      return `<div class="aviso"><b>${dia(datas.get(l[0].ref))} · ${esc(empresa(l[0].escolhida.f))}</b>
        <p>${l.map(p=>esc(p.pc)).join(', ')} · ${conhecidas.length<l.length?'Subtotal conhecido de ':''}${eur(valor/100)}</p></div>`;
    }).filter(Boolean);
    return detalhe('Propostas do mesmo dia e fornecedor que, somadas, chegam a ' + eur(Motor.limite) + ' · ' + lista.length,
      `<p class="dica">Só aparecem os conjuntos de propostas do mesmo dia e do mesmo fornecedor que, com os totais conhecidos, chegam a ${eur(Motor.limite)} com IVA. Cada compra mantém a sua decisão individual.</p>
       ${lista.join('')||semTexto('Nenhum conjunto identificado.')}`);
  }
  let maisGer = false;
  document.addEventListener('toggle',e => { if (e.target.matches?.('#v-gerencia .lista > details')) maisGer = e.target.open; },true);
  function vGerencia() {
    const pedidos = dados().pedidos.slice().sort(porUrgencia);
    const aDecidir = pedidos.filter(p => aguarda(p) && !(p.pergunta && !p.resposta));
    const aEspera = pedidos.filter(p => aguarda(p) && p.pergunta && !p.resposta);
    const diretas = pedidos.filter(p => p.compradoSem && ativo(p));
    const emCurso = pedidos.filter(p => ativo(p) && !aguarda(p) && !p.compradoSem);
    const fechados = pedidos.filter(p => !ativo(p));
    const r = regra();
    const comValor = p => UI.linhaP(p,p.escolhida ? `<b class="valor">${valorDecisao(p)}</b>` +
      (p.urgencia >= 3 ? ' · <strong class="cs-prioridade">' + esc(prioridade(p)) + '</strong>' : '') : undefined);
    const p = UI.pedido(UI.foco);
    UI.mestre(document.querySelector('#v-gerencia'),'Gerência',
      `A partir de ${eur(Motor.limite)} com IVA, inclusive, a compra espera por si.`,
      `${UI.grupo('Aguardam a sua autorização',aDecidir,'',comValor)}
      ${aEspera.length ? UI.grupo('À espera da resposta das Compras',aEspera,'',comValor) : ''}
      ${UI.grupo('Compradas sem autorização, para sua informação',diretas,'',comValor)}
      <p class="por-confirmar na-lista">Por confirmar com o Luís: levantar material do stock sem autorização prévia.</p>
      ${detalhe('Mais · outros pedidos, encomendas do mês e levantamento',
        `${detalhe('Outros pedidos em curso · ' + emCurso.length,emCurso.map(x => UI.linhaP(x)).join('') || semTexto('Sem pedidos em curso.'))}
        ${detalhe('Pedidos encerrados · ' + fechados.length,fechados.map(x => UI.linhaP(x)).join('') || semTexto('Sem pedidos encerrados.'))}
        ${detalhe('Regra por confirmar com o Luís',regras())}
        ${encomendasDoMes(pedidos)}
        ${propostasDoDia(pedidos)}`,maisGer)}`,
      p ? decisao(p) : '','Escolha uma compra da lista.');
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
    const valor = k => {
      const el = t.elements.namedItem(k);
      return el.matches('[data-data-pt]') ? Datas.ler(el) : el.value.trim();
    };
    const opcional = k => valor(k) || null;
    const tipo = t.dataset.csForm;
    switch (tipo) {
      case 'resposta': {
        const semIva = dinheiro(valor('semIva'));
        const comIva = dinheiro(valor('comIva'));
        if (semIva != null && comIva != null && comIva < semIva)
          throw new Error('O total com IVA não pode ser inferior ao total sem IVA.');
        const prazo = opcional('dias');
        if (t.elements.namedItem('dias').validity.badInput || prazo && !/^[0-9]{1,4}$/.test(prazo)) throw new Error('Indique os dias úteis de entrega em número inteiro.');
        return {f:t.dataset.f, comIva, semIva, dias:prazo == null ? null : Number(prazo), validade:opcional('validade'),
          cumpre:valor('cumpre') === 'sim', qtdCompleta:valor('qtdCompleta') === 'sim'};
      }
      case 'propor': {
        const justificacao = opcional('justificacao');
        if (t.elements.namedItem('justificacao').required && (!justificacao || justificacao.length < 5))
          throw new Error('A escolha precisa de uma justificação com pelo menos cinco caracteres.');
        return {f:t.dataset.f,justificacao};
      }
      case 'encomendar': {
        if (!/^0*[1-9]\d*$/.test(valor('numero'))) throw new Error('Indique um número de documento válido.');
        if (dados().pedidos.some(x=>x.tipoCG===valor('tipoCG') && x.serie===valor('serie').toUpperCase() && x.numero===valor('numero').replace(/^0+(?=[0-9])/,'') ))
          throw new Error('Já existe uma nota com este documento, série e número do CentralGest.');
        return {prevista:opcional('prevista'),tipoCG:valor('tipoCG'),serie:valor('serie'),numero:valor('numero')};
      }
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
    // A faixa do percurso guiado e a barra do topo ficam por cima: o destino pára logo abaixo delas.
    const topo = node.getBoundingClientRect().top, folga = UI.folga();
    if (topo < folga || topo > innerHeight * 0.6) scrollTo(0,Math.max(0,scrollY + topo - folga));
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
      for (const el of t.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
      const emFalta = Array.from(t.querySelectorAll('[required]')).filter(el => !el.value.trim());
      if (emFalta.length) {
        emFalta.forEach(el => el.setAttribute('aria-invalid','true'));
        emFalta[0].focus({preventScroll:true});
        const nomes = emFalta.map(el => el.closest('label').querySelector('span').textContent.replace(/●.*$/,'').replace(/\s+/g,' ').trim().toLowerCase());
        throw new Error('Falta preencher: ' + nomes.join(', ') + '.');
      }
      const campos = ler(t);
      if (!await UI.executar(tipo,p.ref,campos)) return;
      escolha = null;
      mostrar(UI.ator.perfil === 'compras' ? '#painel-compra' : '#ficha-gerencia');
    } catch (x) {
      erro.hidden = false;
      erro.textContent = x.message;
      erro.scrollIntoView({block:'nearest'});
    }
  });
  function atualizarPrevisao(campo) {
    const resumo = campo.closest('.cs-previsao')?.querySelector('summary');
    if (resumo) resumo.textContent = Datas.erro(campo) ? 'Data prevista por corrigir' :
      campo.value ? 'Entrega prevista · ' + campo.value + ' · alterar' : 'Entrega prevista (opcional)';
  }
  document.addEventListener('change',e => {
    const el = e.target;
    if (el.matches('.cs-previsao [name=prevista]')) atualizarPrevisao(el);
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
  });

  // Simulação deliberada no aparelho. Nunca substitui respostas anteriores.
  let aSimular = false;
  async function simular(p) {
    if (!UI.ensaio || aSimular || p.fase !== 'cotacao' || UI.ator.perfil !== 'compras') return;
    const pendentes = p.cotacoes.filter(c => c.estado !== 'respondeu');
    const quantidade = !noGuia(p) && pendentes.length === p.cotacoes.length && pendentes.length > 5 ? pendentes.length - 1 : pendentes.length;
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
    if (cs === 'regra' && UI.ensaio) {
      if (b.dataset.regra !== 'levantarPrecisa') return;
      return UI.executar('regras',null,{levantarPrecisa:!dados().regras.levantarPrecisa});
    }
    if (!p) return UI.avisar('Escolha um pedido válido.',true);
    if (Object.prototype.hasOwnProperty.call(camposAcao,cs)) return abrirAcao(cs,p);
    switch (cs) {
      case 'sugerir': {
        const campo = document.querySelector('#painel-compra [name=prevista]');
        Datas.escrever(campo,dataUtil(hoje(),p.escolhida.dias));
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
      case 'historico': UI.ficha(ref); break;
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
        if (motivo && anterior && anterior !== 'Entrega mais rápida.') motivo.value = anterior;
        mostrar('#painel-compra [data-cs-form=propor]');
        break;
      }
      case 'autorizar':
        if (await UI.executar('autorizar',ref)) mostrar('#ficha-gerencia');
        break;
    }
  });
  globalThis.vCompras = vCompras;
  globalThis.vGerencia = vGerencia;
})();
