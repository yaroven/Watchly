import { Module } from "@nestjs/common";
import { ImageModule } from "@services/image/image.module";
import { SeasonModule } from "@services/season/season.module";
import { SeasonExistsPipe } from "@services/season/utils/season-exists.pipe";
import { SeasonsController } from "./seasons.controller";
import { SeasonsService } from "./seasons.service";

@Module({
  imports: [SeasonModule, ImageModule],
  controllers: [SeasonsController],
  providers: [SeasonsService, SeasonExistsPipe],
})
export class SeasonsModule {}
