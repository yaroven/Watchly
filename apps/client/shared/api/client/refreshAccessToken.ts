import Role from "@/types/role";
import { SessionUnusableError } from "@shared/api/api-error";
import { authStore } from "@shared/lib/auth-store";
import { identityFrom } from "@shared/lib/session";
import { AxiosInstance, type InternalAxiosRequestConfig } from "axios";

const REFRESH_PATH = "/auth/refresh";

type TrackedConfig = InternalAxiosRequestConfig & { _retry?: boolean; _isRefreshCall?: boolean };

export default async function refreshAccessToken(api: AxiosInstance): Promise<string> {
  const { data } = await api.post<{ accessToken: string; userId?: string; role?: Role }>(REFRESH_PATH, undefined, {
    _isRefreshCall: true,
  } as TrackedConfig);

  const identity = identityFrom(data);
  if (!identity) {
    throw new SessionUnusableError("/auth/refresh returned no identity this client can use");
  }

  authStore.getState().setSession({ token: data.accessToken, ...identity });

  return data.accessToken;
}
