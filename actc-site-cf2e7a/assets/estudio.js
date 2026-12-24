// Grupo ACTC · website · estúdio 3D (three.js r160)
// As opções de cada superfície são de exemplo. O three.js e as texturas vêm da pasta do próprio site.
const A = window.ACTC, EN = A.EN;
const TRES = new URL('./lib/three-r160.module.min.js', import.meta.url).href;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// medidas de exemplo (m) e a seleção a que corresponde a vista realista de cada espaço (null: não há imagem correspondente)
const SALAS = {
  escritorio: { c: 6, l: 4.5, h: 2.8, cena: 0, nome: ['Escritório', 'Office'], ref: { teto: 'gesso', pavimento: 'alcatifa', divisorias: 'vidro', paredes: 'branco', carpintaria: 'carvalho', caixilharia: 'preto' },
    ini: { teto: 'gesso', pavimento: 'alcatifa', divisorias: 'vidro', paredes: 'branco', carpintaria: 'carvalho', caixilharia: 'preto' } },
  reuniao: { c: 5, l: 4, h: 2.8, cena: 1, nome: ['Sala de reuniões', 'Meeting room'], ref: null,
    ini: { teto: 'gesso', pavimento: 'alcatifa', divisorias: 'vidro', paredes: 'branco', carpintaria: 'nogueira', caixilharia: 'preto' } },
  rececao: { c: 8, l: 5.5, h: 3, cena: 2, nome: ['Receção', 'Reception'], ref: null,
    ini: { teto: 'gesso', pavimento: 'vinilico', divisorias: 'vidro', paredes: 'carvao', carpintaria: 'nogueira', caixilharia: 'preto' } },
};
const SUPS = $$('.sup').map(f => f.dataset.sup);
const MODOS = ['manter', 'excluir', 'conselho'];
const novo = () => ({ v: 5, sala: 'escritorio', fase: 2, sel: { ...SALAS.escritorio.ini }, med: { c: null, l: null, h: null, ns: false }, mexeu: false, guardar: false });
const st = novo();
const LIM = { c: [2, 30], l: [2, 30], h: [2, 6] };
const CHAVES = ['actc-estudio', 'actc-estudio-resumo-pt', 'actc-estudio-resumo-en'];
// A configuração só fica no aparelho quando a pessoa assinala «Guardar…». Ao mudar de língua viaja no próprio endereço (#c=…), sem guardar nada.
// O que vem de fora (endereço ou aparelho) é conferido campo a campo: só entram valores que existem na página.
function repor(g, guardada) {
  if (!g || typeof g !== 'object' || !SALAS[g.sala]) return false;
  st.sala = g.sala; st.fase = [0, 1, 2].includes(g.fase) ? g.fase : 2; st.mexeu = !!g.mexeu; st.guardar = !!guardada;
  st.sel = { ...SALAS[st.sala].ini };
  SUPS.forEach(sid => { const v = g.sel && g.sel[sid]; if (typeof v === 'string' && /^[a-z]{2,12}$/.test(v) && $(`input[name="s-${sid}"][value="${v}"]`)) st.sel[sid] = v; });
  const m = g.med || {}; ['c', 'l', 'h'].forEach(k => { st.med[k] = typeof m[k] === 'number' && m[k] >= LIM[k][0] && m[k] <= LIM[k][1] ? m[k] : null; }); st.med.ns = !!m.ns;
  return true;
}
try {
  const h = /^#c=(.+)$/.exec(location.hash);
  if (h) { const veio = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(h[1]))))); const guardada = !!A.guarda.get('actc-estudio'); repor(veio, guardada); history.replaceState(null, '', location.pathname + location.search); }
  else { const g = JSON.parse(A.guarda.get('actc-estudio') || 'null'); if (g && g.v === 5) repor(g, true); else if (g) CHAVES.forEach(k => A.guarda.del(k)); }
} catch (e) {}

// medida escrita por inteiro: só algarismos, com uma vírgula ou um ponto («6», «6,5», «6.25»). «6abc», «6,5,7» e «2m» não são números.
const num = v => (/^[0-9]{1,2}([.,][0-9]{1,2})?$/.test(String(v)) ? parseFloat(String(v).replace(',', '.')) : null);
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const dim = k => { const s = SALAS[st.sala], v = st.med.ns ? null : st.med[k]; return k === 'h' ? (v ? lim(v, 2.3, 4.5) : s.h) : (v ? lim(v, 2.5, 14) : s[k]); };
const fmt = (n, en) => { const s = String(Math.round(n * 100) / 100); return en ? s : s.replace('.', ','); };

