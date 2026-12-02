import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { ArtistFilmographyItemResponseView } from "../../artists.service";

export class ArtistFilmographyItemDto implements ArtistFilmographyItemResponseView {
  @ApiProperty({ format: "uuid" })
  titleId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  posterUrl: string | null;

  @ApiPropertyOptional()
  character: string | null;
}
