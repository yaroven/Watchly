import { requireInProduction } from "@config/env.util";
import { registerAs } from "@nestjs/config";
import { DEV_DEFAULTS } from "./dev-defaults.const";

export const SmtpConfigName = "smtp";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  clientUrl: string;
}

export default registerAs(SmtpConfigName, (): SmtpConfig => {
  const user = requireInProduction(process.env.SMTP_USER, "SMTP_USER", "");

  return {
    host: requireInProduction(process.env.SMTP_HOST, "SMTP_HOST", DEV_DEFAULTS.SMTP_HOST),
    port: Number(requireInProduction(process.env.SMTP_PORT, "SMTP_PORT", DEV_DEFAULTS.SMTP_PORT)),
    secure: process.env.SMTP_SECURE === "true",
    user,
    password: requireInProduction(process.env.SMTP_PASSWORD, "SMTP_PASSWORD", ""),
    from: process.env.EMAIL_FROM || (user ? `Watchly <${user}>` : DEV_DEFAULTS.EMAIL_FROM),
    clientUrl: requireInProduction(process.env.CLIENT_URL, "CLIENT_URL", DEV_DEFAULTS.CLIENT_URL),
  };
});