// ---------- resumo ----------
function rotulo(sid, en) { const i = $(`#sup-${sid} input[value="${st.sel[sid]}"]`); return i ? (en ? i.dataset.en : i.dataset.pt) : ''; }
function linhas(en) {
  const s = SALAS[st.sala], m = st.med, o = [];
  o.push([en ? 'Space' : 'Espaço', s.nome[en ? 1 : 0]]);
  let med;
  if (m.ns) med = en ? 'Not known' : 'Não sei';
  else if (m.c || m.l || m.h) med = [m.c ? (en ? 'length ' : 'comprimento ') + fmt(m.c, en) + ' m' : null, m.l ? (en ? 'width ' : 'largura ') + fmt(m.l, en) + ' m' : null, m.h ? (en ? 'ceiling height ' : 'pé-direito ') + fmt(m.h, en) + ' m' : null].filter(Boolean).join('; ');
  else med = en ? 'not provided' : 'por indicar';
  o.push([en ? 'Measurements' : 'Medidas', med]);
  if (!m.ns && m.c && m.l) o.push([en ? 'Floor area, from your measurements' : 'Área de pavimento, pelas medidas indicadas', fmt(m.c * m.l, en) + ' m²']);
  $$('.sup').forEach(f => o.push([en ? f.dataset.en : f.dataset.pt, rotulo(f.dataset.sup, en)]));
  return o;
}
function texto(en) {
  return [en ? 'Studio configuration (example options)' : 'Configuração do estúdio (opções de exemplo)'].concat(linhas(en).map(l => l[0] + ': ' + l[1])).join('\n');
}
// a imagem realista mostra o espaço de exemplo: só corresponde quando a seleção é a da imagem e as medidas escritas, se as houver,
// ficam a menos de 15 % das do exemplo
function medidasDoExemplo() { const s = SALAS[st.sala]; return st.med.ns || ['c', 'l', 'h'].every(k => st.med[k] == null || Math.abs(st.med[k] - s[k]) <= s[k] * .15); }
function corresponde() { const r = SALAS[st.sala].ref; return !!r && Object.keys(r).every(k => st.sel[k] === r[k]) && medidasDoExemplo(); }
function pintar() {
  const dl = $('#resumo'); dl.textContent = '';
  linhas(EN()).forEach(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; dl.append(dt, dd); });
  $('#naocorr').hidden = corresponde();
  if (st.guardar) { A.guarda.set('actc-estudio', JSON.stringify(st)); A.guarda.set('actc-estudio-resumo-pt', texto(false)); A.guarda.set('actc-estudio-resumo-en', texto(true)); }
}

