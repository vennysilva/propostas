/* Apenas para ensaio. Todos os registos, relações comerciais e preços são fictícios. */
(function(){
'use strict';
// Preços unitários sem IVA. O arredondamento a cêntimos faz-se no total da linha.
const ARTIGOS = [
  { id: "PI-M8", nome: "Parafuso inox M8 × 30", un: "un", stock: 500, loc: "A1-E03-P2", preco: 0.12, tipo: "parafuso", comprado: true, chaves: "parafusos aco inoxidavel a2 sextavado" },
  { id: "GC-13", nome: "Gesso cartonado 13 mm, placa 2000 × 1200", un: "placa", stock: 12, loc: "B2-E01-P1", preco: 6.4, tipo: "placa", comprado: true, chaves: "placa parede divisoria teto falso" },
  { id: "CH-S3", nome: "Chapa aço S235 3 mm, 2000 × 1000", un: "folha", stock: 4, loc: "PQ-CHAPA-P1", preco: 60.975, tipo: "placa", comprado: true, chaves: "chapa ferro folha laminada" },
  { id: "DC-125", nome: "Disco de corte inox 125 mm", un: "un", stock: 30, loc: "A1-E02-P4", preco: 1.35, tipo: "disco", comprado: true, chaves: "disco rebarbadora corte abrasivo" },
  { id: "FV-25", nome: "Fita de vedação butílica 25 mm, rolo 10 m", un: "rolo", stock: 0, loc: "A2-E01-P4", preco: 13.549, tipo: "fita", comprado: true, chaves: "fita vedante isolamento juntas" },
  { id: "PE-4L", nome: "Primário epóxi cinzento, lata 4 L", un: "lata", stock: 2, loc: "C1-E01-P2", preco: 39.84, tipo: "lata", comprado: true, chaves: "tinta primario anticorrosivo" },
  { id: "TR-40", nome: "Tubo retangular 40 × 20 × 2 mm, barra 6 m", un: "barra", stock: 18, loc: "PQ-TUBO-P2", preco: 6.775, tipo: "tubo", comprado: true, chaves: "tubo ferro perfil retangular" },
  { id: "RR-1500", nome: "Rodízio com travão 1500 kg", un: "un", stock: 0, loc: null, preco: 62, tipo: "roda", comprado: false, chaves: "rodizio giratorio roda rotativa industrial travao poliuretano" },
  { id: "PS-450", nome: "Painel solar 450 W monocristalino", un: "un", stock: 0, loc: null, preco: 118, tipo: "painel", comprado: false, chaves: "painel fotovoltaico modulo solar" },
];
const FORNECEDORES = [
  { id: "F1", nome: "Fornecedor Alfa", km: 6, habitual: true, f: 1.00, dias: 2, tipos: ["parafuso", "disco", "fita", "roda", "tubo"], est: { n: 14, prazo: 93, qtd: 100, preco: 93, carac: 100 } },
  { id: "F2", nome: "Fornecedor Beta", km: 14, habitual: true, f: 0.94, dias: 4, tipos: ["placa", "tubo", "parafuso", "roda"], est: { n: 22, prazo: 77, qtd: 95, preco: 100, carac: 95 } },
  { id: "F3", nome: "Fornecedor Gama", km: 31, habitual: true, f: 0.97, dias: 3, tipos: ["lata", "fita", "placa"], est: { n: 9, prazo: 89, qtd: 100, preco: 89, carac: 100 } },
  { id: "F4", nome: "Fornecedor Delta", km: 48, habitual: true, f: 0.90, dias: 5, tipos: ["disco", "parafuso", "fita", "lata", "roda", "painel"], est: { n: 11, prazo: 64, qtd: 91, preco: 100, carac: 82 } },
  { id: "F5", nome: "Fornecedor Épsilon", km: 11, habitual: true, f: 1.06, dias: 1, tipos: ["placa", "fita", "lata", "parafuso", "tubo", "painel"], est: { n: 17, prazo: 100, qtd: 94, preco: 82, carac: 94 } },
  { id: "F6", nome: "Fornecedor Zeta", km: 212, habitual: false, f: 0.86, dias: 6, tipos: ["roda"], est: null },
  { id: "F7", nome: "Fornecedor Eta", km: 290, habitual: false, f: 0.82, dias: 7, tipos: ["parafuso", "disco", "fita", "roda", "tubo", "placa"], est: null },
  { id: "F8", nome: "Fornecedor Teta", km: 240, habitual: false, f: 0.95, dias: 5, tipos: ["painel"], est: null },
  { id: "F9", nome: "Fornecedor Iota", km: 38, habitual: false, f: 1.02, dias: 3, tipos: ["roda", "painel", "tubo", "lata", "disco"], est: null },
];
// Vale o número exato da obra, tal como vem do ProdFlux e do CentralGest. Formatos vistos na exportação
// real: P26012, 260123, P24001.C6 e P24000.F. As despesas internas também têm obra: P26008 contabilidade
// e P26009 informática. As restantes obras desta lista são de ensaio.
const OBRAS = [
  { n:'P26001',nome:'Pavilhão Norte',cliente:'Cliente de ensaio A',aberta:true },
  { n:'P26002',nome:'Oficina Sul',cliente:'Cliente de ensaio B',aberta:true },
  { n:'P26003',nome:'Bancada Poente',cliente:'Cliente de ensaio C',aberta:true },
  { n:'P26004',nome:'Cobertura Nascente',cliente:'Cliente de ensaio D',aberta:false },
  { n:'260123',nome:'Portão de ensaio',cliente:'Cliente de ensaio E',aberta:true },
  { n:'P24001.C6',nome:'Estrutura de ensaio, fase C6',cliente:'Cliente de ensaio F',aberta:true },
  { n:'P24000.F',nome:'Fabrico de ensaio',cliente:'Cliente de ensaio G',aberta:true },
  { n:'P26008',nome:'Contabilidade',cliente:'Despesa interna',aberta:true,interna:true },
  { n:'P26009',nome:'Informática',cliente:'Despesa interna',aberta:true,interna:true }
];
const postos={
  oficina:{id:'oficina-01',perfil:'pedir',nome:'Oficina 01'},
  obra:{id:'obra-01',perfil:'pedir',nome:'Obra 01'},
  compras:{id:'compras-01',perfil:'compras',nome:'Compras 01'},
  armazem:{id:'armazem-01',perfil:'armazem',nome:'Armazém 01'},
  gerencia:{id:'gerencia-01',perfil:'gerencia',nome:'Gerência 01'}
};
function inicial(agora,exemplos=true){
  const m=globalThis.Motor || require('./motor.js');
  const min=[100,5,3,10,5,3,null,null,null];
  let e=JSON.parse(JSON.stringify({versao:0, artigos:ARTIGOS.map((a,i)=>({...a,minimo:min[i]})), obras:OBRAS, fornecedores:FORNECEDORES, pedidos:[],eventos:[],avisos:[],relatorios:[],
    regras:{levantarPrecisa:false,minimo:5}}));
  if(!exemplos) return e;
  // Cada exemplo percorre as mesmas transições que uma ação no painel.
  const dia=n=>new Date(Date.parse(m.hoje(agora)+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
  let ref,i=0;
  function executar(posto,tipo,campos={}) {
    const chave='00000000-0000-4000-8000-'+String(++i).padStart(12,'0');
    e=m.aplicar(e,{tipo,ref:tipo==='pedir'?null:ref,chave,...campos},postos[posto],new Date(Date.parse(dia(-4)+'T08:00:00Z')+i*300000).toISOString());
  }
  function pedir(id,qtd,obra,posto='oficina'){
    const a=ARTIGOS.find(x=>x.id===id);
    executar(posto,'pedir',{obra,artigoId:a.id,material:a.nome,qtd,un:a.un,prazo:dia(3),confirmado:true,urgencia:2});
    ref=e.pedidos.find(p=>p.artigoId===id).ref;
  }
  // O fornecedor escolhido orçamenta só a parte não coberta pelo stock.
  // O custo da linha é arredondado antes do IVA. Os outros dois fornecedores
  // têm propostas mais caras. Os valores das propostas são sempre em cêntimos.
  function preparar(ordem=['F1','F2','F3'],porque='Entrega a tempo da montagem, com o menor custo total.'){
    const p=e.pedidos.find(x=>x.ref===ref);
    const artigo=e.artigos.find(x=>x.id===p.artigoId);
    if(artigo?.preco==null) throw new Error('Falta o preço de referência de '+p.artigoId+'.');
    const milesimos=Math.round(artigo.preco*1000);
    const base=Math.round(milesimos*(p.qtd-p.reservado)/10);
    executar('compras','cotar',{fornecedores:['F1','F2','F3','F5','F7']});
    [[base,2],[base+1220,4],[base+1789,3]].forEach(([liquido,dias],k)=>{
      const total=liquido+Math.round(liquido*23/100);
      executar('compras','resposta',{f:ordem[k],comIva:total/100,semIva:liquido/100,dias,cumpre:true,qtdCompleta:true});
    });
    executar('compras','comparar');
    executar('compras','propor',{f:ordem[0],justificacao:porque});
  }
  function nota(n,prevista){
    executar('compras','encomendar',{prevista,tipoCG:'501',serie:'ENS',numero:n});
    executar('compras','seguir',{prevista,nota:'Fornecedor confirmou a expedição.'});
  }
  // 99,99 € com IVA: abaixo do limite, as Compras compram e informam. Encomenda em atraso.
  pedir('FV-25',6,'P26002');
  preparar(['F3','F2','F1']); nota('901',dia(-1));
  // Compra direta com diferença na receção.
  pedir('PE-4L',3,'P26003','obra');
  preparar(); nota('902',dia(0)); executar('armazem','chegou');
  executar('armazem','conferir',{qtd:1,estado:'danificado',motivo:'Embalagem danificada na descarga.',caracteristicas:true,precoOk:null});
  // 100,00 € exatos com IVA: já precisa da autorização da Gerência.
  pedir('TR-40',30,'P26001'); preparar(['F1','F2','F5'],'Chega dois dias antes da montagem e é o mais barato.');
  pedir('CH-S3',10,'P26001'); preparar();
  pedir('GC-13',18,'P26002');
  pedir('DC-125',5,'P26003','obra');
  return e;
}
const dados={inicial,postos};
globalThis.Dados=dados;
if(typeof module!=='undefined') module.exports=dados;
})();
