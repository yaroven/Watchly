import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Artist } from "@models/artist.model";
import { FilmographyCredit } from "@models/filmography-credit.model";
import { Injectable } from "@nestjs/common";
import { ArtistRepository } from "@repositories/artist.repository";
import { ImageService } from "../image/image.service";
import { ArtistInput } from "./artist.types";

@Injectable()
export class ArtistService {
  constructor(
    private readonly artists: ArtistRepository,
    private readonly imageService: ImageService,
  ) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.artists.exists(id);
  }

  @Logged()
  async findMissing(ids: string[] | undefined): Promise<string[]> {
    return this.artists.findMissing(ids);
  }

  @Logged()
  async create(data: ArtistInput): Promise<Artist> {
    return this.artists.create(data);
  }

  @Logged()
  async findAll(
    query: PageQuery,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: Artist[]; totalCount: number }> {
    return this.artists.findAll(query, sort, filters);
  }

  @Logged()
  async findOne(id: string): Promise<Artist | null> {
    return this.artists.findOne(id);
  }

  @Logged()
  async update(id: string, data: ArtistInput): Promise<Artist> {
    return this.artists.update(id, data);
  }

  @Logged()
  async getFilmography(id: string): Promise<FilmographyCredit[]> {
    return this.artists.getFilmography(id);
  }

  @Logged()
  async delete(id: string): Promise<Artist> {
    const deleted = await this.artists.delete(id);

    await this.imageService.deleteStoredImage(deleted.photoKey);

    return deleted.withoutPhoto();
  }
}
