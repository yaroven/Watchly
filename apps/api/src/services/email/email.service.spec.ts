import { ConflictException, NotFoundException } from "@nestjs/common";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailScheduler } from "@services/queues/email/email.scheduler";
import { EmailService } from "./email.service";

describe("EmailService.retry", () => {
  const email = { id: "email-1", type: "PASSWORD_RESET" };
  let outbox: { findOne: jest.Mock; requeueFailed: jest.Mock };
  let scheduler: { schedule: jest.Mock };
  let service: EmailService;

  beforeEach(() => {
    outbox = {
      findOne: jest.fn().mockResolvedValue(email),
      requeueFailed: jest.fn().mockResolvedValue(true),
    };
    scheduler = { schedule: jest.fn().mockResolvedValue(undefined) };
    service = new EmailService(
      outbox as unknown as EmailOutboxRepository,
      scheduler as unknown as EmailScheduler,
    );
  });

  it("should give a failed email a fresh deadline and queue it", async () => {
    await service.retry("email-1");

    const [, expiresAt] = outbox.requeueFailed.mock.calls[0] as [string, Date];
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now() + 59 * 60_000);
    expect(scheduler.schedule).toHaveBeenCalledWith(email);
  });

  it("should answer 404 for an email that does not exist", async () => {
    outbox.findOne.mockResolvedValue(null);

    await expect(service.retry("email-1")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("should answer 409 and queue nothing for an email that has not failed", async () => {
    outbox.requeueFailed.mockResolvedValue(false);

    await expect(service.retry("email-1")).rejects.toBeInstanceOf(ConflictException);
    expect(scheduler.schedule).not.toHaveBeenCalled();
  });
});
