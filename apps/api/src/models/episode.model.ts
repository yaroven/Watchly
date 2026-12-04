import { TranscodingStatus } from "@prisma/client";
import { Locale } from "../common/locale.const";
import { ContentLocaleView, localize, translationFor } from "../common/utils/localize.util";
import type { EpisodeWithTranslations } from "../services/episode/episode.types";

export class Episode {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly number: number;
  readonly name: string;
  readonly description: string;
  readonly seasonId: string;
  readonly transcodingStatus: TranscodingStatus;
  readonly content: ContentLocaleView;

  constructor(row: EpisodeWithTranslations, locale: Locale) {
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
    this.seasonId = row.seasonId;
    this.transcodingStatus = row.transcodingStatus;
    this.content = content;
  }
}
