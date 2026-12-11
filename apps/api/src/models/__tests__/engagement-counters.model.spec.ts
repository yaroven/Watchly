import { ReactionType } from "@prisma/client";
import { EngagementCounters } from "../engagement-counters.model";

const { LIKE, DISLIKE } = ReactionType;

describe("EngagementCounters", () => {
  describe("built from a row", () => {
    it("should keep only the three counters, whatever else the row carries", () => {
      const row = {
        id: "c-1",
        titleId: "t-1",
        commentId: null,
        likes: 4,
        dislikes: 2,
        commentCount: 7,
      };

      expect({ ...new EngagementCounters(row) }).toEqual({
        likes: 4,
        dislikes: 2,
        commentCount: 7,
      });
    });

    it("should count nothing for a subject that has no counter row yet", () => {
      expect({ ...new EngagementCounters(null) }).toEqual({
        likes: 0,
        dislikes: 0,
        commentCount: 0,
      });
      expect({ ...new EngagementCounters(undefined) }).toEqual({
        likes: 0,
        dislikes: 0,
        commentCount: 0,
      });
    });
  });

  describe("withVote", () => {
    const stored = new EngagementCounters({ likes: 4, dislikes: 2, commentCount: 7 });
    const moved = (previous: ReactionType | null, next: ReactionType | null) => {
      const { likes, dislikes, commentCount } = stored.withVote(previous, next);
      return { likes, dislikes, commentCount };
    };

    it("should count a new vote on its own side only", () => {
      expect(moved(null, LIKE)).toEqual({ likes: 5, dislikes: 2, commentCount: 7 });
      expect(moved(null, DISLIKE)).toEqual({ likes: 4, dislikes: 3, commentCount: 7 });
    });

    it("should take a withdrawal off the side it was held on", () => {
      expect(moved(LIKE, null)).toEqual({ likes: 3, dislikes: 2, commentCount: 7 });
      expect(moved(DISLIKE, null)).toEqual({ likes: 4, dislikes: 1, commentCount: 7 });
    });

    it("should move both counters when the vote switches sides", () => {
      expect(moved(LIKE, DISLIKE)).toEqual({ likes: 3, dislikes: 3, commentCount: 7 });
      expect(moved(DISLIKE, LIKE)).toEqual({ likes: 5, dislikes: 1, commentCount: 7 });
    });

    it("should change nothing when the vote did not move", () => {
      expect(moved(null, null)).toEqual({ likes: 4, dislikes: 2, commentCount: 7 });
      expect(moved(LIKE, LIKE)).toEqual({ likes: 4, dislikes: 2, commentCount: 7 });
    });

    it("should never answer a negative count when the stored one had not caught up yet", () => {
      const empty = new EngagementCounters(null).withVote(LIKE, null);

      expect({ likes: empty.likes, dislikes: empty.dislikes }).toEqual({ likes: 0, dislikes: 0 });
    });

    it("should answer new counters and leave the stored ones as they were", () => {
      const next = stored.withVote(null, LIKE);

      expect(next).toBeInstanceOf(EngagementCounters);
      expect(next).not.toBe(stored);
      expect(stored.likes).toBe(4);
    });
  });
});
