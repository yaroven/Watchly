import { Locale } from "@common/i18n/locale.const";
import { PageQuery } from "@common/pagination/pagination.types";
import { Prisma } from "@prisma/client";
import titleQuery from "./title.query";

const watchlistQuery = {
  forViewer: (userId: string) =>
    ({ userId, title: { is: {} } }) satisfies Prisma.WatchlistItemWhereInput,

  titlesPage: (userId: string, { page = 1, limit = 10 }: PageQuery, locale: Locale) =>
    ({
      where: watchlistQuery.forViewer(userId),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: { title: { include: titleQuery.withEngagement(userId, locale) } },
    }) satisfies Prisma.WatchlistItemFindManyArgs,
};

export default watchlistQuery;
