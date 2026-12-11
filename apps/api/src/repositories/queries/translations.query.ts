import { BASE_LOCALE, Locale } from "@common/i18n/locale.const";

export type TranslationsInclude = { translations?: { where: { locale: Locale } } };

export function translationsInclude(locale: Locale): TranslationsInclude {
  return locale === BASE_LOCALE ? {} : { translations: { where: { locale } } };
}

export function translationsQuery(locale: Locale): { include?: TranslationsInclude } {
  return locale === BASE_LOCALE ? {} : { include: translationsInclude(locale) };
}
