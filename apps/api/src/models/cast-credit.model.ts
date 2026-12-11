import { Locale } from "@common/i18n/locale.const";
import { isTranslationLocale } from "@common/i18n/locale.util";
import { ContentLocaleView, localize } from "@common/i18n/localize.util";
import { Prisma, Artist as PrismaArtist, CastCredit as PrismaCastCredit } from "@prisma/client";
import type { CharacterTranslations } from "@services/title-cast/title-cast.types";
import { Artist } from "./artist.model";

const readCharacterTranslations = (value: Prisma.JsonValue | null): CharacterTranslations => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const translations: CharacterTranslations = {};
  for (const [locale, name] of Object.entries(value)) {
    if (isTranslationLocale(locale) && typeof name === "string" && name.length > 0) {
      translations[locale] = name;
    }
  }
  return translations;
};

export class CastCredit {
  readonly id: string;
  readonly character: string | null;
  readonly characterTranslations: CharacterTranslations;
  readonly order: number;
  readonly artist: Artist;
  readonly content: ContentLocaleView;

  constructor(row: PrismaCastCredit & { artist: PrismaArtist }, locale: Locale) {
    const characterTranslations = readCharacterTranslations(row.characterTranslations);
    const translated = locale === "en" ? undefined : characterTranslations[locale];
    const { fields, content } = localize(
      { character: row.character },
      translated === undefined ? undefined : { character: translated },
      locale,
    );

    this.id = row.id;
    this.character = fields.character;
    this.characterTranslations = characterTranslations;
    this.order = row.order;
    this.artist = new Artist(row.artist);
    this.content = content;
  }
}
