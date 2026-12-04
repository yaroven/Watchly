import { Module } from "@nestjs/common";
import { TitleCastRepository } from "../../repositories/title-cast.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { TitleCastService } from "./title-cast.service";

@Module({
  imports: [PrismaModule],
  providers: [TitleCastRepository, TitleCastService],
  exports: [TitleCastService],
})
export class TitleCastModule {}
