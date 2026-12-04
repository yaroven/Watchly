import { Prisma } from "@prisma/client";
import { isTranslationLocale } from "../../../common/locale.const";
import { CharacterTranslations } from "../title-cast.types";

export const readCharacterTranslations = (
  value: Prisma.JsonValue | null,
): CharacterTranslations => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const translations: CharacterTranslations = {};
  for (const [locale, name] of Object.entries(value)) {
    if (isTranslationLocale(locale) && typeof name === "string" && name.length > 0) {
      translations[locale] = name;
    }
  }
  return translations;
};
