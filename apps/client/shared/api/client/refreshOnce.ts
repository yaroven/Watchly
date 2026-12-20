import refreshAccessToken from "@shared/api/client/refreshAccessToken";
import { AxiosInstance } from "axios";

let refreshPromise: Promise<string> | null = null;

export default function refreshOnce(api: AxiosInstance): Promise<string> {
  refreshPromise ??= refreshAccessToken(api).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export async function pendingRefresh(): Promise<void> {
  await refreshPromise?.catch(() => undefined);
}

export function __resetRefreshForTests() {
  refreshPromise = null;
}
