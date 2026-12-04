import { RegisterQueueOptions } from "@nestjs/bullmq";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { DEFAULT_JOB_OPTIONS } from "../utils/job-queue.const";

export const REACTION_FLUSH_QUEUE_NAME = "reaction-flush";
export const REACTION_RECOUNT_JOB_NAME = "recount-subject";

export interface RecountSubjectJob {
  arc: ReactionArc;
  subjectId: string;
}

export type ReactionFlushQueueJob = RecountSubjectJob;

export const RECOUNT_DELAY_MS = 2_000;

export const recountDeduplicationId = (arc: ReactionArc, subjectId: string): string =>
  `counts-${arc}-${subjectId}`;

export const RECOUNT_DEDUPLICATION = { keepLastIfActive: true } as const;
export const REACTION_FLUSH_QUEUE_OPTIONS: RegisterQueueOptions = {
  name: REACTION_FLUSH_QUEUE_NAME,
  defaultJobOptions: { ...DEFAULT_JOB_OPTIONS, delay: RECOUNT_DELAY_MS },
};
