import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailComposer } from "@services/email/email-composer.service";
import { EmailGate } from "@services/email/email-gate.service";
import {
  EmailProviderError,
  EmailRecipientDeferredError,
  EmailRecipientRejectedError,
  EmailSender,
} from "@services/email/email-sender";
import { Job, RateLimitError } from "bullmq";
import { SendEmailJob } from "./email-queue.options";
import { EmailProcessor } from "./email.processor";
import { EmailScheduler } from "./email.scheduler";

describe("EmailProcessor", () => {
  const NOW = new Date("2026-12-29T18:00:00Z");
  const message = { id: "email-1", to: "viewer@example.com" };
  const job = (name = "send-email") =>
    ({ id: "job-1", name, data: { emailId: "email-1" } }) as Job<SendEmailJob>;

  const pending = {
    id: "email-1",
    type: "PASSWORD_RESET",
    status: "PENDING",
    attempts: 0,
    expiresAt: new Date(NOW.getTime() + 1_000),
  };

  let outbox: Record<"findDelivery" | "markSent" | "markFailed" | "defer", jest.Mock>;
  let gate: Record<"pauseMs" | "recordSent" | "recordProviderFailure", jest.Mock>;
  let sender: { send: jest.Mock };
  let scheduler: { pause: jest.Mock };
  let processor: EmailProcessor;

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    outbox = {
      findDelivery: jest.fn().mockResolvedValue(pending),
      markSent: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn().mockResolvedValue(undefined),
      defer: jest.fn().mockResolvedValue(undefined),
    };
    gate = {
      pauseMs: jest.fn().mockResolvedValue(0),
      recordSent: jest.fn().mockResolvedValue(undefined),
      recordProviderFailure: jest.fn().mockResolvedValue(0),
    };
    sender = { send: jest.fn().mockResolvedValue(undefined) };
    scheduler = { pause: jest.fn().mockResolvedValue(undefined) };
    processor = new EmailProcessor(
      outbox as unknown as EmailOutboxRepository,
      gate as unknown as EmailGate,
      { compose: jest.fn().mockResolvedValue(message) } as unknown as EmailComposer,
      sender as unknown as EmailSender,
      scheduler as unknown as EmailScheduler,
    );
  });

  afterEach(() => jest.useRealTimers());

  it("should send a pending email and count it", async () => {
    await processor.process(job());

    expect(sender.send).toHaveBeenCalledWith(message);
    expect(outbox.markSent).toHaveBeenCalledWith("email-1");
    expect(gate.recordSent).toHaveBeenCalled();
  });

  it.each([
    ["was already sent", { ...pending, status: "SENT" }],
    ["has expired", { ...pending, expiresAt: NOW }],
    ["is gone with its user", null],
  ])("should not send an email that %s", async (_case, row) => {
    outbox.findDelivery.mockResolvedValue(row);

    await processor.process(job());

    expect(sender.send).not.toHaveBeenCalled();
  });

  it("should put the job back and pause the queue while the gate is closed", async () => {
    gate.pauseMs.mockResolvedValue(45_000);

    await expect(processor.process(job())).rejects.toBeInstanceOf(RateLimitError);

    expect(scheduler.pause).toHaveBeenCalledWith(45_000);
    expect(sender.send).not.toHaveBeenCalled();
    expect(outbox.defer).not.toHaveBeenCalled();
  });

  it("should give up on an address the server rejects, without blaming the provider", async () => {
    sender.send.mockRejectedValue(new EmailRecipientRejectedError("no such user"));

    await processor.process(job());

    expect(outbox.markFailed).toHaveBeenCalledWith("email-1", "no such user");
    expect(gate.recordProviderFailure).not.toHaveBeenCalled();
  });

  it("should retry a deferred address later, without blaming the provider", async () => {
    outbox.findDelivery.mockResolvedValue({ ...pending, attempts: 2 });
    sender.send.mockRejectedValue(new EmailRecipientDeferredError("greylisted"));

    await processor.process(job());

    expect(outbox.defer).toHaveBeenCalledWith(
      "email-1",
      "greylisted",
      new Date(NOW.getTime() + 120_000),
    );
    expect(gate.recordProviderFailure).not.toHaveBeenCalled();
  });

  it("should keep the email and pause the queue once the provider keeps failing", async () => {
    sender.send.mockRejectedValue(new EmailProviderError("connection refused"));
    gate.recordProviderFailure.mockResolvedValue(30_000);

    await processor.process(job());

    expect(outbox.defer).toHaveBeenCalled();
    expect(outbox.markFailed).not.toHaveBeenCalled();
    expect(scheduler.pause).toHaveBeenCalledWith(30_000);
  });

  it("should surface an error that is not about delivery", async () => {
    sender.send.mockRejectedValue(new TypeError("bug"));

    await expect(processor.process(job())).rejects.toThrow("bug");
    expect(outbox.markFailed).not.toHaveBeenCalled();
  });

  it("should refuse a job it has no handler for", async () => {
    await expect(processor.process(job("other"))).rejects.toThrow('no handler for "other"');
  });
});
