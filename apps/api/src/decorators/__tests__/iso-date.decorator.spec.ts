import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { IsIsoDate } from "../iso-date.decorator";

class Dto {
  @IsIsoDate()
  releaseDate: Date;
}

describe("IsIsoDate", () => {
  const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true });
  const metadata = { type: "body" as const, metatype: Dto };

  const run = (value: unknown) => pipe.transform({ releaseDate: value }, metadata);

  it("hands the service a Date, not the string it was sent", async () => {
    const dto = (await run("2026-01-01")) as Dto;

    expect(dto.releaseDate).toBeInstanceOf(Date);
    expect(dto.releaseDate.toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("keeps the time of day when one is sent", async () => {
    const dto = (await run("2026-01-01T21:30:00.000Z")) as Dto;

    expect(dto.releaseDate.toISOString()).toBe("2026-01-01T21:30:00.000Z");
  });

  it("keeps the offset a date-time was sent with", async () => {
    const dto = (await run("2026-01-01T21:30:00+02:00")) as Dto;

    expect(dto.releaseDate.toISOString()).toBe("2026-01-01T19:30:00.000Z");
  });

  it.each([
    ["a bare number in a string", "1"],
    ["a written-out date", "January 1, 2026"],
    ["slashes", "2026/01/01"],
    ["a date-time with no offset, which would read as the server's local time", "2026-01-01T10:00"],
    ["a day the calendar does not have", "2026-02-30"],
  ])("refuses %s rather than guessing a date from it", async (_case, value) => {
    await expect(run(value)).rejects.toThrow(BadRequestException);
  });

  it("names the formats it accepts in its 400", async () => {
    await expect(run("January 1, 2026")).rejects.toMatchObject({
      response: { message: [expect.stringContaining("ISO 8601 date (2026-01-01)")] },
    });
  });

  it("refuses a string the Date constructor cannot parse", async () => {
    await expect(run("2026-13-45")).rejects.toThrow(BadRequestException);
  });

  it.each([
    ["a timestamp number", 1767225600000],
    ["an object", { year: 2026 }],
    ["null", null],
  ])("refuses %s", async (_case, value) => {
    await expect(run(value)).rejects.toThrow(BadRequestException);
  });
});
