import type { ArtistFilmographyItemResponseView } from "@app/endpoints/artists/artists.service";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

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
