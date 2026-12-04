import { Module } from "@nestjs/common";
import { TitleEngagementRepository } from "../../repositories/title-engagement.repository";
import { TitleRepository } from "../../repositories/title.repository";
import { ImageModule } from "../image/image.module";
import { PrismaModule } from "../prisma/prisma.module";
import { VideoModule } from "../video/video.module";
import { TitleEngagementService } from "./title-engagement.service";
import { TitleService } from "./title.service";

@Module({
  imports: [PrismaModule, ImageModule, VideoModule],
  providers: [TitleRepository, TitleEngagementRepository, TitleService, TitleEngagementService],
  exports: [TitleService, TitleEngagementService],
})
export class TitleModule {}
