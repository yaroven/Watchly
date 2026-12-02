import { Test } from "@nestjs/testing";
import { ImageService } from "../../../services/image/image.service";
import { TitleCastService } from "../../../services/title-cast/title-cast.service";
import { TitleCastEndpointService } from "./title-cast-endpoint.service";

describe("TitleCastEndpointService", () => {
  it("should answer each artist's photo as a url, never the stored key", async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        TitleCastEndpointService,
        {
          provide: TitleCastService,
          useValue: {
            findForTitle: jest
              .fn()
              .mockResolvedValue([
                { id: "c-1", artist: { id: "a-1", name: "Keanu", photoKey: "photos/a-1.webp" } },
              ]),
          },
        },
        {
          provide: ImageService,
          useValue: {
            toPublicUrl: (key: string | null) => (key ? `https://cdn.test/${key}` : null),
          },
        },
      ],
    }).compile();

    const [credit] = await moduleRef.get(TitleCastEndpointService).findForTitle("t-1", "en");

    expect(credit.artist.photoUrl).toBe("https://cdn.test/photos/a-1.webp");
    expect(credit.artist).not.toHaveProperty("photoKey");
  });
});
