import { Test } from "@nestjs/testing";
import { Artist } from "../../models/artist.model";
import { ArtistRepository } from "../../repositories/artist.repository";
import { ImageService } from "../image/image.service";
import { ArtistService } from "./artist.service";

describe("ArtistService", () => {
  const deleted = new Artist({
    id: "a-1",
    name: "Keanu",
    photoKey: "photos/a-1/v1.webp",
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

  let service: ArtistService;
  let artists: { delete: jest.Mock };
  let images: { deleteStoredImage: jest.Mock };

  beforeEach(async () => {
    artists = {
      delete: jest.fn().mockResolvedValue(deleted),
    };
    images = { deleteStoredImage: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ArtistService,
        { provide: ArtistRepository, useValue: artists },
        { provide: ImageService, useValue: images },
      ],
    }).compile();

    service = moduleRef.get(ArtistService);
  });

  it("should delete the stored photo, not one derived from the id", async () => {
    await expect(service.delete("a-1")).resolves.toMatchObject({ id: "a-1", photoKey: null });

    expect(images.deleteStoredImage).toHaveBeenCalledWith("photos/a-1/v1.webp");
  });

  it("should delete no photo when the row could not be deleted", async () => {
    artists.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("a-1")).rejects.toThrow("not found");
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });
});
