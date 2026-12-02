import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ArtistService } from "./artist.service";

@Module({
  imports: [PrismaModule],
  providers: [ArtistService],
  exports: [ArtistService],
})
export class ArtistModule {}
