import { Logged } from "@decorators/logged.decorator";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { EMAIL_POLICIES } from "@services/email/email-policy.const";
import { EmailRef } from "@services/email/email.types";
import { RedisUnavailableError, throughRedis } from "@services/redis/redis.error";
import { Queue } from "bullmq";
import {
  EMAIL_QUEUE_NAME,
  emailJobId,
  SEND_EMAIL_JOB_NAME,
  SendEmailJob,
} from "./email-queue.options";

export const PAUSE_RECHECK_MS = 60_000;

const warnWhenRedisIsDown = (error: unknown) =>
  error instanceof RedisUnavailableError ? "warn" : "error";

@Injectable()
export class EmailScheduler {
  constructor(@InjectQueue(EMAIL_QUEUE_NAME) private readonly queue: Queue<SendEmailJob>) {}

  @Logged()
  async schedule(email: EmailRef): Promise<void> {
    try {
      await this.scheduleMany([email]);
    } catch (error) {
      if (!(error instanceof RedisUnavailableError)) throw error;
    }
  }

  @Logged({ completedLevel: "debug", failedLevel: warnWhenRedisIsDown })
  async scheduleMany(emails: EmailRef[]): Promise<void> {
    await throughRedis("schedule emails", () =>
      this.queue.addBulk(
        emails.map(({ id, type }) => ({
          name: SEND_EMAIL_JOB_NAME,
          data: { emailId: id },
          opts: { jobId: emailJobId(id), priority: EMAIL_POLICIES[type].priority },
        })),
      ),
    );
  }

  @Logged()
  async pause(ms: number): Promise<void> {
    await this.queue.rateLimit(Math.min(ms, PAUSE_RECHECK_MS));
  }
}
