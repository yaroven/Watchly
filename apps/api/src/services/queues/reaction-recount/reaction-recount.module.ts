import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { REACTION_RECOUNT_QUEUE_OPTIONS } from "./reaction-recount-queue.options";
import { ReactionRecountScheduler } from "./reaction-recount-scheduler.service";

@Module({
  imports: [BullModule.registerQueue(REACTION_RECOUNT_QUEUE_OPTIONS)],
  providers: [ReactionRecountScheduler],
  exports: [ReactionRecountScheduler, BullModule],
})
export class ReactionRecountModule {}
