import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsDate, isISO8601 } from "class-validator";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const WITH_OFFSET = /T.*(Z|[+-]\d{2}:?\d{2})$/;

export const isAbsoluteIsoDate = (value: string): boolean =>
  isISO8601(value, { strict: true }) && (DATE_ONLY.test(value) || WITH_OFFSET.test(value));

export function IsIsoDate() {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === "string" && isAbsoluteIsoDate(value) ? new Date(value) : value,
    ),
    IsDate({
      message:
        "$property must be an ISO 8601 date (2026-01-01) or a date-time with an offset (2026-01-01T10:00:00Z)",
    }),
  );
}
