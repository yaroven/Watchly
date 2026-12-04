import { Prisma } from "@prisma/client";

const episodeQuery = {
  detailed: () => ({ season: { include: { title: true } } }) satisfies Prisma.EpisodeInclude,
};

export default episodeQuery;
