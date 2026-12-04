interface ReferencedDelegate {
  findMany(args: any): Promise<{ id: string }[]>;
}

export default async function findMissingIds(
  delegate: ReferencedDelegate,
  ids: string[] | undefined,
): Promise<string[]> {
  if (!ids?.length) return [];

  const wanted = [...new Set(ids)];
  const found = await delegate.findMany({
    where: { id: { in: wanted } },
    select: { id: true },
  });

  const known = new Set(found.map((row) => row.id));
  return wanted.filter((id) => !known.has(id));
}
