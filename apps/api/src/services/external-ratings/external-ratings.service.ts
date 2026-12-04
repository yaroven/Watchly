import { Injectable, NotFoundException } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { ExternalRatingSource } from "@prisma/client";
import pMap from "p-map";
import { Logged } from "../../decorators/logged.decorator";
import { ExternalRating } from "../../models/external-rating.model";
import { ExternalRatingsRepository } from "../../repositories/external-ratings.repository";
import { SyncExternalRatingsResult, TitleToSync } from "./external-ratings.types";
import { OmdbClient, OmdbTitle } from "./omdb-client.service";

const CONCURRENCY = 5;
const BATCH_SIZE = 200;

const OMDB_SOURCE_MAP: Record<string, ExternalRatingSource> = {
  "Internet Movie Database": ExternalRatingSource.IMDB,
  "Rotten Tomatoes": ExternalRatingSource.ROTTEN_TOMATOES,
  Metacritic: ExternalRatingSource.METACRITIC,
};

@Injectable()
export class ExternalRatingsService {
  constructor(
    private readonly ratings: ExternalRatingsRepository,
    private readonly omdb: OmdbClient,
  ) {}

  @Cron("0 0 * * *")
  @Logged()
  async syncExternalRatings(): Promise<SyncExternalRatingsResult> {
    let total = 0;
    let synced = 0;

    for await (const batch of this.titleBatches()) {
      total += batch.length;

      await pMap(
        batch,
        async (title) => {
          try {
            if (await this.syncTitleRatings(title)) synced++;
          } catch {
            // @Logged has already logged this failure
          }
        },
        { concurrency: CONCURRENCY },
      );
    }

    return { total, synced };
  }

  @Logged()
  async syncRatingsForTitle(titleId: string): Promise<ExternalRating[]> {
    const title = await this.ratings.findTitleToSync(titleId);
    if (!title) {
      throw new NotFoundException(`Title with id ${titleId} not found`);
    }

    await this.syncTitleRatings(title);

    return this.ratings.findForTitle(titleId);
  }

  private async *titleBatches(): AsyncGenerator<TitleToSync[]> {
    let cursor: string | undefined;

    for (;;) {
      const batch = await this.ratings.titlesToSyncAfter(cursor, BATCH_SIZE);

      if (batch.length === 0) return;

      yield batch;

      if (batch.length < BATCH_SIZE) return;
      cursor = batch[batch.length - 1].id;
    }
  }

  @Logged()
  private async syncTitleRatings(title: TitleToSync): Promise<boolean> {
    const imdbId = title.externalIds[0]?.externalId;

    const data = imdbId
      ? await this.omdb.fetchByImdbId(imdbId)
      : await this.omdb.fetchByNameYear(title.name, title.releaseDate.getFullYear());

    if (!data) return false;

    if (!imdbId && data.imdbID) {
      await this.ratings.rememberImdbId(title.id, data.imdbID);
    }

    return this.writeRatings(title.id, data);
  }

  @Logged()
  private async writeRatings(titleId: string, data: OmdbTitle): Promise<boolean> {
    let wrote = false;

    for (const { Source, Value } of data.Ratings ?? []) {
      const source = OMDB_SOURCE_MAP[Source];
      if (!source) continue;

      const rating = parseFloat(Value);
      if (Number.isNaN(rating)) continue;

      const votesCount =
        source === ExternalRatingSource.IMDB ? this.parseVotes(data.imdbVotes) : null;

      await this.ratings.upsertRating(titleId, source, rating, votesCount);
      wrote = true;
    }

    return wrote;
  }

  private parseVotes(imdbVotes: string | undefined): number | null {
    const votes = parseInt((imdbVotes ?? "").replace(/,/g, ""), 10);
    return Number.isNaN(votes) ? null : votes;
  }
}
