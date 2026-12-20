import type { ArtistResponseView } from "@app/endpoints/artists/artists.service";
import { ApiProperty } from "@nestjs/swagger";

export class ArtistResponseDto implements ArtistResponseView {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: String, nullable: true })
  photoUrl: string | null;
}
