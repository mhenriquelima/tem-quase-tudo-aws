const bcrypt = require('bcryptjs');
const users = require('../models/users');
const categorias = require('../models/categorias');
const produtos = require('../models/products');
const { getSecret } = require('../config/secrets');

const DEMO = {
  Eletrônicos: [
    ['Fone de ouvido Bluetooth', 'Fone sem fio com cancelamento de ruído', 199.9, 25],
    ['Carregador USB-C 65W', 'Carregador rápido para notebook e celular', 129.9, 40],
    ['Mouse sem fio', 'Mouse ergonômico recarregável', 79.9, 60],
    ['Caixa de som portátil', 'Som Bluetooth compacto para levar a qualquer lugar', 149.9, 32],
    ['Teclado mecânico compacto', 'Teclado USB com iluminação ajustável', 239.9, 18],
    ['Webcam Full HD', 'Câmera USB para chamadas e transmissões', 189.9, 20],
    ['Hub USB-C', 'Expande uma conexão USB-C em quatro portas', 99.9, 35],
    ['Luminária inteligente', 'Lâmpada Wi-Fi com cores e controle pelo celular', 89.9, 28],
  ],
  Casa: [
    ['Garrafa térmica 1L', 'Mantém a temperatura por 24 horas', 69.9, 50],
    ['Luminária de mesa LED', 'Luz ajustável com 3 intensidades', 89.9, 30],
    ['Jogo de lençol casal', 'Conjunto macio de algodão com quatro peças', 159.9, 16],
    ['Almofada decorativa', 'Almofada para sofá com capa removível', 49.9, 40],
    ['Cesto organizador', 'Cesto dobrável para roupas e objetos', 39.9, 45],
    ['Relógio de parede', 'Relógio silencioso com design minimalista', 59.9, 22],
    ['Vaso de cerâmica', 'Vaso decorativo artesanal para plantas', 74.9, 18],
    ['Tapete de entrada', 'Tapete antiderrapante fácil de limpar', 34.9, 35],
  ],
  Livros: [
    ['Clean Code', 'Guia de boas práticas de programação', 119.9, 15],
    ['Arquitetura Limpa', 'Princípios de design de software', 109.9, 15],
    ['O Pequeno Príncipe', 'Edição ilustrada do clássico de Antoine de Saint-Exupéry', 39.9, 24],
    ['A Revolução dos Bichos', 'Romance alegórico de George Orwell', 34.9, 20],
    ['Sapiens', 'Uma breve história da humanidade', 69.9, 18],
    ['Hábitos Atômicos', 'Estratégias práticas para criar bons hábitos', 54.9, 25],
    ['Caderno de ideias', 'Livro pautado para anotações e projetos', 29.9, 50],
    ['Atlas ilustrado do mundo', 'Mapas e curiosidades sobre países e culturas', 89.9, 12],
  ],
  Papelaria: [
    ['Lápis grafite', 'Lápis HB para escrita e desenho', 2.5, 200],
    ['Caneta azul', 'Caneta esferográfica de escrita macia', 3.9, 150],
    ['Marca-texto pastel', 'Conjunto com quatro cores suaves', 18.9, 60],
    ['Caderno universitário', 'Caderno de 10 matérias com capa dura', 32.9, 45],
    ['Bloco adesivo', 'Bloco de notas autoadesivas coloridas', 9.9, 80],
    ['Estojo escolar', 'Estojo resistente com dois compartimentos', 24.9, 35],
    ['Papel para desenho A4', 'Bloco com vinte folhas de papel branco', 16.9, 40],
  ],
  Cozinha: [
    ['Colher de pau', 'Utensílio de madeira para cozinhar', 12.9, 40],
    ['Tábua de corte', 'Tábua resistente para preparo de alimentos', 29.9, 30],
    ['Caneca de cerâmica', 'Caneca de 350 ml para bebidas quentes', 24.9, 55],
    ['Pote hermético', 'Pote transparente para conservar alimentos', 19.9, 60],
    ['Forma para bolo', 'Forma redonda antiaderente de 24 cm', 39.9, 18],
    ['Conjunto de medidores', 'Colheres e xícaras medidoras para receitas', 22.9, 25],
    ['Descascador de legumes', 'Descascador manual com lâmina de aço', 14.9, 32],
  ],
  'Alimentos e bebidas': [
    ['Café em grãos', 'Café torrado de origem brasileira, pacote de 250 g', 32.9, 35],
    ['Chá de camomila', 'Caixa com 15 sachês de infusão', 12.9, 50],
    ['Mel de abelha', 'Mel puro em pote de 300 g', 26.9, 24],
    ['Chocolate amargo', 'Barra de chocolate com 70% de cacau', 14.9, 45],
    ['Granola tradicional', 'Mistura crocante de cereais, pacote de 300 g', 18.9, 30],
    ['Geleia de frutas', 'Geleia artesanal de morango, pote de 240 g', 21.9, 20],
    ['Garrafa de água reutilizável', 'Garrafa leve de 750 ml sem BPA', 27.9, 40],
  ],
  Moda: [
    ['Camiseta básica', 'Camiseta de algodão unissex, tamanho M', 49.9, 30],
    ['Moletom confortável', 'Moletom com capuz e bolso frontal', 139.9, 18],
    ['Meias coloridas', 'Par de meias estampadas de algodão', 19.9, 40],
    ['Boné clássico', 'Boné ajustável para uso diário', 44.9, 24],
    ['Cachecol de inverno', 'Cachecol macio para dias frios', 59.9, 16],
    ['Capa de chuva compacta', 'Capa dobrável para levar na mochila', 39.9, 28],
    ['Bolsa de tecido', 'Sacola reutilizável de algodão', 24.9, 50],
  ],
  Calçados: [
    ['Tênis casual', 'Tênis leve para passeios e uso diário', 179.9, 15],
    ['Chinelo confortável', 'Chinelo de uso diário com sola macia', 39.9, 40],
    ['Meia esportiva', 'Par de meias respiráveis para atividade física', 16.9, 35],
    ['Cadarço colorido', 'Par de cadarços de algodão com 120 cm', 9.9, 60],
    ['Palmilha de conforto', 'Palmilha acolchoada para calçados fechados', 29.9, 25],
  ],
  'Beleza e cuidados': [
    ['Sabonete vegetal', 'Sabonete artesanal com fragrância suave', 12.9, 45],
    ['Hidratante para mãos', 'Creme hidratante em embalagem de 60 g', 19.9, 30],
    ['Escova de cabelo', 'Escova compacta para desembaraçar os fios', 24.9, 28],
    ['Necessaire', 'Estojo impermeável para itens de cuidado pessoal', 34.9, 22],
    ['Protetor labial', 'Bálsamo hidratante para os lábios', 11.9, 40],
    ['Toalha de rosto', 'Toalha macia de algodão, 50 x 80 cm', 22.9, 32],
    ['Espelho de bolsa', 'Espelho dobrável compacto', 14.9, 35],
  ],
  'Saúde e bem-estar': [
    ['Faixa elástica de alongamento', 'Faixa leve para exercícios de mobilidade', 29.9, 24],
    ['Máscara de dormir', 'Máscara macia para bloquear a luz', 19.9, 30],
    ['Bola antiestresse', 'Bola macia para pausas e relaxamento', 14.9, 50],
    ['Diário de gratidão', 'Caderno guiado para registrar momentos positivos', 34.9, 20],
    ['Almofada térmica', 'Bolsa reutilizável para compressa morna ou fria', 39.9, 18],
    ['Tapete de yoga', 'Tapete antiderrapante para alongamento e yoga', 99.9, 16],
  ],
  'Esportes e lazer': [
    ['Bola de futebol', 'Bola tamanho oficial para lazer', 89.9, 18],
    ['Corda de pular', 'Corda ajustável para exercícios e brincadeiras', 24.9, 35],
    ['Garrafa esportiva', 'Garrafa squeeze de 700 ml', 29.9, 40],
    ['Raquete de frescobol', 'Par de raquetes de madeira com bolinha', 74.9, 14],
    ['Kit de badminton', 'Duas raquetes e peteca para jogar ao ar livre', 109.9, 10],
    ['Baralho de cartas', 'Baralho tradicional para jogos em família', 12.9, 45],
    ['Pipa colorida', 'Pipa leve com linha para diversão ao ar livre', 19.9, 30],
  ],
  'Brinquedos e jogos': [
    ['Quebra-cabeça de 500 peças', 'Imagem de paisagem para montar em família', 49.9, 18],
    ['Jogo de memória', 'Cartas ilustradas para exercitar a memória', 29.9, 24],
    ['Blocos de montar', 'Conjunto criativo com 120 peças coloridas', 69.9, 16],
    ['Massinha de modelar', 'Kit com seis cores para criar e brincar', 17.9, 35],
    ['Ioiô de madeira', 'Brinquedo clássico para treinar movimentos', 14.9, 28],
    ['Dominó', 'Jogo de 28 peças em estojo compacto', 24.9, 20],
    ['Jogo de tabuleiro cooperativo', 'Desafio para jogar em equipe e resolver juntos', 89.9, 12],
  ],
  'Pet shop': [
    ['Brinquedo mordedor', 'Brinquedo resistente para cães de pequeno porte', 24.9, 30],
    ['Comedouro para pets', 'Tigela de aço inoxidável fácil de higienizar', 32.9, 25],
    ['Coleira ajustável', 'Coleira confortável para passeios', 39.9, 22],
    ['Bolinha para gatos', 'Brinquedo leve para estimular a brincadeira', 9.9, 45],
    ['Escova para pets', 'Escova para remover pelos soltos', 27.9, 18],
    ['Tapete higiênico', 'Pacote com sete unidades absorventes', 34.9, 20],
  ],
  'Jardim e ferramentas': [
    ['Sementes de manjericão', 'Pacote de sementes para cultivo em casa', 7.9, 40],
    ['Vaso para plantas', 'Vaso leve com prato para drenagem', 22.9, 25],
    ['Regador pequeno', 'Regador de 1,5 litro para plantas domésticas', 29.9, 15],
    ['Luvas de jardinagem', 'Luvas reforçadas para cuidar do jardim', 24.9, 20],
    ['Pá de jardim', 'Pá manual para plantio em vasos e canteiros', 18.9, 22],
    ['Kit de ferramentas básico', 'Chave de fenda, alicate e fita métrica', 79.9, 12],
    ['Lanterna de emergência', 'Lanterna LED compacta com pilhas inclusas', 34.9, 18],
  ],
  Automotivo: [
    ['Suporte veicular para celular', 'Suporte ajustável para painel ou saída de ar', 39.9, 24],
    ['Organizador de porta-malas', 'Bolsa dobrável para organizar objetos no carro', 59.9, 16],
    ['Pano de microfibra', 'Pano macio para limpeza automotiva', 12.9, 50],
    ['Aromatizador automotivo', 'Aromatizador compacto com fragrância suave', 16.9, 30],
    ['Cabo auxiliar de bateria', 'Cabos para auxílio em emergências automotivas', 89.9, 8],
  ],
  Informática: [
    ['Pen drive 64 GB', 'Armazenamento USB compacto para arquivos', 39.9, 30],
    ['SSD externo 1 TB', 'Armazenamento portátil com conexão USB-C', 499.9, 8],
    ['Mousepad grande', 'Superfície ampla para mouse e teclado', 54.9, 20],
    ['Cabo HDMI 2 m', 'Cabo para conectar computador, TV e monitor', 29.9, 35],
    ['Suporte para notebook', 'Suporte ajustável para melhorar a posição de uso', 89.9, 14],
    ['Adaptador de tomada universal', 'Adaptador compacto para diferentes padrões de plugue', 44.9, 20],
  ],
  Acessórios: [
    ['Chaveiro de tecido', 'Chaveiro leve com alça colorida', 9.9, 60],
    ['Carteira compacta', 'Carteira pequena com espaço para cartões', 39.9, 22],
    ['Óculos de sol', 'Armação leve com proteção UV', 79.9, 15],
    ['Guarda-chuva dobrável', 'Guarda-chuva compacto para levar na bolsa', 49.9, 20],
    ['Porta-cartões', 'Porta-cartões fino para o dia a dia', 24.9, 30],
    ['Pingente artesanal', 'Pingente feito à mão com design exclusivo', 34.9, 12],
  ],
  'Música e instrumentos': [
    ['Ukulele soprano', 'Instrumento compacto para iniciantes', 249.9, 6],
    ['Gaita de boca', 'Gaita diatônica para aprender melodias', 59.9, 10],
    ['Palhetas para violão', 'Kit com seis palhetas de espessuras variadas', 14.9, 35],
    ['Afinador digital', 'Afinador compacto para instrumentos de corda', 39.9, 18],
    ['Pandeiro', 'Instrumento de percussão para rodas musicais', 89.9, 8],
    ['Caderno de partituras', 'Pautas para compor e registrar músicas', 22.9, 25],
  ],
  'Arte e artesanato': [
    ['Kit de aquarela', 'Estojo com 12 cores e pincel', 44.9, 18],
    ['Tela para pintura', 'Tela de algodão tamanho 30 x 40 cm', 29.9, 20],
    ['Argila para modelar', 'Pacote de argila natural para trabalhos manuais', 19.9, 25],
    ['Linha para bordado', 'Conjunto com dez cores variadas', 24.9, 30],
    ['Pincéis artísticos', 'Kit com cinco pincéis de tamanhos diferentes', 34.9, 16],
    ['Kit de origami', 'Papéis coloridos e guia para dobraduras', 27.9, 22],
  ],
  'Viagem e camping': [
    ['Mochila de trilha', 'Mochila leve com capacidade de 30 litros', 219.9, 10],
    ['Lanterna de cabeça', 'Lanterna ajustável para atividades noturnas', 69.9, 14],
    ['Copo retrátil', 'Copo de silicone que ocupa pouco espaço', 24.9, 28],
    ['Capa para mochila', 'Capa impermeável para proteger da chuva', 39.9, 18],
    ['Bússola simples', 'Bússola compacta para orientação em passeios', 29.9, 15],
    ['Kit de viagem', 'Frascos reutilizáveis para levar na bagagem', 22.9, 25],
    ['Mapa de raspar', 'Mapa decorativo para marcar lugares visitados', 49.9, 12],
  ],
  'Bebês e crianças': [
    ['Babador de algodão', 'Babador lavável com fecho ajustável', 19.9, 24],
    ['Mordedor de silicone', 'Mordedor macio para bebês, fácil de higienizar', 29.9, 18],
    ['Livro de pano', 'Livro sensorial lavável para primeiras descobertas', 39.9, 14],
    ['Blocos macios', 'Conjunto de blocos leves para empilhar', 49.9, 16],
    ['Copo infantil', 'Copo com alças e tampa para facilitar o uso', 24.9, 20],
    ['Naninha de tecido', 'Pano macio de apego para momentos de descanso', 34.9, 12],
  ],
  Escritório: [
    ['Suporte para monitor', 'Base para elevar o monitor e organizar a mesa', 119.9, 12],
    ['Organizador de mesa', 'Compartimentos para canetas e pequenos objetos', 34.9, 25],
    ['Grampeador compacto', 'Grampeador de mesa com removedor integrado', 22.9, 20],
    ['Calculadora de bolso', 'Calculadora básica com visor de oito dígitos', 19.9, 30],
    ['Quadro branco pequeno', 'Lousa para anotações com marcador incluso', 49.9, 15],
    ['Apoio para os pés', 'Apoio ajustável para melhorar o conforto na mesa', 99.9, 10],
  ],
  Games: [
    ['Controle USB para computador', 'Controle com fio para jogos compatíveis', 89.9, 14],
    ['Jogo de cartas estratégico', 'Jogo rápido de estratégia para duas a quatro pessoas', 39.9, 18],
    ['Headset gamer', 'Fone com microfone ajustável para partidas', 159.9, 10],
    ['Suporte para controles', 'Base de mesa para guardar dois controles', 44.9, 16],
    ['Cartão-presente de jogos', 'Crédito digital para presentear quem joga', 50, 20],
    ['Livro de desafios de lógica', 'Desafios de raciocínio para pausas entre partidas', 29.9, 20],
  ],
  Colecionáveis: [
    ['Miniatura de nave espacial', 'Peça decorativa em escala para colecionadores', 79.9, 8],
    ['Moeda comemorativa decorativa', 'Réplica de coleção para exposição', 34.9, 15],
    ['Cartão-postal vintage', 'Cartão ilustrado inspirado em viagens antigas', 8.9, 40],
    ['Figura de animal em madeira', 'Peça artesanal esculpida para decoração', 49.9, 10],
    ['Pôster de constelações', 'Pôster educativo com mapa do céu noturno', 39.9, 18],
  ],
  Presentes: [
    ['Vale-presente de R$ 25', 'Crédito para escolher qualquer produto da loja', 25, 100],
    ['Vale-presente de R$ 50', 'Crédito para escolher qualquer produto da loja', 50, 100],
    ['Caixa para presente', 'Caixa reutilizável com espaço para uma mensagem', 19.9, 25],
    ['Cartão de aniversário', 'Cartão ilustrado com espaço para dedicatória', 9.9, 40],
    ['Kit surpresa', 'Seleção de pequenos itens variados para presentear', 59.9, 10],
  ],
  'Serviços e experiências': [
    ['Aula introdutória de desenho', 'Encontro de uma hora para experimentar desenho', 89.9, 10],
    ['Sessão de organização de ideias', 'Conversa guiada para estruturar um projeto pessoal', 99.9, 8],
    ['Consultoria criativa de 30 minutos', 'Bate-papo para explorar caminhos para uma ideia', 79.9, 10],
    ['Oficina de origami', 'Aula prática para aprender dobraduras básicas', 59.9, 12],
    ['Passeio fotográfico virtual', 'Roteiro comentado para observar detalhes da cidade', 49.9, 20],
    ['Playlist personalizada', 'Seleção musical feita a partir do seu tema favorito', 39.9, 15],
    ['Hora de companhia para conversar', 'Encontro online informal para conversar e trocar ideias', 49.9, 10],
  ],
  'Conceitos e curiosidades': [
    ['O conceito de infinito', 'Cartão educativo ilustrado sobre a ideia de infinito', 12.9, 30],
    ['Uma pergunta sem resposta única', 'Cartas com questões para conversas e reflexão', 24.9, 25],
    ['Kit de experiências mentais', 'Desafios curtos para explorar lógica e imaginação', 34.9, 18],
    ['Mapa das emoções', 'Pôster para nomear e conversar sobre sentimentos', 29.9, 20],
    ['Cápsula do tempo', 'Kit para guardar uma carta e lembranças para o futuro', 44.9, 12],
    ['Vale uma ideia nova', 'Convite para uma sessão de brainstorming guiado', 39.9, 15],
    ['Minuto de silêncio', 'Cartão-presente simbólico para lembrar de fazer uma pausa', 4.9, 100],
    ['Kit de curiosidades aleatórias', 'Cartões com fatos para iniciar conversas', 19.9, 28],
  ],
};

