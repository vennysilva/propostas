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
  const data = s => s ? esc(UI.dt(s)) : 'por confirmar';
  const descricao = { bom: 'Em bom estado', danificado: 'Danificado', errado: 'Artigo errado', a_mais: 'A mais' };
  const sem = s => '<p class="vazio">' + s + '</p>';
  const detalhe = (p, t) => `<button class="arm-ficha" type="button" data-arm="pedido" data-ref="${esc(p.ref)}" title="Ver ficha e histórico">${t}</button>`;
  const botao = (p, acao, texto, classe, bloqueio = '') =>
    `<button class="bt ${classe}" type="button" data-arm="${acao}" data-ref="${esc(p.ref)}" ${bloqueio ? 'disabled aria-describedby="arm-bloq-' + esc(p.ref) + '"' : ''}>${texto}</button>`;
  const foco = p => p.ref === UI.foco ? ' sel' : '';
  const autor = () => esc(UI.ator.nome);
  let termo = '', filtro = 'todos';

  function filaSaida(p) {
    const espera = p.fase === 'levantamento', pronto = p.fase === 'disponivel';
    const bloqueio = espera ? 'Falta a autorização da gerência.' :
      !(UI.obra(p.obra) || {}).aberta ? 'A obra está fechada.' : '';
    return `<div class="item${foco(p)}">
      <div>
        <h4>${detalhe(p, qtd(p.qtd, p.un) + ' · ' + esc(p.material))}</h4>
        <p class="det">${esc(p.ref)} · Obra ${esc(p.obra)} · ${esc(p.quem)}</p>
        <p class="det">Prateleira <b>${esc(loc(p) || 'por confirmar')}</b> · Até ${data(p.prazo)}</p>
        ${bloqueio ? `<span class="estado lar" id="arm-bloq-${esc(p.ref)}">${bloqueio}</span>` : pronto ? '<span class="estado ver">Disponível para a obra</span>' : ''}
      </div>
      <div class="acoes">${botao(p, 'entregar', pronto ? 'Registar quem levantou' : 'Entregar', 'v', bloqueio)}</div>
    </div>`;
  }

  function filaRececao(p) {
    const r = ultima(p), f = p.escolhida && UI.forn(p.escolhida.f);
    let etiqueta = '', classe = '', bloqueio = '', acao = '';
    if (p.fase === 'encomendado') {
      if (!p.prevista) etiqueta = 'Data por confirmar';
      else if (p.prevista === UI.hoje) { etiqueta = 'Chega hoje'; classe = 'lar'; }
      else if (p.prevista < UI.hoje) { etiqueta = 'Em atraso desde ' + data(p.prevista); classe = 'verm'; }
      else etiqueta = 'Prevista para ' + data(p.prevista);
      if (!p.seguimento.length) bloqueio = 'Falta às Compras registar o seguimento.';
      acao = botao(p, 'chegou', 'Chegou', '', bloqueio);
    } else if (p.fase === 'chegou') {
      etiqueta = 'Chegou, por conferir';
      classe = 'lar';
      acao = botao(p, 'conferir', 'Conferir', 'p');
    } else if (p.fase === 'conferido') {
      etiqueta = qtd(r.qtd, p.un) + ' por validar · ' + esc(r.ref);
      classe = 'lar';
      acao = botao(p, 'validar', 'Validar e dar entrada', 'v');
    } else {
      etiqueta = 'Com diferença · ' + esc(r.ref);
      classe = 'verm';
      bloqueio = 'Material separado. As Compras tratam da diferença.';
      acao = botao(p, 'pedido', 'Ver diferença', '');
    }
    const legenda = p.recebido > 0 ? 'Recebido em parte · ' + qtd(p.recebido, p.un) + ' em stock' : '';
    return `<div class="item${foco(p)}">
      <div>
        <h4>${detalhe(p, qtd(falta(p), p.un) + ' · ' + esc(p.material))}</h4>
        <p class="det">${esc(p.ne)}${f ? ' · ' + esc(f.nome) : ''} · Obra ${esc(p.obra)}</p>
        ${legenda ? `<p class="det">${legenda}</p>` : ''}
        <span class="estado ${classe}">${etiqueta}</span>
        ${bloqueio ? `<p class="det" id="arm-bloq-${esc(p.ref)}">${bloqueio}</p>` : ''}
      </div>
      <div class="acoes">${acao}</div>
    </div>`;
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
    const selecao = termo.trim() ? UI.procurar(termo, lista, x =>
      [x.a.id, x.a.nome, x.a.loc, x.a.chaves].join(' ')).map(m => m.x) : lista;
    el('#arm-tabela', area).innerHTML = !selecao.length ? sem('Sem artigos para esta seleção.') : `
      <table class="ficha">
        <thead><tr><th>Artigo</th><th class="n">Reservado</th><th class="n">Disponível</th><th>Prateleira</th></tr></thead>
        <tbody>${selecao.map(({ a, livre, reservado, baixo }) => `<tr>
          <td><button class="arm-ficha" type="button" title="Ver movimentos" data-arm="artigo" data-id="${esc(a.id)}">${esc(a.nome)}</button>
          ${baixo ? `<span class="estado lar">Abaixo do mínimo de ${qtd(a.minimo, a.un)}</span>` : ''}</td>
          <td class="n" data-r="Reservado">${qtd(reservado, a.un)}</td>
          <td class="n" data-r="Disponível"><b>${qtd(livre, a.un)}</b></td>
          <td data-r="Prateleira">${esc(a.loc || 'por confirmar')}</td></tr>`).join('')}</tbody>
      </table>`;
  }

  function vArmazem() {
    const lista = UI.estado.pedidos;
    const prontos = lista.filter(p => ['stock', 'levantamento'].includes(p.fase));
    const levantar = lista.filter(p => p.fase === 'disponivel');
    const ordem = { conferido: 0, chegou: 1, encomendado: 2, diferenca: 3 };
    const entradas = lista.filter(rececao).sort((a, b) => ordem[a.fase] - ordem[b.fase] ||
      (a.prevista || '9999').localeCompare(b.prevista || '9999'));
    const saidas = lista.filter(encerrado);
    const porPrazo = (a, b) => a.prazo.localeCompare(b.prazo);
    area.innerHTML = `
      <h2>Logística e armazém</h2>
      <p class="lead">Entregue o material reservado e confira o que chegou. Abra o nome de um artigo para ver a ficha.</p>
      <div class="arm-atalhos" role="group" aria-label="Ir para uma lista do armazém">
        <button class="bt" data-arm="atalho" data-ir="entregas" type="button">Entregas</button>
        <button class="bt" data-arm="atalho" data-ir="rececao" type="button">Receção</button>
        <button class="bt" data-arm="atalho" data-ir="stock" type="button">Stock</button>
        <button class="bt" data-arm="atalho" data-ir="saidas" type="button">Saídas</button>
      </div>
      <div class="duas arm-colunas">
        <div class="arm-coluna">
          <section class="bloco ver" id="arm-entregas" tabindex="-1">
            <h3>Para entregar do stock</h3>
            <p class="dica">A saída regista a obra, quem levantou o material e a hora.</p>
            <div class="fila">${prontos.sort(porPrazo).map(filaSaida).join('') || sem('Não há entregas diretas do stock.')}</div>
            <h3 class="espaco">Material recebido e pronto a levantar</h3>
            <p class="dica">Só se entrega quando estiver pronta a quantidade toda.</p>
            <div class="fila" id="por-levantar">${levantar.sort(porPrazo).map(filaSaida).join('') || sem('Nada por levantar.')}</div>
          </section>
          <section class="bloco arm-baixo" id="arm-stock" tabindex="-1">
            <h3>Stock</h3>
            <p class="dica">O disponível exclui as reservas das obras.</p>
            <div class="arm-filtros">
              <label class="campo"><span>Procurar no stock</span><input id="arm-pesquisa" type="text" value="${esc(termo)}" maxlength="160" placeholder="Artigo, código ou prateleira"></label>
              <label class="campo"><span>Mostrar</span><select id="arm-filtro">
                <option value="todos">Todos os artigos</option>
                <option value="baixo" ${filtro === 'baixo' ? 'selected' : ''}>Abaixo do mínimo</option>
              </select></label>
            </div>
            <div class="tab-wrap" id="arm-tabela" aria-live="polite"></div>
          </section>
        </div>
        <div class="arm-coluna">
          <section class="bloco" id="arm-rececao" tabindex="-1">
            <h3>Receção</h3>
            <p class="dica">As quantidades indicam o que falta dar entrada. Primeiro confira o material, depois valide a prateleira.</p>
            <div class="fila">${entradas.map(filaRececao).join('') || sem('Sem encomendas por receber.')}</div>
          </section>
          <section class="bloco arm-baixo" id="arm-saidas" tabindex="-1">
            <h3>Saídas para obra</h3>
            <p class="dica">Pedidos fechados e devoluções de sobras.</p>
            <div class="fila">${saidas.slice().reverse().map(p => `
              <div class="item${foco(p)}"><div>
                <h4>${detalhe(p, qtd(p.qtd, p.un) + ' · ' + esc(p.material))}</h4>
                <p class="det">${esc(p.ref)} · Obra ${esc(p.obra)} · Levantou ${esc(p.levantou)}</p>
                <span class="estado ver">Fechado${p.devolvido > 0 ? ' · Devolução de ' + qtd(p.devolvido, p.un) : ''}</span>
              </div><div class="acoes">${porDevolver(p) > 0 ? botao(p, 'devolver', 'Devolver sobras', '') : '<span>Devolução total</span>'}</div></div>`).join('') || sem('Ainda não há saídas.')}</div>
          </section>
        </div>
      </div>`;
    mostrarStock();
  }

  function fotoHtml(foto) {
    if (typeof foto !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(foto) &&
      !/^\/api\/foto\/[0-9a-f]{64}(?:\?perfil=armazem)?$/.test(foto)) return '';
    return `<details class="arm-foto"><summary>Ver fotografia</summary>
      <img src="${esc(foto)}" alt="Fotografia do material ou da guia"></details>`;
  }
  function cabecalho(p, titulo) {
    return `<h3>${titulo}</h3>
      <p><b>${esc(p.material)}</b></p>
      <p class="arm-ref">${esc(p.ref)}${p.ne ? ' · ' + esc(p.ne) : ''} · Obra ${esc(p.obra)}</p>`;
  }
  function ficha(conteudo, p) {
    UI.dialogo(`<div class="arm-dialogo">${conteudo}
      <div class="botoes">
        ${p ? botao(p, 'focar', 'Ver no percurso', 'p') : ''}
        <button class="bt" type="button" data-arm="fechar">Fechar</button>
      </div></div>`);
  }
  function fichaPedido(p) {
    const dados = `<dl class="kv"><dt>Pedido</dt><dd>${qtd(p.qtd, p.un)} por ${esc(p.quem)}</dd>
      <dt>Prazo</dt><dd>${data(p.prazo)}</dd><dt>Estado</dt><dd>${esc(Motor.fases[p.fase])}</dd>
      ${rececao(p) ? `<dt>Já reservado</dt><dd>${qtd(arred(p.reservado + p.recebido), p.un)}</dd><dt>Por dar entrada</dt><dd>${qtd(falta(p), p.un)}</dd>` : ''}
      ${encerrado(p) ? `<dt>Levantou</dt><dd>${esc(p.levantou)}</dd>` : ''}
      </dl>${fotoHtml(p.foto)}`;
    const entradas = p.rececoes.slice().reverse().map(r => `<div class="aviso">
      <b>${esc(r.ref)} · ${qtd(r.qtd, p.un)}</b> · ${esc(descricao[r.estado])}
      ${r.guia ? `<p>Guia ${esc(r.guia)}</p>` : ''}
      <p>Conferência por ${esc(r.conferiu)} · ${data(r.quando)}</p>
      <p>Características ${r.caracteristicas ? 'conformes' : 'não conformes'}</p>
      ${r.motivo ? `<p>${esc(r.motivo)}</p>` : ''}
      ${r.validada ? `<p>Entrada em ${esc(r.loc)} · ${esc(r.validou)} · ${data(r.validadaEm)}</p>` :
        r.resolvida ? '<p>Diferença tratada pelas Compras. Sem entrada em stock.</p>' : ''}
      ${fotoHtml(r.foto)}</div>`).join('');
    ficha(cabecalho(p, 'Ficha do pedido') + dados + (entradas ? '<h3>Receções</h3>' + entradas : '') +
      '<h3 class="espaco">Histórico</h3>' + UI.historico(p.ref), p);
  }
  function fichaArtigo(a) {
    const { livre, reservado, caminho } = saldo(a);
    const mov = (UI.estado.movimentos || []).filter(m => m.artigoId === a.id).reverse();
    const nomes = { entrada: 'Entrada', saida: 'Saída', devolucao: 'Devolução' };
    const pedidos = UI.estado.pedidos.filter(p => p.artigoId === a.id && !encerrado(p) &&
      p.fase !== 'recusado' && (p.reservado > 0 || p.recebido > 0));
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
        <p>${esc(m.ref)} · Obra ${esc(m.obra)}${m.levantou ? ' · Levantou ' + esc(m.levantou) : ''}</p></div>`).join('') || sem('Ainda não há movimentos para este artigo.')}`);
  }

  function formulario(p, tipo, titulo, campos, rotulo, classe, recolher) {
    UI.dialogo(`<form class="arm-dialogo" id="arm-form" novalidate>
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

  function orientar(ref, tipo) {
    const p = UI.pedido(ref);
    if (!p || area.hidden) return;
    const destino = Array.from(area.querySelectorAll('.acoes [data-ref]')).find(b => b.dataset.ref === ref);
    if (destino) {
      destino.scrollIntoView({ block: 'nearest' });
      if (!destino.disabled) destino.focus({ preventScroll: true });
    } else if (tipo === 'devolver') {
      el('#arm-saidas').focus({ preventScroll: true });
    }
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

  function registarConferencia(p) {
    let fotografia = null;
    const abrirCamara = window.BarcodeDetector ? codigo('conf-guia') : '';
    formulario(p, 'conferir', 'Conferir o que chegou', `
      <p class="arm-resumo">Por receber <b>${qtd(falta(p), p.un)}</b> · Posto <b>${autor()}</b></p>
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
      <details class="arm-foto"><summary>Indicar o n.º da guia</summary>
        <label class="campo"><span>N.º da guia <em>se conhecido</em></span>
          <input id="conf-guia" type="text" maxlength="100" autocomplete="off">
        </label>${abrirCamara}
      </details>
      <label class="bt arm-ler">Juntar fotografia da guia ou do material
        <input id="conf-foto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label="Fotografia da guia ou do material">
      </label>
      <p class="arm-ref">Sem rostos nem dados pessoais. ${UI.ensaio ? 'Use apenas exemplos fictícios.' : ''}</p>
      <div id="arm-imagem" role="status"></div>
      `, 'Registar a conferência', 'p', form => {
        const n = validarQtd(el('#conf-qtd', form));
        const condicao = el('#conf-car', form);
        const car = el('#conf-caracteristicas', form).value === 'sim';
        obrigar(condicao, condicao.value !== 'a_mais' || n > falta(p), 'Só há material a mais quando a quantidade ultrapassa o que falta.');
        const diferente = n > falta(p) || condicao.value !== 'bom' || !car;
        const motivo = el('#conf-nota', form);
        obrigar(motivo, !diferente || motivo.value.trim().length >= 5, 'Descreva a diferença em pelo menos cinco caracteres.');
        const fi = el('#conf-foto', form);
        obrigar(fi, !fi.files.length || fotografia, 'A fotografia ainda não está disponível. Aguarde ou escolha outra.');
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
    const fi = el('#conf-foto', form);
    const imagem = el('#arm-imagem', form);
    let versao = 0;
    fi.onchange = async () => {
      const v = ++versao;
      fotografia = null;
      imagem.textContent = '';
      if (!fi.files[0]) return;
      imagem.textContent = 'A preparar a fotografia…';
      try {
        const foto = await UI.foto(fi.files[0]);
        if (v !== versao || !form.isConnected) return;
        fotografia = foto;
        imagem.innerHTML = `<img alt="Fotografia a guardar" src="${esc(foto)}">
          <button type="button" class="bt" id="arm-retirar">Retirar fotografia</button>`;
        el('#arm-retirar', form).onclick = () => {
          fi.value = '';
          fi.onchange();
        };
      } catch (e) {
        if (v !== versao || !form.isConnected) return;
        imagem.textContent = e.message;
        fi.value = '';
      }
    };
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
      <p class="arm-ref">${fixa ? 'Confirme a prateleira ' + esc(a.loc) + ', onde já há material.' :
        'Confirme o código da etiqueta no armazém.'}</p>
      ${codigo('val-loc')}`;
  }
  function confirmarLoc(form) {
    const l = el('#val-loc', form);
    obrigar(l, l.value.trim(), 'Indique a prateleira antes de dar entrada.');
    return l.value.trim();
  }
  function validarEntrada(p) {
    const r = ultima(p);
    const resto = arred(falta(p) - r.qtd);
    formulario(p, 'validar', 'Validar e dar entrada', `
      <p class="arm-resumo"><b>${qtd(r.qtd, p.un)}</b> · ${esc(r.ref)} · Conferência por ${esc(r.conferiu)}</p>
      ${fotoHtml(r.foto)}
      ${localizacao(p)}
      <p class="nota">Validação por <b>${autor()}</b>. ${resto > 0 ?
        'O material fica reservado para a obra. Ficam por receber ' + qtd(resto, p.un) + '.' :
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
    if (acao === 'atalho') {
      const destino = el('#arm-' + b.dataset.ir, area);
      destino.focus({ preventScroll: true });
      destino.scrollIntoView({ block: 'start' });
      return;
    }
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
  el('#dialogo').addEventListener('change', ev => {
    if (ev.target.matches('[data-codigo]')) lerCodigo(ev.target);
  });
  area.addEventListener('input', ev => {
    if (ev.target.id !== 'arm-pesquisa') return;
    termo = ev.target.value;
    mostrarStock();
  });
  area.addEventListener('change', ev => {
    if (ev.target.id !== 'arm-filtro') return;
    filtro = ev.target.value;
    mostrarStock();
  });

  globalThis.vArmazem = vArmazem;
})();
