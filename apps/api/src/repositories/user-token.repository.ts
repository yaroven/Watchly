import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { UserToken } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";

@Injectable()
export class UserTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async create(
    data: Pick<UserToken, "userId" | "purpose" | "tokenHash" | "expiresAt">,
  ): Promise<void> {
    await this.prisma.userToken.create({ data });
  }

  @Logged()
  async deleteExpired(now: Date): Promise<number> {
    const { count } = await this.prisma.userToken.deleteMany({
      where: { expiresAt: { lte: now } },
    });
    return count;
  }
}
