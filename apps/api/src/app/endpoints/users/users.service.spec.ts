import { Test } from "@nestjs/testing";
import { Role } from "@prisma/client";
import { User } from "../../../models/user.model";
import { ImageService } from "../../../services/image/image.service";
import { UserService } from "../../../services/user/user.service";
import { UsersService } from "./users.service";

const userRow = (id: string, avatarKey: string | null) =>
  new User({
    id,
    email: `${id}@example.com`,
    role: Role.USER,
    createdAt: new Date(0),
    displayName: null,
    avatarKey,
  });

describe("UsersService", () => {
  let service: UsersService;
  let users: { findAll: jest.Mock; findOne: jest.Mock };

  beforeEach(async () => {
    users = {
      findAll: jest.fn().mockResolvedValue({
        items: [userRow("u-1", "avatars/u-1/v1.webp"), userRow("u-2", null)],
        totalCount: 2,
      }),
      findOne: jest.fn().mockResolvedValue(null),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UserService, useValue: users },
        {
          provide: ImageService,
          useValue: {
            toPublicUrl: (key: string | null) => (key ? `https://cdn.test/${key}` : null),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  it("should answer every avatar as a url and keep the total", async () => {
    const { items, totalCount } = await service.findAll({ page: 1, limit: 10 });

    expect(items.map((user) => user.avatarUrl)).toEqual([
      "https://cdn.test/avatars/u-1/v1.webp",
      null,
    ]);
    expect(items[0]).not.toHaveProperty("avatarKey");
    expect(totalCount).toBe(2);
  });

  it("should answer null for a user that does not exist", async () => {
    await expect(service.findOne("gone")).resolves.toBeNull();
  });
});
