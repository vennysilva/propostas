// Marcas de montagem a 25 fotogramas por segundo, nos dois formatos.
// Entrada das onze legendas em fração do percurso. A última sai aos 90%.
window.iniciosACTC=[.206,.244,.277,.317,.352,.403,.451,.509,.576,.658,.785];
window.rotacaoACTC={
 L:{src:'media/rotacao-L.mp4',tempos:[0,2.6,5.2,7.4,9.28,11.08,12.08]},
 V:{src:'media/rotacao-V.mp4',tempos:[0,2.6,5.2,7.4,9.28,11.08,12.08]}
};
window.pecasACTC=[
 ['Tirante','Hanger rod','Liga a estrutura do teto suspenso à laje.','Suspends the ceiling grid from the slab.','tirante',0],
 ['Perfil','Runner','Apoia os bordos das placas e mantém as fiadas alinhadas.','Supports the tile edges and keeps the rows straight.','vista',0],
 ['Placa','Ceiling tile','Retira-se para aceder às instalações acima do teto.','Lifts out to give access to services above the ceiling.','mineral',0],
 ['Luminária','Light panel','Ocupa um módulo do teto e ilumina a zona de trabalho.','Fits into the ceiling grid to light the work area.','luminaria',0],
 ['Vidro','Glass','Divide o espaço e deixa passar a luz natural.','Divides the room while letting daylight through.','simples',2],
 ['Calha','Track','Guia os painéis ao longo do teto.','Guides the moving panels along the ceiling.','calha',2],
 ['Painel de madeira','Timber panel','Desliza na calha para abrir ou fechar a sala.','Slides along the track to open or close the room.','movel',2],
 ['Revestimento','Floor covering','É a superfície que pisamos. Pode ser alcatifa ou vinílico.','The surface underfoot can be carpet or vinyl.','alcatifa-mosaico',1],
 ['Painel','Floor panel','Levanta-se para aceder aos cabos sob o pavimento.','Lifts out for access to cables under the floor.','painel-madeira',1],
 ['Pedestal','Pedestal','Apoia o painel e permite regular a altura do pavimento.','Supports the panel and lets you adjust the floor height.','pedestal-apoio',1],
 ['Laje','Slab','É a base estrutural onde assentam os pedestais.','The structural slab supports the pedestals.','pedestal-apoio',1]
];
