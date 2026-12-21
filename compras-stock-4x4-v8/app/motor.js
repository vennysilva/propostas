/*
 * Compras e stock • 4x4 Multitrabalhos
 * Circuito v4, passos 1 a 13. Uma transação por intenção, sem relógio, rede ou DOM.
 * Os limites comparam-se em cêntimos. As quantidades têm até três casas decimais.
 */
'use strict';
(function () {

function verificar(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}
function texto(valor, campo, minimo = 1, maximo = 200) {
  const t = typeof valor === 'string' ? valor.trim() : '';
  verificar(t.length >= minimo && t.length <= maximo && !t.includes('\0'),
    minimo > 1 ? campo + ' deve ter entre ' + minimo + ' e ' + maximo + ' caracteres.' :
      'Indique ' + campo + ' (até ' + maximo + ' caracteres).');
  return t;
}
function opcional(v, maximo = 2000) {
  return v == null || v === '' ? null : texto(v, 'um texto válido', 1, maximo);
}
function data(v, campo = 'a data') {
  verificar(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v, 'Indique ' + campo + ' válida.');
  return v;
}
function decimal(v, casas, campo, aceitaZero = false) {
  const s = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim().replace(',', '.') : '';
  const n = Number(s);
  verificar(/^\d+(?:\.\d+)?$/.test(s) && (s.split('.')[1] || '').length <= casas &&
    n < 10 ** (14 - casas) && (aceitaZero ? n >= 0 : n > 0),
    'Indique ' + campo + (aceitaZero ? ' sem valores negativos' : ' acima de zero') +
      (casas ? ' e com até ' + casas + ' casas decimais.' : ', em número inteiro.'));
  return n;
}
const quantidade = v => decimal(v, 3, 'a quantidade');
const mil = v => Math.round(v * 1000);
const somar = (a,b) => (mil(a) + mil(b)) / 1000;
const subtrair = (a,b) => (mil(a) - mil(b)) / 1000;

// Impressão digital da decisão e dos dados da ação. Mantém a transação IndexedDB
// síncrona inclusive no aparelho em modo de avião. SHA-256, FIPS 180-4, secção 6.2.
function sha256(str) {
  const entrada = new TextEncoder().encode(str);
  const bytes = new Uint8Array(64 * Math.ceil((entrada.length + 9) / 64));
  bytes.set(entrada);
  bytes[entrada.length] = 128;
  const dados = new DataView(bytes.buffer);
  dados.setBigUint64(bytes.length - 8, 8n * BigInt(entrada.length));
  const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const k = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const r = (x,n) => (x >>> n) | (x << (32-n));
  const w = new Uint32Array(64);
  for (let off=0; off<bytes.length; off+=64) {
    for (let i=0; i<16; i++) w[i] = dados.getUint32(off+i*4);
    for (let i=16; i<64; i++) {
      const x=w[i-15], y=w[i-2];
      w[i]=w[i-16]+(r(x,7)^r(x,18)^(x>>>3))+w[i-7]+(r(y,17)^r(y,19)^(y>>>10));
    }
    let [a,b,c,d,e,f,g,t]=h;
    for (let i=0; i<64; i++) {
      const p=t+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+k[i]+w[i];
      const q=(r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c));
      [a,b,c,d,e,f,g,t]=[(p+q)|0,a,b,c,(d+p)|0,e,f,g];
    }
    [a,b,c,d,e,f,g,t].forEach((v,i)=>{ h[i]=(h[i]+v)>>>0; });
  }
  return h.map(x=>x.toString(16).padStart(8,'0')).join('');
}
function assinatura(obj) {
  return sha256(JSON.stringify(obj, (k,v) =>
    !v || typeof v !== 'object' || Array.isArray(v) ? v :
      Object.fromEntries(Object.keys(v).sort().map(chave=>[chave, v[chave]]))));
}

const lisboa = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Lisbon', year:'numeric', month:'2-digit', day:'2-digit'
});
function hoje(agora) { return lisboa.format(new Date(agora)); }
// Datas nos textos para pessoas: dd/mm/aaaa, como no resto do painel.
const pt = d => typeof d === 'string' && d.length === 10 ? d.split('-').reverse().join('/') : d;
function diaDe(v) {
  return typeof v === 'string' && v.length === 10 ? data(v) : hoje(v);
}
const FERIADOS_PT=new Set(['01-01','04-25','05-01','06-10','08-15','10-05','11-01','12-01','12-08','12-25','2026-04-03','2026-04-05','2026-06-04','2027-03-26','2027-03-28','2027-05-27']);
const feriadoPT=iso=>FERIADOS_PT.has(iso.slice(5,10))||FERIADOS_PT.has(iso.slice(0,10));
// Dias úteis: sem sábados, domingos e feriados nacionais.
function diasUteis(de, ate) {
  const d = new Date(de), n = Math.max(0, Math.floor((Date.parse(ate) - d.getTime()) / 86400000));
  let u = 0;
  for (let i=1; i<=n; i++) {
    const x = new Date(d.getTime() + i*86400000);
    if (x.getUTCDay()%6 && !feriadoPT(x.toISOString())) u++;
  }
  return u;
}
const perfis = ['pedir', 'compras', 'gerencia', 'armazem'];
const fases = Object.freeze({
  stock:'Reservado para entrega', levantamento:'Levantamento por autorizar',
  compras:'Por cotar', cotacao:'Em cotação', comparar:'A comparar propostas',
  autorizar:'À espera do Luís', autorizado:'Autorizado, por encomendar',
  encomendado:'Por chegar', chegou:'Chegou, por conferir', conferido:'Conferido, por validar',
  diferenca:'Receção com diferença', disponivel:'Disponível para levantamento',
  entregue:'Entregue do stock', levantado:'Levantado para a obra', recusado:'Pedido recusado'
});
const finais = ['entregue', 'levantado', 'recusado'];
function seta(perfil, de, para) {
  const lista = v => Object.freeze([].concat(v));
  return Object.freeze({perfil:lista(perfil), de:lista(de), para:lista(para)});
}
// A fase de partida e o perfil são verificados antes de ler o conteúdo do comando.
// A fase de chegada é calculada aqui, nunca vem do formulário.
const transicoes = Object.freeze({
  pedir: seta('pedir',null,['stock','levantamento','compras']),
  cotar: seta('compras','compras','cotacao'),
  resposta: seta('compras',['cotacao','comparar','autorizado'],['cotacao','comparar']),
  comparar: seta('compras','cotacao','comparar'),
  propor: seta('compras','comparar',['autorizar','autorizado']),
  perguntar: seta('gerencia','autorizar','autorizar'),
  responder: seta('compras','autorizar','autorizar'),
  retirar: seta('compras','autorizar','comparar'),
  outra: seta('gerencia','autorizar','compras'),
  autorizar: seta('gerencia',['autorizar','levantamento'],['autorizado','stock']),
  recusar: seta('gerencia',['autorizar','levantamento'],'recusado'),
  encomendar: seta('compras','autorizado','encomendado'),
  seguir: seta('compras','encomendado','encomendado'),
  chegou: seta('armazem','encomendado','chegou'),
  conferir: seta('armazem','chegou',['conferido','diferenca']),
  resolver: seta('compras','diferenca','encomendado'),
  validar: seta('armazem','conferido',['encomendado','disponivel']),
  entregar: seta('armazem',['stock','disponivel'],['entregue','levantado']),
  devolver: seta('armazem',['entregue','levantado'],['entregue','levantado']),
  regras: seta('gerencia',null,null),
  relatorio: seta(['compras','gerencia'],null,null)
});

