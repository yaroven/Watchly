import { Module } from "@nestjs/common";
import { CommentModule } from "@services/comment/comment.module";
import { ImageModule } from "@services/image/image.module";
import { ReportModule } from "@services/report/report.module";
import { TitleModule } from "@services/title/title.module";
import CommentsController from "./comments.controller";
import { CommentsService } from "./comments.service";

@Module({
  imports: [CommentModule, ReportModule, ImageModule, TitleModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
