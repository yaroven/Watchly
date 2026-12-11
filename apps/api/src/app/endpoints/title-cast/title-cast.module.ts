import { Module } from "@nestjs/common";
import { ImageModule } from "@services/image/image.module";
import { TitleCastModule } from "@services/title-cast/title-cast.module";
import { TitleModule } from "@services/title/title.module";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import { TitleCastEndpointService } from "./title-cast-endpoint.service";
import { TitleCastController } from "./title-cast.controller";

@Module({
  imports: [TitleCastModule, ImageModule, TitleModule],
  controllers: [TitleCastController],
  providers: [TitleCastEndpointService, TitleExistsPipe],
})
export class TitleCastEndpointModule {}
