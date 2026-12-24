// Grupo ACTC · página 404: mostra só a língua do visitante. Um endereço em /en/ é inglês; nos outros conta a língua do navegador
// (português ou inglês, a que vier primeiro). Noutra língua, ou sem JavaScript, ficam as duas, como estão na página.
(() => {
  const raiz = document.documentElement;
  const pedidas = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).map(l => String(l).slice(0, 2).toLowerCase());
  const l = /^\/en(\/|$)/.test(location.pathname) ? 'en' : pedidas.find(x => x === 'pt' || x === 'en');
  if (!l) return;
  raiz.classList.add('so-' + l);   // antes de a página se desenhar: não se chega a ver a outra língua
  document.addEventListener('DOMContentLoaded', () => {
    const fica = document.querySelector('.b404[data-l="' + l + '"]'), sai = document.querySelector('.b404:not([data-l="' + l + '"])');
    sai.remove();
    fica.querySelector('.outra').hidden = false;
    if (l === 'pt') return;
    raiz.lang = 'en';
    document.title = fica.dataset.titulo;
    const h = document.createElement('h1'); h.textContent = fica.querySelector('h2').textContent; fica.querySelector('h2').replaceWith(h);
    document.querySelector('.top .marca').href = '/en/';
    const bt = document.querySelector('.top .pedir'); bt.href = '/en/orcamento.html'; bt.textContent = fica.querySelector('a[href="/en/orcamento.html"]').textContent;
  });
})();
