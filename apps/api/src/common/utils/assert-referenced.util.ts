import { BadRequestException } from "@nestjs/common";

export default function assertReferenced(missing: string[], label: string): void {
  if (missing.length === 0) return;

  throw new BadRequestException(`${label} not found: ${missing.join(", ")}`);
}
