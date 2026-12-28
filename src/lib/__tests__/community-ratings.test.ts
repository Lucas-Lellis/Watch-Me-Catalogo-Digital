import { describe, expect, it } from "vitest";
import {
  computeMemberBadges,
  computeMemberXp,
  computeSteamConsensus,
  computeStreakDays,
  computeWeightedRating,
  getLeagueForXp,
  normalizeStarRatingTo10,
} from "@/lib/community-ratings";

describe("Weighted Rating Engine (Bayesian Community + API)", () => {
  it("normalizes 0.5-5.0 star ratings to 0-10", () => {
    expect(normalizeStarRatingTo10(4.5)).toBe(9);
    expect(normalizeStarRatingTo10(3.25)).toBe(6.5);
    expect(normalizeStarRatingTo10(5)).toBe(10);
  });

  it("returns 100% API rating when community has 0 votes", () => {
    const res = computeWeightedRating({
      apiRating: 8.4,
      communityAvg5: null,
      communityVotes: 0,
    });
    expect(res.weightedRating).toBe(8.4);
    expect(res.communityRating10).toBeNull();
  });

  it("splits 50/50 when community votes equal priorWeight (k = 5)", () => {
    const res = computeWeightedRating({
      apiRating: 8.0,
      communityAvg5: 5.0, // 10.0 on 0-10 scale
      communityVotes: 5,
      priorWeight: 5,
    });
    expect(res.communityRating10).toBe(10);
    expect(res.weightedRating).toBe(9.0);
  });

  it("gives more weight to community as vote count grows", () => {
    const res = computeWeightedRating({
      apiRating: 6.0,
      communityAvg5: 4.5, // 9.0
      communityVotes: 15,
      priorWeight: 5,
    });
    // (15 * 9.0 + 5 * 6.0) / 20 = 165 / 20 = 8.25 -> 8.3
    expect(res.weightedRating).toBe(8.3);
  });

  it("falls back to community rating when API rating is null", () => {
    const res = computeWeightedRating({
      apiRating: null,
      communityAvg5: 4.0,
      communityVotes: 2,
    });
    expect(res.weightedRating).toBe(8.0);
    expect(res.communityRating10).toBe(8.0);
  });
});

describe("Steam Consensus Verdicts", () => {
  it("returns null for 0 votes", () => {
    expect(computeSteamConsensus(0, 0)).toBeNull();
  });

  it("classifies overwhelming, positive, mixed and negative consensus", () => {
    expect(computeSteamConsensus(5, 5)?.label).toBe("Extremamente Positivas");
    expect(computeSteamConsensus(8, 10)?.label).toBe("Muito Positivas");
    expect(computeSteamConsensus(7, 10)?.label).toBe("Positivas");
    expect(computeSteamConsensus(5, 10)?.label).toBe("Neutras");
    expect(computeSteamConsensus(2, 10)?.label).toBe("Negativas");
  });
});

describe("Duolingo Leagues, XP, Streak & Steam Badges", () => {
  it("calculates XP and maps to correct league tiers", () => {
    const xp = computeMemberXp({
      totalLogs: 10, // 150
      ratedLogs: 8, // 80
      reviewsCount: 4, // 100
      favoritesCount: 3, // 15
      helpfulReceived: 5, // 50
      publicListsCount: 1, // 20
    });
    expect(xp).toBe(415);
    expect(getLeagueForXp(xp).id).toBe("ouro");
    expect(getLeagueForXp(1600).id).toBe("obsidiana");
  });

  it("computes consecutive daily streaks accurately", () => {
    const now = new Date("2026-12-28T15:00:00Z");
    const streak = computeStreakDays(
      [
        new Date("2026-12-28T10:00:00Z"),
        new Date("2026-12-27T20:00:00Z"),
        new Date("2026-12-26T09:00:00Z"),
        new Date("2026-12-24T09:00:00Z"), // gap on 25th
      ],
      now
    );
    expect(streak).toBe(3);

    const broken = computeStreakDays([new Date("2026-12-25T10:00:00Z")], now);
    expect(broken).toBe(0);
  });

  it("unlocks badges based on member milestones", () => {
    const badges = computeMemberBadges({
      moviesCount: 5,
      tvCount: 1,
      gamesCount: 3,
      booksCount: 0,
      reviewsCount: 3,
      publicListsCount: 2,
      streakDays: 4,
      helpfulReceived: 3,
    });
    const unlockedIds = badges.filter((b) => b.unlocked).map((b) => b.id);
    expect(unlockedIds).toEqual(
      expect.arrayContaining(["cinefilo", "gamer", "critico", "curador", "em_chamas", "voz_util"])
    );
    expect(unlockedIds).not.toContain("maratonista");
    expect(unlockedIds).not.toContain("leitor");
  });
});
