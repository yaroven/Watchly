import { Locale } from "@common/i18n/locale.const";
import { EmailOutbox, EmailType } from "@prisma/client";

export interface EmailInput {
  userId: string;
  type: EmailType;
  locale: Locale;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface OutgoingEmail extends EmailContent {
  id: string;
  to: string;
}

export type EmailDelivery = Pick<
  EmailOutbox,
  "id" | "userId" | "type" | "locale" | "status" | "attempts" | "expiresAt"
> & { user: { email: string } };

export type EmailRef = Pick<EmailOutbox, "id" | "type">;

export interface EmailBacklog {
  type: EmailType;
  status: EmailOutbox["status"];
  count: number;
  oldestCreatedAt: Date | null;
}
