import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Locale } from "../common/locale.const";
import assertReferenced from "../common/utils/assert-referenced.util";
import { Logged } from "../decorators/logged.decorator";
import { CastCredit } from "../models/cast-credit.model";
import { PrismaService } from "../services/prisma/prisma.service";
import { CastCreditInput } from "../services/title-cast/title-cast.types";
import titleCastQuery from "../services/title-cast/utils/title-cast.query";

@Injectable()
export class TitleCastRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCredit[]> {
    const credits = await this.prisma.castCredit.findMany(titleCastQuery.forTitle(titleId));

    return credits.map((credit) => new CastCredit(credit, locale));
  }

  @Logged()
  async replaceForTitle(titleId: string, credits: CastCreditInput[]): Promise<void> {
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
  }
}
