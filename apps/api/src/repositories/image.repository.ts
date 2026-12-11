import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { ImageKind } from "@services/image/enums/image-kind.enum";
import { PrismaService } from "@services/prisma/prisma.service";
import imageQuery from "./queries/image.query";

@Injectable()
export class ImageRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async readKey(kind: ImageKind, ownerId: string): Promise<{ key: string | null } | null> {
    return imageQuery[kind].read(this.prisma, ownerId);
  }

  @Logged()
  async writeKey(kind: ImageKind, ownerId: string, key: string | null): Promise<void> {
    await imageQuery[kind].write(this.prisma, ownerId, key);
  }
}
