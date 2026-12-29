import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { EmailStatus, EmailType } from "@prisma/client";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailGate } from "@services/email/email-gate.service";
import { Gauge } from "prom-client";

let backlogSampler: (() => Promise<void>) | undefined;
let gateSampler: (() => Promise<void>) | undefined;

const REPORTED_STATUSES = [EmailStatus.PENDING, EmailStatus.FAILED, EmailStatus.EXPIRED];

const outboxEmails = new Gauge({
  name: "email_outbox_emails",
  help: "Emails in the outbox that have not been sent, by type and status",
  labelNames: ["type", "status"],
  collect: async () => {
    await backlogSampler?.();
  },
});

const oldestPending = new Gauge({
  name: "email_oldest_pending_age_seconds",
  help: "Age of the oldest email still waiting to be sent, by type",
  labelNames: ["type"],
});

const quota = new Gauge({
  name: "email_daily_quota_emails",
  help: "Emails sent today (UTC) and the configured daily limit, 0 meaning unlimited",
  labelNames: ["kind"],
  collect: async () => {
    await gateSampler?.();
  },
});

const paused = new Gauge({
  name: "email_sending_paused",
  help: "1 while sending is paused, by reason",
  labelNames: ["reason"],
});

@Injectable()
export class EmailMetricsService {
  constructor(
    private readonly outbox: EmailOutboxRepository,
    private readonly gate: EmailGate,
  ) {
    backlogSampler = () => this.sampleBacklog().catch(() => undefined);
    gateSampler = () => this.sampleGate().catch(() => undefined);
  }

  @Logged({ completedLevel: "debug" })
  private async sampleBacklog(): Promise<void> {
    const backlog = await this.outbox.summarizeBacklog();

    for (const type of Object.values(EmailType)) {
      for (const status of REPORTED_STATUSES) {
        const group = backlog.find((entry) => entry.type === type && entry.status === status);
        outboxEmails.set({ type, status }, group?.count ?? 0);

        if (status === EmailStatus.PENDING) {
          const oldest = group?.oldestCreatedAt?.getTime() ?? Date.now();
          oldestPending.set({ type }, Math.max(Date.now() - oldest, 0) / 1_000);
        }
      }
    }
  }

  @Logged({ completedLevel: "debug" })
  private async sampleGate(): Promise<void> {
    const { circuitOpenMs, sentToday, dailyLimit } = await this.gate.status();

    quota.set({ kind: "sent" }, sentToday);
    quota.set({ kind: "limit" }, dailyLimit);
    paused.set({ reason: "circuit" }, circuitOpenMs > 0 ? 1 : 0);
    paused.set({ reason: "quota" }, dailyLimit > 0 && sentToday >= dailyLimit ? 1 : 0);
  }
}
