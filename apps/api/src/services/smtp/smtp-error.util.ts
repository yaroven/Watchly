import {
  EmailProviderError,
  EmailRecipientDeferredError,
  EmailRecipientRejectedError,
} from "@services/email/email-sender";

interface SmtpFailure {
  code?: string;
  command?: string;
  response?: string;
  responseCode?: number;
}

const ENHANCED_STATUS = /^\d{3}[ -]\d\.(\d{1,3})\.(\d{1,3})\b/;
const BARE_MAILBOX_REJECTIONS = [550, 551, 553];

function blamesRecipient({ response = "", responseCode = 0 }: SmtpFailure): boolean {
  const enhanced = ENHANCED_STATUS.exec(response);
  if (!enhanced) return BARE_MAILBOX_REJECTIONS.includes(responseCode);

  const [, subject, detail] = enhanced;
  return subject === "1" || (subject === "2" && detail === "1");
}

export function classifySmtpError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  const failure = (typeof error === "object" && error !== null ? error : {}) as SmtpFailure;
  const { command, responseCode = 0 } = failure;

  if (failure.code === "EENVELOPE" && command === "API") {
    return new EmailRecipientRejectedError(message, error);
  }
  if (command === "RCPT TO" && responseCode >= 400 && responseCode < 500 && responseCode !== 421) {
    return new EmailRecipientDeferredError(message, error);
  }
  if (command === "RCPT TO" && responseCode >= 500 && blamesRecipient(failure)) {
    return new EmailRecipientRejectedError(message, error);
  }

  return new EmailProviderError(message, error);
}
