import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { User } from "@models/user.model";
import { Injectable, NotFoundException } from "@nestjs/common";
import { UserRepository } from "@repositories/user.repository";
import { UserInput, UserUpdate } from "./user.types";
import { hashPassword, verifyPassword } from "./utils/password.util";

@Injectable()
export class UserService {
  constructor(private readonly users: UserRepository) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.users.exists(id);
  }

  @Logged()
  async create(data: UserInput): Promise<User> {
    return this.users.create({ ...data, password: await hashPassword(data.password) });
  }

  @Logged()
  async findAll(
    query: PageQuery,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: User[]; totalCount: number }> {
    return this.users.findAll(query, sort, filters);
  }

  @Logged()
  async findOne(id: string): Promise<User | null> {
    return this.users.findOne(id);
  }

  @Logged()
  async findByEmail(email: string): Promise<User | null> {
    return this.users.findByEmail(email);
  }

  @Logged()
  async update(id: string, data: UserUpdate): Promise<User> {
    const password = data.password ? await hashPassword(data.password) : undefined;
    return this.users.update(id, { ...data, password });
  }

  @Logged()
  async delete(id: string): Promise<User> {
    const user = await this.users.findOne(id);
    if (!user) throw new NotFoundException(`User with id ${id} not found`);

    return this.users.delete(id);
  }

  @Logged({ data: (email: string) => ({ email }) })
  async validateUser(email: string, password: string): Promise<User | null> {
    const found = await this.users.findWithPasswordHash(email);
    if (!found) return null;

    return (await verifyPassword(password, found.passwordHash)) ? found.user : null;
  }
}
