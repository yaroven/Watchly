import { api } from "@shared/api/client";
import refreshOnce from "@shared/api/client/refreshOnce";
import { authStore } from "@shared/lib/auth-store";

export default async function restoreSession(): Promise<void> {
  const { status, setStatus } = authStore.getState();
  if (status !== "idle") return;

  setStatus("loading");
  try {
    await refreshOnce(api);
  } catch {
  } finally {
    setStatus("resolved");
  }
}
