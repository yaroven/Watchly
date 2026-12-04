import { Module } from "@nestjs/common";
import { EngagementCountersRepository } from "../../repositories/engagement-counters.repository";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  providers: [EngagementCountersRepository],
  exports: [EngagementCountersRepository],
})
export class EngagementModule {}
