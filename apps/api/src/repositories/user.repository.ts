import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { User } from "@models/user.model";
import { Injectable } from "@nestjs/common";
import { Prisma, User as PrismaUser } from "@prisma/client";
import { rejectDuplicate } from "@repositories/utils/prisma-error.util";
import { PrismaService } from "@services/prisma/prisma.service";
import { UserInput, UserUpdate } from "@services/user/user.types";
import { buildOrderBy, buildWhere, paginate } from "./queries/pagination.query";

const USER_SAFE_SELECT = {
  id: true,
  email: true,
  role: true,
  createdAt: true,
  displayName: true,
  avatarKey: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    return row !== null;
  }

  @Logged()
  async create(data: UserInput & { password: string }): Promise<User> {
    return rejectDuplicate(async () => {
      const user = await this.prisma.user.create({
        data,
        select: USER_SAFE_SELECT,
      });
      return new User(user);
    }, `User with email ${data.email} already exists`);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    sort?: Sorting,
    filters: Filter[] = [],
  ): Promise<{ items: User[]; totalCount: number }> {
    const where = buildWhere(filters) as Prisma.UserWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      createdAt: "desc",
    }) as Prisma.UserOrderByWithRelationInput;

    const { items, totalCount } = await paginate<Omit<PrismaUser, "password">>(this.prisma.user, {
      where,
      orderBy,
      page,
      limit,
      extra: { select: USER_SAFE_SELECT },
    });

    return { items: items.map((row) => new User(row)), totalCount };
  }

  @Logged()
  async findOne(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: USER_SAFE_SELECT });
    return user ? new User(user) : null;
  }

  @Logged()
  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { email }, select: USER_SAFE_SELECT });
    return user ? new User(user) : null;
  }

  @Logged({ data: (email: string) => ({ email }) })
  async findWithPasswordHash(email: string): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? { user: new User(row), passwordHash: row.password } : null;
  }

  @Logged()
  async update(id: string, data: UserUpdate): Promise<User> {
    return rejectDuplicate(async () => {
      const updated = await this.prisma.user.update({
        where: { id },
        data,
        select: USER_SAFE_SELECT,
      });
      return new User(updated);
    }, `User with email ${data.email} already exists`);
  }

  @Logged()
  async delete(id: string): Promise<User> {
    const deleted = await this.prisma.user.delete({ where: { id }, select: USER_SAFE_SELECT });
    return new User(deleted);
  }
}
