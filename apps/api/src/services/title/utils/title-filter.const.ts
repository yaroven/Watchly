export const TITLE_SCALAR_FILTERS = [
  "name",
  "type",
  "transcodingStatus",
  "ageRating",
  "country",
  "language",
  "director",
  "network",
] as const;

export const TITLE_RELATION_FILTERS = ["genres"] as const;

export type TitleRelationFilter = (typeof TITLE_RELATION_FILTERS)[number];

export const TITLE_FILTERABLE: string[] = [...TITLE_SCALAR_FILTERS, ...TITLE_RELATION_FILTERS];
