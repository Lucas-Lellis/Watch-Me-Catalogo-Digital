import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from "@/lib/server/auth";
import { getMediaTypeLabel, getStatusLabel } from "@/lib/types";
import { CURATED_GAMES, CURATED_MOVIES, CURATED_PEOPLE } from "@/lib/server/demo-catalog";

describe("Auth & Session Security", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("2304");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("2304", hash)).toBe(true);
    expect(verifyPassword("9999", hash)).toBe(false);
  });

  it("signs and verifies HMAC-SHA256 session tokens", () => {
    const token = createSessionToken("user-123");
    expect(verifySessionToken(token)).toBe("user-123");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });
});

describe("Media Domain Helpers & Curated Fallback", () => {
  it("adapts status labels for games vs movies/tv", () => {
    expect(getStatusLabel("movie", "completed")).toBe("Assistido");
    expect(getStatusLabel("game", "completed")).toBe("Zerado");
    expect(getStatusLabel("game", "backlog")).toBe("Quero Jogar");
    expect(getMediaTypeLabel("tv")).toBe("Série");
  });

  it("provides valid curated catalog fallback items", () => {
    expect(CURATED_MOVIES.length).toBeGreaterThanOrEqual(4);
    expect(CURATED_GAMES.length).toBeGreaterThanOrEqual(4);
    expect(CURATED_PEOPLE.length).toBeGreaterThanOrEqual(4);
  });
});
