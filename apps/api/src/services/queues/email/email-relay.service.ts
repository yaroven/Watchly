import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import {
  RELAY_LEASE_MS,
  SENT_RETENTION_MS,
  UNDELIVERED_RETENTION_MS,
} from "@services/email/email-policy.const";
import { UserTokenService } from "@services/user-token/user-token.service";
import { EmailScheduler } from "./email.scheduler";

export const RELAY_BATCH_SIZE = 500;

@Injectable()
export class EmailRelay {
  private running = false;

  constructor(
    private readonly outbox: EmailOutboxRepository,
    private readonly scheduler: EmailScheduler,
    private readonly userTokens: UserTokenService,
  ) {}

  async relay(): Promise<void> {
    if (this.running) return;

    this.running = true;
    try {
      await this.relayDue();
    } finally {
      this.running = false;
    }
  }

  @Logged({ completedLevel: "debug" })
  private async relayDue(): Promise<void> {
    const now = new Date();
    await this.outbox.expireOverdue(now);

    let page: number;
    do {
      const due = await this.outbox.findDue(now, RELAY_BATCH_SIZE);
      page = due.length;
      if (page === 0) return;

      await this.scheduler.scheduleMany(due);
      await this.outbox.lease(
        due.map(({ id }) => id),
        now,
        new Date(Date.now() + RELAY_LEASE_MS),
      );
    } while (page === RELAY_BATCH_SIZE);
  }

  @Logged()
  async cleanUp(): Promise<void> {
    const now = Date.now();
    await this.outbox.deleteFinished(
      new Date(now - SENT_RETENTION_MS),
      new Date(now - UNDELIVERED_RETENTION_MS),
    );
    await this.userTokens.deleteExpired();
  }
}
