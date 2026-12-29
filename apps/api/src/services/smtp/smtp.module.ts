import { Module } from "@nestjs/common";
import { EmailSender } from "@services/email/email-sender";
import { SmtpEmailSender } from "./smtp-email-sender.service";

@Module({
  providers: [{ provide: EmailSender, useClass: SmtpEmailSender }],
  exports: [EmailSender],
})
export class SmtpModule {}
