import createApiWrapper from "@shared/api/client/createApiWrapper";
import { createBaseAxiosClient } from "@shared/api/client/createBaseClient";
import { BACKEND_API_URL } from "@shared/lib/env";

const baseURL = typeof window === "undefined" ? process.env.BACKEND_API_URL || BACKEND_API_URL : BACKEND_API_URL;

export const { api, createOperation } = createApiWrapper((config) => createBaseAxiosClient(baseURL, config));
