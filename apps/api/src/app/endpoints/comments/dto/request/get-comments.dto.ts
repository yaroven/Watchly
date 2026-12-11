import { PaginatedQueryDto } from "@app/dto/paginated-query.dto";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { CommentPageQuery } from "@services/comment/comment.types";
import { CommentSortMode } from "@services/comment/enums/comment-sort-mode.enum";
import { IsEnum, IsOptional } from "class-validator";

export class GetCommentsDto extends PaginatedQueryDto implements CommentPageQuery {
  @ApiPropertyOptional({ enum: CommentSortMode, default: CommentSortMode.NEWEST })
  @IsOptional()
  @IsEnum(CommentSortMode)
  sort?: CommentSortMode;
}
