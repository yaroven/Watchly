import { Test } from "@nestjs/testing";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { Job } from "bullmq";
import { REACTION_RECOUNT_JOB_NAME, RecountSubjectJob } from "./reaction-recount-queue.options";
import { ReactionRecountProcessor } from "./reaction-recount.processor";

describe("ReactionRecountProcessor", () => {
  const titleId = "11111111-1111-4111-8111-111111111111";
  const commentId = "33333333-3333-4333-8333-333333333333";

  const recountJob = (arc: ReactionArc, subjectId: string) =>
    ({ name: REACTION_RECOUNT_JOB_NAME, data: { arc, subjectId } }) as Job<RecountSubjectJob>;

  let processor: ReactionRecountProcessor;
  let counters: { recomputeReactions: jest.Mock };

  beforeEach(async () => {
    counters = { recomputeReactions: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReactionRecountProcessor,
        { provide: EngagementCountersRepository, useValue: counters },
      ],
    }).compile();

    processor = moduleRef.get(ReactionRecountProcessor);
  });

  afterEach(() => jest.clearAllMocks());

  it("recounts the subject from its rows", async () => {
    await processor.process(recountJob(ReactionArc.COMMENT, commentId));

    expect(counters.recomputeReactions).toHaveBeenCalledWith({ commentId });
  });

  it("rebuilds the title arc from the job", async () => {
    await processor.process(recountJob(ReactionArc.TITLE, titleId));

    expect(counters.recomputeReactions).toHaveBeenCalledWith({ titleId });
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
    } as Job<RecountSubjectJob>;

    await expect(processor.process(legacy)).rejects.toThrow('no handler for "flush-vote"');
    expect(counters.recomputeReactions).not.toHaveBeenCalled();
  });
});
