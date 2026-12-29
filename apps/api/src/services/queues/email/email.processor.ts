import { JobContext } from "@decorators/job-context.decorator";
import { Logged } from "@decorators/logged.decorator";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailComposer } from "@services/email/email-composer.service";
import { EmailGate } from "@services/email/email-gate.service";
import { backoffMs } from "@services/email/email-policy.const";
import {
  EmailProviderError,
  EmailRecipientDeferredError,
  EmailRecipientRejectedError,
  EmailSender,
} from "@services/email/email-sender";
import { EmailDelivery } from "@services/email/email.types";
import { Job, RateLimitError } from "bullmq";
import { EMAIL_QUEUE_NAME, SEND_EMAIL_JOB_NAME, SendEmailJob } from "./email-queue.options";
import { EmailScheduler } from "./email.scheduler";

@Processor(EMAIL_QUEUE_NAME, {
  concurrency: Number(process.env.EMAIL_SEND_CONCURRENCY) || 5,
  limiter: { max: Number(process.env.EMAIL_RATE_PER_SECOND) || 5, duration: 1_000 },
})
export class EmailProcessor extends WorkerHost {
  constructor(
    private readonly outbox: EmailOutboxRepository,
    private readonly gate: EmailGate,
    private readonly composer: EmailComposer,
    private readonly sender: EmailSender,
    private readonly scheduler: EmailScheduler,
  ) {
    super();
  }

  @JobContext()
  @Logged({ failedLevel: (error) => (error instanceof RateLimitError ? "warn" : "error") })
  async process(job: Job<SendEmailJob>): Promise<void> {
    if (job.name !== SEND_EMAIL_JOB_NAME) {
      throw new Error(`${EMAIL_QUEUE_NAME} has no handler for "${job.name}"`);
    }

    const email = await this.outbox.findDelivery(job.data.emailId);
    if (email?.status !== "PENDING" || email.expiresAt <= new Date()) return;

    const pause = await this.gate.pauseMs();
    if (pause > 0) {
      await this.scheduler.pause(pause);
      throw new RateLimitError();
    }

    await this.deliver(email);
  }

  private async deliver(email: EmailDelivery): Promise<void> {
    const message = await this.composer.compose(email);

    try {
      await this.sender.send(message);
    } catch (error) {
      await this.settleFailure(email, error);
      return;
    }

    await this.outbox.markSent(email.id);
    await this.gate.recordSent();
  }

  private async settleFailure(email: EmailDelivery, error: unknown): Promise<void> {
    if (error instanceof EmailRecipientRejectedError) {
      await this.outbox.markFailed(email.id, error.message);
      return;
    }

    const providerFailed = error instanceof EmailProviderError;
    if (!providerFailed && !(error instanceof EmailRecipientDeferredError)) throw error;

    const nextAttemptAt = new Date(Date.now() + backoffMs(email.attempts));
    await this.outbox.defer(email.id, error.message, nextAttemptAt);
    if (!providerFailed) return;

    const pause = await this.gate.recordProviderFailure();
    if (pause > 0) await this.scheduler.pause(pause);
  }
}
