import { registerAs } from "@nestjs/config";

export const EmailConfigName = "email";

export interface EmailConfig {
  dailyLimit: number;
}

export default registerAs(EmailConfigName, (): EmailConfig => ({
  dailyLimit: Number(process.env.EMAIL_DAILY_LIMIT) || 0,
}));
