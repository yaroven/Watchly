import { BadRequestException } from "@nestjs/common";

interface ReferencedDelegate {
  findMany(args: any): Promise<{ id: string }[]>;
}

export default async function assertReferenced(
  delegate: ReferencedDelegate,
  ids: string[] | undefined,
  label: string,
): Promise<void> {
  if (!ids?.length) return;

  const wanted = [...new Set(ids)];
  const found = await delegate.findMany({
    where: { id: { in: wanted } },
    select: { id: true },
  });

  if (found.length === wanted.length) return;

  const known = new Set(found.map((row) => row.id));
  const missing = wanted.filter((id) => !known.has(id));

  throw new BadRequestException(`${label} not found: ${missing.join(", ")}`);
}
