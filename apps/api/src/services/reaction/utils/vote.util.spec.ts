import { ReactionType } from "@prisma/client";
import { voteDelta, withVoteDelta } from "./vote.util";

const { LIKE, DISLIKE } = ReactionType;

describe("voteDelta", () => {
  it("counts a new vote on its own side only", () => {
    expect(voteDelta(null, LIKE)).toEqual({ likes: 1, dislikes: 0 });
    expect(voteDelta(null, DISLIKE)).toEqual({ likes: 0, dislikes: 1 });
  });

  it("counts a withdrawal off the side it was held on", () => {
    expect(voteDelta(LIKE, null)).toEqual({ likes: -1, dislikes: 0 });
    expect(voteDelta(DISLIKE, null)).toEqual({ likes: 0, dislikes: -1 });
  });

  it("moves both counters when the vote switches sides", () => {
    expect(voteDelta(LIKE, DISLIKE)).toEqual({ likes: -1, dislikes: 1 });
    expect(voteDelta(DISLIKE, LIKE)).toEqual({ likes: 1, dislikes: -1 });
  });

  it("is zero when nothing moved", () => {
    expect(voteDelta(null, null)).toEqual({ likes: 0, dislikes: 0 });
    expect(voteDelta(LIKE, LIKE)).toEqual({ likes: 0, dislikes: 0 });
  });
});

describe("withVoteDelta", () => {
  const stored = { likes: 4, dislikes: 2, commentCount: 7 };

  it("adds this call's change to the stored counts", () => {
    expect(withVoteDelta(stored, null, LIKE)).toEqual({ likes: 5, dislikes: 2, commentCount: 7 });
    expect(withVoteDelta(stored, LIKE, DISLIKE)).toEqual({
      likes: 3,
      dislikes: 3,
      commentCount: 7,
    });
  });

  it("never answers a negative count when the stored one had not caught up yet", () => {
    expect(withVoteDelta({ likes: 0, dislikes: 0, commentCount: 0 }, LIKE, null)).toEqual({
      likes: 0,
      dislikes: 0,
      commentCount: 0,
    });
  });
});
