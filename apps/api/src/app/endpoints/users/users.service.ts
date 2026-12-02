import { Injectable } from "@nestjs/common";
import { Filter, PageQuery, Sorting } from "../../../common/pagination/pagination.types";
import { PublicUrl, withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ImageService } from "../../../services/image/image.service";
import { UserService } from "../../../services/user/user.service";
import { UserUpdate, UserView } from "../../../services/user/user.types";

export type UserResponseView = PublicUrl<UserView, "avatarKey", "avatarUrl">;

@Injectable()
export class UsersService {
  constructor(
    private readonly userService: UserService,
    private readonly imageService: ImageService,
  ) {}

  toResponse(user: UserView): UserResponseView {
    return withPublicUrl(user, "avatarKey", "avatarUrl", (key) =>
      this.imageService.toPublicUrl(key),
    );
  }

  @Logged()
  async findAll(
    query: PageQuery,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: UserResponseView[]; totalCount: number }> {
    const { items, totalCount } = await this.userService.findAll(query, sort, filters);
    return { items: items.map((user) => this.toResponse(user)), totalCount };
  }

  @Logged()
  async findOne(id: string): Promise<UserResponseView | null> {
    const user = await this.userService.findOne(id);
    return user && this.toResponse(user);
  }

  @Logged()
  async update(id: string, data: UserUpdate): Promise<UserResponseView> {
    return this.toResponse(await this.userService.update(id, data));
  }
}
