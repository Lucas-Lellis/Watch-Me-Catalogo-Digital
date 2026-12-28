import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { listItems, lists, mediaLogs, reviewReactions, users } from "@/db/schema";
import {
  computeMemberBadges,
  computeMemberXp,
  computeSteamConsensus,
  computeStreakDays,
  computeWeightedRating,
  DEFAULT_PRIOR_WEIGHT,
  getLeagueForXp,
  normalizeStarRatingTo10,
} from "@/lib/community-ratings";
import type {
  CommunityHubDto,
  CommunityMemberDto,
  CommunityPublicListDto,
  CommunityReviewDto,
  CommunityTopMediaDto,
  LogStatus,
  MediaCommunityBreakdownDto,
  MediaType,
  ReviewReactionCounts,
  ReviewReactionKind,
  UnifiedMediaItem,
} from "@/lib/types";

interface AggregatedMediaRating {
  avg5: number | null;
  votes: number;
  positiveVotes: number;
  favoritesCount: number;
}

function mediaKey(mediaType: string, externalId: string): string {
  return `${mediaType}:${externalId}`;
}

function canQueryDb(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function emptyReactionCounts(): ReviewReactionCounts {
  return { helpful: 0, funny: 0, insightful: 0 };
}

async function fetchReactionMap(
  logIds: string[],
  viewerUserId: string | null
): Promise<{
  countsByLog: Map<string, ReviewReactionCounts>;
  viewerByLog: Map<string, ReviewReactionKind[]>;
}> {
  const countsByLog = new Map<string, ReviewReactionCounts>();
  const viewerByLog = new Map<string, ReviewReactionKind[]>();

  if (!canQueryDb() || logIds.length === 0) {
    return { countsByLog, viewerByLog };
  }

  try {
    const db = getDb();
    const rows = await db
      .select({
        logId: reviewReactions.logId,
        userId: reviewReactions.userId,
        reaction: reviewReactions.reaction,
      })
      .from(reviewReactions)
      .where(inArray(reviewReactions.logId, logIds));

    for (const r of rows) {
      if (r.reaction !== "helpful" && r.reaction !== "funny" && r.reaction !== "insightful") {
        continue;
      }
      const counts = countsByLog.get(r.logId) ?? emptyReactionCounts();
      counts[r.reaction] += 1;
      countsByLog.set(r.logId, counts);

      if (viewerUserId && r.userId === viewerUserId) {
        const list = viewerByLog.get(r.logId) ?? [];
        if (!list.includes(r.reaction)) list.push(r.reaction);
        viewerByLog.set(r.logId, list);
      }
    }
  } catch {
    // Graceful fallback caso a tabela review_reactions ainda não tenha sido migrada
  }

  return { countsByLog, viewerByLog };
}

/**
 * Busca estatísticas agregadas da comunidade em lote para uma lista de obras.
 */
export async function getCommunityStatsForItems(
  items: Array<{ mediaType: MediaType; externalId: string }>
): Promise<Map<string, AggregatedMediaRating>> {
  const map = new Map<string, AggregatedMediaRating>();
  if (!canQueryDb() || items.length === 0) return map;

  const uniqueIds = Array.from(new Set(items.map((i) => i.externalId)));
  const uniqueTypes = Array.from(new Set(items.map((i) => i.mediaType)));
  if (uniqueIds.length === 0 || uniqueTypes.length === 0) return map;

  try {
    const db = getDb();
    const rows = await db
      .select({
        mediaType: mediaLogs.mediaType,
        externalId: mediaLogs.externalId,
        avg5: sql<string | null>`avg(${mediaLogs.rating})`,
        votes: sql<number>`count(${mediaLogs.rating})::int`,
        positiveVotes: sql<number>`count(*) filter (where ${mediaLogs.rating} >= 3.5)::int`,
        favoritesCount: sql<number>`count(*) filter (where ${mediaLogs.isFavorite} = true)::int`,
      })
      .from(mediaLogs)
      .where(
        and(
          inArray(mediaLogs.mediaType, uniqueTypes),
          inArray(mediaLogs.externalId, uniqueIds)
        )
      )
      .groupBy(mediaLogs.mediaType, mediaLogs.externalId);

    for (const r of rows) {
      map.set(mediaKey(r.mediaType, r.externalId), {
        avg5: r.avg5 !== null ? Number(r.avg5) : null,
        votes: Number(r.votes) || 0,
        positiveVotes: Number(r.positiveVotes) || 0,
        favoritesCount: Number(r.favoritesCount) || 0,
      });
    }
  } catch {
    // Se o banco estiver indisponível, mantém as notas originais das APIs sem quebrar o catálogo
  }

  return map;
}

/**
 * Enriquece os itens do catálogo com a média ponderada (Comunidade + API) e o veredito Steam.
 */
export async function enrichMediaItemsWithCommunity(
  items: UnifiedMediaItem[]
): Promise<UnifiedMediaItem[]> {
  if (items.length === 0) return items;

  const statsMap = await getCommunityStatsForItems(items);
  if (statsMap.size === 0) {
    return items.map((item) => ({
      ...item,
      apiRating: item.rating,
      communityRating: null,
      communityVotes: 0,
      consensus: null,
    }));
  }

  return items.map((item) => {
    const apiRating = item.rating;
    const stats = statsMap.get(mediaKey(item.mediaType, item.externalId));
    if (!stats || stats.votes === 0) {
      return {
        ...item,
        apiRating,
        communityRating: null,
        communityVotes: 0,
        consensus: null,
      };
    }

    const { weightedRating, communityRating10 } = computeWeightedRating({
      apiRating,
      communityAvg5: stats.avg5,
      communityVotes: stats.votes,
    });
    const consensus = computeSteamConsensus(stats.positiveVotes, stats.votes);

    return {
      ...item,
      rating: weightedRating,
      apiRating,
      communityRating: communityRating10,
      communityVotes: stats.votes,
      consensus,
    };
  });
}

/**
 * Detalhamento completo da comunidade para uma obra específica:
 * média ponderada, distribuição 1★–5★, veredito Steam e reviews dos usuários.
 */
export async function getMediaCommunityBreakdown(params: {
  mediaType: MediaType;
  externalId: string;
  apiRating: number | null;
  viewerUserId: string | null;
}): Promise<MediaCommunityBreakdownDto> {
  const { mediaType, externalId, apiRating, viewerUserId } = params;
  const emptyDistribution = [1, 2, 3, 4, 5].map((star) => ({ star, count: 0 }));

  if (!canQueryDb()) {
    return {
      mediaType,
      externalId,
      apiRating,
      communityRating5: null,
      communityRating10: null,
      communityVotes: 0,
      weightedRating: apiRating,
      priorWeight: DEFAULT_PRIOR_WEIGHT,
      consensus: null,
      favoritesCount: 0,
      distribution: emptyDistribution,
      reviews: [],
    };
  }

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: mediaLogs.id,
        mediaType: mediaLogs.mediaType,
        externalId: mediaLogs.externalId,
        titleSnapshot: mediaLogs.titleSnapshot,
        posterSnapshot: mediaLogs.posterSnapshot,
        status: mediaLogs.status,
        rating: mediaLogs.rating,
        review: mediaLogs.review,
        isFavorite: mediaLogs.isFavorite,
        loggedAt: mediaLogs.loggedAt,
        updatedAt: mediaLogs.updatedAt,
        authorId: users.id,
        authorUsername: users.username,
        authorName: users.name,
        authorAvatarColor: users.avatarColor,
      })
      .from(mediaLogs)
      .innerJoin(users, eq(mediaLogs.userId, users.id))
      .where(
        and(eq(mediaLogs.mediaType, mediaType), eq(mediaLogs.externalId, externalId))
      )
      .orderBy(desc(mediaLogs.updatedAt))
      .limit(100);

    const ratedValues: number[] = [];
    let positiveVotes = 0;
    let favoritesCount = 0;
    const distCounts = new Map<number, number>([
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
    ]);

    for (const row of rows) {
      if (row.isFavorite) favoritesCount += 1;
      if (row.rating !== null) {
        const val = Number(row.rating);
        if (Number.isFinite(val) && val > 0) {
          ratedValues.push(val);
          if (val >= 3.5) positiveVotes += 1;
          const bucket = Math.max(1, Math.min(5, Math.round(val)));
          distCounts.set(bucket, (distCounts.get(bucket) ?? 0) + 1);
        }
      }
    }

    const communityVotes = ratedValues.length;
    const communityRating5 =
      communityVotes > 0
        ? Number((ratedValues.reduce((sum, v) => sum + v, 0) / communityVotes).toFixed(2))
        : null;

    const { weightedRating, communityRating10 } = computeWeightedRating({
      apiRating,
      communityAvg5: communityRating5,
      communityVotes,
    });

    const consensus = computeSteamConsensus(positiveVotes, communityVotes);

    const logIds = rows.map((r) => r.id);
    const { countsByLog, viewerByLog } = await fetchReactionMap(logIds, viewerUserId);

    const reviews: CommunityReviewDto[] = rows
      .filter((r) => Boolean(r.review?.trim()) || r.rating !== null)
      .map((r) => ({
        id: r.id,
        mediaType: r.mediaType as MediaType,
        externalId: r.externalId,
        titleSnapshot: r.titleSnapshot,
        posterSnapshot: r.posterSnapshot,
        status: r.status as LogStatus,
        rating: r.rating !== null ? Number(r.rating) : null,
        review: r.review,
        isFavorite: r.isFavorite,
        loggedAt: r.loggedAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        author: {
          id: r.authorId,
          username: r.authorUsername,
          name: r.authorName,
          avatarColor: r.authorAvatarColor,
        },
        reactions: countsByLog.get(r.id) ?? emptyReactionCounts(),
        viewerReactions: viewerByLog.get(r.id) ?? [],
      }))
      .sort((a, b) => {
        const aHasReview = Boolean(a.review?.trim()) ? 1 : 0;
        const bHasReview = Boolean(b.review?.trim()) ? 1 : 0;
        if (aHasReview !== bHasReview) return bHasReview - aHasReview;
        const aScore = a.reactions.helpful + a.reactions.insightful;
        const bScore = b.reactions.helpful + b.reactions.insightful;
        if (aScore !== bScore) return bScore - aScore;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

    return {
      mediaType,
      externalId,
      apiRating,
      communityRating5,
      communityRating10,
      communityVotes,
      weightedRating,
      priorWeight: DEFAULT_PRIOR_WEIGHT,
      consensus,
      favoritesCount,
      distribution: [1, 2, 3, 4, 5].map((star) => ({
        star,
        count: distCounts.get(star) ?? 0,
      })),
      reviews,
    };
  } catch {
    return {
      mediaType,
      externalId,
      apiRating,
      communityRating5: null,
      communityRating10: null,
      communityVotes: 0,
      weightedRating: apiRating,
      priorWeight: DEFAULT_PRIOR_WEIGHT,
      consensus: null,
      favoritesCount: 0,
      distribution: emptyDistribution,
      reviews: [],
    };
  }
}

