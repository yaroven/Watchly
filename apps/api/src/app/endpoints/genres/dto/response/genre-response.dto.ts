import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Genre } from "../../../../../models/genre.model";
import { ContentLocaleDto } from "../../../../dto/response/content-locale.dto";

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
