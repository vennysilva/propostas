// Grupo ACTC · website · comportamento comum (língua, menu, imagens por fases, processo, ajuda, formulários)
(() => {
  const html = document.documentElement;
  const guarda = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const EN = () => html.lang === 'en';
  window.ACTC = { EN, guarda, tx: (pt, en) => (EN() ? en : pt) };

  // língua: o botão muda a língua na mesma página e fica guardada para as páginas seguintes
  function lingua(l) {
    html.lang = l === 'en' ? 'en' : 'pt-PT';
    guarda.set('actc-lingua', html.lang);
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === html.lang)));
    document.title = EN() ? html.dataset.tEn : html.dataset.tPt;
    document.querySelectorAll('[data-aria-pt]').forEach(e => e.setAttribute('aria-label', EN() ? e.dataset.ariaEn : e.dataset.ariaPt));
    document.dispatchEvent(new CustomEvent('actc-lingua'));
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => lingua(b.dataset.lang)));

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
    const im = cenas.map((c, ci) => c.map((src, f) => {
      const d = document.createElement('div'); d.className = 'of'; d.dataset.f = f;
      const i = new Image(); i.alt = ''; i.decoding = 'async'; i.width = 1280; i.height = 720;
      const primeira = ci === 0 && f === (desfaz ? c.length - 1 : 0);
      if (primeira) { i.src = src; i.fetchPriority = 'high'; } else i.dataset.src = src;
      if (ci === 0 && (desfaz || f === 0)) d.classList.add('cena');
      if (ci === 0 && desfaz && f > 0) { d.style.transition = 'none'; d.classList.add('feita'); }
      d.append(i); el.append(d); return d;
    }));
    el.append(nivel);
    const pronto = d => { const i = d.firstChild; if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } return i.decode().then(() => true, () => i.complete && i.naturalWidth > 0); };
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
    ciclo(0, vez);
  }
  document.querySelectorAll('.obra[data-cenas]').forEach(Obra);

  // processo: os passos avançam sozinhos, em ciclo
  document.querySelectorAll('.proc').forEach(ol => {
    const li = [...ol.children]; let i = 0; const dur = 2600;
    ol.style.setProperty('--dur', dur + 'ms');
    const passo = () => { li.forEach((l, j) => { l.classList.toggle('on', j === i); l.classList.toggle('feito', j < i); }); i = (i + 1) % li.length; };
    passo(); setInterval(passo, dur);
  });

  // WhatsApp e assistente
  const pa = document.getElementById('ajuda-p'), barra = document.querySelector('.ajuda');
  if (pa) {
    const bs = [...document.querySelectorAll('.ajuda button[data-ajuda]')];
    const fechar = () => { pa.hidden = true; bs.forEach(b => b.setAttribute('aria-expanded', 'false')); };
    bs.forEach(b => b.addEventListener('click', () => {
      const aberto = b.getAttribute('aria-expanded') === 'true'; fechar(); if (aberto) return;
      pa.querySelectorAll('[data-painel]').forEach(p => p.hidden = p.dataset.painel !== b.dataset.ajuda);
      pa.hidden = false; b.setAttribute('aria-expanded', 'true');
    }));
    pa.querySelector('.fechar').addEventListener('click', () => { const b = bs.find(x => x.getAttribute('aria-expanded') === 'true'); fechar(); if (b) b.focus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pa.hidden) fechar(); });
    // no computador, a barra recolhe sobre o rodapé, a assinatura e os formulários, para não tapar a rubrica nem nenhum controlo
    if (barra && 'IntersectionObserver' in window) {
      const vistos = new Set();
      const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)); const r = vistos.size > 0 && pa.hidden; barra.classList.toggle('recolhe', r); });
      document.querySelectorAll('.pe,.assina,.painel,#enviar,form,.saida').forEach(e => io.observe(e));
    }
  }

  // formulários: anos da data pretendida, ficheiros juntos
  const MESES = [['janeiro', 'January'], ['fevereiro', 'February'], ['março', 'March'], ['abril', 'April'], ['maio', 'May'], ['junho', 'June'], ['julho', 'July'], ['agosto', 'August'], ['setembro', 'September'], ['outubro', 'October'], ['novembro', 'November'], ['dezembro', 'December']];
  const meses = () => document.querySelectorAll('select[data-mes]').forEach(s => { const v = s.value; s.length = 1; MESES.forEach((m, i) => { const o = document.createElement('option'); o.value = i; o.textContent = EN() ? m[1] : m[0][0].toUpperCase() + m[0].slice(1); s.append(o); }); s.value = v; });
  meses(); document.addEventListener('actc-lingua', meses);
  document.querySelectorAll('select[data-anos]').forEach(s => { const a = new Date().getFullYear(); for (let i = 0; i < 5; i++) { const o = document.createElement('option'); o.value = o.textContent = a + i; s.append(o); } });
  document.querySelectorAll('.juntar input').forEach(inp => {
    const ul = document.getElementById(inp.dataset.lista);
    const pinta = () => { ul.textContent = ''; const fs = [...inp.files]; if (!fs.length) { const li = document.createElement('li'); li.className = 'vazio'; li.textContent = EN() ? 'No files added.' : 'Nenhum ficheiro junto.'; ul.append(li); } fs.forEach(f => { const li = document.createElement('li'); li.textContent = f.name; ul.append(li); }); };
    inp.addEventListener('change', pinta); document.addEventListener('actc-lingua', pinta); pinta();
  });

  // formulários sem servidor: mostram o resumo e dizem para o enviar por email (não fingem envio)
  const EMAIL = 'geral@grupoactc.com';
  window.ACTC.resumoForm = form => {
    const linhas = [];
    form.querySelectorAll('[data-campo]').forEach(c => {
      const nome = EN() ? c.dataset.campoEn : c.dataset.campo; let v = '';
      if (c.dataset.data !== undefined) { const m = c.querySelector('[data-mes]').value, a = c.querySelector('[data-anos]').value; v = m !== '' && a ? (EN() ? MESES[m][1] + ' ' + a : MESES[m][0] + ' de ' + a) : a ? a : m !== '' ? MESES[m][EN() ? 1 : 0] : ''; }
      else if (c.tagName === 'FIELDSET') v = [...c.querySelectorAll('input:checked')].map(i => EN() ? i.dataset.en : i.dataset.pt).join(', ');
      else if (c.type === 'file') v = [...c.files].map(f => f.name).join(', ');
      else v = c.value.trim();
      linhas.push(nome + ': ' + (v || (EN() ? 'not provided' : 'por indicar')));
    });
    return linhas;
  };
  window.ACTC.mostrar = (saida, assunto, texto) => {
    saida.hidden = false;
    saida.querySelector('pre').textContent = texto;
    const m = saida.querySelector('.abrir-mail');
    m.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(assunto) + '&body=' + encodeURIComponent(texto);
    const cp = saida.querySelector('.copiar'), est = saida.querySelector('.copiado');
    cp.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(texto); ok = true; } catch (e) { const r = document.createRange(); r.selectNodeContents(saida.querySelector('pre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch (e2) {} }
      est.textContent = ok ? (EN() ? 'Summary copied.' : 'Resumo copiado.') : (EN() ? 'Select the text and copy it.' : 'Selecione o texto e copie.'); };
    saida.scrollIntoView({ behavior: 'smooth', block: 'start' }); saida.focus({ preventScroll: true });
  };
  document.querySelectorAll('form[data-form]').forEach(form => {
    const saida = document.getElementById(form.dataset.saida);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const cab = EN() ? form.dataset.tituloEn : form.dataset.titulo;
      let linhas = [cab, ''].concat(window.ACTC.resumoForm(form));
      if (form.dataset.form === 'orcamento') {
        const inc = document.getElementById('inc-estudio');
        const cfg = guarda.get('actc-estudio-resumo-' + (EN() ? 'en' : 'pt'));
        if (inc && inc.checked && cfg) linhas = linhas.concat(['', cfg]);
      }
      window.ACTC.mostrar(saida, cab, linhas.join('\n'));
    });
  });
  const blocoCfg = document.getElementById('bloco-estudio');
  if (blocoCfg) {
    const ver = () => { const cfg = guarda.get('actc-estudio-resumo-' + (EN() ? 'en' : 'pt')); blocoCfg.hidden = !cfg; if (cfg) blocoCfg.querySelector('pre').textContent = cfg; };
    ver(); document.addEventListener('actc-lingua', ver);
  }
  lingua(html.lang);
})();
