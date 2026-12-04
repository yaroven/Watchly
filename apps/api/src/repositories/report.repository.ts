import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "@services/prisma/prisma.service";

@Injectable()
export class ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async upsert(commentId: string, userId: string, reason?: string): Promise<void> {
    await this.prisma.report.upsert({
      where: { commentId_userId: { commentId, userId } },
      create: { commentId, userId, reason },
      update: { reason },
    });
  }
}
