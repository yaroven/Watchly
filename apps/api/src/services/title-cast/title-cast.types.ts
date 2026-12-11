import { TranslationLocale } from "@common/i18n/locale.const";

export type CharacterTranslations = Partial<Record<TranslationLocale, string>>;

export interface CastCreditInput {
  artistId: string;
  character?: string;
  characterTranslations?: CharacterTranslations;
  order?: number;
}

export type OrderedCastCredit = CastCreditInput & { order: number };
