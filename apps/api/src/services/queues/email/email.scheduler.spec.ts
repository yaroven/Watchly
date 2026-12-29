import { Queue } from "bullmq";
import { SendEmailJob } from "./email-queue.options";
import { EmailScheduler } from "./email.scheduler";

describe("EmailScheduler", () => {
  let queue: { addBulk: jest.Mock; rateLimit: jest.Mock };
  let scheduler: EmailScheduler;

  beforeEach(() => {
    queue = {
      addBulk: jest.fn().mockResolvedValue([]),
      rateLimit: jest.fn().mockResolvedValue(undefined),
    };
    scheduler = new EmailScheduler(queue as unknown as Queue<SendEmailJob>);
  });

  it("should queue one job per email and put a password reset first", async () => {
    await scheduler.scheduleMany([
      { id: "1", type: "EMAIL_VERIFICATION" },
      { id: "2", type: "PASSWORD_RESET" },
    ]);

    const [verification, reset] = queue.addBulk.mock.calls[0][0];
    expect(verification).toMatchObject({ data: { emailId: "1" }, opts: { jobId: "email-1" } });
    expect(reset).toMatchObject({ data: { emailId: "2" }, opts: { jobId: "email-2" } });
    expect(reset.opts.priority).toBeLessThan(verification.opts.priority);
  });

  it("should leave the email to the relay when Redis is down", async () => {
    queue.addBulk.mockRejectedValue(new Error("connection is closed"));

    await expect(scheduler.schedule({ id: "1", type: "PASSWORD_RESET" })).resolves.toBeUndefined();
  });

  it("should look again within a minute, so a raised limit takes effect the same day", async () => {
    await scheduler.pause(6 * 60 * 60_000);
    await scheduler.pause(30_000);

    expect(queue.rateLimit.mock.calls).toEqual([[60_000], [30_000]]);
  });

  it("should tell the relay that Redis is down, so it does not lease the rows", async () => {
    queue.addBulk.mockRejectedValue(new Error("connection is closed"));

    await expect(scheduler.scheduleMany([{ id: "1", type: "PASSWORD_RESET" }])).rejects.toThrow(
      "Redis is unavailable",
    );
  });
});
