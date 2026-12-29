import { EmailOutboxClient, EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { PrismaService } from "@services/prisma/prisma.service";

describe("EmailOutboxRepository", () => {
  const NOW = new Date("2026-12-29T18:00:00Z");
  const delegate = () => ({
    create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: "email-1", ...data })),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
  });

  let base: ReturnType<typeof delegate>;
  let repository: EmailOutboxRepository;

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    base = delegate();
    repository = new EmailOutboxRepository({ emailOutbox: base } as unknown as PrismaService);
  });

  afterEach(() => jest.useRealTimers());

  it("should write the email on the transaction it is given", async () => {
    const tx = delegate();

    await repository.create({ userId: "user-1", type: "PASSWORD_RESET", locale: "uk" }, {
      emailOutbox: tx,
    } as unknown as EmailOutboxClient);

    expect(base.create).not.toHaveBeenCalled();
    expect(tx.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        type: "PASSWORD_RESET",
        locale: "uk",
        nextAttemptAt: new Date(NOW.getTime() + 30_000),
        expiresAt: new Date(NOW.getTime() + 60 * 60_000),
      },
    });
  });

  it("should lease only rows nobody has deferred or finished in the meantime", async () => {
    await repository.lease(["email-1"], NOW, new Date(NOW.getTime() + 1));

    expect(base.updateMany.mock.calls[0][0].where).toEqual({
      id: { in: ["email-1"] },
      status: "PENDING",
      nextAttemptAt: { lte: NOW },
    });
  });

  it("should requeue only a failed email", async () => {
    base.updateMany.mockResolvedValue({ count: 0 });

    expect(await repository.requeueFailed("email-1", NOW)).toBe(false);
    expect(base.updateMany.mock.calls[0][0].where).toEqual({ id: "email-1", status: "FAILED" });
  });
});
