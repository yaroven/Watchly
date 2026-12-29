import { RegisterQueueOptions } from "@nestjs/bullmq";

export const EMAIL_QUEUE_NAME = "email";
export const SEND_EMAIL_JOB_NAME = "send-email";

export interface SendEmailJob {
  emailId: string;
}

export const emailJobId = (emailId: string): string => `email-${emailId}`;

export const EMAIL_QUEUE_OPTIONS: RegisterQueueOptions = {
  name: EMAIL_QUEUE_NAME,
  defaultJobOptions: { attempts: 1, removeOnComplete: true, removeOnFail: true },
};
