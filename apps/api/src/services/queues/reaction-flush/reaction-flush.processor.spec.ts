import { Test } from "@nestjs/testing";
import { Job } from "bullmq";
import { EngagementCountersService } from "../../engagement/engagement-counters.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ReactionArc } from "../../reaction/enums/reaction-arc.enum";
import { REACTION_RECOUNT_JOB_NAME, ReactionFlushQueueJob } from "./reaction-flush-queue.options";
import { ReactionFlushProcessor } from "./reaction-flush.processor";

describe("ReactionFlushProcessor", () => {
  const titleId = "11111111-1111-4111-8111-111111111111";
  const commentId = "33333333-3333-4333-8333-333333333333";

  const recountJob = (arc: ReactionArc, subjectId: string) =>
    ({ name: REACTION_RECOUNT_JOB_NAME, data: { arc, subjectId } }) as Job<ReactionFlushQueueJob>;

  let processor: ReactionFlushProcessor;
  let prisma: object;
  let counters: { recomputeReactions: jest.Mock };

  beforeEach(async () => {
    prisma = {};
    counters = { recomputeReactions: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReactionFlushProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: EngagementCountersService, useValue: counters },
      ],
    }).compile();

    processor = moduleRef.get(ReactionFlushProcessor);
  });

  afterEach(() => jest.clearAllMocks());

  it("recounts the subject from its rows", async () => {
    await processor.process(recountJob(ReactionArc.COMMENT, commentId));

    expect(counters.recomputeReactions).toHaveBeenCalledWith({ commentId }, prisma);
  });

  it("rebuilds the title arc from the job", async () => {
    await processor.process(recountJob(ReactionArc.TITLE, titleId));

    expect(counters.recomputeReactions).toHaveBeenCalledWith({ titleId }, prisma);
  });

  it("rethrows so the job retries", async () => {
    counters.recomputeReactions.mockRejectedValue(new Error("postgres said no"));

    await expect(processor.process(recountJob(ReactionArc.TITLE, titleId))).rejects.toThrow(
      "postgres said no",
    );
  });

  it("refuses a job it has no handler for rather than reading it as a recount", async () => {
    const legacy = {
      name: "flush-vote",
      data: { arc: ReactionArc.TITLE, subjectId: titleId },
    } as Job<ReactionFlushQueueJob>;

    await expect(processor.process(legacy)).rejects.toThrow('no handler for "flush-vote"');
    expect(counters.recomputeReactions).not.toHaveBeenCalled();
  });
});
