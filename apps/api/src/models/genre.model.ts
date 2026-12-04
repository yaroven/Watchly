import { Locale } from "../common/locale.const";
import { ContentLocaleView, localize, translationFor } from "../common/utils/localize.util";
import type { GenreWithTranslations } from "../services/genre/genre.types";

export class Genre {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly name: string;
  readonly titleCount?: number;
  readonly content: ContentLocaleView;

  constructor(row: GenreWithTranslations, locale: Locale) {
    const translation = translationFor(row.translations, locale);
    const { fields, content } = localize(
      { name: row.name },
      translation && { name: translation.name },
      locale,
    );

    this.id = row.id;
    this.createdAt = row.createdAt;
    this.updatedAt = row.updatedAt;
    this.name = fields.name;
    this.titleCount = row._count?.titles;
    this.content = content;
  }
}
