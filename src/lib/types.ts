export type MediaType = "movie" | "tv" | "anime" | "game" | "book" | "person";

export type LogStatus = "completed" | "in_progress" | "backlog" | "dropped";

export type CatalogCategory =
  | "movie"
  | "tv"
  | "anime"
  | "game"
  | "book"
  | "actor"
  | "director";

export type RankingKind = "top_rated" | "popular";

export interface WatchProvider {
  id: string;
  name: string;
  logoUrl: string | null;
  type: "stream" | "rent" | "buy" | "store";
  url?: string;
}

export type ReviewReactionKind = "helpful" | "funny" | "insightful";

export type SteamConsensusTone = "overwhelming" | "positive" | "mixed" | "negative";

export interface SteamConsensus {
  label: string;
  positivePct: number;
  tone: SteamConsensusTone;
}

export interface UnifiedMediaItem {
  mediaType: MediaType;
  externalId: string;
  title: string;
  subtitle?: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  rating: number | null; // 0-10 normalized (weighted when community votes exist)
  apiRating?: number | null; // 0-10 original API rating
  communityRating?: number | null; // 0-10 normalized community average
  communityVotes?: number;
  consensus?: SteamConsensus | null;
  releaseDate: string | null;
  year: string | null;
  genres: string[];
  overview: string | null;
  knownForDepartment?: string | null;
  providers?: string[];
  source: "tmdb" | "rawg" | "openlibrary" | "jikan" | "anilist" | "curated";
}

export interface MediaDetail extends UnifiedMediaItem {
  runtimeMinutes?: number | null;
  seasonsCount?: number | null;
  tagline?: string | null;
  castOrStudios: Array<{
    id: string;
    name: string;
    role: string;
    imageUrl: string | null;
    isPersonLink?: boolean;
  }>;
  watchProviders: WatchProvider[];
  platforms?: string[];
  metacritic?: number | null;
}

export interface PersonDetail {
  externalId: string;
  name: string;
  profileUrl: string | null;
  knownForDepartment: string;
  biography: string | null;
  birthday: string | null;
  placeOfBirth: string | null;
  credits: UnifiedMediaItem[];
  source: "tmdb" | "curated";
}

export interface MediaLogDto {
  id: string;
  mediaType: MediaType;
  externalId: string;
  titleSnapshot: string;
  posterSnapshot: string | null;
  status: LogStatus;
  rating: number | null;
  review: string | null;
  isFavorite: boolean;
  progressCurrent?: number;
  progressTotal?: number | null;
  loggedAt: string;
  updatedAt: string;
}

export interface ListItemDto {
  id: string;
  mediaType: MediaType;
  externalId: string;
  titleSnapshot: string;
  posterSnapshot: string | null;
  position: number;
  addedAt: string;
}

export interface ListDto {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  items: ListItemDto[];
}

export interface SessionUser {
  id: string;
  username: string;
  email: string | null;
  name: string;
  avatarColor: string;
  hasPassword?: boolean;
}

export interface CommunityAuthorDto {
  id: string;
  username: string;
  name: string;
  avatarColor: string;
}

export interface ReviewReactionCounts {
  helpful: number;
  funny: number;
  insightful: number;
}

export interface CommunityReviewDto {
  id: string;
  mediaType: MediaType;
  externalId: string;
  titleSnapshot: string;
  posterSnapshot: string | null;
  status: LogStatus;
  rating: number | null; // 0.5-5.0
  review: string | null;
  isFavorite: boolean;
  progressCurrent?: number;
  progressTotal?: number | null;
  loggedAt: string;
  updatedAt: string;
  author: CommunityAuthorDto;
  reactions: ReviewReactionCounts;
  viewerReactions: ReviewReactionKind[];
}

export interface MediaCommunityBreakdownDto {
  mediaType: MediaType;
  externalId: string;
  apiRating: number | null;
  communityRating5: number | null;
  communityRating10: number | null;
  communityVotes: number;
  weightedRating: number | null;
  priorWeight: number;
  consensus: SteamConsensus | null;
  favoritesCount: number;
  distribution: Array<{ star: number; count: number }>;
  reviews: CommunityReviewDto[];
}

export interface LeagueInfo {
  id: "bronze" | "prata" | "ouro" | "safira" | "rubi" | "obsidiana";
  name: string;
  minXp: number;
  nextMinXp: number | null;
  color: string;
}

export interface MemberBadge {
  id: string;
  label: string;
  description: string;
  unlocked: boolean;
}

export interface CommunityMemberDto {
  id: string;
  username: string;
  name: string;
  avatarColor: string;
  xp: number;
  league: LeagueInfo;
  streakDays: number;
  totalLogs: number;
  reviewsCount: number;
  favoritesCount: number;
  helpfulReceived: number;
  avgRating5: number | null;
  badges: MemberBadge[];
}

export interface CommunityTopMediaDto {
  mediaType: MediaType;
  externalId: string;
  title: string;
  posterUrl: string | null;
  communityRating5: number;
  communityRating10: number;
  communityVotes: number;
  favoritesCount: number;
  reviewsCount: number;
  consensus: SteamConsensus | null;
}

export interface CommunityPublicListDto {
  id: string;
  title: string;
  description: string | null;
  createdAt: string;
  author: CommunityAuthorDto;
  itemsCount: number;
  previewItems: Array<{
    mediaType: MediaType;
    externalId: string;
    titleSnapshot: string;
    posterSnapshot: string | null;
  }>;
}

export interface CommunityHubDto {
  stats: {
    membersCount: number;
    totalLogs: number;
    totalReviews: number;
    totalReactions: number;
  };
  viewerProfile: CommunityMemberDto | null;
  leaderboard: CommunityMemberDto[];
  feed: CommunityReviewDto[];
  topMedia: CommunityTopMediaDto[];
  publicLists: CommunityPublicListDto[];
}

export function getStatusLabel(mediaType: MediaType, status: LogStatus): string {
  if (mediaType === "game") {
    switch (status) {
      case "completed":
        return "Zerado";
      case "in_progress":
        return "Jogando";
      case "backlog":
        return "Quero Jogar";
      case "dropped":
        return "Abandonado";
    }
  }
  if (mediaType === "book") {
    switch (status) {
      case "completed":
        return "Lido";
      case "in_progress":
        return "Lendo";
      case "backlog":
        return "Quero Ler";
      case "dropped":
        return "Abandonado";
    }
  }
  switch (status) {
    case "completed":
      return "Assistido";
    case "in_progress":
      return "Assistindo";
    case "backlog":
      return "Quero Ver";
    case "dropped":
      return "Abandonado";
  }
}

export function getMediaTypeLabel(mediaType: MediaType): string {
  switch (mediaType) {
    case "movie":
      return "Filme";
    case "tv":
      return "Série";
    case "anime":
      return "Anime";
    case "game":
      return "Jogo";
    case "book":
      return "Livro";
    case "person":
      return "Pessoa";
  }
}
