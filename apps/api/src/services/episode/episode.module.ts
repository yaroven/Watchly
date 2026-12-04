import { Module } from "@nestjs/common";
import { EpisodeRepository } from "../../repositories/episode.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { VideoModule } from "../video/video.module";
import { EpisodeService } from "./episode.service";

@Module({
  imports: [PrismaModule, VideoModule],
  providers: [EpisodeRepository, EpisodeService],
  exports: [EpisodeService],
})
export class EpisodeModule {}
