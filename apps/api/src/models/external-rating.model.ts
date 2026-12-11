import { ExternalRatingSource, ExternalRatings as PrismaExternalRatings } from "@prisma/client";

export class ExternalRating {
  readonly source: ExternalRatingSource;
  readonly rating: number;
  readonly votesCount: number | null;

  constructor(row: PrismaExternalRatings) {
    this.source = row.source;
    this.rating = row.rating;
    this.votesCount = row.votesCount;
  }
}
