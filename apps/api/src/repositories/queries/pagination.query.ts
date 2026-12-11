import { FilterRule } from "@common/pagination/filter-rule.enum";
import { Filter, Sorting } from "@common/pagination/pagination.types";

export function buildOrderBy(sort?: Sorting): Record<string, "asc" | "desc"> | undefined {
  return sort ? { [sort.property]: sort.direction } : undefined;
}

export function buildWhere(filters: Filter[]): Record<string, unknown> {
  const where: Record<string, unknown> = {};

  for (const { property, rule, value } of filters) {
    where[property] = {
      [FilterRule.EQ]: value,
      [FilterRule.NEQ]: { not: value },
      [FilterRule.GT]: { gt: value },
      [FilterRule.GTE]: { gte: value },
      [FilterRule.LT]: { lt: value },
      [FilterRule.LTE]: { lte: value },
      [FilterRule.LIKE]: { contains: value, mode: "insensitive" },
      [FilterRule.IN]: { in: value.split(",") },
      [FilterRule.ISNULL]: value === "true" ? null : { not: null },
    }[rule];
  }

  return where;
}

interface PaginatableDelegate {
  findMany(args: any): Promise<any>;
  count(args: any): Promise<number>;
}

interface PaginateArgs<TWhere, TOrderBy, TExtra> {
  where?: TWhere;
  orderBy?: TOrderBy;
  page?: number;
  limit?: number;
  extra?: TExtra;
}

export async function paginate<
  TResult,
  TWhere = unknown,
  TOrderBy = unknown,
  TExtra extends object = object,
>(
  delegate: PaginatableDelegate,
  { where, orderBy, page = 1, limit = 10, extra }: PaginateArgs<TWhere, TOrderBy, TExtra>,
): Promise<{ items: TResult[]; totalCount: number }> {
  const [items, totalCount] = await Promise.all([
    delegate.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      ...extra,
    }) as Promise<TResult[]>,
    delegate.count({ where }),
  ]);

  return { items, totalCount };
}
