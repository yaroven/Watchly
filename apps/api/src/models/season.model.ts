import { Locale } from "../common/locale.const";
import { ContentLocaleView, localize, translationFor } from "../common/utils/localize.util";
import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";
import type { SeasonWithTranslations } from "../services/season/season.types";

export type PublicSeason = WithPublicUrl<Season, "poster">;

export class Season implements PresentsPublicUrls<PublicSeason> {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly number: number;
  readonly name: string;
  readonly description: string;
  readonly posterKey: string | null;
  readonly titleId: string;
  readonly content: ContentLocaleView;

  constructor(row: SeasonWithTranslations, locale: Locale) {
    const translation = translationFor(row.translations, locale);
    const { fields, content } = localize(
      { name: row.name, description: row.description },
      translation && { name: translation.name, description: translation.description },
      locale,
    );

    this.id = row.id;
    this.createdAt = row.createdAt;
    this.updatedAt = row.updatedAt;
    this.number = row.number;
    this.name = fields.name;
    this.description = fields.description;
    this.posterKey = row.posterKey;
    this.titleId = row.titleId;
    this.content = content;
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicSeason {
    return withPublicUrl<Season, "poster">(this, "poster", toUrl);
  }
}
