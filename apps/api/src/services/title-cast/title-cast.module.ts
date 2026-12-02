import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { TitleCastService } from "./title-cast.service";

@Module({
  imports: [PrismaModule],
  providers: [TitleCastService],
  exports: [TitleCastService],
})
export class TitleCastModule {}
