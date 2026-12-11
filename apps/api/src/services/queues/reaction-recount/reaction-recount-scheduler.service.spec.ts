import { getQueueToken } from "@nestjs/bullmq";
import { Test } from "@nestjs/testing";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { commentTarget, titleTarget } from "@services/reaction/utils/reaction-target.util";
import { RedisUnavailableError } from "@services/redis/redis.error";
import {
  REACTION_RECOUNT_JOB_NAME,
  REACTION_RECOUNT_QUEUE_NAME,
} from "./reaction-recount-queue.options";
import { ReactionRecountScheduler } from "./reaction-recount-scheduler.service";

describe("ReactionRecountScheduler", () => {
  const titleId = "11111111-1111-4111-8111-111111111111";
  const commentId = "33333333-3333-4333-8333-333333333333";

  let scheduler: ReactionRecountScheduler;
  let queue: { add: jest.Mock };

  const optionsOf = () => (queue.add.mock.calls[0] as [string, unknown, Record<string, any>])[2];

  beforeEach(async () => {
    queue = { add: jest.fn().mockResolvedValue({ id: "1" }) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReactionRecountScheduler,
        { provide: getQueueToken(REACTION_RECOUNT_QUEUE_NAME), useValue: queue },
      ],
    }).compile();

    scheduler = moduleRef.get(ReactionRecountScheduler);
  });

  afterEach(() => jest.clearAllMocks());

  describe("a recount", () => {
    it("points at the subject alone", async () => {
      await scheduler.scheduleRecount(titleTarget(titleId));

      expect(queue.add).toHaveBeenCalledWith(
        REACTION_RECOUNT_JOB_NAME,
        { arc: ReactionArc.TITLE, subjectId: titleId },
        expect.anything(),
      );
    });

    it("deduplicates on the subject, so every voter in a window shares one", async () => {
      await scheduler.scheduleRecount(commentTarget(commentId));

      expect(optionsOf().deduplication.id).toBe(`counts-comment-${commentId}`);
    });

    it("keeps a recount asked for while one is running", async () => {
      await scheduler.scheduleRecount(titleTarget(titleId));

      expect(optionsOf().deduplication.keepLastIfActive).toBe(true);
      expect(optionsOf()).not.toHaveProperty("jobId");
    });
  });

  it("names a failure as ours so the caller can fall back", async () => {
    queue.add.mockRejectedValue(new Error("Stream isn't writeable"));

    await expect(scheduler.scheduleRecount(titleTarget(titleId))).rejects.toThrow(
      RedisUnavailableError,
    );
  });
});
