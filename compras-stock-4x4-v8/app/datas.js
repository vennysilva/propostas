/* Os campos visíveis usam o calendário português. O motor recebe sempre a data ISO. */
(() => {
  'use strict';
  const dois = n => String(n).padStart(2,'0');
  const meses = ['janeiro','fevereiro','março','abril','maio','junho',
    'julho','agosto','setembro','outubro','novembro','dezembro'];
  const dias = ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  const pt = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split('-').reverse().join('/') : '';
  function iso(s) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(s) || s.endsWith('/0000')) return '';
    const valor = s.split('/').reverse().join('-');
    const d = new Date(valor + 'T12:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === valor ? valor : '';
  }
  function erro(el) {
    if (!el.value && !el.required) return '';
    const valor = iso(el.value);
    if (!valor) return 'Indique uma data válida no formato dd/mm/aaaa.';
    const minimo = el.dataset.min;
    return minimo && valor < minimo ? 'Indique uma data a partir de ' + pt(minimo) + '.' : '';
  }
  // Uma data facultativa mal preenchida nunca equivale a uma data desconhecida.
  function ler(el) {
    const mensagem = erro(el);
    if (mensagem) {
      const caixa = el.closest('details');
      if (caixa) caixa.open = true;
      el.setAttribute('aria-invalid','true');
      el.focus();
      throw new Error(mensagem);
    }
    return iso(el.value);
  }
  function campo(id,rotulo,valor='',minimo='',obrigatorio=false) {
    const esc = UI.esc;
    return `<div class="data-pt">
      <input type="text" id="${esc(id)}" name="${esc(id)}" data-data-pt data-min="${esc(minimo)}"
        value="${pt(valor)}" placeholder="dd/mm/aaaa" inputmode="numeric" autocomplete="off"
        aria-label="${esc(rotulo)}, dia, mês e ano" ${obrigatorio ? 'required' : ''}>
      <button type="button" class="data-escolher" aria-label="Escolher data · ${esc(rotulo)}" aria-haspopup="dialog" title="Escolher data"><span aria-hidden="true"></span></button>
    </div>`;
  }
  document.addEventListener('input',evento => {
    const el = evento.target;
    if (!el.matches('input[data-data-pt]')) return;
    const v = el.value;
    if (el.selectionStart !== v.length || evento.inputType?.startsWith('delete')) return;
    if (pt(v) && iso(pt(v))) el.value = pt(v);
    else if (/^\d{2}\/?\d{1,2}$/.test(v) || /^\d{2}\/?\d{2}\/?\d{1,4}$/.test(v)) {
      // O teclado numérico do telemóvel pode não ter a barra.
      const numeros = v.replaceAll('/','');
      if (numeros.length > 2) el.value = numeros.slice(0,2) + '/' + numeros.slice(2,4)
        + (numeros.length > 4 ? '/' + numeros.slice(4) : '');
    }
  });
  document.addEventListener('input',evento => {
    const el = evento.target;
    if (!el.matches('input[data-data-pt][aria-invalid="true"]') || erro(el)) return;
    el.removeAttribute('aria-invalid');
    const grupo = el.closest('.campo');
    grupo.classList.remove('com-erro');
    const aviso = grupo.querySelector('.erro-campo') || el.form?.querySelector('.cs-erro');
    if (aviso) { aviso.hidden = true; aviso.textContent = ''; }
  });
  function escrever(el,valor) {
    el.value = pt(valor);
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function escolher(el) {
    const agora = UI.hoje, minimo = el.dataset.min;
    const inicial = iso(el.value) || agora;
    const [ano,mes,dia] = inicial.split('-');
    const janela = document.createElement('dialog');
    janela.className = 'data-janela';
    janela.setAttribute('aria-labelledby','data-titulo');
    const lista = (itens,valor) => itens.map((texto,i) =>
      `<option value="${dois(i+1)}" ${dois(i+1)===valor?'selected':''}>${texto}</option>`).join('');
    janela.innerHTML = `<h3 id="data-titulo">Escolher data</h3>
      <form novalidate>
        <div class="data-partes">
          <label>Dia<select name="dia">${lista(Array.from({length:31},(_,i)=>dois(i+1)),dia)}</select></label>
          <label>Mês<select name="mes">${lista(meses,mes)}</select></label>
          <label>Ano<input name="ano" type="text" inputmode="numeric" autocomplete="off" value="${ano}"></label>
        </div>
        <p class="data-resumo" aria-live="polite"></p>
        <div class="data-atalhos"><button type="button" class="texto" data-hoje>Hoje</button><button type="button" class="texto" data-amanha>Amanhã</button></div>
        <div class="data-acoes"><button type="button" class="bt fino" data-cancelar>Cancelar</button><button class="bt v" type="submit">Escolher</button></div>
      </form>`;
    const form = janela.querySelector('form');
    const partes = form.elements;
    const resumo = form.querySelector('.data-resumo');
    function atualizar() {
      const v = iso([partes.dia.value,partes.mes.value,partes.ano.value].join('/'));
      const falha = !v ? 'Verifique o dia, o mês e o ano.' : minimo && v < minimo ?
        'Escolha uma data a partir de ' + pt(minimo) + '.' : '';
      resumo.classList.toggle('data-erro', !!falha);
      resumo.textContent = falha || dias[new Date(v+'T12:00:00Z').getUTCDay()] + ', ' + pt(v);
      return falha ? '' : v;
    }
    function aplicar(v) {
      if (!v || (minimo && v < minimo)) return;
      escrever(el,v);
      janela.close();
    }
    form.querySelector('[data-hoje]').onclick = () => aplicar(agora);
    form.querySelector('[data-amanha]').onclick = () => aplicar(new Date(Date.parse(agora+'T12:00:00Z')+86400000).toISOString().slice(0,10));
    form.querySelector('[data-cancelar]').onclick = () => janela.close();
    form.oninput = atualizar;
    form.onsubmit = e => { e.preventDefault(); aplicar(atualizar()); };
    // Escape e Tab pertencem exclusivamente a esta janela, mesmo sobre a ficha de cotação.
    janela.addEventListener('keydown', e => e.stopPropagation());
    janela.addEventListener('close', () => janela.remove(), {once:true});
    document.body.append(janela);
    atualizar();
    janela.showModal();
  }
  document.addEventListener('click', e => {
    const botao = e.target.closest('.data-escolher');
    if (botao) escolher(botao.previousElementSibling);
  });
  globalThis.Datas = Object.freeze({pt,iso,erro,ler,campo,escrever});
})();
