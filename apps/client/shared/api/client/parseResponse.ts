import { InvalidResponseError } from "@shared/api/api-error";
import type { AxiosResponse } from "axios";
import type { z } from "zod";

export default function parseResponse<S extends z.ZodType>(schema: S, response: AxiosResponse<unknown>): z.output<S> {
  const result = schema.safeParse(response.data);
  if (result.success) return result.data;

  const issues = result.error.issues.map(({ path, message }) => `${path.join(".") || "(root)"}: ${message}`);
  console.error("[API Error] Unexpected response shape", { method: response.config.method, url: response.config.url, issues });
  throw new InvalidResponseError(issues);
}
