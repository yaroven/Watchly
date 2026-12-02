import { Module } from "@nestjs/common";
import { ImageModule } from "../../../services/image/image.module";
import { PrismaModule } from "../../../services/prisma/prisma.module";
import { UserModule } from "../../../services/user/user.module";
import { UserExistsPipe } from "../../../services/user/utils/user-exists.pipe";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
  imports: [UserModule, PrismaModule, ImageModule],
  controllers: [UsersController],
  providers: [UsersService, UserExistsPipe],
})
export class UsersModule {}
