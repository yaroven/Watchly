import { Logged } from "@decorators/logged.decorator";
import { Injectable, Logger } from "@nestjs/common";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { ReactionCounter } from "@services/engagement/engagement.types";
import {
  counterOf,
  REACTION_COUNTERS,
  zeroCounters,
} from "@services/engagement/utils/engagement-counts.util";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { REACTION_ARCS, targetOf } from "@services/reaction/utils/reaction-target.util";
import { ReactionDriftService } from "./reaction-drift.service";

export const RECONCILE_BATCH_SIZE = 1000;

type Counts = Record<ReactionCounter, number>;

const differ = (a: Counts, b: Counts): boolean =>
  REACTION_COUNTERS.some((counter) => a[counter] !== b[counter]);

@Injectable()
export class ReactionReconciler {
  private readonly logger = new Logger(ReactionReconciler.name);

  constructor(
    private readonly counters: EngagementCountersRepository,
    private readonly reactionDrift: ReactionDriftService,
  ) {}

  @Logged()
  async reconcile(): Promise<void> {
    for (const arc of REACTION_ARCS) {
      await this.reconcileArc(arc);
    }
  }

  @Logged()
  private async reconcileArc(arc: ReactionArc): Promise<number> {
    let drifted = 0;
    let after: string | undefined;

    for (;;) {
      const subjectIds = await this.counters.subjectIdsAfter(arc, after, RECONCILE_BATCH_SIZE);
      if (subjectIds.length === 0) break;

      drifted += await this.reconcileBatch(arc, subjectIds);

      if (subjectIds.length < RECONCILE_BATCH_SIZE) break;
      after = subjectIds[subjectIds.length - 1];
    }

    if (drifted > 0) {
      this.logger.warn(`Repaired ${drifted} ${arc} counter rows that had drifted`);
    }

    await this.publish(arc, drifted);
    return drifted;
  }

  @Logged()
  private async reconcileBatch(arc: ReactionArc, subjectIds: string[]): Promise<number> {
    const [expected, stored] = await Promise.all([
      this.expectedCounts(arc, subjectIds),
      this.storedCounts(arc, subjectIds),
    ]);

    const drifted = subjectIds.filter((subjectId) =>
      differ(expected.get(subjectId) ?? zeroCounters(), stored.get(subjectId) ?? zeroCounters()),
    );

    for (const subjectId of drifted) {
      await this.counters.recomputeReactions(targetOf(arc, subjectId));
    }

    return drifted.length;
  }

  @Logged()
  private async expectedCounts(
    arc: ReactionArc,
    subjectIds: string[],
  ): Promise<Map<string, Counts>> {
    const counts = new Map<string, Counts>();

    for (const { subjectId, type, count } of await this.counters.countReactionsBySubject(
      arc,
      subjectIds,
    )) {
      const current = counts.get(subjectId) ?? zeroCounters();
      current[counterOf(type)] = count;
      counts.set(subjectId, current);
    }

    return counts;
  }

  @Logged()
  private async storedCounts(arc: ReactionArc, subjectIds: string[]): Promise<Map<string, Counts>> {
    const rows = await this.counters.findStoredReactionCounts(arc, subjectIds);

    return new Map(rows.map(({ subjectId, ...counts }) => [subjectId, counts]));
  }

  @Logged()
  private async publish(arc: ReactionArc, drifted: number): Promise<void> {
    try {
      await this.reactionDrift.publish(arc, drifted);
    } catch {
      // @Logged has already logged this failure
    }
  }
}
