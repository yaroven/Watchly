import { Injectable } from "@nestjs/common";
import { Cron, Interval } from "@nestjs/schedule";
import { EmailRelay } from "./email-relay.service";

@Injectable()
export class EmailRelaySchedule {
  constructor(private readonly emailRelay: EmailRelay) {}

  @Interval(5_000)
  async everyFewSeconds(): Promise<void> {
    await this.emailRelay.relay().catch(() => undefined);
  }

  @Cron("0 4 * * *")
  async nightly(): Promise<void> {
    await this.emailRelay.cleanUp();
  }
}
