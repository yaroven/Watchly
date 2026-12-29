import { EmailOutbox, EmailStatus, EmailType } from "@prisma/client";

export class Email {
  readonly id: string;
  readonly userId: string;
  readonly type: EmailType;
  readonly locale: string;
  readonly status: EmailStatus;
  readonly attempts: number;
  readonly lastError: string | null;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly sentAt: Date | null;

  constructor(row: EmailOutbox) {
    this.id = row.id;
    this.userId = row.userId;
    this.type = row.type;
    this.locale = row.locale;
    this.status = row.status;
    this.attempts = row.attempts;
    this.lastError = row.lastError;
    this.createdAt = row.createdAt;
    this.expiresAt = row.expiresAt;
    this.sentAt = row.sentAt;
  }
}
