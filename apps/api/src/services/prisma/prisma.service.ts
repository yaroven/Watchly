import { DEV_DEFAULTS } from "@config/dev-defaults.const";
import { requireInProduction } from "@config/env.util";
import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const connectionString = requireInProduction(
      process.env.DATABASE_URL,
      "DATABASE_URL",
      DEV_DEFAULTS.DATABASE_URL,
    );
    const adapter = new PrismaPg({ connectionString });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
