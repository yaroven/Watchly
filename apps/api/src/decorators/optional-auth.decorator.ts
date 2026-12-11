import { OptionalJwtAuthGuard } from "@guards/optional-jwt-auth.guard";
import { applyDecorators, UseGuards } from "@nestjs/common";

export const OptionalAuth = () => applyDecorators(UseGuards(OptionalJwtAuthGuard));
