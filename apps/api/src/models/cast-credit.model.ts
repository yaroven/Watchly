import { Artist as PrismaArtist, CastCredit as PrismaCastCredit } from "@prisma/client";
import { Locale } from "../common/locale.const";
import { ContentLocaleView, localize } from "../common/utils/localize.util";
import type { CharacterTranslations } from "../services/title-cast/title-cast.types";
import { readCharacterTranslations } from "../services/title-cast/utils/character-translations.util";
import { Artist } from "./artist.model";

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
