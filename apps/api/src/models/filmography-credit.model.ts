import { CastCredit as PrismaCastCredit, Title as PrismaTitle } from "@prisma/client";
import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";

export type PublicFilmographyCredit = WithPublicUrl<FilmographyCredit, "poster">;

export class FilmographyCredit implements PresentsPublicUrls<PublicFilmographyCredit> {
  readonly titleId: string;
  readonly name: string;
  readonly posterKey: string | null;
  readonly character: string | null;

  constructor(row: PrismaCastCredit & { title: PrismaTitle }) {
    this.titleId = row.title.id;
    this.name = row.title.name;
    this.posterKey = row.title.posterKey;
    this.character = row.character;
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicFilmographyCredit {
    return withPublicUrl<FilmographyCredit, "poster">(this, "poster", toUrl);
  }
}
