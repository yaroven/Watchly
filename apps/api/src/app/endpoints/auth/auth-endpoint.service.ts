import { Injectable } from "@nestjs/common";
import { withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { AuthService, AuthTokens } from "../../../services/auth/auth.service";
import { AuthCredentials } from "../../../services/auth/auth.types";
import { ImageService } from "../../../services/image/image.service";
import { UserResponseView } from "../users/users.service";

@Injectable()
export class AuthEndpointService {
  constructor(
    private readonly authService: AuthService,
    private readonly imageService: ImageService,
  ) {}

  @Logged()
  async login(credentials: AuthCredentials): Promise<AuthTokens> {
    return this.authService.login(credentials);
  }

  @Logged()
  async register(credentials: AuthCredentials): Promise<AuthTokens> {
    return this.authService.register(credentials);
  }

  @Logged()
  async getMe(userId: string): Promise<UserResponseView> {
    const user = await this.authService.getMe(userId);
    return withPublicUrl(user, "avatarKey", "avatarUrl", (key) =>
      this.imageService.toPublicUrl(key),
    );
  }

  @Logged({ data: () => [] })
  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    return this.authService.refreshTokens(refreshToken);
  }
}
