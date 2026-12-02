import { Module } from "@nestjs/common";
import { ArtistModule } from "../../../services/artist/artist.module";
import { ArtistExistsPipe } from "../../../services/artist/utils/artist-exists.pipe";
import { ImageModule } from "../../../services/image/image.module";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { ArtistsController } from "./artists.controller";
import { ArtistsService } from "./artists.service";

@Module({
  imports: [ArtistModule, PrismaModule, ImageModule],
  controllers: [ArtistsController],
  providers: [ArtistsService, ArtistExistsPipe],
})
export class ArtistsModule {}
