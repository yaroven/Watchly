import { Module } from "@nestjs/common";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { PrismaModule } from "@services/prisma/prisma.module";
import { EmailQueueModule } from "@services/queues/email/email-queue.module";
import { EmailService } from "./email.service";

@Module({
  imports: [PrismaModule, EmailQueueModule],
  providers: [EmailOutboxRepository, EmailService],
  exports: [EmailOutboxRepository, EmailService, EmailQueueModule],
})
export class EmailModule {}
