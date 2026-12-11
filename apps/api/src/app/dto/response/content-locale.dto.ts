import { SUPPORTED_LOCALES, type Locale } from "@common/i18n/locale.const";
import { ContentLocaleView } from "@common/i18n/localize.util";
import { ApiProperty } from "@nestjs/swagger";

export class ContentLocaleDto implements ContentLocaleView {
  @ApiProperty({ enum: SUPPORTED_LOCALES, description: "The language this entity's text is in" })
  locale: Locale;

  @ApiProperty({
    description:
      "True when the request asked for another language that this entity has no translation in",
  })
  fallback: boolean;
}
