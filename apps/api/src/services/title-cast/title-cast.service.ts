import { Injectable } from "@nestjs/common";
import { BASE_LOCALE, Locale } from "../../common/locale.const";
import { Logged } from "../../decorators/logged.decorator";
import { CastCredit } from "../../models/cast-credit.model";
import { TitleCastRepository } from "../../repositories/title-cast.repository";
import { CastCreditInput } from "./title-cast.types";
import assertEachArtistOnce from "./utils/assert-each-artist-once.util";

@Injectable()
export class TitleCastService {
  constructor(private readonly cast: TitleCastRepository) {}

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCredit[]> {
    return this.cast.findForTitle(titleId, locale);
  }

  @Logged()
  async replaceForTitle(titleId: string, credits: CastCreditInput[]): Promise<CastCredit[]> {
    assertEachArtistOnce(credits);

    await this.cast.replaceForTitle(titleId, credits);

    return this.cast.findForTitle(titleId, BASE_LOCALE);
  }
}
