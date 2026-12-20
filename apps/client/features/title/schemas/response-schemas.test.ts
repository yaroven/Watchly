import { commentSchema } from "@/features/comment/schemas/comment";
import { featureFlagSnapshotSchema } from "@/features/feature-flags/schemas/feature-flags";
import { describe, expect, it } from "vitest";
import { cardTitleSchema, castCreditSchema, titleSchema } from "./title";

const DATE = "2026-01-02T03:04:05.000Z";
const content = { locale: "uk", fallback: false };
const viewer = { score: 8, reaction: "LIKE", inWatchlist: true };
const counts = { averageScore: null, ratingCount: 0, likes: 1, dislikes: 0, watchlistCount: 1, commentCount: 2 };

const title = {
  id: "t-1",
  createdAt: DATE,
  updatedAt: DATE,
  name: "Скляне царство",
  description: "",
  type: "MOVIE",
  posterUrl: null,
  ageRating: "AGE_12",
  country: "UA",
  releaseDate: DATE,
  language: "uk",
  trailerUrl: "",
  runtime: 90,
  network: "",
  director: "",
  closedCaption: false,
  genres: [{ id: "g-1", createdAt: DATE, updatedAt: DATE, name: "Драма", content }],
  transcodingStatus: "COMPLETED",
  externalRatings: [{ source: "IMDB", rating: 7.5, votesCount: null }],
  engagement: { ...counts, viewer },
  content,
};

describe("response schemas", () => {
  it("should accept a title without a poster or a viewer", () => {
    const parsed = titleSchema.parse({ ...title, engagement: { ...counts, viewer: null } });

    expect(parsed.posterUrl).toBeNull();
    expect(parsed.engagement.viewer).toBeNull();
    expect(parsed.createdAt).toEqual(new Date(DATE));
  });

  it("should require the viewer's vote on a title but not on a watchlist card", () => {
    const withoutVote = { ...title, engagement: { ...counts, viewer: { score: null, inWatchlist: true } } };

    expect(titleSchema.safeParse(withoutVote).success).toBe(false);
    expect(cardTitleSchema.safeParse(withoutVote).success).toBe(true);
  });

  it.each([{}, { uk: "Мандрівник" }])("should accept character translations %o", (characterTranslations) => {
    const credit = {
      id: "c-1",
      character: null,
      characterTranslations,
      order: 0,
      artist: { id: "a-1", name: "A", photoUrl: null },
      content,
    };

    expect(castCreditSchema.parse(credit).characterTranslations).toEqual(characterTranslations);
  });

  it("should parse dates inside nested replies", () => {
    const comment = {
      id: "c-1",
      author: { id: "u-1", name: "A", avatarUrl: null, score: null },
      text: "Hi",
      hasSpoiler: false,
      createdAt: DATE,
      likes: 0,
      dislikes: 0,
      myReaction: null,
      replies: [],
      replyCount: 1,
    };

    expect(commentSchema.parse({ ...comment, replies: [comment] }).replies[0].createdAt).toEqual(new Date(DATE));
  });

  it("should accept a flag snapshot the api left a key out of", () => {
    expect(featureFlagSnapshotSchema.parse({})).toEqual({});
  });
});
