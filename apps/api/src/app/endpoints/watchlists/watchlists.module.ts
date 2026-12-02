import { Module } from "@nestjs/common";
import { ImageModule } from "../../../services/image/image.module";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { TitleModule } from "../../../services/title/title.module";
import { TitleExistsPipe } from "../../../services/title/utils/title-exists.pipe";
import { WatchlistModule } from "../../../services/watchlist/watchlist.module";
import { WatchlistsController } from "./watchlists.controller";
import { WatchlistsService } from "./watchlists.service";

@Module({
  imports: [WatchlistModule, TitleModule, ImageModule, PrismaModule],
  controllers: [WatchlistsController],
  providers: [WatchlistsService, TitleExistsPipe],
})
export class WatchlistsModule {}
