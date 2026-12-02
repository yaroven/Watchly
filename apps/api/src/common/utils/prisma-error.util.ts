import { Prisma } from "@prisma/client";

export type PrismaErrorCode = "P2002" | "P2003" | "P2025";

export const isPrismaError = (
  error: unknown,
  code: PrismaErrorCode,
): error is Prisma.PrismaClientKnownRequestError =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
