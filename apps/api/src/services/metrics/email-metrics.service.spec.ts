import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailGate } from "@services/email/email-gate.service";
import { register } from "prom-client";
import { EmailMetricsService } from "./email-metrics.service";

describe("EmailMetricsService", () => {
  let summarizeBacklog: jest.Mock;
  let status: jest.Mock;

  const valueOf = async (name: string, labels: Record<string, string>) => {
    const metric = (await register.getMetricsAsJSON()).find((entry) => entry.name === name);
    const values = (metric?.values ?? []) as { labels: Record<string, string>; value: number }[];
    return values.find((entry) => Object.entries(labels).every(([k, v]) => entry.labels[k] === v))
      ?.value;
  };

  beforeEach(() => {
    register.resetMetrics();
    summarizeBacklog = jest.fn().mockResolvedValue([
      {
        type: "PASSWORD_RESET",
        status: "PENDING",
        count: 3,
        oldestCreatedAt: new Date(Date.now() - 60_000),
      },
    ]);
    status = jest.fn().mockResolvedValue({ circuitOpenMs: 0, sentToday: 450, dailyLimit: 450 });
    new EmailMetricsService(
      { summarizeBacklog } as unknown as EmailOutboxRepository,
      { status } as unknown as EmailGate,
    );
  });

  it("should report the backlog and how long the oldest email has waited", async () => {
    await register.metrics();

    expect(
      await valueOf("email_outbox_emails", { type: "PASSWORD_RESET", status: "PENDING" }),
    ).toBe(3);
    expect(await valueOf("email_outbox_emails", { type: "PASSWORD_RESET", status: "FAILED" })).toBe(
      0,
    );
    expect(
      await valueOf("email_oldest_pending_age_seconds", { type: "PASSWORD_RESET" }),
    ).toBeGreaterThanOrEqual(60);
  });

  it("should say which reason sending is paused for", async () => {
    await register.metrics();

    expect(await valueOf("email_sending_paused", { reason: "quota" })).toBe(1);
    expect(await valueOf("email_sending_paused", { reason: "circuit" })).toBe(0);
  });

  it("should not fail the scrape when neither store answers", async () => {
    summarizeBacklog.mockRejectedValue(new Error("db down"));
    status.mockRejectedValue(new Error("redis down"));

    await expect(register.metrics()).resolves.toBeDefined();
  });
});
