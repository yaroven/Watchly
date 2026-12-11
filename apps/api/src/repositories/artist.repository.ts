import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Artist } from "@models/artist.model";
import { FilmographyCredit } from "@models/filmography-credit.model";
import { Injectable } from "@nestjs/common";
import { Prisma, Artist as PrismaArtist } from "@prisma/client";
import { ArtistInput } from "@services/artist/artist.types";
import { PrismaService } from "@services/prisma/prisma.service";
import findMissingIds from "./queries/find-missing-ids.query";
import { buildOrderBy, buildWhere, paginate } from "./queries/pagination.query";

@Injectable()
export class ArtistRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const row = await this.prisma.artist.findUnique({ where: { id }, select: { id: true } });
    return row !== null;
  }

  @Logged()
  async findMissing(ids: string[] | undefined): Promise<string[]> {
    return findMissingIds(this.prisma.artist, ids);
  }

  @Logged()
  async create(data: ArtistInput): Promise<Artist> {
    const artist = await this.prisma.artist.create({ data });
    return new Artist(artist);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    sort?: Sorting,
    filters: Filter[] = [],
  ): Promise<{ items: Artist[]; totalCount: number }> {
    const where = buildWhere(filters) as Prisma.ArtistWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      createdAt: "desc",
    }) as Prisma.ArtistOrderByWithRelationInput;

    const { items, totalCount } = await paginate<PrismaArtist>(this.prisma.artist, {
      where,
      orderBy,
      page,
      limit,
    });

    return { items: items.map((artist) => new Artist(artist)), totalCount };
  }

  @Logged()
  async findOne(id: string): Promise<Artist | null> {
    const artist = await this.prisma.artist.findUnique({ where: { id } });
    return artist ? new Artist(artist) : null;
  }

  @Logged()
  async update(id: string, data: ArtistInput): Promise<Artist> {
    const updated = await this.prisma.artist.update({ where: { id }, data });
    return new Artist(updated);
  }

  @Logged()
  async getFilmography(id: string): Promise<FilmographyCredit[]> {
    const credits = await this.prisma.castCredit.findMany({
      where: { artistId: id },
      include: { title: true },
      orderBy: { title: { releaseDate: "desc" } },
    });
    return credits.map((credit) => new FilmographyCredit(credit));
  }

  @Logged()
  async delete(id: string): Promise<Artist> {
    return new Artist(await this.prisma.artist.delete({ where: { id } }));
  }
}
