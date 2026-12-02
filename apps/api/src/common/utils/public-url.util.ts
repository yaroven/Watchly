export type ToPublicUrl = (key: string | null | undefined) => string | null;

export type PublicUrl<V, K extends keyof V, U extends string> = Omit<V, K> &
  Record<U, string | null>;

export function withPublicUrl<
  V extends { [P in K]: string | null },
  K extends keyof V,
  U extends string,
>(view: V, keyField: K, urlField: U, toUrl: ToPublicUrl): PublicUrl<V, K, U> {
  const { [keyField]: key, ...rest } = view;

  return { ...rest, [urlField]: toUrl(key) } as PublicUrl<V, K, U>;
}
