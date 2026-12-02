import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { TitleEngagementService } from "./title-engagement.service";
import { TitleService } from "./title.service";

@Module({
  imports: [PrismaModule],
  providers: [TitleService, TitleEngagementService],
  exports: [TitleService, TitleEngagementService],
})
export class TitleModule {}
