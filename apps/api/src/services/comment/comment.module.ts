import { Module } from "@nestjs/common";
import { CommentRepository } from "../../repositories/comment.repository";
import { EngagementModule } from "../engagement/engagement.module";
import { PrismaModule } from "../prisma/prisma.module";
import { CommentService } from "./comment.service";

@Module({
  imports: [PrismaModule, EngagementModule],
  providers: [CommentRepository, CommentService],
  exports: [CommentService],
})
export class CommentModule {}
