import { Module } from "@nestjs/common";
import { GenreRepository } from "../../repositories/genre.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { GenreService } from "./genre.service";

@Module({
  imports: [PrismaModule],
  providers: [GenreRepository, GenreService],
  exports: [GenreService],
})
export class GenreModule {}
