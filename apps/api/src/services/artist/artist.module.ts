import { Module } from "@nestjs/common";
import { ArtistRepository } from "../../repositories/artist.repository";
import { ImageModule } from "../image/image.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ArtistService } from "./artist.service";

@Module({
  imports: [PrismaModule, ImageModule],
  providers: [ArtistRepository, ArtistService],
  exports: [ArtistService],
})
export class ArtistModule {}
