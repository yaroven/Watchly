import { Injectable } from "@nestjs/common";
import { Artist, Prisma } from "@prisma/client";
import { paginate } from "../../common/pagination/paginate.util";
import { Filter, PageQuery, Sorting } from "../../common/pagination/pagination.types";
import { buildOrderBy, buildWhere } from "../../common/pagination/prisma-query.util";
import { Logged } from "../../decorators/logged.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { toArtistFilmographyItemView, toArtistView } from "./artist.mapper";
import { ArtistFilmographyItemView, ArtistInput, ArtistView, DeletedArtist } from "./artist.types";

@Injectable()
export class ArtistService {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async create(data: ArtistInput): Promise<ArtistView> {
    const artist = await this.prisma.artist.create({ data });
    return toArtistView(artist);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    sort?: Sorting,
    filters: Filter[] = [],
  ): Promise<{ items: ArtistView[]; totalCount: number }> {
    const where = buildWhere(filters) as Prisma.ArtistWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      createdAt: "desc",
    }) as Prisma.ArtistOrderByWithRelationInput;

    const { items, totalCount } = await paginate<Artist>(this.prisma.artist, {
      where,
      orderBy,
      page,
      limit,
    });

    return { items: items.map(toArtistView), totalCount };
  }

  @Logged()
  async findOne(id: string): Promise<ArtistView | null> {
    const artist = await this.prisma.artist.findUnique({ where: { id } });
    return artist ? toArtistView(artist) : null;
  }

  @Logged()
  async update(id: string, data: ArtistInput): Promise<ArtistView> {
    const updated = await this.prisma.artist.update({ where: { id }, data });
    return toArtistView(updated);
  }

  @Logged()
  async getFilmography(id: string): Promise<ArtistFilmographyItemView[]> {
    const credits = await this.prisma.castCredit.findMany({
      where: { artistId: id },
      include: { title: true },
      orderBy: { title: { releaseDate: "desc" } },
    });
    return credits.map(toArtistFilmographyItemView);
  }

  @Logged()
  async delete(id: string): Promise<DeletedArtist> {
    const deleted = await this.prisma.artist.delete({ where: { id } });

    return {
      view: { ...toArtistView(deleted), photoKey: null },
      stored: { photoKey: deleted.photoKey },
    };
  }
}
