import { Module } from "@nestjs/common";
import { ArtistModule } from "@services/artist/artist.module";
import { ArtistExistsPipe } from "@services/artist/utils/artist-exists.pipe";
import { ImageModule } from "@services/image/image.module";
import { ImageTranscoderModule } from "@services/queues/image-transcoder/image-transcoder.module";
import { SeasonModule } from "@services/season/season.module";
import { SeasonExistsPipe } from "@services/season/utils/season-exists.pipe";
import { TitleModule } from "@services/title/title.module";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import {
  ArtistPhotoController,
  SeasonPosterController,
  TitlePosterController,
  UserAvatarController,
} from "./images.controller";
import { ImagesService } from "./images.service";

@Module({
  imports: [ImageModule, ImageTranscoderModule, TitleModule, SeasonModule, ArtistModule],
  controllers: [
    TitlePosterController,
    SeasonPosterController,
    ArtistPhotoController,
    UserAvatarController,
  ],
  providers: [ImagesService, TitleExistsPipe, SeasonExistsPipe, ArtistExistsPipe],
})
export class ImagesModule {}
