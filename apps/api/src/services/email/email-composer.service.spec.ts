import { ConfigService } from "@nestjs/config";
import { EmailType } from "@prisma/client";
import { UserTokenRepository } from "@repositories/user-token.repository";
import { hashUserToken, UserTokenService } from "@services/user-token/user-token.service";
import { EmailComposer } from "./email-composer.service";
import { EmailDelivery } from "./email.types";

describe("EmailComposer", () => {
  const NOW = new Date("2026-12-29T18:00:00Z");
  let create: jest.Mock;
  let composer: EmailComposer;

  const email = (type: EmailType, locale: string): EmailDelivery => ({
    id: "email-1",
    userId: "user-1",
    type,
    locale,
    status: "PENDING",
    attempts: 0,
    expiresAt: NOW,
    user: { email: "viewer@example.com" },
  });

  const linkIn = (text: string) => new URL(/https:\/\/\S+/.exec(text)![0]);

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ["setImmediate", "nextTick", "setTimeout"] });
    create = jest.fn().mockResolvedValue(undefined);
    composer = new EmailComposer(
      { get: () => ({ clientUrl: "https://watchly.test" }) } as unknown as ConfigService,
      new UserTokenService({ create } as unknown as UserTokenRepository),
    );
  });

  afterEach(() => jest.useRealTimers());

  it.each([
    ["PASSWORD_RESET", "uk", "/uk/reset-password", 15 * 60_000, "Відновлення пароля Watchly"],
    [
      "EMAIL_VERIFICATION",
      "en",
      "/en/verify-email",
      24 * 60 * 60_000,
      "Confirm your email for Watchly",
    ],
  ] as const)(
    "should link %s in %s to its page with a token that expires on time",
    async (type, locale, path, ttlMs, subject) => {
      const message = await composer.compose(email(type, locale));
      const link = linkIn(message.text);

      expect(message).toMatchObject({ to: "viewer@example.com", subject });
      expect(message.html).toContain(link.toString());
      expect(link.pathname).toBe(path);
      expect(create).toHaveBeenCalledWith({
        userId: "user-1",
        purpose: type,
        tokenHash: hashUserToken(link.searchParams.get("token")!),
        expiresAt: new Date(NOW.getTime() + ttlMs),
      });
    },
  );

  it("should store the hash and never the token", async () => {
    const { text } = await composer.compose(email("PASSWORD_RESET", "en"));
    const token = linkIn(text).searchParams.get("token")!;

    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(JSON.stringify(create.mock.calls)).not.toContain(token);
  });

  it("should fall back to English for a locale it has no copy for", async () => {
    const { subject } = await composer.compose(email("PASSWORD_RESET", "de"));

    expect(subject).toBe("Reset your Watchly password");
  });
});
