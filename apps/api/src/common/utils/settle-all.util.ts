import pSettle from "p-settle";

const DEFAULT_CONCURRENCY = 8;

export async function settleAll<T>(
  items: T[],
  fn: (item: T) => Promise<unknown>,
  concurrency: number = DEFAULT_CONCURRENCY,
): Promise<void> {
  await pSettle(
    items.map((item) => () => fn(item)),
    { concurrency },
  );
}
