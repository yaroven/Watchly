import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { RedisUnavailableError } from "@services/redis/redis.error";
import { UserTokenService } from "@services/user-token/user-token.service";
import { EmailRelay, RELAY_BATCH_SIZE } from "./email-relay.service";
import { EmailScheduler } from "./email.scheduler";

describe("EmailRelay", () => {
  const NOW = new Date("2026-12-29T18:00:00Z");
  const due = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: `email-${i}`, type: "PASSWORD_RESET" }));

  let calls: string[];
  let outbox: Record<"expireOverdue" | "findDue" | "lease" | "deleteFinished", jest.Mock>;
  let scheduler: { scheduleMany: jest.Mock };
  let relay: EmailRelay;

  const recorded = (name: string, result?: unknown) =>
    jest.fn().mockImplementation(() => {
      calls.push(name);
      return Promise.resolve(result);
    });

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    calls = [];
    outbox = {
      expireOverdue: recorded("expire", 0),
      findDue: recorded("find", []),
      lease: recorded("lease"),
      deleteFinished: recorded("delete", 0),
    };
    scheduler = { scheduleMany: recorded("schedule") };
    relay = new EmailRelay(
      outbox as unknown as EmailOutboxRepository,
      scheduler as unknown as EmailScheduler,
      { deleteExpired: recorded("tokens", 0) } as unknown as UserTokenService,
    );
  });

  afterEach(() => jest.useRealTimers());

  it("should expire overdue emails before it queues any, and lease only after queueing", async () => {
    outbox.findDue.mockImplementation(() => {
      calls.push("find");
      return Promise.resolve(due(2));
    });

    await relay.relay();

    expect(calls).toEqual(["expire", "find", "schedule", "lease"]);
    expect(outbox.lease).toHaveBeenCalledWith(
      ["email-0", "email-1"],
      NOW,
      new Date(NOW.getTime() + 5 * 60_000),
    );
  });

  it("should not lease what it could not queue, so the next tick tries again", async () => {
    outbox.findDue.mockResolvedValue(due(1));
    scheduler.scheduleMany.mockRejectedValue(new RedisUnavailableError("schedule", new Error()));

    await expect(relay.relay()).rejects.toBeInstanceOf(RedisUnavailableError);
    expect(outbox.lease).not.toHaveBeenCalled();

    scheduler.scheduleMany.mockResolvedValue(undefined);
    await relay.relay();
    expect(outbox.lease).toHaveBeenCalledTimes(1);
  });

  it("should keep reading while pages come back full", async () => {
    outbox.findDue.mockResolvedValueOnce(due(RELAY_BATCH_SIZE)).mockResolvedValueOnce(due(3));

    await relay.relay();

    expect(outbox.lease).toHaveBeenCalledTimes(2);
  });

  it("should skip a tick while the previous one is still running", async () => {
    await Promise.all([relay.relay(), relay.relay()]);

    expect(outbox.findDue).toHaveBeenCalledTimes(1);
  });

  it("should keep sent emails 30 days and undelivered ones 90", async () => {
    await relay.cleanUp();

    expect(outbox.deleteFinished).toHaveBeenCalledWith(
      new Date("2026-11-29T18:00:00Z"),
      new Date("2026-09-30T18:00:00Z"),
    );
    expect(calls).toContain("tokens");
  });
});
