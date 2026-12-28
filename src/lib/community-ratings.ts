import type { LeagueInfo, MemberBadge, SteamConsensus } from "@/lib/types";

/**
 * Peso equivalente (em "votos virtuais") atribuído à nota da API externa
 * na média ponderada bayesiana:
 *   notaFinal = (n * mediaComunidade10 + k * notaApi) / (n + k)
 *
 * Com k = 5:
 * - 0 votos na comunidade  -> 100% API
 * - 5 votos na comunidade  -> 50% Comunidade / 50% API
 * - 15 votos na comunidade -> 75% Comunidade / 25% API
 */
export const DEFAULT_PRIOR_WEIGHT = 5;

export function normalizeStarRatingTo10(rating5: number): number {
  return Number(Math.max(0, Math.min(10, rating5 * 2)).toFixed(1));
}

export function computeWeightedRating(params: {
  apiRating: number | null;
  communityAvg5: number | null;
  communityVotes: number;
  priorWeight?: number;
}): {
  weightedRating: number | null;
  communityRating10: number | null;
} {
  const { apiRating, communityAvg5, communityVotes, priorWeight = DEFAULT_PRIOR_WEIGHT } = params;
  const hasCommunity =
    communityVotes > 0 && communityAvg5 !== null && Number.isFinite(communityAvg5);
  const communityRating10 = hasCommunity ? normalizeStarRatingTo10(communityAvg5) : null;
  const hasApi = apiRating !== null && Number.isFinite(apiRating);

  if (hasCommunity && communityRating10 !== null && hasApi) {
    const weighted =
      (communityVotes * communityRating10 + priorWeight * apiRating) /
      (communityVotes + priorWeight);
    return {
      weightedRating: Number(weighted.toFixed(1)),
      communityRating10,
    };
  }

  if (hasCommunity && communityRating10 !== null) {
    return {
      weightedRating: communityRating10,
      communityRating10,
    };
  }

  if (hasApi) {
    return {
      weightedRating: Number(apiRating.toFixed(1)),
      communityRating10: null,
    };
  }

  return { weightedRating: null, communityRating10: null };
}

/**
 * Veredito inspirado na Steam com base na proporção de notas positivas (>= 3.5★).
 */
export function computeSteamConsensus(
  positiveCount: number,
  totalVotes: number
): SteamConsensus | null {
  if (totalVotes <= 0) return null;
  const positivePct = Math.round((positiveCount / totalVotes) * 100);

  if (positivePct >= 90 && totalVotes >= 3) {
    return { label: "Extremamente Positivas", positivePct, tone: "overwhelming" };
  }
  if (positivePct >= 80) {
    return { label: "Muito Positivas", positivePct, tone: "overwhelming" };
  }
  if (positivePct >= 65) {
    return { label: "Positivas", positivePct, tone: "positive" };
  }
  if (positivePct >= 45) {
    return { label: "Neutras", positivePct, tone: "mixed" };
  }
  return { label: "Negativas", positivePct, tone: "negative" };
}

export function getConsensusBadgeClass(consensus: SteamConsensus): string {
  switch (consensus.tone) {
    case "overwhelming":
      return "border-sky-400/45 bg-sky-500/15 text-sky-300";
    case "positive":
      return "border-emerald-400/45 bg-emerald-500/15 text-emerald-300";
    case "mixed":
      return "border-amber-400/45 bg-amber-500/15 text-amber-300";
    case "negative":
      return "border-rose-400/45 bg-rose-500/15 text-rose-300";
  }
}

export const LEAGUES: LeagueInfo[] = [
  { id: "bronze", name: "Liga Bronze", minXp: 0, nextMinXp: 100, color: "#CD7F32" },
  { id: "prata", name: "Liga Prata", minXp: 100, nextMinXp: 250, color: "#94A3B8" },
  { id: "ouro", name: "Liga Ouro", minXp: 250, nextMinXp: 500, color: "#F59E0B" },
  { id: "safira", name: "Liga Safira", minXp: 500, nextMinXp: 900, color: "#0066FF" },
  { id: "rubi", name: "Liga Rubi", minXp: 900, nextMinXp: 1500, color: "#EF4444" },
  { id: "obsidiana", name: "Liga Obsidiana", minXp: 1500, nextMinXp: null, color: "#A855F7" },
];

export function getLeagueForXp(xp: number): LeagueInfo {
  let current = LEAGUES[0];
  for (const league of LEAGUES) {
    if (xp >= league.minXp) {
      current = league;
    }
  }
  return current;
}

export function computeMemberXp(stats: {
  totalLogs: number;
  ratedLogs: number;
  reviewsCount: number;
  favoritesCount: number;
  helpfulReceived: number;
  publicListsCount: number;
}): number {
  return (
    stats.totalLogs * 15 +
    stats.ratedLogs * 10 +
    stats.reviewsCount * 25 +
    stats.favoritesCount * 5 +
    stats.helpfulReceived * 10 +
    stats.publicListsCount * 20
  );
}

/**
 * Calcula a ofensiva (streak estilo Duolingo) de dias consecutivos com atividade.
 * Considera a sequência ativa se o usuário registrou algo hoje ou ontem.
 */
export function computeStreakDays(dates: Date[], now: Date = new Date()): number {
  if (dates.length === 0) return 0;

  const toDayKey = (d: Date) => {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const uniqueDays = new Set(dates.map(toDayKey));
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  if (!uniqueDays.has(toDayKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!uniqueDays.has(toDayKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(toDayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function computeMemberBadges(stats: {
  moviesCount: number;
  tvCount: number;
  gamesCount: number;
  booksCount: number;
  reviewsCount: number;
  publicListsCount: number;
  streakDays: number;
  helpfulReceived: number;
}): MemberBadge[] {
  return [
    {
      id: "cinefilo",
      label: "Cinéfilo",
      description: "Registre 5 ou mais filmes",
      unlocked: stats.moviesCount >= 5,
    },
    {
      id: "maratonista",
      label: "Maratonista",
      description: "Registre 3 ou mais séries",
      unlocked: stats.tvCount >= 3,
    },
    {
      id: "gamer",
      label: "Gamer",
      description: "Registre 3 ou mais jogos",
      unlocked: stats.gamesCount >= 3,
    },
    {
      id: "leitor",
      label: "Leitor",
      description: "Registre 3 ou mais livros",
      unlocked: stats.booksCount >= 3,
    },
    {
      id: "critico",
      label: "Crítico",
      description: "Escreva 3 ou mais reviews",
      unlocked: stats.reviewsCount >= 3,
    },
    {
      id: "curador",
      label: "Curador",
      description: "Crie 2 ou mais listas públicas",
      unlocked: stats.publicListsCount >= 2,
    },
    {
      id: "em_chamas",
      label: "Em Chamas",
      description: "Mantenha ofensiva de 3+ dias",
      unlocked: stats.streakDays >= 3,
    },
    {
      id: "voz_util",
      label: "Voz Útil",
      description: "Receba 3+ reações Útil em reviews",
      unlocked: stats.helpfulReceived >= 3,
    },
  ];
}
