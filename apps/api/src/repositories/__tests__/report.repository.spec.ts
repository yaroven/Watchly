import { Test } from "@nestjs/testing";
import { PrismaService } from "../../services/prisma/prisma.service";
import { ReportRepository } from "../report.repository";

describe("ReportRepository", () => {
  const commentId = "33333333-3333-4333-8333-333333333333";
  const userId = "22222222-2222-4222-8222-222222222222";

  let repository: ReportRepository;
  let prisma: { comment: { findUnique: jest.Mock }; report: { upsert: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      comment: { findUnique: jest.fn().mockResolvedValue({ id: commentId }) },
      report: { upsert: jest.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [ReportRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();

    repository = moduleRef.get(ReportRepository);
  });

  afterEach(() => jest.clearAllMocks());

  it("files one standing report per person per comment", async () => {
    await repository.upsert(commentId, userId, "spam");

    expect(prisma.report.upsert).toHaveBeenCalledWith({
      where: { commentId_userId: { commentId, userId } },
      create: { commentId, userId, reason: "spam" },
      update: { reason: "spam" },
    });
  });

  it("replaces the reason rather than filing a second row", async () => {
    await repository.upsert(commentId, userId, "abuse");

    const [[call]] = prisma.report.upsert.mock.calls as [[{ update: { reason?: string } }]];
    expect(call.update).toEqual({ reason: "abuse" });
  });

  it("says whether the comment still exists", async () => {
    await expect(repository.commentExists(commentId)).resolves.toBe(true);

    prisma.comment.findUnique.mockResolvedValue(null);
    await expect(repository.commentExists(commentId)).resolves.toBe(false);
  });
});
