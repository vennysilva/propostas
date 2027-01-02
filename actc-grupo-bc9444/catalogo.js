// Cada par contém o texto português e o inglês. Os pedidos guardam o id, nunca o índice.
// Fontes por id em FONTES-R3.md. A vista de conjunto (img) identifica a zona da sala.
window.catalogo = [
  {
    id:'alcatifa-mosaico', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Alcatifa em mosaico','Carpet tiles'],
    d:['Pode levantar cada mosaico em separado e substituir apenas os que estão gastos.','Individual tiles lift out so you can replace just the worn area.'],
    sim:['Escritórios onde se muda a disposição das secretárias com frequência.','Offices where desks are often rearranged.'],
    nao:['Zonas onde é preciso lavar o pavimento com água em abundância.','Areas where the floor needs to be hosed down.']
  },
  {
    id:'alcatifa-rolo', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Alcatifa em rolo','Broadloom carpet'],
    d:['A largura do rolo permite manter o desenho contínuo com poucas juntas.','Wide rolls carry a pattern across a room with fewer seams.'],
    sim:['Quartos e corredores de hotel com um desenho contínuo.','Hotel rooms and corridors with a continuous pattern.'],
    nao:['Sobre painéis de pavimento técnico que se levantam todos os dias.','Over floor panels that need to be lifted daily.']
  },
  {
    id:'vinil-regua', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Vinílico em régua','Vinyl planks'],
    d:['Pode alinhar as réguas para que o padrão da madeira acompanhe o comprimento da sala.','Lay the planks with the wood grain pattern running along the length of the room.'],
    sim:['Lojas e receções onde se procura o aspeto da madeira.','Shops and reception areas designed for a wood effect.'],
    nao:['Locais que exigem um revestimento em rolo com juntas soldadas.','Areas that require sheet flooring with welded seams.']
  },
  {
    id:'vinil-mosaico', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Vinílico em mosaico','Vinyl tiles'],
    d:['Pode combinar mosaicos de várias cores e padrões para delimitar zonas.','Combine colours and patterns to mark out different areas.'],
    sim:['Salas de espera e zonas de atendimento.','Waiting rooms and customer service areas.'],
    nao:['Espaços onde se quer evitar a quadrícula das juntas.','Spaces where a grid of joints would break up the design.']
  },
  {
    id:'vinil-saude', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Vinílico em rolo para unidades de saúde','Sheet vinyl for healthcare'],
    d:['As faixas largas reduzem o número de juntas no pavimento.','Wide sheets reduce the number of seams in the floor.'],
    sim:['Consultórios e corredores, se o revestimento for compatível com o plano de limpeza.','Consulting rooms and corridors where the vinyl suits the cleaning routine.'],
    nao:['Salas com requisitos de controlo eletrostático, se o produto não estiver aprovado para esse uso.','Rooms that require static control, unless the product is approved for that use.']
  },
  {
    id:'desportivo', f:'P', p:['Revestimento','Floor covering'], img:'P',
    n:['Vinílico desportivo','Sports vinyl'],
    d:['A escolha depende dos movimentos e da aderência que a modalidade exige.','The right surface depends on how people move and how much grip the activity requires.'],
    sim:['Ginásios e salas de exercício.','Gyms and exercise studios.'],
    nao:['Recintos de competição sem confirmar que o pavimento cumpre os requisitos da modalidade.','Competition venues unless the flooring meets the requirements of the sport.']
  },
  {
    id:'painel-madeira', f:'P', p:['Painel','Floor panel'], img:'P2',
    n:['Painel de aglomerado de madeira','Chipboard panel'],
    d:['O aço envolve o núcleo de aglomerado de madeira e protege os bordos do painel.','A steel casing protects the chipboard core and the edges of the panel.'],
    sim:['Escritórios com acesso à cablagem sob o pavimento.','Offices with access to cables under the floor.'],
    nao:['Locais onde o projeto exige um núcleo mineral.','Where the specification calls for a mineral core.']
  },
  {
    id:'painel-calcio', f:'P', p:['Painel','Floor panel'], img:'P2',
    n:['Painel de sulfato de cálcio','Calcium sulphate panel'],
    d:['O núcleo mineral reforçado com fibras fica dentro de uma caixa de aço.','A steel casing encloses a fibre-reinforced mineral core.'],
    sim:['Bancos e escritórios onde o projeto prevê pavimento técnico com painéis de núcleo mineral.','Banks and offices where the raised floor specification calls for mineral core panels.'],
    nao:['Sobre apoios existentes sem primeiro verificar o encaixe e a capacidade de carga.','On existing pedestals without first checking fit and load capacity.']
  },
  {
    id:'pedestal-apoio', f:'P', p:['Pedestal','Pedestal'], img:'P2',
    n:['Pedestal de apoio simples','Loose-lay pedestal'],
    d:['Os cantos dos painéis assentam na cabeça do pedestal sem parafusos.','Panel corners rest on the pedestal head without screws.'],
    sim:['Zonas onde se levantam painéis com frequência para chegar aos cabos.','Areas where panels are often lifted to reach cables.'],
    nao:['Sistemas que exigem a fixação mecânica dos painéis.','Systems that require panels to be mechanically fixed.']
  },
  {
    id:'pedestal-fixo', f:'P', p:['Pedestal','Pedestal'], img:'P2',
    n:['Pedestal com fixação nos cantos','Corner-lock pedestal'],
    d:['Um parafuso em cada canto prende o painel ao apoio.','A screw at each corner secures the panel to its support.'],
    sim:['Pavimentos técnicos com painéis preparados para aparafusar.','Raised floors with panels designed for screw fixing.'],
    nao:['Pavimentos cujos painéis têm de sair sem desapertar parafusos.','Floors where panels need to lift out without undoing screws.']
  },
  {
    id:'metal', f:'T', p:['Placa','Ceiling tile'], img:'T2',
    n:['Placa metálica','Metal tile'],
    d:['Pode retirar a placa de aço perfurada para aceder às instalações.','The perforated steel tile lifts out to give access to building services.'],
    sim:['Corredores com equipamentos acima do teto.','Corridors with equipment above the ceiling.'],
    nao:['Tetos onde se procura uma superfície lisa e sem juntas.','Ceilings that need a smooth, seamless finish.']
  },
  {
    id:'malha', f:'T', p:['Placa','Ceiling tile'], img:'T2',
    n:['Malha metálica','Metal mesh'],
    d:['Através da malha vê-se parte do espaço acima do teto.','Openings in the mesh reveal part of the space above the ceiling.'],
    sim:['Lojas e átrios onde a estrutura faz parte do desenho.','Shops and lobbies where the structure is part of the design.'],
    nao:['Salas onde é preciso esconder totalmente as instalações.','Rooms where services must be completely hidden.']
  },
  {
    id:'mineral', f:'T', p:['Placa','Ceiling tile'], img:'T',
    n:['Placa de fibra mineral','Mineral fibre tile'],
    d:['A superfície absorve parte do som que chega ao teto.','The tile absorbs some of the sound that reaches the ceiling.'],
    sim:['Salas de aula e escritórios onde se quer reduzir a reverberação.','Classrooms and offices where reverberation needs to be reduced.'],
    nao:['Zonas de lavagem sem confirmação da resistência da placa à humidade.','Washdown areas where the moisture resistance of the tile is unconfirmed.']
  },
  {
    id:'gesso', f:'T', p:['Placa','Ceiling tile'], img:'T',
    n:['Placa de gesso perfurada','Perforated gypsum tile'],
    d:['As perfurações e o véu no verso ajudam a absorver o som.','Perforations and a backing fleece help absorb sound.'],
    sim:['Salas de reuniões com teto desmontável.','Meeting rooms with a demountable ceiling.'],
    nao:['Locais onde o acabamento tem de ser liso e sem furos.','Spaces that need a smooth finish without holes.']
  },
  {
    id:'vista', f:'T', p:['Bordo e perfil','Edge and grid'], img:'T2',
    n:['Perfil à vista','Exposed grid'],
    d:['A placa apoia-se no perfil e deixa a quadrícula visível.','The tile rests on the grid, which remains visible from below.'],
    sim:['Salas onde se quer mostrar a divisão em módulos.','Rooms where the grid is part of the design.'],
    nao:['Tetos onde se pretende esconder os perfis.','Ceilings where the grid should be hidden.']
  },
  {
    id:'semi-oculto', f:'T', p:['Bordo e perfil','Edge and grid'], img:'T2',
    n:['Perfil semioculto','Semi-concealed grid'],
    d:['O recorte do bordo da placa esconde parte do perfil.','The shaped edge of the tile hides part of the grid.'],
    sim:['Receções onde se procuram juntas discretas.','Reception areas where joints should be discreet.'],
    nao:['Com placas de bordo reto feitas para perfil à vista.','With square-edged tiles made for an exposed grid.']
  },
  {
    id:'oculto', f:'T', p:['Bordo e perfil','Edge and grid'], img:'T',
    n:['Perfil oculto','Concealed grid'],
    d:['Os bordos das placas escondem os perfis, deixando apenas as juntas à vista.','Tile edges hide the grid so that only the joints remain visible.'],
    sim:['Átrios com um teto desmontável de aspeto uniforme.','Lobbies with a uniform, demountable ceiling.'],
    nao:['Onde a quadrícula metálica é um elemento do desenho.','Where the metal grid is a design feature.']
  },
  {
    id:'tirante', f:'T', p:['Tirante','Hanger'], img:'T2',
    n:['Tirante regulável','Adjustable hanger'],
    d:['Liga o perfil principal à estrutura superior e permite nivelar o teto.','The hanger connects the main runner to the structure above so you can level the ceiling.'],
    sim:['Tetos suspensos com espaço para as instalações.','Suspended ceilings with space for services.'],
    nao:['Tetos fixos diretamente à laje.','Ceilings fixed directly to the slab.']
  },
  {
    id:'ilha', f:'T', p:['Acústica','Acoustics'], img:'T',
    n:['Ilha acústica','Acoustic island'],
    d:['Suspenso na horizontal, o painel absorve o som numa zona da sala.','A suspended horizontal panel absorbs sound over one part of a room.'],
    sim:['Sobre uma mesa de reuniões ou uma zona de trabalho.','Above a meeting table or a work area.'],
    nao:['Onde o teto tem de ocultar todas as instalações.','Where the ceiling must hide all services.']
  },
  {
    id:'vertical', f:'T', p:['Acústica','Acoustics'], img:'T',
    n:['Painel acústico vertical','Acoustic baffle'],
    d:['Os painéis absorvem o som e ficam suspensos na vertical, com intervalos entre si.','The panels absorb sound and hang vertically with gaps between them.'],
    sim:['Refeitórios e átrios com pé-direito alto.','Dining halls and lobbies with high ceilings.'],
    nao:['Zonas de pé-direito baixo onde o painel limita a passagem.','Low spaces where panels would restrict headroom.']
  },
  {
    id:'luminaria', f:'T', p:['Luz','Lighting'], img:'T',
    n:['Luminária encastrada','Recessed light fitting'],
    d:['A luminária ocupa um módulo do teto e fica alinhada com as placas.','The fitting takes up a ceiling module and sits flush with the tiles.'],
    sim:['Escritórios e salas de aula com uma quadrícula regular.','Offices and classrooms with a regular ceiling grid.'],
    nao:['Tetos onde ainda não se verificaram o espaço disponível e os apoios da luminária.','Where clearance and support for the fitting have yet to be checked.']
  },
  {
    id:'fita-led', f:'T', p:['Luz','Lighting'], img:'T',
    n:['Fita LED integrada','Integrated LED strip'],
    d:['Uma linha de luz acompanha o desenho das placas acústicas.','A line of light follows the pattern of the acoustic panels.'],
    sim:['Tetos preparados para receber iluminação linear.','Ceilings designed for linear lighting.'],
    nao:['Em placas sem encaixe compatível com a fita.','In panels without a suitable slot for the strip.']
  },
  {
    id:'simples', f:'D', p:['Vidro','Glass'], img:'D2',
    n:['Divisória de vidro simples','Single-glazed partition'],
    d:['Um pano de vidro separa os espaços e deixa passar a luz.','A single pane separates spaces while allowing light through.'],
    sim:['Gabinetes junto de corredores interiores.','Offices next to internal corridors.'],
    nao:['Salas onde a atividade tem de ficar fora de vista.','Rooms where activities must be screened from view.']
  },
  {
    id:'duplo', f:'D', p:['Vidro','Glass'], img:'D2',
    n:['Divisória de vidro duplo','Double-glazed partition'],
    d:['Dois panos de vidro ficam separados dentro do mesmo perfil.','Two panes of glass sit apart within the same frame.'],
    sim:['Salas de reuniões com uma solução acústica definida no projeto.','Meeting rooms with acoustic requirements set out in the design.'],
    nao:['Salas que exigem confidencialidade, sem antes verificar o isolamento da porta e das juntas.','Rooms that require privacy, unless the sound insulation of the door and joints has been checked.']
  },
  {
    id:'opaca', f:'D', p:['Opaca','Solid'], img:'D',
    n:['Divisória opaca','Solid partition'],
    d:['Painéis fechados impedem a vista de uma sala para a outra.','Solid panels block the view from one room into the next.'],
    sim:['Consultórios e gabinetes de atendimento reservado.','Consulting rooms and offices for private appointments.'],
    nao:['Onde a luz natural tem de atravessar a divisória.','Where daylight needs to pass through the partition.']
  },
  {
    id:'movel', f:'D', p:['Manobrável','Movable wall'], img:'D',
    n:['Divisória manobrável','Movable partition'],
    d:['Os painéis correm numa calha superior para juntar ou separar salas.','Panels slide along an overhead track to combine or divide rooms.'],
    sim:['Salas de formação e salões de hotel onde a disposição muda com frequência.','Training rooms and hotel function rooms with changing layouts.'],
    nao:['Onde não há espaço para recolher os painéis.','Where there is no room to stack the panels.']
  },
  {
    id:'batente', f:'D', p:['Porta','Door'], img:'D2',
    n:['Porta de batente','Hinged door'],
    d:['A folha roda sobre dobradiças junto ao aro.','The door swings on hinges attached to its frame.'],
    sim:['Gabinetes com espaço livre para abrir a porta.','Offices with clear space for the door to swing.'],
    nao:['Onde a abertura interfere com a passagem.','Where the door would swing into a walkway.']
  },
  {
    id:'correr', f:'D', p:['Porta','Door'], img:'D',
    n:['Porta de correr','Sliding door'],
    d:['A folha desloca-se ao longo da divisória ou recolhe para o seu interior.','The door slides alongside the partition or into a pocket within it.'],
    sim:['Salas com pouco espaço à frente da porta.','Rooms with limited space in front of the door.'],
    nao:['Vãos sem espaço lateral para recolher a folha.','Openings without space for the door to slide to the side.']
  },
  {
    id:'calha', f:'D', p:['Calha','Track'], img:'D',
    n:['Calha reta','Straight track'],
    d:['Os painéis suspensos deslocam-se em linha reta.','Suspended panels move in a straight line.'],
    sim:['Salas com recolha dos painéis no alinhamento da divisória.','Rooms where panels stack in line with the partition.'],
    nao:['Quando o percurso até à zona de recolha muda de direção.','Where the route to the stacking area changes direction.']
  },
  {
    id:'calha-multi', f:'D', p:['Calha','Track'], img:'D',
    n:['Calha multidirecional','Multidirectional track'],
    d:['A calha permite desviar os painéis do alinhamento da divisória.','The track lets panels move away from the partition line.'],
    sim:['Salões com recolha dos painéis numa zona lateral.','Halls with a separate stacking area to one side.'],
    nao:['Onde o teto não permite o percurso até à zona de recolha.','Where the ceiling cannot accommodate the route to the stacking area.']
  },
  {
    id:'standard', f:'G', p:['Placa','Board'], img:'hero',
    n:['Placa de gesso normal','Standard plasterboard'],
    d:['O cartão reveste as duas faces do núcleo de gesso.','Paper covers both faces of the gypsum core.'],
    sim:['Paredes interiores de quartos e escritórios sem problemas de humidade.','Internal walls in bedrooms and offices free from damp.'],
    nao:['Zonas com humidade permanente.','Persistently damp areas.']
  },
  {
    id:'hidrofuga', f:'G', p:['Placa','Board'], img:'hero',
    n:['Placa de gesso hidrófuga','Moisture-resistant plasterboard'],
    d:['O tratamento do gesso reduz a absorção de água.','The treated gypsum core absorbs less water.'],
    sim:['Instalações sanitárias com humidade controlada.','Washrooms with controlled humidity.'],
    nao:['Como única proteção numa zona de duche.','As the only protection in a shower area.']
  },
  {
    id:'revestimento', f:'C', p:['Carpintaria','Joinery'], img:'D',
    n:['Painel com folha de madeira','Wood veneer panel'],
    d:['A folha de madeira natural dá ao painel a cor e o veio da espécie escolhida.','Natural veneer gives the panel the grain and colour of the chosen wood.'],
    sim:['Partes opacas de divisórias e frentes de armários.','Solid partition panels and cabinet fronts.'],
    nao:['Zonas que têm de deixar passar a luz.','Areas that need to let light through.']
  },
  {
    id:'armario', f:'C', p:['Carpintaria','Joinery'], img:'D2',
    n:['Armário integrado','Fitted cupboard'],
    d:['O armário acompanha a parede ou faz parte da própria divisória.','The cupboard follows a wall or forms part of the partition.'],
    sim:['Arquivos e arrumação junto aos postos de trabalho.','Filing and storage close to desks.'],
    nao:['Onde a abertura das portas obstrui a circulação.','Where open doors would block a walkway.']
  },
  {
    id:'balcao', f:'C', p:['Carpintaria','Joinery'], img:'hero',
    n:['Balcão de receção à medida','Bespoke reception desk'],
    d:['O tampo e a frente do balcão adaptam-se ao espaço disponível para o atendimento.','The worktop and front panel are made to fit the reception area.'],
    sim:['Receções de hotéis e zonas de atendimento ao público.','Hotel reception areas and customer service points.'],
    nao:['Postos itinerantes que exigem mobiliário portátil.','Temporary service points that need portable furniture.']
  },
  {
    id:'perfil-vidro', f:'A', p:['Perfil','Profile'], img:'D2',
    n:['Perfil de alumínio para vidro','Aluminium glazing profile'],
    d:['O perfil enquadra o vidro na base e no topo da divisória.','The profile frames the glass at the top and bottom of the partition.'],
    sim:['Divisórias interiores com vidro da espessura prevista.','Internal partitions with glass of the specified thickness.'],
    nao:['Fachadas sujeitas a outras condições de exposição.','External façades with different exposure requirements.']
  },
  {
    id:'perfil-porta', f:'A', p:['Perfil','Profile'], img:'D2',
    n:['Aro de porta em alumínio','Aluminium door frame'],
    d:['Os perfis formam o aro que liga a porta à divisória.','Profiles form the frame that connects the door to the partition.'],
    sim:['Portas interiores integradas em divisórias modulares.','Internal doors in modular partitions.'],
    nao:['Vãos com requisitos especiais, sem confirmar se o conjunto da porta e do aro os cumpre.','Openings with special requirements unless the door and frame are checked together.']
  }
]
