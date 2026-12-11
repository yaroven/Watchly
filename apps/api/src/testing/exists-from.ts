interface RowLookup {
  findUnique(args: { where: { id: string }; select: { id: true } }): Promise<unknown>;
}

export const existsFrom = (lookup: RowLookup) => ({
  exists: async (id: string): Promise<boolean> =>
    (await lookup.findUnique({ where: { id }, select: { id: true } })) !== null,
});
