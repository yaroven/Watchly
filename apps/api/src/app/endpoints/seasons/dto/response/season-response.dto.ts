import { ContentLocaleDto } from "@app/dto/response/content-locale.dto";
import type { SeasonResponseView } from "@app/endpoints/seasons/seasons.service";
import { ApiProperty } from "@nestjs/swagger";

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

  @ApiProperty({ type: String, nullable: true })
  posterUrl: string | null;

  @ApiProperty({ format: "uuid" })
  titleId: string;

  @ApiProperty({
    type: ContentLocaleDto,
    description: "The language `name` and `description` are in",
  })
  content: ContentLocaleDto;
}
