import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { ReactionRepository } from "@repositories/reaction.repository";
import { PrismaService } from "../prisma/prisma.service";
import { ReactionRecountScheduler } from "../queues/reaction-recount/reaction-recount-scheduler.service";
import { RedisUnavailableError } from "../redis/redis.error";
import { ReactionService } from "./reaction.service";
import { commentTarget, titleTarget } from "./utils/reaction-target.util";

const { LIKE, DISLIKE } = ReactionType;

const client = () => ({
  reaction: {
    findUnique: jest.fn().mockResolvedValue(null),
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    upsert: jest.fn(),
    groupBy: jest.fn().mockResolvedValue([]),
  },
  title: { findUnique: jest.fn() },
  comment: { findUnique: jest.fn() },
});

describe("ReactionService", () => {
  const titleId = "11111111-1111-4111-8111-111111111111";
  const commentId = "33333333-3333-4333-8333-333333333333";
  const userId = "22222222-2222-4222-8222-222222222222";

  let service: ReactionService;
  let prisma: ReturnType<typeof client>;
  let recounts: { scheduleRecount: jest.Mock };
  let counters: { recomputeReactions: jest.Mock };
  let calls: string[];

  const storedCounters = (likes: number, dislikes: number) => {
    const row = { counters: { likes, dislikes, commentCount: 0 } };
    prisma.title.findUnique.mockResolvedValue(row);
    prisma.comment.findUnique.mockResolvedValue(row);
  };

  beforeEach(async () => {
    calls = [];
    prisma = client();
    prisma.reaction.upsert.mockImplementation(() => {
      calls.push("write");
      return Promise.resolve();
    });
    prisma.reaction.deleteMany.mockImplementation(() => {
      calls.push("write");
      return Promise.resolve({ count: 0 });
    });
    storedCounters(0, 0);
    recounts = {
      scheduleRecount: jest.fn().mockImplementation(() => {
        calls.push("schedule");
        return Promise.resolve();
      }),
    };
    counters = {
      recomputeReactions: jest.fn().mockResolvedValue({ likes: 9, dislikes: 9, commentCount: 9 }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReactionService,
        ReactionRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: EngagementCountersRepository, useValue: counters },
        { provide: ReactionRecountScheduler, useValue: recounts },
      ],
    }).compile();

    service = moduleRef.get(ReactionService);
  });

  afterEach(() => jest.clearAllMocks());

  describe("the row", () => {
    it("holds the vote it was given", async () => {
      await service.setVote(titleTarget(titleId), userId, DISLIKE);

      expect(prisma.reaction.upsert).toHaveBeenCalledWith({
        where: { titleId_userId: { titleId, userId } },
        create: { titleId, userId, type: DISLIKE },
        update: { type: DISLIKE },
      });
    });

    it("is keyed by the comment and the viewer on a comment", async () => {
      await service.setVote(commentTarget(commentId), userId, LIKE);

      expect(prisma.reaction.findUnique).toHaveBeenCalledWith({
        where: { commentId_userId: { commentId, userId } },
        select: { type: true },
      });
      expect(prisma.reaction.upsert).toHaveBeenCalledWith({
        where: { commentId_userId: { commentId, userId } },
        create: { commentId, userId, type: LIKE },
        update: { type: LIKE },
      });
    });

    it("is written again for the same vote rather than withdrawn", async () => {
      await service.setVote(titleTarget(titleId), userId, LIKE);
      await service.setVote(titleTarget(titleId), userId, LIKE);

      expect(prisma.reaction.deleteMany).not.toHaveBeenCalled();
      expect(prisma.reaction.upsert).toHaveBeenCalledTimes(2);
    });

    it("is removed on a withdrawal, scoped to the viewer", async () => {
      await service.clearVote(commentTarget(commentId), userId);

      expect(prisma.reaction.deleteMany).toHaveBeenCalledWith({ where: { commentId, userId } });
      expect(prisma.reaction.upsert).not.toHaveBeenCalled();
    });

    it("is not an error to withdraw a vote nobody held", async () => {
      await expect(service.clearVote(titleTarget(titleId), userId)).resolves.toMatchObject({
        myReaction: null,
      });
    });
  });

  describe("the counters", () => {
    it("are not recounted inside the request", async () => {
      await service.setVote(titleTarget(titleId), userId, LIKE);

      expect(prisma.reaction.groupBy).not.toHaveBeenCalled();
      expect(counters.recomputeReactions).not.toHaveBeenCalled();
    });

    it("are recounted by a job asked for only once the row is written", async () => {
      await service.setVote(commentTarget(commentId), userId, LIKE);

      expect(recounts.scheduleRecount).toHaveBeenCalledWith({ commentId });
      expect(calls).toEqual(["write", "schedule"]);
    });

    it("get no recount when the row could not be written", async () => {
      prisma.reaction.upsert.mockRejectedValue(new Error("postgres said no"));

      await expect(service.setVote(titleTarget(titleId), userId, LIKE)).rejects.toThrow(
        "postgres said no",
      );
      expect(recounts.scheduleRecount).not.toHaveBeenCalled();
    });
  });

  describe("the answer", () => {
    it("is the stored counts moved by the change from the vote the row held before", async () => {
      storedCounters(4, 1);
      prisma.reaction.findUnique.mockResolvedValue({ type: DISLIKE });

      await expect(service.setVote(titleTarget(titleId), userId, LIKE)).resolves.toEqual({
        likes: 5,
        dislikes: 0,
        commentCount: 0,
        myReaction: LIKE,
      });
      expect(prisma.reaction.findUnique).toHaveBeenCalledWith({
        where: { titleId_userId: { titleId, userId } },
        select: { type: true },
      });
    });

    it("does not move the counts when the vote did not change", async () => {
      storedCounters(4, 1);
      prisma.reaction.findUnique.mockResolvedValue({ type: LIKE });

      await expect(service.setVote(titleTarget(titleId), userId, LIKE)).resolves.toMatchObject({
        likes: 4,
        dislikes: 1,
      });
    });
  });

  describe("with Redis unreachable", () => {
    beforeEach(() => {
      recounts.scheduleRecount.mockRejectedValue(
        new RedisUnavailableError("schedule a recount", new Error("down")),
      );
    });

    it("keeps the vote and recounts on the spot instead", async () => {
      await service.setVote(titleTarget(titleId), userId, LIKE);

      expect(prisma.reaction.upsert).toHaveBeenCalled();
      expect(counters.recomputeReactions).toHaveBeenCalledWith({ titleId });
    });

    it("answers the exact counts that recount wrote", async () => {
      await expect(service.setVote(titleTarget(titleId), userId, LIKE)).resolves.toEqual({
        likes: 9,
        dislikes: 9,
        commentCount: 9,
        myReaction: LIKE,
      });
    });
  });

  it("surfaces any other failure to schedule rather than recounting over it", async () => {
    recounts.scheduleRecount.mockRejectedValue(new Error("a bug"));

    await expect(service.setVote(titleTarget(titleId), userId, LIKE)).rejects.toThrow("a bug");
    expect(counters.recomputeReactions).not.toHaveBeenCalled();
  });

  describe("a subject that is gone", () => {
    it("refuses to vote on a title, writing nothing", async () => {
      prisma.title.findUnique.mockResolvedValue(null);

      await expect(service.setVote(titleTarget(titleId), userId, LIKE)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.reaction.upsert).not.toHaveBeenCalled();
      expect(recounts.scheduleRecount).not.toHaveBeenCalled();
    });

    it("refuses to withdraw from a comment, writing nothing", async () => {
      prisma.comment.findUnique.mockResolvedValue(null);

      await expect(service.clearVote(commentTarget(commentId), userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.reaction.deleteMany).not.toHaveBeenCalled();
    });
  });
});
