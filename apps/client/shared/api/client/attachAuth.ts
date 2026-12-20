import { SessionUnusableError, toApiError } from "@shared/api/api-error";
import formatBearerToken from "@shared/api/client/formatBearerToken";
import refreshOnce from "@shared/api/client/refreshOnce";
import { authStore } from "@shared/lib/auth-store";
import { localizedLoginUrl } from "@shared/lib/login-redirect";
import { AxiosError, AxiosInstance, type InternalAxiosRequestConfig } from "axios";

type TrackedConfig = InternalAxiosRequestConfig & { _retry?: boolean; _isRefreshCall?: boolean; _sessionAuth?: boolean };

export default function attachAuth(api: AxiosInstance) {
  api.interceptors.request.use((config: TrackedConfig) => {
    if (typeof window === "undefined" || config.headers.has("Authorization")) return config;
    config._sessionAuth = true;
    const token = authStore.getState().token;
    if (token) config.headers.Authorization = formatBearerToken(token);
    return config;
  });

  api.interceptors.response.use(undefined, async (error) => {
    const originalRequest = error.config as TrackedConfig | undefined;

    if (!originalRequest || !shouldRefresh(error, originalRequest)) return Promise.reject(error);

    originalRequest._retry = true;

    try {
      const accessToken = await refreshOnce(api);
      originalRequest.headers.Authorization = formatBearerToken(accessToken);
      return api(originalRequest);
    } catch (refreshError) {
      handleRefreshFailure(refreshError);
      return Promise.reject(refreshError);
    }
  });
  return api;
}

function shouldRefresh(error: AxiosError, originalRequest: TrackedConfig) {
  return error.response?.status === 401 && !!originalRequest._sessionAuth && !originalRequest._retry && !originalRequest._isRefreshCall;
}

function isSessionRejection(error: unknown) {
  return error instanceof SessionUnusableError || toApiError(error).statusCode === 401;
}

function handleRefreshFailure(error: unknown) {
  if (!isSessionRejection(error)) return;
  console.error("[auth] Session ended after a 401 retry; redirecting to login");
  authStore.getState().clear();

  if (typeof window === "undefined") return;

  const { pathname = "/", search = "" } = window.location;
  window.location.href = localizedLoginUrl(`${pathname}${search}`);
}
