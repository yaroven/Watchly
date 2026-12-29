import { Module } from "@nestjs/common";
import { RedisModule } from "@services/redis/redis.module";
import { EmailGate } from "./email-gate.service";

@Module({
  imports: [RedisModule],
  providers: [EmailGate],
  exports: [EmailGate],
})
export class EmailGateModule {}
