import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { TitleService } from "../title.service";

@Injectable()
export class TitleExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly titleService: TitleService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.titleService.exists(id))) {
      throw new NotFoundException(`Title with id ${id} not found`);
    }
    return id;
  }
}
