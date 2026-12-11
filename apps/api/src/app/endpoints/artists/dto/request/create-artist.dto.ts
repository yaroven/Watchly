import { ApiProperty } from "@nestjs/swagger";
import { ArtistInput } from "@services/artist/artist.types";
import { IsString, MaxLength } from "class-validator";

export class CreateArtistDto implements ArtistInput {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @MaxLength(255)
  name: string;
}
