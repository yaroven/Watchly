import { Injectable } from "@nestjs/common";
import { Filter, PageQuery, Sorting } from "../../../common/pagination/pagination.types";
import { Logged } from "../../../decorators/logged.decorator";
import { Artist, PublicArtist } from "../../../models/artist.model";
import { PublicFilmographyCredit } from "../../../models/filmography-credit.model";
import { ArtistService } from "../../../services/artist/artist.service";
import { ArtistInput } from "../../../services/artist/artist.types";
import { ImageService } from "../../../services/image/image.service";

export type ArtistResponseView = PublicArtist;

export type ArtistFilmographyItemResponseView = PublicFilmographyCredit;

@Injectable()
export class ArtistsService {
  constructor(
    private readonly artistService: ArtistService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(artist: Artist): ArtistResponseView {
    return artist.withPublicUrls((key) => this.imageService.toPublicUrl(key));
  }

  @Logged()
  async create(data: ArtistInput): Promise<ArtistResponseView> {
    return this.toResponse(await this.artistService.create(data));
  }

  @Logged()
  async findAll(
    query: PageQuery,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: ArtistResponseView[]; totalCount: number }> {
    const { items, totalCount } = await this.artistService.findAll(query, sort, filters);
    return { items: items.map((artist) => this.toResponse(artist)), totalCount };
  }

  @Logged()
  async findOne(id: string): Promise<ArtistResponseView | null> {
    const artist = await this.artistService.findOne(id);
    return artist && this.toResponse(artist);
  }

  @Logged()
  async getFilmography(id: string): Promise<ArtistFilmographyItemResponseView[]> {
    const credits = await this.artistService.getFilmography(id);
    return credits.map((credit) =>
      credit.withPublicUrls((key) => this.imageService.toPublicUrl(key)),
    );
  }

  @Logged()
  async update(id: string, data: ArtistInput): Promise<ArtistResponseView> {
    return this.toResponse(await this.artistService.update(id, data));
  }

  @Logged()
  async delete(id: string): Promise<ArtistResponseView> {
    return this.toResponse(await this.artistService.delete(id));
  }
}
