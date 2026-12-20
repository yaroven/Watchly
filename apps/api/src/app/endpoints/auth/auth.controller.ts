import { JwtConfig, JwtConfigName } from "@config/jwt.config";
import { Auth } from "@decorators/auth.decorator";
import { CurrentUserId } from "@decorators/current-user-id.decorator";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
} from "@nestjs/swagger";
import { AuthTokens } from "@services/auth/auth.service";
import type { Request, Response } from "express";
import { UserResponseDto } from "../users/dto/response/user-response.dto";
import { AuthEndpointService } from "./auth-endpoint.service";
import { LoginRequestDto } from "./dto/request/login.dto";
import { RegistrationRequestDto } from "./dto/request/registration.dto";
import { AuthSessionResponseDto } from "./dto/response/auth-session-response.dto";
import {
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
} from "./utils/refresh-cookie.util";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthEndpointService,
    private readonly configService: ConfigService,
  ) {}

  @ApiCreatedResponse({ type: AuthSessionResponseDto })
  @Post("login")
  async login(@Body() body: LoginRequestDto, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.authService.login(body);
    return this.respondWithSession(res, tokens);
  }

  @ApiCreatedResponse({ type: AuthSessionResponseDto })
  @Post("register")
  async register(@Body() body: RegistrationRequestDto, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.authService.register(body);
    return this.respondWithSession(res, tokens);
  }

  @ApiOkResponse({ type: UserResponseDto })
  @Auth()
  @Get("me")
  async getMe(@CurrentUserId() userId: string): Promise<UserResponseDto> {
    return this.authService.getMe(userId);
  }

  @ApiCreatedResponse({ type: AuthSessionResponseDto })
  @Post("refresh")
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const refreshToken = cookies?.[REFRESH_COOKIE_NAME];
    if (!refreshToken) throw new UnauthorizedException("Missing refresh token");

    const tokens = await this.authService.refreshTokens(refreshToken);
    return this.respondWithSession(res, tokens);
  }

  @ApiOperation({
    summary: "Sign out by dropping the refresh cookie",
    description: "Needs no access token, so an expired session can still be ended.",
  })
  @ApiNoContentResponse()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("logout")
  logout(@Res({ passthrough: true }) res: Response): void {
    clearRefreshCookie(res);
  }

  private respondWithSession(res: Response, tokens: AuthTokens): AuthSessionResponseDto {
    const { refreshExpiresIn } = this.configService.get<JwtConfig>(JwtConfigName)!;
    setRefreshCookie(res, tokens.refreshToken, refreshExpiresIn);

    return { accessToken: tokens.accessToken, userId: tokens.userId, role: tokens.role };
  }
}
