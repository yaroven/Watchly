import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { SeasonService } from "../season.service";

@Injectable()
export class SeasonExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly seasonService: SeasonService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.seasonService.exists(id))) {
      throw new NotFoundException(`Season with id ${id} not found`);
    }
    return id;
  }
}
