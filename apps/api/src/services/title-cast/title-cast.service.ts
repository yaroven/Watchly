import { BASE_LOCALE, Locale } from "@common/i18n/locale.const";
import assertReferenced from "@common/utils/assert-referenced.util";
import { Logged } from "@decorators/logged.decorator";
import { CastCredit } from "@models/cast-credit.model";
import { Injectable } from "@nestjs/common";
import { TitleCastRepository } from "@repositories/title-cast.repository";
import { ArtistService } from "../artist/artist.service";
import { CastCreditInput } from "./title-cast.types";
import assertEachArtistOnce from "./utils/assert-each-artist-once.util";

@Injectable()
export class TitleCastService {
  constructor(
    private readonly cast: TitleCastRepository,
    private readonly artistService: ArtistService,
  ) {}

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCredit[]> {
    return this.cast.findForTitle(titleId, locale);
  }

  @Logged()
  async replaceForTitle(titleId: string, credits: CastCreditInput[]): Promise<CastCredit[]> {
    assertEachArtistOnce(credits);
    assertReferenced(
      await this.artistService.findMissing(credits.map((credit) => credit.artistId)),
      "Artists",
    );

    await this.cast.replaceForTitle(
      titleId,
      credits.map((credit, index) => ({ ...credit, order: credit.order ?? index })),
    );

    return this.cast.findForTitle(titleId, BASE_LOCALE);
  }
}
