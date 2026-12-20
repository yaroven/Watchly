import { routing } from "@shared/i18n/routing";
import { type ContentLocaleInfo, TRANSLATION_LOCALES } from "@shared/lib/content-locale";
import { z } from "zod";

export const apiDateSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const contentLocaleSchema: z.ZodType<ContentLocaleInfo> = z.object({
  locale: z.enum(routing.locales),
  fallback: z.boolean(),
});

export const translationLocaleSchema = z.enum(TRANSLATION_LOCALES);

export const pageSchema = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item), totalCount: z.number() });

export const nameTranslationSchema = z.object({ locale: translationLocaleSchema, name: z.string() });

export const nameDescriptionTranslationSchema = nameTranslationSchema.extend({ description: z.string() });

export const streamUrlSchema = z.object({ url: z.string() });

export const imageUploadUrlSchema = z.object({ uploadUrl: z.string(), rawKey: z.string() });

export const multipartUploadSchema = z.object({
  uploadId: z.string(),
  partSize: z.number(),
  parts: z.array(z.object({ partNumber: z.number(), url: z.string() })),
});
