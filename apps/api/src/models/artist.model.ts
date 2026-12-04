import { Artist as PrismaArtist } from "@prisma/client";
import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";

export type PublicArtist = WithPublicUrl<Artist, "photo">;

export class Artist implements PresentsPublicUrls<PublicArtist> {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly name: string;
  readonly photoKey: string | null;

  constructor(row: PrismaArtist) {
    this.id = row.id;
    this.createdAt = row.createdAt;
    this.updatedAt = row.updatedAt;
    this.name = row.name;
    this.photoKey = row.photoKey;
  }

  withoutPhoto(): Artist {
    return new Artist({ ...this, photoKey: null });
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicArtist {
    return withPublicUrl<Artist, "photo">(this, "photo", toUrl);
  }
}
