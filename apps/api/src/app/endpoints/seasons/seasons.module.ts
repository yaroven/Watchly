import { Module } from "@nestjs/common";
import { ImageModule } from "../../../services/image/image.module";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { SeasonModule } from "../../../services/season/season.module";
import { SeasonExistsPipe } from "../../../services/season/utils/season-exists.pipe";
import { VideoModule } from "../../../services/video/video.module";
import { SeasonsController } from "./seasons.controller";
import { SeasonsService } from "./seasons.service";

@Module({
  imports: [SeasonModule, PrismaModule, ImageModule, VideoModule],
  controllers: [SeasonsController],
  providers: [SeasonsService, SeasonExistsPipe],
})
export class SeasonsModule {}
