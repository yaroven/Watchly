import { notFound } from "next/navigation";
import { ApiError } from "./api-error";

const MISSING_STATUSES = [400, 404];

export const isMissing = (error: unknown): boolean =>
  error instanceof ApiError && error.statusCode !== undefined && MISSING_STATUSES.includes(error.statusCode);

export function notFoundIfMissing(error: unknown): never {
  if (isMissing(error)) notFound();
  throw error;
}
