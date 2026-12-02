import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ContentLocaleDto } from "../../../../dto/response/content-locale.dto";
import type { SeasonResponseView } from "../../seasons.service";

export class SeasonResponseDto implements SeasonResponseView {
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

  @ApiPropertyOptional()
  posterUrl: string | null;

  @ApiProperty({ format: "uuid" })
  titleId: string;

  @ApiProperty({
    type: ContentLocaleDto,
    description: "The language `name` and `description` are in",
  })
  content: ContentLocaleDto;
}
