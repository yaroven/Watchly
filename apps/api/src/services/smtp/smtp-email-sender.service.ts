import { SmtpConfig, SmtpConfigName } from "@config/smtp.config";
import { Logged } from "@decorators/logged.decorator";
import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailSender } from "@services/email/email-sender";
import { OutgoingEmail } from "@services/email/email.types";
import { createTransport, Transporter } from "nodemailer";
import { classifySmtpError } from "./smtp-error.util";

const CONNECT_TIMEOUT_MS = 10_000;
const SOCKET_TIMEOUT_MS = 20_000;

@Injectable()
export class SmtpEmailSender extends EmailSender implements OnModuleDestroy {
  private readonly transport: Transporter;
  private readonly from: string;

  constructor(configService: ConfigService) {
    super();
    const smtp = configService.get<SmtpConfig>(SmtpConfigName)!;

    this.from = smtp.from;
    this.transport = createTransport({
      pool: true,
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      requireTLS: Boolean(smtp.user) && !smtp.secure,
      ...(smtp.user ? { auth: { user: smtp.user, pass: smtp.password } } : {}),
      connectionTimeout: CONNECT_TIMEOUT_MS,
      greetingTimeout: CONNECT_TIMEOUT_MS,
      socketTimeout: SOCKET_TIMEOUT_MS,
    });
  }

  @Logged({ failedLevel: "warn", data: ({ id }: OutgoingEmail) => ({ emailId: id }) })
  async send({ id, to, subject, html, text }: OutgoingEmail): Promise<void> {
    try {
      await this.transport.sendMail({
        from: this.from,
        to,
        subject,
        html,
        text,
        messageId: `<${id}@watchly>`,
      });
    } catch (error) {
      throw classifySmtpError(error);
    }
  }

  onModuleDestroy(): void {
    this.transport.close();
  }
}
