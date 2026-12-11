import { ApiProperty } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { UserUpdate } from "@services/user/user.types";
import { IsEnum } from "class-validator";

export class UpdateUserRoleDto implements UserUpdate {
  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;
}
