import { Test } from "@nestjs/testing";
import { Role } from "@prisma/client";
import { User } from "../../../models/user.model";
import { AuthService } from "../../../services/auth/auth.service";
import { ImageService } from "../../../services/image/image.service";
import { AuthEndpointService } from "./auth-endpoint.service";

const userRow = (id: string, avatarKey: string | null) =>
  new User({
    id,
    email: `${id}@example.com`,
    role: Role.USER,
    createdAt: new Date(0),
    displayName: null,
    avatarKey,
  });

describe("AuthEndpointService", () => {
  it("should answer the signed-in user's avatar as a url, never the stored key", async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthEndpointService,
        {
          provide: AuthService,
          useValue: {
            getMe: jest.fn().mockResolvedValue(userRow("u-1", "avatars/u-1/v1.webp")),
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
