import { ApiError, toApiError } from "@shared/api/api-error";
import { AxiosInstance } from "axios";

export default function attachErrorMapping(api: AxiosInstance) {
  api.interceptors.response.use(undefined, (error) => {
    if (error instanceof ApiError) return Promise.reject(error);
    const apiError = toApiError(error);
    console.error("[API Error]", apiError.details || apiError.message);
    return Promise.reject(apiError);
  });
  return api;
}
