import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { ReportRepository } from "@repositories/report.repository";

@Injectable()
export class ReportService {
  constructor(private readonly reports: ReportRepository) {}

  @Logged()
  async submit(commentId: string, userId: string, reason?: string): Promise<void> {
    await this.reports.upsert(commentId, userId, reason);
  }
}
