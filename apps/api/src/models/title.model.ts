import { AgeRating, TitleType, TranscodingStatus } from "@prisma/client";
import { BASE_LOCALE, Locale } from "../common/locale.const";
import { ContentLocaleView, localize, translationFor } from "../common/utils/localize.util";
import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";
import { emptyTitleEngagementView } from "../services/title/title-engagement.mapper";
import type {
  TitleEngagementView,
  ViewerTitleEngagementView,
} from "../services/title/title-engagement.types";
import type { TitleWithCatalogueRelations } from "../services/title/title.types";
import { ExternalRating } from "./external-rating.model";
import { Genre } from "./genre.model";

export type PublicTitle<V = ViewerTitleEngagementView> = WithPublicUrl<Title<V>, "poster">;

export class Title<V = ViewerTitleEngagementView> implements PresentsPublicUrls<PublicTitle<V>> {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly name: string;
  readonly description: string;
  readonly type: TitleType;
  readonly posterKey: string | null;
  readonly ageRating: AgeRating;
  readonly country: string;
  readonly releaseDate: Date;
  readonly language: string;
  readonly trailerUrl: string;
  readonly runtime: number;
  readonly network: string;
  readonly director: string;
  readonly closedCaption: boolean;
  readonly genres: Genre[];
  readonly transcodingStatus: TranscodingStatus;
  readonly engagement: TitleEngagementView<V>;
  readonly externalRatings: ExternalRating[];
  readonly content: ContentLocaleView;

  constructor(
    row: TitleWithCatalogueRelations,
    engagement: TitleEngagementView<V>,
    locale: Locale,
  ) {
    const translation = translationFor(row.translations, locale);
    const { fields, content } = localize(
      { name: row.name, description: row.description },
      translation && { name: translation.name, description: translation.description },
      locale,
    );

    this.id = row.id;
    this.createdAt = row.createdAt;
    this.updatedAt = row.updatedAt;
    this.name = fields.name;
    this.description = fields.description;
    this.type = row.type;
    this.posterKey = row.posterKey;
    this.ageRating = row.ageRating;
    this.country = row.country;
    this.releaseDate = row.releaseDate;
    this.language = row.language;
    this.trailerUrl = row.trailerUrl;
    this.runtime = row.runtime;
    this.network = row.network;
    this.director = row.director;
    this.closedCaption = row.closedCaption;
    this.genres = row.genres.map((genre) => new Genre(genre, locale));
    this.transcodingStatus = row.transcodingStatus;
    this.engagement = engagement;
    this.externalRatings = (row.externalRatings ?? []).map((rating) => new ExternalRating(rating));
    this.content = content;
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicTitle<V> {
    return withPublicUrl<Title<V>, "poster">(this, "poster", toUrl);
  }

  static withoutEngagement(row: TitleWithCatalogueRelations): Title {
    return new Title(
      { ...row, posterKey: null },
      emptyTitleEngagementView({ score: null, reaction: null, inWatchlist: false }),
      BASE_LOCALE,
    );
  }
}
