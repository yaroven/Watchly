import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { ArtistResponseView } from "../../artists.service";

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
