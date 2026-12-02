import { Module } from "@nestjs/common";
import { ImageModule } from "../../../services/image/image.module";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { VideoTranscoderModule } from "../../../services/queues/video-transcoder/video-transcoder.module";
import { TitleModule } from "../../../services/title/title.module";
import { TitleExistsPipe } from "../../../services/title/utils/title-exists.pipe";
import { VideoModule } from "../../../services/video/video.module";
import { TitlesController } from "./titles.controller";
import { TitlesService } from "./titles.service";

@Module({
  imports: [TitleModule, VideoModule, VideoTranscoderModule, ImageModule, PrismaModule],
  controllers: [TitlesController],
  providers: [TitlesService, TitleExistsPipe],
})
export class TitlesModule {}
