import type { MediaDetail, PersonDetail, UnifiedMediaItem } from "@/lib/types";

/**
 * Catálogo curado de fallback usado apenas quando TMDB_API_KEY / RAWG_API_KEY
 * ainda não foram configuradas no .env.local. Usa IDs reais do TMDB/RAWG.
 */
export const CURATED_MOVIES: MediaDetail[] = [
  {
    mediaType: "movie",
    externalId: "157336",
    title: "Interestelar",
    tagline: "A humanidade nasceu na Terra. Nunca foi destinada a morrer aqui.",
    posterUrl: "https://image.tmdb.org/t/p/w500/nCbkOyOMTEwlEV0LtCOvCnwEONA.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    rating: 8.4,
    releaseDate: "2014-11-05",
    year: "2014",
    genres: ["Ficção Científica", "Drama", "Aventura"],
    overview:
      "As reservas naturais da Terra estão chegando ao fim e um grupo de astronautas recebe a missão de verificar possíveis planetas para receberem a população mundial, possibilitando a continuação da espécie.",
    runtimeMinutes: 169,
    providers: ["Max", "Prime Video"],
    castOrStudios: [
      { id: "525", name: "Christopher Nolan", role: "Direção", imageUrl: null, isPersonLink: true },
      { id: "10297", name: "Matthew McConaughey", role: "Cooper", imageUrl: null, isPersonLink: true },
      { id: "1813", name: "Anne Hathaway", role: "Brand", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [
      { id: "max", name: "Max", logoUrl: null, type: "stream" },
      { id: "prime", name: "Amazon Prime Video", logoUrl: null, type: "stream" },
      { id: "apple", name: "Apple TV", logoUrl: null, type: "rent" },
    ],
    source: "curated",
  },
  {
    mediaType: "movie",
    externalId: "155",
    title: "Batman: O Cavaleiro das Trevas",
    tagline: "Por que tão sério?",
    posterUrl: "https://image.tmdb.org/t/p/w500/4lj1ikfsSmMZNyfdi8R8Tv5tsgb.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/dqK9Hag1054tghRQSqLSfrkvQnA.jpg",
    rating: 8.5,
    releaseDate: "2008-07-16",
    year: "2008",
    genres: ["Ação", "Crime", "Drama"],
    overview:
      "Com a ajuda do tenente Jim Gordon e do promotor Harvey Dent, Batman tem tudo para banir o crime organizado de Gotham, mas o caos se instala com a ascensão do Coringa.",
    runtimeMinutes: 152,
    providers: ["Max"],
    castOrStudios: [
      { id: "525", name: "Christopher Nolan", role: "Direção", imageUrl: null, isPersonLink: true },
      { id: "3894", name: "Christian Bale", role: "Bruce Wayne / Batman", imageUrl: null, isPersonLink: true },
      { id: "1810", name: "Heath Ledger", role: "Coringa", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [
      { id: "max", name: "Max", logoUrl: null, type: "stream" },
      { id: "apple", name: "Apple TV", logoUrl: null, type: "buy" },
    ],
    source: "curated",
  },
  {
    mediaType: "movie",
    externalId: "693134",
    title: "Duna: Parte Dois",
    tagline: "Vida longa aos guerreiros.",
    posterUrl: "https://image.tmdb.org/t/p/w500/e8pI4XkYgUMuSJ8cEFbJE18wc4e.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    rating: 8.2,
    releaseDate: "2024-02-27",
    year: "2024",
    genres: ["Ficção Científica", "Aventura"],
    overview:
      "Paul Atreides se une a Chani e aos Fremen em uma jornada de vingança contra os conspiradores que destruíram sua família, enfrentando uma escolha entre o amor e o destino do universo.",
    runtimeMinutes: 166,
    providers: ["Max"],
    castOrStudios: [
      { id: "137427", name: "Denis Villeneuve", role: "Direção", imageUrl: null, isPersonLink: true },
      { id: "1190668", name: "Timothée Chalamet", role: "Paul Atreides", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [
      { id: "max", name: "Max", logoUrl: null, type: "stream" },
      { id: "prime", name: "Prime Video", logoUrl: null, type: "rent" },
    ],
    source: "curated",
  },
  {
    mediaType: "movie",
    externalId: "496243",
    title: "Parasita",
    tagline: "Aja como se fosse o dono do lugar.",
    posterUrl: "https://image.tmdb.org/t/p/w500/igw938inb6Fy0YVcwIyxQ7Lu5FO.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg",
    rating: 8.5,
    releaseDate: "2019-05-30",
    year: "2019",
    genres: ["Thriller", "Drama", "Comédia"],
    overview:
      "Toda a família de Ki-taek está desempregada e passa a se infiltrar na rotina de uma família milionária de Seul, desencadeando uma cadeia inesperada de eventos.",
    runtimeMinutes: 132,
    providers: ["Max", "Telecine"],
    castOrStudios: [
      { id: "21684", name: "Bong Joon-ho", role: "Direção", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [
      { id: "max", name: "Max", logoUrl: null, type: "stream" },
      { id: "globoplay", name: "Globoplay", logoUrl: null, type: "stream" },
    ],
    source: "curated",
  },
];

export const CURATED_TV: MediaDetail[] = [
  {
    mediaType: "tv",
    externalId: "1396",
    title: "Breaking Bad",
    tagline: "Mude a equação.",
    posterUrl: "https://image.tmdb.org/t/p/w500/30erzlzIOtOK3k3T3BAl1GiVMP1.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg",
    rating: 8.9,
    releaseDate: "2008-01-20",
    year: "2008",
    genres: ["Drama", "Crime"],
    overview:
      "Ao descobrir um câncer terminal, um professor de química do ensino médio se associa a um ex-aluno para assegurar o futuro financeiro de sua família.",
    seasonsCount: 5,
    providers: ["Netflix"],
    castOrStudios: [
      { id: "17419", name: "Bryan Cranston", role: "Walter White", imageUrl: null, isPersonLink: true },
      { id: "84497", name: "Aaron Paul", role: "Jesse Pinkman", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [{ id: "netflix", name: "Netflix", logoUrl: null, type: "stream" }],
    source: "curated",
  },
  {
    mediaType: "tv",
    externalId: "95396",
    title: "Ruptura (Severance)",
    tagline: "Separe o trabalho da sua vida.",
    posterUrl: "https://image.tmdb.org/t/p/w500/lFf6LLrQjYldcZItzOkGmMMigP7.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/ixgFmf1X59PUasa2TLqpj8tjMTff.jpg",
    rating: 8.4,
    releaseDate: "2022-02-17",
    year: "2022",
    genres: ["Ficção Científica", "Mistério", "Drama"],
    overview:
      "Mark lidera uma equipe de escritório cujas memórias foram cirurgicamente divididas entre a vida profissional e a pessoal.",
    seasonsCount: 2,
    providers: ["Apple TV+"],
    castOrStudios: [
      { id: "36801", name: "Adam Scott", role: "Mark Scout", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [{ id: "appletv", name: "Apple TV+", logoUrl: null, type: "stream" }],
    source: "curated",
  },
  {
    mediaType: "tv",
    externalId: "100088",
    title: "The Last of Us",
    tagline: "Quando você está perdido na escuridão, procure a luz.",
    posterUrl: "https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
    backdropUrl: "https://image.tmdb.org/t/p/w1280/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg",
    rating: 8.6,
    releaseDate: "2023-01-15",
    year: "2023",
    genres: ["Drama", "Ação", "Aventura"],
    overview:
      "Vinte anos após a destruição da civilização moderna, Joel é contratado para levar Ellie para fora de uma zona de quarentena opressiva.",
    seasonsCount: 2,
    providers: ["Max"],
    castOrStudios: [
      { id: "1253360", name: "Pedro Pascal", role: "Joel Miller", imageUrl: null, isPersonLink: true },
    ],
    watchProviders: [{ id: "max", name: "Max", logoUrl: null, type: "stream" }],
    source: "curated",
  },
];

export const CURATED_GAMES: MediaDetail[] = [
  {
    mediaType: "game",
    externalId: "326243",
    title: "Elden Ring",
    posterUrl: "https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg",
    backdropUrl: "https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg",
    rating: 9.2,
    releaseDate: "2022-02-25",
    year: "2022",
    genres: ["RPG", "Ação", "Mundo Aberto"],
    overview:
      "Levante-se, Maculado, e seja guiado pela graça para portar o poder do Anel Prístino e se tornar um Lorde Prístino nas Terras Intermédias.",
    metacritic: 96,
    platforms: ["PC", "PlayStation 5", "Xbox Series X/S"],
    providers: ["Steam", "PlayStation Store", "Xbox Store"],
    castOrStudios: [
      { id: "fromsoftware", name: "FromSoftware", role: "Desenvolvedora", imageUrl: null },
      { id: "bandai", name: "Bandai Namco", role: "Publicadora", imageUrl: null },
    ],
    watchProviders: [
      { id: "steam", name: "Steam", logoUrl: null, type: "store", url: "https://store.steampowered.com" },
      { id: "psn", name: "PlayStation Store", logoUrl: null, type: "store", url: "https://store.playstation.com" },
      { id: "xbox", name: "Xbox Store", logoUrl: null, type: "store", url: "https://www.xbox.com" },
    ],
    source: "curated",
  },
  {
    mediaType: "game",
    externalId: "28",
    title: "Red Dead Redemption 2",
    posterUrl: "https://media.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg",
    backdropUrl: "https://media.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg",
    rating: 9.3,
    releaseDate: "2018-10-26",
    year: "2018",
    genres: ["Ação", "Aventura", "Mundo Aberto"],
    overview:
      "Estados Unidos, 1899. Arthur Morgan e a gangue Van der Linde são forçados a fugir enquanto agentes federais e os melhores caçadores de recompensas os perseguem.",
    metacritic: 97,
    platforms: ["PC", "PlayStation", "Xbox"],
    providers: ["Steam", "Rockstar Games", "PlayStation Store"],
    castOrStudios: [
      { id: "rockstar", name: "Rockstar Games", role: "Desenvolvedora", imageUrl: null },
    ],
    watchProviders: [
      { id: "steam", name: "Steam", logoUrl: null, type: "store", url: "https://store.steampowered.com" },
      { id: "psn", name: "PlayStation Store", logoUrl: null, type: "store", url: "https://store.playstation.com" },
    ],
    source: "curated",
  },
  {
    mediaType: "game",
    externalId: "3328",
    title: "The Witcher 3: Wild Hunt",
    posterUrl: "https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg",
    backdropUrl: "https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg",
    rating: 9.3,
    releaseDate: "2015-05-18",
    year: "2015",
    genres: ["RPG", "Ação", "Fantasia"],
    overview:
      "Você é Geralt de Rívia, mercenário matador de monstros, em uma jornada épica por um continente devastado pela guerra em busca da Criança da Profecia.",
    metacritic: 92,
    platforms: ["PC", "PlayStation 5", "Xbox Series X/S", "Nintendo Switch"],
    providers: ["Steam", "GOG", "PlayStation Store"],
    castOrStudios: [
      { id: "cdpr", name: "CD PROJEKT RED", role: "Desenvolvedora", imageUrl: null },
    ],
    watchProviders: [
      { id: "steam", name: "Steam", logoUrl: null, type: "store", url: "https://store.steampowered.com" },
      { id: "gog", name: "GOG.com", logoUrl: null, type: "store", url: "https://www.gog.com" },
    ],
    source: "curated",
  },
  {
    mediaType: "game",
    externalId: "324997",
    title: "Baldur's Gate 3",
    posterUrl: "https://media.rawg.io/media/games/699/69907ecf13f172e9e144069769c3be73.jpg",
    backdropUrl: "https://media.rawg.io/media/games/699/69907ecf13f172e9e144069769c3be73.jpg",
    rating: 9.4,
    releaseDate: "2023-08-03",
    year: "2023",
    genres: ["RPG", "Estratégia", "Aventura"],
    overview:
      "Reúna seu grupo e retorne aos Reinos Esquecidos em uma história de amizade e traição, sacrifício e sobrevivência, e a atração do poder absoluto.",
    metacritic: 96,
    platforms: ["PC", "PlayStation 5", "Xbox Series X/S"],
    providers: ["Steam", "GOG", "PlayStation Store"],
    castOrStudios: [
      { id: "larian", name: "Larian Studios", role: "Desenvolvedora", imageUrl: null },
    ],
    watchProviders: [
      { id: "steam", name: "Steam", logoUrl: null, type: "store", url: "https://store.steampowered.com" },
      { id: "gog", name: "GOG.com", logoUrl: null, type: "store", url: "https://www.gog.com" },
    ],
    source: "curated",
  },
];

export const CURATED_PEOPLE: PersonDetail[] = [
  {
    externalId: "525",
    name: "Christopher Nolan",
    profileUrl: "https://image.tmdb.org/t/p/w500/xuAIuYSmsUzKlUMBFGVZaWsY3DZ.jpg",
    knownForDepartment: "Direção",
    biography:
      "Cineasta britânico-americano reconhecido mundialmente por narrativas não lineares, uso de efeitos práticos em larga escala e produções de ficção científica e suspense.",
    birthday: "1970-07-30",
    placeOfBirth: "Londres, Reino Unido",
    credits: [CURATED_MOVIES[1], CURATED_MOVIES[0]],
    source: "curated",
  },
  {
    externalId: "137427",
    name: "Denis Villeneuve",
    profileUrl: "https://image.tmdb.org/t/p/w500/zdDx9Xs93UIrJFWYApYR28J8M6b.jpg",
    knownForDepartment: "Direção",
    biography:
      "Diretor e roteirista canadense aclamado por obras atmosféricas de ficção científica e drama como Duna, Blade Runner 2049 e A Chegada.",
    birthday: "1967-10-03",
    placeOfBirth: "Trois-Rivières, Canadá",
    credits: [CURATED_MOVIES[2]],
    source: "curated",
  },
  {
    externalId: "1253360",
    name: "Pedro Pascal",
    profileUrl: "https://image.tmdb.org/t/p/w500/9VYK7oxcqhjd5LAH6ZFJ3XzOlID.jpg",
    knownForDepartment: "Atuação",
    biography:
      "Ator chileno-americano amplamente reconhecido por papéis de destaque em The Last of Us, The Mandalorian, Narcos e Game of Thrones.",
    birthday: "1975-04-02",
    placeOfBirth: "Santiago, Chile",
    credits: [CURATED_TV[2]],
    source: "curated",
  },
  {
    externalId: "17419",
    name: "Bryan Cranston",
    profileUrl: "https://image.tmdb.org/t/p/w500/7Jahy5LZX2Fo8fGJltMreAI49hC.jpg",
    knownForDepartment: "Atuação",
    biography:
      "Ator, diretor e produtor vencedor de múltiplos prêmios Emmy por sua atuação lendária como Walter White em Breaking Bad.",
    birthday: "1956-03-07",
    placeOfBirth: "Hollywood, EUA",
    credits: [CURATED_TV[0]],
    source: "curated",
  },
];

export function curatedPersonToUnified(p: PersonDetail): UnifiedMediaItem {
  return {
    mediaType: "person",
    externalId: p.externalId,
    title: p.name,
    subtitle: p.knownForDepartment,
    posterUrl: p.profileUrl,
    rating: null,
    releaseDate: p.birthday,
    year: null,
    genres: [p.knownForDepartment],
    overview: p.biography,
    knownForDepartment: p.knownForDepartment,
    source: "curated",
  };
}
