import type { ArtistResponseView } from "@app/endpoints/artists/artists.service";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ArtistResponseDto implements ArtistResponseView {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  photoUrl: string | null;
}
