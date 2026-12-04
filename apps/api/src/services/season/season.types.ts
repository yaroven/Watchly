import { Season as PrismaSeason, SeasonTranslation } from "@prisma/client";

export interface SeasonInput {
  number: number;
  name: string;
  description: string;
  titleId: string;
}

export type SeasonWithTranslations = PrismaSeason & { translations?: SeasonTranslation[] };

export interface SeasonAssets {
  id: string;
  titleId: string;
  posterKey: string | null;
  episodes: { id: string }[];
}
