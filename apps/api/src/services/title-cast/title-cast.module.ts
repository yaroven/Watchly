import { Module } from "@nestjs/common";
import { TitleCastRepository } from "@repositories/title-cast.repository";
import { ArtistModule } from "../artist/artist.module";
import { PrismaModule } from "../prisma/prisma.module";
import { TitleCastService } from "./title-cast.service";

@Module({
  imports: [PrismaModule, ArtistModule],
  providers: [TitleCastRepository, TitleCastService],
  exports: [TitleCastService],
})
export class TitleCastModule {}
