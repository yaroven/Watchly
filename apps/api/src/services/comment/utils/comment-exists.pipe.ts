import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { CommentService } from "../comment.service";

@Injectable()
export class CommentExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly commentService: CommentService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.commentService.exists(id))) {
      throw new NotFoundException(`Comment with id ${id} not found`);
    }
    return id;
  }
}
