import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { WatchlistService } from "./watchlist.service";

@Module({
  imports: [PrismaModule],
  providers: [WatchlistService],
  exports: [WatchlistService],
})
export class WatchlistModule {}