/**
 * Dados completos do Hub de Comunidade (Steam + Letterboxd + Duolingo).
 */
export async function getCommunityHubData(
  viewerUserId: string | null
): Promise<CommunityHubDto> {
  const emptyHub: CommunityHubDto = {
    stats: { membersCount: 0, totalLogs: 0, totalReviews: 0, totalReactions: 0 },
    viewerProfile: null,
    leaderboard: [],
    feed: [],
    topMedia: [],
    publicLists: [],
  };

  if (!canQueryDb()) return emptyHub;

  try {
    const db = getDb();

    const [allUsers, allLogs, allPublicLists, allListItems] = await Promise.all([
      db
        .select({
          id: users.id,
          username: users.username,
          name: users.name,
          avatarColor: users.avatarColor,
        })
        .from(users),
      db
        .select({
          id: mediaLogs.id,
          userId: mediaLogs.userId,
          mediaType: mediaLogs.mediaType,
          externalId: mediaLogs.externalId,
          titleSnapshot: mediaLogs.titleSnapshot,
          posterSnapshot: mediaLogs.posterSnapshot,
          status: mediaLogs.status,
          rating: mediaLogs.rating,
          review: mediaLogs.review,
          isFavorite: mediaLogs.isFavorite,
          loggedAt: mediaLogs.loggedAt,
          updatedAt: mediaLogs.updatedAt,
        })
        .from(mediaLogs)
        .orderBy(desc(mediaLogs.updatedAt))
        .limit(500),
      db
        .select({
          id: lists.id,
          userId: lists.userId,
          title: lists.title,
          description: lists.description,
          createdAt: lists.createdAt,
        })
        .from(lists)
        .where(eq(lists.isPublic, true))
        .orderBy(desc(lists.createdAt))
        .limit(24),
      db
        .select({
          listId: listItems.listId,
          mediaType: listItems.mediaType,
          externalId: listItems.externalId,
          titleSnapshot: listItems.titleSnapshot,
          posterSnapshot: listItems.posterSnapshot,
          position: listItems.position,
        })
        .from(listItems)
        .orderBy(listItems.position),
    ]);

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const logIds = allLogs.map((l) => l.id);
    const { countsByLog, viewerByLog } = await fetchReactionMap(logIds, viewerUserId);

    // Contagem de reações totais e "helpful" recebidas por autor
    let totalReactions = 0;
    const helpfulByUser = new Map<string, number>();
    for (const log of allLogs) {
      const c = countsByLog.get(log.id);
      if (!c) continue;
      totalReactions += c.helpful + c.funny + c.insightful;
      if (c.helpful > 0) {
        helpfulByUser.set(log.userId, (helpfulByUser.get(log.userId) ?? 0) + c.helpful);
      }
    }

    // Listas públicas por usuário
    const publicListsByUser = new Map<string, number>();
    for (const l of allPublicLists) {
      publicListsByUser.set(l.userId, (publicListsByUser.get(l.userId) ?? 0) + 1);
    }

    // Construção de perfis / Liga Duolingo
    const logsByUser = new Map<string, typeof allLogs>();
    for (const log of allLogs) {
      const arr = logsByUser.get(log.userId) ?? [];
      arr.push(log);
      logsByUser.set(log.userId, arr);
    }

    const members: CommunityMemberDto[] = allUsers.map((u) => {
      const uLogs = logsByUser.get(u.id) ?? [];
      let moviesCount = 0;
      let tvCount = 0;
      let gamesCount = 0;
      let booksCount = 0;
      let ratedLogs = 0;
      let ratingSum = 0;
      let reviewsCount = 0;
      let favoritesCount = 0;
      const activityDates: Date[] = [];

      for (const l of uLogs) {
        if (l.mediaType === "movie") moviesCount += 1;
        else if (l.mediaType === "tv") tvCount += 1;
        else if (l.mediaType === "game") gamesCount += 1;
        else if (l.mediaType === "book") booksCount += 1;

        if (l.rating !== null) {
          const v = Number(l.rating);
          if (Number.isFinite(v) && v > 0) {
            ratedLogs += 1;
            ratingSum += v;
          }
        }
        if (l.review?.trim()) reviewsCount += 1;
        if (l.isFavorite) favoritesCount += 1;
        activityDates.push(l.updatedAt);
      }

      const helpfulReceived = helpfulByUser.get(u.id) ?? 0;
      const publicListsCount = publicListsByUser.get(u.id) ?? 0;
      const streakDays = computeStreakDays(activityDates);
      const xp = computeMemberXp({
        totalLogs: uLogs.length,
        ratedLogs,
        reviewsCount,
        favoritesCount,
        helpfulReceived,
        publicListsCount,
      });

      return {
        id: u.id,
        username: u.username,
        name: u.name,
        avatarColor: u.avatarColor,
        xp,
        league: getLeagueForXp(xp),
        streakDays,
        totalLogs: uLogs.length,
        reviewsCount,
        favoritesCount,
        helpfulReceived,
        avgRating5: ratedLogs > 0 ? Number((ratingSum / ratedLogs).toFixed(1)) : null,
        badges: computeMemberBadges({
          moviesCount,
          tvCount,
          gamesCount,
          booksCount,
          reviewsCount,
          publicListsCount,
          streakDays,
          helpfulReceived,
        }),
      };
    });

    const leaderboard = [...members].sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      return b.totalLogs - a.totalLogs;
    });

    const viewerProfile = viewerUserId
      ? leaderboard.find((m) => m.id === viewerUserId) ?? null
      : null;

    // Feed de atividades (Letterboxd + Steam)
    const feed: CommunityReviewDto[] = allLogs
      .filter((l) => l.mediaType !== "person")
      .slice(0, 40)
      .map((l) => {
        const author = userMap.get(l.userId) ?? {
          id: l.userId,
          username: "membro",
          name: "Membro Watch Me",
          avatarColor: "#0066FF",
        };
        return {
          id: l.id,
          mediaType: l.mediaType as MediaType,
          externalId: l.externalId,
          titleSnapshot: l.titleSnapshot,
          posterSnapshot: l.posterSnapshot,
          status: l.status as LogStatus,
          rating: l.rating !== null ? Number(l.rating) : null,
          review: l.review,
          isFavorite: l.isFavorite,
          loggedAt: l.loggedAt.toISOString(),
          updatedAt: l.updatedAt.toISOString(),
          author,
          reactions: countsByLog.get(l.id) ?? emptyReactionCounts(),
          viewerReactions: viewerByLog.get(l.id) ?? [],
        };
      });

    // Top obras da Comunidade
    const mediaGroups = new Map<
      string,
      {
        mediaType: MediaType;
        externalId: string;
        title: string;
        posterUrl: string | null;
        ratings: number[];
        positiveVotes: number;
        favoritesCount: number;
        reviewsCount: number;
      }
    >();

    for (const l of allLogs) {
      if (l.mediaType === "person") continue;
      const key = mediaKey(l.mediaType, l.externalId);
      const group = mediaGroups.get(key) ?? {
        mediaType: l.mediaType as MediaType,
        externalId: l.externalId,
        title: l.titleSnapshot,
        posterUrl: l.posterSnapshot,
        ratings: [],
        positiveVotes: 0,
        favoritesCount: 0,
        reviewsCount: 0,
      };
      if (!group.posterUrl && l.posterSnapshot) group.posterUrl = l.posterSnapshot;
      if (l.isFavorite) group.favoritesCount += 1;
      if (l.review?.trim()) group.reviewsCount += 1;
      if (l.rating !== null) {
        const v = Number(l.rating);
        if (Number.isFinite(v) && v > 0) {
          group.ratings.push(v);
          if (v >= 3.5) group.positiveVotes += 1;
        }
      }
      mediaGroups.set(key, group);
    }

    const topMedia: CommunityTopMediaDto[] = Array.from(mediaGroups.values())
      .filter((g) => g.ratings.length > 0)
      .map((g) => {
        const avg5 = Number(
          (g.ratings.reduce((sum, v) => sum + v, 0) / g.ratings.length).toFixed(2)
        );
        return {
          mediaType: g.mediaType,
          externalId: g.externalId,
          title: g.title,
          posterUrl: g.posterUrl,
          communityRating5: avg5,
          communityRating10: normalizeStarRatingTo10(avg5),
          communityVotes: g.ratings.length,
          favoritesCount: g.favoritesCount,
          reviewsCount: g.reviewsCount,
          consensus: computeSteamConsensus(g.positiveVotes, g.ratings.length),
        };
      })
      .sort((a, b) => {
        // Prioriza nota alta com leve bônus por volume de votos
        const scoreA = a.communityRating10 + Math.min(0.6, a.communityVotes * 0.08);
        const scoreB = b.communityRating10 + Math.min(0.6, b.communityVotes * 0.08);
        return scoreB - scoreA;
      })
      .slice(0, 12);

    // Listas públicas (Letterboxd)
    const itemsByList = new Map<string, typeof allListItems>();
    for (const item of allListItems) {
      const arr = itemsByList.get(item.listId) ?? [];
      arr.push(item);
      itemsByList.set(item.listId, arr);
    }

    const publicLists: CommunityPublicListDto[] = allPublicLists
      .map((l) => {
        const items = itemsByList.get(l.id) ?? [];
        const author = userMap.get(l.userId) ?? {
          id: l.userId,
          username: "membro",
          name: "Membro Watch Me",
          avatarColor: "#0066FF",
        };
        return {
          id: l.id,
          title: l.title,
          description: l.description,
          createdAt: l.createdAt.toISOString(),
          author,
          itemsCount: items.length,
          previewItems: items.slice(0, 4).map((it) => ({
            mediaType: it.mediaType as MediaType,
            externalId: it.externalId,
            titleSnapshot: it.titleSnapshot,
            posterSnapshot: it.posterSnapshot,
          })),
        };
      })
      .filter((l) => l.itemsCount > 0)
      .slice(0, 12);

    const totalReviews = allLogs.filter((l) => Boolean(l.review?.trim())).length;

    return {
      stats: {
        membersCount: allUsers.length,
        totalLogs: allLogs.length,
        totalReviews,
        totalReactions,
      },
      viewerProfile,
      leaderboard: leaderboard.slice(0, 20),
      feed,
      topMedia,
      publicLists,
    };
  } catch {
    return emptyHub;
  }
}
