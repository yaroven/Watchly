import { Module } from "@nestjs/common";
import { AuthModule } from "../../../services/auth/auth.module";
import { ImageModule } from "../../../services/image/image.module";
import { AuthEndpointService } from "./auth-endpoint.service";
import { AuthController } from "./auth.controller";

@Module({
  imports: [AuthModule, ImageModule],
  controllers: [AuthController],
  providers: [AuthEndpointService],
})
export class AuthEndpointModule {}
