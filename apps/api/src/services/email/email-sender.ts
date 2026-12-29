import { OutgoingEmail } from "./email.types";

export abstract class EmailSender {
  abstract send(email: OutgoingEmail): Promise<void>;
}

export class EmailRecipientRejectedError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = EmailRecipientRejectedError.name;
  }
}

export class EmailRecipientDeferredError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = EmailRecipientDeferredError.name;
  }
}

export class EmailProviderError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = EmailProviderError.name;
  }
}
