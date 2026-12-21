(function(){
'use strict';
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const PLURAL = { placa: "placas", folha: "folhas", lata: "latas", rolo: "rolos", barra: "barras", caixa: "caixas" };
const QU = (q, u) => q == null ? "por confirmar" : esc(String(q).replace(".", ",")) + " " + esc(+q === 1 ? u : PLURAL[u] || u);
// As Compras veem a parte a adquirir e a quantidade pedida pela obra.
function quantidadePedido(p){
  if (!p.pc || !(p.reservado > 0)) return QU(p.qtd,p.un);
  const aComprar=(Math.round(p.qtd*1000)-Math.round(p.reservado*1000))/1000;
  return String(aComprar).replace('.',',')+' de '+QU(p.qtd,p.un);
}
// Flexão apenas na apresentação. Mantém o texto original dos registos.
const porReceber=(n,un)=>(n===1?'falta ':'faltam ')+QU(n,un);
const registo=t=>esc(String(t??'').replace(/\b([Ff])altam 1 (?=\S)/g,'$1alta 1 ')
  .replace(/\b(\d+(?:[.,]\d+)?) (lata|rolo|folha|placa|barra|caixa)\b/g,(_,n,u)=>String(n).replace('.',',')+' '+(+n.replace(',','.')===1?u:PLURAL[u])));
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const SINONIMOS = [["pladur", "gesso cartonado"], ["inox", "aco inoxidavel"], ["rebarbadora", "disco de corte"],
  ["butilica", "fita de vedacao"], ["fotovoltaico", "painel solar"], ["ferro", "aco"], ["perno", "parafuso"], ["subcapa", "primario"], ["folha", "chapa"], ["metalon", "tubo retangular"]];
// como se mostram (com acentos) as palavras que a pesquisa compara sem acentos
const COM_ACENTOS = { rodizio: "rodízio", rodizios: "rodízios", "aco inoxidavel": "aço inoxidável", aco: "aço", butilica: "butílica", "fita de vedacao": "fita de vedação",
  primario: "primário", "tubo retangular": "tubo retangular", fotovoltaico: "fotovoltaico", perno: "perno" };
const acentuar = t => COM_ACENTOS[t] || t;
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0)));
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? m[i - 2][j - 2] + 1 : 9);
  return m[a.length][b.length];
}
const raiz = t => t.length > 4 ? t.replace(/(oes|aes|es|s)$/, "") : t;
function pontuar(consulta, alvo) {                                  // 0 = não é; quanto maior, melhor
  const q = norm(consulta); if (!q) return { pts: 0, como: "" };
  let alargada = q, como = "";
  for (const [a, b] of SINONIMOS) { const dito = q.split(" ").find(t => raiz(t) === raiz(a) || (a.length > 4 && distancia(raiz(t), raiz(a)) === 1)); if (dito) { alargada += " " + b; como = "«" + acentuar(dito) + "» é «" + acentuar(b) + "»"; } }
  const alvoN = norm(alvo), palavras = alvoN.split(" ").map(raiz);
  const termos = alargada.split(" ").filter(t => t.length > 1 || /\d/.test(t)).filter(t => !["de", "da", "do", "com", "para", "em", "os", "as", "um", "uma"].includes(t));
  let pts = 0, certos = 0, comErro = false;
  for (const t0 of termos) {
    const t = raiz(t0);
    if (palavras.includes(t)) { pts += 3; certos++; continue; }
    if (t.length >= 3 && palavras.some(w => w.startsWith(t) || (t.length >= 4 && w.includes(t)))) { pts += 2; certos++; continue; }
    if (t.length >= 4 && palavras.some(w => w.length >= 4 && distancia(t, w) <= (t.length >= 7 ? 2 : 1))) { pts += 1.5; certos++; comErro = true; continue; }
  }
  const pedidos = q.split(" ").filter(t => t.length > 2).length || 1;
  if (certos === 0 || certos < Math.min(pedidos, 2) && pedidos > 1 && pts < 3) return { pts: 0, como: "" };
  return { pts, como: como || (comErro ? "encontrado apesar do erro de escrita" : "") };
}
function procurar(consulta, lista, texto) {
  return lista.map(x => ({ x, r: pontuar(consulta, texto(x)) })).filter(o => o.r.pts > 0).sort((a, b) => b.r.pts - a.r.pts).slice(0, 6);
}
function desenho(tipo, cor) {
  const c = cor || "#3F6614", t = "#1E2A22";
  const f = {
    roda: `<circle cx="80" cy="62" r="26" fill="none" stroke="${t}" stroke-width="7"/><circle cx="80" cy="62" r="7" fill="${c}"/><path d="M58 30h44l-6 14H64z" fill="${t}"/><rect x="50" y="20" width="60" height="10" fill="${c}"/><path d="M106 44l18 6-4 9-16-7z" fill="${c}"/>`,
    parafuso: `<path d="M40 30h26v40H40z" fill="${t}"/><rect x="66" y="42" width="62" height="16" fill="${c}"/><path d="M74 42l-6 16M84 42l-6 16M94 42l-6 16M104 42l-6 16M114 42l-6 16M124 42l-6 16" stroke="#fff" stroke-width="2"/>`,
    placa: `<path d="M30 70l56-36 48 14-56 36z" fill="${c}"/><path d="M30 70v8l48 14v-8zM78 84v8l56-36v-8z" fill="${t}"/>`,
    disco: `<circle cx="80" cy="50" r="34" fill="${t}"/><circle cx="80" cy="50" r="24" fill="${c}"/><circle cx="80" cy="50" r="6" fill="#fff"/>`,
    fita: `<circle cx="72" cy="50" r="30" fill="${t}"/><circle cx="72" cy="50" r="13" fill="#fff"/><path d="M72 80h56v-12H96z" fill="${c}"/>`,
    lata: `<rect x="52" y="26" width="56" height="54" fill="${c}"/><rect x="48" y="20" width="64" height="10" fill="${t}"/><path d="M52 44h56" stroke="#fff" stroke-width="3"/><path d="M58 20c0-14 44-14 44 0" fill="none" stroke="${t}" stroke-width="3"/>`,
    tubo: `<path d="M24 60l80-34 30 10-80 34z" fill="${c}"/><path d="M24 60v14l30 10V70z" fill="${t}"/><path d="M54 70v14l80-34V36z" fill="#5F6B62"/><path d="M30 64v8l18 6v-8z" fill="#fff"/>`,
    painel: `<path d="M34 78l16-54h72l16 54z" fill="${t}"/><path d="M56 30l-4 18h56l-4-18zM50 54l-5 18h70l-5-18z" fill="${c}"/><path d="M80 30v42M66 30l-6 42M94 30l6 42" stroke="${t}" stroke-width="2"/>`,
  };
  return `<svg viewBox="0 0 160 100" role="img" aria-label="Desenho do artigo"><rect width="160" height="100" fill="#F3F5F3"/>${f[tipo] || f.parafuso}</svg>`;
}
const $=q=>document.querySelector(q);
let anterior,tempo;
function avisar(msg,erro=false){
  const el=$('#torrada');
  el.textContent=msg; el.hidden=false; el.classList.toggle('falha',erro);
  clearTimeout(tempo);tempo=setTimeout(()=>el.hidden=true,erro?10000:4500);
}
function fechar(){
  setTimeout(()=>window.UI?.guia?.(),0);
  $('#veu').hidden=true;$('#dialogo').innerHTML='';document.body.classList.remove('modal');
  if(anterior?.isConnected)anterior.focus({preventScroll:true});
  try{window.speechSynthesis?.cancel();}catch{}
}
function dialogo(html){
  if($('#veu').hidden) anterior=document.activeElement;
  $('#dialogo').innerHTML=html;$('#veu').hidden=false;$('#dialogo').scrollTop=0;
  document.body.classList.add('modal');
  const el=$('#dialogo h3, #dialogo h2')||$('#dialogo');
  $('#dialogo').setAttribute('aria-label',el.id==='dialogo'?'Dados do pedido':el.textContent.trim());
  el.tabIndex=-1;el.focus({preventScroll:true});
  setTimeout(()=>window.UI?.guia?.(),0);
}
document.addEventListener('keydown',e=>{
  if($('#veu').hidden)return;
  if(e.key==='Escape'){fechar();return;}
  if(e.key!=='Tab')return;
  const els=Array.from($('#dialogo').querySelectorAll('button:not(:disabled),input:not(:disabled),select,textarea,a[href],summary')).filter(el=>el.offsetWidth);
  if(!els.length)return;
  const i=els.indexOf(document.activeElement);
  if(i<0||(e.shiftKey&&i===0)||(!e.shiftKey&&i===els.length-1)){e.preventDefault();els[e.shiftKey?els.length-1:0].focus();}
});
function dt(d){
  if(!d)return 'por confirmar';
  if(d.length===10)return d.split('-').reverse().join('/');
  return new Date(d).toLocaleString('pt-PT',{timeZone:'Europe/Lisbon',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
}
async function foto(file){
  if(!file)return null;
  if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)||file.size>18*1024*1024)throw new Error('Escolha uma fotografia até 18 MB.');
  const img=new Image(), url=URL.createObjectURL(file);
  try{
    img.src=url; await img.decode();
    let r=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    for(let i=0;i<6;i++,r*=0.77){
      canvas.width=Math.max(1,Math.round(img.naturalWidth*r));canvas.height=Math.max(1,Math.round(img.naturalHeight*r));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const jpg=canvas.toDataURL('image/jpeg',.78);
      if(jpg.length<350000&&jpg.startsWith('data:image/jpeg;base64,'))return jpg;
    }
  }catch(e){throw new Error('Não foi possível ler a fotografia. Experimente uma imagem JPEG.');}
  finally{URL.revokeObjectURL(url);}
  throw new Error('Escolha uma fotografia mais pequena.');
}
const eur=v=>v==null?'por confirmar':v.toLocaleString('pt-PT',{style:'currency',currency:'EUR'});
const artigo=id=>UI.estado.artigos.find(x=>x.id===id);
const pedido=ref=>UI.estado.pedidos.find(x=>x.ref===ref);
const obra=n=>UI.estado.obras.find(x=>x.n===n);
const forn=id=>UI.estado.fornecedores.find(x=>x.id===id);
const livre=id=>{const a=artigo(id);return a&&'livre' in a?a.livre:Motor.disponivel(UI.estado,id);};
function historico(ref){
  const lista=UI.estado.eventos.filter(x=>x.ref===ref).slice().reverse();
  return '<div class="fila">'+lista.map(x=>{
    const d=['gerencia','compras'].includes(UI.ator.perfil)&&['gerencia','compras','relatorio'].includes(UI.aba)?x.detalhes:null;
    const c=d?.escolhida||d?.cotacao;
    const linhas=[d?.motivo,d?.justificacao,d?.pergunta,d?.resposta,d?.nota,c?[forn(c.f)?.nome,eur(c.comIva)+' com IVA'].join(' · '):null].filter(Boolean);
    return '<div class="aviso"><time>'+esc(dt(x.quando))+' · '+esc(x.autor)+(UI.ensaio||x.perfil==='sistema'?'':' · '+esc(x.atorId))+'</time><p>'+registo(x.texto)+'</p>'+linhas.map(t=>'<p class="det">'+esc(t)+'</p>').join('')+'</div>';
  }).join('')+'</div>';
}
globalThis.UI={esc,eur,QU,quantidadePedido,porReceber,registo,dt,artigo,forn,pedido,obra,livre,dialogo,fechar,avisar,foto,desenho,procurar,norm,historico,ensaio:Repositorio.local,
 get agora(){return new Date().toISOString();},get hoje(){return Motor.hoje(this.agora);}};
})();
