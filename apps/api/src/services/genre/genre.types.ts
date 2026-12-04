import { GenreTranslation, Genre as PrismaGenre } from "@prisma/client";

export interface GenreInput {
  name: string;
}

export type GenreWithTranslations = PrismaGenre & {
  translations?: GenreTranslation[];
  _count?: { titles: number };
};
