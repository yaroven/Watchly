import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";
import type { CommentAuthorRow } from "../services/comment/comment.types";

export type PublicCommentAuthor = WithPublicUrl<CommentAuthor, "avatar">;

export class CommentAuthor implements PresentsPublicUrls<PublicCommentAuthor> {
  readonly id: string;
  readonly name: string;
  readonly avatarKey: string | null;
  readonly score: number | null;

  constructor(row: CommentAuthorRow) {
    this.id = row.id;
    this.name = row.displayName ?? row.email.split("@")[0];
    this.avatarKey = row.avatarKey;
    this.score = row.ratings?.[0]?.score ?? null;
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicCommentAuthor {
    return withPublicUrl<CommentAuthor, "avatar">(this, "avatar", toUrl);
  }
}
