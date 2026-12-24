// Grupo ACTC · website · comportamento comum (língua, menu, imagens por fases, processo, ajuda, formulários)
(() => {
  const html = document.documentElement;
  const guarda = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const EN = () => html.lang === 'en';
  const tx = (pt, en) => (EN() ? en : pt);
  window.ACTC = { EN, guarda, tx };

  // menu do telemóvel: o botão passa a «Fechar» enquanto está aberto
  const mb = document.querySelector('.menu-bt'), menu = document.getElementById('menu');
  if (mb && menu) {
    const abrir = v => { menu.hidden = !v; mb.setAttribute('aria-expanded', String(v)); mb.querySelector('.m-a').hidden = v; mb.querySelector('.m-f').hidden = !v; };
    mb.addEventListener('click', () => abrir(menu.hidden));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); mb.focus(); } });
    menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
    addEventListener('resize', () => { if (innerWidth > 1080 && !menu.hidden) abrir(false); });
  }

  // imagens por fases, sempre em ciclo.
  // modo normal: abre na base, constrói até ao acabamento, desconstrói e passa à cena seguinte.
  // modo «desfaz»: abre no acabamento, desconstrói até à base e volta a construir (como o hero da apresentação).
  const esp = ms => new Promise(r => setTimeout(r, ms));
  function Obra(el) {
    const cenas = el.dataset.cenas.split(';').map(c => c.split(','));
    const leg = el.dataset.leg ? document.getElementById(el.dataset.leg) : null;
    const lista = el.dataset.lista ? document.getElementById(el.dataset.lista) : null;
    const desfaz = el.dataset.modo === 'desfaz', T = 1200; let vez = 0;
    const nivel = document.createElement('span'); nivel.className = 'nivel';
    const pre = el.querySelector('.of'), preF = pre ? +pre.dataset.f : -1;
    const peq = el.dataset.peq, grande = el.dataset.grande;
    const im = cenas.map((c, ci) => c.map((src, f) => {
      if (pre && ci === 0 && f === preF) { el.append(pre); return pre; }   // a que já veio no HTML fica no seu lugar na pilha
      const d = document.createElement('div'); d.className = 'of'; d.dataset.f = f;
      const i = new Image(); i.alt = ''; i.decoding = 'async'; i.width = +grande || 1280; i.height = +el.dataset.alto || 720;
      if (peq) { i.sizes = el.dataset.sizes || '100vw'; i.dataset.srcset = src.replace(/\.webp$/, '-' + peq + '.webp') + ' ' + peq + 'w, ' + src + ' ' + grande + 'w'; }
      i.dataset.src = src;
      if (ci === 0 && (desfaz || f === 0)) d.classList.add('cena');
      if (ci === 0 && desfaz && f > 0) { d.style.transition = 'none'; d.classList.add('feita'); }
      d.append(i); el.append(d); return d;
    }));
    el.append(nivel);
    const pronto = d => { const i = d.firstChild; i.loading = 'eager'; if (i.dataset.src) { if (i.dataset.srcset) { i.srcset = i.dataset.srcset; delete i.dataset.srcset; } i.src = i.dataset.src; delete i.dataset.src; } return i.decode().then(() => true, () => i.complete && i.naturalWidth > 0); };
    const marca = (c, f) => { if (leg) { leg.dataset.c = c; leg.dataset.f = f; } if (lista) [...lista.children].forEach((li, j) => li.classList.toggle('on', j === c)); el.dataset.c = c; el.dataset.f = f; };
    const linha = sobe => { nivel.style.transition = 'none'; nivel.style.top = sobe ? '100%' : '0%'; void nivel.offsetWidth; nivel.style.transition = ''; nivel.classList.add('on'); nivel.style.top = sobe ? '0%' : '100%'; setTimeout(() => nivel.classList.remove('on'), T - 160); };
    // põe (constroi = true) ou tira a fase f da cena c
    async function fase(c, f, constroi, v) {
      if (!(await pronto(im[c][f])) || !(await pronto(im[c][f - 1])) || v !== vez) return false;
      im[c][f].style.transition = '';
      linha(desfaz ? !constroi : constroi); im[c][f].classList.toggle('feita', constroi);
      setTimeout(() => { if (v === vez) marca(c, constroi ? f : f - 1); }, T / 2); await esp(T); return v === vez;
    }
    async function ciclo(c, v) {
      const n = im[c].length;
      im.forEach((cs, ci) => cs.forEach((d, f) => { d.classList.toggle('cena', ci === c && (desfaz || f === 0 || true)); d.style.zIndex = ''; if (!desfaz) d.classList.remove('feita'); }));
      if (desfaz) { await pronto(im[c][n - 1]); if (v !== vez) return; marca(c, n - 1); } else { await pronto(im[c][0]); if (v !== vez) return; marca(c, 0); }
      await esp(+el.dataset.atraso || 0);
      for (; v === vez;) {
        if (desfaz) {
          await esp(2600); if (v !== vez) return;
          let k = n - 1;
          for (; k >= 1; k--) { if (!(await fase(c, k, false, v))) break; await esp(1500); if (v !== vez) return; }
          for (let j = k + 1; j <= n - 1; j++) { if (!(await fase(c, j, true, v))) return; await esp(j === n - 1 ? 0 : 1500); }
        } else {
          await esp(1800); if (v !== vez) return;
          let k = 1;
          for (; k <= n - 1; k++) { if (!(await fase(c, k, true, v))) break; await esp(k === n - 1 ? 2600 : 1800); if (v !== vez) return; }
          for (let j = k - 1; j >= 1; j--) { if (!(await fase(c, j, false, v))) return; await esp(j === 1 ? 1200 : 1600); }
          if (v !== vez) return;
          if (cenas.length > 1 && !el.dataset.fixa) {
            const s = (c + 1) % cenas.length;
            if (await pronto(im[s][0])) {
              if (v !== vez) return;
              im[c].forEach((d, f) => d.style.zIndex = f); im[s].forEach((d, f) => { d.style.zIndex = 10 + f; d.classList.add('cena'); });
              setTimeout(() => { if (v === vez) marca(s, 0); }, T / 2); await esp(T); if (v !== vez) return;
              im[c].forEach(d => d.classList.remove('cena')); c = s;
            }
          }
        }
      }
    }
    el.obraFixa = (c, f) => { vez++; im.forEach((cs, ci) => cs.forEach((d, k) => { d.style.zIndex = ''; d.classList.toggle('cena', ci === c); d.classList.toggle('feita', ci === c && k > 0 && k <= f); if (ci === c && k <= f) pronto(d); })); marca(c, f); };
    el.obraIr = c => { vez++; im.forEach((cs, ci) => cs.forEach(d => { d.classList.toggle('cena', ci === c); d.classList.remove('feita'); })); ciclo(c, vez); };
    // o ciclo só arranca quando a imagem está perto de se ver: nada se carrega sem uso
    if (el.dataset.fixa || !('IntersectionObserver' in window)) ciclo(0, vez);
    else { const v0 = vez, io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (v0 === vez) ciclo(0, vez); } }, { rootMargin: '240px' }); io.observe(el); }
  }
  document.querySelectorAll('.obra[data-cenas]').forEach(Obra);

  // processo: os passos avançam sozinhos, em ciclo
  document.querySelectorAll('.proc').forEach(ol => {
    const li = [...ol.children]; let i = 0; const dur = 2600;
    ol.style.setProperty('--dur', dur + 'ms');
    const passo = () => { li.forEach((l, j) => { l.classList.toggle('on', j === i); l.classList.toggle('feito', j < i); }); i = (i + 1) % li.length; };
    passo(); setInterval(passo, dur);
  });

  // referências do início: as categorias rodam sozinhas; tocar ou passar o rato escolhe uma
  document.querySelectorAll('[data-roda]').forEach(g => {
    const bs = [...g.querySelectorAll('.cat-l button')], ps = [...g.querySelectorAll('.cat-p')]; let i = 0, pausa = 0;
    const ir = n => { i = (n + bs.length) % bs.length; bs.forEach((b, j) => { b.parentNode.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); }); ps.forEach((p, j) => p.classList.toggle('on', j === i)); g.dataset.i = i; };
    bs.forEach((b, j) => { const escolhe = () => { pausa = Date.now() + 9000; ir(j); }; b.addEventListener('click', escolhe); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') escolhe(); }); b.addEventListener('focus', escolhe); });
    // cada categoria fica à vista o tempo de ler os seus nomes: 2 s mais 0,28 s por nome (3 nomes: 2,8 s; 15 nomes: 6,2 s)
    const tempo = () => 2000 + 280 * ps[i].children.length;
    const roda = () => setTimeout(() => { if (Date.now() > pausa) ir(i + 1); roda(); }, Date.now() > pausa ? tempo() : 1000);
    roda();
  });

  // barra de baixo: só recolhe quando leva WhatsApp ou assistente (no computador, para não tapar o rodapé nem os formulários)
  const barra = document.querySelector('.ajuda:not(.so)');
  if (barra && 'IntersectionObserver' in window) {
    const vistos = new Set();
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)); barra.classList.toggle('recolhe', vistos.size > 0); });
    document.querySelectorAll('.pe,.assina,.painel,#enviar,form,.saida').forEach(e => io.observe(e));
  }

  // ---------- formulários ----------
  // o email de recurso e os limites dos anexos vêm da página, que os recebe da configuração do servidor (trabalho/build.py lê
  // _servidor/config.php); quando o servidor responde, confirma o email com o que lá está nesse momento
  const f0 = document.querySelector('form[data-form]');
  let EMAIL = f0 ? f0.dataset.email : (document.querySelector('a[href^="mailto:"]') || { href: 'mailto:' }).href.slice(7);
  const MESES = [['janeiro', 'January'], ['fevereiro', 'February'], ['março', 'March'], ['abril', 'April'], ['maio', 'May'], ['junho', 'June'], ['julho', 'July'], ['agosto', 'August'], ['setembro', 'September'], ['outubro', 'October'], ['novembro', 'November'], ['dezembro', 'December']];
  document.querySelectorAll('select[data-mes]').forEach(s => MESES.forEach((m, i) => { const o = document.createElement('option'); o.value = i + 1; o.textContent = EN() ? m[1] : m[0][0].toUpperCase() + m[0].slice(1); s.append(o); }));
  document.querySelectorAll('select[data-anos]').forEach(s => { const a = new Date().getFullYear(); for (let i = 0; i < 5; i++) { const o = document.createElement('option'); o.value = o.textContent = a + i; s.append(o); } });

  // ficheiros: lista do que foi junto e aviso quando um ficheiro não pode seguir (tipo, tamanho ou número)
  const l0 = f0 ? f0.dataset.lim.split(',').map(Number) : [0, 0, 0];
  const LIM = { n: l0[0], mb: l0[1], total: l0[2], ext: f0 ? f0.dataset.ext.split(',') : [] };
  let confere = null;   // o que o servidor consegue conferir (vem com a ficha)
  // tipos aceites, por extenso: só entram os que o servidor consegue mesmo conferir
  const juntaOu = a => a.length > 1 ? a.slice(0, -1).join(', ') + tx(' ou ', ' or ') + a[a.length - 1] : (a[0] || '');
  const tiposAceites = () => {
    const c = confere || {}, sim = k => c[k] !== false, a = [], im = [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP']].filter(x => sim(x[0])).map(x => x[1]);
    if (sim('pdf')) a.push('PDF');
    if (im.length === 3) a.push(tx('imagens', 'images')); else if (im.length) a.push(tx('imagens ', 'images in ') + im.join(tx(' e ', ' and ')));
    a.push(sim('office') ? 'Excel, Word' : tx('Excel e Word nos formatos antigos (.xls e .doc)', 'Excel and Word in the older formats (.xls and .doc)'));
    if (sim('zip')) a.push('ZIP');
    return juntaOu(a);
  };
  const tiposEmFalta = () => { const c = confere || {}, a = []; [['pdf', 'PDF'], ['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP'], ['office', tx('Excel e Word (.xlsx e .docx)', 'Excel and Word (.xlsx and .docx)')], ['zip', 'ZIP']].forEach(x => { if (c[x[0]] === false) a.push(x[1]); }); return a; };
  const pintaTipos = () => {
    const falta = tiposEmFalta();
    const txt = tx('Até ' + LIM.n + ' ficheiros, ' + LIM.mb + ' MB cada e ' + LIM.total + ' MB ao todo: ' + tiposAceites() + '. ', 'Up to ' + LIM.n + ' files, ' + LIM.mb + ' MB each and ' + LIM.total + ' MB in total: ' + tiposAceites() + '. ')
      + (falta.length ? tx('Neste momento o site não aceita ' + juntaOu(falta) + ': envie esses ficheiros para ' + EMAIL + '. ', 'At the moment the site does not accept ' + juntaOu(falta) + ': please email those files to ' + EMAIL + '. ') : '')
      + tx('Desenhos em DWG: exporte em PDF ou envie para ' + EMAIL + '.', 'DWG drawings: export to PDF or email them to ' + EMAIL + '.');
    document.querySelectorAll('.nota.lim').forEach(n => { n.textContent = txt; });
    document.querySelectorAll('.juntar input').forEach(i => { i.accept = LIM.ext.filter(e => !confere || !grupo[e] || confere[grupo[e]] !== false).map(e => '.' + e).join(','); });
  };
  const anexosMaus = inp => {
    const fs = [...inp.files], m = [];
    if (fs.length > LIM.n) m.push(tx('São mais de ' + LIM.n + ' ficheiros.', 'There are more than ' + LIM.n + ' files.'));
    const grupo = { pdf: 'pdf', jpg: 'jpg', jpeg: 'jpg', png: 'png', webp: 'webp', xlsx: 'office', docx: 'office', zip: 'zip' };
    fs.forEach(f => { const e = f.name.split('.').pop().toLowerCase();
      if (e === 'dwg') m.push(f.name + tx(': desenhos em DWG não seguem pelo site. Exporte em PDF ou envie para ' + EMAIL + '.', ': DWG drawings cannot be sent from the site. Export to PDF or email them to ' + EMAIL + '.'));
      else if (!LIM.ext.includes(e)) m.push(f.name + tx(': este tipo de ficheiro não segue.', ': this file type cannot be sent.'));
      // o servidor diz, ao abrir a página, que tipos consegue conferir; o que não consegue, não aceita
      else if (confere && grupo[e] && confere[grupo[e]] === false) m.push(f.name + tx(': o site não consegue conferir este tipo de ficheiro neste momento. Envie-o para ' + EMAIL + '.', ': the site cannot check this type of file at the moment. Please email it to ' + EMAIL + '.'));
      else if (f.size > LIM.mb * 1048576) m.push(f.name + tx(': tem mais de ' + LIM.mb + ' MB.', ': is larger than ' + LIM.mb + ' MB.')); });
    if (fs.reduce((a, f) => a + f.size, 0) > LIM.total * 1048576) m.push(tx('No conjunto, os ficheiros passam os ' + LIM.total + ' MB.', 'Together, the files exceed ' + LIM.total + ' MB.'));
    return m;
  };
  document.querySelectorAll('.juntar input').forEach(inp => {
    const ul = document.getElementById(inp.dataset.lista);
    const pinta = () => {
      ul.textContent = ''; const fs = [...inp.files];
      if (!fs.length) { const li = document.createElement('li'); li.className = 'vazio'; li.textContent = tx('Nenhum ficheiro junto.', 'No files added.'); ul.append(li); }
      fs.forEach(f => { const li = document.createElement('li'); li.textContent = f.name; ul.append(li); });
      anexosMaus(inp).forEach(t => { const li = document.createElement('li'); li.className = 'mau'; li.textContent = t; ul.append(li); });
    };
    inp.addEventListener('change', pinta); inp.form && inp.form.addEventListener('reset', () => setTimeout(pinta)); pinta();
  });

  // resumo do que a pessoa escreveu (vai no ecrã depois do envio e serve de recurso quando o envio falha)
  const resumoForm = form => {
    const linhas = [];
    form.querySelectorAll('[data-campo]').forEach(c => {
      const nome = c.dataset.campo; let v = '';
      if (c.dataset.data !== undefined) { const m = c.querySelector('[data-mes]').value, a = c.querySelector('[data-anos]').value, mi = m === '' ? -1 : m - 1; v = mi >= 0 && a ? (EN() ? MESES[mi][1] + ' ' + a : MESES[mi][0] + ' de ' + a) : a ? a : mi >= 0 ? MESES[mi][EN() ? 1 : 0] : ''; }
      else if (c.tagName === 'FIELDSET') v = [...c.querySelectorAll('input:checked')].map(i => i.dataset.r).join(', ');
      else if (c.type === 'file') v = [...c.files].map(f => f.name).join(', ');
      else v = c.value.trim();
      linhas.push(nome + ': ' + (v || tx('por indicar', 'not provided')));
    });
    return linhas;
  };
  const mkT = () => ({
    ok: ['Pedido enviado.', 'Request sent.'],
    okMsg: ['O pedido foi entregue ao nosso servidor de correio. Guarde a referência: a resposta segue para o email que indicou. Se não tiver resposta, escreva para ' + EMAIL + ' e indique a referência.', 'Your request was delivered to our mail server. Keep the reference: our reply will go to the email address you gave. If you do not hear from us, write to ' + EMAIL + ' and quote the reference.'],
    guardado: ['Pedido recebido.', 'Request received.'],
    guardadoMsg: ['Temos o seu pedido, mas o email para a nossa equipa ainda não seguiu. O pedido ficou guardado e o site volta a tentar sozinho. Guarde a referência; se for urgente, escreva para ' + EMAIL + ' e indique-a.', 'We have your request, but the email to our team has not gone out yet. Your request has been stored and the site will try again automatically. Keep the reference; if it is urgent, write to ' + EMAIL + ' and quote it.'],
    // o servidor de correio pode ter aceitado a mensagem e a confirmação ter-se perdido: não se diz que seguiu nem que não seguiu
    porConfirmarMsg: ['Recebemos o seu pedido, mas não foi possível confirmar se o servidor de correio o aceitou. O pedido ficou guardado e o site volta a tentar sozinho. Guarde a referência; se for urgente, escreva para ' + EMAIL + ' e indique-a.', 'We received your request, but could not confirm whether the mail server accepted it. Your request has been stored and the site will try again automatically. Keep the reference; if it is urgent, write to ' + EMAIL + ' and quote it.'],
    semCerteza: ['Não foi possível confirmar o envio.', 'We could not confirm that the request was sent.'],
    semCertezaMsg: ['O servidor de correio pode ter recebido o seu pedido, mas não o confirmou. Para ter a certeza, escreva para ' + EMAIL + ' e indique a referência. O que escreveu continua no formulário e está no resumo abaixo, pronto a copiar.', 'The mail server may have received your request, but did not confirm it. To be sure, please write to ' + EMAIL + ' and quote the reference. What you entered is still in the form and in the summary below, ready to copy.'],
    // a ligação caiu, ou o servidor respondeu com um erro que não é nosso, depois de o pedido sair daqui: não se sabe se chegou
    semRespostaMsg: ['O site não confirmou o pedido: pode ter chegado ou não. Para ter a certeza, escreva para ' + EMAIL + '. O que escreveu continua no formulário e está no resumo abaixo, pronto a copiar.', 'The site did not confirm the request: it may or may not have arrived. To be sure, please write to ' + EMAIL + '. What you entered is still in the form and in the summary below, ready to copy.'],
    // o mesmo pedido outra vez (o primeiro chegou, mas a resposta perdeu-se)
    repetido: ['O pedido já tinha chegado ao site.', 'The site already had your request.'],
    repetidoMsg: ['O site recebeu o primeiro envio; este, repetido, não seguiu. Se mudou alguma coisa ou não tiver resposta, escreva para ' + EMAIL + '. O que escreveu continua no formulário e está no resumo abaixo, pronto a copiar.', 'The site received your first submission; this repeat was not sent. If you changed anything or do not hear from us, please write to ' + EMAIL + '. What you entered is still in the form and in the summary below, ready to copy.'],
    aplicacao: ['A aplicação é feita pela Nextfloor e só de pavimentos. Inclua os pavimentos no pedido ou escolha «Só fornecimento».', 'Installation is carried out by Nextfloor and covers flooring only. Include flooring in your request or choose “Supply only”.'],
    configuracao: ['A configuração do estúdio não seguiu completa. Reveja as escolhas do passo 3 e envie outra vez.', 'The studio configuration was not sent in full. Review your choices in step 3 and send again.'],
    medidas: ['Corrija as medidas assinaladas ou assinale «Não sei as medidas».', 'Correct the flagged measurements or tick “I do not know the measurements”.'],
    religar: ['A ligar…', 'Connecting…'],
    ref: ['Referência', 'Reference'],
    sem: ['Resumo para enviar por email', 'Summary to send by email'],
    semMsg: ['O envio pelo site não está ligado nesta página. Copie o resumo e envie-o para ' + EMAIL + ', com os anexos.', 'Sending from the site is not switched on for this page. Copy the summary and email it to ' + EMAIL + ', with your attachments.'],
    semEstado: ['O envio pelo site não está ligado nesta página: o botão prepara o resumo para enviar por email.', 'Sending from the site is not switched on for this page: the button prepares a summary to send by email.'],
    falha: ['O pedido não foi enviado.', 'The request was not sent.'],
    falhaMsg: ['Escreva para ' + EMAIL + '. O que escreveu continua no formulário e está no resumo abaixo, pronto a copiar.', 'Please write to ' + EMAIL + '. What you entered is still in the form and in the summary below, ready to copy.'],
    limite: ['O site recebeu muitos pedidos em pouco tempo e este não seguiu. Escreva para ' + EMAIL + ' ou tente mais tarde. O que escreveu continua no formulário.', 'The site has received many requests in a short time and this one was not sent. Please write to ' + EMAIL + ' or try again later. What you entered is still in the form.'],
    depressa: ['Aguarde uns segundos e carregue outra vez em enviar.', 'Wait a few seconds and press send again.'],
    campos: ['Confirme os campos assinalados e envie outra vez.', 'Check the highlighted fields and send again.'],
    anexo_grande: ['Os ficheiros são grandes demais para seguir pelo site (até ' + LIM.mb + ' MB cada, ' + LIM.total + ' MB no conjunto). Retire ou reduza ficheiros, ou envie-os para ' + EMAIL + '.', 'The files are too large to send from the site (up to ' + LIM.mb + ' MB each, ' + LIM.total + ' MB in total). Remove or reduce files, or email them to ' + EMAIL + '.'],
    anexo_tipo: ['Um dos ficheiros não pôde ser conferido pelo site: não é de um tipo aceite (' + tiposAceites() + '), está protegido por palavra-passe, tem macros ou não está completo. Retire-o e envie-o para ' + EMAIL + '. Desenhos em DWG: exporte em PDF ou envie por email.', 'One of the files could not be checked by the site: it is not an accepted type (' + tiposAceites() + '), is password-protected, has macros or is incomplete. Remove it and email it to ' + EMAIL + '. DWG drawings: export to PDF or send by email.'],
    anexo_zip: ['O ZIP não pôde ser conferido pelo site, por isso não o aceita. Junte os ficheiros um a um ou envie o ZIP para ' + EMAIL + '. Um ZIP só passa sem palavra-passe, com ficheiros dos tipos aceites e nomes simples, todos diferentes; os que são feitos num Mac trazem muitas vezes ficheiros escondidos, que o site recusa.', 'The site could not check the ZIP, so it does not accept it. Attach the files one by one or email the ZIP to ' + EMAIL + '. A ZIP only goes through without a password, with accepted file types and plain names, all different; those made on a Mac often carry hidden files, which the site refuses.'],
    anexo_servidor: ['O site não consegue conferir este tipo de ficheiro neste momento, por isso não o aceita. Retire-o e envie-o para ' + EMAIL + '; o resto do pedido pode seguir pelo site.', 'The site cannot check this type of file at the moment, so it does not accept it. Remove it and email it to ' + EMAIL + '; the rest of your request can be sent from the site.'],
    anexo_pontos: ['Uma das imagens JPG ou WebP tem pontos demais para o site a conseguir abrir e conferir, por isso não a aceita. Reduza a imagem ou envie-a para ' + EMAIL + '; o resto do pedido pode seguir pelo site.', 'One of the JPG or WebP images has too many pixels for the site to open and check, so it is not accepted. Reduce the image or email it to ' + EMAIL + '; the rest of your request can be sent from the site.'],
    anexo_muitos: ['São ficheiros a mais (até ' + LIM.n + '). Junte-os num ZIP ou envie-os para ' + EMAIL + '.', 'Too many files (up to ' + LIM.n + '). Put them in a ZIP or email them to ' + EMAIL + '.'],
    anexos: ['Corrija os ficheiros assinalados antes de enviar.', 'Fix the flagged files before sending.'],
    copiado: ['Resumo copiado.', 'Summary copied.'], copiar: ['Selecione o texto e copie.', 'Select the text and copy it.'],
  });
  let T = mkT();
  const tt = k => T[k][EN() ? 1 : 0];
  const mostrar = (saida, estado, { titulo, msg, ref, texto, assunto }) => {
    saida.hidden = false; saida.dataset.estado = estado;
    saida.querySelector('h3').textContent = titulo; saida.querySelector('.aviso').textContent = msg;
    const r = saida.querySelector('.ref'); r.hidden = !ref; r.textContent = ''; if (ref) { const b = document.createElement('b'); b.textContent = ref; r.append(tt('ref') + ' ', b); }
    saida.querySelector('pre').textContent = texto;
    const acoes = saida.querySelector('.bts'); acoes.hidden = estado === 'ok';
    saida.querySelector('.tentar').hidden = estado !== 'falha';
    saida.querySelector('.abrir-mail').href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(assunto) + '&body=' + encodeURIComponent(texto);
    const est = saida.querySelector('.copiado'); est.textContent = '';
    saida.querySelector('.copiar').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(texto); ok = true; } catch (e) { const g = document.createRange(); g.selectNodeContents(saida.querySelector('pre')); const s = getSelection(); s.removeAllRanges(); s.addRange(g); try { ok = document.execCommand('copy'); } catch (e2) {} }
      est.textContent = ok ? tt('copiado') : tt('copiar'); };
    saida.scrollIntoView({ behavior: 'smooth', block: 'start' }); saida.focus({ preventScroll: true });
  };

  // o envio: a página pede uma ficha ao servidor quando abre. Se não vier (prévia sem PHP, servidor em baixo), o envio
  // fica desligado e a página diz isso antes de a pessoa carregar no botão; nunca finge que enviou.
  const forms = [...document.querySelectorAll('form[data-form]')];
  let servidor = null;   // null: ainda a perguntar; false: sem envio; { ficha }
  const pintaEstado = () => forms.forEach(f => { const b = f.querySelector('button[type=submit]'), e = f.querySelector('.f-estado'); b.textContent = servidor === false ? b.dataset.sem : b.dataset.com; e.textContent = servidor === false ? tt('semEstado') : ''; f.dataset.envio = servidor === false ? 'sem' : servidor ? 'com' : 'a-ver'; f.querySelector('.religar').hidden = servidor !== false; });
  const pedirFicha = async () => {
    try {
      const r = await fetch(forms[0].action + '?ficha=1', { headers: { Accept: 'application/json' }, cache: 'no-store' });
      const j = r.ok && /json/.test(r.headers.get('content-type') || '') ? await r.json() : null;
      servidor = j && j.ok && j.ficha ? { ficha: j.ficha } : false;
      const antes = JSON.stringify(confere);
      if (servidor && j.confere && typeof j.confere === 'object') confere = j.confere;
      if (servidor && typeof j.email === 'string' && /^[^@\s<>"']+@[^@\s<>"']+$/.test(j.email) && j.email !== EMAIL) { EMAIL = j.email; T = mkT(); }
      if (servidor && JSON.stringify(confere) !== antes) { T = mkT(); if (tiposEmFalta().length || antes !== 'null') pintaTipos(); }
    } catch (e) { servidor = false; }
    pintaEstado(); return servidor;
  };
  let pronta = forms.length ? pedirFicha() : null;
  if (forms.length) setInterval(() => { if (servidor) pronta = pedirFicha(); }, 3 * 3600 * 1000);
  window.ACTC.servidor = () => servidor;
  // sem ligação ao servidor: o botão «Tentar ligar de novo» pergunta outra vez, sem mexer no que a pessoa escreveu
  forms.forEach(f => f.querySelector('.religar').addEventListener('click', async e => { const b = e.currentTarget, t0 = b.textContent; b.disabled = true; b.textContent = tt('religar'); pronta = pedirFicha(); await pronta; b.disabled = false; b.textContent = t0; }));

  forms.forEach(form => {
    const saida = document.getElementById(form.dataset.saida), bt = form.querySelector('button[type=submit]');
    const cab = form.dataset.titulo;
    saida.querySelector('.tentar').addEventListener('click', () => { if (form.requestSubmit) form.requestSubmit(); else bt.click(); });
    const config = () => {
      if (form.dataset.form === 'estudio') return window.ACTC.configEstudio ? window.ACTC.configEstudio() : '';
      const inc = document.getElementById('inc-estudio'); const cfg = guarda.get('actc-estudio-resumo-' + (EN() ? 'en' : 'pt'));
      return form.dataset.form === 'orcamento' && inc && inc.checked && cfg ? cfg : '';
    };
    const texto = () => { const c = config(); return [cab, ''].concat(resumoForm(form), c ? ['', c] : []).join('\n'); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      form.querySelectorAll('[aria-invalid]').forEach(x => { if (!x.closest('.med')) x.removeAttribute('aria-invalid'); });
      if (!form.reportValidity()) return;
      const fich = form.querySelector('.juntar input');
      if (fich && anexosMaus(fich).length) { form.querySelector('.f-estado').textContent = tt('anexos'); fich.closest('.t').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      const estado0 = form.querySelector('.f-estado');
      // medidas do estúdio fora dos limites: não segue enquanto não forem corrigidas ou a pessoa disser que não as sabe
      if (form.dataset.form === 'estudio' && window.ACTC.medidasMas && window.ACTC.medidasMas()) { estado0.textContent = tt('medidas'); return; }
      // a aplicação é da Nextfloor e só de pavimentos
      const amb = form.querySelector('input[name="ambito"]:checked');
      if (amb && amb.value === 'aplicacao') {
        const temPav = form.dataset.form === 'estudio' ? (window.ACTC.pavimentoEscolhido ? window.ACTC.pavimentoEscolhido() : true) : !!form.querySelector('input[name="materiais[]"][value="pavimentos"]:checked');
        if (!temPav) { estado0.textContent = tt('aplicacao'); amb.closest('fieldset').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      }
      const txt = texto(), base = { texto: txt, assunto: cab };
      await pronta;
      if (!servidor) { pronta = pedirFicha(); await pronta; }   // a ligação pode ter voltado: pergunta-se uma vez mais antes de desistir
      if (!servidor) return mostrar(saida, 'sem', { ...base, titulo: tt('sem'), msg: tt('semMsg') });
      form.elements.ficha.value = servidor.ficha; if (form.elements.configuracao) form.elements.configuracao.value = config();
      // medidas em campos próprios (o servidor valida os intervalos e calcula a área): do estúdio, ou da configuração guardada no aparelho
      if (form.elements.med_c) {
        let md = { c: '', l: '', h: '', ns: '' };
        if (form.dataset.form === 'estudio' && window.ACTC.medidasEstudio) md = window.ACTC.medidasEstudio();
        else if (form.elements.configuracao.value) { try { const g = JSON.parse(guarda.get('actc-estudio') || 'null'), m = (g && g.med) || {}; md = { c: m.ns || m.c == null ? '' : String(m.c), l: m.ns || m.l == null ? '' : String(m.l), h: m.ns || m.h == null ? '' : String(m.h), ns: m.ns ? '1' : '' }; } catch (e3) {} }
        form.elements.med_c.value = md.c; form.elements.med_l.value = md.l; form.elements.med_h.value = md.h; form.elements.med_ns.value = md.ns;
      }
      bt.disabled = true; bt.textContent = bt.dataset.envia; form.querySelector('.f-estado').textContent = '';
      let j = null, estado = 0;
      const enviar = async () => { try { const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }); estado = r.status; j = /json/.test(r.headers.get('content-type') || '') ? await r.json() : null; } catch (e2) { j = null; estado = 0; } };
      await enviar();
      // ficha gasta ou fora de prazo: o servidor manda outra; espera o tempo mínimo e tenta uma vez mais, sem a pessoa ter de fazer nada
      if (j && !j.ok && (j.erro === 'ficha' || j.erro === 'depressa')) { if (j.ficha) servidor.ficha = j.ficha; form.elements.ficha.value = servidor.ficha; await esp(4500); await enviar(); }
      bt.disabled = false; bt.textContent = bt.dataset.com;
      if (j && j.ok && j.ref) {
        // «guardado»: o servidor ficou com o pedido. Só se diz que o email ainda não seguiu quando o servidor o garante; senão, diz-se que não se
        // sabe. Nunca se diz «enviado».
        const g = j.guardado === true, certo = j.por_confirmar === false;
        mostrar(saida, g ? 'guardado' : 'ok', { ...base, titulo: tt(g ? 'guardado' : 'ok'), msg: tt(g ? (certo ? 'guardadoMsg' : 'porConfirmarMsg') : 'okMsg'), ref: j.ref });
        form.reset(); pronta = pedirFicha(); document.dispatchEvent(new CustomEvent('actc-enviado', { detail: { form } }));
        return;
      }
      if (j && j.erro === 'aplicacao') { form.querySelector('.f-estado').textContent = tt('aplicacao'); return; }
      if (j && j.erro === 'campos' && (j.campos || []).length === 1 && j.campos[0] === 'medidas') { form.querySelector('.f-estado').textContent = tt('medidas'); return; }
      if (j && j.erro === 'campos' && (j.campos || []).length === 1 && j.campos[0] === 'configuracao') { form.querySelector('.f-estado').textContent = tt('configuracao'); return; }
      if (j && j.erro === 'campos') { (j.campos || []).forEach(n => { const c = form.elements[n]; if (c && c.setAttribute) c.setAttribute('aria-invalid', 'true'); }); form.querySelector('.f-estado').textContent = tt('campos'); const p = form.querySelector('[aria-invalid="true"]'); if (p) p.focus(); return; }
      // sem uma resposta nossa: só é certo que não seguiu quando foi recusado à entrada (4xx). No resto não se sabe; fica a mesma ficha, para uma
      // segunda tentativa não dar dois pedidos: se o primeiro chegou, o servidor reconhece-o
      if (!j && !(estado >= 400 && estado < 500)) return mostrar(saida, 'falha', { ...base, titulo: tt('semCerteza'), msg: tt('semRespostaMsg') });
      if (j && j.erro === 'repetido') { mostrar(saida, 'guardado', { ...base, titulo: tt('repetido'), msg: tt('repetidoMsg') }); pronta = pedirFicha(); return; }
      if (j && T[j.erro] && j.erro !== 'ficha') { if (/^anexo/.test(j.erro)) { form.querySelector('.f-estado').textContent = tt(j.erro); return; } return mostrar(saida, 'falha', { ...base, titulo: tt('falha'), msg: tt(j.erro) }); }
      if (j && j.por_confirmar === true) mostrar(saida, 'falha', { ...base, titulo: tt('semCerteza'), msg: tt('semCertezaMsg'), ref: j.ref });
      else mostrar(saida, 'falha', { ...base, titulo: tt('falha'), msg: tt('falhaMsg') });
      pronta = pedirFicha();
    });
  });

  // pedido de orçamento: mostra a configuração feita no estúdio e aceita escolhas vindas do endereço (?m=pavimentos&a=aplicacao)
  const blocoCfg = document.getElementById('bloco-estudio');
  if (blocoCfg) {
    const ver = () => { const cfg = guarda.get('actc-estudio-resumo-' + (EN() ? 'en' : 'pt')); blocoCfg.hidden = !cfg; if (cfg) blocoCfg.querySelector('pre').textContent = cfg; };
    ver(); document.addEventListener('actc-enviado', () => setTimeout(ver));
    document.getElementById('cfg-esquecer').addEventListener('click', () => { ['actc-estudio', 'actc-estudio-resumo-pt', 'actc-estudio-resumo-en'].forEach(k => guarda.del(k)); ver(); });
    const q = new URLSearchParams(location.search);
    (q.get('m') || '').split(',').forEach(m => { const i = document.querySelector('input[name="materiais[]"][value="' + m.replace(/[^a-z-]/g, '') + '"]'); if (i) i.checked = true; });
    const a = document.querySelector('input[name="ambito"][value="' + (q.get('a') || '').replace(/[^a-z]/g, '') + '"]'); if (a) a.checked = true;
  }
})();
