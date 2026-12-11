import { Module } from "@nestjs/common";
import { RedisModule } from "@services/redis/redis.module";
import { ReactionDriftService } from "./reaction-drift.service";

@Module({
  imports: [RedisModule],
  providers: [ReactionDriftService],
  exports: [ReactionDriftService],
})
export class ReactionDriftModule {}
