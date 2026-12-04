import assertExistsUtil from "@common/utils/assert-exists.util";
import { PrismaService } from "@services/prisma/prisma.service";

export type CommentExistenceClient = Pick<PrismaService, "comment">;

export default function assertCommentExists(
  client: CommentExistenceClient,
  id: string,
): Promise<void> {
  return assertExistsUtil(client.comment, id, "Comment");
}
