import { Email } from "@models/email.model";
import { ApiProperty } from "@nestjs/swagger";
import { EmailStatus, EmailType } from "@prisma/client";

export class EmailResponseDto implements Email {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty({ format: "uuid" })
  userId: string;

  @ApiProperty({ enum: EmailType })
  type: EmailType;

  @ApiProperty()
  locale: string;

  @ApiProperty({ enum: EmailStatus })
  status: EmailStatus;

  @ApiProperty()
  attempts: number;

  @ApiProperty({ type: String, nullable: true })
  lastError: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ description: "Past this moment an unsent email is dropped as EXPIRED" })
  expiresAt: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: "When the provider accepted it, which is not proof of delivery",
  })
  sentAt: Date | null;
}
