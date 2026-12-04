import { Injectable } from "@nestjs/common";
import { Logged } from "../decorators/logged.decorator";
import { PrismaService } from "../services/prisma/prisma.service";

@Injectable()
export class ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async commentExists(commentId: string): Promise<boolean> {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true },
    });
    return comment !== null;
  }

  @Logged()
  async upsert(commentId: string, userId: string, reason?: string): Promise<void> {
    await this.prisma.report.upsert({
      where: { commentId_userId: { commentId, userId } },
      create: { commentId, userId, reason },
      update: { reason },
    });
  }
}
