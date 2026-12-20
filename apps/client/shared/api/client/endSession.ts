import { createOperation } from "@shared/api/client";
import { pendingRefresh } from "@shared/api/client/refreshOnce";
import { authStore } from "@shared/lib/auth-store";
import { announceSignOut } from "@shared/lib/session-channel";

const requestLogout = createOperation(async (client): Promise<void> => {
  await client.post("/auth/logout");
});

export default async function endSession(): Promise<void> {
  await pendingRefresh();
  await requestLogout.unauthenticated();

  authStore.getState().clear();
  announceSignOut();
}
