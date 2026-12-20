export function requireInProduction(value: string | undefined, envVar: string, devDefault: string): string {
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
  return devDefault;
}

export const APP_URL = requireInProduction(process.env.NEXT_PUBLIC_APP_URL, "NEXT_PUBLIC_APP_URL", "http://localhost:4000");

export const BACKEND_API_URL = requireInProduction(
  process.env.NEXT_PUBLIC_BACKEND_API_URL,
  "NEXT_PUBLIC_BACKEND_API_URL",
  "http://localhost:3000",
);
