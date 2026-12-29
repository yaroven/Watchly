import {
  EmailProviderError,
  EmailRecipientDeferredError,
  EmailRecipientRejectedError,
} from "@services/email/email-sender";
import { classifySmtpError } from "./smtp-error.util";

const smtpError = (fields: Record<string, unknown>) => Object.assign(new Error("smtp"), fields);

describe("classifySmtpError", () => {
  it.each([
    ["an unknown mailbox", 550, "550 5.1.1 The email account does not exist"],
    ["a disabled mailbox", 550, "550 5.2.1 The email account is disabled"],
    ["a bare 550", 550, "550 No such user here"],
  ])("should blame the recipient for %s", (_case, responseCode, response) => {
    const error = smtpError({ code: "EENVELOPE", command: "RCPT TO", responseCode, response });

    expect(classifySmtpError(error)).toBeInstanceOf(EmailRecipientRejectedError);
  });

  it("should blame the recipient when nodemailer finds no valid address", () => {
    expect(classifySmtpError(smtpError({ code: "EENVELOPE", command: "API" }))).toBeInstanceOf(
      EmailRecipientRejectedError,
    );
  });

  it("should defer one recipient on a temporary refusal", () => {
    const error = smtpError({
      command: "RCPT TO",
      responseCode: 450,
      response: "450 4.2.1 Try again later",
    });

    expect(classifySmtpError(error)).toBeInstanceOf(EmailRecipientDeferredError);
  });

  it.each([
    [
      "a spent quota",
      { command: "RCPT TO", responseCode: 550, response: "550 5.4.5 Daily limit exceeded" },
    ],
    [
      "a policy block",
      { command: "RCPT TO", responseCode: 550, response: "550 5.7.1 Account blocked" },
    ],
    [
      "a closing server",
      { command: "RCPT TO", responseCode: 421, response: "421 4.7.0 Closing connection" },
    ],
    [
      "a refused login",
      { code: "EAUTH", command: "AUTH PLAIN", responseCode: 535, response: "535 5.7.8 Bad login" },
    ],
    ["a refused connection", { code: "ESOCKET", command: "CONN" }],
    [
      "a refused sender",
      { code: "EENVELOPE", command: "MAIL FROM", responseCode: 550, response: "550 5.1.8 Bad" },
    ],
  ])("should blame the provider, never the recipient, for %s", (_case, fields) => {
    expect(classifySmtpError(smtpError(fields))).toBeInstanceOf(EmailProviderError);
  });
});
