import { Prisma } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { ReactionTarget } from "@services/reaction/reaction.types";
import { arcOf, subjectIdOf } from "@services/reaction/utils/reaction-target.util";

export type SubjectClient = Pick<PrismaService, "title" | "comment">;

export interface SubjectWithCounters {
  counters: { likes: number; dislikes: number; commentCount: number } | null;
}

const COUNTERS_SELECT = {
  counters: { select: { likes: true, dislikes: true, commentCount: true } },
} as const;

const idsAfter = (after: string | undefined, take: number) => ({
  where: after ? { id: { gt: after } } : undefined,
  orderBy: { id: "asc" as const },
  take,
  select: { id: true },
});

interface ArcQueries {
  whereUnique: (subjectId: string, userId: string) => Prisma.ReactionWhereUniqueInput;
  withCounters: (client: SubjectClient, subjectId: string) => Promise<SubjectWithCounters | null>;
  idsAfter: (
    client: SubjectClient,
    after: string | undefined,
    take: number,
  ) => Promise<{ id: string }[]>;
}

const ARC_QUERIES: Record<ReactionArc, ArcQueries> = {
  [ReactionArc.TITLE]: {
    whereUnique: (titleId, userId) => ({ titleId_userId: { titleId, userId } }),
    withCounters: (client, id) =>
      client.title.findUnique({ where: { id }, select: COUNTERS_SELECT }),
    idsAfter: (client, after, take) => client.title.findMany(idsAfter(after, take)),
  },
  [ReactionArc.COMMENT]: {
    whereUnique: (commentId, userId) => ({ commentId_userId: { commentId, userId } }),
    withCounters: (client, id) =>
      client.comment.findUnique({ where: { id }, select: COUNTERS_SELECT }),
    idsAfter: (client, after, take) => client.comment.findMany(idsAfter(after, take)),
  },
};

const reactionQuery = {
  whereUnique: (target: ReactionTarget, userId: string): Prisma.ReactionWhereUniqueInput =>
    ARC_QUERIES[arcOf(target)].whereUnique(subjectIdOf(target), userId),

  subjectWithCounters: (
    client: SubjectClient,
    target: ReactionTarget,
  ): Promise<SubjectWithCounters | null> =>
    ARC_QUERIES[arcOf(target)].withCounters(client, subjectIdOf(target)),

  subjectIdsAfter: async (
    client: SubjectClient,
    arc: ReactionArc,
    after: string | undefined,
    take: number,
  ): Promise<string[]> =>
    (await ARC_QUERIES[arc].idsAfter(client, after, take)).map(({ id }) => id),
};

export default reactionQuery;
