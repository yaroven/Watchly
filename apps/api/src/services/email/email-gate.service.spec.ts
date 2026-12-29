import { ConfigService } from "@nestjs/config";
import { RedisService } from "@services/redis/redis.service";
import { EmailGate } from "./email-gate.service";

class FakeRedis {
  private readonly entries = new Map<string, { value: string; expiresAt: number }>();

  private read(key: string) {
    const entry = this.entries.get(key);
    return entry && entry.expiresAt > Date.now() ? entry : undefined;
  }

  get = (key: string) => Promise.resolve(this.read(key)?.value ?? null);

  pttl = (key: string) => {
    const entry = this.read(key);
    return Promise.resolve(entry ? entry.expiresAt - Date.now() : -2);
  };

  incr = (key: string) => {
    const entry = this.read(key);
    const value = Number(entry?.value ?? 0) + 1;
    this.entries.set(key, { value: String(value), expiresAt: entry?.expiresAt ?? Infinity });
    return Promise.resolve(value);
  };

  expire = (key: string, seconds: number) => {
    const entry = this.read(key);
    if (entry) entry.expiresAt = Date.now() + seconds * 1_000;
    return Promise.resolve(1);
  };

  set = (key: string, value: string | number, unit: "PX" | "EX", ttl: number, nx?: "NX") => {
    if (nx && this.read(key)) return Promise.resolve(null);
    const ms = unit === "PX" ? ttl : ttl * 1_000;
    this.entries.set(key, { value: String(value), expiresAt: Date.now() + ms });
    return Promise.resolve("OK");
  };

  del = (...keys: string[]) => {
    keys.forEach((key) => this.entries.delete(key));
    return Promise.resolve(keys.length);
  };

  multi = () => {
    const steps: (() => Promise<unknown>)[] = [];
    const chain = {
      incr: (key: string) => (steps.push(() => this.incr(key)), chain),
      expire: (key: string, s: number) => (steps.push(() => this.expire(key, s)), chain),
      del: (...keys: string[]) => (steps.push(() => this.del(...keys)), chain),
      exec: async () => {
        for (const step of steps) await step();
      },
    };
    return chain;
  };
}

describe("EmailGate", () => {
  const gateWith = (dailyLimit: number) =>
    new EmailGate(
      { get: () => ({ dailyLimit }) } as unknown as ConfigService,
      new FakeRedis() as unknown as RedisService,
    );

  const fail = async (gate: EmailGate, times: number) => {
    let pause = 0;
    for (let i = 0; i < times; i++) pause = await gate.recordProviderFailure();
    return pause;
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-29T18:00:00Z") });
  });

  afterEach(() => jest.useRealTimers());

  it("should stay open below the failure threshold", async () => {
    const gate = gateWith(0);

    expect(await fail(gate, 4)).toBe(0);
    expect(await gate.pauseMs()).toBe(0);
  });

  it("should pause for everyone on the fifth failure in a row", async () => {
    const gate = gateWith(0);

    expect(await fail(gate, 5)).toBe(30_000);
    expect(await gate.pauseMs()).toBe(30_000);
  });

  it("should not lengthen the pause for failures that were already in flight", async () => {
    const gate = gateWith(0);
    await fail(gate, 5);

    expect(await fail(gate, 4)).toBe(30_000);
  });

  it("should pause twice as long when the first try after a pause fails", async () => {
    const gate = gateWith(0);
    await fail(gate, 5);
    jest.advanceTimersByTime(30_001);

    expect(await gate.pauseMs()).toBe(0);
    expect(await fail(gate, 1)).toBe(60_000);
  });

  it("should never pause longer than fifteen minutes", async () => {
    const gate = gateWith(0);
    await fail(gate, 5);
    let pause = 0;
    for (let i = 0; i < 8; i++) {
      jest.advanceTimersByTime(15 * 60_000 + 1);
      pause = await fail(gate, 1);
    }

    expect(pause).toBe(15 * 60_000);
  });

  it("should start counting again after a sent email", async () => {
    const gate = gateWith(0);
    await fail(gate, 4);
    await gate.recordSent();

    expect(await fail(gate, 4)).toBe(0);
  });

  it("should pause until the next UTC day once the daily limit is spent", async () => {
    const gate = gateWith(2);
    await gate.recordSent();
    expect(await gate.pauseMs()).toBe(0);

    await gate.recordSent();
    expect(await gate.pauseMs()).toBe(6 * 60 * 60_000);

    jest.advanceTimersByTime(6 * 60 * 60_000);
    expect(await gate.pauseMs()).toBe(0);
  });

  it("should treat a zero limit as unlimited", async () => {
    const gate = gateWith(0);
    await gate.recordSent();

    expect(await gate.pauseMs()).toBe(0);
  });
});
