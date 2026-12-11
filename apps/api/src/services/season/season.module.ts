import { Module } from "@nestjs/common";
import { SeasonRepository } from "@repositories/season.repository";
import { ImageModule } from "../image/image.module";
import { PrismaModule } from "../prisma/prisma.module";
import { TitleModule } from "../title/title.module";
import { VideoModule } from "../video/video.module";
import { SeasonService } from "./season.service";

@Module({
  imports: [PrismaModule, TitleModule, ImageModule, VideoModule],
  providers: [SeasonRepository, SeasonService],
  exports: [SeasonService],
})
export class SeasonModule {}
