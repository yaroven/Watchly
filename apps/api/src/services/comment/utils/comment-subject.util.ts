import { CommentSubject } from "../comment.types";

export const titleSubject = (titleId: string): CommentSubject => ({ titleId });

export const replySubject = (commentId: string): CommentSubject => ({ parentId: commentId });
