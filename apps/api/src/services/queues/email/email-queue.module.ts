import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { EMAIL_QUEUE_OPTIONS } from "./email-queue.options";
import { EmailScheduler } from "./email.scheduler";

@Module({
  imports: [BullModule.registerQueue(EMAIL_QUEUE_OPTIONS)],
  providers: [EmailScheduler],
  exports: [EmailScheduler, BullModule],
})
export class EmailQueueModule {}
