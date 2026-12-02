import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { SeasonService } from "./season.service";

@Module({
  imports: [PrismaModule],
  providers: [SeasonService],
  exports: [SeasonService],
})
export class SeasonModule {}
