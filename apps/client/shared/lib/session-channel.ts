const CHANNEL = "watchly-session";
const SIGNED_OUT = "signed-out";

let tabChannel: BroadcastChannel | null = null;

function getTabChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  tabChannel ??= new BroadcastChannel(CHANNEL);
  return tabChannel;
}

export function announceSignOut(): void {
  getTabChannel()?.postMessage(SIGNED_OUT);
}

export function onSignOutElsewhere(listener: () => void): () => void {
  const channel = getTabChannel();
  const handle = ({ data }: MessageEvent) => {
    if (data === SIGNED_OUT) listener();
  };
  channel?.addEventListener("message", handle);
  return () => channel?.removeEventListener("message", handle);
}
