import { JwtAuthGuard } from "@guards/jwt-auth.guard";
import { ExecutionContext, INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { CommentService } from "@services/comment/comment.service";
import { CommentExistsPipe } from "@services/comment/utils/comment-exists.pipe";
import { TitleService } from "@services/title/title.service";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import request from "supertest";
import { existsFrom } from "../../../testing/exists-from";
import CommentsController from "./comments.controller";
import { CommentsService } from "./comments.service";

describe("CommentsController", () => {
  const TITLE_ID = "11111111-1111-4111-8111-111111111111";
  const COMMENT_ID = "33333333-3333-4333-8333-333333333333";
  const VIEWER_ID = "22222222-2222-4222-8222-222222222222";

  let app: INestApplication;
  let titleExists: boolean;
  let commentExists: boolean;
  let commentsService: { create: jest.Mock; report: jest.Mock };

  beforeEach(async () => {
    titleExists = true;
    commentExists = true;
    commentsService = {
      create: jest.fn().mockResolvedValue({ id: COMMENT_ID }),
      report: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [CommentsController],
      providers: [
        TitleExistsPipe,
        CommentExistsPipe,
        { provide: CommentsService, useValue: commentsService },
        {
          provide: TitleService,
          useValue: existsFrom({
            findUnique: jest.fn(() => Promise.resolve(titleExists ? { id: TITLE_ID } : null)),
          }),
        },
        {
          provide: CommentService,
          useValue: existsFrom({
            findUnique: jest.fn(() => Promise.resolve(commentExists ? { id: COMMENT_ID } : null)),
          }),
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context
            .switchToHttp()
            .getRequest<{ userId?: string; viewerScope?: string }>();
          req.userId = VIEWER_ID;
          req.viewerScope = "required";
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe("POST /titles/:id/comments", () => {
    it("should comment on a title that exists, as the viewer", async () => {
      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/comments`)
        .send({ text: "hi" })
        .expect(201);

      expect(commentsService.create).toHaveBeenCalledWith(TITLE_ID, VIEWER_ID, { text: "hi" });
    });

    it("should answer 404 for a title that does not exist, without commenting", async () => {
      titleExists = false;

      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/comments`)
        .send({ text: "hi" })
        .expect(404);

      expect(commentsService.create).not.toHaveBeenCalled();
    });
  });

  describe("POST /comments/:id/report", () => {
    it("should file the report for a comment that exists, as the viewer", async () => {
      await request(app.getHttpServer())
        .post(`/comments/${COMMENT_ID}/report`)
        .send({ reason: "spam" })
        .expect(204);

      expect(commentsService.report).toHaveBeenCalledWith(COMMENT_ID, VIEWER_ID, "spam");
    });

    it("should answer 404 for a comment that does not exist, without filing", async () => {
      commentExists = false;

      await request(app.getHttpServer())
        .post(`/comments/${COMMENT_ID}/report`)
        .send({ reason: "spam" })
        .expect(404);

      expect(commentsService.report).not.toHaveBeenCalled();
    });
  });
});
