import { Prisma, ReactionType } from "@prisma/client";

export type ArcForeignKey = Extract<Prisma.ReactionScalarFieldEnum, "titleId" | "commentId">;

export type ReactionTarget = { titleId: string } | { commentId: string };

export type Vote = ReactionType | null;

export type ReactionCounter = "likes" | "dislikes";

export type ReactionCounts = Record<ReactionCounter, number>;
