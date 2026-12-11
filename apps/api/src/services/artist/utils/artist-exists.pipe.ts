import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { ArtistService } from "../artist.service";

@Injectable()
export class ArtistExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly artistService: ArtistService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.artistService.exists(id))) {
      throw new NotFoundException(`Artist with id ${id} not found`);
    }
    return id;
  }
}
