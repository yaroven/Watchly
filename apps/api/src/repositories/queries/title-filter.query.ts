import { FilterRule } from "@common/pagination/filter-rule.enum";
import { Filter } from "@common/pagination/pagination.types";
import { buildWhere } from "@common/pagination/prisma-query.util";
import { Prisma } from "@prisma/client";
import { TitleRelationFilter } from "@services/title/utils/title-filter.const";

type TitleSpecification = (filters: Filter[]) => Prisma.TitleWhereInput;

const idsOf = (filters: Filter[]): string[] =>
  filters.flatMap((filter) =>
    filter.rule === FilterRule.IN ? filter.value.split(",") : [filter.value],
  );

const RELATION_FILTERS: Record<TitleRelationFilter, TitleSpecification> = {
  genres: (filters) => ({ genres: { some: { id: { in: idsOf(filters) } } } }),
};

export function buildTitleWhere(filters: Filter[]): Prisma.TitleWhereInput {
  const scalar: Filter[] = [];
  const relational = new Map<string, Filter[]>();

  for (const filter of filters) {
    if (Object.hasOwn(RELATION_FILTERS, filter.property)) {
      relational.set(filter.property, [...(relational.get(filter.property) ?? []), filter]);
      continue;
    }

    scalar.push(filter);
  }

  const where = buildWhere(scalar) as Prisma.TitleWhereInput;

  for (const [property, group] of relational) {
    Object.assign(where, RELATION_FILTERS[property as TitleRelationFilter](group));
  }

  return where;
}
