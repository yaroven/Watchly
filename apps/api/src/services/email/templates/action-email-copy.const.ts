import { Locale } from "@common/i18n/locale.const";
import { EmailType } from "@prisma/client";

export interface ActionEmailCopy {
  subject: string;
  heading: string;
  body: string;
  action: string;
  fallback: string;
  ignore: string;
}

export const ACTION_EMAIL_COPY: Record<EmailType, Record<Locale, ActionEmailCopy>> = {
  EMAIL_VERIFICATION: {
    en: {
      subject: "Confirm your email for Watchly",
      heading: "Confirm your email",
      body: "Confirm this address to start commenting on Watchly. The link works for 24 hours.",
      action: "Confirm email",
      fallback: "If the button does not work, open this link:",
      ignore: "If you did not create a Watchly account, ignore this email.",
    },
    uk: {
      subject: "Підтвердьте свою пошту для Watchly",
      heading: "Підтвердьте свою пошту",
      body: "Підтвердьте цю адресу, щоб коментувати на Watchly. Посилання діє 24 години.",
      action: "Підтвердити пошту",
      fallback: "Якщо кнопка не працює, відкрийте це посилання:",
      ignore: "Якщо ви не створювали акаунт на Watchly, просто проігноруйте цей лист.",
    },
  },
  PASSWORD_RESET: {
    en: {
      subject: "Reset your Watchly password",
      heading: "Reset your password",
      body: "Use the button below to choose a new password. The link works for 15 minutes.",
      action: "Choose a new password",
      fallback: "If the button does not work, open this link:",
      ignore: "If you did not ask for this, ignore this email. Your password stays the same.",
    },
    uk: {
      subject: "Відновлення пароля Watchly",
      heading: "Відновлення пароля",
      body: "Натисніть кнопку нижче, щоб задати новий пароль. Посилання діє 15 хвилин.",
      action: "Задати новий пароль",
      fallback: "Якщо кнопка не працює, відкрийте це посилання:",
      ignore: "Якщо ви цього не просили, проігноруйте цей лист. Пароль залишиться незмінним.",
    },
  },
};
