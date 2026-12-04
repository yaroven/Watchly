import { Logged } from "@decorators/logged.decorator";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { ReactionTarget } from "@services/reaction/reaction.types";
import { arcOf, subjectIdOf } from "@services/reaction/utils/reaction-target.util";
import { throughRedis } from "@services/redis/redis.error";
import { Queue } from "bullmq";
import {
  REACTION_FLUSH_QUEUE_NAME,
  REACTION_RECOUNT_JOB_NAME,
  ReactionFlushQueueJob,
  RECOUNT_DEDUPLICATION,
  recountDeduplicationId,
} from "./reaction-flush-queue.options";

@Injectable()
export class ReactionFlushScheduler {
  constructor(
    @InjectQueue(REACTION_FLUSH_QUEUE_NAME) private readonly queue: Queue<ReactionFlushQueueJob>,
  ) {}

  @Logged()
  async scheduleRecount(target: ReactionTarget): Promise<void> {
    const arc = arcOf(target);
    const subjectId = subjectIdOf(target);

    await throughRedis("schedule a recount", () =>
      this.queue.add(
        REACTION_RECOUNT_JOB_NAME,
        { arc, subjectId },
        {
          deduplication: {
            ...RECOUNT_DEDUPLICATION,
            id: recountDeduplicationId(arc, subjectId),
          },
        },
      ),
    );
  }
}
