import { Module } from "@nestjs/common";
import { WatchlistRepository } from "../../repositories/watchlist.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { WatchlistService } from "./watchlist.service";

@Module({
  imports: [PrismaModule],
  providers: [WatchlistRepository, WatchlistService],
  exports: [WatchlistService],
})
export class WatchlistModule {}
