import { Module } from "@nestjs/common";
import { ReportRepository } from "../../repositories/report.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { ReportService } from "./report.service";

@Module({
  imports: [PrismaModule],
  providers: [ReportRepository, ReportService],
  exports: [ReportService],
})
export class ReportModule {}
