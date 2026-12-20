import type { ArtistFilmographyItemResponseView } from "@app/endpoints/artists/artists.service";
import { ApiProperty } from "@nestjs/swagger";

export class ArtistFilmographyItemDto implements ArtistFilmographyItemResponseView {
  @ApiProperty({ format: "uuid" })
  titleId: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: String, nullable: true })
  posterUrl: string | null;

  @ApiProperty({ type: String, nullable: true })
  character: string | null;
}
