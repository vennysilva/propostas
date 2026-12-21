/* Logística e armazém · passos 2a, 10, 11 e levantamento.
   O ecrã propõe a operação. Só o motor pode alterar saldos e reservas. */
(function () {
  'use strict';
  const area = document.getElementById('v-armazem');
  const el = (s, pai = document) => pai.querySelector(s);
  const esc = t => UI.esc(t);
  const qtd = (v, un) => UI.QU(v, un);
  const arred = n => Math.round(n * 1000) / 1000;
  const falta = p => arred(p.qtd - p.reservado - p.recebido);
  const porDevolver = p => arred(p.qtd - p.devolvido);
  const ultima = p => p.rececoes[p.rececoes.length - 1];
  const rececao = p => ['encomendado', 'chegou', 'conferido', 'diferenca'].includes(p.fase);
  const encerrado = p => ['entregue', 'levantado'].includes(p.fase);
  const loc = p => (UI.artigo(p.artigoId) || {}).loc;
  const nq = t => '<span class="nq">' + esc(t) + '</span>';
  const data = s => s ? esc(UI.dt(s)) : 'por confirmar';
  const descricao = { bom: 'Em bom estado', danificado: 'Danificado', errado: 'Artigo errado', a_mais: 'A mais' };
  const sem = s => '<p class="vazio">' + s + '</p>';
  const detalhe = (p, t) => `<button class="arm-ficha" type="button" data-arm="pedido" data-ref="${esc(p.ref)}" title="Ver ficha e histórico">${t}</button>`;
  const botao = (p, acao, texto, classe, bloqueio = '') =>
    `<button class="bt ${classe}" type="button" data-arm="${acao}" data-ref="${esc(p.ref)}" ${bloqueio ? 'disabled aria-describedby="arm-bloq-' + esc(p.ref) + '"' : ''}>${texto}</button>`;
  const foco = p => p.ref === UI.foco ? ' sel' : '';
  const autor = () => esc(UI.ator.nome);
  const comExemplo = p => UI.ensaio && p.artigoId === 'RR-1500';
  const fotoExemplo = './app/rodizio.jpg';
  // O JPEG de ensaio inclui a identificação no comentário da imagem.
  const deExemplo = src => src?.startsWith('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD//gAMNHg0LWVuc2Fpb');
  const fornecedor = p => p?.escolhida && UI.forn(p.escolhida.f)?.nome;
  const urgencia = (a,b) => b.urgencia - a.urgencia;
  let termo = '', filtro = 'todos', stockAberto = false;

  // O que o armazém vê na lista: obra, quantidade, material e o que falta fazer.
  function etiqueta(p) {
    const r = ultima(p);
    if (p.fase === 'encomendado') return !p.prevista ? 'Data por confirmar' : p.prevista === UI.hoje ? 'Chega hoje' :
      p.prevista < UI.hoje ? 'Em atraso desde ' + data(p.prevista) : 'Prevista para ' + data(p.prevista);
    if (p.fase === 'chegou') return 'Chegou, por conferir';
    if (p.fase === 'conferido') return qtd(r.qtd, p.un) + ' por validar';
    if (p.fase === 'diferenca') return 'Com diferença · ' + esc(r.ref);
    if (p.fase === 'levantamento') return 'À espera da autorização da Gerência';
    if (p.fase === 'disponivel') return 'Recebido, pronto a levantar';
    if (p.fase === 'stock') return 'Em stock, pronto a entregar';
    return esc(Motor.fases[p.fase]);
  }
  const nivel = [null,null,null,'Urgente','Muito urgente','Extremamente urgente'];
  const linha = p => UI.linhaP(p, (p.urgencia >= 3 ? '<strong class="arm-urgente">'+nivel[p.urgencia]+'</strong> · ' : '') +
    (rececao(p) ? 'por dar entrada · ' + qtd(falta(p), p.un) : 'prateleira ' + nq(loc(p) || 'por confirmar')));
  const abrirEm = (p, dest, texto) => `<button class="bt" type="button" data-ui="ir" data-dest="${dest}" data-ref="${esc(p.ref)}">${texto}</button>`;
  // A ficha mostra uma só ação. Quando a ação está bloqueada, diz porquê e dá o caminho para resolver.
  function fichaArm(p) {
    const r = ultima(p), f = p.escolhida && UI.forn(p.escolhida.f);
    const feito = UI.ultimo && UI.ultimo.ref === p.ref ? UI.ultimo.tipo : null;
    const bloco = (titulo, texto, acao, nota = '') => `<section class="acao"><h3>${titulo}</h3><p>${texto}</p><div class="decidir">${acao}</div>${nota}</section>`;
    const impedido = (titulo, texto, acao) => `<section class="acao impedido"><h3>${titulo}</h3><p>${texto}</p><div class="decidir">${acao}</div></section>`;
    let html = UI.cabeca(p);
    if (feito === 'entregar') html += `<p class="feito-agora"><b>Entrega registada.</b> Obra ${esc(p.obra)} · ${qtd(p.qtd, p.un)} · levantou ${esc(p.levantou)}. O pedido ficou fechado.</p>`;
    if (feito === 'validar' && p.fase !== 'disponivel') html += `<p class="feito-agora"><b>Entrada parcial registada.</b> ${qtd(r.qtd, p.un)} na prateleira ${nq(r.loc)}.</p>`;
    switch (p.fase) {
      case 'encomendado':
        html += !p.seguimento.length ?
          impedido('Ainda não pode registar a chegada', 'Falta o primeiro contacto das Compras com o fornecedor.', abrirEm(p, 'compras', 'Abrir nas Compras para registar o seguimento')) :
          bloco('O material chegou?', `Por receber · ${qtd(falta(p), p.un)}${f ? ' · ' + esc(f.nome) : ''} · ${etiqueta(p)}`, botao(p, 'chegou', 'Chegou', 'v grande'));
        break;
      case 'chegou':
        html += bloco('Conferir a entrega', 'Conte o material, confirme o estado e junte uma fotografia.', botao(p, 'conferir', 'Conferir', 'v grande'));
        break;
      case 'conferido':
        html += bloco('Confirmar a prateleira', `${qtd(r.qtd, p.un)} em bom estado · ${nq(r.ref)}${r.foto?' · Com fotografia':''}`, botao(p, 'validar', 'Validar e dar entrada', 'v grande'));
        break;
      case 'diferenca':
        html += impedido('Receção com diferença', `${esc(r.motivo || '')} O material fica separado, fora do stock, até as Compras resolverem com o fornecedor.`, abrirEm(p, 'compras', 'Abrir nas Compras para resolver'));
        break;
      case 'levantamento':
        html += impedido('Ainda não pode entregar', 'Falta a autorização da Gerência para este levantamento.', abrirEm(p, 'gerencia', 'Abrir na Gerência para autorizar'));
        break;
      case 'stock':
      case 'disponivel': {
        const aberta = (UI.obra(p.obra) || {}).aberta;
        html += !aberta ? impedido('A obra está encerrada', 'Uma obra encerrada não aceita saídas de material.', '') :
          bloco(p.fase === 'disponivel' ? 'Pronto a levantar' : 'Entregar à obra ' + esc(p.obra),
            `Prateleira <b class="arm-endereco">${nq(loc(p) || 'por confirmar')}</b>${f?' · '+esc(f.nome):''}${r?.foto?' · Com fotografia':''}`,
            botao(p, 'entregar', p.fase === 'disponivel' ? 'Registar quem levantou' : 'Entregar', 'v grande'),
            p.fase !== 'stock' ? '' : (p.regras || {}).levantarPrecisa ? '<p class="dica">Levantamento autorizado pela Gerência.</p>' :
              '<p class="por-confirmar">Por confirmar com o Luís: o material em stock sai sem autorização prévia, com registo de quem levantou.</p>');
        break;
      }
      case 'entregue':
      case 'levantado':
        html += `<section class="acao fechado"><h3>Pedido fechado</h3><p>Levantou ${esc(p.levantou)} em ${data(p.levantadoEm)}.${p.devolvido > 0 ? ' Devolvido: ' + qtd(p.devolvido, p.un) + '.' : ''}</p>
          ${porDevolver(p) > 0 ? '<div class="botoes">' + botao(p, 'devolver', 'Devolver sobras', '') + '</div>' : ''}</section>`;
        break;
      default:
        html += UI.espera(p);
    }
    html += `<details class="mais"><summary>Dados do pedido</summary><dl class="kv"><dt>Referências</dt><dd>${[p.ref, p.pc, p.ne].filter(Boolean).map(nq).join(' · ')}</dd>
      <dt>Artigo</dt><dd>${nq(p.artigoId || 'por identificar')}</dd>
      <dt>Pedido por</dt><dd>${esc(p.quem)}</dd><dt>Prateleira</dt><dd>${nq(loc(p) || 'por confirmar')}</dd>
      ${p.notas ? '<dt>Notas</dt><dd>'+esc(p.notas)+'</dd>' : ''}
      <dt>Precisa para</dt><dd>${data(p.prazo)}</dd>
      ${p.ne ? `<dt>Encomenda</dt><dd>${nq(p.ne)}${f ? ' · ' + esc(f.nome) : ''}</dd><dt>Já deu entrada</dt><dd>${qtd(p.recebido, p.un)} de ${qtd(arred(p.qtd - p.reservado), p.un)}</dd>` : ''}
      ${p.reservado > 0 ? `<dt>Reservado do stock</dt><dd>${qtd(p.reservado, p.un)}</dd>` : ''}</dl>${fotoHtml(p.foto)}</details>`;
    if (p.rececoes.length) html += `<details class="mais"><summary>Receções · ${p.rececoes.length}</summary>${entradasHtml(p)}</details>`;
    return html + UI.apedido(p);
  }

  function saldo(a) {
    const livre = UI.livre(a.id);
    const reservado = livre == null || a.stock == null ? null : arred(a.stock - livre);
    const baixo = a.minimo != null && livre != null && livre < a.minimo;
    const porReceber = UI.estado.pedidos.filter(p => p.artigoId === a.id && rececao(p));
    const caminho = arred(porReceber.reduce((n, p) => n + falta(p), 0));
    return { livre, reservado, baixo, caminho };
  }

  function mostrarStock() {
    const lista = UI.estado.artigos.map(a => ({ a, ...saldo(a) })).filter(x => filtro !== 'baixo' || x.baixo);
    const procurado = termo.trim().toUpperCase();
    const exatos = procurado && lista.filter(({a}) => [a.id,a.loc].some(t => t?.toUpperCase() === procurado));
    const selecao = !procurado ? lista : exatos.length ? exatos : UI.procurar(termo, lista, x =>
      [x.a.id, x.a.nome, x.a.loc, x.a.chaves].join(' ')).map(m => m.x);
    el('#arm-tabela', area).innerHTML = !selecao.length ? sem('Sem artigos para esta seleção.') : `
      <table class="ficha">
        <thead><tr><th>Artigo</th><th class="n">Reservado</th><th class="n">Disponível</th></tr></thead>
        <tbody>${selecao.map(({ a, livre, reservado, baixo }) => `<tr>
          <td><button class="arm-ficha" type="button" title="Ver movimentos" data-arm="artigo" data-id="${esc(a.id)}">${esc(a.nome)}</button>
          <small>${nq(a.id)} · Prateleira ${nq(a.loc || 'por confirmar')}</small>
          ${baixo ? `<span class="estado lar">Abaixo do mínimo de ${qtd(a.minimo, a.un)}</span>` : ''}</td>
          <td class="n" data-r="Reservado">${qtd(reservado, a.un)}</td>
          <td class="n" data-r="Disponível"><b>${qtd(livre, a.un)}</b></td></tr>`).join('')}</tbody>
      </table>`;
  }

  function vArmazem() {
    const lista = UI.estado.pedidos;
    const ordem = { conferido: 0, chegou: 1, encomendado: 2, diferenca: 3 };
    const entradas = lista.filter(rececao).sort((a, b) => urgencia(a,b) || ordem[a.fase] - ordem[b.fase] ||
      (a.prevista || '9999').localeCompare(b.prevista || '9999'));
    const porPrazo = (a, b) => urgencia(a,b) || a.prazo.localeCompare(b.prazo);
    const entregar = lista.filter(p => ['stock', 'levantamento', 'disponivel'].includes(p.fase)).sort(porPrazo);
    const saidas = lista.filter(encerrado).reverse();
    const p = UI.pedido(UI.foco);
    UI.mestre(area, 'Armazém', '',
      `${UI.grupo('A receber', entradas, '', linha)}
      ${UI.grupo('A entregar', entregar, '', linha)}
      <details class="mais"><summary>Entregues · ${saidas.length}</summary>${saidas.map(x => UI.linhaP(x, 'levantou ' + esc(x.levantou) + (x.devolvido > 0 ? ' · devolução de ' + qtd(x.devolvido, x.un) : ''))).join('') || sem('Ainda não há saídas.')}</details>
      <details class="mais" id="arm-stock"${stockAberto ? ' open' : ''}><summary>Stock · ${UI.estado.artigos.length} artigos</summary>
        <p class="dica">Disponível já sem as reservas. Abra um artigo para ver os movimentos.</p>
        <div class="arm-filtros">
          <label class="campo"><span>Procurar no stock</span><input id="arm-pesquisa" type="text" value="${esc(termo)}" maxlength="160" placeholder="Artigo, código ou prateleira"></label>
          <label class="campo"><span>Mostrar</span><select id="arm-filtro">
            <option value="todos">Todos os artigos</option>
            <option value="baixo" ${filtro === 'baixo' ? 'selected' : ''}>Abaixo do mínimo</option>
          </select></label>
        </div>
        <div class="tab-wrap" id="arm-tabela" aria-live="polite"></div>
      </details>`,
      p ? fichaArm(p) : '');
    mostrarStock();
  }

  function fotoHtml(foto, expandir = false) {
    if (typeof foto !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(foto) &&
      !/^\/api\/foto\/[0-9a-f]{64}(?:\?perfil=armazem)?$/.test(foto)) return '';
    const nome = deExemplo(foto) ? 'Fotografia de exemplo' : 'Fotografia do material ou da guia';
    return `<details class="arm-foto arm-ver-foto"${expandir ? ' open' : ''}><summary>${nome}</summary>
      <img loading="lazy" src="${esc(foto)}" alt="${deExemplo(foto) ? 'Rodízio com travão 1500 kg · ensaio' : nome}"></details>`;
  }
  function cabecalho(p, titulo) {
    return `<h3>${titulo}</h3>
      <p class="fc-obra">Obra <strong>${esc(p.obra)}</strong> <span>${esc((UI.obra(p.obra) || {}).nome || '')}</span></p>
      <p><b>${esc(p.material)}</b></p>
      <p class="arm-ref">${[p.artigoId, fornecedor(p), p.ne || p.ref].filter(Boolean).map(nq).join(' · ')}</p>`;
  }
  function entradasHtml(p) {
    return p.rececoes.slice().reverse().map(r => `<div class="aviso">
      <b>${esc(r.ref)} · ${qtd(r.qtd, p.un)}</b> · ${esc(descricao[r.estado])}
      ${r.guia ? `<p>Guia ${esc(r.guia)}</p>` : ''}
      <p>Conferência por ${esc(r.conferiu)} · ${data(r.quando)}</p>
      <p>Características ${r.caracteristicas ? 'conformes' : 'não conformes'}</p>
      ${r.motivo ? `<p>${esc(r.motivo)}</p>` : ''}
      ${r.validada ? `<p>Entrada em ${esc(r.loc)} · ${esc(r.validou)} · ${data(r.validadaEm)}</p>` :
        r.resolvida ? '<p>Diferença tratada pelas Compras. Sem entrada em stock.</p>' : ''}
      ${fotoHtml(r.foto)}</div>`).join('');
  }
  function ficha(conteudo, p) {
    UI.dialogo(`<div class="arm-dialogo">${conteudo}
      <div class="botoes">
        ${p ? botao(p, 'focar', 'Selecionar este pedido', 'p') : ''}
        <button class="bt" type="button" data-arm="fechar">Fechar</button>
      </div></div>`);
  }
  function fichaPedido(p) {
    const dados = `<dl class="kv"><dt>Pedido</dt><dd>${qtd(p.qtd, p.un)} por ${esc(p.quem)}</dd>
      <dt>Prazo</dt><dd>${data(p.prazo)}</dd><dt>Estado</dt><dd>${esc(Motor.fases[p.fase])}</dd>
      ${rececao(p) ? `<dt>Já reservado</dt><dd>${qtd(arred(p.reservado + p.recebido), p.un)}</dd><dt>Por dar entrada</dt><dd>${qtd(falta(p), p.un)}</dd>` : ''}
      ${encerrado(p) ? `<dt>Levantou</dt><dd>${esc(p.levantou)}</dd>` : ''}
      </dl>${fotoHtml(p.foto)}`;
    const entradas = entradasHtml(p);
    ficha(cabecalho(p, 'Ficha do pedido') + dados + (entradas ? '<h3>Receções</h3>' + entradas : '') +
      '<h3 class="espaco">Histórico</h3>' + UI.historico(p.ref), p);
  }
  function fichaArtigo(a) {
    const { livre, reservado, caminho } = saldo(a);
    const mov = (UI.estado.movimentos || []).filter(m => m.artigoId === a.id).reverse();
    const nomes = { entrada: 'Entrada', saida: 'Saída', devolucao: 'Devolução' };
    const pedidos = UI.estado.pedidos.filter(p => p.artigoId === a.id && !encerrado(p) &&
      p.fase !== 'recusado' && (p.reservado > 0 || p.recebido > 0));
    const origem = m => {
      if (m.tipo !== 'entrada') return '';
      const p = UI.pedido(m.ref), r = p?.rececoes.find(x => x.ref === m.rc && x.validada);
      if (!r) return '';
      return `<p>${esc(fornecedor(p) || 'Fornecedor por confirmar')} · ${nq(r.ref)}</p>${fotoHtml(r.foto)}`;
    };
    ficha(`<h3>${esc(a.nome)}</h3><p class="arm-ref">${esc(a.id)} · Prateleira ${esc(a.loc || 'por confirmar')}</p>
      <dl class="kv"><dt>Em stock</dt><dd>${qtd(a.stock, a.un)}</dd><dt>Reservado</dt><dd>${qtd(reservado, a.un)}</dd>
        <dt>Disponível</dt><dd><b>${qtd(livre, a.un)}</b></dd><dt>Mínimo</dt><dd>${qtd(a.minimo, a.un)}</dd>
        <dt>Por dar entrada</dt><dd>${qtd(caminho, a.un)}</dd></dl>
      ${pedidos.length ? '<h3 class="espaco">Reservas por obra</h3>' + pedidos.map(p => `<div class="item">
        ${detalhe(p, esc(p.ref) + ' · Obra ' + esc(p.obra) + ' · ' + qtd(arred(p.reservado + p.recebido), p.un))}
        ${['stock', 'disponivel'].includes(p.fase) ? botao(p, 'entregar','Dar saída para obra','v') : '<span>Por completar</span>'}</div>`).join('') : ''}
      <h3 class="espaco">Movimentos</h3>
      ${mov.map(m => `<div class="aviso"><time>${data(m.quando)} · ${esc(m.autor)}</time>
        <p><b>${esc(nomes[m.tipo] || m.tipo)} · ${qtd(Math.abs(m.qtd), a.un)}</b> · ${esc(m.loc)}</p>
        <p>${esc(m.ref)} · Obra ${esc(m.obra)}${m.levantou ? ' · Levantou ' + esc(m.levantou) : ''}</p>${origem(m)}</div>`).join('') || sem('Ainda não há movimentos para este artigo.')}`);
  }

  function formulario(p, tipo, titulo, campos, rotulo, classe, recolher) {
    UI.dialogo(`<form class="arm-dialogo" id="arm-form" data-artigo="${esc(p.artigoId)}" novalidate>
      ${cabecalho(p, titulo)}
      ${campos}
      <p class="erro-campo" id="arm-erro" role="alert"></p>
      <div class="botoes">
        <button type="submit" class="bt ${classe}">${rotulo}</button>
        <button type="button" class="bt" data-arm="fechar">Cancelar</button>
      </div>
    </form>`);
    const form = el('#arm-form');
    // Corrigir um campo apaga o aviso anterior, que pode referir um campo já oculto.
    const limparErro = () => {
      el('#arm-erro', form).textContent = '';
      for (const campo of form.querySelectorAll('[aria-invalid]')) campo.removeAttribute('aria-invalid');
    };
    form.addEventListener('input', limparErro);
    form.addEventListener('change', limparErro);
    form.onsubmit = async ev => {
      ev.preventDefault();
      const bot = el('[type=submit]', form);
      if (bot.disabled) return;
      bot.disabled = true;
      el('#arm-erro', form).textContent = '';
      for (const campo of form.querySelectorAll('[aria-invalid]')) campo.removeAttribute('aria-invalid');
      try {
        const dados = await recolher(form);
        if (!form.isConnected) return;
        const sucesso = await UI.executar(tipo, p.ref, dados);
        if (sucesso) orientar(p.ref, tipo);
      } catch (e) {
        if (form.isConnected) {
          el('#arm-erro', form).textContent = e.message;
          const campo = el('[aria-invalid]', form) || el('#arm-erro', form);
          campo.focus();
          campo.scrollIntoView({ block: 'nearest' });
        }
      } finally { bot.disabled = false; }
    };
  }

  function obrigar(campo, condicao, aviso) {
    if (!condicao) {
      campo.setAttribute('aria-invalid', 'true');
      campo.setAttribute('aria-describedby', 'arm-erro');
      throw new Error(aviso);
    }
  }

  function orientar(ref) {
    if (!UI.pedido(ref) || area.hidden) return;
    if (!UI.aberta) { UI.aberta = true; UI.render(); }
    const destino = el('#ficha-armazem .acao .bt', area) || el('#ficha-armazem', area);
    if (destino) { scrollTo(0, 0); if (!destino.disabled) destino.focus({ preventScroll: true }); }
  }

  function quantidadeHtml(id, titulo, n, un) {
    return `<div class="campo">
      <label class="arm-rotulo" for="${id}">${titulo} (${esc(un)})</label>
      <div class="arm-contador">
        <button type="button" class="bt" data-arm="menos" aria-label="Diminuir uma unidade">−</button>
        <input id="${id}" type="text" inputmode="decimal" autocomplete="off" maxlength="15" value="${esc(String(n).replace('.', ','))}" required>
        <button type="button" class="bt" data-arm="mais" aria-label="Aumentar uma unidade">+</button>
      </div>
    </div>`;
  }
  function lerQtd(campo) {
    const v = campo.value.trim().replace(',', '.');
    return /^\d{1,11}(\.\d{1,3})?$/.test(v) && Number(v) > 0 ? Number(v) : null;
  }
  function validarQtd(campo) {
    const n = lerQtd(campo);
    obrigar(campo, n != null, 'Indique uma quantidade maior do que zero, com até três casas decimais.');
    return n;
  }

  // Uma frase só preenche a conferência aberta e nunca a grava.
  // Não se aproveita parte de uma quantidade nem se escolhe outra encomenda.
  function interpretar(frase, p, form) {
    const devolverAviso = t => { el('#arm-ditado', form).textContent = t; };
    const limpa = frase.trim().toLowerCase().replace(/\.$/, '');
    const m = limpa.match(/^(?:(?:chegou|chegaram|recebi|recebemos)\s+)?(\d{1,11}(?:[,.]\d{1,3})?)\s+(.+)$/);
    if (!m || !(Number(m[1].replace(',', '.')) > 0)) {
      return devolverAviso('Indique a quantidade em algarismos e o estado do material.');
    }
    let texto = UI.norm(m[2]);
    const estado = texto.match(/(?:^| )(em bom estado|danificad[oa]s?|errad[oa]s?|a mais)$/);
    if (!estado) return devolverAviso('Diga se o material veio em bom estado, danificado, errado ou a mais.');
    texto = texto.slice(0, estado.index).trim();
    const ne = texto.match(/(?:^| )(?:da )?(?:encomenda|ne) (\d+)$/);
    if (ne) {
      if (Number(ne[1]) !== Number(p.ne.replace(/^NE-/, ''))) {
        return devolverAviso('O número não coincide com esta encomenda. Confirme a referência.');
      }
      texto = texto.slice(0, ne.index).trim();
    }
    const un = UI.norm(p.un);
    const termos = [un, un + 's', UI.norm(p.material), UI.norm(p.artigoId)].filter(Boolean);
    if (un === 'un') termos.push('unidade','unidades');
    const primeiro = UI.norm(p.material).split(' ')[0];
    if (primeiro.length >= 4) termos.push(primeiro, primeiro + 's');
    if (texto && !termos.includes(texto)) return devolverAviso('Confirme o material e a unidade. A frase não coincide com a linha selecionada.');
    const condicao = estado[1].startsWith('danificad') ? 'danificado' : estado[1].startsWith('errad') ? 'errado' :
      estado[1] === 'a mais' ? 'a_mais' : 'bom';
    el('#conf-qtd', form).value = m[1].replace('.', ',');
    el('#conf-car', form).value = condicao;
    el('#conf-car', form).dispatchEvent(new Event('change', { bubbles: true }));
    devolverAviso('Confirme a quantidade, o estado e as características antes de registar.');
  }

  async function lerExemplo() {
    // O mesmo ficheiro relativo faz parte da cópia guardada no aparelho.
    const r = await fetch(fotoExemplo);
    if (!r.ok) throw new Error();
    const dados = await r.blob();
    return new Promise((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => deExemplo(leitor.result) ? ok(leitor.result) : falha();
      leitor.onerror = falha;
      leitor.readAsDataURL(dados.slice(0, dados.size, 'image/jpeg'));
    });
  }
  function registarConferencia(p) {
    let fotografia = null, aLer = false;
    const exemplo = comExemplo(p), ensaiarFoto = exemplo && UI.noGuia?.(p);
    const abrirCamara = window.BarcodeDetector ? codigo('conf-guia') : '';
    formulario(p, 'conferir', 'Conferir o que chegou', `
      <p class="arm-resumo">Por receber <b>${qtd(falta(p), p.un)}</b></p>
      <details class="arm-foto">
        <summary>Ditar a conferência</summary>
        <label class="campo"><span>Quantidade e estado</span>
          <input id="arm-frase" type="text" maxlength="160" placeholder="Ex. 2 em bom estado">
        </label>
        <div class="botoes">
          <button type="button" class="bt" id="bt-falar" aria-pressed="false">Falar</button>
          <button type="button" class="bt p" id="arm-interpretar">Preencher</button>
        </div>
        <p id="arm-ditado" class="arm-ref" role="status">Só com ditado local em português de Portugal. Também pode escrever a frase.</p>
      </details>
      ${quantidadeHtml('conf-qtd', 'Quantidade recebida', falta(p), p.un)}
      <div class="linha2">
        <label class="campo"><span>Estado do material</span>
          <select id="conf-car">${Object.keys(descricao).map(s => `<option value="${s}">${descricao[s]}</option>`).join('')}</select>
        </label>
        <label class="campo"><span>Características</span>
          <select id="conf-caracteristicas"><option value="sim">Conformes</option><option value="nao">Não conformes</option></select>
        </label>
      </div>
      <p id="arm-efeito" class="nota" aria-live="polite"></p>
      <label class="campo" id="arm-motivo" hidden><span>O que falhou <em>obrigatório</em></span>
        <input id="conf-nota" type="text" maxlength="2000" autocomplete="off" placeholder="Indique o motivo da diferença">
      </label>
      <div class="arm-opcoes-foto">
        ${exemplo ? `<button id="arm-exemplo-foto" type="button" class="bt">
          <img width="54" height="54" src="${fotoExemplo}" alt=""><span>Usar fotografia de exemplo</span></button>` : ''}
        <label class="bt arm-ler">${exemplo ? 'Escolher outra fotografia' : 'Juntar fotografia da guia ou do material'}
          <input id="conf-foto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label="Fotografia da guia ou do material">
        </label>
      </div>
      <p class="arm-ref arm-privacidade">${ensaiarFoto ? 'Neste percurso, junte uma fotografia. ' : ''}Sem rostos nem dados pessoais.</p>
      <div id="arm-imagem" role="status"></div>
      <details class="arm-foto"><summary>Indicar o n.º da guia</summary>
        <label class="campo"><span>N.º da guia <em>se conhecido</em></span>
          <input id="conf-guia" type="text" maxlength="100" autocomplete="off">
        </label>${abrirCamara}
      </details>
      `, 'Registar a conferência', 'v', form => {
        const n = validarQtd(el('#conf-qtd', form));
        const condicao = el('#conf-car', form);
        const car = el('#conf-caracteristicas', form).value === 'sim';
        obrigar(condicao, condicao.value !== 'a_mais' || n > falta(p), 'Só há material a mais quando a quantidade ultrapassa o que falta.');
        const diferente = n > falta(p) || condicao.value !== 'bom' || !car;
        const motivo = el('#conf-nota', form);
        obrigar(motivo, !diferente || motivo.value.trim().length >= 5, 'Descreva a diferença em pelo menos cinco caracteres.');
        const fi = el('#conf-foto', form);
        obrigar(fi, !aLer && (!fi.files.length || fotografia), 'A fotografia ainda não está disponível. Aguarde ou escolha outra.');
        obrigar(el('#arm-exemplo-foto', form) || fi, !ensaiarFoto || fotografia, 'Junte uma fotografia. Pode usar a de exemplo.');
        return { qtd: n, estado: condicao.value, caracteristicas: car, motivo: diferente ? motivo.value.trim() : null,
          guia: el('#conf-guia', form).value.trim(), foto: fotografia, precoOk: null };
      });
    const form = el('#arm-form');
    const frase = el('#arm-frase', form);
    el('#arm-interpretar', form).onclick = () => interpretar(frase.value, p, form);
    el('#bt-falar', form).onclick = () => UI.ditar(frase, t => {
      frase.value = t;
      interpretar(t, p, form);
    });
    frase.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); interpretar(frase.value, p, form); }
    };
    function prever() {
      const n = lerQtd(el('#conf-qtd', form));
      const condicao = el('#conf-car', form).value;
      const mais = n != null && n > falta(p);
      const diferente = mais || condicao !== 'bom' || el('#conf-caracteristicas', form).value === 'nao';
      const resto = arred(falta(p) - n);
      el('#arm-efeito', form).className = 'nota' + (diferente ? ' lar' : '');
      el('#arm-efeito', form).innerHTML = !n ? 'Indique a quantidade que chegou.' : diferente ?
        (mais ? '<b>Excesso de ' + qtd(-resto, p.un) + '.</b> ' : '') +
        'Separe esta entrega. As Compras recebem o aviso e o material fica fora do stock.' :
        resto > 0 ? '<b>Receção parcial.</b> Após a validação, ficam por receber ' + qtd(resto, p.un) + '.' :
        '<b>Receção total.</b> A entrada em stock ainda precisa de validação.';
      el('#arm-motivo', form).hidden = !diferente;
      el('#conf-nota', form).required = diferente;
    }
    for (const s of ['#conf-qtd', '#conf-car', '#conf-caracteristicas']) {
      el(s, form).oninput = prever;
      el(s, form).onchange = prever;
    }
    prever();
    const fi = el('#conf-foto', form), botaoExemplo = el('#arm-exemplo-foto', form);
    const imagem = el('#arm-imagem', form);
    let versao = 0;
    async function prepararFoto(usarExemplo) {
      const v = ++versao;
      if (usarExemplo) fi.value = '';
      fi.dispatchEvent(new Event('input',{bubbles:true}));
      fotografia = null;
      aLer = false;
      imagem.textContent = '';
      if (botaoExemplo) botaoExemplo.hidden = false;
      el('.arm-privacidade', form).hidden = false;
      if (!usarExemplo && !fi.files[0]) return;
      aLer = true;
      imagem.textContent = 'A preparar a fotografia…';
      try {
        const foto = await (usarExemplo ? lerExemplo() : UI.foto(fi.files[0]));
        if (v !== versao || !form.isConnected) return;
        fotografia = foto;
        if (botaoExemplo) botaoExemplo.hidden = true;
        el('.arm-privacidade', form).hidden = true;
        imagem.innerHTML = `<img alt="Fotografia a guardar" src="${esc(foto)}">
          <div><b>${usarExemplo ? 'Fotografia de exemplo' : 'Fotografia selecionada'}</b>
          <button type="button" class="texto" id="arm-retirar">Retirar fotografia</button></div>`;
        el('#arm-retirar', form).onclick = () => {
          fi.value = '';
          fi.onchange();
          (botaoExemplo || fi).focus();
          UI.guia?.();
        };
        UI.guia?.();
      } catch (e) {
        if (v !== versao || !form.isConnected) return;
        imagem.textContent = usarExemplo ? 'A fotografia de exemplo não está disponível. Escolha um ficheiro do aparelho.' : e.message;
        fi.value = '';
      } finally { if (v === versao) aLer = false; }
    }
    fi.onchange = () => prepararFoto(false);
    if (botaoExemplo) botaoExemplo.onclick = () => prepararFoto(true);
  }

  function localizacao(p) {
    const a = UI.artigo(p.artigoId) || {};
    const fixa = a.loc && a.stock > 0;
    const opcoes = Array.from(new Set(UI.estado.artigos.map(x => x.loc).filter(Boolean)));
    return `<label class="campo"><span>Prateleira</span>
      <input id="val-loc" type="text" maxlength="60" required autocomplete="off" list="arm-locais"
        value="${esc(a.loc)}" placeholder="Código da etiqueta">
      </label>
      <datalist id="arm-locais">${opcoes.map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>
      ${UI.ensaio && !a.loc ? '<button type="button" class="bt" id="arm-exemplo-loc">Usar prateleira A3-E02-P1</button>' : ''}
      <p class="arm-ref">${fixa ? 'Confirme a prateleira ' + esc(a.loc) + ', onde já há material.' :
        'Confirme o código da etiqueta no armazém.'}</p>
      ${codigo('val-loc')}`;
  }
  function confirmarLoc(form) {
    const l = el('#val-loc', form);
    obrigar(l, l.value.trim(), 'Indique a prateleira antes de dar entrada.');
    const a=UI.artigo(form.dataset.artigo);
    obrigar(l, !a?.loc || !a.stock || l.value.trim() === a.loc, 'Já há material na prateleira ' + a?.loc + '. Confirme a mesma localização.');
    return l.value.trim();
  }
  function validarEntrada(p) {
    const r = ultima(p);
    const resto = arred(falta(p) - r.qtd);
    formulario(p, 'validar', 'Validar e dar entrada', `
      <p class="arm-resumo"><b>${qtd(r.qtd, p.un)}</b> · ${esc(r.ref)} · Conferência por ${esc(r.conferiu)}</p>
      ${fotoHtml(r.foto,true)}
      ${localizacao(p)}
      <p class="nota">Validação por <b>${autor()}</b>. ${resto > 0 ?
        'O material fica reservado para a obra. '+(resto===1?'Fica':'Ficam')+' por receber ' + qtd(resto, p.un) + '.' :
        'A obra pode levantar a totalidade do pedido depois desta entrada.'}</p>`,
    'Dar entrada no stock', 'v', form => ({ loc: confirmarLoc(form) }));
  }
  function entregar(p) {
    formulario(p, 'entregar', 'Quem levantou?', `
      <p class="arm-resumo"><b>${qtd(p.qtd, p.un)}</b> · Prateleira ${esc(loc(p) || 'por confirmar')}</p>
      <label class="campo"><span>Quem levanta o material</span>
        <input id="levantou" type="text" maxlength="100" autocomplete="off" required placeholder="${UI.ensaio ? 'Ex. Equipa 02' : 'Identificação de quem levanta'}">
      </label>
      <p class="nota">A saída para a obra ${esc(p.obra)} fecha o pedido. ${UI.ensaio ? 'Use um código fictício.' : ''}</p>`,
    'Registar a entrega', 'v', form => {
      const l = el('#levantou', form);
      obrigar(l, l.value.trim(), 'Indique quem levantou o material.');
      return { levantou: l.value.trim() };
    });
  }
  function devolver(p) {
    formulario(p, 'devolver', 'Devolver sobras', `
      <p class="arm-resumo">Em obra <b>${qtd(porDevolver(p), p.un)}</b></p>
      ${quantidadeHtml('dev-qtd', 'Quantidade a devolver', '', p.un)}
      ${localizacao(p)}
      <p class="nota">A devolução aumenta o stock disponível. O pedido mantém-se fechado.</p>`,
    'Registar a devolução', 'v', form => {
      const input = el('#dev-qtd', form), n = validarQtd(input);
      obrigar(input, n <= porDevolver(p), 'A quantidade ultrapassa o que ainda está na obra.');
      return { qtd: n, loc: confirmarLoc(form) };
    });
  }

  // A leitura do código é facultativa, corre no aparelho e nunca submete o formulário.
  function codigo(campo) {
    return window.BarcodeDetector && window.createImageBitmap ?
      `<label class="bt arm-ler">Ler código com a câmara<input type="file" accept="image/*" capture="environment" data-codigo="${campo}"></label>
      <p class="arm-ref" role="status" id="arm-leitura"></p>` : '';
  }
  async function lerCodigo(input) {
    const form = input.closest('form'), ficheiro = input.files[0];
    if (!ficheiro) return;
    const aviso = el('#arm-leitura', form);
    aviso.textContent = 'A ler o código…';
    let imagem;
    try {
      imagem = await createImageBitmap(ficheiro);
      const codigos = await new BarcodeDetector().detect(imagem);
      const campo = el('#' + input.dataset.codigo, form);
      if (codigos.length !== 1 || !codigos[0].rawValue || codigos[0].rawValue.length > campo.maxLength)
        throw new Error();
      campo.value = codigos[0].rawValue;
      aviso.textContent = 'Confirme o código lido antes de gravar.';
    } catch (e) {
      aviso.textContent = 'Não foi possível ler um código único. Escreva-o no campo.';
    } finally {
      if (imagem) imagem.close();
      input.value = '';
    }
  }

  async function clicar(ev) {
    const b = ev.target.closest('[data-arm]');
    if (!b || b.disabled) return;
    const acao = b.dataset.arm;
    if (acao === 'fechar') return UI.fechar();
    if (acao === 'artigo') return fichaArtigo(UI.artigo(b.dataset.id));
    if (acao === 'mais' || acao === 'menos') {
      const campo = el('input', b.parentNode);
      const n = lerQtd(campo);
      if (n == null && campo.value.trim()) return campo.focus();
      const novo = arred((n || 0) + (acao === 'mais' ? 1 : -1));
      if (novo > 0) {
        campo.value = String(novo).replace('.', ',');
        campo.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    const p = UI.pedido(b.dataset.ref);
    if (!p) return UI.avisar('Pedido indisponível. Atualize o painel.', true);
    if (acao === 'pedido') return fichaPedido(p);
    if (acao === 'focar') { UI.fechar(); UI.focar(p.ref); return; }
    if (acao === 'chegou') {
      b.disabled = true;
      try {
        if (await UI.executar('chegou', p.ref, {})) orientar(p.ref, 'chegou');
      } finally { b.disabled = false; }
    } else if (acao === 'conferir') registarConferencia(p);
    else if (acao === 'validar') validarEntrada(p);
    else if (acao === 'entregar') entregar(p);
    else if (acao === 'devolver') devolver(p);
  }
  area.addEventListener('click', clicar);
  el('#dialogo').addEventListener('click', clicar);
  el('#dialogo').addEventListener('click', ev => {
    if (!ev.target.closest('#arm-exemplo-loc')) return;
    const campo = el('#val-loc');
    campo.value = 'A3-E02-P1';
    campo.dispatchEvent(new Event('input',{bubbles:true}));
    campo.focus();
  });
  el('#dialogo').addEventListener('change', ev => {
    if (ev.target.matches('[data-codigo]')) lerCodigo(ev.target);
  });
  area.addEventListener('input', ev => {
    if (ev.target.id !== 'arm-pesquisa') return;
    termo = ev.target.value;
    mostrarStock();
  });
  area.addEventListener('toggle', ev => { if (ev.target.id === 'arm-stock') stockAberto = ev.target.open; }, true);
  area.addEventListener('change', ev => {
    if (ev.target.id !== 'arm-filtro') return;
    filtro = ev.target.value;
    mostrarStock();
  });

  UI.reporStock = () => { termo = ''; filtro = 'todos'; stockAberto = false; };
  globalThis.vArmazem = vArmazem;
})();