async function criarAdmin() {
  if (!process.env.ADMIN_SECRET_ARN) return;
  const { email, password } = await getSecret(process.env.ADMIN_SECRET_ARN);
  if (await users.buscarPorEmail(email)) return;
  await users.criar({
    nome: 'Admin',
    email,
    senha_hash: await bcrypt.hash(password, 10),
    papel: 'admin',
  });
}

async function criarDemo() {
  const categoriasExistentes = await categorias.listarTodas();
  const categoriasPorNome = new Map(categoriasExistentes.map((categoria) => [categoria.nome, categoria]));
  const { itens: produtosExistentes } = await produtos.listarTodos({ limite: Number.MAX_SAFE_INTEGER });
  const nomesPorCategoria = new Map();

  for (const produto of produtosExistentes) {
    if (!nomesPorCategoria.has(produto.categoria_id)) {
      nomesPorCategoria.set(produto.categoria_id, new Set());
    }
    nomesPorCategoria.get(produto.categoria_id).add(produto.nome);
  }

  for (const [nome, itens] of Object.entries(DEMO)) {
    let categoria = categoriasPorNome.get(nome);
    if (!categoria) {
      categoria = await categorias.criar({ nome });
      categoriasPorNome.set(nome, categoria);
    }

    if (!nomesPorCategoria.has(categoria.id)) nomesPorCategoria.set(categoria.id, new Set());
    const nomesExistentes = nomesPorCategoria.get(categoria.id);
    for (const [pn, descricao, preco, estoque] of itens) {
      if (nomesExistentes.has(pn)) continue;
      await produtos.criar({ nome: pn, descricao, preco, estoque, categoria_id: categoria.id });
      nomesExistentes.add(pn);
    }
  }
}

exports.handler = async () => {
  await criarAdmin();
  if (process.env.SEED_DEMO === 'true') await criarDemo();
  return { ok: true };
};
