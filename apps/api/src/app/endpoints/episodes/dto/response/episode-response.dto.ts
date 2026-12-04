import { ContentLocaleDto } from "@app/dto/response/content-locale.dto";
import { Episode } from "@models/episode.model";
import { ApiProperty } from "@nestjs/swagger";
import { TranscodingStatus } from "@prisma/client";

export class EpisodeResponseDto implements Episode {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  number: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ format: "uuid" })
  seasonId: string;

  @ApiProperty({ enum: TranscodingStatus })
  transcodingStatus: TranscodingStatus;

  @ApiProperty({
    type: ContentLocaleDto,
    description: "The language `name` and `description` are in",
  })
  content: ContentLocaleDto;
}