// ---------- controlos da página ----------
const real = $('#real'), palco = $('.palco');
// vista realista: em miniatura (computador, ao lado do 3D) mostra a fase escolhida; em grande corre em ciclo
let realModo = 'ciclo';
function realSync(forca) {
  if (!real.obraFixa) return; const c = SALAS[st.sala].cena;
  if (innerWidth >= 1100 && palco.dataset.alt === '3d') { real.obraFixa(c, st.fase); realModo = 'fixa'; }
  else if (realModo !== 'ciclo' || forca) { real.obraIr(c); realModo = 'ciclo'; }
}
function porNaPagina() {
  $$('input[name="sala"]').forEach(i => i.checked = i.value === st.sala);
  $$('input[name="fase"]').forEach(i => i.checked = +i.value === st.fase);
  SUPS.forEach(sid => $$(`input[name="s-${sid}"]`).forEach(i => i.checked = i.value === st.sel[sid]));
  [['m-c', 'c'], ['m-l', 'l'], ['m-h', 'h']].forEach(([id, k]) => { $('#' + id).value = st.med[k] == null ? '' : fmt(st.med[k], EN()); }); $('#m-ns').checked = !!st.med.ns;
  ['m-c', 'm-l', 'm-h'].forEach(i => $('#' + i).disabled = !!st.med.ns);
  $('#cfg-guardar').checked = !!st.guardar;
}
let construir = () => {}, vista = () => {}, zoom = () => {};
function mudou(reconstroi = true) { pintar(); if (reconstroi) construir(); }
$$('input[name="sala"]').forEach(i => i.addEventListener('change', () => {
  st.sala = i.value; if (!st.mexeu) st.sel = { ...SALAS[st.sala].ini };
  porNaPagina(); realSync(true); mudou(); vista('geral', true);
}));
$$('input[name="fase"]').forEach(i => i.addEventListener('change', () => { st.fase = +i.value; mudou(); realSync(); }));
SUPS.forEach(sid => $$(`input[name="s-${sid}"]`).forEach(i => i.addEventListener('change', () => { st.sel[sid] = i.value; st.mexeu = true; mudou(); })));
// medidas: aceita vírgula ou ponto; fora dos limites avisa e não usa o valor
const CAMPOS = [['m-c', 'c'], ['m-l', 'l'], ['m-h', 'h']];
let medMas = false;
// o modelo desenha entre 2,5 e 14 m de lado e entre 2,3 e 4,5 m de pé-direito: fora disso avisa-se que o desenho não está à escala
const foraDoDesenho = () => !st.med.ns && ((st.med.c && (st.med.c < 2.5 || st.med.c > 14)) || (st.med.l && (st.med.l < 2.5 || st.med.l > 14)) || (st.med.h && (st.med.h < 2.3 || st.med.h > 4.5)));
function lerMedidas() {
  let mau = false;
  CAMPOS.forEach(([id, k]) => {
    const el = $('#' + id), txt = el.value.trim(), n = num(txt), fora = n !== null && (n < LIM[k][0] || n > LIM[k][1]), ok = txt === '' || (n !== null && !fora), e = $('#' + id + '-e');
    st.med[k] = ok && txt !== '' ? n : null; el.setAttribute('aria-invalid', String(!ok)); if (!ok) mau = true;
    // o erro aparece junto do campo, a dizer o que está mal
    e.hidden = ok || st.med.ns;
    e.textContent = ok ? '' : fora ? A.tx(`Entre ${LIM[k][0]} e ${LIM[k][1]} m.`, `Between ${LIM[k][0]} and ${LIM[k][1]} m.`) : A.tx('Só o número: por exemplo 6,5.', 'Number only: for example 6.5.');
  });
  $('#m-aviso').hidden = !mau || st.med.ns;
  medMas = mau && !st.med.ns;
  $('#m-rep').hidden = !foraDoDesenho();
}
A.medidasMas = () => { lerMedidas(); if (medMas) { const el = $('.med [aria-invalid="true"]'); if (el) { el.scrollIntoView({ behavior: 'instant', block: 'center' }); el.focus({ preventScroll: true }); } } return medMas; };
A.pavimentoEscolhido = () => !MODOS.includes(st.sel.pavimento);
// as medidas seguem para o servidor em três campos numéricos e numa escolha expressa («Não sei»): vazio fica vazio, nunca zero
A.medidasEstudio = () => ({ c: st.med.ns || st.med.c == null ? '' : String(st.med.c), l: st.med.ns || st.med.l == null ? '' : String(st.med.l), h: st.med.ns || st.med.h == null ? '' : String(st.med.h), ns: st.med.ns ? '1' : '' });
CAMPOS.forEach(([id]) => $('#' + id).addEventListener('input', () => { lerMedidas(); mudou(); vista(null, true); }));
$('#m-ns').addEventListener('change', e => { st.med.ns = e.target.checked; CAMPOS.forEach(([id]) => $('#' + id).disabled = st.med.ns); lerMedidas(); mudou(); vista(null, true); });
$$('[data-vista]').forEach(b => b.addEventListener('click', () => { palco.dataset.vista = b.dataset.vista; vista(b.dataset.vista); }));
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => zoom(+b.dataset.zoom)));
$$('[data-alt]', $('.alt')).forEach(b => b.addEventListener('click', () => { palco.dataset.alt = b.dataset.alt; $$('[data-alt]', $('.alt')).forEach(x => x.setAttribute('aria-pressed', String(x === b))); realSync(); }));
addEventListener('resize', () => realSync());
// o envio do pedido é feito pelo site.js; daqui segue a configuração
A.configEstudio = () => texto(EN());
// guardar no aparelho só com o visto; retirar o visto apaga o que lá estava
$('#cfg-guardar').addEventListener('change', e => { st.guardar = e.target.checked; if (!st.guardar) CHAVES.forEach(k => A.guarda.del(k)); pintar(); });
$('#cfg-apagar').addEventListener('click', () => { CHAVES.forEach(k => A.guarda.del(k)); Object.assign(st, novo()); porNaPagina(); lerMedidas(); realSync(true); mudou(); vista('geral', true); });
// mudar de língua: a configuração segue no endereço da outra página
$$('.lang a, .pe-l a[hreflang]').forEach(a => a.addEventListener('click', () => { try { a.href = a.href.split('#')[0] + '#c=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(st))))); } catch (e) {} }));
porNaPagina(); lerMedidas(); realSync(st.sala !== 'escritorio'); pintar();
const alvoS = new URLSearchParams(location.search).get('s');
if (alvoS && SUPS.includes(alvoS) && $('#sup-' + alvoS)) setTimeout(() => $('#sup-' + alvoS).scrollIntoView({ block: 'start' }), 300);

// ---------- 3D ----------
const cv = $('#c3d');
async function tres() {
  let T, renderer;
  try {
    T = await import(TRES);
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (e) { cv.hidden = true; $('#sem3d').hidden = false; $('.zoom').hidden = true; $('.vistas').hidden = true; window.__estudio = { pronto: false, st }; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .96;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const FUNDO = 0x2C2925;
  const cena = new T.Scene(); cena.background = new T.Color(FUNDO); cena.fog = new T.Fog(FUNDO, 22, 60);
  const cam = new T.PerspectiveCamera(38, 1.5, 0.05, 140);
  // luz suave: céu difuso, uma luz principal com sombra larga e uma de enchimento sem sombra
  cena.add(new T.HemisphereLight(0xffffff, 0x8d867b, 1.2));
  const sol = new T.DirectionalLight(0xfff0dc, 1.55); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; cena.add(sol, sol.target);
  const ench = new T.DirectionalLight(0xdfe8f2, 0.55); cena.add(ench);
  const luzInt = new T.PointLight(0xfff0dd, 0, 14, 1.6); cena.add(luzInt);
  // chão do estúdio, em carvão claro, a receber a sombra do espaço
  const chao = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshStandardMaterial({ color: 0x3A3632, roughness: 1 })); chao.rotation.x = -Math.PI / 2; chao.position.y = -.2; chao.receiveShadow = true; cena.add(chao);
  const sala = new T.Group(); cena.add(sala);

  // texturas: alcatifa, vinílico e nogueira tirados das imagens realistas; as outras desenhadas
  const img = await Promise.all(['alcatifa', 'vinilico', 'nogueira'].map(n => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = new URL(`./tex-${n}.webp`, import.meta.url).href; })));
  const base = {};
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  function desenho(nome, fn, tam = 256) { const c = document.createElement('canvas'); c.width = c.height = tam; const x = c.getContext('2d'); fn(x, tam); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; base[nome] = t; }
  const grao = (x, cor, n, a, tam = 256) => { x.fillStyle = cor; for (let i = 0; i < n; i++) { x.globalAlpha = a * rnd(); x.fillRect(rnd() * tam, rnd() * tam, 1 + rnd() * 2, 1 + rnd() * 2); } x.globalAlpha = 1; };
  // alcatifa em placas de 50 cm: 2 × 2 placas por metro, assentes em xadrez (cada placa rodada 90° em relação à vizinha)
  desenho('alcatifa', (x, s) => {
    x.fillStyle = '#8a8c8f'; x.fillRect(0, 0, s, s); const h = s / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      x.save(); x.translate(i * h + h / 2, j * h + h / 2); if ((i + j) % 2) x.rotate(Math.PI / 2);
      if (img[0]) for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) x.drawImage(img[0], 40, 40, 170, 170, -h / 2 + u * h / 3, -h / 2 + v * h / 3, h / 3 + .5, h / 3 + .5);
      x.fillStyle = 'rgba(128,130,134,.42)'; x.fillRect(-h / 2, -h / 2, h, h); x.restore();
      x.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.fillRect(i * h, j * h, h, h);
    }
    x.strokeStyle = 'rgba(20,20,20,.28)'; x.lineWidth = 1.5; x.strokeRect(0, 0, h, h); x.strokeRect(h, 0, h, h); x.strokeRect(0, h, h, h); x.strokeRect(h, h, h, h);
  }, 512);
  // vinílico em réguas de 20 × 120 cm, com o veio ao comprido e as juntas desencontradas
  desenho('vinilico', (x, s) => {
    x.fillStyle = '#c9ad86'; x.fillRect(0, 0, s, s); const n = 4, h = s / n;
    for (let r = 0; r < n; r++) {
      const off = Math.floor(rnd() * s);
      for (const dx of [off - s, off]) {
        x.save(); x.beginPath(); x.rect(0, r * h, s, h); x.clip(); x.translate(dx, r * h);
        if (img[1]) { x.translate(0, h); x.rotate(-Math.PI / 2); x.drawImage(img[1], rnd() * 120, 0, 90, 256, 0, 0, h, s); }
        x.restore();
      }
      x.fillStyle = `rgba(${r % 2 ? '255,240,215' : '60,40,20'},${.04 + rnd() * .05})`; x.fillRect(0, r * h, s, h);
      x.fillStyle = 'rgba(40,26,12,.45)'; x.fillRect(0, r * h, s, 1.5); x.fillRect(off, r * h, 1.5, h);
    }
  }, 512);
  if (img[2]) { const t = new T.Texture(img[2]); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; base.nogueira = t; }
  desenho('betao', x => { x.fillStyle = '#a5a29c'; x.fillRect(0, 0, 256, 256); grao(x, '#77746e', 900, .45); grao(x, '#c9c6c0', 500, .5); });
  desenho('blocos', x => { x.fillStyle = '#9b9892'; x.fillRect(0, 0, 256, 256); grao(x, '#74716b', 700, .4); x.strokeStyle = '#7b7872'; x.lineWidth = 3; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 64 + 1.5); x.lineTo(256, r * 64 + 1.5); x.stroke(); for (let c = 0; c < 3; c++) { const px = c * 128 + (r % 2 ? 64 : 0); x.beginPath(); x.moveTo(px, r * 64); x.lineTo(px, r * 64 + 64); x.stroke(); } } });
  desenho('fibra', x => { x.fillStyle = '#efeee9'; x.fillRect(0, 0, 256, 256); grao(x, '#bdbab3', 1100, .7); x.strokeStyle = '#c9c6bf'; x.lineWidth = 6; x.strokeRect(0, 0, 256, 256); });
  desenho('metal', x => { x.fillStyle = '#6d7073'; x.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { const g = x.createLinearGradient(0, y, 0, y + 28); g.addColorStop(0, '#d2d5d7'); g.addColorStop(1, '#b3b7ba'); x.fillStyle = g; x.fillRect(0, y, 256, 28); } });
  desenho('tecnico', x => { x.fillStyle = '#909397'; x.fillRect(0, 0, 256, 256); grao(x, '#787c82', 600, .35); x.strokeStyle = '#5f6267'; x.lineWidth = 4; x.strokeRect(0, 0, 256, 256); });
  // sombras de contacto: mancha suave por baixo dos objetos e faixa escura na junção do pavimento com as paredes
  desenho('mancha', (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.55, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }, 128);
  desenho('canto', (x, s) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.35, 'rgba(0,0,0,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }, 64);
  const tex = (n, rx, ry, espelho) => { if (!base[n]) return null; const t = base[n].clone(); t.wrapS = t.wrapT = espelho ? T.MirroredRepeatWrapping : T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.needsUpdate = true; return t; };
  const M = (o) => new T.MeshStandardMaterial({ roughness: .85, metalness: 0, ...o });
  const vidro = () => new T.MeshStandardMaterial({ color: 0xC2DBDF, transparent: true, opacity: .2, roughness: .08, metalness: .1, depthWrite: false });
  const MS = n => new T.MeshBasicMaterial({ map: base[n], transparent: true, depthWrite: false, toneMapped: false });

  let paredes = [], grupoTeto = null, HW = 3, dims = { L: 6, D: 4.5, H: 2.8 }, sujo = true, contagem = 0, quadros = 0;
  const limpar = g => { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { ['map', 'emissiveMap'].forEach(k => m[k] && !Object.values(base).includes(m[k]) && m[k].dispose()); m.dispose(); }); }); g.clear(); };
  function cx(w, h, d, mat, x, y, z, pai, sombra = 1) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sombra === 1; m.receiveShadow = true; (pai || sala).add(m); return m; }
  function plano(w, d, mat, x, y, z, pai, baixo) { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = baixo ? Math.PI / 2 : -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = !baixo; (pai || sala).add(m); return m; }
  function mancha(x, z, w, d, pai, y = .02) { const m = plano(w, d, MS('mancha'), x, y, z, pai); m.receiveShadow = false; m.renderOrder = 1; return m; }
  function canto(len, x, z, rotY, pai) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; const m = new T.Mesh(new T.PlaneGeometry(len, .55), MS('canto')); m.rotation.x = -Math.PI / 2; m.position.set(0, .018, .275); m.renderOrder = 1; g.add(m); pai.add(g); }

  construir = function () {
    limpar(sala); paredes = [];
    const L = dim('c'), D = dim('l'), H = dim('h'), f = st.fase, s = st.sel, e = .12; HW = H + .34; dims = { L, D, H };
    const neutro = k => MODOS.includes(s[k]);
    // laje e pavimento
    cx(L + 2 * e, .2, D + 2 * e, M({ color: 0x8f8c86 }), 0, -.1, 0, null, 1);
    const matPav = (w, d) => neutro('pavimento') ? M({ color: 0xBEBBB5 }) : s.pavimento === 'alcatifa' ? M({ map: tex('alcatifa', w, d), roughness: 1 })
      : s.pavimento === 'vinilico' ? M({ map: tex('vinilico', w / 1.2, d / .8), roughness: .5 }) : M({ map: tex('tecnico', w / .6, d / .6), roughness: .55, metalness: .15 });
    plano(L, D, M({ map: tex('betao', L / 2, D / 2) }), 0, .002, 0);
    if (f === 2) plano(L, D, matPav(L, D), 0, .012, 0);
    if (f === 1) {
      const lp = Math.max(.6, Math.round(L * .45 / .6) * .6); plano(lp, D, matPav(lp, D), -L / 2 + lp / 2, .012, 0);
      if (!neutro('pavimento') && s.pavimento === 'tecnico') {  // apoios do pavimento técnico, ainda à vista
        const nx = Math.floor((L - lp) / .6), nz = Math.floor(D / .6); const im = new T.InstancedMesh(new T.CylinderGeometry(.035, .05, .12, 8), M({ color: 0xB9BDC1, metalness: .6, roughness: .4 }), Math.max(1, nx * nz));
        const o = new T.Object3D(); let k = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { o.position.set(-L / 2 + lp + .3 + i * .6, .06, -D / 2 + .3 + j * .6); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } sala.add(im);
      } else { for (let i = 0; i < 3; i++) cx(.6, .16, .4, M({ color: 0xB99A6B }), L * .12, .09 + i * .165, D * .22, null); mancha(L * .12, D * .22, .95, .75); }  // caixas de material
    }
    // paredes
    const corPar = { branco: 0xE9E7E2, cinza: 0xBFBDB7, carvao: 0x3B3834 }[s.paredes] ?? 0xDAD8D3;
    const matPar = (w) => f === 2 ? M({ color: corPar, roughness: .92 }) : M({ map: tex('blocos', w / 1.2, HW / 1.0) });
    function parede(nx, nz) { const g = new T.Group(); g.userData = { nx, nz, px: nx * (L / 2 + e / 2), pz: nz * (D / 2 + e / 2) }; sala.add(g); paredes.push(g); return g; }
    const pe = parede(-1, 0), pd = parede(1, 0), pf = parede(0, 1), pt = parede(0, -1);
    cx(e, HW, D + 2 * e, matPar(D), -L / 2 - e / 2, HW / 2, 0, pe, 0); cx(e, HW, D + 2 * e, matPar(D), L / 2 + e / 2, HW / 2, 0, pd, 0); cx(L, HW, e, matPar(L), 0, HW / 2, D / 2 + e / 2, pf, 0);
    canto(D, -L / 2, 0, Math.PI / 2, pe); canto(D, L / 2, 0, -Math.PI / 2, pd); canto(L, 0, D / 2, Math.PI, pf); canto(L, 0, -D / 2, 0, pt);
    // parede do fundo, com o vão da caixilharia
    const alto = st.sala !== 'reuniao', uw = Math.min(2.4, L * .38), px = L / 2 - Math.min(1.8, L * .3), jx = alto ? -L / 2 + .1 : (-L / 2 + px) / 2 - uw / 2;
    const v0 = .9, v1 = Math.min(2.4, H - .3), xa = alto ? jx + uw + .4 : -L / 2 + .6, xb = L / 2 - .6, vw = xb - xa, vc = (xa + xb) / 2, zt = -D / 2 - e / 2;
    cx(L, v0, e, matPar(L), 0, v0 / 2, zt, pt, 0); cx(L, HW - v1, e, matPar(L), 0, (HW + v1) / 2, zt, pt, 0);
    cx(xa + L / 2, v1 - v0, e, matPar(xa + L / 2), (xa - L / 2) / 2, (v0 + v1) / 2, zt, pt, 0); cx(.6, v1 - v0, e, matPar(.6), L / 2 - .3, (v0 + v1) / 2, zt, pt, 0);
    const ceu = new T.Mesh(new T.PlaneGeometry(vw, v1 - v0), new T.MeshBasicMaterial({ color: 0xD3E0E8, fog: false })); ceu.position.set(vc, (v0 + v1) / 2, -D / 2 - e - .01); pt.add(ceu);
    if (f >= 1) {
      const corCx = neutro('caixilharia') ? 0x8E9092 : { preto: 0x1E1E1E, natural: 0xA9ABAD, branco: 0xF1F1EF }[s.caixilharia];
      const mc = () => M({ color: corCx, metalness: .55, roughness: .45 }), n = Math.max(2, Math.round(vw / 1.4)), b = .06;
      cx(vw, b, b, mc(), vc, v0 + b / 2, zt, pt, 0); cx(vw, b, b, mc(), vc, v1 - b / 2, zt, pt, 0);
      for (let i = 0; i <= n; i++) cx(b, v1 - v0, b, mc(), xa + i * vw / n, (v0 + v1) / 2, zt, pt, 0);
      if (f === 2) { const g = cx(vw, v1 - v0, .012, vidro(), vc, (v0 + v1) / 2, zt, pt, 0); g.renderOrder = 2; }
    }
    // gesso cartonado em montagem: perfis metálicos e primeiras placas, à frente da alvenaria
    if (f === 1 && s.paredes !== 'excluir') [[-1, pe], [1, pd]].forEach(([lado, g]) => {
      const x = lado * (L / 2 - .04), mp = M({ color: 0xC3C7CA, metalness: .7, roughness: .35 });
      for (let z = -D / 2 + .1; z <= D / 2 - .05; z += .6) cx(.05, H, .04, mp, x, H / 2, z, g, 0);
      cx(.05, .04, D, mp, x, .02, 0, g, 0); cx(.05, .04, D, mp, x, H - .02, 0, g, 0);
      const np = Math.max(1, Math.floor(D * .45 / 1.2)); for (let i = 0; i < np; i++) cx(.013, H - .02, 1.19, M({ color: 0xD9D4C7 }), lado * (L / 2 - .075), H / 2, -D / 2 + .6 + i * 1.2, g, 0);
    });
    // teto
    grupoTeto = new T.Group(); sala.add(grupoTeto);
    plano(L, D, M({ color: 0x77746f }), 0, HW - .01, 0, grupoTeto, true);
    if (f < 2) { const md = M({ color: 0xAEB2B5, metalness: .7, roughness: .4 }); [-D * .22, D * .2].forEach((z, i) => { const c = new T.Mesh(new T.CylinderGeometry(.11 - i * .03, .11 - i * .03, L - .3, 14), md); c.rotation.z = Math.PI / 2; c.position.set(0, HW - .17, z); grupoTeto.add(c); }); }
    const matTeto = (w, d) => {
      const t = neutro('teto') ? null : s.teto;
      if (t === 'fibra') { const m = tex('fibra', w / .6, d / .6); return M({ map: m, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .3 }); }
      if (t === 'metalico') { const m = tex('metal', 1, d / .8); return M({ map: m, metalness: .35, roughness: .4, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .28 }); }
      return M({ color: t === 'gesso' ? 0xF1F0EC : 0xDDDBD6, emissive: t === 'gesso' ? 0xF1F0EC : 0xDDDBD6, emissiveIntensity: .26 });
    };
    if (f === 1 && s.teto !== 'excluir') {
      const mb = M({ color: 0xE8E8E6, metalness: .4, roughness: .5 });
      for (let z = -D / 2 + .6; z < D / 2 - .05; z += .6) cx(L, .03, .024, mb, 0, H, z, grupoTeto, 0);
      for (let x = -L / 2 + .6; x < L / 2 - .05; x += .6) cx(.024, .03, D, mb, x, H, 0, grupoTeto, 0);
      const lt = Math.max(.6, Math.round(L * .35 / .6) * .6); plano(lt, D, matTeto(lt, D), -L / 2 + lt / 2, H + .005, 0, grupoTeto, true);
    }
    if (f === 2) {
      plano(L, D, matTeto(L, D), 0, H, 0, grupoTeto, true);
      { const mj = new T.MeshBasicMaterial({ color: 0x6B6862 }), j = .03, a = .06;  // junta de sombra a toda a volta, para o teto se ler como plano rebaixado
        plano(L - 2 * a, j, mj, 0, H - .002, -D / 2 + a, grupoTeto, true); plano(L - 2 * a, j, mj, 0, H - .002, D / 2 - a, grupoTeto, true); plano(j, D - 2 * a, mj, -L / 2 + a, H - .002, 0, grupoTeto, true); plano(j, D - 2 * a, mj, L / 2 - a, H - .002, 0, grupoTeto, true); }
      const ml = new T.MeshBasicMaterial({ color: 0xFFFFFF, toneMapped: false }), t = neutro('teto') ? 'gesso' : s.teto;
      const nx = Math.max(1, Math.round(L / 2.4)), nz = Math.max(1, Math.round(D / 2.4));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = -L / 2 + (i + .5) * L / nx, z = -D / 2 + (j + .5) * D / nz;
        if (t === 'fibra') { const gx = (Math.floor((x + L / 2) / .6) + .5) * .6 - L / 2, gz = (Math.floor((z + D / 2) / .6) + .5) * .6 - D / 2; plano(.56, .56, ml, gx, H - .004, gz, grupoTeto, true); }
        else if (t === 'metalico') plano(L / nx * .7, .09, ml, x, H - .004, z, grupoTeto, true);
        else { const c = new T.Mesh(new T.CircleGeometry(.07, 20), ml); c.rotation.x = Math.PI / 2; c.position.set(x, H - .004, z); grupoTeto.add(c); const c2 = c.clone(); c2.position.x += .5; grupoTeto.add(c2); }
      }
    }
    luzInt.intensity = f === 2 ? 11 : 6; luzInt.position.set(0, H - .35, 0);
    // divisória (paralela às paredes laterais), com porta junto à frente
    if (f >= 1 && s.divisorias !== 'excluir') {
      const tipo = neutro('divisorias') ? 'cega' : s.divisorias, n = Math.max(3, Math.round(D / 1.0)), w = D / n;
      const mperf = () => M(tipo === 'vidro' ? { color: 0x1F1F1F, metalness: .5, roughness: .45 } : { color: 0xB4B8BB, metalness: .7, roughness: .35 });
      cx(.06, .05, D, mperf(), px, H - .025, 0); mancha(px, 0, .5, D, null);
      if (tipo !== 'manobravel') { cx(.06, .05, D - w, mperf(), px, .025, -w / 2); for (let i = 0; i <= n; i++) cx(.06, H, .05, mperf(), px, H / 2, -D / 2 + i * w - (i === n ? .025 : i === 0 ? -.025 : 0)); }
      else if (f === 1) [0, 1].forEach(i => cx(.09, H - .1, w - .02, M({ color: 0x77726B }), px, H / 2, -D / 2 + (i + .5) * w));
      if (f === 2) for (let i = 0; i < n; i++) {
        const z = -D / 2 + (i + .5) * w, porta = i === n - 1;
        if (tipo === 'vidro') { const g = new T.Group(); g.position.set(px, 0, z + (porta ? -w / 2 + .03 : 0)); if (porta) g.rotation.y = -.55; const v = cx(.012, H - .1, w - .06, vidro(), 0, H / 2, porta ? w / 2 - .03 : 0, g, 0); v.renderOrder = 3; if (porta) cx(.03, .3, .03, M({ color: 0x1F1F1F, metalness: .6 }), .03, 1.05, w - .14, g, 0); sala.add(g); }
        else if (tipo === 'cega') { const g = new T.Group(); g.position.set(px, 0, z + (porta ? -w / 2 + .03 : 0)); if (porta) g.rotation.y = -.5; cx(.07, H - .06, w - .016, M({ color: porta ? 0xCFCBC3 : (neutro('divisorias') ? 0xD9D8D4 : 0xE6E3DC) }), 0, H / 2, porta ? w / 2 - .03 : 0, g); sala.add(g); }
        else { const g = new T.Group(), dobra = i >= n - 2; g.position.set(px, 0, dobra ? D / 2 - w * .55 - (n - 1 - i) * .12 : z); if (dobra) g.rotation.y = 1.25; cx(.09, H - .08, w - .02, M({ color: i % 2 ? 0x77726B : 0x6C6761 }), 0, H / 2 - .01, 0, g); sala.add(g); }
      }
    }
    // carpintaria, na parede do fundo
    if (f >= 1 && s.carpintaria !== 'excluir') {
      const tc = neutro('carpintaria') ? null : s.carpintaria;
      const mm = () => tc === 'nogueira' ? M({ map: tex('nogueira', 1, 1, true), roughness: .6 }) : M({ color: tc === 'carvalho' ? 0xC9A77A : tc === 'lacado' ? 0xF3F2EE : 0xCFCDC8, roughness: .6 });
      const esp = .03, zb = -D / 2, xm = jx + uw / 2;
      if (st.sala === 'rececao') {  // balcão e painel ripado
        const bz = zb + 1.5, bw = uw;
        cx(bw, 1.06, .06, mm(), xm, .53, bz + .35); cx(.06, 1.06, .7, mm(), xm - bw / 2 + .03, .53, bz); cx(.06, 1.06, .7, mm(), xm + bw / 2 - .03, .53, bz); mancha(xm, bz + .1, bw + .7, 1.5);
        if (f === 2) { cx(bw + .08, .04, .5, M({ color: 0xF2F1EE, roughness: .35 }), xm, 1.08, bz + .16); cx(bw - .12, .03, .62, mm(), xm, .74, bz - .02); }
        for (let i = 0; i < (f === 2 ? 10 : 4); i++) cx(uw / 10 - .014, H - .1, .025, mm(), jx + (i + .5) * uw / 10, H / 2, zb + .02);
      } else {  // estante (escritório) ou aparador (sala de reuniões)
        const uh = alto ? 2.2 : .78, ud = .42, n = alto ? 4 : 1;
        cx(uw, uh, .02, mm(), xm, uh / 2, zb + .012); [jx + esp / 2, xm, jx + uw - esp / 2].forEach(x => cx(esp, uh, ud, mm(), x, uh / 2, zb + ud / 2));
        for (let i = 0; i <= n; i++) cx(uw, esp, ud, mm(), xm, i === 0 ? .08 : i === n ? uh - esp / 2 : .8 + (i - 1) * (uh - .8) / (n - 1 || 1), zb + ud / 2);
        if (f === 2) for (let i = 0; i < 4; i++) cx(uw / 4 - .012, alto ? .7 : uh - .12, .02, mm(), jx + (i + .5) * uw / 4, alto ? .44 : uh / 2 + .02, zb + ud + .011);
        mancha(xm, zb + ud / 2 + .1, uw + .5, ud + .7);
      }
    }
    // mobiliário de apoio (só no acabamento), neutro
    if (f === 2) {
      const esc = () => M({ color: 0x2A2724, roughness: .7 }), cl = () => M({ color: 0xF2F1EE, roughness: .5 });
      const cad = (x, z, r) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; cx(.46, .06, .46, esc(), 0, .46, 0, g); cx(.46, .42, .05, esc(), 0, .72, -.22, g); [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].forEach(([a, b]) => cx(.03, .44, .03, esc(), a, .22, b, g, 0)); sala.add(g); mancha(x, z, .85, .85); };
      const mesa = (x, z, w, d, m) => { cx(w, .04, d, m, x, .74, z); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cx(.05, .72, .05, esc(), x + a * (w / 2 - .08), .36, z + b * (d / 2 - .08), null, 0)); mancha(x, z, w + .5, d + .5); };
      const meio = (-L / 2 + px) / 2 + .25;
      if (st.sala === 'escritorio') { mesa(meio, -D * .08, 1.6, .78, cl()); cad(meio, -D * .08 + .75, Math.PI); mesa(meio, D * .27, 1.6, .78, cl()); cad(meio, D * .27 - .75, 0); }
      else if (st.sala === 'reuniao') { const tw = Math.min(2.6, (px + L / 2) - 1.5); mesa(meio, .1, tw, 1.05, cl()); for (let i = 0; i < 3; i++) { const x = meio - tw / 2 + (i + .5) * tw / 3; cad(x, -.75, 0); cad(x, .95, Math.PI); } }
      else { const sx = meio + .6, sz = D * .28; cx(2, .36, .8, M({ color: 0xB9B3A8 }), sx, .22, sz); cx(2, .4, .16, M({ color: 0xB9B3A8 }), sx, .6, sz + .32); mancha(sx, sz, 2.6, 1.4); const m = new T.Mesh(new T.CylinderGeometry(.42, .42, .3, 28), esc()); m.position.set(sx, .15, sz - 1.05); m.castShadow = true; sala.add(m); mancha(sx, sz - 1.05, 1.3, 1.3); }
    }
    sol.position.set(-L * .5, H * 3.4, D * 1.35); sol.target.position.set(0, 0, 0); ench.position.set(L * 1.2, H * 1.5, D * 1.5);
    const r = Math.max(L, D) * 1.15; Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .5, far: 50 }); sol.shadow.camera.updateProjectionMatrix();
    sujo = true; contagem++;
  };

  // câmara em órbita; a vista geral enche a tela com o espaço
  const o = { az: -.62, pol: 1.0, dist: 12, ty: 1.1 }, alvo = { ...o }; let mexidoEm = -1e9;
  const dGeral = () => {
    const raio = .5 * Math.hypot(dims.L + .3, dims.D + .3, dims.H) , fv = cam.fov * Math.PI / 360, fh = Math.atan(Math.tan(fv) * cam.aspect);
    return raio / Math.sin(Math.min(fv, fh)) * .9;
  };
  vista = function (qual, soDist) {
    if (qual === 'interior') Object.assign(alvo, { az: -.36, pol: 1.2, dist: Math.max(dims.L, dims.D) * .78, ty: dims.H * .36 });
    else if (qual === 'teto') Object.assign(alvo, { az: -.6, pol: 1.95, dist: Math.min(dims.L, dims.D) * .6, ty: dims.H * .62 });
    else if (qual === 'geral') Object.assign(alvo, { az: -.62, pol: 1.0, dist: dGeral(), ty: dims.H * .36 });
    else if (soDist && palco.dataset.vista !== 'interior' && palco.dataset.vista !== 'teto') { alvo.dist = dGeral(); alvo.ty = dims.H * .36; }
    if (qual) mexidoEm = performance.now(); sujo = true;
  };
  zoom = d => { alvo.dist = lim(alvo.dist * (d > 0 ? .82 : 1.22), 1.2, dGeral() * 1.6); mexidoEm = performance.now(); sujo = true; };
  const tocou = () => { mexidoEm = performance.now(); sujo = true; };
  const pts = new Map(); let pinca = 0;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (e.pointerType === 'mouse') { try { cv.setPointerCapture(e.pointerId); } catch (x) {} } pinca = 0; tocou(); });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { alvo.az -= dx * .008; if (e.pointerType !== 'touch') alvo.pol = lim(alvo.pol - dy * .006, .3, 2.2); o.az = alvo.az; o.pol = alvo.pol; }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinca) alvo.dist = lim(alvo.dist * pinca / d, 1.2, dGeral() * 1.6); pinca = d; }
    tocou();
  });
  const larga = e => { pts.delete(e.pointerId); pinca = 0; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, larga));
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && document.activeElement === cv) cv.blur(); });
  cv.addEventListener('wheel', e => { if (document.activeElement !== cv) return; e.preventDefault(); alvo.dist = lim(alvo.dist * (e.deltaY > 0 ? 1.1 : .9), 1.2, dGeral() * 1.6); tocou(); }, { passive: false });
  cv.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') alvo.az += .12; else if (k === 'ArrowRight') alvo.az -= .12; else if (k === 'ArrowUp') alvo.pol = lim(alvo.pol - .08, .3, 2.2); else if (k === 'ArrowDown') alvo.pol = lim(alvo.pol + .08, .3, 2.2); else if (k === '+' || k === '=') zoom(1); else if (k === '-') zoom(-1); else return; e.preventDefault(); tocou(); });

  function medir() { const r = cv.parentElement.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); sujo = true; return true; }
  let primeira = true;
  new ResizeObserver(() => { const ok = medir(); if (ok && (primeira || (palco.dataset.vista !== 'interior' && palco.dataset.vista !== 'teto'))) { alvo.dist = dGeral(); if (primeira) { o.dist = alvo.dist; primeira = false; } } }).observe(cv.parentElement);
  construir(); medir(); alvo.dist = o.dist = dGeral(); alvo.ty = o.ty = dims.H * .36;
  function quadro(t) {
    requestAnimationFrame(quadro);
    const parado = t - mexidoEm > 5000;  // sem ninguém a mexer, o modelo balança devagar, em ciclo
    const bal = parado ? Math.sin(t / 2600) * .16 * Math.min(1, (t - mexidoEm - 5000) / 1500) : 0;
    ['az', 'pol', 'dist', 'ty'].forEach(k => { const d = alvo[k] - o[k]; if (Math.abs(d) > 1e-4) { o[k] += d * .14; sujo = true; } });
    if (!sujo && !parado) return;
    if (cv.width < 2) return;
    const az = o.az + bal, sp = Math.sin(o.pol);
    cam.position.set(o.dist * sp * Math.sin(az), o.ty + o.dist * Math.cos(o.pol), o.dist * sp * Math.cos(az)); cam.lookAt(0, o.ty, 0);
    paredes.forEach(g => { const u = g.userData; g.visible = (cam.position.x - u.px) * u.nx + (cam.position.z - u.pz) * u.nz < 0; });
    if (grupoTeto) grupoTeto.visible = cam.position.y < HW - .02;
    chao.visible = cam.position.y > -.1;
    renderer.render(cena, cam); sujo = false; quadros++;
  }
  requestAnimationFrame(quadro);
  window.__estudio = { pronto: true, st, cam: () => ({ ...alvo }), n: () => sala.children.length, contagem: () => contagem, quadros: () => quadros };
}
tres();
