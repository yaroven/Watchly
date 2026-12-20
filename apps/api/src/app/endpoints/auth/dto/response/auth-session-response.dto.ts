import { ApiProperty } from "@nestjs/swagger";
import { Role } from "@prisma/client";

export class AuthSessionResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ format: "uuid" })
  userId: string;

  @ApiProperty({ enum: Role })
  role: Role;
}
