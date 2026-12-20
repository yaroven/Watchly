import type { PublicCommentAuthor } from "@models/comment-author.model";
import type { PublicComment } from "@models/comment.model";
import { ApiProperty } from "@nestjs/swagger";
import { ReactionType } from "@prisma/client";

export class CommentAuthorDto implements PublicCommentAuthor {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "The author's own score for this title, current rather than frozen at posting time",
  })
  score: number | null;
}

export class CommentResponseDto implements PublicComment {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty({ type: CommentAuthorDto })
  author: CommentAuthorDto;

  @ApiProperty()
  text: string;

  @ApiProperty()
  hasSpoiler: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  likes: number;

  @ApiProperty()
  dislikes: number;

  @ApiProperty({
    nullable: true,
    enum: ReactionType,
    description: "What the current viewer voted, null if they have not or are anonymous",
  })
  myReaction: ReactionType | null;

  @ApiProperty({
    type: () => [CommentResponseDto],
    description: `Up to ${3} replies. Fetch the rest from /comments/:id/replies.`,
  })
  replies: CommentResponseDto[];

  @ApiProperty({ description: "How many replies exist in total, not how many are in `replies`" })
  replyCount: number;
}
