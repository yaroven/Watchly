import { TranslationLocale } from "@common/locale.const";

export type CharacterTranslations = Partial<Record<TranslationLocale, string>>;

export interface CastCreditInput {
  artistId: string;
  character?: string;
  characterTranslations?: CharacterTranslations;
  order?: number;
}

export type OrderedCastCredit = CastCreditInput & { order: number };
