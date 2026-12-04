import { JwtAuthGuard } from "@guards/jwt-auth.guard";
import { applyDecorators, UseGuards } from "@nestjs/common";

export const Auth = () => applyDecorators(UseGuards(JwtAuthGuard));
