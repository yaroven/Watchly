import { Injectable } from "@nestjs/common";
import { Locale } from "../../../common/locale.const";
import { withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ImageService } from "../../../services/image/image.service";
import { TitleCastService } from "../../../services/title-cast/title-cast.service";
import { CastCreditInput, CastCreditView } from "../../../services/title-cast/title-cast.types";
import { ArtistResponseView } from "../artists/artists.service";

export type CastCreditResponseView = Omit<CastCreditView, "artist"> & {
  artist: ArtistResponseView;
};

@Injectable()
export class TitleCastEndpointService {
  constructor(
    private readonly titleCastService: TitleCastService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(credit: CastCreditView): CastCreditResponseView {
    return {
      ...credit,
      artist: withPublicUrl(credit.artist, "photoKey", "photoUrl", (key) =>
        this.imageService.toPublicUrl(key),
      ),
    };
  }

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCreditResponseView[]> {
    const credits = await this.titleCastService.findForTitle(titleId, locale);
    return credits.map((credit) => this.toResponse(credit));
  }

  @Logged()
  async replaceForTitle(
    titleId: string,
    credits: CastCreditInput[],
  ): Promise<CastCreditResponseView[]> {
    const replaced = await this.titleCastService.replaceForTitle(titleId, credits);
    return replaced.map((credit) => this.toResponse(credit));
  }
}