const falta = p => subtrair(subtrair(p.qtd,p.reservado),p.recebido);
const pendente = p => !finais.includes(p.fase);
function disponivel(s, id) {
  const a = s.artigos.find(x=>x.id===id);
  if (!a || a.stock == null) return null;
  let n = mil(a.stock);
  for (const p of s.pedidos)
    if (p.artigoId === id && pendente(p)) n -= mil(p.reservado) + mil(p.recebido);
  return n / 1000;
}
const cent = v => Math.round(v*100);
// Os dois totais de uma cotação referem-se à única linha na unidade e
// quantidade pedidas e já incluem portes e encargos. Nunca se somam duas vezes.
function valor(c, comIva) {
  if (!c || !c.qtdCompleta || c.semIva == null || c.semIva <= 0) return null;
  if (!comIva) return cent(c.semIva);
  if (c.comIva != null) return cent(c.comIva);
  return Number((BigInt(cent(c.semIva))*123n+99n)/100n);
}
// Regra fixa, confirmada a 18/12/2026: a partir de 100,00 € com IVA, inclusive,
// decide a Gerência. Não depende do estado nem de nenhuma ação: nenhum perfil a pode mudar.
const LIMITE_CENT = 10000;
function exige(s,p,c) {
  const v=valor(c,true);
  return !!p.sempreGerencia || v == null || v >= LIMITE_CENT;
}
// As percentagens de partida são as avaliações do catálogo de ensaio. Uma
// resposta em branco nunca entra no denominador desse critério.
function estatistica(s,id) {
  const base=s.fornecedores.find(f=>f.id===id)?.est;
  const resultados=s.pedidos.filter(p=>p.estatistica?.f===id).map(p=>p.estatistica);
  const n=(base?.n || 0)+resultados.length;
  if (!n) return null;
  const total={n};
  for(const k of ['prazo','qtd','preco','carac']){
    const conhecidos=resultados.filter(x=>typeof x[k]==='boolean');
    const anteriores=base?.[k]!=null && base.n>0 ? base.n : 0;
    const positivos=(anteriores ? base[k]*anteriores : 0)+100*conhecidos.filter(x=>x[k]).length;
    const avaliados=anteriores+conhecidos.length;
    total[k]=avaliados ? Math.round(positivos/avaliados) : null;
  }
  return total;
}
function comparar(s,p,agora) {
  const dia = diaDe(agora), dias = diasUteis(dia,p.prazo);
  const urgente = p.urgencia >= 3 || dias <= 5;
  const rs = p.cotacoes.filter(c=>c.estado==='respondeu');
  const fornecedor = c=>s.fornecedores.find(f=>f.id===c.f);
  const prazo = c=>c.dias, custo = c=>valor(c,true), distancia = c=>fornecedor(c)?.km;
  function menor(lista, ...criterios) {
    return lista.filter(c=>criterios[0](c)!=null).sort((a,b)=>{
      for (const crit of criterios) {
        const d=(crit(a)??Infinity)-(crit(b)??Infinity);
        if(d) return d;
      }
      return 0;
    })[0] || null;
  }
  const completas = rs.filter(c=>c.cumpre && c.qtdCompleta);
  const elegiveis = completas.filter(c=>{
    const f=fornecedor(c);
    const fiabilidade = f?.fiabilidade ?? estatistica(s,c.f)?.prazo;
    return ativo(s,c.f) && fiabilidade!=null && fiabilidade >= 85 && custo(c)!=null &&
      (!c.validade || c.validade>=dia) &&
      !s.pedidos.some(x=>x.escolhida?.f===c.f && x.ne && x.prevista && x.prevista<dia &&
        ['encomendado','diferenca'].includes(x.fase));
  });
  const aTempo = elegiveis.filter(c=>c.dias!=null && c.dias<=dias);
  const lista = aTempo.length ? aTempo : elegiveis;
  const melhor = urgente ? menor(lista,prazo,custo,distancia) : menor(lista,custo,prazo,distancia);
  const regra = 'Só contam propostas válidas e completas, com valor conhecido, fiabilidade de pelo menos 85\u00a0% e sem entregas em atraso.';
  const porque = melhor
    ? (urgente ? 'O prazo aperta. Pesa a rapidez.' : 'Há tempo até ao prazo. Pesa o preço.') +
      (aTempo.length ? ' Esta proposta chega a tempo.' : ' Nenhuma proposta elegível garante a entrega a tempo.') +
      ' ' + regra
    : 'Sem recomendação. ' + regra + (urgente ? ' É preciso conhecer o prazo de entrega.' : '');
  return {melhor,barato:menor(rs,custo),rapido:menor(rs,prazo),perto:menor(rs,distancia),
    carac:menor(completas,custo)||completas[0]||null,porque,respostas:rs.length};
}
function classificar(s,p,dia) {
  const t = comparar(s,p,dia);
  verificar(t.respostas>0, 'Registe pelo menos uma resposta antes de comparar.');
  p.comparacao = {melhor:t.melhor?.f??null,barato:t.barato?.f??null,
    perto:t.perto?.f??null,rapido:t.rapido?.f??null,carac:t.carac?.f??null,
    porque:t.porque,dia};
}
function foto(v,ator) {
  if (v == null || v==='') return null;
  verificar(typeof v==='string' && (ator.servidor ?
    /^\/api\/foto\/[a-f0-9]{64}$/.test(v) :
    v.length<=1400000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(v)),
    'Escolha uma fotografia JPEG até 1 MB.');
  return v;
}
function ref(s,prefixo) {
  const n = (s.numeracao || (s.numeracao={})) ;
  n[prefixo]=(n[prefixo]??0)+1;
  return prefixo+'-'+String(n[prefixo]).padStart(4,'0');
}
function ativo(s,id) {
  return s.fornecedores.some(f=>f.id===id && f.ativo!==false && !f.bloqueado);
}
function escolhivel(s,p,id,dia) {
  const c=p.cotacoes.find(x=>x.f===id && x.estado==='respondeu');
  verificar(c && ativo(s,id),'Escolha uma resposta deste pedido e de um fornecedor ativo.');
  verificar(c.cumpre && c.qtdCompleta, 'A proposta tem de cumprir as características e a quantidade pedidas.');
  verificar(!c.validade || c.validade>=dia,'A validade da cotação terminou. Peça uma nova resposta.');
  return c;
}
function aplicar(estado,a,ator,agora) {
  verificar(a && typeof a.tipo==='string' && Object.prototype.hasOwnProperty.call(transicoes,a.tipo),'Ação fora do circuito de compras.');
  const acao=transicoes[a.tipo], chave=texto(a.chave,'uma chave da ação',1,128);
  verificar(ator && acao.perfil.includes(ator.perfil),'Este perfil não pode executar a ação. Perfil necessário: '+
    acao.perfil.map(k=>({pedir:'Quem pede',gerencia:'Gerência',armazem:'Armazém',compras:'Compras'})[k]).join(' ou ')+'.');
  const atorId=texto(ator.id,'a identificação de quem fez a ação');
  const autor=texto(ator.nome,'a identificação do posto');
  const hash=assinatura(a), anterior=estado.eventos.find(e=>e.chave===chave);
  if(anterior) {
    verificar(anterior.atorId===atorId && anterior.perfil===ator.perfil && anterior.hash===hash,
      'A chave já foi usada com outra ação ou por outro posto.');
    return estado;
  }
  const s=typeof structuredClone==='function' ? structuredClone(estado) : JSON.parse(JSON.stringify(estado)), dia=hoje(agora);
  let p=null;
  if(acao.de[0]===null) verificar(a.ref==null || a.ref==='','Esta ação não altera um pedido existente.');
  else {
    p=s.pedidos.find(x=>x.ref===a.ref);
    verificar(p,'Escolha um pedido existente.');
    verificar(acao.de.includes(p.fase),'Ação bloqueada em «'+fases[p.fase]+'». Só é possível em «'+
      acao.de.map(k=>fases[k]).join('» ou «')+'».');
  }
  const antes=p?.fase??null;
  const evento={tipo:a.tipo,perfil:ator.perfil,autor,atorId,quando:agora,chave,hash,antes,texto:null};
  s.eventos.push(evento);
  const sistema=(tipo,descr)=>s.eventos.push({tipo,ref:p?.ref??null,perfil:'sistema',autor:'Sistema',
    atorId:'sistema',quando:agora,texto:descr,origem:chave});
  const aviso=(para,t)=>s.avisos.push({para,ref:p?.ref??null,quando:agora,texto:t});
  const motivo=(min=5)=>texto(a.motivo,'O motivo',min,2000);
  // Não há pedido sem obra. Vale o número exato de uma obra aberta da lista; o formato não se impõe
  // (a exportação real tem P26012, 260123, P24001.C6 e P24000.F).
  const obraAberta=obra=>{
    verificar(typeof obra==='string' && obra.trim()!=='','Não há pedido sem obra. Indique o número exato da obra.');
    verificar(s.obras.some(x=>x.n===obra && x.aberta===true),
      'Escolha uma obra aberta, pelo número exato. Uma obra encerrada não aceita pedidos nem saídas.');
  };
  const artigo=()=>s.artigos.find(x=>x.id===p.artigoId);
  const entrada=()=>p.rececoes[p.rececoes.length-1];
  const movimento=(tipo,qtd,loc)=>{
    const x={tipo,ref:p.ref,obra:p.obra,artigoId:p.artigoId,qtd,loc,quando:agora,autor,atorId,chave};
    if(tipo==='saida') x.levantou=p.levantou;
    if(tipo==='entrada') x.rc=entrada().ref;
    (s.movimentos || (s.movimentos=[])).push(x);
  };
  const prateleira=()=>{
    const loc=texto(a.loc,'a prateleira',1,60);
    const x=artigo();
    verificar(!x || !x.loc || !x.stock || x.loc===loc,'O saldo deste artigo permanece na prateleira '+x?.loc+'. Confirme a mesma localização.');
    return loc;
  };
  const prevista=()=>{
    if(a.prevista==null || a.prevista==='') return null;
    const d=data(a.prevista,'uma data prevista');
    verificar(d>=dia,'A nova data prevista não pode ficar no passado.');
    return d;
  };
  switch (a.tipo) {
    case 'pedir': {
      verificar(a.confirmado===true,'Reveja e confirme o pedido antes de o registar.');
      obraAberta(a.obra);
      const q=quantidade(a.qtd), un=texto(a.un,'a unidade',1,30);
      const prazo=data(a.prazo,'uma data de entrega'), material=texto(a.material,'o material',1,500);
      verificar(prazo>=dia,'O prazo de entrega não pode ficar no passado.');
      const x=a.artigoId ? s.artigos.find(t=>t.id===a.artigoId && t.ativo!==false) : null;
      verificar(!a.artigoId || x,'Escolha um artigo ativo ou escreva a descrição livre.');
      verificar(!x || x.un===un,'A unidade deste artigo é '+x?.un+'.');
      const urgencia=decimal(a.urgencia??2,0,'a urgência');
      verificar(urgencia<=5,'A urgência deve estar entre 1 e 5.');
      const notas=opcional(a.notas);
      verificar(urgencia<4 || notas?.length>=5,'Justifique a urgência nas notas, com pelo menos 5 caracteres.');
      const livre=x ? disponivel(s,x.id) : null;
      const reservado=livre==null ? 0 : Math.min(q,Math.max(0,livre));
      const r={...s.regras};
      p={ref:ref(s,'PI'),quem:autor,autorId:atorId,quando:agora,obra:a.obra,artigoId:x?.id??null,
        material:x?.nome??material,qtd:q,un,prazo,notas,fornSug:opcional(a.fornSug,200),foto:foto(a.foto,ator),
        urgencia,regras:r,reservado,recebido:0,devolvido:0,pc:null,cotacoes:[],escolhida:null,
        justificacao:null,compradoSem:false,ne:null,prevista:null,seguimento:[],rececoes:[],
        fase:reservado<q?'compras':r.levantarPrecisa?'levantamento':'stock'};
      s.pedidos.push(p);
      evento.texto='Pedido de '+q+' '+un+' de '+p.material+' confirmado para a obra '+p.obra+'.';
      sistema('verificarStock', livre==null?'Sem saldo confirmado. Não foi feita reserva.':
        'Stock verificado. Disponível antes do pedido: '+livre+' '+un+'. Reservado: '+reservado+' '+un+'.');
      if(p.fase==='compras') {
        p.pc=ref(s,'PC');
        sistema('abrirCompra','Pedido de compra '+p.pc+' para '+falta(p)+' '+un+'.');
        aviso(['compras'],p.pc+' · Por cotar, '+falta(p)+' '+un+' de '+p.material+' para a obra '+p.obra+'.');
      } else if(p.fase==='levantamento') aviso(['gerencia'],p.ref+' · Levantamento por autorizar para a obra '+p.obra+'.');
      else aviso(['armazem'],p.ref+' · Separar '+q+' '+un+' de '+p.material+' para a obra '+p.obra+'.');
      break;
    }
    case 'cotar': {
      const ids=a.fornecedores, min=Math.max(5,p.regras.minimo);
      verificar(Array.isArray(ids) && ids.length>=min && new Set(ids).size===ids.length &&
        ids.every(id=>ativo(s,id)), 'Escolha pelo menos '+min+' fornecedores ativos e distintos, sem repetições.');
      p.cotacoes=ids.map(f=>({f,estado:'aguarda',pedidoEm:agora,semIva:null,comIva:null,dias:null,
        cumpre:null,qtdCompleta:null,validade:null}));
      p.fase='cotacao';
      evento.texto='Consulta registada para '+ids.length+' fornecedores. Sem envio externo.';
      evento.detalhes={fornecedores:ids.slice(),excluidos:s.fornecedores.filter(f=>!ids.includes(f.id)).map(f=>f.id)};
      break;
    }
    case 'resposta': {
      // A única correção admitida depois da decisão é a atualização da
      // cotação escolhida que entretanto caducou, antes de emitir a NE.
      const renovacao=p.fase==='autorizado';
      if (renovacao) {
        verificar(!p.ne && p.escolhida?.validade && p.escolhida.validade<dia &&
          p.escolhida.f===a.f,'Ação bloqueada em «Autorizado». Só pode atualizar a cotação escolhida se já tiver caducado e ainda não existir encomenda.');
        verificar(!a.validade || data(a.validade)>=dia,'Não se pode renovar uma aprovação com uma cotação já caducada.');
        p.sempreGerencia=true;
        p.compradoSem=false;
        p.fase='comparar';
        p.escolhida=null; p.aprovacao=null; p.justificacao=null;
        p.pergunta=null; p.resposta=null;
        sistema('caducidade','A aprovação anterior caducou. A nova proposta terá de passar pela gerência.');
        aviso(['gerencia'],p.pc+' · Cotação caducada. A próxima proposta exigirá nova decisão.');
      }
      const c=p.cotacoes.find(x=>x.f===a.f);
      verificar(c && ativo(s,a.f),'O fornecedor tem de constar desta consulta e estar ativo.');
      const dinheiro=v=>v==null || v==='' ? null : decimal(v,2,'o valor total');
      const semIva=dinheiro(a.semIva), comIva=dinheiro(a.comIva);
      verificar(comIva==null || semIva==null || comIva>=semIva,'O total com IVA não pode ser inferior ao total sem IVA.');
      const dias=a.dias==null || a.dias==='' ? null : decimal(a.dias,0,'o prazo',true);
      verificar(dias==null || dias<10000,'Confirme o prazo de entrega em dias úteis.');
      verificar(typeof a.cumpre==='boolean' && typeof a.qtdCompleta==='boolean',
        'Confirme as características e a quantidade da proposta.');
      if(c.estado==='respondeu') (p.respostasAnteriores || (p.respostasAnteriores=[])).push({...c});
      Object.assign(c,{estado:'respondeu',quando:agora,semIva,comIva,dias,cumpre:a.cumpre,
        qtdCompleta:a.qtdCompleta,validade:a.validade?data(a.validade):null,
        km:s.fornecedores.find(f=>f.id===a.f).km??null});
      evento.texto='Resposta à consulta registada.';
      evento.detalhes={cotacao:{...c}};
      if(p.fase==='comparar') classificar(s,p,dia);
      break;
    }
    case 'comparar':
      classificar(s,p,dia);
      p.fase='comparar';
      evento.texto='Propostas comparadas por distância, preço, prazo, características e quantidade.';
      evento.detalhes={comparacao:p.comparacao};
      break;
    case 'propor': {
      const c=escolhivel(s,p,a.f,dia);
      classificar(s,p,dia);
      const precisa=exige(s,p,c);
      const outra=p.comparacao.melhor!=null && p.comparacao.melhor!==a.f;
      p.justificacao=(!precisa || outra) ? texto(a.justificacao,'A justificação',5,2000):opcional(a.justificacao);
      p.escolhida={...c};
      p.compradoSem=!precisa;
      p.fase=precisa?'autorizar':'autorizado';
      p.pergunta=null; p.resposta=null;
      p.motivo=null;
      if(precisa) p.sempreGerencia=true;
      else p.aprovacao={atorId,quando:agora,sha256:assinatura(c)};
      evento.texto=precisa?'Proposta submetida à gerência.':'Compra justificada e comunicada à gerência.';
      evento.detalhes={escolhida:p.escolhida,comparacao:p.comparacao,justificacao:p.justificacao};
      aviso(['gerencia'],p.pc+' · '+(precisa?'Proposta para decidir.':'Compra justificada para conhecimento.'));
      break;
    }
    case 'perguntar':
      verificar(!p.pergunta || p.resposta,'Há uma pergunta por responder.');
      p.pergunta=texto(a.pergunta,'A pergunta',5,2000);
      p.resposta=null;
      evento.texto='A gerência pediu mais informação.';
      evento.detalhes={pergunta:p.pergunta};
      aviso(['compras'],p.pc+' · A gerência pediu mais informação.');
      break;
    case 'responder':
      verificar(p.pergunta && !p.resposta,'Não há uma pergunta da gerência por responder.');
      p.resposta=texto(a.resposta,'A resposta',5,2000);
      evento.texto='As compras responderam à gerência.';
      evento.detalhes={resposta:p.resposta};
      aviso(['gerencia'],p.pc+' · Resposta das compras registada.');
      break;
    case 'retirar':
    case 'outra':
      p.motivo=motivo(a.tipo==='retirar'?10:5);
      p.sempreGerencia=true;
      p.fase=a.tipo==='retirar'?'comparar':'compras';
      if(a.tipo==='outra') {
        (p.consultasAnteriores || (p.consultasAnteriores=[])).push({cotacoes:p.cotacoes,comparacao:p.comparacao,quando:agora});
        p.cotacoes=[]; p.comparacao=null;
      }
      p.escolhida=null; p.justificacao=null; p.pergunta=null; p.resposta=null;
      evento.texto=a.tipo==='retirar'?'As compras retiraram a proposta.':'A gerência pediu nova consulta.';
      evento.detalhes={motivo:p.motivo};
      aviso([a.tipo==='retirar'?'gerencia':'compras'],p.pc+' · '+evento.texto);
      break;
    case 'autorizar':
      if(p.fase==='levantamento') {
        p.fase='stock';
        evento.texto='Levantamento autorizado.';
        aviso(['armazem','pedir'],p.ref+' · Levantamento autorizado para a obra '+p.obra+'.');
      } else {
        verificar(!p.pergunta || p.resposta,'Aguarde a resposta das compras.');
        const c=escolhivel(s,p,p.escolhida.f,dia);
        verificar(assinatura(c)===assinatura(p.escolhida),'A resposta mudou. Peça nova cotação.');
        p.aprovacao={atorId,quando:agora,sha256:assinatura(c)};
        p.fase='autorizado';
        evento.texto='Compra autorizada pela gerência.';
        evento.detalhes={escolhida:p.escolhida,aprovacao:p.aprovacao};
        aviso(['compras'],p.pc+' · Compra autorizada. Pode emitir a nota de encomenda.');
      }
      break;
    case 'recusar':
      p.motivo=motivo();
      evento.texto=(p.fase==='levantamento'?'Levantamento':'Pedido de compra')+' recusado pela gerência.';
      evento.detalhes={motivo:p.motivo};
      p.fase='recusado';
      if(p.reservado) sistema('libertar','Reserva libertada para o stock disponível.');
      aviso(['compras','pedir','armazem'],p.ref+' · '+evento.texto);
      break;
    case 'encomendar': {
      const c=escolhivel(s,p,p.escolhida.f,dia);
      verificar(assinatura(c)===p.aprovacao?.sha256 && assinatura(p.escolhida)===p.aprovacao.sha256,
        'A encomenda exige a cotação que foi aprovada.');
      verificar(['501','502'].includes(a.tipoCG),'Escolha o documento 501 ou 502 do CentralGest.');
      const serie=texto(a.serie,'a série do documento',1,20).toUpperCase();
      const numero=texto(a.numero,'o número do documento',1,20).replace(/^0+(?=[0-9])/,'');
      verificar(/^[1-9]\d*$/.test(numero),'Indique um número de documento válido.');
      verificar(!s.pedidos.some(x=>x.tipoCG===a.tipoCG && x.serie===serie && x.numero===numero),
        'Já existe uma nota com este tipo, série e número do CentralGest.');
      p.ne=ref(s,'NE'); p.tipoCG=a.tipoCG; p.serie=serie; p.numero=numero;
      p.prevista=p.previstaOriginal=prevista();
      p.encomendadaEm=agora;
      p.fase='encomendado';
      evento.texto='Nota de encomenda '+p.ne+' registada com a referência '+p.tipoCG+'/'+serie+'/'+numero+'.';
      aviso(perfis.slice(),p.ne+' · '+p.material+' para a obra '+p.obra+'. Entrega '+(p.prevista?pt(p.prevista):'por confirmar')+'.');
      sistema('avisar','Aviso de encomenda disponível para todos os setores.');
      break;
    }
    case 'seguir': {
      const nota=texto(a.nota,'o contacto ou ponto de situação',1,2000);
      if (p.prevista && p.prevista<dia) lembrete(s,p,dia,agora,chave);
      if(a.prevista && a.prevista!==p.prevista) {
        p.prevista=prevista();
        if(!p.previstaOriginal) p.previstaOriginal=p.prevista;
        aviso(['pedir','armazem'],p.ne+' · Nova previsão de entrega para a obra '+p.obra+' em '+pt(p.prevista)+'.');
        sistema('novaData','Nova data prevista de entrega em '+pt(p.prevista)+'.');
      }
      p.seguimento.push({prevista:p.prevista,nota,quando:agora,autor,atorId});
      evento.texto='Seguimento registado. Por receber '+falta(p)+' '+p.un+'.';
      evento.detalhes={nota};
      break;
    }
    case 'chegou':
      verificar(p.seguimento.length,'As compras têm de registar o seguimento da encomenda antes da receção.');
      p.chegouEm=agora;
      p.fase='chegou';
      evento.texto='Chegada registada. Falta conferir o material.';
      break;
    case 'conferir': {
      const qtd=quantidade(a.qtd);
      verificar(['bom','danificado','errado','a_mais'].includes(a.estado),'Confirme o estado do material.');
      verificar(typeof a.caracteristicas==='boolean','Confirme as características do material.');
      verificar(a.precoOk==null || typeof a.precoOk==='boolean','Confirme o preço ou deixe por confirmar.');
      verificar(a.estado!=='a_mais' || qtd>falta(p),'A quantidade indicada não excede a quantidade em falta.');
      const estado=qtd>falta(p)&&a.estado==='bom'?'a_mais':a.estado;
      const nc=estado!=='bom' || !a.caracteristicas || a.precoOk===false;
      const r={ref:ref(s,'RC'),qtd,estado,motivo:nc?motivo():opcional(a.motivo),
        foto:foto(a.foto,ator),guia:opcional(a.guia,100),caracteristicas:a.caracteristicas,
        precoOk:a.precoOk??null,loc:null,quando:agora,chegouEm:p.chegouEm,conferiu:autor,
        conferiuId:atorId,validada:false,resolvida:false,nc:nc?ref(s,'NC'):null};
      p.rececoes.push(r);
      p.fase=nc?'diferenca':'conferido';
      evento.texto=r.ref+' · Conferência de '+qtd+' '+p.un+'. '+(nc?'Diferença sem entrada no stock.':'Aguarda validação.');
      if(nc) {
        aviso(['compras','gerencia'],r.nc+' · Diferença na receção '+r.ref+' para '+p.ne+'.');
        sistema('diferenca',r.nc+' · Material separado para resolução pelas compras.');
      }
      break;
    }
    case 'resolver': {
      const r=entrada();
      r.resolucao=motivo(); r.resolvida=true; r.resolvidaEm=agora; r.resolveu=autor;
      p.fase='encomendado';
      evento.texto=r.nc+' · Diferença resolvida sem entrada. Aguarda substituição.';
      evento.detalhes={motivo:r.resolucao};
      aviso(['armazem','pedir'],p.ne+' · Aguardamos a substituição do material.');
      break;
    }
    case 'validar': {
      const r=entrada(),loc=prateleira();
      verificar(!r.validada && !r.nc && r.estado==='bom' && r.caracteristicas && r.qtd<=falta(p),
        'A entrada exige uma conferência sem diferenças e uma quantidade em falta.');
      if(!p.artigoId) {
        p.artigoId=ref(s,'LIVRE');
        s.artigos.push({id:p.artigoId,nome:p.material,un:p.un,stock:null,minimo:null,loc,
          tipo:'outro',comprado:true,chaves:p.material,preco:null});
      }
      const x=artigo();
      x.stock=x.stock==null?r.qtd:somar(x.stock,r.qtd);
      x.loc=loc; x.comprado=true;
      Object.assign(r,{validada:true,loc,validadaEm:agora,validou:autor,validouId:atorId});
      p.recebido=somar(p.recebido,r.qtd);
      movimento('entrada',r.qtd,loc);
      evento.texto=r.ref+' · Entrada validada de '+r.qtd+' '+p.un+' na prateleira '+loc+'.';
      if(falta(p)>0) {
        p.fase='encomendado';
        aviso(['compras','pedir'],p.ne+' · Receção parcial. Faltam '+falta(p)+' '+p.un+'.');
        sistema('parcial','A reserva continua ativa. Ainda faltam '+falta(p)+' '+p.un+'.');
      } else {
        p.fase='disponivel';
        aviso(['compras','gerencia','pedir'],p.ref+' · '+p.material+' disponível para a obra '+p.obra+'.');
        sistema('disponivel','Quantidade completa e disponível para levantamento.');
        const rs=p.rececoes;
        p.estatistica={f:p.escolhida.f,prazo:p.previstaOriginal?hoje(r.chegouEm)<=p.previstaOriginal:null,
          qtd:rs.length===1 && !r.nc,preco:rs.some(t=>t.precoOk===false)?false:rs.every(t=>t.precoOk===true)?true:null,
          carac:rs.every(t=>t.caracteristicas && t.estado!=='errado' && t.estado!=='danificado')};
        sistema('estatistica','Desempenho do fornecedor registado. Os critérios desconhecidos ficam por confirmar.');
        aviso(['compras','gerencia'],p.ne+' · Estatística do fornecedor atualizada.');
      }
      break;
    }
    case 'entregar': {
      obraAberta(p.obra);
      const n=texto(a.levantou,'quem levantou o material',1,100), x=artigo();
      verificar(falta(p)===0 && x && x.stock!=null && x.stock>=p.qtd && disponivel(s,x.id)>=0,
        'Só pode sair a quantidade completa reservada para a obra.');
      p.levantou=n; p.levantadoEm=agora;
      p.fase=p.fase==='stock'?'entregue':'levantado';
      x.stock=subtrair(x.stock,p.qtd);
      movimento('saida',-p.qtd,x.loc);
      evento.texto='Saída para a obra '+p.obra+'. Levantamento por '+n+'.';
      aviso(['pedir'],p.ref+' · Material entregue para a obra '+p.obra+'.');
      sistema('fecho','Pedido satisfeito e fechado.');
      break;
    }
    case 'devolver': {
      const q=quantidade(a.qtd),x=artigo(),loc=prateleira();
      verificar(q<=subtrair(p.qtd,p.devolvido),'A devolução excede a quantidade levantada que ainda não foi devolvida.');
      p.devolvido=somar(p.devolvido,q); x.stock=somar(x.stock,q); x.loc=loc;
      movimento('devolucao',q,loc);
      evento.texto='Devolução de '+q+' '+p.un+' da obra '+p.obra+' na prateleira '+loc+'.';
      break;
    }
    case 'regras':
      // Só a regra do levantamento, ainda por confirmar com o Luís, se pode ensaiar.
      verificar(!ator.servidor,'A simulação das regras só está disponível no ensaio local.');
      verificar(Object.keys(a).every(k=>['tipo','ref','chave','levantarPrecisa'].includes(k)),
        'A regra dos 100,00 € com IVA é fixa. Só a regra do levantamento pode ser ensaiada.');
      verificar(typeof a.levantarPrecisa==='boolean','Indique se o levantamento precisa de autorização.');
      s.regras.levantarPrecisa=a.levantarPrecisa;
      evento.texto='Regra do levantamento alterada no ensaio, apenas para os próximos pedidos.';
      evento.detalhes={levantarPrecisa:a.levantarPrecisa};
      break;
    case 'relatorio':
      evento.texto='Relatório diário atualizado.';
      break;
  }
  // 9b corre em paralelo a partir da primeira NE. Guarda-se uma única
  // fotografia por dia, atualizada sempre que existe uma alteração.
  if(a.tipo==='relatorio' || (p && (s.pedidos.some(x=>x.ne) || s.relatorios.some(x=>x.dia===dia)))) {
    const abertos=s.pedidos.filter(pendente);
    const atrasados=abertos.filter(x=>x.fase==='encomendado' && x.prevista && x.prevista<dia);
    for(const x of atrasados) lembrete(s,x,dia,agora,chave);
    const t='Em aberto: '+abertos.length+'. Em atraso: '+atrasados.length+'. Diferenças por resolver: '+
      abertos.filter(x=>x.fase==='diferenca').length+'.';
    const novo=!s.relatorios.some(x=>x.dia===dia);
    s.relatorios=s.relatorios.filter(x=>x.dia!==dia);
    s.relatorios.push({dia,quando:agora,texto:t,linhas:abertos.map(x=>({ref:x.ref,fase:x.fase,obra:x.obra,
      autorId:x.autorId,prevista:x.prevista,material:x.material}))});
    if (novo) {
      s.avisos.push({para:perfis.slice(),ref:null,quando:agora,texto:'Relatório do dia '+pt(dia)+' disponível.'});
      if (p) sistema('relatorioAutomatico','Relatório diário preparado para os setores envolvidos.');
    }
  }
  verificar(acao.para.includes(p?.fase??null),'Transição de estado não prevista neste circuito.');
  evento.ref=p?.ref??null;
  evento.depois=p?.fase??null;
  s.versao++;
  return s;
}
function lembrete(s,p,dia,quando,origem) {
  const lista=s.lembretes || (s.lembretes=[]);
  if(lista.some(x=>x.ref===p.ref && x.dia===dia)) return;
  lista.push({ref:p.ref,dia,quando,f:p.escolhida.f,texto:'A encomenda '+p.ne+
    ' tinha entrega prevista para '+pt(p.prevista)+'. Agradecemos a confirmação de uma nova data para o material em falta.'});
  s.eventos.push({tipo:'lembrete',ref:p.ref,perfil:'sistema',atorId:'sistema',autor:'Sistema',
    quando,origem,texto:'Lembrete de atraso preparado. Sem envio externo.'});
}
const Motor=Object.freeze({aplicar,fases,transicoes,disponivel,comparar,exige,hoje,estatistica,feriado:feriadoPT,limite:LIMITE_CENT/100});
globalThis.Motor=Motor;
if(typeof module!=='undefined' && module.exports) module.exports=Motor;
})();
