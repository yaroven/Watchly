import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { EpisodeService } from "./episode.service";

@Module({
  imports: [PrismaModule],
  providers: [EpisodeService],
  exports: [EpisodeService],
})
export class EpisodeModule {}
