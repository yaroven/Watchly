import { Module } from "@nestjs/common";
import { ReactionRepository } from "../../repositories/reaction.repository";
import { EngagementModule } from "../engagement/engagement.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ReactionFlushModule } from "../queues/reaction-flush/reaction-flush.module";
import { ReactionService } from "./reaction.service";

@Module({
  imports: [PrismaModule, EngagementModule, ReactionFlushModule],
  providers: [ReactionRepository, ReactionService],
  exports: [ReactionService],
})
export class ReactionModule {}
