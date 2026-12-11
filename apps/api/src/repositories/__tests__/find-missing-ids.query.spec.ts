import findMissingIds from "../queries/find-missing-ids.query";

describe("findMissingIds", () => {
  const stored = (ids: string[]) => ({
    findMany: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
      Promise.resolve(where.id.in.filter((id) => ids.includes(id)).map((id) => ({ id }))),
    ),
  });

  it("should answer nothing when every referenced row exists", async () => {
    await expect(findMissingIds(stored(["drama", "comedy"]), ["drama", "comedy"])).resolves.toEqual(
      [],
    );
  });

  it("should name only the rows that are missing", async () => {
    await expect(findMissingIds(stored(["drama"]), ["drama", "nope", "gone"])).resolves.toEqual([
      "nope",
      "gone",
    ]);
  });

  it("should ask for a repeated id once and not count it as missing", async () => {
    const client = stored(["drama"]);

    await expect(findMissingIds(client, ["drama", "drama"])).resolves.toEqual([]);
    expect(client.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["drama"] } },
      select: { id: true },
    });
  });

  it("should not query at all when no ids were sent", async () => {
    const client = stored([]);

    await expect(findMissingIds(client, undefined)).resolves.toEqual([]);
    await expect(findMissingIds(client, [])).resolves.toEqual([]);
    expect(client.findMany).not.toHaveBeenCalled();
  });
});
