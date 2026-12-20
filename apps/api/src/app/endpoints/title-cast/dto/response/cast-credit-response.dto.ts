import { ContentLocaleDto } from "@app/dto/response/content-locale.dto";
import { ArtistResponseDto } from "@app/endpoints/artists/dto/response/artist-response.dto";
import type { CastCreditResponseView } from "@app/endpoints/title-cast/title-cast-endpoint.service";
import { ApiProperty } from "@nestjs/swagger";
import { CharacterTranslationsDto } from "../request/set-title-cast.dto";

export class CastCreditResponseDto implements CastCreditResponseView {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "In the requested language where translated, English otherwise",
  })
  character: string | null;

  @ApiProperty({
    type: CharacterTranslationsDto,
    description: "Every stored translation of the character, whatever the request language",
  })
  characterTranslations: CharacterTranslationsDto;

  @ApiProperty()
  order: number;

  @ApiProperty({ type: ArtistResponseDto })
  artist: ArtistResponseDto;

  @ApiProperty({ type: ContentLocaleDto, description: "The language `character` is in" })
  content: ContentLocaleDto;
}
