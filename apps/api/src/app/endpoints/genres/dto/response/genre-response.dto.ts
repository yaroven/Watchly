import { ContentLocaleDto } from "@app/dto/response/content-locale.dto";
import { Genre } from "@models/genre.model";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class GenreResponseDto implements Genre {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ description: "Only present when the query counted it" })
  titleCount?: number;

  @ApiProperty({ type: ContentLocaleDto })
  content: ContentLocaleDto;
}
