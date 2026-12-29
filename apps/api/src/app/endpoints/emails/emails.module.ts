import { Module } from "@nestjs/common";
import { EmailModule } from "@services/email/email.module";
import { EmailsController } from "./emails.controller";

@Module({
  imports: [EmailModule],
  controllers: [EmailsController],
})
export class EmailsModule {}
