import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Email } from "@models/email.model";
import { Injectable } from "@nestjs/common";
import { EmailOutbox, EmailStatus, Prisma } from "@prisma/client";
import { EMAIL_POLICIES, RELAY_GRACE_MS } from "@services/email/email-policy.const";
import { EmailBacklog, EmailDelivery, EmailInput, EmailRef } from "@services/email/email.types";
import { PrismaService } from "@services/prisma/prisma.service";
import { buildOrderBy, buildWhere, paginate } from "./queries/pagination.query";

export type EmailOutboxClient = Pick<PrismaService, "emailOutbox">;

const MAX_ERROR_LENGTH = 500;

const DELIVERY_SELECT = {
  id: true,
  userId: true,
  type: true,
  locale: true,
  status: true,
  attempts: true,
  expiresAt: true,
  user: { select: { email: true } },
} satisfies Prisma.EmailOutboxSelect;

const UNDELIVERED: EmailStatus[] = ["FAILED", "EXPIRED"];

@Injectable()
export class EmailOutboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async create(input: EmailInput, client: EmailOutboxClient = this.prisma): Promise<Email> {
    const now = Date.now();
    const row = await client.emailOutbox.create({
      data: {
        ...input,
        nextAttemptAt: new Date(now + RELAY_GRACE_MS),
        expiresAt: new Date(now + EMAIL_POLICIES[input.type].sendWithinMs),
      },
    });
    return new Email(row);
  }

  @Logged()
  async findOne(id: string): Promise<Email | null> {
    const row = await this.prisma.emailOutbox.findUnique({ where: { id } });
    return row && new Email(row);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    sort?: Sorting,
    filters: Filter[] = [],
  ): Promise<{ items: Email[]; totalCount: number }> {
    const { items, totalCount } = await paginate<EmailOutbox>(this.prisma.emailOutbox, {
      where: buildWhere(filters),
      orderBy: buildOrderBy(sort) ?? { createdAt: "desc" },
      page,
      limit,
    });
    return { items: items.map((row) => new Email(row)), totalCount };
  }

  @Logged()
  async findDelivery(id: string): Promise<EmailDelivery | null> {
    return this.prisma.emailOutbox.findUnique({ where: { id }, select: DELIVERY_SELECT });
  }

  @Logged({ completedLevel: "debug" })
  async findDue(now: Date, take: number): Promise<EmailRef[]> {
    return this.prisma.emailOutbox.findMany({
      where: { status: "PENDING", nextAttemptAt: { lte: now } },
      orderBy: { nextAttemptAt: "asc" },
      select: { id: true, type: true },
      take,
    });
  }

  @Logged({ completedLevel: "debug" })
  async lease(ids: string[], now: Date, until: Date): Promise<void> {
    await this.prisma.emailOutbox.updateMany({
      where: { id: { in: ids }, status: "PENDING", nextAttemptAt: { lte: now } },
      data: { nextAttemptAt: until },
    });
  }

  @Logged()
  async markSent(id: string): Promise<void> {
    await this.prisma.emailOutbox.updateMany({
      where: { id },
      data: {
        status: "SENT",
        sentAt: new Date(),
        lastError: null,
        attempts: { increment: 1 },
      },
    });
  }

  @Logged()
  async markFailed(id: string, reason: string): Promise<void> {
    await this.prisma.emailOutbox.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: "FAILED",
        lastError: reason.slice(0, MAX_ERROR_LENGTH),
        attempts: { increment: 1 },
      },
    });
  }

  @Logged()
  async defer(id: string, reason: string, nextAttemptAt: Date): Promise<void> {
    await this.prisma.emailOutbox.updateMany({
      where: { id, status: "PENDING" },
      data: {
        nextAttemptAt,
        lastError: reason.slice(0, MAX_ERROR_LENGTH),
        attempts: { increment: 1 },
      },
    });
  }

  @Logged({ completedLevel: "debug" })
  async expireOverdue(now: Date): Promise<number> {
    const { count } = await this.prisma.emailOutbox.updateMany({
      where: { status: "PENDING", expiresAt: { lte: now } },
      data: { status: "EXPIRED" },
    });
    return count;
  }

  @Logged()
  async requeueFailed(id: string, expiresAt: Date): Promise<boolean> {
    const { count } = await this.prisma.emailOutbox.updateMany({
      where: { id, status: "FAILED" },
      data: {
        status: "PENDING",
        attempts: 0,
        nextAttemptAt: new Date(Date.now() + RELAY_GRACE_MS),
        expiresAt,
      },
    });
    return count > 0;
  }

  @Logged()
  async deleteFinished(sentBefore: Date, undeliveredBefore: Date): Promise<number> {
    const { count } = await this.prisma.emailOutbox.deleteMany({
      where: {
        OR: [
          { status: "SENT", updatedAt: { lt: sentBefore } },
          { status: { in: UNDELIVERED }, updatedAt: { lt: undeliveredBefore } },
        ],
      },
    });
    return count;
  }

  @Logged({ completedLevel: "debug" })
  async summarizeBacklog(): Promise<EmailBacklog[]> {
    const grouped = await this.prisma.emailOutbox.groupBy({
      by: ["type", "status"],
      where: { status: { in: ["PENDING", ...UNDELIVERED] } },
      _count: { _all: true },
      _min: { createdAt: true },
    });

    return grouped.map(({ type, status, _count, _min }) => ({
      type,
      status,
      count: _count._all,
      oldestCreatedAt: _min.createdAt,
    }));
  }
}
