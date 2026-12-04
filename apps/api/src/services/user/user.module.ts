import { Module } from "@nestjs/common";
import { UserRepository } from "../../repositories/user.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { UserService } from "./user.service";

@Module({
  imports: [PrismaModule],
  providers: [UserRepository, UserService],
  exports: [UserService],
})
export class UserModule {}
