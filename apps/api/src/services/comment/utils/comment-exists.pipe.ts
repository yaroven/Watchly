import { Injectable, PipeTransform } from "@nestjs/common";
import { PrismaService } from "@services/prisma/prisma.service";
import assertCommentExists from "./assert-comment-exists.util";

@Injectable()
export class CommentExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly prisma: PrismaService) {}

  async transform(id: string): Promise<string> {
    await assertCommentExists(this.prisma, id);
    return id;
  }
}
