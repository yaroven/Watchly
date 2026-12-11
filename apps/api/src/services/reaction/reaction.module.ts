import { Module } from "@nestjs/common";
import { ReactionRepository } from "@repositories/reaction.repository";
import { EngagementModule } from "../engagement/engagement.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ReactionRecountModule } from "../queues/reaction-recount/reaction-recount.module";
import { ReactionService } from "./reaction.service";

@Module({
  imports: [PrismaModule, EngagementModule, ReactionRecountModule],
  providers: [ReactionRepository, ReactionService],
  exports: [ReactionService],
})
export class ReactionModule {}
