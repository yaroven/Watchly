import { Test } from "@nestjs/testing";
import { ArtistService } from "../../../services/artist/artist.service";
import { ImageService } from "../../../services/image/image.service";
import { ArtistsService } from "./artists.service";

describe("ArtistsService", () => {
  let service: ArtistsService;
  let artists: { findOne: jest.Mock; getFilmography: jest.Mock; delete: jest.Mock };
  let images: { toPublicUrl: jest.Mock; deleteStoredImage: jest.Mock };

  beforeEach(async () => {
    artists = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: "a-1", name: "Keanu", photoKey: "photos/a-1.webp" }),
      getFilmography: jest
        .fn()
        .mockResolvedValue([{ titleId: "t-1", name: "Matrix", posterKey: null, character: "Neo" }]),
      delete: jest.fn().mockResolvedValue({
        view: { id: "a-1", name: "Keanu", photoKey: null },
        stored: { photoKey: "photos/a-1.webp" },
      }),
    };
    images = {
      toPublicUrl: jest.fn((key: string | null) => (key ? `https://cdn.test/${key}` : null)),
      deleteStoredImage: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ArtistsService,
        { provide: ArtistService, useValue: artists },
        { provide: ImageService, useValue: images },
      ],
    }).compile();

    service = moduleRef.get(ArtistsService);
  });

  it("should answer the photo as a url, never the stored key", async () => {
    const result = await service.findOne("a-1");

    expect(result?.photoUrl).toBe("https://cdn.test/photos/a-1.webp");
    expect(result).not.toHaveProperty("photoKey");
  });

  it("should answer each filmography poster as a url", async () => {
    const [credit] = await service.getFilmography("a-1");

    expect(credit).toEqual({ titleId: "t-1", name: "Matrix", posterUrl: null, character: "Neo" });
  });

  it("should delete the stored photo, not one derived from the id", async () => {
    const result = await service.delete("a-1");

    expect(images.deleteStoredImage).toHaveBeenCalledWith("photos/a-1.webp");
    expect(result.photoUrl).toBeNull();
  });

  it("should delete no photo when the row could not be deleted", async () => {
    artists.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("a-1")).rejects.toThrow("not found");
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });
});
