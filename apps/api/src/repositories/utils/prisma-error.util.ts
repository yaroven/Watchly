import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

export type PrismaErrorCode = "P2002" | "P2003" | "P2025";

export const isPrismaError = (
  error: unknown,
  code: PrismaErrorCode,
): error is Prisma.PrismaClientKnownRequestError =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

export async function rejectDuplicate<T>(write: () => Promise<T>, message: string): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (isPrismaError(error, "P2002")) throw new BadRequestException(message);
    throw error;
  }
}
