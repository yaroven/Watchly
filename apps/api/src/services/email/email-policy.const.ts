import { EmailType, UserTokenPurpose } from "@prisma/client";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface EmailPolicy {
  priority: number;
  sendWithinMs: number;
  link: { purpose: UserTokenPurpose; path: string; ttlMs: number };
}

export const EMAIL_POLICIES: Record<EmailType, EmailPolicy> = {
  PASSWORD_RESET: {
    priority: 1,
    sendWithinMs: HOUR_MS,
    link: { purpose: "PASSWORD_RESET", path: "reset-password", ttlMs: 15 * MINUTE_MS },
  },
  EMAIL_VERIFICATION: {
    priority: 10,
    sendWithinMs: 3 * DAY_MS,
    link: { purpose: "EMAIL_VERIFICATION", path: "verify-email", ttlMs: DAY_MS },
  },
};

export const RELAY_GRACE_MS = 30_000;
export const RELAY_LEASE_MS = 5 * MINUTE_MS;

export const SENT_RETENTION_MS = 30 * DAY_MS;
export const UNDELIVERED_RETENTION_MS = 90 * DAY_MS;

const RETRY_BASE_MS = 30_000;
const RETRY_MAX_MS = 15 * MINUTE_MS;

export const backoffMs = (step: number): number =>
  Math.min(RETRY_BASE_MS * 2 ** Math.max(step, 0), RETRY_MAX_MS);
