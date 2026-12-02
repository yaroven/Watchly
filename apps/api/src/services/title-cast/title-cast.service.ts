import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BASE_LOCALE, Locale } from "../../common/locale.const";
import assertReferenced from "../../common/utils/assert-referenced.util";
import { Logged } from "../../decorators/logged.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { toCastCreditView } from "./title-cast.mapper";
import { CastCreditInput, CastCreditView } from "./title-cast.types";
import assertEachArtistOnce from "./utils/assert-each-artist-once.util";
import titleCastQuery from "./utils/title-cast.query";

@Injectable()
export class TitleCastService {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCreditView[]> {
    const credits = await this.prisma.castCredit.findMany(titleCastQuery.forTitle(titleId));

    return credits.map((credit) => toCastCreditView(credit, locale));
  }

  @Logged()
  async replaceForTitle(titleId: string, credits: CastCreditInput[]): Promise<CastCreditView[]> {
    assertEachArtistOnce(credits);
    await assertReferenced(
      this.prisma.artist,
      credits.map((credit) => credit.artistId),
      "Artists",
    );

    await this.prisma.$transaction([
      this.prisma.castCredit.deleteMany({ where: { titleId } }),
      this.prisma.castCredit.createMany({
        data: credits.map((credit, index) => ({
          titleId,
          artistId: credit.artistId,
          character: credit.character,
          characterTranslations: credit.characterTranslations ?? Prisma.DbNull,
          order: credit.order ?? index,
        })),
      }),
    ]);

    return this.findForTitle(titleId, BASE_LOCALE);
  }
}
