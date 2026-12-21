/* Ajuda local. A pergunta não sai da página. Só se usam vozes instaladas no aparelho. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q);
  const perfis = {
    testar: ['Como testar', 'Siga um pedido desde a obra até ao armazém. Veja o que já existe em stock, compare as propostas e decida que compra autorizar.', ['inicio','limite','repor']],
    pedir: ['Quem pede', 'Indique o número exato de uma obra aberta, o material, a quantidade, a unidade e a data. Reveja o pedido antes de confirmar.', ['obra','reserva','prioridade']],
    compras: ['Compras', 'Comece pelos pedidos mais urgentes. Consulte pelo menos cinco fornecedores e compare o total com IVA, o prazo até à 4x4 e o cumprimento do pedido.', ['cotar','comparar','nota']],
    gerencia: ['Gerência', 'A partir de 100 euros com IVA, a compra precisa da sua autorização. Confira a quantidade, o prazo e a proposta. Pode pedir esclarecimentos antes de decidir.', ['limite','decidir','levantar']],
    armazem: ['Armazém', 'Registe a chegada, confira o material e junte uma fotografia. Confirme a prateleira antes de dar entrada. Na saída, registe quem levantou o material.', ['receber','diferenca','parcial']],
    obra: ['Gestão de obra', 'Escolha a obra para ver o que falta, as datas previstas e o material pronto a levantar. Abra o percurso de um pedido para consultar o histórico.', ['andamento','atraso','historico']],
    relatorio: ['Estatística', 'Abra um indicador para ver os registos correspondentes. Na tabela dos fornecedores, compare o cumprimento do prazo, da quantidade, do preço e das características.', ['avaliar','atraso','relatorio']]
  };
  const temas = {
    inicio: ['Por onde começo?', 'Na página inicial, escolha «Seguir um pedido». Use o exemplo dos rodízios e siga as indicações de cada etapa até chegar à Estatística.'],
    repor: ['Como recomeço o ensaio?', 'Na página inicial, escolha «Recomeçar o ensaio» e confirme. O painel apaga os registos do ensaio neste navegador e recupera os seis pedidos iniciais.'],
    obra: ['Que número de obra uso?', 'Indique o número exato de uma obra aberta, incluindo letras e pontos. No ensaio pode usar P26003. Uma obra encerrada não aceita novos pedidos.'],
    material: ['E se o artigo não estiver no catálogo?', 'Em «Quem pede», escreva a descrição do material. Se as sugestões não corresponderem ao que precisa, use a descrição escrita. Sem saldo confirmado, o pedido segue para as Compras.'],
    pedir: ['Como peço material?', perfis.pedir[1]],
    reserva: ['Quanto é preciso comprar?', 'Ao confirmar o pedido, o painel reserva o stock disponível e só pede às Compras o que falta. Se pedir 18 placas e houver 12 disponíveis, compra apenas 6.'],
    prioridade: ['Como assinalo uma urgência?', 'Em «Quem pede», escolha a urgência junto à data. Se escolher «Muito urgente» ou «Extremamente urgente», explique nas notas o que está parado e porquê.'],
    rapidez: ['Quando pesa mais a rapidez?', 'Se o pedido for urgente ou faltarem até cinco dias úteis, a sugestão dá prioridade à entrega mais rápida. Entre as propostas elegíveis, o painel prefere as que chegam a tempo.'],
    cotar: ['Quantos fornecedores consulto?', 'Consulte pelo menos 5 fornecedores ativos e distintos. Abra o pedido e escolha «Pedir cotação». Pode simular as respostas. O ensaio não envia mensagens.'],
    comparar: ['Como comparo as propostas?', 'Compare o total com IVA e portes, os dias úteis até à 4x4 e o cumprimento das características e da quantidade. Se houver urgência, a rapidez pesa mais na sugestão.'],
    justificar: ['Quando tenho de justificar a compra?', 'Justifique sempre que comprar sem autorização prévia da Gerência ou se escolher uma proposta diferente da sugerida. Explique o motivo em pelo menos cinco caracteres.'],
    marca: ['O que significa «melhor em características e quantidade»?', 'Esta marca assinala a proposta de menor valor conhecido entre as que cumprem as características e a quantidade. Se faltarem todos os valores, assinala a primeira que cumpre. A sugestão também considera prazo e fiabilidade.'],
    sugestao: ['Porque não há sugestão?', 'A sugestão exige uma proposta válida e completa, com valor conhecido, fiabilidade de pelo menos 85 % e sem entregas em atraso. Se houver urgência, tem de se conhecer o prazo.'],
    registar: ['Como registo uma resposta?', 'Abra «Registar ou corrigir uma resposta». Indique os totais com portes, a entrega em dias úteis, as características e a quantidade. Deixe em branco os valores desconhecidos.'],
    limite: ['Quem decide uma compra de 100 €?', 'A partir de 100,00 € com IVA, inclusive, decide a Gerência. Abaixo desse valor, as Compras compram e informam a Gerência. Se faltar o total sem IVA ou a Gerência já tiver intervindo, a decisão cabe à Gerência.'],
    decidir: ['Posso pedir outra cotação?', 'Sim. Na Gerência, escolha «Pedir outra cotação» e indique o motivo. A nova proposta volta à Gerência, seja qual for o valor. Para esclarecer uma dúvida, use «Preciso de mais informação».'],
    recusar: ['O que acontece se recusar?', 'Na Gerência, escolha «Recusar» e registe o motivo. O pedido fica fechado. Se houver material reservado, volta a ficar disponível.'],
    nota: ['O painel escreve no CentralGest?', 'Não. Registe a encomenda no CentralGest e transcreva o tipo, a série e o número para o painel. Registe depois o contacto com o fornecedor.'],
    seguimento: ['Porque não consigo registar a chegada?', 'Antes da receção, as Compras têm de registar pelo menos um contacto de seguimento na encomenda. Se a entrega mudar de data, atualize a previsão nesse registo.'],
    receber: ['Como dou entrada do material?', 'No Armazém, abra a encomenda e escolha «Chegou». Em «Conferir», confirme a quantidade, o estado e as características. Junte uma fotografia do material ou da guia. Valide a entrada com a prateleira certa.'],
    foto: ['Onde junto uma fotografia?', 'Na receção, junte a fotografia do material ou da guia ao conferir a encomenda, antes de validar a entrada. Num pedido novo, abra «Notas, fotografia e fornecedor». Use imagens sem pessoas nem dados pessoais.'],
    diferenca: ['E se houver danos ou diferenças?', 'Na conferência, assinale a diferença e indique o motivo. O material fica fora do stock. As Compras tratam da ocorrência com o fornecedor e o Armazém aguarda a substituição.'],
    parcial: ['E se só chegar uma parte?', 'Registe apenas a quantidade que chegou. Se estiver conforme, valide a entrada e confirme a prateleira. O material fica reservado até chegar a quantidade em falta.'],
    levantar: ['Posso levantar stock sem autorização?', () => 'O levantamento direto sem autorização prévia está por confirmar com o Luís. ' +
      (UI.estado.regras.levantarPrecisa ? 'Neste ensaio, os novos pedidos de levantamento aguardam autorização.' : 'Neste ensaio, o Armazém pode entregar o stock reservado nos novos pedidos e regista quem levantou o material.')],
    devolver: ['Como devolvo sobras?', 'No Armazém, abra o pedido em «Entregues» e escolha «Devolver sobras». Indique a quantidade e a prateleira. O stock disponível aumenta e o pedido continua fechado.'],
    andamento: ['Como sei se o material já chegou?', 'Em «Gestão de obra», escolha o número da obra e procure o material. A chegada ainda exige conferência. Quando a quantidade estiver completa e validada, o material aparece pronto a levantar.'],
    atraso: ['Onde vejo os atrasos?', 'Na Estatística, abra «Encomendas em atraso». Para consultar uma obra em particular, veja as entregas previstas em «Gestão de obra».'],
    historico: ['Onde vejo o que já aconteceu?', 'Na ficha do pedido, abra «Percurso e histórico». Se o percurso já estiver visível, abra «Histórico completo». Em «Gestão de obra», escolha «Percurso» e «Ver histórico». Para vários pedidos, consulte o registo de atividade na Estatística.'],
    melhor: ['Quem é o melhor fornecedor?', 'Abra «Estatística» e consulte «Fornecedores avaliados». Compare o número de receções e o cumprimento dos prazos, das quantidades, dos preços e das características. O melhor fornecedor depende do critério que escolher.'],
    preco: ['Onde vejo o preço de um artigo?', 'Abra «Compras». Na pesquisa do topo, escreva o nome ou a referência do artigo. Em «Materiais», escolha o artigo para ver o preço unitário de referência sem IVA. Para confirmar o valor da compra, consulte a proposta.'],
    avaliar: ['Como se avalia um fornecedor?', 'Após a receção completa, a Estatística atualiza os resultados de prazo, quantidade, preço e características. Cada percentagem só conta os casos com resposta conhecida. O prazo é comparado com a primeira previsão.'],
    relatorio: ['Onde está o relatório do dia?', 'Na Estatística, abra o relatório com a data de hoje. Veja os pedidos por decidir, o que falta receber e as diferenças por resolver. O relatório fica guardado neste navegador.'],
    procurar: ['Como encontro um pedido?', 'Use a pesquisa no topo. Escreva o número da obra, o nome do material ou a referência do pedido. Se estiver em «Quem pede», só vê os pedidos do posto selecionado.'],
    avisos: ['Onde vejo os avisos?', 'Escolha um perfil e abra «Avisos» no topo. O número indica o total de avisos do perfil atual. Em «Gestão de obra», só conta os avisos da obra selecionada.'],
    local: ['O que fica guardado?', 'Os registos deste ensaio ficam neste navegador, mesmo depois de recarregar a página. Nada é enviado aos fornecedores. Recomeçar o ensaio apaga as alterações locais.'],
    ditado: ['Posso ditar o pedido?', 'Em «Quem pede», abra a opção de escrever ou ditar uma frase. Se o ditado local não estiver disponível, escreva a frase ou use o ditado do teclado. Confira os campos antes de registar.'],
    voz: ['Porque não ouço a resposta?', 'O painel usa uma voz local de português de Portugal. Verifique o volume e se essa voz está instalada e disponível neste navegador. Pode sempre ler a resposta.']
  };

  function explicacao() {
    const [nome, texto] = perfis[UI.aba];
    const guia = $('#guia:not([hidden])');
    if (guia) {
      const avancar = guia.querySelector('[data-ui="ir"]');
      const acao = avancar ? 'Para continuar o percurso, escolha «' + avancar.textContent + '».' : guia.querySelector('p')?.textContent;
      if (acao) return nome + '. ' + acao + (guia.querySelector('[data-testar="exemplo"]') ? ' Escolha «Preencher o exemplo».':'');
    }
    const p = UI.visiveis().find(p => p.ref === UI.foco);
    const ficha = p && $('#v-' + UI.aba + ' .fichap')?.offsetWidth;
    if (ficha && ['compras','armazem','gerencia'].includes(UI.aba) && UI.tarefas[UI.aba](p)) {
      if (p.fase === 'encomendado' && UI.aba === 'compras') return 'Compras. Registe o contacto com o fornecedor. Se a entrega mudar de data, atualize a previsão. O Armazém precisa deste registo para confirmar a chegada.';
      if (p.fase === 'conferido') return 'Armazém. O material já foi conferido. Escolha «Validar e dar entrada» e confirme a prateleira.';
      if (p.fase === 'chegou') return 'Armazém. Escolha «Conferir». Confirme a quantidade recebida, o estado e as características. Junte uma fotografia do material ou da guia.';
      if (['stock','disponivel'].includes(p.fase)) {
        const acao = $('#v-armazem .fichap [data-arm="entregar"]');
        if (acao) return 'Armazém. O material pode sair para a obra. Escolha «' + acao.textContent + '» e identifique quem o recebeu.';
        return 'Armazém. A obra está encerrada. Não pode registar uma saída de material para esta obra.';
      }
      if (p.fase === 'levantamento') return 'Gerência. Neste pedido, o levantamento aguarda a sua autorização. Pode autorizar ou recusar. A regra para a saída direta do stock está por confirmar com o Luís.';
      const fase = {
        compras:'cotar', cotacao:'registar', comparar:'comparar', autorizado:'nota',
        diferenca:'diferenca'
      }[p.fase];
      if (fase) return nome + '. ' + resposta(fase);
    }
    if (ficha && UI.aba === 'pedir' && UI.modoPedir === 'ficha') {
      return nome + '. ' + Motor.fases[p.fase] + '. ' + UI.proximo(p)[1];
    }
    return nome + '. ' + texto;
  }

  // Aceitar uma pergunta completa ou variantes breves do mesmo pedido.
  // Uma palavra isolada dentro de outra pergunta não basta para escolher o assunto.
  const assuntos = [
    [/^(?:(?:recomecar|recomeco|reiniciar|reinicio|repetir|repor|apagar|voltar inicio)(?: ensaio| demonstracao| exemplo| percurso| dados| registos)?|comecar zero)$/, 'repor'],
    [/^(?:(?:levantar|levanto|retirar|dar saida|saida|levantamento)(?: direto)?(?: material| stock| artigo| armazem| material stock)?(?: sem autorizacao| sem aprovacao| obra)?|quem (?:autoriza|regista) levantamento)$/, 'levantar'],
    [/^(?:central ?gest|(?:painel )?(?:escreve|regista|comunica|liga|trabalha|integra|envia|envia dados)(?: encomenda| nota encomenda)? central ?gest|(?:criar |emitir |registar |preencher |transcrever |passar )?(?:nota encomenda|encomenda|documento 50[12])(?: central ?gest)?|encomendar)$/, 'nota'],
    [/^(?:pedir |peco |solicitar )?(?:outra cotacao|nova cotacao|esclarecimentos?|mais informacao)$/, 'decidir'],
    [/^(?:(?:acontece )?(?:recusar|rejeitar)(?: pedido| compra| proposta)?|(?:pedido|proposta|compra) (?:for |foi )?(?:recusad|rejeitad)[oa])$/, 'recusar'],
    [/^(?:(?:justificar|assinalar|assinalo|indicar|marcar|definir) (?:uma )?urgencia|urgencia|pedido urgente)$/, 'prioridade'],
    [/^(?:justificar|justificacao|motivo)(?: compra| proposta| escolha)?(?: necessaria| necessario| obrigatoria| obrigatorio)?$/, 'justificar'],
    [/^(?:limite(?: compra| aprovacao| autorizacao| gerencia)?|(?:valor maximo|limite|comprar|compra|ate quanto comprar) sem (?:aprovacao|autorizacao)|(?:preciso |necessaria )?(?:autorizacao|aprovacao)(?: gerencia)?|100(?: 00)?(?: euros?)?(?: iva)?)$/, 'limite'],
    [/^(?:quem )?(?:decide|autoriza|aprova|autorizar|aprovar|pode aprovar|pode autorizar|pode comprar)(?: compra| pedido| proposta)?(?: ate| abaixo| acima)?(?: [0-9]+(?: [0-9]{1,2})?(?: euros?)?)?(?: iva)?$/, 'limite'],
    [/^(?:partir|acima|abaixo|ate) (?:valor|montante|quanto|[0-9]+(?: [0-9]{1,2})?(?: euros?)?)(?: iva)? (?:quem )?(?:preciso |necessario |necessaria |exige |comprar sem )?(?:autorizacao|aprovacao|autoriza|aprova|decide)(?: gerencia)?$/, 'limite'],
    [/^(?:historico|percurso|atividade|registo atividade)(?: pedido| pedidos)?$|^quem fez pedido$/, 'historico'],
    [/^(?:notificacoes|notificacao|(?:razao )?(?:muda |mudam |significa )?(?:numero |contador )?avisos?(?: muda| mudam)?)$/, 'avisos'],
    [/^(?:atrasos?|entregas? atraso|encomendas? atraso)$/, 'atraso'],
    [/^(?:devolver|devolvo|devolucao|registar devolucao)(?: sobras| stock| material| armazem)?$|^sobras$/, 'devolver'],
    [/^(?:faco |houver |registar |assinalar )?(?:danos?|diferencas?|(?:material|artigo|entrega) (?:danificad|avariad|estragad|errad)[oa]|material mais|danos ou diferencas)(?: rececao)?$/, 'diferenca'],
    [/^(?:registo |registar |receber )?(?:entrega parcial|rececao parcial|entrega incompleta|so chegou parte|so chegar parte|faltam unidades)$/, 'parcial'],
    [/^(?:seguimento|(?:atualizo|atualizar|registar) (?:seguimento|contacto fornecedor|data entrega)|nao consigo registar (?:chegada|rececao)|mudar data entrega)$/, 'seguimento'],
    [/^(?:juntar |junto |anexar |anexo |tirar |adicionar )?(?:fotos?|fotografias?|imagem)(?: artigo| material| pedido| rececao| entrega)?$/, 'foto'],
    [/^(?:(?:indico |indicar |confirmar )?prateleira|(?:receber|recebo|conferir|confiro|dar entrada|dou entrada|validar entrada)(?: material| pedido| artigo| encomenda| stock)?(?: armazem)?|(?:registo |registar |confirmar |validar )?(?:rececao|chegada|entrada)(?: material| encomenda)?|armazem)$/, 'receber'],
    [/^(?:(?:material |pedido |encomenda )?(?:chega|ja chegou|esta pronto levantar)|gestao obra|(?:acompanhar|acompanho|estado) (?:pedido|obra|encomenda)|material (?:falta|disponivel|pronto levantar))$/, 'andamento'],
    [/^(?:(?:numero|codigo) obra(?: uso| usar)?|obra(?: aberta| encerrada| fechada)?|(?:obra )?p\d{5}(?: [a-z]\d*)?)$/, 'obra'],
    [/^(?:reserva|reservar|reservas|stock|(?:reservar|reserva|reservas) stock|stock (?:disponivel|reservado|insuficiente)|quanto (?:preciso )?comprar|quantidade comprar)$/, 'reserva'],
    [/^(?:registar|registo|corrigir|corrijo|preencher) (?:cotacao|resposta)(?: fornecedor)?$/, 'registar'],
    [/^(?:(?:nao ha |nao aparece |nao tenho )?(?:sugestao|recomendacao)(?: proposta)?|fiabilidade(?: minima)?)$/, 'sugestao'],
    [/^(?:significa |marca )?(?:melhor )?caracteristicas quantidade$/, 'marca'],
    [/^(?:obra (?:esta )?parada (?:criterio pesa mais|escolher|prioridade)|rapidez|(?:comparar |comparo |pesa mais |mais importante )?(?:preco|prazo|rapidez) (?:ou )?(?:prazo|preco|rapidez)|(?:mais importante |pesa mais )?(?:rapidez|prazo)|criterio pesa mais|prioridade (?:entrega|urgencia)|(?:pedido urgente |urgencia )(?:proposta escolher|pesa mais|escolher proposta))$/, 'rapidez'],
    [/^(?:quem )?(?:sao )?(?:nosso |nossos )?(?:melhor(?:es)?|mais fiave(?:l|is)|mais pontua(?:l|is)) fornecedor(?:es)?(?: 4x4| ensaio)?$/, 'melhor'],
    [/^(?:quem )?fornecedor(?:es)? (?:tem |sao )?(?:melhor(?:es)?(?: desempenho| prazo| avaliacao)?|mais fiave(?:l|is)|mais pontua(?:l|is))$/, 'melhor'],
    [/^(?:(?:comparar|comparo|classificacao|ranking|desempenho) fornecedores|quem (?:entrega mais rapido|cumpre melhor prazos|melhor cumpre prazos))$/, 'melhor'],
    [/^(?:(?:comparar|comparo|escolher|escolho|avaliar|avaliamos) (?:precos|fornecedor|propostas?|cotacoes|respostas)(?: fornecedor(?:es)?| iva)?|(?:melhor |mais barata )?proposta|proposta mais barata|criterios comparacao)$/, 'comparar'],
    [/^(?:estatistica(?: fornecedor(?:es)?)?|mede estatistica|percentagens?|avaliacao(?: fornecedor(?:es)?)?|(?:avalia|avaliar|avalio|avaliam) fornecedor(?:es)?)$/, 'avaliar'],
    [/^(?:relatorio(?: dia| diario| hoje)?|resumo dia)$/, 'relatorio'],
    [/^(?:(?:ficam |sao |estao )?(?:guardados? )?(?:dados|registos)(?: ficam)?(?: guardados)?|(?:fica|ficam) guardad[oa]s?|guardar dados|(?:painel |ensaio )?(?:envia|enviar) (?:pedidos?|emails?|mensagens?|dados)(?: fornecedor(?:es)?)?)$/, 'local'],
    [/^(?:(?:quantos |numero minimo |minimo )?fornecedores(?: tenho consultar| preciso consultar| sao precisos| consultar| consulto| sao necessarios| necessarios| minimo| cotacao)|(?:quantos |minimo |numero minimo |(?:sempre )?(?:5|cinco) )fornecedores|(?:pedir |peco |enviar |pedido )?(?:cotacao|cotacoes)(?: fornecedor(?:es)?)?|cotar)$/, 'cotar'],
    [/^(?:ditar|dito|ditado|microfone)(?: pedido)?$/, 'ditado'],
    [/^(?:ouvir|ouco|voz|audio|nao ouco|nao consigo ouvir|nao funciona voz)(?: resposta| explicacao| voz)?$/, 'voz'],
    [/^(?:pesquisa|pesquisar|procurar|encontrar|encontro|localizar)(?: pedido| artigo| obra| material)?$/, 'procurar'],
    [/^(?:catalogo|novo artigo|artigo novo|(?:artigo|material) nao (?:existe|esta|estiver|aparece)(?: catalogo)?|descricao livre)$/, 'material'],
    [/^(?:(?:pedir|peco)(?: material| artigo)?|(?:fazer|faco|criar|crio|registar|registo|novo|confirmar) (?:novo )?pedido(?: material)?|quem pede)$/, 'pedir'],
    [/^(?:comecar|comeco|testar|inicio|ensaio|guia|seguir pedido|percurso guiado)(?: ensaio| demonstracao| painel)?$/, 'inicio'],
    [/^(?:ecra|agora|faco(?: agora)?|faz painel|passo seguinte|proxim[oa] (?:passo|etapa)|ajuda|funciona(?: painel)?|painel)$/, 'ecra']
  ];

  function identificar(pergunta) {
    const igual = Object.keys(temas).find(id => UI.norm(temas[id][0]) === pergunta);
    if (igual) return igual;
    const texto = pergunta
      .replace(/^(?:bom dia|boa tarde|boa noite|ola|por favor|pode dizer me|podes dizer me|diz me|diga me|gostava de saber|quero saber) /, '')
      .replace(/ (?:por favor|se faz favor)$/, '')
      .replace(/\b(?:como|onde|quando|qual|quais|porque|por|que|e|o|os|a|as|de|da|do|dos|das|no|na|nos|nas|ao|aos|em|com|para|um|uma|uns|umas|se|me|devo|posso|quero)\b/g, ' ')
      .replace(/\s+/g,' ').trim()
      .replace(/^(?:ver|vejo|consultar|consulto|saber|sei|tenho|preciso|consigo|gostaria saber|possivel saber) /, '');
    const preco = texto.match(/^(?:precos?|valor|custo|quanto custam?|quanto ficam?|quanto custara)(?: unitario)?(?: referencia)? (.+)$/)
      || texto.match(/^(.+?) (?:custam? quanto|quanto custam?|precos?)$/);
    const melhor = texto.match(/^(?:quem )?melhor fornecedor (.+)$/);
    if (preco || melhor) {
      // Só aceitar designações ou referências do catálogo. «Preço da gasolina» fica sem resposta.
      const artigo = (preco || melhor)[1].replace(/^(?:artigo |material )?(?:referencia |ref )?/,'').replace(/ (?:sem iva|iva)$/,'');
      const termos = artigo.split(' ');
      const encontrados = UI.estado.artigos.filter(a => {
        const palavras = UI.norm(a.id+' '+a.nome+' '+a.chaves).split(' ');
        return UI.norm(a.id) === artigo || termos.some(t => /[a-z]{3}|[a-z]\d/.test(t)) &&
          termos.every(t => palavras.includes(t) || (t.endsWith('s') && palavras.includes(t.slice(0,-1))));
      });
      // Um só artigo com preço conhecido: dizer o valor. Vários ou sem preço: explicar onde se vê.
      if (preco && ['compras','gerencia'].includes(UI.aba) && encontrados.length === 1 && typeof encontrados[0].preco === 'number') {
        artigoDoPreco = encontrados[0];
        return 'precoArtigo';
      }
      if (encontrados.length || /^(artigos?|materiais|material|produto)$/.test(artigo)) return preco ? 'preco' : 'melhor';
    }
    return assuntos.find(([regra]) => regra.test(texto))?.[1];
  }

  let artigoDoPreco = null;
  function resposta(id) {
    if (id === 'ecra') return explicacao();
    if (id === 'precoArtigo' && artigoDoPreco) {
      const a = artigoDoPreco, valor = a.preco.toLocaleString('pt-PT', {minimumFractionDigits: 2, maximumFractionDigits: 3});
      return `${a.nome} (${a.id}): ${valor} € por ${a.un === 'un' ? 'unidade' : a.un}, sem IVA. É o preço de referência; para confirmar o valor de uma compra, veja a proposta do fornecedor.`;
    }
    if (!temas[id]) return 'Não encontrei uma resposta para essa pergunta. Experimente uma das perguntas sugeridas neste ecrã.';
    const frase = temas[id][1];
    return typeof frase === 'function' ? frase() : frase;
  }

  // Não enviar a pergunta ao sintetizador. Só se lê a resposta local.
  let atual;
  function parar() {
    if (!atual) return;
    const {botao,etiqueta,tempo,sintese,ouvirVozes} = atual;
    atual = null;
    clearTimeout(tempo);
    sintese?.removeEventListener?.('voiceschanged', ouvirVozes);
    botao.textContent = etiqueta;
    botao.removeAttribute('aria-pressed');
    try { sintese?.cancel(); } catch {}
  }
  const indisponivel = 'Voz indisponível. Ative uma voz local de português de Portugal para ouvir a resposta.';
  function ler(texto, botao, repetir = false) {
    parar();
    const sintese = window.speechSynthesis;
    const pedido = atual = {sintese,botao,etiqueta:botao.textContent};
    function falhou(motivo) {
      if (atual !== pedido) return;
      parar();
      if (!$('#assistente-voz')) abrir(texto);
      const aviso = $('#voz-aviso');
      aviso.textContent = repetir && motivo === indisponivel
        ? 'A voz continua indisponível. Confirme se o navegador reconhece a voz instalada.'
        : motivo;
      $('[data-repetir]').textContent = 'Tentar ouvir';
      aviso.hidden = false;
    }
    if (!sintese || !window.SpeechSynthesisUtterance) return falhou(indisponivel);
    function escolher() {
      if (atual !== pedido) return;
      try {
        const vozes = sintese.getVoices();
        if (!vozes.length && !pedido.ouvirVozes && sintese.addEventListener) {
          pedido.ouvirVozes = escolher;
          sintese.addEventListener('voiceschanged', escolher);
          pedido.tempo = setTimeout(() => falhou(indisponivel), 1200);
          return;
        }
        sintese.removeEventListener?.('voiceschanged', escolher);
        clearTimeout(pedido.tempo);
        const voz = vozes.find(v => /^pt[-_]pt$/i.test(v.lang) && v.localService);
        if (!voz) return falhou(indisponivel);
        const frase = pedido.frase = new SpeechSynthesisUtterance(texto
          .replace(/100,00\s*€/g, 'cem euros').replace(/4x4/g, 'quatro por quatro')
          .replace(/P26003/g, 'P, dois seis zero zero três').replace(/%/g, 'por cento'));
        frase.lang = 'pt-PT';
        frase.voice = voz;
        frase.onend = () => { if (atual === pedido) parar(); };
        frase.onerror = () => falhou('A leitura foi interrompida. Pode voltar a tentar ou ler a resposta.');
        frase.onstart = () => {
          if (atual === pedido) clearTimeout(pedido.tempo);
        };
        pedido.tempo = setTimeout(() => falhou(indisponivel), 4000);
        sintese.speak(frase);
      } catch { falhou(indisponivel); }
    }
    botao.textContent = 'Parar';
    botao.setAttribute('aria-pressed','true');
    escolher();
  }

  function abrir(mensagem = '') {
    const [nome,,sugestoes] = perfis[UI.aba];
    UI.dialogo(`<section id="assistente-voz">
      <header><h3 id="voz-titulo">Ajuda · ${nome}</h3>
        <button type="button" class="bt fino" data-ui="fechar" data-voz-fechar>Fechar</button>
      </header>
      <form id="voz-form" role="search">
        <label for="voz-questao">O que quer saber sobre o painel?</label>
        <div><input id="voz-questao" type="text" maxlength="240" autocomplete="off" placeholder="Escreva a sua pergunta">
        <button type="submit" class="bt p">Perguntar</button></div>
      </form>
      <div class="voz-leitura" ${mensagem?'':'hidden'}>
        <p id="voz-pergunta" hidden></p>
        <p id="voz-resposta" aria-live="polite">${UI.esc(mensagem)}</p>
        <div><button type="button" class="bt fino" data-repetir>Ouvir resposta</button>
          <p id="voz-aviso" role="status" hidden></p></div>
      </div>
      <div class="voz-sugestoes">${sugestoes.map(id=>`<button type="button" data-questao="${id}">${temas[id][0]}</button>`).join('')}</div>
    </section>`);
    const raiz = $('#assistente-voz'), campo = $('#voz-questao');
    const botao = $('[data-repetir]'), texto = $('#voz-resposta');
    function mostrar(id) {
      parar();
      const pergunta = $('#voz-pergunta');
      pergunta.textContent = campo.value.trim();
      pergunta.hidden = false;
      raiz.querySelectorAll('[data-questao]').forEach(b => b.hidden = b.dataset.questao === id);
      botao.textContent = 'Ouvir resposta';
      campo.value = '';
      texto.textContent = resposta(id);
      $('.voz-leitura').hidden = false;
      $('#voz-aviso').hidden = true;
      campo.blur();
      $('#dialogo').scrollTop = 0;
      botao.focus({preventScroll:true});
      ler(texto.textContent, botao);
    }
    $('#voz-form').onsubmit = e => {
      e.preventDefault();
      const pergunta = UI.norm(campo.value);
      if (!pergunta) {
        campo.value = '';
        campo.focus();
        campo.setCustomValidity('Escreva uma pergunta ou escolha uma das sugestões.');
        campo.reportValidity();
        return;
      }
      mostrar(identificar(pergunta));
    };
    campo.oninput = () => campo.setCustomValidity('');
    campo.onfocus = () => campo.select();
    raiz.querySelectorAll('[data-questao]').forEach(b => b.onclick = () => {
      campo.setCustomValidity('');
      campo.value = temas[b.dataset.questao][0];
      mostrar(b.dataset.questao);
    });
    botao.onclick = () => {
      if (atual) return parar();
      const repetir = !$('#voz-aviso').hidden;
      $('#voz-aviso').hidden = true;
      botao.textContent = 'Ouvir resposta';
      ler(texto.textContent, botao, repetir);
    };
    if (!mensagem && matchMedia('(pointer:fine)').matches) campo.focus();
  }
  // Algumas vozes só ficam disponíveis depois da primeira consulta.
  try { window.speechSynthesis?.getVoices(); } catch {}
  document.addEventListener('keydown', e => { if (e.key === 'Escape') parar(); }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a');
    if (b?.dataset.ui === 'ouvir') {
      if (atual) parar();
      else if (UI.estado && perfis[UI.aba]) ler(explicacao(), b);
      return;
    }
    if (b?.hasAttribute('data-repetir')) return;
    if (atual && (b || e.target.id === 'veu')) parar();
    if (b?.dataset.ui === 'perguntar' && UI.estado && perfis[UI.aba]) abrir();
  }, true);
  window.addEventListener('pagehide', parar);
})();
