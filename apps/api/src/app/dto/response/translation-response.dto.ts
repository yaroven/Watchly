import { TRANSLATION_LOCALES, type TranslationLocale } from "@common/i18n/locale.const";
import {
  NameDescriptionTranslation,
  NameTranslation,
  TranslationView,
} from "@common/i18n/translation.types";
import { ApiProperty } from "@nestjs/swagger";

export class NameDescriptionTranslationResponseDto implements TranslationView<NameDescriptionTranslation> {
  @ApiProperty({ enum: TRANSLATION_LOCALES })
  locale: TranslationLocale;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;
}

export class GenreTranslationResponseDto implements TranslationView<NameTranslation> {
  @ApiProperty({ enum: TRANSLATION_LOCALES })
  locale: TranslationLocale;

  @ApiProperty()
  name: string;
}
