import { BASE_LOCALE } from "@common/i18n/locale.const";
import { isSupportedLocale } from "@common/i18n/locale.util";
import { SmtpConfig, SmtpConfigName } from "@config/smtp.config";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { toPlainText } from "@react-email/render";
import { UserTokenService } from "@services/user-token/user-token.service";
import { renderToStaticMarkup } from "react-dom/server";
import { EMAIL_POLICIES } from "./email-policy.const";
import { EmailDelivery, OutgoingEmail } from "./email.types";
import { ACTION_EMAIL_COPY } from "./templates/action-email-copy.const";
import { ActionEmail } from "./templates/action-email.template";

@Injectable()
export class EmailComposer {
  private readonly clientUrl: string;

  constructor(
    configService: ConfigService,
    private readonly userTokens: UserTokenService,
  ) {
    this.clientUrl = configService.get<SmtpConfig>(SmtpConfigName)!.clientUrl;
  }

  async compose(email: EmailDelivery): Promise<OutgoingEmail> {
    const locale = isSupportedLocale(email.locale) ? email.locale : BASE_LOCALE;
    const { purpose, path, ttlMs } = EMAIL_POLICIES[email.type].link;
    const copy = ACTION_EMAIL_COPY[email.type][locale];

    const token = await this.userTokens.issue(email.userId, purpose, ttlMs);
    const url = new URL(`/${locale}/${path}`, this.clientUrl);
    url.searchParams.set("token", token);

    const html = `<!DOCTYPE html>${renderToStaticMarkup(ActionEmail({ copy, locale, url: url.toString() }))}`;

    return {
      id: email.id,
      to: email.user.email,
      subject: copy.subject,
      html,
      text: toPlainText(html),
    };
  }
}
