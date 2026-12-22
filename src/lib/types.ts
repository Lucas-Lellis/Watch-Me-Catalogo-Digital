export type MediaType = "movie" | "tv" | "game" | "book" | "person";

export type LogStatus = "completed" | "in_progress" | "backlog" | "dropped";

export type CatalogCategory = "movie" | "tv" | "game" | "book" | "actor" | "director";

export type RankingKind = "top_rated" | "popular";

export interface WatchProvider {
  id: string;
  name: string;
  logoUrl: string | null;
  type: "stream" | "rent" | "buy" | "store";
  url?: string;
}

export interface UnifiedMediaItem {
  mediaType: MediaType;
  externalId: string;
  title: string;
  subtitle?: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  rating: number | null; // 0-10 normalized
  releaseDate: string | null;
  year: string | null;
  genres: string[];
  overview: string | null;
  knownForDepartment?: string | null;
  providers?: string[];
  source: "tmdb" | "rawg" | "openlibrary" | "curated";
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
  name: string;
  avatarColor: string;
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
    case "game":
      return "Jogo";
    case "book":
      return "Livro";
    case "person":
      return "Pessoa";
  }
}
