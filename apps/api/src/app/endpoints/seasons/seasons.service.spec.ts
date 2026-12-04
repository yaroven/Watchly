import { Test } from "@nestjs/testing";
import { Season } from "../../../models/season.model";
import { ImageService } from "../../../services/image/image.service";
import { SeasonService } from "../../../services/season/season.service";
import { SeasonWithTranslations } from "../../../services/season/season.types";
import { SeasonsService } from "./seasons.service";

describe("SeasonsService", () => {
  const view = new Season(
    {
      id: "s-1",
      titleId: "t-1",
      number: 1,
      name: "Season 1",
      description: "",
      posterKey: "posters/seasons/s-1/v1.webp",
    } as unknown as SeasonWithTranslations,
    "en",
  );

  let service: SeasonsService;
  let seasons: { findOne: jest.Mock; delete: jest.Mock };
  let images: { toPublicUrl: jest.Mock; deleteStoredImage: jest.Mock };

  beforeEach(async () => {
    seasons = {
      findOne: jest.fn().mockResolvedValue(view),
      delete: jest.fn().mockResolvedValue(view),
    };
    images = {
      toPublicUrl: jest.fn((key: string | null) => (key ? `https://cdn.test/${key}` : null)),
      deleteStoredImage: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        SeasonsService,
        { provide: SeasonService, useValue: seasons },
        { provide: ImageService, useValue: images },
      ],
    }).compile();

    service = moduleRef.get(SeasonsService);
  });

  it("should answer the poster as a url, never the stored key", async () => {
    const result = await service.findOne("s-1", "en");

    expect(result?.posterUrl).toBe("https://cdn.test/posters/seasons/s-1/v1.webp");
    expect(result).not.toHaveProperty("posterKey");
  });

  it("should answer null for a season that does not exist", async () => {
    seasons.findOne.mockResolvedValue(null);

    await expect(service.findOne("gone", "en")).resolves.toBeNull();
  });

  it("should leave the season's stored files to SeasonService and answer its poster as a url", async () => {
    const result = await service.delete("s-1");

    expect(seasons.delete).toHaveBeenCalledWith("s-1");
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
    expect(result.posterUrl).toBe("https://cdn.test/posters/seasons/s-1/v1.webp");
  });
});
