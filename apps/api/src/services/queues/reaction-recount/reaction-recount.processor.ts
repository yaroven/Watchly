import { JobContext } from "@decorators/job-context.decorator";
import { Logged } from "@decorators/logged.decorator";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { targetOf } from "@services/reaction/utils/reaction-target.util";
import { Job } from "bullmq";
import {
  REACTION_RECOUNT_JOB_NAME,
  REACTION_RECOUNT_QUEUE_NAME,
  RecountSubjectJob,
} from "./reaction-recount-queue.options";

@Processor(REACTION_RECOUNT_QUEUE_NAME, {
  concurrency: Number(process.env.REACTION_RECOUNT_CONCURRENCY) || 8,
})
export class ReactionRecountProcessor extends WorkerHost {
  constructor(private readonly counters: EngagementCountersRepository) {
    super();
  }

  @JobContext()
  @Logged()
  async process(job: Job<RecountSubjectJob>): Promise<void> {
    if (job.name !== REACTION_RECOUNT_JOB_NAME) {
      throw new Error(`${REACTION_RECOUNT_QUEUE_NAME} has no handler for "${job.name}"`);
    }

    const { arc, subjectId } = job.data;
    await this.counters.recomputeReactions(targetOf(arc, subjectId));
  }
}
