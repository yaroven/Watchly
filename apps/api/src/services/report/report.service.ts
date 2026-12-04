import { Injectable, NotFoundException } from "@nestjs/common";
import { Logged } from "../../decorators/logged.decorator";
import { ReportRepository } from "../../repositories/report.repository";

@Injectable()
export class ReportService {
  constructor(private readonly reports: ReportRepository) {}

  @Logged()
  async submit(commentId: string, userId: string, reason?: string): Promise<void> {
    if (!(await this.reports.commentExists(commentId))) {
      throw new NotFoundException(`Comment with id ${commentId} not found`);
    }

    await this.reports.upsert(commentId, userId, reason);
  }
}
