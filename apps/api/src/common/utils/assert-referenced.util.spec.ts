import { BadRequestException } from "@nestjs/common";
import assertReferenced from "./assert-referenced.util";

describe("assertReferenced", () => {
  const stored = (ids: string[]) => ({
    findMany: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
      Promise.resolve(where.id.in.filter((id) => ids.includes(id)).map((id) => ({ id }))),
    ),
  });

  it("should pass when every referenced row exists", async () => {
    const client = stored(["drama", "comedy"]);

    await expect(assertReferenced(client, ["drama", "comedy"], "Genres")).resolves.toBeUndefined();
  });

  it("should name only the rows that are missing", async () => {
    const client = stored(["drama"]);

    const action = assertReferenced(client, ["drama", "nope", "gone"], "Genres");

    await expect(action).rejects.toThrow(BadRequestException);
    await expect(action).rejects.toThrow("Genres not found: nope, gone");
  });

  it("should not count a repeated id as a missing row", async () => {
    const client = stored(["drama"]);

    await expect(assertReferenced(client, ["drama", "drama"], "Genres")).resolves.toBeUndefined();
    expect(client.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["drama"] } },
      select: { id: true },
    });
  });

  it("should not query at all when no ids were sent", async () => {
    const client = stored([]);

    await assertReferenced(client, undefined, "Genres");
    await assertReferenced(client, [], "Genres");

    expect(client.findMany).not.toHaveBeenCalled();
  });
});
