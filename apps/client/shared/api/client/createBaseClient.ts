import attachAuth from "@shared/api/client/attachAuth";
import attachErrorMapping from "@shared/api/client/attachErrorMapping";
import attachLocale from "@shared/api/client/attachLocale";
import axios, { AxiosInstance, CreateAxiosDefaults } from "axios";

export type ApiRequestFn<Args extends unknown[], T> = (client: AxiosInstance, ...args: Args) => Promise<T>;

export type ClientFactory = (config?: CreateAxiosDefaults) => AxiosInstance;

export function createBaseAxiosClient(baseURL: string | undefined, config: CreateAxiosDefaults = {}): AxiosInstance {
  const { headers, ...rest } = config;
  const api = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 20_000,
    ...rest,
    headers: { "Content-Type": "application/json", ...headers },
  });

  attachAuth(api);
  attachErrorMapping(api);
  attachLocale(api);
  return api;
}
