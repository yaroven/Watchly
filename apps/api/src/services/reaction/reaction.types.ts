import { Prisma } from "@prisma/client";

export type ArcForeignKey = Extract<Prisma.ReactionScalarFieldEnum, "titleId" | "commentId">;

export type ReactionTarget = { titleId: string } | { commentId: string };
