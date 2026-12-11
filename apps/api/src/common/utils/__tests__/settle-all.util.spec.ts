import { settleAll } from "../settle-all.util";

describe("settleAll", () => {
  it("should run every item and resolve even when every item fails", async () => {
    const ran: string[] = [];
    const action = settleAll(["a", "b"], async (item) => {
      ran.push(item);
      throw new Error("cleanup failed");
    });

    await expect(action).resolves.toBeUndefined();
    expect(ran).toEqual(["a", "b"]);
  });

  it("should never run more items concurrently than the configured limit", async () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    let active = 0;
    let maxActive = 0;

    await settleAll(
      items,
      async () => {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise((resolve) => setImmediate(resolve));
        active--;
      },
      3,
    );

    expect(maxActive).toBeLessThanOrEqual(3);
  });
});
