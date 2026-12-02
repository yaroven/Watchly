import { Module } from "@nestjs/common";
import { CommentModule } from "../../../services/comment/comment.module";
import { ImageModule } from "../../../services/image/image.module";
import { ReportModule } from "../../../services/report/report.module";
import CommentsController from "./comments.controller";
import { CommentsService } from "./comments.service";

@Module({
  imports: [CommentModule, ReportModule, ImageModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
