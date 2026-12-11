import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { REACTION_ARCS } from "@services/reaction/utils/reaction-target.util";
import { RedisService } from "@services/redis/redis.service";

export type ReactionDrift = Partial<Record<ReactionArc, number>>;

const driftKey = (arc: ReactionArc): string => `reactions:drift:${arc}`;

@Injectable()
export class ReactionDriftService {
  constructor(private readonly redis: RedisService) {}

  @Logged({ failedLevel: "warn" })
  async publish(arc: ReactionArc, drifted: number): Promise<void> {
    await this.redis.set(driftKey(arc), drifted);
  }

  @Logged({ completedLevel: "debug" })
  async read(): Promise<ReactionDrift> {
    const values = await this.redis.mget(REACTION_ARCS.map(driftKey));

    return Object.fromEntries(
      REACTION_ARCS.flatMap((arc, index) => {
        const raw = values[index];
        const subjects = Number(raw);
        return raw !== null && Number.isFinite(subjects) ? [[arc, subjects]] : [];
      }),
    );
  }
}
