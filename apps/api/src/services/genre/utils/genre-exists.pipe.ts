import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { GenreService } from "../genre.service";

@Injectable()
export class GenreExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly genreService: GenreService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.genreService.exists(id))) {
      throw new NotFoundException(`Genre with id ${id} not found`);
    }
    return id;
  }
}
