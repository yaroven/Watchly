import { EmailConfig, EmailConfigName } from "@config/email.config";
import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { RedisService } from "@services/redis/redis.service";
import { backoffMs } from "./email-policy.const";

const FAILURES_KEY = "email:circuit:failures";
const LEVEL_KEY = "email:circuit:level";
const OPEN_KEY = "email:circuit:open";
const sentKey = (now: Date): string => `email:sent:${now.toISOString().slice(0, 10)}`;

const FAILURE_THRESHOLD = 5;
const HOUR_S = 60 * 60;
const DAY_S = 24 * HOUR_S;

export interface EmailGateStatus {
  circuitOpenMs: number;
  sentToday: number;
  dailyLimit: number;
}

const msUntilNextUtcDay = (now: Date): number =>
  Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();

@Injectable()
export class EmailGate {
  private readonly dailyLimit: number;

  constructor(
    configService: ConfigService,
    private readonly redis: RedisService,
  ) {
    this.dailyLimit = configService.get<EmailConfig>(EmailConfigName)!.dailyLimit;
  }

  @Logged({ completedLevel: "debug" })
  async status(): Promise<EmailGateStatus> {
    const [ttl, sent] = await Promise.all([
      this.redis.pttl(OPEN_KEY),
      this.redis.get(sentKey(new Date())),
    ]);

    return {
      circuitOpenMs: Math.max(ttl, 0),
      sentToday: Number(sent) || 0,
      dailyLimit: this.dailyLimit,
    };
  }

  @Logged({ completedLevel: "debug" })
  async pauseMs(): Promise<number> {
    const { circuitOpenMs, sentToday, dailyLimit } = await this.status();
    const quotaSpent = dailyLimit > 0 && sentToday >= dailyLimit;

    return Math.max(circuitOpenMs, quotaSpent ? msUntilNextUtcDay(new Date()) : 0);
  }

  @Logged({ completedLevel: "debug" })
  async recordSent(): Promise<void> {
    const key = sentKey(new Date());
    await this.redis
      .multi()
      .incr(key)
      .expire(key, 2 * DAY_S)
      .del(FAILURES_KEY, LEVEL_KEY)
      .exec();
  }

  @Logged()
  async recordProviderFailure(): Promise<number> {
    const failures = await this.redis.incr(FAILURES_KEY);
    await this.redis.expire(FAILURES_KEY, HOUR_S);

    const level = Number(await this.redis.get(LEVEL_KEY)) || 0;
    if (level === 0 && failures < FAILURE_THRESHOLD) return 0;

    const pause = backoffMs(level);
    const opened = await this.redis.set(OPEN_KEY, "1", "PX", pause, "NX");
    if (!opened) return Math.max(await this.redis.pttl(OPEN_KEY), 0);

    await this.redis.set(LEVEL_KEY, level + 1, "EX", DAY_S);
    return pause;
  }
}
