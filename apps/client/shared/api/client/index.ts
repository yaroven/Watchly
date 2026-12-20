import createApiWrapper from "@shared/api/client/createApiWrapper";
import { createBaseAxiosClient } from "@shared/api/client/createBaseClient";

const baseURL =
  typeof window === "undefined"
    ? process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_BACKEND_API_URL
    : process.env.NEXT_PUBLIC_BACKEND_API_URL;

export const { api, createOperation } = createApiWrapper((config) => createBaseAxiosClient(baseURL, config));
