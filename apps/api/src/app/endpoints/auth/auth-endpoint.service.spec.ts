import { Test } from "@nestjs/testing";
import { AuthService } from "../../../services/auth/auth.service";
import { ImageService } from "../../../services/image/image.service";
import { AuthEndpointService } from "./auth-endpoint.service";

describe("AuthEndpointService", () => {
  it("should answer the signed-in user's avatar as a url, never the stored key", async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthEndpointService,
        {
          provide: AuthService,
          useValue: {
            getMe: jest.fn().mockResolvedValue({ id: "u-1", avatarKey: "avatars/u-1/v1.webp" }),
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

    const me = await moduleRef.get(AuthEndpointService).getMe("u-1");

    expect(me.avatarUrl).toBe("https://cdn.test/avatars/u-1/v1.webp");
    expect(me).not.toHaveProperty("avatarKey");
  });
});
