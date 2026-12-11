import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { EpisodeService } from "../episode.service";

@Injectable()
export class EpisodeExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly episodeService: EpisodeService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.episodeService.exists(id))) {
      throw new NotFoundException(`Episode with id ${id} not found`);
    }
    return id;
  }
}
