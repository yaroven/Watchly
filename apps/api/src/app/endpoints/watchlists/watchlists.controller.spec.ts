import { JwtAuthGuard } from "@guards/jwt-auth.guard";
import { ExecutionContext, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { TitleService } from "@services/title/title.service";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import request from "supertest";
import { existsFrom } from "../../../testing/exists-from";
import { WatchlistsController } from "./watchlists.controller";
import { WatchlistsService } from "./watchlists.service";

describe("WatchlistsController (viewer propagation)", () => {
  const TITLE_ID = "11111111-1111-4111-8111-111111111111";

  let app: INestApplication;
  let watchlistsService: { findAll: jest.Mock; add: jest.Mock; remove: jest.Mock };
  let viewerId: string | undefined;

  beforeEach(async () => {
    watchlistsService = {
      findAll: jest.fn().mockResolvedValue({ items: [], totalCount: 0 }),
      add: jest.fn().mockResolvedValue({}),
      remove: jest.fn().mockResolvedValue({}),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [WatchlistsController],
      providers: [
        TitleExistsPipe,
        { provide: WatchlistsService, useValue: watchlistsService },
        {
          provide: TitleService,
          useValue: existsFrom({ findUnique: jest.fn().mockResolvedValue({ id: TITLE_ID }) }),
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<{
            userId?: string;
            viewerScope?: string;
          }>();
          req.userId = viewerId;
          req.viewerScope = "required";
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  it("should scope the list to the signed-in viewer", async () => {
    viewerId = "user-1";

    const response = await request(app.getHttpServer())
      .get("/watchlist")
      .set("Accept-Language", "uk")
      .expect(200);

    expect(watchlistsService.findAll).toHaveBeenCalledWith("user-1", expect.anything(), "uk");
    expect(response.headers.vary).toContain("Accept-Language");
  });

  it("should refuse rather than listing without a viewer filter", async () => {
    viewerId = undefined;

    await request(app.getHttpServer()).get("/watchlist").expect(500);

    expect(watchlistsService.findAll).not.toHaveBeenCalled();
  });

  it("should pass the viewer through when putting a title on the list", async () => {
    viewerId = "user-1";

    await request(app.getHttpServer()).post(`/watchlist/${TITLE_ID}`).expect(200);

    expect(watchlistsService.add).toHaveBeenCalledWith(TITLE_ID, "user-1");
  });

  it("should pass the viewer through when taking a title off the list", async () => {
    viewerId = "user-1";

    await request(app.getHttpServer()).delete(`/watchlist/${TITLE_ID}`).expect(200);

    expect(watchlistsService.remove).toHaveBeenCalledWith(TITLE_ID, "user-1");
  });

  it("should fail loudly instead of deleting without a viewer filter", async () => {
    viewerId = undefined;

    await request(app.getHttpServer()).delete(`/watchlist/${TITLE_ID}`).expect(500);

    expect(watchlistsService.remove).not.toHaveBeenCalled();
  });
});
