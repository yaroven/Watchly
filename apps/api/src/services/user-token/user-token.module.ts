import { Module } from "@nestjs/common";
import { UserTokenRepository } from "@repositories/user-token.repository";
import { PrismaModule } from "@services/prisma/prisma.module";
import { UserTokenService } from "./user-token.service";

@Module({
  imports: [PrismaModule],
  providers: [UserTokenRepository, UserTokenService],
  exports: [UserTokenService],
})
export class UserTokenModule {}
