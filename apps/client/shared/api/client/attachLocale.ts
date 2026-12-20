import { resolveRequestLocale } from "@shared/lib/request-locale";
import { AxiosInstance } from "axios";

export default function attachLocale(api: AxiosInstance) {
  api.interceptors.request.use(async (config) => {
    if (config.headers.has("Accept-Language")) return config;
    const locale = await resolveRequestLocale();
    if (locale) config.headers["Accept-Language"] = locale;
    return config;
  });
  return api;
}
