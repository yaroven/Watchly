import { JwtAuthGuard } from "@guards/jwt-auth.guard";
import { RolesGuard } from "@guards/roles.guard";
import {
  BadRequestException,
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ArtistService } from "@services/artist/artist.service";
import { ArtistExistsPipe } from "@services/artist/utils/artist-exists.pipe";
import { ImageKind } from "@services/image/enums/image-kind.enum";
import { ImageService } from "@services/image/image.service";
import { ImageTranscodeScheduler } from "@services/queues/image-transcoder/image-transcode-scheduler.service";
import { SeasonService } from "@services/season/season.service";
import { SeasonExistsPipe } from "@services/season/utils/season-exists.pipe";
import { TitleService } from "@services/title/title.service";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import request from "supertest";
import { existsFrom } from "../../../testing/exists-from";
import {
  ArtistPhotoController,
  SeasonPosterController,
  TitlePosterController,
  UserAvatarController,
} from "./images.controller";
import { ImagesService } from "./images.service";

describe("Image routes", () => {
  const OWNER = "11111111-1111-4111-8111-111111111111";
  const VIEWER = "22222222-2222-4222-8222-222222222222";

  let app: INestApplication;
  let images: { createUploadUrl: jest.Mock; remove: jest.Mock; assertUploaded: jest.Mock };
  let scheduler: { schedule: jest.Mock };
  let ownerExists: boolean;

  beforeEach(async () => {
    ownerExists = true;
    images = {
      createUploadUrl: jest
        .fn()
        .mockResolvedValue({ uploadUrl: "https://s3/put", rawKey: "raw/key", maxBytes: 10 }),
      remove: jest.fn().mockResolvedValue(undefined),
      assertUploaded: jest.fn().mockResolvedValue(undefined),
    };
    scheduler = { schedule: jest.fn().mockResolvedValue(undefined) };
    const lookup = {
      findUnique: jest.fn(() => Promise.resolve(ownerExists ? { id: OWNER } : null)),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [
        TitlePosterController,
        SeasonPosterController,
        ArtistPhotoController,
        UserAvatarController,
      ],
      providers: [
        TitleExistsPipe,
        SeasonExistsPipe,
        ArtistExistsPipe,
        ImagesService,
        { provide: ImageService, useValue: images },
        { provide: ImageTranscodeScheduler, useValue: scheduler },
        { provide: TitleService, useValue: existsFrom(lookup) },
        { provide: SeasonService, useValue: existsFrom(lookup) },
        { provide: ArtistService, useValue: existsFrom(lookup) },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context
            .switchToHttp()
            .getRequest<{ userId?: string; viewerScope?: string }>();
          req.userId = VIEWER;
          req.viewerScope = "required";
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  describe.each([
    ["titles", "poster", ImageKind.TITLE_POSTER],
    ["seasons", "poster", ImageKind.SEASON_POSTER],
    ["artists", "photo", ImageKind.ARTIST_PHOTO],
  ])("/%s/:id/%s", (collection, image, kind) => {
    const base = `/${collection}/${OWNER}/${image}`;

    it("answers an upload target for the owner's kind", async () => {
      const response = await request(app.getHttpServer())
        .post(`${base}/upload-url`)
        .send({ contentType: "image/png" })
        .expect(200);

      expect(response.body).toEqual({
        uploadUrl: "https://s3/put",
        rawKey: "raw/key",
        maxBytes: 10,
      });
      expect(images.createUploadUrl).toHaveBeenCalledWith(kind, OWNER, {
        contentType: "image/png",
      });
    });

    it("refuses a type the worker does not convert before presigning", async () => {
      await request(app.getHttpServer())
        .post(`${base}/upload-url`)
        .send({ contentType: "application/pdf" })
        .expect(400);

      expect(images.createUploadUrl).not.toHaveBeenCalled();
    });

    it("refuses the old boolean flag rather than ignoring it", async () => {
      await request(app.getHttpServer())
        .post(`${base}/upload-url`)
        .send({ contentType: "image/png", posterUploaded: true })
        .expect(400);
    });

    it("answers 404 for an owner that does not exist, without presigning", async () => {
      ownerExists = false;

      await request(app.getHttpServer())
        .post(`${base}/upload-url`)
        .send({ contentType: "image/png" })
        .expect(404);

      expect(images.createUploadUrl).not.toHaveBeenCalled();
    });

    it("queues the conversion of an upload the owner was issued, with 204", async () => {
      await request(app.getHttpServer())
        .post(`${base}/upload-url/complete`)
        .send({ rawKey: "raw/key" })
        .expect(204);

      expect(images.assertUploaded).toHaveBeenCalledWith(kind, OWNER, "raw/key");
      expect(scheduler.schedule).toHaveBeenCalledWith({ kind, ownerId: OWNER, rawKey: "raw/key" });
    });

    it("queues nothing when the upload is not this owner's", async () => {
      images.assertUploaded.mockRejectedValue(new BadRequestException("not yours"));

      await request(app.getHttpServer())
        .post(`${base}/upload-url/complete`)
        .send({ rawKey: "raw/key" })
        .expect(400);

      expect(scheduler.schedule).not.toHaveBeenCalled();
    });

    it("refuses a completion without a rawKey", async () => {
      await request(app.getHttpServer()).post(`${base}/upload-url/complete`).send({}).expect(400);

      expect(images.assertUploaded).not.toHaveBeenCalled();
    });

    it("removes the image with 204", async () => {
      await request(app.getHttpServer()).delete(base).expect(204);

      expect(images.remove).toHaveBeenCalledWith(kind, OWNER);
    });

    it("answers 404 when removing from an owner that does not exist", async () => {
      ownerExists = false;

      await request(app.getHttpServer()).delete(base).expect(404);

      expect(images.remove).not.toHaveBeenCalled();
    });
  });

  describe("/users/me/avatar", () => {
    it("completes for the signed-in viewer, never an id from the request", async () => {
      await request(app.getHttpServer())
        .post("/users/me/avatar/upload-url/complete")
        .send({ rawKey: "raw/key" })
        .expect(204);

      expect(images.assertUploaded).toHaveBeenCalledWith(ImageKind.USER_AVATAR, VIEWER, "raw/key");
    });

    it("uploads for the signed-in viewer, never an id from the request", async () => {
      await request(app.getHttpServer())
        .post("/users/me/avatar/upload-url")
        .send({ contentType: "image/webp" })
        .expect(200);

      expect(images.createUploadUrl).toHaveBeenCalledWith(ImageKind.USER_AVATAR, VIEWER, {
        contentType: "image/webp",
      });
    });

    it("removes the viewer's own avatar with 204", async () => {
      await request(app.getHttpServer()).delete("/users/me/avatar").expect(204);

      expect(images.remove).toHaveBeenCalledWith(ImageKind.USER_AVATAR, VIEWER);
    });
  });
});
