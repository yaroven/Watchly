import { Injectable } from "@nestjs/common";
import { Filter, PageQuery, Sorting } from "../../../common/pagination/pagination.types";
import { PublicUrl, withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ArtistService } from "../../../services/artist/artist.service";
import {
  ArtistFilmographyItemView,
  ArtistInput,
  ArtistView,
} from "../../../services/artist/artist.types";
import { ImageService } from "../../../services/image/image.service";

export type ArtistResponseView = PublicUrl<ArtistView, "photoKey", "photoUrl">;

export type ArtistFilmographyItemResponseView = PublicUrl<
  ArtistFilmographyItemView,
  "posterKey",
  "posterUrl"
>;

@Injectable()
export class ArtistsService {
  constructor(
    private readonly artistService: ArtistService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(artist: ArtistView): ArtistResponseView {
    return withPublicUrl(artist, "photoKey", "photoUrl", (key) =>
      this.imageService.toPublicUrl(key),
    );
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
      withPublicUrl(credit, "posterKey", "posterUrl", (key) => this.imageService.toPublicUrl(key)),
    );
  }

  @Logged()
  async update(id: string, data: ArtistInput): Promise<ArtistResponseView> {
    return this.toResponse(await this.artistService.update(id, data));
  }

  @Logged()
  async delete(id: string): Promise<ArtistResponseView> {
    const { view, stored } = await this.artistService.delete(id);

    await this.imageService.deleteStoredImage(stored.photoKey);

    return this.toResponse(view);
  }
}
