import { Locale } from "@common/i18n/locale.const";
import { Logged } from "@decorators/logged.decorator";
import { CastCredit } from "@models/cast-credit.model";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { OrderedCastCredit } from "@services/title-cast/title-cast.types";
import titleCastQuery from "./queries/title-cast.query";

@Injectable()
export class TitleCastRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findForTitle(titleId: string, locale: Locale): Promise<CastCredit[]> {
    const credits = await this.prisma.castCredit.findMany(titleCastQuery.forTitle(titleId));

    return credits.map((credit) => new CastCredit(credit, locale));
  }

  @Logged()
  async replaceForTitle(titleId: string, credits: OrderedCastCredit[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.castCredit.deleteMany({ where: { titleId } }),
      this.prisma.castCredit.createMany({
        data: credits.map((credit) => ({
          titleId,
          artistId: credit.artistId,
          character: credit.character,
          characterTranslations: credit.characterTranslations ?? Prisma.DbNull,
          order: credit.order,
        })),
      }),
    ]);
  }
}
