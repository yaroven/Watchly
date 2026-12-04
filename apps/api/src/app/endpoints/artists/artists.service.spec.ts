import { Test } from "@nestjs/testing";
import { Artist } from "../../../models/artist.model";
import { FilmographyCredit } from "../../../models/filmography-credit.model";
import { ArtistService } from "../../../services/artist/artist.service";
import { ImageService } from "../../../services/image/image.service";
import { ArtistsService } from "./artists.service";

const artist = (photoKey: string | null) =>
  new Artist({
    id: "a-1",
    createdAt: new Date(0),
    updatedAt: new Date(0),
    name: "Keanu",
    photoKey,
  });

describe("ArtistsService", () => {
  let service: ArtistsService;
  let artists: { findOne: jest.Mock; getFilmography: jest.Mock; delete: jest.Mock };
  let images: { toPublicUrl: jest.Mock; deleteStoredImage: jest.Mock };

  beforeEach(async () => {
    artists = {
      findOne: jest.fn().mockResolvedValue(artist("photos/a-1.webp")),
      getFilmography: jest.fn().mockResolvedValue([
        new FilmographyCredit({
          character: "Neo",
          title: { id: "t-1", name: "Matrix", posterKey: null },
        } as unknown as ConstructorParameters<typeof FilmographyCredit>[0]),
      ]),
      delete: jest.fn().mockResolvedValue(artist(null)),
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

  it("should leave the stored photo to ArtistService", async () => {
    const result = await service.delete("a-1");

    expect(artists.delete).toHaveBeenCalledWith("a-1");
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
    expect(result.photoUrl).toBeNull();
  });
});
