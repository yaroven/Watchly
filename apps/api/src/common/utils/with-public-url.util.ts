export type ToPublicUrl = (key: string | null | undefined) => string | null;

export type Fields<T> = {
  [K in keyof T as T[K] extends (...args: never[]) => unknown ? never : K]: T[K];
};

export type WithPublicUrl<T, P extends string> = Omit<Fields<T>, `${P}Key`> & {
  readonly [K in `${P}Url`]: string | null;
};

export interface PresentsPublicUrls<R> {
  withPublicUrls(toUrl: ToPublicUrl): R;
}

export const withPublicUrl = <T extends Record<`${P}Key`, string | null>, P extends string>(
  model: T,
  prefix: P,
  toUrl: ToPublicUrl,
): WithPublicUrl<T, P> => {
  const { [`${prefix}Key`]: key, ...fields } = model as Record<string, unknown>;

  return { ...fields, [`${prefix}Url`]: toUrl(key as string | null) } as WithPublicUrl<T, P>;
};
