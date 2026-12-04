import { Test } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import { Comment } from "../../../models/comment.model";
import { CommentService } from "../../../services/comment/comment.service";
import { CommentWithAuthor } from "../../../services/comment/comment.types";
import { titleSubject } from "../../../services/comment/utils/comment-subject.const";
import { ImageService } from "../../../services/image/image.service";
import { ReportService } from "../../../services/report/report.service";
import { CommentsService } from "./comments.service";

const { LIKE } = ReactionType;

const view = (
  id: string,
  myReaction: ReactionType | null,
  replies: Comment[] = [],
  avatarKey: string | null = null,
): Comment =>
  new Comment(
    {
      id,
      text: id,
      hasSpoiler: false,
      createdAt: new Date(0),
      user: { id: "author", email: "author@example.com", displayName: "author", avatarKey },
      counters: { likes: 0, dislikes: 0, commentCount: replies.length },
      reactions: myReaction ? [{ type: myReaction }] : [],
    } as unknown as CommentWithAuthor,
    replies,
  );

describe("CommentsService", () => {
  let service: CommentsService;
  let commentService: { findForSubject: jest.Mock; findReplies: jest.Mock };
  let reports: { submit: jest.Mock };

  beforeEach(async () => {
    commentService = { findForSubject: jest.fn(), findReplies: jest.fn() };
    reports = { submit: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: CommentService, useValue: commentService },
        { provide: ReportService, useValue: reports },
        {
          provide: ImageService,
          useValue: {
            toPublicUrl: (key: string | null) => (key ? `https://cdn.test/${key}` : null),
            deleteStoredImage: jest.fn(),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(CommentsService);
  });

  it("should forward the viewer to the thread read and answer its votes unchanged", async () => {
    const page = { items: [view("root", LIKE, [view("reply", null)])], totalCount: 1 };
    commentService.findForSubject.mockResolvedValue(page);

    const result = await service.findForSubject(titleSubject("t-1"), {}, "viewer-1");

    expect(commentService.findForSubject).toHaveBeenCalledWith(titleSubject("t-1"), {}, "viewer-1");
    expect(result.items[0].myReaction).toBe(LIKE);
    expect(result.items[0].replies.map((reply) => reply.id)).toEqual(["reply"]);
  });

  it("should forward the viewer to the replies read", async () => {
    commentService.findReplies.mockResolvedValue({ items: [], totalCount: 7 });

    await expect(service.findReplies("root", {}, "viewer-1")).resolves.toEqual({
      items: [],
      totalCount: 7,
    });
    expect(commentService.findReplies).toHaveBeenCalledWith("root", {}, "viewer-1");
  });

  it("should file a report through the report service", async () => {
    await service.report("c-1", "viewer-1", "spam");

    expect(reports.submit).toHaveBeenCalledWith("c-1", "viewer-1", "spam");
  });

  it("should answer each author's avatar as a url, down into the replies, and never the key", async () => {
    commentService.findForSubject.mockResolvedValue({
      items: [view("root", null, [view("reply", null, [], "avatars/r/v1.webp")])],
      totalCount: 1,
    });

    const { items } = await service.findForSubject(titleSubject("t-1"), {}, "viewer-1");

    expect(items[0].author.avatarUrl).toBeNull();
    expect(items[0].replies[0].author.avatarUrl).toBe("https://cdn.test/avatars/r/v1.webp");
    expect(items[0].replies[0].author).not.toHaveProperty("avatarKey");
  });
});
