import { Module } from "@nestjs/common";
import { EpisodeModule } from "../../../services/episode/episode.module";
import { EpisodeExistsPipe } from "../../../services/episode/utils/episode-exists.pipe";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { VideoTranscoderModule } from "../../../services/queues/video-transcoder/video-transcoder.module";
import { VideoModule } from "../../../services/video/video.module";
import { EpisodesController } from "./episodes.controller";
import { EpisodesService } from "./episodes.service";

@Module({
  imports: [EpisodeModule, VideoModule, VideoTranscoderModule, PrismaModule],
  controllers: [EpisodesController],
  providers: [EpisodesService, EpisodeExistsPipe],
})
export class EpisodesModule {}
