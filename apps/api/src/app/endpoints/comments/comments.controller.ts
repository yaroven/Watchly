import { Paginated, PaginatedResponseOf } from "@app/dto/paginated-response-of.util";
import { Auth } from "@decorators/auth.decorator";
import { CurrentActor, CurrentUserId, OptionalUserId } from "@decorators/current-user-id.decorator";
import { OptionalAuth } from "@decorators/optional-auth.decorator";
import { Actor } from "@models/actor.model";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import { CommentExistsPipe } from "@services/comment/utils/comment-exists.pipe";
import { titleSubject } from "@services/comment/utils/comment-subject.util";
import { TitleExistsPipe } from "@services/title/utils/title-exists.pipe";
import { CommentsService } from "./comments.service";
import { CreateCommentDto } from "./dto/request/create-comment.dto";
import { GetCommentsDto } from "./dto/request/get-comments.dto";
import { ReportCommentDto } from "./dto/request/report-comment.dto";
import { CommentResponseDto } from "./dto/response/comment-response.dto";

@ApiTags("comments")
@Controller()
class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @ApiOperation({
    summary: "List a title's comments",
    description:
      "Public, paginated over top-level comments; each carries its replies. A signed-in caller also gets their own reaction on each one. `sort`: newest (default), oldest, hottest — hottest ranks by likes.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: PaginatedResponseOf(CommentResponseDto) })
  @OptionalAuth()
  @Get("titles/:id/comments")
  findForTitle(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: GetCommentsDto,
    @OptionalUserId() userId?: string,
  ): Promise<Paginated<CommentResponseDto>> {
    return this.commentsService.findForSubject(titleSubject(id), query, userId);
  }

  @ApiOperation({
    summary: "List a comment's replies",
    description:
      "The comment list ships the first few replies inline; this returns the rest, paginated.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: PaginatedResponseOf(CommentResponseDto) })
  @OptionalAuth()
  @Get("comments/:id/replies")
  findReplies(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: GetCommentsDto,
    @OptionalUserId() userId?: string,
  ): Promise<Paginated<CommentResponseDto>> {
    return this.commentsService.findReplies(id, query, userId);
  }

  @ApiOperation({ summary: "Comment on a title, or reply to a comment" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiCreatedResponse({ type: CommentResponseDto })
  @ApiNotFoundResponse({ description: "Title or parent comment not found" })
  @ApiBadRequestResponse({ description: "The parent is a reply, or belongs to another title" })
  @Auth()
  @Post("titles/:id/comments")
  create(
    @Param("id", ParseUUIDPipe, TitleExistsPipe) id: string,
    @Body() data: CreateCommentDto,
    @CurrentUserId() userId: string,
  ): Promise<CommentResponseDto> {
    return this.commentsService.create(id, userId, data);
  }

  @ApiOperation({ summary: "Report a comment" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: "Comment not found" })
  @Auth()
  @Post("comments/:id/report")
  @HttpCode(HttpStatus.NO_CONTENT)
  report(
    @Param("id", ParseUUIDPipe, CommentExistsPipe) id: string,
    @Body() data: ReportCommentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.commentsService.report(id, userId, data.reason);
  }

  @ApiOperation({
    summary: "Delete a comment",
    description: "Authors can delete their own; admins can delete any. Replies go with it.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ description: "Not your comment" })
  @Auth()
  @Delete("comments/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id", ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return this.commentsService.remove(id, actor);
  }
}

export default CommentsController;
