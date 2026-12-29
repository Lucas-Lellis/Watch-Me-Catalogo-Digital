import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  slugifyUsernameBase,
  verifyPassword,
  verifySessionToken,
} from "@/lib/server/auth";
import { getMediaTypeLabel, getStatusLabel } from "@/lib/types";
import { CURATED_GAMES, CURATED_MOVIES, CURATED_PEOPLE } from "@/lib/server/demo-catalog";

describe("Auth & Session Security", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("MinhaSenhaForte2026!");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("MinhaSenhaForte2026!", hash)).toBe(true);
    expect(verifyPassword("SenhaErrada123", hash)).toBe(false);
  });

  it("signs and verifies HMAC-SHA256 session tokens", () => {
    const token = createSessionToken("user-123");
    expect(verifySessionToken(token)).toBe("user-123");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("normalizes and validates email addresses and username slugs", () => {
    expect(normalizeEmail("  Lucas.Silva@Email.COM  ")).toBe("lucas.silva@email.com");
    expect(isValidEmail("lucas@watchme.app")).toBe(true);
    expect(isValidEmail("sem-arroba.com")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(slugifyUsernameBase("Lucas Henrique")).toBe("lucas.henrique");
    expect(slugifyUsernameBase("   ")).toBe("membro");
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
