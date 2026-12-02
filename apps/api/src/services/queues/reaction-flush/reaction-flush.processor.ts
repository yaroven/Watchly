import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { JobContext } from "../../../decorators/job-context.decorator";
import { Logged } from "../../../decorators/logged.decorator";
import { EngagementCountersService } from "../../engagement/engagement-counters.service";
import { PrismaService } from "../../prisma/prisma.service";
import { targetOf } from "../../reaction/utils/reaction-target.const";
import {
  REACTION_FLUSH_QUEUE_NAME,
  REACTION_RECOUNT_JOB_NAME,
  ReactionFlushQueueJob,
} from "./reaction-flush-queue.options";

@Processor(REACTION_FLUSH_QUEUE_NAME, {
  concurrency: Number(process.env.REACTION_FLUSH_CONCURRENCY) || 8,
})
export class ReactionFlushProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly counters: EngagementCountersService,
  ) {
    super();
  }

  @JobContext()
  @Logged()
  async process(job: Job<ReactionFlushQueueJob>): Promise<void> {
    if (job.name !== REACTION_RECOUNT_JOB_NAME) {
      throw new Error(`${REACTION_FLUSH_QUEUE_NAME} has no handler for "${job.name}"`);
    }

    const { arc, subjectId } = job.data;
    await this.counters.recomputeReactions(targetOf(arc, subjectId), this.prisma);
  }
}
